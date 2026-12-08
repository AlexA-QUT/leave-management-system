const Notification = require('../models/Notification');

// Employee gets their own notifications, newest first, plus how many are unread
const getNotifications = async (req, res) => {
    try {
        const notifications = await Notification.find({ recipient: req.user.id }).sort({ createdAt: -1 }).limit(50);
        const unread = notifications.filter((n) => !n.read).length;
        res.json({ unread, notifications });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Mark one notification as read (only your own)
const markRead = async (req, res) => {
    try {
        const notification = await Notification.findOneAndUpdate(
            { _id: req.params.id, recipient: req.user.id },
            { read: true },
            { new: true }
        );
        if (!notification) return res.status(404).json({ message: 'Notification not found' });
        res.json(notification);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Mark all of your notifications as read
const markAllRead = async (req, res) => {
    try {
        await Notification.updateMany({ recipient: req.user.id, read: false }, { read: true });
        res.json({ message: 'All notifications marked as read' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { getNotifications, markRead, markAllRead };