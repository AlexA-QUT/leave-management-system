const User = require('../models/User');


class RealReportService {
    async getLeaveSummary() {
        const employees = await User.find({ role: 'employee' })
        .select('name annualBalance personalBalance -_id');

        return employees.flatMap((employee) => [
            {
                employeeName: employee.name,
                leaveType: 'Annual',
                remainingBalance: employee.annualBalance
            },
            {
                employeeName: employee.name,
                leaveType: 'Personal',
                remainingBalance: employee.personalBalance
            },
        ])
    }
}

module.exports = RealReportService