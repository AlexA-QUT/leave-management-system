import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axiosInstance from '../axiosConfig';

// IALMS-3: HR Admin leave balance report (FR-03)
// Calls GET /api/reports/leave-summary - the ReportServiceProxy on the backend
// only lets hr_admin through, everyone else gets a 403.
const Reports = () => {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const loadReport = async () => {
      try {
        const res = await axiosInstance.get('/api/reports/leave-summary', {
          headers: { Authorization: `Bearer ${user.token}` },
        });
        setRows(res.data);
      } catch (err) {
        // shows the proxy's message, eg. "Access denied: Administrator privileges required"
        setError(err.response?.data?.message || "Couldn't load the report");
      } finally {
        setLoading(false);
      }
    };
    loadReport();
  }, [user]);

  if (!user) return <p className="p-6">Please log in first</p>;

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-2xl font-bold mb-4">Leave Balance Report</h1>

      {error && <p className="mb-4 p-3 bg-red-100 text-red-700 rounded">{error}</p>}
      {loading && <p className="text-gray-500">Loading...</p>}

      {!loading && !error && rows.length === 0 && (
        <p className="text-gray-500">No employees found</p>
      )}

      {!loading && !error && rows.length > 0 && (
        <div className="bg-white shadow-md rounded overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-3">Employee</th>
                <th className="p-3">Leave type</th>
                <th className="p-3">Days remaining</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={`${row.employeeName}-${row.leaveType}-${i}`} className="border-t">
                  <td className="p-3">{row.employeeName}</td>
                  <td className="p-3">{row.leaveType}</td>
                  <td className="p-3">{row.remainingBalance}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="p-3 text-sm text-gray-500 border-t">{rows.length / 2} employee(s)</p>
        </div>
      )}
    </div>
  );
};

export default Reports;