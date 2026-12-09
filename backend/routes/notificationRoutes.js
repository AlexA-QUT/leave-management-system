const express = require('express');
const { getNotifications, markRead, markAllRead } = require('../controllers/notificationController');
const { protect } = require('../middleware/authMiddleware');
const router = express.Router();

router.get('/', protect, getNotifications);          // list my notifications
router.put('/read-all', protect, markAllRead);       // mark all as read
router.put('/:id/read', protect, markRead);          // mark one as read

module.exports = router;