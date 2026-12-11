import { KeyRound } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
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
import { usePageMeta } from '../../hooks/usePageMeta';
import { useToast } from '../../hooks/useToast';
import { authService } from '../../services/authService';

export function ForgotPasswordPage() {
  usePageMeta({
    title: 'Password Recovery',
    description: 'Request a time-limited password recovery token for your MRU–QuantaNova account.',
  });

  const { addToast } = useToast();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [serverError, setServerError] = useState('');
  const [submittedMsg, setSubmittedMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    setSubmittedMsg('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await authService.requestPasswordRecovery({ email: email.trim() });
      setSubmittedMsg(res?.message || 'Recovery request logged.');
      addToast({ title: 'Recovery Request Logged', message: 'Check with club administration if email delivery is disabled.', tone: 'info' });
    } catch (err) {
      setServerError(err?.message || 'Unable to submit recovery request.');
    } finally {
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
