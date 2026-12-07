const express = require('express');
const { createLeave, getLeaves, cancelLeave, decideLeave, getBalance } = require('../controllers/leaveController'); // the leave actions
const { protect, managerOnly } = require('../middleware/authMiddleware'); // login check + manager check
const router = express.Router();

// GET = employee checks their leave balance (needs to be logged in)
router.get('/balance', protect, getBalance);

// GET = list requests, POST = submit a new one (both need to be logged in)
router.route('/').get(protect, getLeaves).post(protect, createLeave);

// DELETE = cancel a request by its id
router.delete('/:id', protect, cancelLeave);

// PUT = manager approves or rejects
router.put('/:id/decision', protect, managerOnly, decideLeave);

module.exports = router; // server.js uses this