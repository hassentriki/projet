import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import type { Permission } from '../shared';
import { Spinner } from '../components/Feedback';

/** Requires login; optionally also a permission (e.g. 'users:manage' for Admin pages). */
export function ProtectedRoute({ permission }: { permission?: Permission }) {
  const { user, loading, can } = useAuth();
  const location = useLocation();

  if (loading) return <Spinner label="Restoring session…" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (permission && !can(permission)) {
    return (
      <div className="empty">
        <h2>403 – Forbidden</h2>
        <p>Your role does not have access to this page.</p>
      </div>
    );
  }
  return <Outlet />;
}
