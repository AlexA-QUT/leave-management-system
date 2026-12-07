// Strategy pattern, each leave type has its own rules and which balance it uses

class LeaveDayStrategy {
    // shared by all leave types, only counts weekdays
    calculateDays(startDate, endDate) {
        let days = 0;
        const current = new Date(startDate);
        const end = new Date(endDate);
        while (current <= end) {
            const day = current.getUTCDay();
            if (day !== 0 && day !== 6) days++; // skip Sat and Sun
            current.setUTCDate(current.getUTCDate() + 1);
        }
        return days;
    }
    // each leave type decides if it can start in the past
    get allowsPastStart() {
        throw new Error('allowsPastStart must be overridden');
    }
    get balanceField() {
        throw new Error('balanceField must be overridden');
    }
}

// Annual leave has to be booked ahead, cant start in the past
class AnnualLeaveStrategy extends LeaveDayStrategy {
    get allowsPastStart() { return false; }
    get balanceField() { return 'annualBalance'; }
}

// Personal leave can be backdated, eg logging a sick day after
class PersonalLeaveStrategy extends LeaveDayStrategy {
    get allowsPastStart() { return true; }
    get balanceField() { return 'personalBalance'; }
}

const strategies = {
    Annual: new AnnualLeaveStrategy(),
    Personal: new PersonalLeaveStrategy(),
};

const getLeaveStrategy = (type) => strategies[type];

module.exports = { LeaveDayStrategy, AnnualLeaveStrategy, PersonalLeaveStrategy, getLeaveStrategy };