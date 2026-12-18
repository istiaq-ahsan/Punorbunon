import { Navigate, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth.js';
import { canAccessRoute, getRoleHome } from '../lib/guards.js';
import { t } from '../lib/i18n.js';

export default function ProtectedRoute({ requiredRole, children }) {
  const { isLoading, user } = useAuth();
  const location = useLocation();

  if (requiredRole === null) {
    return children;
  }
  if (isLoading) {
    return (
      <main className="mx-auto max-w-[1200px] px-4 py-10 text-ink-muted" aria-live="polite">
        {t('auth.loading')}
      </main>
    );
  }
  if (!user) {
    return <Navigate replace state={{ from: location }} to="/login" />;
  }
  if (!canAccessRoute(user, requiredRole)) {
    return <Navigate replace to={getRoleHome(user.role)} />;
  }

  return children;
}
