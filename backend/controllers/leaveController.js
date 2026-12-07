const Leave = require('../models/Leave');
const LeaveQueryService = require('../services/leaveQuery/LeaveQueryService'); // IALMS-2
const ValidationError = require('../utils/ValidationError'); // IALMS-2

// Employee can submits a leave request and it has validation (LMS-8 & LMS-7)
const createLeave = async (req, res) => {
    const { type, startDate, endDate, reason } = req.body; // grab whats sent from the form
    if (!type || !startDate || !endDate || !reason) { // any field empty = reject
        return res.status(400).json({ message: 'Please fill in all fields' });
    }
    if (new Date(endDate) < new Date(startDate)) { // end date cant be before start
        return res.status(400).json({ message: 'End date cannot be before start date' });
    }
    try {
        const leave = await Leave.create({ employee: req.user.id, type, startDate, endDate, reason });
        res.status(201).json(leave);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Employees see their own requests, managers see everyone's, this is LMS-9
// IALMS-2: now also takes ?status= &type= &sortBy= &order= to filter and sort the list
const getLeaves = async (req, res) => {
    let query;
    try {
        query = LeaveQueryService.fromRequest(req.user, req.query); // checks every value first
    } catch (error) {
        if (error instanceof ValidationError) {
            return res.status(error.statusCode).json({ message: error.message }); // bad value = 400
        }
        return res.status(500).json({ message: error.message });
    }
    try {
        const leaves = await Leave.find(query.filter).populate('employee', 'name email').sort(query.sort); // adds employee name
        res.json(leaves);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// THis give the employee the ability to cancle their requests if needed while its pending LMS-10
const cancelLeave = async (req, res) => {
    try {
        const leave = await Leave.findById(req.params.id); // find the request by id
        if (!leave) return res.status(404).json({ message: 'Request not found' }); // doesnt exist
        if (leave.employee.toString() !== req.user.id) { // only your own requests
            return res.status(403).json({ message: 'You can only cancel your own requests' });
        }
        if (leave.status !== 'Pending') {     // cant cancel once approved/rejected
            return res.status(400).json({ message: 'Only pending requests can be cancelled' });
        }
        await Leave.findByIdAndDelete(leave._id);  // delete it
        res.json({ message: 'Request cancelled' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Manager approves or rejects a pending request (LMS-11)
const decideLeave = async (req, res) => {
    const { status, managerComment } = req.body;
    if (!['Approved', 'Rejected'].includes(status)) { // only these 2 statuses are allowed
        return res.status(400).json({ message: 'Status has to be Approved or Rejected' });
    }
    if (status === 'Rejected' && !managerComment) { // need a reason to reject
        return res.status(400).json({ message: 'Please add a comment when rejecting' });
    }
    try {
        const leave = await Leave.findById(req.params.id);
        if (!leave) return res.status(404).json({ message: 'Request not found' });
        if (leave.status !== 'Pending') { // cant change it once decided
            return res.status(400).json({ message: 'This request has already been decided' });
        }
        leave.status = status;
        leave.managerComment = managerComment;
        await leave.save();
        res.json(leave);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { createLeave, getLeaves, cancelLeave, decideLeave };  // export so routes can use them