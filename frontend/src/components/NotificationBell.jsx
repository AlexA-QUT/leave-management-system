import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import axiosInstance from '../axiosConfig';

// how often we check for new notifications, 1 second so a new one shows well within the 2 second requirement
const POLL_MS = 1000;

const NotificationBell = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);

  const headers = { headers: { Authorization: `Bearer ${user?.token}` } };

  const load = useCallback(async () => {
    try {
      const res = await axiosInstance.get('/api/notifications', {
        headers: { Authorization: `Bearer ${user?.token}` },
      });
      setNotifications(res.data.notifications);
      setUnread(res.data.unread);
    } catch (error) {
      // ignore, we just try again on the next check
    }
  }, [user?.token]);

  // check straight away, then every second while the employee is logged in
  useEffect(() => {
    if (!user) return undefined;
    load();
    const timer = setInterval(load, POLL_MS);
    return () => clearInterval(timer);
  }, [user, load]);

  const markAllRead = async () => {
    try {
      await axiosInstance.put('/api/notifications/read-all', {}, headers);
      load();
    } catch (error) {
      // ignore
    }
  };

  const markRead = async (id) => {
    try {
      await axiosInstance.put(`/api/notifications/${id}/read`, {}, headers);
      load();
    } catch (error) {
      // ignore
    }
  };

  return (
    <div className="relative inline-block mr-4">
      <button onClick={() => setOpen(!open)} className="relative" aria-label="Notifications">
        <span className="text-xl">🔔</span>
        {unread > 0 && (
          <span className="absolute -top-2 -right-3 bg-red-500 text-white text-xs font-bold rounded-full px-2">
            {unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white text-gray-800 rounded shadow-lg z-50">
          <div className="flex justify-between items-center p-3 border-b">
            <span className="font-semibold">Notifications</span>
            {unread > 0 && (
              <button onClick={markAllRead} className="text-sm text-blue-600 hover:underline">
                Mark all read
              </button>
            )}
          </div>
          {notifications.length === 0 ? (
            <p className="p-3 text-sm text-gray-500">No notifications yet</p>
          ) : (
            <ul className="max-h-80 overflow-y-auto">
              {notifications.map((n) => (
                <li
                  key={n._id}
                  onClick={() => !n.read && markRead(n._id)}
                  className={`p-3 border-b text-sm cursor-pointer ${n.read ? 'bg-white' : 'bg-blue-50 font-medium'}`}
                >
                  <span className={n.status === 'Approved' ? 'text-green-600 font-semibold' : 'text-red-600 font-semibold'}>
                    {n.status}
                  </span>
                  <p>{n.message}</p>
                  <p className="text-xs text-gray-400">{new Date(n.createdAt).toLocaleString()}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;