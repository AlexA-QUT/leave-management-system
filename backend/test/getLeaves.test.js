// Controller tests for GET /api/leaves with filters and sorting (IALMS-2)
// Verifies FR-04 end to end through the controller. Leave.find is stubbed with Sinon,
// so these run without a real database.
const { expect } = require('chai');
const sinon = require('sinon');
const Leave = require('../models/Leave');
const { getLeaves } = require('../controllers/leaveController');

// fake Express response object that records what the controller sends back
const mockRes = () => {
    const res = {};
    res.status = sinon.stub().returns(res);
    res.json = sinon.stub().returns(res);
    return res;
};

// fake Mongoose query chain: Leave.find(filter).populate(...).sort(sort)
const stubFind = (result) => {
    const sort = sinon.stub().resolves(result);
    const populate = sinon.stub().returns({ sort });
    const find = sinon.stub(Leave, 'find').returns({ populate });
    return { find, populate, sort };
};

describe('getLeaves controller - FR-04', () => {
    afterEach(() => sinon.restore());

    it('returns 200 and passes the filter and sort through to the database', async () => {
        const data = [{ _id: '1', status: 'Pending' }];
        const { find, sort } = stubFind(data);
        const req = { user: { id: 'm1', role: 'manager' }, query: { status: 'Pending', sortBy: 'startDate', order: 'asc' } };
        const res = mockRes();

        await getLeaves(req, res);

        expect(find.calledOnceWith({ status: 'Pending' })).to.equal(true);
        expect(sort.calledOnceWith({ startDate: 1 })).to.equal(true);
        expect(res.json.calledOnceWith(data)).to.equal(true);
        expect(res.status.called).to.equal(false); // default 200
    });

    it('still limits employees to their own requests', async () => {
        const { find } = stubFind([]);
        const req = { user: { id: 'e1', role: 'employee' }, query: { type: 'Annual' } };

        await getLeaves(req, mockRes());

        expect(find.calledOnceWith({ employee: 'e1', type: 'Annual' })).to.equal(true);
    });

    it('works with no query string (old behaviour, newest first)', async () => {
        const { find, sort } = stubFind([]);
        const req = { user: { id: 'm1', role: 'manager' }, query: {} };

        await getLeaves(req, mockRes());

        expect(find.calledOnceWith({})).to.equal(true);
        expect(sort.calledOnceWith({ createdAt: -1 })).to.equal(true);
    });

    it('returns 400 for an invalid status and never touches the database', async () => {
        const { find } = stubFind([]);
        const req = { user: { id: 'm1', role: 'manager' }, query: { status: 'Cancelled' } };
        const res = mockRes();

        await getLeaves(req, res);

        expect(res.status.calledOnceWith(400)).to.equal(true);
        expect(res.json.firstCall.args[0].message).to.include('Invalid status');
        expect(find.called).to.equal(false);
    });

    it('returns 400 for an invalid sortBy', async () => {
        stubFind([]);
        const req = { user: { id: 'm1', role: 'manager' }, query: { sortBy: 'salary' } };
        const res = mockRes();

        await getLeaves(req, res);

        expect(res.status.calledOnceWith(400)).to.equal(true);
    });

    it('returns 500 if the database fails', async () => {
        const sort = sinon.stub().rejects(new Error('DB down'));
        sinon.stub(Leave, 'find').returns({ populate: sinon.stub().returns({ sort }) });
        const req = { user: { id: 'm1', role: 'manager' }, query: {} };
        const res = mockRes();

        await getLeaves(req, res);

        expect(res.status.calledOnceWith(500)).to.equal(true);
        expect(res.json.calledOnceWith({ message: 'DB down' })).to.equal(true);
    });
});