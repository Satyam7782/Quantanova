import { Check, Copy, ExternalLink, KeyRound, Plus, ShieldAlert, UserCog } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  ErrorState,
  FormField,
  Input,
  Modal,
  Pagination,
  SectionHeading,
  Select,
  Table,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useToast } from '../../hooks/useToast';
import { adminService } from '../../services/adminService';

const ALL_ROLES = [
  { value: 'SUPER_ADMIN', label: 'SUPER_ADMIN (Full Access)' },
  { value: 'PRESIDENT', label: 'PRESIDENT' },
  { value: 'VICE_PRESIDENT', label: 'VICE_PRESIDENT' },
  { value: 'TECHNICAL_ADMIN', label: 'TECHNICAL_ADMIN' },
  { value: 'EVENT_ADMIN', label: 'EVENT_ADMIN' },
  { value: 'MEDIA_ADMIN', label: 'MEDIA_ADMIN' },
  { value: 'MEMBER', label: 'MEMBER (Ordinary)' },
  { value: 'STUDENT', label: 'STUDENT (Ordinary)' },
];

const ADMIN_ONLY_ROLES = ALL_ROLES.slice(0, 6);

function emptyAdminForm() {
  return {
    fullName: '',
    email: '',
    studentId: '',
    department: 'Administration',
    password: '',
    role: 'EVENT_ADMIN',
  };
}

export function AdminUsersPage() {
  usePageMeta({
    title: 'Admin Users & RBAC Governance',
    description: 'Provision internal administrator accounts, assign roles, and enforce active status policies.',
  });

  const { user: currentUser } = useAuth();
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [users, setUsers] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(emptyAdminForm);
  const [saving, setSaving] = useState(false);

  const [editTarget, setEditTarget] = useState(null);
  const [nextRole, setNextRole] = useState('STUDENT');
  const [nextActive, setNextActive] = useState(true);
  const [recoveryTarget, setRecoveryTarget] = useState(null);
  const [recoveryResult, setRecoveryResult] = useState(null);
  const [issuingRecovery, setIssuingRecovery] = useState(false);
  const [copiedKind, setCopiedKind] = useState('');

  async function loadUsers(targetPage = page) {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.listUsers({ page: targetPage - 1, size: 15 });
      setUsers(res?.data?.content || []);
      setTotalPages(Math.max(1, res?.data?.totalPages || 1));
    } catch (err) {
      setError(err?.message || 'Unable to load user accounts.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers(page);
  }, [page]);

  async function handleCreateAdmin(e) {
    e.preventDefault();
    if (!createForm.fullName.trim() || !createForm.email.trim() || createForm.password.length < 8) {
      addToast({ title: 'Validation', message: 'Full name, email, and 8+ character password are required.', tone: 'warning' });
      return;
    }
    setSaving(true);
    try {
      await adminService.createAdminUser({
        fullName: createForm.fullName.trim(),
        email: createForm.email.trim(),
        studentId: createForm.studentId.trim() || null,
        department: createForm.department.trim() || 'Administration',
        password: createForm.password,
        role: createForm.role,
      });
      addToast({ title: 'Administrator Provisioned', message: `${createForm.email} created as ${createForm.role}.`, tone: 'success' });
      setCreateOpen(false);
      setCreateForm(emptyAdminForm());
      await loadUsers(page);
    } catch (err) {
      addToast({ title: 'Provisioning Failed', message: err?.message || 'Unable to create administrator.', tone: 'warning' });
    } finally {
      setSaving(false);
    }
  }

  function openRoleModal(u) {
    setEditTarget(u);
    setNextRole(u.role);
    setNextActive(Boolean(u.active));
  }

  async function handleUpdateRole(e) {
    e.preventDefault();
    if (!editTarget) return;
    setSaving(true);
    try {
      await adminService.updateUserRole(editTarget.id, { role: nextRole, active: nextActive });
      addToast({ title: 'Account Updated', message: `${editTarget.fullName} updated to ${nextRole}.`, tone: 'success' });
      setEditTarget(null);
      await loadUsers(page);
    } catch (err) {
      addToast({ title: 'Update Blocked', message: err?.message || 'Unable to update user role.', tone: 'warning' });
    } finally {
      setSaving(false);
    }
  }

  async function handleIssueRecoveryToken(u) {
    setRecoveryTarget(u);
    setRecoveryResult(null);
    setIssuingRecovery(true);
    try {
      const res = await adminService.issueRecoveryToken(u.id);
      setRecoveryResult(res?.data || null);
      addToast({ title: 'Recovery Token Issued', message: 'Single-use 15-minute token ready for verified handoff.', tone: 'success' });
    } catch (err) {
      addToast({ title: 'Recovery Failed', message: err?.message || 'Unable to generate recovery token.', tone: 'warning' });
      setRecoveryTarget(null);
    } finally {
      setIssuingRecovery(false);
    }
  }

  const closeCreateModal = useCallback(() => setCreateOpen(false), []);
  const closeEditModal = useCallback(() => setEditTarget(null), []);
  const closeRecoveryModal = useCallback(() => {
    setRecoveryTarget(null);
    setRecoveryResult(null);
    setCopiedKind('');
  }, []);

  async function copyRecoveryValue(kind, text) {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setCopiedKind(kind);
        addToast({ title: 'Copied', message: `${kind === 'link' ? 'Reset link' : 'Recovery token'} copied to clipboard.`, tone: 'success' });
      }
    } catch {
      addToast({ title: 'Copy Manually', message: 'Clipboard access blocked; copy directly from the box.', tone: 'info' });
    }
  }

  const isSuperAdmin = currentUser?.role === 'SUPER_ADMIN';

  const columns = [
    {
      key: 'user',
      header: 'Account',
      render: (row) => (
        <div>
          <span className="block font-medium text-[#FFFFFF]">{row.fullName}</span>
          <span className="block text-xs text-[#B8B8B8]">
            {row.email} {row.studentId ? `· ${row.studentId}` : ''}
          </span>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (row) => <Badge variant={row.role === 'SUPER_ADMIN' ? 'champagne' : 'gold'}>{row.role}</Badge>,
    },
    {
      key: 'active',
      header: 'Status',
      render: (row) => <Badge variant={row.active ? 'champagne' : 'outline'}>{row.active ? 'Active' : 'Disabled'}</Badge>,
    },
    {
      key: 'actions',
      header: 'Governance',
      render: (row) =>
        isSuperAdmin ? (
          <div className="flex flex-wrap gap-1">
            <Button variant="ghost" size="sm" leftIcon={UserCog} onClick={() => openRoleModal(row)}>
              Manage Role
            </Button>
            {row.active && (
              <Button variant="outline" size="sm" leftIcon={KeyRound} onClick={() => handleIssueRecoveryToken(row)}>
                Recovery Token
              </Button>
            )}
          </div>
        ) : (
          <span className="text-xs text-[#B8B8B8]">Super Admin Only</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <SectionHeading
          as="h1"
          eyebrow="Access Control"
          title="Admin User &amp; Role Management"
          subtitle="Provision internal administrator accounts, assign approved RBAC roles, and disable compromised accounts."
        />
        {isSuperAdmin && (
          <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => setCreateOpen(true)}>
            Create Admin Account
          </Button>
        )}
      </div>

      <Card className="p-4 flex items-start gap-3">
        <ShieldAlert className="h-4 w-4 text-[#F5B041] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-xs text-[#B8B8B8]">
          <strong className="text-[#FFFFFF]">Safeguard Active:</strong> Public registration cannot create admin accounts.
          Demoting or disabling the last active <code className="text-[#F5B041]">SUPER_ADMIN</code> is strictly blocked on the backend.
        </p>
      </Card>

      {error ? (
        <ErrorState title="Users Unavailable" message={error} onRetry={() => loadUsers(page)} />
      ) : (
        <Table
          columns={columns}
          data={users}
          loading={loading}
          caption="User roles and permissions table"
          emptyTitle="No Users Found"
          emptyDescription="Registered students and provisioned administrators will appear here."
        />
      )}

      <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />

      <Modal
        isOpen={createOpen}
        onClose={closeCreateModal}
        size="md"
        title="Provision Administrator Account"
        description="Creates an administrative account directly in MySQL. Never exposed to public routes."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={closeCreateModal}>
              Cancel
            </Button>
            <Button type="submit" form="create-admin-form" variant="primary" size="sm" loading={saving} leftIcon={KeyRound}>
              Create Admin
            </Button>
          </>
        }
      >
        <form id="create-admin-form" onSubmit={handleCreateAdmin} className="space-y-4">
          <FormField label="Full Name" required>
            <Input
              value={createForm.fullName}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, fullName: e.target.value }))}
            />
          </FormField>
          <FormField label="Institutional Email" required>
            <Input
              type="email"
              value={createForm.email}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, email: e.target.value }))}
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="ID / Code">
              <Input
                value={createForm.studentId}
                onChange={(e) => setCreateForm((prev) => ({ ...prev, studentId: e.target.value }))}
              />
            </FormField>
            <FormField label="Department">
              <Input
                value={createForm.department}
                onChange={(e) => setCreateForm((prev) => ({ ...prev, department: e.target.value }))}
              />
            </FormField>
          </div>
          <FormField label="Assigned Admin Role" required>
            <Select
              value={createForm.role}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, role: e.target.value }))}
              placeholder={null}
              options={ADMIN_ONLY_ROLES}
            />
          </FormField>
          <FormField label="Temporary Password" required helperText="Minimum 8 characters (BCrypt cost 12)">
            <Input
              type="password"
              value={createForm.password}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, password: e.target.value }))}
            />
          </FormField>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(editTarget)}
        onClose={closeEditModal}
        size="sm"
        title={editTarget ? `Update ${editTarget.fullName}` : ''}
        description={editTarget?.email || ''}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={closeEditModal}>
              Cancel
            </Button>
            <Button type="submit" form="edit-role-form" variant="primary" size="sm" loading={saving}>
              Apply Policy
            </Button>
          </>
        }
      >
        <form id="edit-role-form" onSubmit={handleUpdateRole} className="space-y-4">
          <FormField label="Account Role">
            <Select
              value={nextRole}
              onChange={(e) => setNextRole(e.target.value)}
              placeholder={null}
              options={ALL_ROLES}
            />
          </FormField>
          <Checkbox
            label="Account Active (uncheck to disable access)"
            checked={nextActive}
            onChange={(e) => setNextActive(e.target.checked)}
          />
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(recoveryTarget)}
        onClose={closeRecoveryModal}
        size="md"
        title={recoveryTarget ? `Assisted Recovery — ${recoveryTarget.fullName}` : 'Assisted Recovery'}
        description="Single-use 15-minute reset token. Deliver strictly after verifying student identity."
        footer={
          <Button variant="primary" size="sm" onClick={closeRecoveryModal}>
            Done
          </Button>
        }
      >
        {issuingRecovery ? (
          <p className="text-sm text-[#B8B8B8]">Generating cryptographically random recovery token...</p>
        ) : recoveryResult ? (
          <div className="space-y-3 text-xs">
            <p className="text-[#B8B8B8]">
              Account: <span className="font-mono text-[#FFFFFF]">{recoveryResult.email}</span>
            </p>
            <p className="text-[#B8B8B8]">
              Expires at: <span className="font-mono text-[#F5B041]">{recoveryResult.expiresAt}</span>
            </p>
            <div className="rounded-lg border border-[#D4AF37]/40 bg-[#000000] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] uppercase tracking-wider text-[#B8B8B8]">
                  Single-Use Token (Shown Once)
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  leftIcon={copiedKind === 'token' ? Check : Copy}
                  onClick={() => copyRecoveryValue('token', recoveryResult.recoveryToken)}
                >
                  {copiedKind === 'token' ? 'Copied' : 'Copy Token'}
                </Button>
              </div>
              <code className="block break-all font-mono text-xs text-[#FFFFFF]">
                {recoveryResult.recoveryToken}
              </code>
            </div>
            <div className="rounded-lg border border-[#D4AF37]/25 bg-[#000000] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] uppercase tracking-wider text-[#B8B8B8]">
                  Direct Reset Link
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    leftIcon={copiedKind === 'link' ? Check : Copy}
                    onClick={() =>
                      copyRecoveryValue(
                        'link',
                        `${window.location.origin}/reset-password?token=${encodeURIComponent(recoveryResult.recoveryToken)}`,
                      )
                    }
                  >
                    {copiedKind === 'link' ? 'Copied' : 'Copy Link'}
                  </Button>
                  <a
                    href={`/reset-password?token=${encodeURIComponent(recoveryResult.recoveryToken)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#F5B041] hover:underline"
                  >
                    Open <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
              <code className="block break-all font-mono text-[11px] text-[#B8B8B8]">
                {`${window.location.origin}/reset-password?token=${encodeURIComponent(recoveryResult.recoveryToken)}`}
              </code>
            </div>
            <p className="text-[#B8B8B8]">
              Generating a new token automatically supersedes any earlier token for this account. Only the SHA-256 hash is stored in MySQL.
            </p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
