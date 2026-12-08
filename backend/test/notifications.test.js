// Unit tests for notifications on approve/reject (Observer pattern)
// Everything touching the database is stubbed with Sinon, so these run without MongoDB.
const { expect } = require('chai');
const sinon = require('sinon');
const Leave = require('../models/Leave');
const User = require('../models/User');
const Notification = require('../models/Notification');
const LeaveDecisionSubject = require('../services/notifications/LeaveDecisionSubject');
const { NotificationObserver, buildMessage } = require('../services/notifications/NotificationObserver');
const leaveDecisionSubject = require('../services/notifications');
const { decideLeave } = require('../controllers/leaveController');

const mockRes = () => {
    const res = {};
    res.status = sinon.stub().returns(res);
    res.json = sinon.stub().returns(res);
    return res;
};

const makeLeave = (overrides = {}) => ({
    _id: 'l1',
    employee: 'e1',
    type: 'Annual',
    startDate: new Date('2027-03-01'),
    endDate: new Date('2027-03-03'),
    days: 3,
    status: 'Pending',
    save: sinon.stub().resolves(),
    ...overrides,
});

describe('LeaveDecisionSubject (Observer pattern)', () => {
    it('tells every subscribed observer about a decision', async () => {
        const subject = new LeaveDecisionSubject();
        const a = { update: sinon.stub().resolves() };
        const b = { update: sinon.stub().resolves() };
        subject.subscribe(a);
        subject.subscribe(b);
        const event = { leave: {}, status: 'Approved' };

        await subject.notify(event);

        expect(a.update.calledOnceWith(event)).to.equal(true);
        expect(b.update.calledOnceWith(event)).to.equal(true);
    });

    it('does not tell an observer that has unsubscribed', async () => {
        const subject = new LeaveDecisionSubject();
        const a = { update: sinon.stub().resolves() };
        subject.subscribe(a);
        subject.unsubscribe(a);

        await subject.notify({ status: 'Rejected' });

        expect(a.update.called).to.equal(false);
    });

    it('does not subscribe the same observer twice', async () => {
        const subject = new LeaveDecisionSubject();
        const a = { update: sinon.stub().resolves() };
        subject.subscribe(a);
        subject.subscribe(a);

        await subject.notify({ status: 'Approved' });

        expect(a.update.calledOnce).to.equal(true);
    });

    it('keeps going if one observer fails', async () => {
        const subject = new LeaveDecisionSubject();
        const bad = { update: sinon.stub().rejects(new Error('boom')) };
        const good = { update: sinon.stub().resolves() };
        subject.subscribe(bad);
        subject.subscribe(good);
        sinon.stub(console, 'error');

        await subject.notify({ status: 'Approved' });

        expect(good.update.calledOnce).to.equal(true);
        sinon.restore();
    });
});

describe('NotificationObserver', () => {
    afterEach(() => sinon.restore());

    it('saves a notification for the employee who made the request', async () => {
        const create = sinon.stub(Notification, 'create').resolves({});
        const leave = makeLeave();

        await new NotificationObserver().update({ leave, status: 'Approved' });

        const saved = create.firstCall.args[0];
        expect(saved.recipient).to.equal('e1');
        expect(saved.leave).to.equal('l1');
        expect(saved.status).to.equal('Approved');
        expect(saved.message).to.include('approved');
    });

    it('includes the manager comment when a request is rejected', () => {
        const message = buildMessage({ leave: makeLeave(), status: 'Rejected', managerComment: 'Not enough cover' });
        expect(message).to.include('rejected');
        expect(message).to.include('Not enough cover');
    });
});

describe('decideLeave sends a notification', () => {
    afterEach(() => sinon.restore());

    it('notifies the employee when a request is approved', async () => {
        const leave = makeLeave();
        sinon.stub(Leave, 'findById').resolves(leave);
        sinon.stub(User, 'findById').resolves({ annualBalance: 20, personalBalance: 10, save: sinon.stub().resolves() });
        const notify = sinon.stub(leaveDecisionSubject, 'notify').resolves();
        const res = mockRes();

        await decideLeave({ params: { id: 'l1' }, body: { status: 'Approved' } }, res);

        expect(notify.calledOnce).to.equal(true);
        expect(notify.firstCall.args[0].status).to.equal('Approved');
        expect(res.json.calledOnceWith(leave)).to.equal(true);
    });

    it('notifies the employee when a request is rejected', async () => {
        const leave = makeLeave();
        sinon.stub(Leave, 'findById').resolves(leave);
        const notify = sinon.stub(leaveDecisionSubject, 'notify').resolves();

        await decideLeave({ params: { id: 'l1' }, body: { status: 'Rejected', managerComment: 'No cover' } }, mockRes());

        expect(notify.calledOnce).to.equal(true);
        expect(notify.firstCall.args[0].managerComment).to.equal('No cover');
    });

    it('does not notify when the decision is invalid', async () => {
        const notify = sinon.stub(leaveDecisionSubject, 'notify').resolves();
        const res = mockRes();

        await decideLeave({ params: { id: 'l1' }, body: { status: 'Maybe' } }, res);

        expect(res.status.calledWith(400)).to.equal(true);
        expect(notify.called).to.equal(false);
    });

    it('does not notify when the request was already decided', async () => {
        sinon.stub(Leave, 'findById').resolves(makeLeave({ status: 'Approved' }));
        const notify = sinon.stub(leaveDecisionSubject, 'notify').resolves();

        await decideLeave({ params: { id: 'l1' }, body: { status: 'Rejected', managerComment: 'x' } }, mockRes());

        expect(notify.called).to.equal(false);
    });
});

describe('Notification speed - NFR: shows within 2 seconds', () => {
    afterEach(() => sinon.restore());

    it('creates the notification well inside 2000ms of the decision', async () => {
        sinon.stub(Notification, 'create').resolves({});
        const start = Date.now();

        await new NotificationObserver().update({ leave: makeLeave(), status: 'Approved' });

        expect(Date.now() - start).to.be.lessThan(2000);
    });
});