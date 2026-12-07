// Builds the database query for the leave list (IALMS-2, FR-04)
// Encapsulation: the filter and sort are private (#) fields. The only way to change them
// is through the methods below, and every method checks the value first.
// So the controller can never send an unchecked value to MongoDB.
const Leave = require('../../models/Leave');
const ValidationError = require('../../utils/ValidationError');
const { SortByStartDate, SortByType, SortByCreated } = require('./SortStrategy');

// allowed values come straight from the Leave model so they never get out of sync
const ALLOWED_STATUSES = Leave.schema.path('status').enumValues; // Pending, Approved, Rejected
const ALLOWED_TYPES = Leave.schema.path('type').enumValues;      // Annual, Personal
const ALLOWED_ORDERS = { asc: 1, desc: -1 };

class LeaveQueryService {
    // one instance of each strategy, looked up by the ?sortBy= value
    static #sortStrategies = {
        startDate: new SortByStartDate(),
        type: new SortByType(),
        createdAt: new SortByCreated(),
    };

    #filter = {};
    #sort = new SortByCreated().toMongo(-1); // default: newest first, same as before

    // managers see everyone's requests, employees only see their own (keeps LMS-9 working)
    forUser(user) {
        if (!user) throw new ValidationError('User is required');
        if (user.role !== 'manager') {
            this.#filter.employee = user.id;
        }
        return this;
    }

    withStatus(status) {
        if (status === undefined || status === '') return this; // optional
        if (!ALLOWED_STATUSES.includes(status)) {
            throw new ValidationError(`Invalid status. Use one of: ${ALLOWED_STATUSES.join(', ')}`);
        }
        this.#filter.status = status;
        return this;
    }

    withType(type) {
        if (type === undefined || type === '') return this; // optional
        if (!ALLOWED_TYPES.includes(type)) {
            throw new ValidationError(`Invalid type. Use one of: ${ALLOWED_TYPES.join(', ')}`);
        }
        this.#filter.type = type;
        return this;
    }

    sortBy(key, order = 'desc') {
        if (key === undefined || key === '') key = 'createdAt';
        const strategy = LeaveQueryService.#sortStrategies[key];
        if (!strategy) {
            const keys = Object.keys(LeaveQueryService.#sortStrategies).join(', ');
            throw new ValidationError(`Invalid sortBy. Use one of: ${keys}`);
        }
        if (!(order in ALLOWED_ORDERS)) {
            throw new ValidationError('Invalid order. Use asc or desc');
        }
        this.#sort = strategy.toMongo(ALLOWED_ORDERS[order]);
        return this;
    }

    // hands back copies so nobody outside can change the private fields
    build() {
        return { filter: { ...this.#filter }, sort: { ...this.#sort } };
    }

    // shortcut the controller uses: turns req.user + req.query into a finished query
    static fromRequest(user, query = {}) {
        return new LeaveQueryService()
            .forUser(user)
            .withStatus(query.status)
            .withType(query.type)
            .sortBy(query.sortBy, query.order)
            .build();
    }
}

module.exports = LeaveQueryService;