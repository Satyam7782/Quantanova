import { KeyRound, Save } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  LoadingState,
  SectionHeading,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useToast } from '../../hooks/useToast';
import { authService, formatAuthError } from '../../services/authService';
import { ensureBackendReady } from '../../services/backendReadiness';
import { studentService } from '../../services/studentService';

export function PortalProfilePage() {
  usePageMeta({
    title: 'My Profile & Security',
    description: 'View personal account details, update profile fields, and change your password.',
  });

  const { logout, refreshProfile } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ fullName: '', department: '', academicYear: '', phone: '' });
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwdError, setPwdError] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);
  const savingPwdRef = useRef(false);

  async function loadProfile() {
    setLoading(true);
    setLoadError('');
    try {
      const res = await studentService.getProfile();
      const u = res?.data;
      setProfile(u);
      setForm({
        fullName: u?.fullName || '',
        department: u?.department || '',
        academicYear: u?.academicYear || '',
        phone: u?.phone || '',
      });
    } catch (err) {
      setLoadError(err?.message || 'Unable to load profile.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProfile();
  }, []);

  async function handleSaveProfile(e) {
    e.preventDefault();
    if (!form.fullName.trim() || !form.department.trim() || !form.academicYear.trim()) {
      addToast({ title: 'Validation', message: 'Name, department, and academic year are required.', tone: 'warning' });
      return;
    }
    setSavingProfile(true);
    try {
      const res = await studentService.updateProfile({
        fullName: form.fullName.trim(),
        department: form.department.trim(),
        academicYear: form.academicYear.trim(),
        phone: form.phone.trim() || null,
      });
      setProfile(res?.data);
      await refreshProfile();
      addToast({ title: 'Profile Updated', message: 'Your personal details have been saved.', tone: 'success' });
    } catch (err) {
      addToast({ title: 'Update Failed', message: err?.message || 'Unable to update profile.', tone: 'warning' });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    if (savingPwdRef.current) return;
    setPwdError('');
    if (!pwdForm.currentPassword) {
      setPwdError('Enter your current password.');
      return;
    }
    if (pwdForm.newPassword.length < 8) {
      setPwdError('New password must be at least 8 characters.');
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setPwdError('New passwords do not match.');
      return;
    }

    savingPwdRef.current = true;
    setSavingPwd(true);
    try {
      await ensureBackendReady();
      await authService.changePassword({
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      addToast({
        title: 'Password Updated',
        message: 'All sessions revoked. Please sign in with your new password.',
        tone: 'success',
      });
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      setPwdError(formatAuthError(err, 'Unable to change password.'));
    } finally {
      savingPwdRef.current = false;
      setSavingPwd(false);
    }
  }

  if (loading) return <LoadingState message="Loading profile..." />;
  if (loadError) return <ErrorState title="Profile Unavailable" message={loadError} onRetry={loadProfile} />;

  return (
    <div className="space-y-10">
      <SectionHeading
        as="h1"
        eyebrow="Account Settings"
        title="Profile &amp; Password Management"
        subtitle="Review read-only institutional identifiers, update permitted contact details, or rotate your password."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <form onSubmit={handleSaveProfile}>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Personal Details</CardTitle>
                <Badge variant="gold">{profile?.role}</Badge>
              </div>
              <CardDescription>Email and Student ID are locked to preserve academic integrity.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField label="University Email (Read-only)">
                <Input value={profile?.email || ''} disabled />
              </FormField>
              <FormField label="Student ID (Read-only)">
                <Input value={profile?.studentId || ''} disabled />
              </FormField>
              <FormField label="Full Name" required>
                <Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
              </FormField>
              <FormField label="Department" required>
                <Input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
              </FormField>
              <FormField label="Academic Year" required>
                <Input value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })} />
              </FormField>
              <FormField label="Contact Phone">
                <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </FormField>
            </CardContent>
            <CardFooter>
              <span className="text-xs text-[#B8B8B8]">Saved to MySQL users table</span>
              <Button type="submit" variant="primary" size="sm" loading={savingProfile} leftIcon={Save}>
                Save Changes
              </Button>
            </CardFooter>
          </form>
        </Card>

        <Card>
          <form onSubmit={handleChangePassword}>
            <CardHeader>
              <CardTitle>Change Password</CardTitle>
              <CardDescription>
                Rotating your password invalidates all active refresh tokens immediately.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {pwdError && <ErrorState title="Password Error" message={pwdError} />}
              <FormField label="Current Password" required>
                <Input
                  type="password"
                  allowPasswordToggle
                  value={pwdForm.currentPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                />
              </FormField>
              <FormField label="New Password" required helperText="Minimum 8 characters.">
                <Input
                  type="password"
                  allowPasswordToggle
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                />
              </FormField>
              <FormField label="Confirm New Password" required>
                <Input
                  type="password"
                  allowPasswordToggle
                  value={pwdForm.confirmPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                />
              </FormField>
            </CardContent>
            <CardFooter>
              <span className="text-xs text-[#B8B8B8]">Hashed with BCrypt (cost 12)</span>
              <Button type="submit" variant="outline" size="sm" loading={savingPwd} leftIcon={KeyRound}>
                Update Password
              </Button>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}
