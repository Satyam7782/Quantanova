import { UserPlus } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
  Select,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useBackendReadiness } from '../../hooks/useBackendReadiness';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useToast } from '../../hooks/useToast';
import { AUTH_REQUEST_TIMEOUT_MS, ensureCsrfCookie } from '../../services/apiClient';
import { formatAuthError } from '../../services/authService';

const ACADEMIC_YEARS = [
  { value: '1st Year', label: '1st Year' },
  { value: '2nd Year', label: '2nd Year' },
  { value: '3rd Year', label: '3rd Year' },
  { value: '4th Year', label: '4th Year' },
  { value: 'Postgraduate', label: 'Postgraduate' },
];

export function RegisterPage() {
  usePageMeta({
    title: 'Student Registration',
    description: 'Create an official MRU–QuantaNova student portal account.',
  });

  const { register } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const readiness = useBackendReadiness({ autoCheck: true });

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    studentId: '',
    department: '',
    academicYear: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  function validate() {
    const next = {};
    if (form.fullName.trim().length < 2) next.fullName = 'Full name must be at least 2 characters.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Enter a valid university email.';
    if (form.studentId.trim().length < 4) next.studentId = 'Student ID must be at least 4 characters.';
    if (!form.department.trim()) next.department = 'Department is required.';
    if (!form.academicYear) next.academicYear = 'Select your academic year.';
    if (form.phone.trim() && form.phone.trim().length < 8) next.phone = 'Enter a valid contact number.';
    if (form.password.length < 8) next.password = 'Password must be at least 8 characters.';
    if (form.password !== form.confirmPassword) next.confirmPassword = 'Passwords do not match.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submittingRef.current) return;
    setServerError('');
    if (!validate()) return;

    submittingRef.current = true;
    setSubmitting(true);
    try {
      await readiness.checkReady();
      await ensureCsrfCookie({ required: false, timeoutMs: AUTH_REQUEST_TIMEOUT_MS });
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        studentId: form.studentId.trim(),
        department: form.department.trim(),
        academicYear: form.academicYear,
        phone: form.phone.trim() || undefined,
        password: form.password,
      });
      addToast({
        title: 'Account Created',
        message: 'Welcome to the MRU–QuantaNova Student Portal.',
        tone: 'success',
      });
      navigate('/portal', { replace: true });
    } catch (err) {
      if (err?.fieldErrors) {
        setErrors((prev) => ({ ...prev, ...err.fieldErrors }));
      }
      setServerError(formatAuthError(err, 'Registration failed.'));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <Card goldAccent>
        <form onSubmit={handleSubmit} noValidate>
          <CardHeader>
            <Badge variant="gold" className="w-fit mb-2">
              Student Account Only
            </Badge>
            <CardTitle as="h1" className="text-2xl">Create Student Account</CardTitle>
            <CardDescription>
              Register for the MRU–QuantaNova Student Portal to apply for membership and register for events.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <ServerStatusBanner
              status={readiness.status}
              message={readiness.message}
              readyText="Server ready. You can now create your account."
              onRetry={readiness.retryReadiness}
            />
            {serverError && <ErrorState title="Registration Error" message={serverError} />}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Full Name" required error={errors.fullName}>
                <Input
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="Your full name"
                />
              </FormField>

              <FormField
                label="University Email"
                required
                helperText="Institutional domain validation is configurable by club administrators."
                error={errors.email}
              >
                <Input
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="student@mru.edu.in"
                />
              </FormField>

              <FormField label="Student ID" required error={errors.studentId}>
                <Input
                  value={form.studentId}
                  onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                  placeholder="e.g. MRU2601"
                />
              </FormField>

              <FormField label="Department" required error={errors.department}>
                <Input
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  placeholder="e.g. CSE / AI & ML / ECE"
                />
              </FormField>

              <FormField label="Academic Year" required error={errors.academicYear}>
                <Select
                  value={form.academicYear}
                  onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                  placeholder="Select year"
                  options={ACADEMIC_YEARS}
                />
              </FormField>

              <FormField label="Contact Number" error={errors.phone}>
                <Input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91-XXXXXXXXXX"
                />
              </FormField>

              <FormField label="Password" required helperText="Minimum 8 characters." error={errors.password}>
                <Input
                  type="password"
                  allowPasswordToggle
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Minimum 8 characters"
                />
              </FormField>

              <FormField label="Confirm Password" required error={errors.confirmPassword}>
                <Input
                  type="password"
                  allowPasswordToggle
                  autoComplete="new-password"
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  placeholder="Re-enter password"
                />
              </FormField>
            </div>
          </CardContent>

          <CardFooter>
            <span className="text-xs text-[#B8B8B8]">
              Already registered?{' '}
              <Link to="/login" className="text-[#F5B041] hover:underline">
                Sign in
              </Link>
            </span>
            <Button type="submit" variant="primary" loading={submitting} rightIcon={UserPlus}>
              Create Account
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
