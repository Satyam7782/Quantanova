import { Info, KeyRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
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
import { publicService } from '../../services/publicService';

export function ForgotPasswordPage() {
  usePageMeta({
    title: 'Password Recovery',
    description: 'Request a time-limited password recovery token for your MRU–QuantaNova account.',
  });

  const { addToast } = useToast();
  const readiness = useBackendReadiness({ autoCheck: true });
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [serverError, setServerError] = useState('');
  const [submittedMsg, setSubmittedMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [mailDeliveryEnabled, setMailDeliveryEnabled] = useState(null);

  useEffect(() => {
    let active = true;
    publicService
      .getPublicConfig()
      .then((res) => {
        if (!active) return;
        const flag = res?.data?.notes?.mailDeliveryEnabled;
        if (flag === 'false') {
          setMailDeliveryEnabled(false);
        } else if (flag === 'true') {
          setMailDeliveryEnabled(true);
        }
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (submittingRef.current) return;
    setServerError('');
    setSubmittedMsg('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    setError('');
    submittingRef.current = true;
    setSubmitting(true);
    try {
      await readiness.checkReady();
      const res = await authService.requestPasswordRecovery({ email: email.trim() });
      setSubmittedMsg(res?.message || 'Recovery request logged.');
      addToast({ title: 'Recovery Request Logged', message: 'Check with club administration if email delivery is disabled.', tone: 'info' });
    } catch (err) {
      setServerError(formatAuthError(err, 'Unable to submit recovery request.'));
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
            <Badge variant="gold" className="w-fit mb-2">Account Recovery</Badge>
            <CardTitle className="text-xl">Request Password Recovery</CardTitle>
            <CardDescription>
              Issues a single-use 15-minute reset token via approved university email when enabled, or via verified club Super Admin assistance.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <ServerStatusBanner
              status={readiness.status}
              message={readiness.message}
              readyText="Server ready."
              onRetry={readiness.retryReadiness}
            />
            {mailDeliveryEnabled === false && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-lg border border-[#D4AF37]/40 bg-[#0A0A0A] p-3 text-xs text-[#B8B8B8]"
              >
                <Info className="h-4 w-4 text-[#F5B041] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-medium text-[#F5B041]">Automated Recovery Email Disabled</p>
                  <p className="mt-0.5">
                    Outbound recovery email is currently inactive in this environment. Submit your request below or contact a club <code className="text-[#F5B041]">SUPER_ADMIN</code> for a single-use 15-minute reset token via <strong>Users &amp; Roles</strong>.
                  </p>
                </div>
              </div>
            )}
            {serverError && <ErrorState title="Recovery Failed" message={serverError} />}
            {submittedMsg && (
              <div className="space-y-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#000000] p-3.5 text-xs text-[#F5B041]">
                <p>{submittedMsg}</p>
                <p className="text-[#B8B8B8]">
                  If institutional email delivery is disabled in this environment, contact a club <code className="text-[#F5B041]">SUPER_ADMIN</code> to issue a live single-use token from <strong>Users &amp; Roles</strong>.
                </p>
              </div>
            )}

            <FormField label="Registered Email" required error={error}>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@mru.edu.in"
              />
            </FormField>

            <div className="flex items-center justify-between text-xs">
              <Link to="/reset-password" className="text-[#F5B041] hover:underline">
                Already have a reset token?
              </Link>
              <Link to="/login" className="text-[#B8B8B8] hover:text-[#FFFFFF]">
                Back to Sign In
              </Link>
            </div>
          </CardContent>

          <CardFooter className="flex-col items-stretch">
            <Button type="submit" variant="primary" loading={submitting} rightIcon={KeyRound}>
              Submit Recovery Request
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
