import { ShieldAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Button, Card, CardContent, CardHeader, CardTitle, LoadingState } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { hasAdminPermission } from '../utils/constants';

export function ProtectedRoute({ children, requireAdmin = false, requiredPermissions = null }) {
  const { user, isAuthenticated, isAdmin, initializing, ensureSession } = useAuth();
  const location = useLocation();
  const [probeDone, setProbeDone] = useState(() => isAuthenticated);
  const probeStartedRef = useRef(false);

  useEffect(() => {
    if (isAuthenticated) {
      setProbeDone(true);
      return undefined;
    }
    if (initializing || probeStartedRef.current || typeof ensureSession !== 'function') {
      return undefined;
    }
    probeStartedRef.current = true;
    let active = true;
    ensureSession().finally(() => {
      if (active) {
        setProbeDone(true);
      }
    });
    return () => {
      active = false;
    };
  }, [initializing, isAuthenticated, ensureSession]);

  if (initializing || (!isAuthenticated && !probeDone && typeof ensureSession === 'function')) {
    return (
      <div className="mx-auto max-w-xl px-6 py-20">
        <LoadingState message="Verifying authenticated session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  const missingPermission =
    requireAdmin &&
    Array.isArray(requiredPermissions) &&
    requiredPermissions.length > 0 &&
    !requiredPermissions.some((perm) => hasAdminPermission(user?.role, perm));

  if (requireAdmin && (!isAdmin || missingPermission)) {
    return (
      <div className="mx-auto max-w-xl px-6 py-20">
        <Card goldAccent>
          <CardHeader>
            <ShieldAlert className="h-6 w-6 text-[#F5B041] mb-2" aria-hidden="true" />
            <CardTitle as="h1">403 — Access Denied</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-[#B8B8B8]">
            <p>
              {isAdmin
                ? 'Your current administrative role does not include permission to access this module.'
                : 'Administrative permissions are required to access this workspace. Student and member accounts cannot access administration endpoints.'}
            </p>
            <div className="flex flex-wrap gap-3">
              {isAdmin && (
                <Button to="/admin" variant="primary" size="sm">
                  Back to Control Center
                </Button>
              )}
              <Button to="/portal" variant={isAdmin ? 'outline' : 'primary'} size="sm">
                Go to Student Portal
              </Button>
              <Button to="/" variant="outline" size="sm">
                Back to Home
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return children;
}
