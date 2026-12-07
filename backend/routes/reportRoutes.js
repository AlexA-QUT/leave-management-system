const express = require ('express'); 
const { protect } = require('../middleware/authMiddleware');
const RealReportService = require('../services/RealReportService');
const ReportServiceProxy = require('../services/ReportServiceProxy');

const router = express.Router();
const reportService = new ReportServiceProxy( new RealReportService());

router.get('/leave-summary', protect, async (req , res, next) => {
    if (!req.user) {
        return res.status(401).json({ message: 'Authentication required' });
    }

try {
    const summary = await reportService.getLeaveSummary(req.user);
    return res.status(200).json(summary);
} catch (error) {
    if (error.status === 403) {
        return res.status(403).json({ message: error.message });
    } 
    return next(error);
} 
});
 
module.exports = router;