const assert = require('node:assert/strict');
const sinon = require('sinon');

const User = require('../models/User');
const RealReportService = require('../services/RealReportService');
const { protect } = require('../middleware/authMiddleware');

describe('RealReportService – FR-03', function () {
    afterEach(function () {
        sinon.restore();
    });

    it('builds Annual and Personal rows from employee balances (AC-01)', async function () {
        const select = sinon.stub().resolves([
            { name: 'Test Employee', annualBalance: 12, personalBalance: 0 },
        ]);
        const find = sinon.stub(User, 'find').returns({ select });

        const rows = await new RealReportService().getLeaveSummary();

        assert.deepEqual(rows, [
            { employeeName: 'Test Employee', leaveType: 'Annual', remainingBalance: 12 },
            { employeeName: 'Test Employee', leaveType: 'Personal', remainingBalance: 0 },
        ]);
        sinon.assert.calledOnceWithExactly(find, { role: 'employee' });
        sinon.assert.calledOnceWithExactly(select, 'name annualBalance personalBalance -_id');
    });

    it('returns an empty report when there are no employees', async function () {
        const select = sinon.stub().resolves([]);
        sinon.stub(User, 'find').returns({ select });

        const rows = await new RealReportService().getLeaveSummary();

        assert.deepEqual(rows, []);
    });

    it('passes a database error back to the caller', async function () {
        const databaseError = new Error('Database unavailable');
        const select = sinon.stub().rejects(databaseError);
        sinon.stub(User, 'find').returns({ select });

        await assert.rejects(
            () => new RealReportService().getLeaveSummary(),
            (error) => error === databaseError
        );
    });
});

describe('Report authentication – FR-03', function () {
    it('returns 401 and stops the request when no token is supplied (AC-03)', async function () {
        const req = { headers: {} };
        const res = { status: sinon.stub(), json: sinon.stub() };
        res.status.returns(res);
        const next = sinon.spy();

        await protect(req, res, next);

        sinon.assert.calledOnceWithExactly(res.status, 401);
        sinon.assert.calledOnceWithExactly(res.json, {
            message: 'Not authorized, no token',
        });
        sinon.assert.notCalled(next);
    });
});