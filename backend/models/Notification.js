const mongoose = require('mongoose');

// A notification sent to an employee when a manager decides their leave request (Notifications feature)
const notificationSchema = new mongoose.Schema({
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // the employee who gets it
    leave: { type: mongoose.Schema.Types.ObjectId, ref: 'Leave', required: true },    // the request it is about
    status: { type: String, enum: ['Approved', 'Rejected'], required: true },
    message: { type: String, required: true },
    read: { type: Boolean, default: false },
}, { timestamps: true });

// fast lookup of one user's notifications, newest first (NFR: shows within 2 seconds)
notificationSchema.index({ recipient: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);