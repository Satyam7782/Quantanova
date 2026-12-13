import { KeyRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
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
import { useBackendReadiness } from '../../hooks/useBackendReadiness';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useToast } from '../../hooks/useToast';
import { authService, formatAuthError } from '../../services/authService';

function extractResetToken(rawValue) {
  const cleaned = String(rawValue || '')
    .trim()
    .replace(/^['"`]+|['"`]+$/g, '');
  if (!cleaned) return '';

  if (cleaned.includes('token=')) {
    try {
      const normalizedUrl = cleaned.startsWith('http://') || cleaned.startsWith('https://')
        ? cleaned
        : `https://placeholder.local/${cleaned.replace(/^\/+/, '')}`;
      const parsed = new URL(normalizedUrl);
      const fromUrl = parsed.searchParams.get('token');
      if (fromUrl) return fromUrl.trim();
    } catch {
      const match = cleaned.match(/[?&#]token=([^&#]+)/i);
      if (match?.[1]) {
        try {
          return decodeURIComponent(match[1]).trim();
        } catch {
          return match[1].trim();
        }
      }
    }
  }
  return cleaned;
}

export function ResetPasswordPage() {
  usePageMeta({
    title: 'Reset Password',
    description: 'Complete password reset using an unexpired recovery token.',
  });

  const [searchParams] = useSearchParams();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const readiness = useBackendReadiness({ autoCheck: true });

  const urlToken = searchParams.get('token') || '';
  const [token, setToken] = useState(() => extractResetToken(urlToken));
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (urlToken) {
      setToken(extractResetToken(urlToken));
    }
  }, [urlToken]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (submittingRef.current) return;
    setServerError('');
    const normalizedToken = extractResetToken(token);
    const next = {};
    if (!normalizedToken) next.token = 'Recovery token is required.';
    if (newPassword.length < 8) next.newPassword = 'New password must be at least 8 characters.';
    if (newPassword !== confirmPassword) next.confirmPassword = 'Passwords do not match.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    submittingRef.current = true;
    setSubmitting(true);
    try {
      await readiness.checkReady();
      await authService.resetPassword({ token: normalizedToken, newPassword });
      addToast({ title: 'Password Reset', message: 'You may now sign in with your new password.', tone: 'success' });
      navigate('/login', { replace: true });
    } catch (err) {
      setServerError(formatAuthError(err, 'Reset token is invalid or expired.'));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card>
        <form onSubmit={handleSubmit} noValidate>
          <CardHeader>
            <Badge variant="gold" className="w-fit mb-2">Token Verification</Badge>
            <CardTitle as="h1" className="text-xl">Reset Your Password</CardTitle>
            <CardDescription>Enter your recovery token and choose a new password.</CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <ServerStatusBanner
              status={readiness.status}
              message={readiness.message}
              readyText="Server ready."
              onRetry={readiness.retryReadiness}
            />
            {serverError && <ErrorState title="Reset Failed" message={serverError} />}

            <FormField label="Recovery Token" required error={errors.token}>
              <Input value={token} onChange={(e) => setToken(e.target.value)} placeholder="Paste recovery token" />
            </FormField>

            <FormField label="New Password" required error={errors.newPassword}>
              <Input
                type="password"
                allowPasswordToggle
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
              />
            </FormField>

            <FormField label="Confirm New Password" required error={errors.confirmPassword}>
              <Input
                type="password"
                allowPasswordToggle
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
              />
            </FormField>

            <div className="text-xs">
              <Link to="/login" className="text-[#B8B8B8] hover:text-[#FFFFFF]">
                Back to Sign In
              </Link>
            </div>
          </CardContent>

          <CardFooter className="flex-col items-stretch">
            <Button type="submit" variant="primary" loading={submitting} rightIcon={KeyRound}>
              Reset Password
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
