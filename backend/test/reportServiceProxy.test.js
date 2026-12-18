const assert = require('node:assert/strict');
const sinon = require('sinon');
const ReportServiceProxy = require('../services/ReportServiceProxy');

describe('ReportServiceProxy – FR-03', function () {
    let getLeaveSummary;
    let proxy;

    beforeEach(function () {
        getLeaveSummary = sinon.stub();
        proxy = new ReportServiceProxy({ getLeaveSummary });
    });

    it('returns the report for HR Admin (AC-01)', async function () {
        const report = [
            {
                employeeName: 'Test Employee',
                leaveType: 'Annual',
                remainingBalance: 12,
            },
        ];
        getLeaveSummary.resolves(report);

        const result = await proxy.getLeaveSummary({ role: 'hr_admin' });

        assert.deepEqual(result, report);
        sinon.assert.calledOnce(getLeaveSummary);
    });

    for (const role of ['employee', 'manager']) {
        it(`rejects ${role} with 403 before retrieving data (AC-02)`, async function () {
            await assert.rejects(
                () => proxy.getLeaveSummary({ role }),
                { status: 403 }
            );

            sinon.assert.notCalled(getLeaveSummary);
        });
    }
});