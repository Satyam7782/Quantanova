import { ShieldAlert } from 'lucide-react';
import { Navigate, useLocation } from 'react-router-dom';
import { Button, Card, CardContent, CardHeader, CardTitle, LoadingState } from '../components/ui';
import { useAuth } from '../hooks/useAuth';

export function ProtectedRoute({ children, requireAdmin = false }) {
  const { isAuthenticated, isAdmin, initializing } = useAuth();
  const location = useLocation();

  if (initializing) {
    return (
      <div className="mx-auto max-w-xl px-6 py-20">
        <LoadingState message="Verifying authenticated session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-6 py-20">
        <Card goldAccent>
          <CardHeader>
            <ShieldAlert className="h-6 w-6 text-[#F5B041] mb-2" aria-hidden="true" />
            <CardTitle>403 — Access Denied</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-[#B8B8B8]">
            <p>
              Administrative permissions are required to access this workspace. Student and member accounts cannot
              access administration endpoints.
            </p>
            <div className="flex gap-3">
              <Button to="/portal" variant="primary" size="sm">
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
