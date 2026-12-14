// Unit tests for leave balances (IALMS-4, FR-01 and NFR-01)
// Strategy pattern classes plus createLeave, decideLeave and getBalance.
// The database is stubbed with Sinon, so these run without MongoDB.
const { expect } = require('chai');
const sinon = require('sinon');
const Leave = require('../models/Leave');
const User = require('../models/User');
const leaveDecisionSubject = require('../services/notifications');
const { createLeave, decideLeave, getBalance } = require('../controllers/leaveController');
const {
    LeaveDayStrategy,
    AnnualLeaveStrategy,
    PersonalLeaveStrategy,
    getLeaveStrategy,
} = require('../strategies/leaveDayStrategies');

const mockRes = () => {
    const res = {};
    res.status = sinon.stub().returns(res);
    res.json = sinon.stub().returns(res);
    return res;
};

describe('Leave day strategies (Strategy pattern) - FR-01', () => {
    it('annual leave only counts weekdays (Mon 14 to Sun 20 Dec = 5)', () => {
        expect(getLeaveStrategy('Annual').calculateDays('2026-12-14', '2026-12-20')).to.equal(5);
    });

    it('personal leave only counts weekdays as well', () => {
        expect(getLeaveStrategy('Personal').calculateDays('2026-12-14', '2026-12-20')).to.equal(5);
    });

    it('a weekend on its own counts as 0 days', () => {
        expect(getLeaveStrategy('Annual').calculateDays('2026-12-19', '2026-12-20')).to.equal(0);
    });

    it('each leave type uses its own balance field', () => {
        expect(getLeaveStrategy('Annual').balanceField).to.equal('annualBalance');
        expect(getLeaveStrategy('Personal').balanceField).to.equal('personalBalance');
    });

    it('annual cannot start in the past but personal can be backdated', () => {
        expect(getLeaveStrategy('Annual').allowsPastStart).to.equal(false);
        expect(getLeaveStrategy('Personal').allowsPastStart).to.equal(true);
    });

    it('getLeaveStrategy returns the right class for the type', () => {
        expect(getLeaveStrategy('Annual')).to.be.instanceOf(AnnualLeaveStrategy);
        expect(getLeaveStrategy('Personal')).to.be.instanceOf(PersonalLeaveStrategy);
    });

    it('base class throws if a subclass does not override the rules (abstraction)', () => {
        const base = new LeaveDayStrategy();
        expect(() => base.balanceField).to.throw('balanceField must be overridden');
        expect(() => base.allowsPastStart).to.throw('allowsPastStart must be overridden');
    });
});

describe('createLeave checks the balance - FR-01', () => {
    afterEach(() => sinon.restore());

    it('rejects a request for more days than the balance with 400', async () => {
        const create = sinon.stub(Leave, 'create');
        const req = {
            user: { id: 'e1', annualBalance: 2, personalBalance: 10 },
            body: { type: 'Annual', startDate: '2030-01-07', endDate: '2030-01-11', reason: 'Holiday' },
        };
        const res = mockRes();

        await createLeave(req, res);

        expect(res.status.calledWith(400)).to.equal(true);
        expect(res.json.calledWith({ message: 'Not enough leave balance' })).to.equal(true);
        expect(create.called).to.equal(false);
    });

    it('rejects annual leave that starts in the past with 400', async () => {
        const create = sinon.stub(Leave, 'create');
        const req = {
            user: { id: 'e1', annualBalance: 20, personalBalance: 10 },
            body: { type: 'Annual', startDate: '2020-01-06', endDate: '2020-01-07', reason: 'Late booking' },
        };
        const res = mockRes();

        await createLeave(req, res);

        expect(res.status.calledWith(400)).to.equal(true);
        expect(res.json.calledWith({ message: "Annual leave can't start in the past" })).to.equal(true);
        expect(create.called).to.equal(false);
    });

    it('allows backdated personal leave and saves the weekday count (201)', async () => {
        const create = sinon.stub(Leave, 'create').resolvesArg(0);
        const req = {
            user: { id: 'e1', annualBalance: 20, personalBalance: 10 },
            body: { type: 'Personal', startDate: '2020-01-06', endDate: '2020-01-07', reason: 'Sick' },
        };
        const res = mockRes();

        await createLeave(req, res);

        expect(res.status.calledWith(201)).to.equal(true);
        expect(create.firstCall.args[0].days).to.equal(2);
    });
});

describe('decideLeave updates the balance - NFR-01', () => {
    let employee;
    let leave;

    beforeEach(() => {
        employee = { _id: 'e1', annualBalance: 20, personalBalance: 10, save: sinon.stub().resolves() };
        leave = {
            _id: 'l1',
            employee: 'e1',
            type: 'Annual',
            startDate: new Date('2030-01-07'),
            endDate: new Date('2030-01-09'),
            days: 3,
            status: 'Pending',
            save: sinon.stub().resolves(),
        };
        sinon.stub(Leave, 'findById').resolves(leave);
        sinon.stub(User, 'findById').resolves(employee);
        sinon.stub(leaveDecisionSubject, 'notify').resolves();
    });

    afterEach(() => sinon.restore());

    it('approving takes the days off the right balance (20 to 17)', async () => {
        const res = mockRes();

        await decideLeave({ params: { id: 'l1' }, body: { status: 'Approved' } }, res);

        expect(employee.annualBalance).to.equal(17);
        expect(employee.personalBalance).to.equal(10);
        expect(employee.save.calledOnce).to.equal(true);
        expect(leave.status).to.equal('Approved');
    });

    it('never lets the balance go below zero (400, nothing saved)', async () => {
        employee.annualBalance = 2;
        const res = mockRes();

        await decideLeave({ params: { id: 'l1' }, body: { status: 'Approved' } }, res);

        expect(res.status.calledWith(400)).to.equal(true);
        expect(employee.annualBalance).to.equal(2);
        expect(employee.save.called).to.equal(false);
        expect(leave.save.called).to.equal(false);
    });

    it('rejecting does not change the balance', async () => {
        const res = mockRes();

        await decideLeave({ params: { id: 'l1' }, body: { status: 'Rejected', managerComment: 'Busy week' } }, res);

        expect(employee.annualBalance).to.equal(20);
        expect(employee.save.called).to.equal(false);
        expect(leave.status).to.equal('Rejected');
    });
});

describe('getBalance - FR-01', () => {
    afterEach(() => sinon.restore());

    it('returns the employee annual and personal balance', async () => {
        sinon.stub(User, 'findById').resolves({ annualBalance: 17, personalBalance: 10 });
        const res = mockRes();

        await getBalance({ user: { id: 'e1' } }, res);

        expect(res.json.calledWith({ annual: 17, personal: 10 })).to.equal(true);
    });
});
