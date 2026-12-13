import { Edit3, Plus, Trash2, UserCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  ConfirmDialog,
  ErrorState,
  FileUploadButton,
  FormField,
  Input,
  Modal,
  SectionHeading,
  Select,
  Table,
  Textarea,
} from '../../components/ui';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useToast } from '../../hooks/useToast';
import { adminService } from '../../services/adminService';
import { COMMITTEE_DESIGNATIONS, COMMITTEE_DOMAIN_FOCUS_OPTIONS } from '../../utils/constants';

const DESIGNATION_OPTIONS = COMMITTEE_DESIGNATIONS.map((item) => ({ value: item, label: item }));
const DOMAIN_FOCUS_OPTIONS = COMMITTEE_DOMAIN_FOCUS_OPTIONS.map((item) => ({ value: item, label: item }));

function emptyMember() {
  return {
    fullName: '',
    designation: '',
    domainFocus: '',
    department: '',
    biography: '',
    termYear: '2026-2027',
    photoUrl: '',
    linkedinUrl: '',
    displayOrder: '0',
    active: true,
  };
}

export function AdminCommitteePage() {
  usePageMeta({
    title: 'Committee & Leadership Management',
    description: 'Manage executive committee members, faculty advisors, domain leads, biographies, and committee archives.',
  });

  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rows, setRows] = useState([]);
  const [filterMode, setFilterMode] = useState('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyMember);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  async function loadCommittee() {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.listCommittee();
      setRows(res?.data || []);
    } catch (err) {
      setError(err?.message || 'Unable to load committee roster.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCommittee();
  }, []);

  function openCreate() {
    setEditingId(null);
    setForm(emptyMember());
    setModalOpen(true);
  }

  function openEdit(item) {
    setEditingId(item.id);
    setForm({
      fullName: item.fullName || '',
      designation: item.designation || '',
      domainFocus: item.domainFocus || '',
      department: item.department || '',
      biography: item.biography || '',
      termYear: item.termYear || '2026-2027',
      photoUrl: item.photoUrl || '',
      linkedinUrl: item.linkedinUrl || '',
      displayOrder: String(item.displayOrder ?? 0),
      active: Boolean(item.active),
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.fullName.trim() || !form.designation.trim() || !form.domainFocus.trim()) {
      addToast({
        title: 'Validation',
        message: 'Full name, designation, and domain focus are required.',
        tone: 'warning',
      });
      return;
    }
    setSaving(true);
    const payload = {
      fullName: form.fullName.trim(),
      designation: form.designation.trim(),
      domainFocus: form.domainFocus.trim(),
      department: form.department.trim() || null,
      biography: form.biography.trim() || null,
      termYear: form.termYear.trim() || null,
      photoUrl: form.photoUrl.trim() || null,
      linkedinUrl: form.linkedinUrl.trim() || null,
      displayOrder: Number(form.displayOrder) || 0,
      active: Boolean(form.active),
    };
    try {
      if (editingId) {
        await adminService.updateCommittee(editingId, payload);
        addToast({ title: 'Committee Updated', message: 'Leader profile updated cleanly.', tone: 'success' });
      } else {
        await adminService.createCommittee(payload);
        addToast({ title: 'Committee Member Added', message: 'Profile saved to database.', tone: 'success' });
      }
      setModalOpen(false);
      await loadCommittee();
    } catch (err) {
      addToast({ title: 'Save Failed', message: err?.message || 'Unable to save committee member.', tone: 'warning' });
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminService.deleteCommittee(deleteTarget.id);
      addToast({ title: 'Removed', message: 'Committee member removed.', tone: 'info' });
      setDeleteTarget(null);
      await loadCommittee();
    } catch (err) {
      addToast({ title: 'Delete Failed', message: err?.message || 'Unable to remove record.', tone: 'warning' });
    } finally {
      setSaving(false);
    }
  }

  const visibleRows = rows.filter((r) => {
    if (filterMode === 'ACTIVE') return r.active;
    if (filterMode === 'ARCHIVED') return !r.active;
    return true;
  });

  const designationOptions =
    editingId && form.designation && !COMMITTEE_DESIGNATIONS.includes(form.designation)
      ? [...DESIGNATION_OPTIONS, { value: form.designation, label: `${form.designation} (Existing)` }]
      : DESIGNATION_OPTIONS;

  const domainFocusOptions =
    editingId && form.domainFocus && !COMMITTEE_DOMAIN_FOCUS_OPTIONS.includes(form.domainFocus)
      ? [...DOMAIN_FOCUS_OPTIONS, { value: form.domainFocus, label: `${form.domainFocus} (Existing)` }]
      : DOMAIN_FOCUS_OPTIONS;

  const columns = [
    {
      key: 'fullName',
      header: 'Member',
      render: (row) => (
        <div>
          <span className="block font-medium text-[#FFFFFF]">{row.fullName}</span>
          <span className="block text-xs text-[#B8B8B8]">
            {row.designation} · {row.department || 'MRU'}
          </span>
        </div>
      ),
    },
    {
      key: 'domainFocus',
      header: 'Domain Focus / Term',
      render: (row) => (
        <span className="text-xs text-[#B8B8B8]">
          {row.domainFocus || 'Executive'} · {row.termYear || 'Current'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Visibility',
      render: (row) => (
        <Badge variant={row.active ? 'champagne' : 'outline'}>
          {row.active ? 'Active Roster' : 'Archived'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Operations',
      render: (row) => (
        <div className="flex gap-1.5">
          <Button variant="ghost" size="sm" leftIcon={Edit3} onClick={() => openEdit(row)}>
            Edit
          </Button>
          <Button variant="ghost" size="sm" leftIcon={Trash2} onClick={() => setDeleteTarget(row)}>
            Remove
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <SectionHeading
          as="h1"
          eyebrow="Leadership & Advisors"
          title="Committee &amp; Domain Leads"
          subtitle="Manage faculty advisors, executive office bearers, domain leads, biographies, photographs, and committee archives."
        />
        <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreate}>
          Add Committee Member
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {['ALL', 'ACTIVE', 'ARCHIVED'].map((mode) => (
          <Button
            key={mode}
            variant={filterMode === mode ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setFilterMode(mode)}
          >
            {mode === 'ALL' ? 'All Records' : mode === 'ACTIVE' ? 'Active Roster' : 'Previous Archives'}
          </Button>
        ))}
      </div>

      {error ? (
        <ErrorState title="Committee Unavailable" message={error} onRetry={loadCommittee} />
      ) : (
        <Table
          columns={columns}
          data={visibleRows}
          loading={loading}
          caption="Committee members table"
          emptyTitle="No Committee Profiles"
          emptyDescription="Add verified committee roles or domain leads."
        />
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        size="lg"
        title={editingId ? 'Edit Committee Profile' : 'Add Committee Member'}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="committee-form" variant="primary" size="sm" loading={saving} leftIcon={UserCheck}>
              Save Profile
            </Button>
          </>
        }
      >
        <form id="committee-form" onSubmit={handleSave} noValidate className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Full Name" required>
            <Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          </FormField>
          <FormField label="Designation" required>
            <Select
              required
              value={form.designation}
              onChange={(e) => setForm({ ...form, designation: e.target.value })}
              placeholder="Select designation"
              options={designationOptions}
            />
          </FormField>
          <FormField label="Domain Focus" required>
            <Select
              required
              value={form.domainFocus}
              onChange={(e) => setForm({ ...form, domainFocus: e.target.value })}
              placeholder="Select domain focus"
              options={domainFocusOptions}
            />
          </FormField>
          <FormField label="Department">
            <Input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
          </FormField>
          <FormField label="Term / Archive Year">
            <Input
              value={form.termYear}
              onChange={(e) => setForm({ ...form, termYear: e.target.value })}
              placeholder="2026-2027"
            />
          </FormField>
          <FormField label="Display Order">
            <Input
              type="number"
              value={form.displayOrder}
              onChange={(e) => setForm({ ...form, displayOrder: e.target.value })}
            />
          </FormField>
          <FormField label="Profile Photograph" className="sm:col-span-2">
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                value={form.photoUrl}
                onChange={(e) => setForm({ ...form, photoUrl: e.target.value })}
                placeholder="Image URL or upload portrait..."
              />
              <FileUploadButton
                folder="committee"
                accept="image/png,image/jpeg,image/webp"
                label="Upload Photo"
                onUploaded={(file) => setForm((prev) => ({ ...prev, photoUrl: file.url }))}
              />
            </div>
          </FormField>
          <FormField label="LinkedIn URL" className="sm:col-span-2">
            <Input value={form.linkedinUrl} onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })} />
          </FormField>
          <FormField label="Biography" className="sm:col-span-2">
            <Textarea rows={3} value={form.biography} onChange={(e) => setForm({ ...form, biography: e.target.value })} />
          </FormField>
          <div className="sm:col-span-2">
            <Checkbox
              label="Active committee member (uncheck to move into Committee Archive)"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Remove Committee Profile"
        description={`Remove ${deleteTarget?.fullName || 'this entry'} from committee records?`}
        confirmLabel="Remove"
        loading={saving}
      />
    </div>
  );
}
