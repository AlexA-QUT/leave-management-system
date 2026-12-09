// Observer pattern - an OBSERVER.
// Listens for leave decisions and saves a notification for the employee.
const Notification = require('../../models/Notification');

// builds the text the employee sees
const buildMessage = ({ leave, status, managerComment }) => {
    const dates = `${new Date(leave.startDate).toISOString().slice(0, 10)} to ${new Date(leave.endDate).toISOString().slice(0, 10)}`;
    let message = `Your ${leave.type} leave request (${dates}) was ${status.toLowerCase()}.`;
    if (managerComment) message += ` Manager comment: ${managerComment}`;
    return message;
};

class NotificationObserver {
    async update(event) {
        const { leave, status } = event;
        return Notification.create({
            recipient: leave.employee,
            leave: leave._id,
            status,
            message: buildMessage(event),
        });
    }
}

module.exports = { NotificationObserver, buildMessage };