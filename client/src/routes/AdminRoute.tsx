import { Navigate, Outlet } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';

/** Allows only admins through; everyone else is sent home with a notice. */
export function AdminRoute() {
  const { token, user } = useAuth();

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== 'admin') {
    return (
      <Navigate to="/" replace state={{ notice: 'Admin access is required.' }} />
    );
  }

  return <Outlet />;
}
