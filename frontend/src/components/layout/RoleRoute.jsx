import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import NotAllowed from '../../pages/NotAllowed';
import { Spinner } from '../ui/States';

/** Requires login; with `roles` also requires one of them, otherwise shows the "not allowed" page. */
export default function RoleRoute({ roles }) {
  const { user, loading, hasRole } = useAuth();
  if (loading) return <Spinner className="h-screen" />;
  if (!user) return <Navigate to="/login" replace />;
  if (!hasRole(roles)) return <NotAllowed />;
  return <Outlet />;
}
