// Unit tests for sorting and filtering leave requests (IALMS-2)
// Verifies FR-04 (filter by status/type, sort by startDate/type/createdAt) and its error cases.
// These test the classes directly, so no database is needed.
const { expect } = require('chai');
const LeaveQueryService = require('../services/leaveQuery/LeaveQueryService');
const ValidationError = require('../utils/ValidationError');
const {
    SortStrategy, SortByStartDate, SortByType, SortByCreated,
} = require('../services/leaveQuery/SortStrategy');

const manager = { id: 'm1', role: 'manager' };
const employee = { id: 'e1', role: 'employee' };

describe('Sort strategies (Strategy pattern) - FR-04', () => {
    it('SortByStartDate sorts on startDate in the given direction', () => {
        expect(new SortByStartDate().toMongo(1)).to.deep.equal({ startDate: 1 });
        expect(new SortByStartDate().toMongo(-1)).to.deep.equal({ startDate: -1 });
    });

    it('SortByType sorts on type, then startDate', () => {
        expect(new SortByType().toMongo(1)).to.deep.equal({ type: 1, startDate: 1 });
    });

    it('SortByCreated sorts on createdAt', () => {
        expect(new SortByCreated().toMongo(-1)).to.deep.equal({ createdAt: -1 });
    });

    it('every strategy is a SortStrategy (shared interface)', () => {
        [new SortByStartDate(), new SortByType(), new SortByCreated()].forEach((s) => {
            expect(s).to.be.instanceOf(SortStrategy);
        });
    });

    it('the base class throws if a strategy forgets to implement toMongo()', () => {
        expect(() => new SortStrategy().toMongo(1)).to.throw('must be implemented');
    });
});

describe('LeaveQueryService - who can see what (keeps LMS-9 working)', () => {
    it('limits an employee to their own requests', () => {
        const { filter } = new LeaveQueryService().forUser(employee).build();
        expect(filter).to.deep.equal({ employee: 'e1' });
    });

    it('lets a manager see everyone', () => {
        const { filter } = new LeaveQueryService().forUser(manager).build();
        expect(filter).to.deep.equal({});
    });

    it('employee filters still only return their own requests', () => {
        const { filter } = LeaveQueryService.fromRequest(employee, { status: 'Approved' });
        expect(filter).to.deep.equal({ employee: 'e1', status: 'Approved' });
    });

    it('throws if there is no user', () => {
        expect(() => new LeaveQueryService().forUser(undefined)).to.throw(ValidationError);
    });
});

describe('LeaveQueryService - filtering - FR-04', () => {
    it('filters by status', () => {
        const { filter } = LeaveQueryService.fromRequest(manager, { status: 'Pending' });
        expect(filter).to.deep.equal({ status: 'Pending' });
    });

    it('filters by type', () => {
        const { filter } = LeaveQueryService.fromRequest(manager, { type: 'Annual' });
        expect(filter).to.deep.equal({ type: 'Annual' });
    });

    it('combines status and type filters', () => {
        const { filter } = LeaveQueryService.fromRequest(manager, { status: 'Rejected', type: 'Personal' });
        expect(filter).to.deep.equal({ status: 'Rejected', type: 'Personal' });
    });

    it('ignores empty filter values (dropdown set to "All")', () => {
        const { filter } = LeaveQueryService.fromRequest(manager, { status: '', type: '' });
        expect(filter).to.deep.equal({});
    });

    it('rejects an invalid status', () => {
        expect(() => LeaveQueryService.fromRequest(manager, { status: 'Cancelled' }))
            .to.throw(ValidationError, 'Invalid status');
    });

    it('rejects an invalid type', () => {
        expect(() => LeaveQueryService.fromRequest(manager, { type: 'Holiday' }))
            .to.throw(ValidationError, 'Invalid type');
    });
});

describe('LeaveQueryService - sorting - FR-04', () => {
    it('defaults to newest submitted first (same as before IALMS-2)', () => {
        const { sort } = LeaveQueryService.fromRequest(manager, {});
        expect(sort).to.deep.equal({ createdAt: -1 });
    });

    it('sorts by start date ascending', () => {
        const { sort } = LeaveQueryService.fromRequest(manager, { sortBy: 'startDate', order: 'asc' });
        expect(sort).to.deep.equal({ startDate: 1 });
    });

    it('sorts by type descending', () => {
        const { sort } = LeaveQueryService.fromRequest(manager, { sortBy: 'type', order: 'desc' });
        expect(sort).to.deep.equal({ type: -1, startDate: 1 });
    });

    it('rejects an invalid sortBy', () => {
        expect(() => LeaveQueryService.fromRequest(manager, { sortBy: 'salary' }))
            .to.throw(ValidationError, 'Invalid sortBy');
    });

    it('rejects an invalid order', () => {
        expect(() => LeaveQueryService.fromRequest(manager, { sortBy: 'type', order: 'sideways' }))
            .to.throw(ValidationError, 'Invalid order');
    });
});

describe('LeaveQueryService - encapsulation', () => {
    it('build() returns copies, so changing them does not change the service', () => {
        const service = new LeaveQueryService().forUser(manager).withStatus('Pending');
        const first = service.build();
        first.filter.status = 'Approved'; // try to tamper with it from outside
        expect(service.build().filter.status).to.equal('Pending');
    });

    it('private fields cannot be read from outside the class', () => {
        const service = new LeaveQueryService();
        expect(service.filter).to.equal(undefined);
        expect(service.sort).to.equal(undefined);
    });
});