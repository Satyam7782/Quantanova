import { Lock, LogIn } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ServerStatusBanner } from '../../components/auth/ServerStatusBanner';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  ErrorState,
  FormField,
  Input,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useBackendReadiness } from '../../hooks/useBackendReadiness';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useToast } from '../../hooks/useToast';
import { AUTH_REQUEST_TIMEOUT_MS, ensureCsrfCookie } from '../../services/apiClient';
import { formatAuthError } from '../../services/authService';

export function LoginPage() {
  usePageMeta({
    title: 'Sign In',
    description: 'Sign in to your MRU–QuantaNova Student Portal or Administration account.',
  });

  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const readiness = useBackendReadiness({ autoCheck: true });

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const fromPath = location.state?.from?.pathname || '';

  async function handleSubmit(e) {
    e.preventDefault();
    if (submittingRef.current) return;

    setAuthError('');
    const next = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid email address.';
    if (!password) next.password = 'Password is required.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    submittingRef.current = true;
    setSubmitting(true);
    try {
      await readiness.checkReady();
      await ensureCsrfCookie({ required: true, timeoutMs: AUTH_REQUEST_TIMEOUT_MS });
      const user = await login({ email: email.trim(), password });
      addToast({ title: 'Signed In', message: `Welcome back, ${user?.fullName || 'Member'}.`, tone: 'success' });
      const isAdminUser = Boolean(user?.role && !['STUDENT', 'MEMBER'].includes(user.role));
      let target = isAdminUser ? '/admin' : '/portal';
      if (fromPath.startsWith('/admin') && isAdminUser) {
        target = fromPath;
      } else if (fromPath.startsWith('/portal') && !isAdminUser) {
        target = fromPath;
      }
      navigate(target, { replace: true });
    } catch (err) {
      setAuthError(formatAuthError(err, 'Unable to sign in with those credentials.'));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card goldAccent>
        <form onSubmit={handleSubmit} noValidate>
          <CardHeader>
            <div className="flex items-center justify-between gap-2 mb-2">
              <Badge variant="gold">Portal Access</Badge>
              <Lock className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
            </div>
            <CardTitle as="h1" className="text-2xl">Sign In to MRU–QuantaNova</CardTitle>
            <CardDescription>
              Access your student membership applications, event registrations, and profile.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <ServerStatusBanner
              status={readiness.status}
              message={readiness.message}
              onRetry={readiness.retryReadiness}
            />
            {authError && <ErrorState title="Authentication Failed" message={authError} />}

            <FormField label="Email Address" required error={errors.email}>
              <Input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@mru.edu.in"
              />
            </FormField>

            <FormField label="Password" required error={errors.password}>
              <Input
                type="password"
                allowPasswordToggle
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
              />
            </FormField>

            <div className="flex items-center justify-between text-xs">
              <Link to="/forgot-password" className="text-[#F5B041] hover:underline">
                Forgot password?
              </Link>
              <Link to="/register" className="text-[#B8B8B8] hover:text-[#FFFFFF]">
                Need a student account?
              </Link>
            </div>
          </CardContent>

          <CardFooter className="flex-col items-stretch gap-3">
            <Button type="submit" variant="primary" loading={submitting} rightIcon={LogIn}>
              Sign In
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
