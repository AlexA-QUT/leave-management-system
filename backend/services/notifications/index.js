// One shared subject for the whole app, with the notification observer already subscribed.
const LeaveDecisionSubject = require('./LeaveDecisionSubject');
const { NotificationObserver } = require('./NotificationObserver');

const leaveDecisionSubject = new LeaveDecisionSubject();
leaveDecisionSubject.subscribe(new NotificationObserver());

module.exports = leaveDecisionSubject;