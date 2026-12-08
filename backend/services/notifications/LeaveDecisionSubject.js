// Observer pattern - the SUBJECT.
// When a manager approves or rejects a leave request, the controller calls notify().
// Every observer that has subscribed is told about the decision, so the controller
// does not need to know who is interested (notifications today, emails later).

class LeaveDecisionSubject {
    constructor() {
        this.observers = [];
    }

    subscribe(observer) {
        if (!this.observers.includes(observer)) this.observers.push(observer);
    }

    unsubscribe(observer) {
        this.observers = this.observers.filter((o) => o !== observer);
    }

    // event = { leave, status, managerComment }
    // one failing observer must never stop the others or break the manager's decision
    async notify(event) {
        for (const observer of this.observers) {
            try {
                await observer.update(event);
            } catch (error) {
                console.error('Observer failed:', error.message);
            }
        }
    }
}

module.exports = LeaveDecisionSubject;