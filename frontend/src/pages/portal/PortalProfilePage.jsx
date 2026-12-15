import { KeyRound, Pencil, Save, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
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
import { RoleBadge } from '../../components/ui/RoleBadge';
import { UserAvatar } from '../../components/ui/UserAvatar';
import { useAuth } from '../../hooks/useAuth';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useToast } from '../../hooks/useToast';
import { authService, formatAuthError } from '../../services/authService';
import { ensureBackendReady } from '../../services/backendReadiness';
import { studentService } from '../../services/studentService';

export function PortalProfilePage() {
  usePageMeta({
    title: 'My Profile & Security',
    description: 'View personal account details, update profile photo and permitted fields, or change your password.',
  });

  const { logout, refreshProfile } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    department: '',
    academicYear: '',
    phone: '',
    avatarUrl: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef(null);

  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwdError, setPwdError] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);
  const savingPwdRef = useRef(false);

  function syncFormFromProfile(userRecord) {
    setForm({
      fullName: userRecord?.fullName || '',
      department: userRecord?.department || '',
      academicYear: userRecord?.academicYear || '',
      phone: userRecord?.phone || '',
      avatarUrl: userRecord?.avatarUrl || '',
    });
  }

  async function loadProfile() {
    setLoading(true);
    setLoadError('');
    try {
      const res = await studentService.getProfile();
      const u = res?.data;
      setProfile(u);
      syncFormFromProfile(u);
    } catch (err) {
      setLoadError(err?.message || 'Unable to load profile.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProfile();
  }, []);

  function handleStartEdit() {
    syncFormFromProfile(profile);
    setEditing(true);
  }

  function handleCancelEdit() {
    syncFormFromProfile(profile);
    setEditing(false);
  }

  async function handleAvatarFileChange(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingAvatar(true);
    try {
      const res = await studentService.uploadAvatar(file);
      const uploadedUrl = res?.data?.url;
      if (!uploadedUrl) {
        throw new Error('Upload succeeded without returning an image URL.');
      }
      setForm((prev) => ({ ...prev, avatarUrl: uploadedUrl }));
      addToast({
        title: 'Photo Ready',
        message: 'Profile photo uploaded. Click Save Changes to apply it.',
        tone: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Avatar Upload Failed',
        message: err?.message || 'Unable to upload profile image.',
        tone: 'warning',
      });
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    if (!form.fullName.trim() || !form.department.trim() || !form.academicYear.trim()) {
      addToast({
        title: 'Validation',
        message: 'Full name, department, and academic year are required.',
        tone: 'warning',
      });
      return;
    }
    setSavingProfile(true);
    try {
      const res = await studentService.updateProfile({
        fullName: form.fullName.trim(),
        department: form.department.trim(),
        academicYear: form.academicYear.trim(),
        phone: form.phone.trim() || null,
        avatarUrl: form.avatarUrl ? form.avatarUrl.trim() : '',
      });
      const updated = res?.data;
      setProfile(updated);
      syncFormFromProfile(updated);
      setEditing(false);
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

  const activeAvatar = editing ? form.avatarUrl : profile?.avatarUrl;

  return (
    <div className="space-y-10">
      <SectionHeading
        as="h1"
        eyebrow="My Profile"
        title="Profile &amp; Security Settings"
        subtitle="Review your QuantaNova identity, manage your profile photo and permitted details, or update your password."
      />

      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <UserAvatar fullName={editing ? form.fullName : profile?.fullName} avatarUrl={activeAvatar} size="xl" />
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-lg font-semibold text-[#F5F5F5]">{profile?.fullName}</h2>
                  <RoleBadge role={profile?.role} />
                </div>
                <p className="text-xs text-[#A3A3A3]">{profile?.email}</p>
                {profile?.studentId && (
                  <p className="text-xs text-[#D8BD83]">ID: {profile.studentId}</p>
                )}
              </div>
            </div>

            {!editing && (
              <Button type="button" variant="outline" size="sm" leftIcon={Pencil} onClick={handleStartEdit}>
                Edit Profile
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <form onSubmit={handleSaveProfile}>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Personal Details</CardTitle>
                <RoleBadge role={profile?.role} />
              </div>
              <CardDescription>
                Institutional email, student ID, and assigned account role are read-only for security.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {editing && (
                <div className="rounded-lg border border-[#D4AF37]/25 bg-[#101010] p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#F5F5F5]">Profile Photo</span>
                    <div className="flex items-center gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        aria-label="Upload profile photo"
                        onChange={handleAvatarFileChange}
                        className="hidden"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        loading={uploadingAvatar}
                        leftIcon={Upload}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Upload Photo
                      </Button>
                      {form.avatarUrl && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          leftIcon={Trash2}
                          onClick={() => setForm((prev) => ({ ...prev, avatarUrl: '' }))}
                        >
                          Remove Photo
                        </Button>
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-[#A3A3A3]">
                    Accepted formats: JPG, PNG, WebP. Click Save Changes to apply updates.
                  </p>
                </div>
              )}

              <FormField label="University Email (Read-only)">
                <Input value={profile?.email || ''} disabled />
              </FormField>
              <FormField label="Student ID (Read-only)">
                <Input value={profile?.studentId || '—'} disabled />
              </FormField>
              <FormField label="Account Role (Read-only)">
                <Input value={profile?.role || ''} disabled />
              </FormField>
              <FormField label="Full Name" required>
                <Input
                  value={form.fullName}
                  disabled={!editing}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                />
              </FormField>
              <FormField label="Department" required>
                <Input
                  value={form.department}
                  disabled={!editing}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                />
              </FormField>
              <FormField label="Academic Year" required>
                <Input
                  value={form.academicYear}
                  disabled={!editing}
                  onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                />
              </FormField>
              <FormField label="Contact Phone">
                <Input
                  value={form.phone}
                  disabled={!editing}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </FormField>
            </CardContent>
            <CardFooter className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[#A3A3A3]">
                {editing ? 'Editing personal profile fields' : 'Click Edit Profile to make changes'}
              </span>
              {editing && (
                <div className="flex items-center gap-2">
                  <Button type="button" variant="ghost" size="sm" leftIcon={X} onClick={handleCancelEdit}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    loading={savingProfile}
                    disabled={uploadingAvatar}
                    leftIcon={Save}
                  >
                    Save Changes
                  </Button>
                </div>
              )}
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
              <span className="text-xs text-[#A3A3A3]">Hashed with BCrypt (cost 12)</span>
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
