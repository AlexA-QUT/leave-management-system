class ReportServiceProxy {
    constructor(reportService) {
        this.reportService = reportService;
    }

async getLeaveSummary(user) {
    if (user.role !== 'hr_admin') {
        const error = new Error('Access denied: Adminstrator privilges required');
        error.status = 403
        throw error;
    }

    return this.reportService.getLeaveSummary();
}    
}

module.exports = ReportServiceProxy;