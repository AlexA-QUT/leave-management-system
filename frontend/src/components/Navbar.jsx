import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-blue-600 text-white p-4 flex justify-between items-center">
        <Link to="/leave" className="text-2xl font-bold">Leave Management</Link>
      <div>
        {user ? (
          <>
            <Link to="/leave" className="mr-4">Leave</Link>
            {user.role === 'hr_admin' && <Link to="/reports" className="mr-4">Reports</Link>}
            {user.role === 'employee' && <NotificationBell />}
            <Link to="/profile" className="mr-4">Profile</Link>
            <span className="mr-4 bg-white text-blue-700 text-sm font-semibold px-2 py-1 rounded capitalize">
              {user.role}
            </span>
            <button
              onClick={handleLogout}
              className="bg-red-500 px-4 py-2 rounded hover:bg-red-700"
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="mr-4">Login</Link>
            <Link
              to="/register"
              className="bg-green-500 px-4 py-2 rounded hover:bg-green-700"
            >
              Register
            </Link>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;