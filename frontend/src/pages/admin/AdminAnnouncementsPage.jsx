import { Archive, CheckCircle2, Edit3, EyeOff, Megaphone, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Checkbox,
  ConfirmDialog,
  ErrorState,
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

const PRIORITY_OPTIONS = [
  { value: 'LOW', label: 'Low' },
  { value: 'NORMAL', label: 'Normal' },
  { value: 'HIGH', label: 'High (Important)' },
  { value: 'URGENT', label: 'Urgent Banner' },
];

function emptyAnnouncement() {
  return {
    title: '',
    content: '',
    priority: 'NORMAL',
    published: true,
    archived: false,
    expiresAt: '',
  };
}

export function AdminAnnouncementsPage() {
  usePageMeta({
    title: 'Announcements & Bulletins',
    description: 'Create, publish, archive, and manage visibility of club announcements.',
  });

  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [items, setItems] = useState([]);
  const [filterTab, setFilterTab] = useState('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyAnnouncement);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  async function loadAnnouncements() {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.listAnnouncements();
      setItems(res?.data || []);
    } catch (err) {
      setError(err?.message || 'Unable to load announcements.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAnnouncements();
  }, []);

  function openCreate() {
    setEditingId(null);
    setForm(emptyAnnouncement());
    setModalOpen(true);
  }

  function openEdit(item) {
    setEditingId(item.id);
    setForm({
      title: item.title || '',
      content: item.content || '',
      priority: item.priority || 'NORMAL',
      published: Boolean(item.published),
      archived: Boolean(item.archived),
      expiresAt: item.expiresAt ? new Date(item.expiresAt).toISOString().slice(0, 16) : '',
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      addToast({ title: 'Validation', message: 'Title and message content are required.', tone: 'warning' });
      return;
    }
    setSaving(true);
    const payload = {
      title: form.title.trim(),
      content: form.content.trim(),
      priority: form.priority,
      published: Boolean(form.published),
      archived: Boolean(form.archived),
      expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
    };
    try {
      if (editingId) {
        await adminService.updateAnnouncement(editingId, payload);
        addToast({ title: 'Updated', message: 'Announcement saved.', tone: 'success' });
      } else {
        await adminService.createAnnouncement(payload);
        addToast({ title: 'Created', message: 'Announcement created.', tone: 'success' });
      }
      setModalOpen(false);
      await loadAnnouncements();
    } catch (err) {
      addToast({ title: 'Save Failed', message: err?.message || 'Unable to save announcement.', tone: 'warning' });
    } finally {
      setSaving(false);
    }
  }

  async function handleState(id, params, toastTitle) {
    try {
      await adminService.setAnnouncementState(id, params);
      addToast({ title: toastTitle, message: 'Visibility updated.', tone: 'success' });
      await loadAnnouncements();
    } catch (err) {
      addToast({ title: 'Update Failed', message: err?.message || 'Unable to update state.', tone: 'warning' });
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminService.deleteAnnouncement(deleteTarget.id);
      addToast({ title: 'Deleted', message: 'Announcement removed.', tone: 'info' });
      setDeleteTarget(null);
      await loadAnnouncements();
    } catch (err) {
      addToast({ title: 'Delete Failed', message: err?.message || 'Unable to delete.', tone: 'warning' });
    } finally {
      setSaving(false);
    }
  }

  const visibleItems = items.filter((a) => {
    if (filterTab === 'PUBLISHED') return a.published && !a.archived;
    if (filterTab === 'ARCHIVED') return a.archived;
    return true;
  });

  const columns = [
    {
      key: 'title',
      header: 'Announcement',
      render: (row) => (
        <div>
          <span className="block font-medium text-[#FFFFFF]">{row.title}</span>
          <span className="block text-xs text-[#B8B8B8] line-clamp-1">{row.content}</span>
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (row) => (
        <Badge variant={['HIGH', 'URGENT'].includes(row.priority) ? 'gold' : 'outline'}>{row.priority}</Badge>
      ),
    },
    {
      key: 'state',
      header: 'Visibility',
      render: (row) => (
        <Badge variant={row.archived ? 'outline' : row.published ? 'champagne' : 'outline'}>
          {row.archived ? 'Archived' : row.published ? 'Published' : 'Draft'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Operations',
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          {!row.archived && (
            <Button
              variant="outline"
              size="sm"
              leftIcon={row.published ? EyeOff : CheckCircle2}
              onClick={() => handleState(row.id, { published: !row.published }, row.published ? 'Unpublished' : 'Published')}
            >
              {row.published ? 'Unpublish' : 'Publish'}
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            leftIcon={Archive}
            onClick={() => handleState(row.id, { archived: !row.archived }, row.archived ? 'Restored' : 'Archived')}
          >
            {row.archived ? 'Restore' : 'Archive'}
          </Button>
          <Button variant="ghost" size="sm" leftIcon={Edit3} onClick={() => openEdit(row)}>
            Edit
          </Button>
          <Button variant="ghost" size="sm" leftIcon={Trash2} onClick={() => setDeleteTarget(row)}>
            Delete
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
          eyebrow="Bulletins & Alerts"
          title="Announcements Management"
          subtitle="Publish official bulletins to students and homepage feeds, highlight urgent notices, and archive outdated notices."
        />
        <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreate}>
          Create Announcement
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {['ALL', 'PUBLISHED', 'ARCHIVED'].map((tab) => (
          <Button key={tab} variant={filterTab === tab ? 'primary' : 'outline'} size="sm" onClick={() => setFilterTab(tab)}>
            {tab === 'ALL' ? 'All Bulletins' : tab === 'PUBLISHED' ? 'Active Published' : 'Archived'}
          </Button>
        ))}
      </div>

      {error ? (
        <ErrorState title="Announcements Unavailable" message={error} onRetry={loadAnnouncements} />
      ) : (
        <Table
          columns={columns}
          data={visibleItems}
          loading={loading}
          caption="Announcements management table"
          emptyTitle="No Announcements"
          emptyDescription="Publish club announcements for members and public visitors."
        />
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        size="lg"
        title={editingId ? 'Edit Announcement' : 'Create Announcement'}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="announcement-form" variant="primary" size="sm" loading={saving} leftIcon={Megaphone}>
              Save Bulletin
            </Button>
          </>
        }
      >
        <form id="announcement-form" onSubmit={handleSave} className="space-y-4">
          <FormField label="Announcement Title" required>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </FormField>
          <FormField label="Bulletin Content" required>
            <Textarea rows={4} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
          </FormField>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Priority Level">
              <Select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                placeholder={null}
                options={PRIORITY_OPTIONS}
              />
            </FormField>
            <FormField label="Expiration Date & Time (Optional)">
              <Input
                type="datetime-local"
                value={form.expiresAt}
                onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
              />
            </FormField>
          </div>
          <div className="flex flex-wrap gap-6">
            <Checkbox
              label="Published immediately"
              checked={form.published}
              onChange={(e) => setForm({ ...form, published: e.target.checked })}
            />
            <Checkbox
              label="Archived"
              checked={form.archived}
              onChange={(e) => setForm({ ...form, archived: e.target.checked })}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Announcement"
        description={`Delete "${deleteTarget?.title || ''}" permanently?`}
        confirmLabel="Delete"
        loading={saving}
      />
    </div>
  );
}
