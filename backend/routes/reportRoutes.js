const express = require ('express'); 
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/leave-summary', protect, (req , res) => {
    if (!req.user) {
        return res.status(401).json({ message: 'Authentication required' });
    };

if (req.user.role !== 'hr_admin') {
    return res.status(403).json({ 
        message: "Access denied: Administrator privileges required",
    });
}

return res.status(200).json([])
});

module.exports = router;