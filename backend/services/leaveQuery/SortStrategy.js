// Strategy pattern for sorting leave requests (IALMS-2, FR-04)
// Each sort option is its own class with the same toMongo() method,
// so LeaveQueryService can swap between them without any if/else chains.
// Adding a new sort later = add one new class, nothing else changes.

// Base class - acts like an interface, every strategy must override toMongo()
class SortStrategy {
    // direction is 1 (ascending) or -1 (descending)
    toMongo(direction) {
        throw new Error('toMongo() must be implemented by a sort strategy');
    }
}

// newest/oldest leave start date first
class SortByStartDate extends SortStrategy {
    toMongo(direction) {
        return { startDate: direction };
    }
}

// groups by leave type, then by start date inside each type
class SortByType extends SortStrategy {
    toMongo(direction) {
        return { type: direction, startDate: 1 };
    }
}

// when the request was submitted (this is the default)
class SortByCreated extends SortStrategy {
    toMongo(direction) {
        return { createdAt: direction };
    }
}

module.exports = { SortStrategy, SortByStartDate, SortByType, SortByCreated };