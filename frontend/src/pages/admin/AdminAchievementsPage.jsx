import { Award, CheckCircle2, Edit3, EyeOff, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  ConfirmDialog,
  ErrorState,
  FormField,
  Input,
  Modal,
  Pagination,
  SectionHeading,
  Select,
  Table,
  Textarea,
} from '../../components/ui';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useToast } from '../../hooks/useToast';
import { adminService } from '../../services/adminService';

const CATEGORY_OPTIONS = [
  { value: '', label: 'All Categories' },
  { value: 'Competition', label: 'Competition Results' },
  { value: 'Certification', label: 'Certifications' },
  { value: 'Recognition', label: 'Institutional Recognition' },
  { value: 'Success Story', label: 'Student Success Story' },
];

function emptyAchievement() {
  return {
    title: '',
    category: 'Competition',
    description: '',
    achievedDate: new Date().toISOString().slice(0, 10),
    recipients: '',
    proofUrl: '',
    published: true,
  };
}

export function AdminAchievementsPage() {
  usePageMeta({
    title: 'Achievements & Milestones',
    description: 'Manage competition awards, certifications, recognitions, student success stories, and publication visibility.',
  });

  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyAchievement);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  async function loadAchievements(targetPage = page) {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.listAchievements({
        page: targetPage - 1,
        size: 10,
        category: catFilter,
        q: query,
      });
      setRows(res?.data?.content || []);
      setTotalPages(Math.max(1, res?.data?.totalPages || 1));
    } catch (err) {
      setError(err?.message || 'Unable to load achievements.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAchievements(page);
  }, [page, catFilter, query]);

  function openCreate() {
    setEditingId(null);
    setForm(emptyAchievement());
    setModalOpen(true);
  }

  function openEdit(a) {
    setEditingId(a.id);
    setForm({
      title: a.title || '',
      category: a.category || 'Competition',
      description: a.description || '',
      achievedDate: a.achievedDate || new Date().toISOString().slice(0, 10),
      recipients: a.recipients || '',
      proofUrl: a.proofUrl || '',
      published: Boolean(a.published),
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim() || !form.recipients.trim() || !form.achievedDate) {
      addToast({ title: 'Validation', message: 'Title, date, recipients, and description are required.', tone: 'warning' });
      return;
    }
    setSaving(true);
    const payload = {
      title: form.title.trim(),
      category: form.category,
      description: form.description.trim(),
      achievedDate: form.achievedDate,
      recipients: form.recipients.trim(),
      proofUrl: form.proofUrl.trim() || null,
      published: Boolean(form.published),
    };
    try {
      if (editingId) {
        await adminService.updateAchievement(editingId, payload);
        addToast({ title: 'Updated', message: 'Achievement saved.', tone: 'success' });
      } else {
        await adminService.createAchievement(payload);
        addToast({ title: 'Created', message: 'Achievement recorded.', tone: 'success' });
      }
      setModalOpen(false);
      await loadAchievements(page);
    } catch (err) {
      addToast({ title: 'Save Failed', message: err?.message || 'Unable to save achievement.', tone: 'warning' });
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(a) {
    try {
      await adminService.setAchievementPublished(a.id, !a.published);
      addToast({
        title: !a.published ? 'Published' : 'Unpublished',
        message: `${a.title} visibility updated.`,
        tone: 'success',
      });
      await loadAchievements(page);
    } catch (err) {
      addToast({ title: 'Action Failed', message: err?.message || 'Unable to update publication.', tone: 'warning' });
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminService.deleteAchievement(deleteTarget.id);
      addToast({ title: 'Deleted', message: 'Achievement removed.', tone: 'info' });
      setDeleteTarget(null);
      await loadAchievements(page);
    } catch (err) {
      addToast({ title: 'Delete Failed', message: err?.message || 'Unable to delete.', tone: 'warning' });
    } finally {
      setSaving(false);
    }
  }

  const columns = [
    {
      key: 'title',
      header: 'Achievement',
      render: (row) => (
        <div>
          <span className="block font-medium text-[#FFFFFF]">{row.title}</span>
          <span className="block text-xs text-[#B8B8B8]">
            {row.recipients} · {row.achievedDate}
          </span>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (row) => <Badge variant="gold">{row.category}</Badge>,
    },
    {
      key: 'published',
      header: 'Visibility',
      render: (row) => (
        <Badge variant={row.published ? 'champagne' : 'outline'}>
          {row.published ? 'Published' : 'Unpublished'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Operations',
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          <Button
            variant="outline"
            size="sm"
            leftIcon={row.published ? EyeOff : CheckCircle2}
            onClick={() => togglePublish(row)}
          >
            {row.published ? 'Unpublish' : 'Publish'}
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
          eyebrow="Milestones"
          title="Achievements &amp; Success Stories"
          subtitle="Publish verified hackathon wins, certifications, recognitions, and student research milestones."
        />
        <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreate}>
          Add Achievement
        </Button>
      </div>

      <Card className="p-4">
        <form
          className="grid grid-cols-1 md:grid-cols-3 gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setQuery(searchInput.trim());
          }}
        >
          <div className="md:col-span-2 flex gap-2">
            <Input
              aria-label="Search achievements"
              placeholder="Search title or recipients..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <Button type="submit" variant="outline" size="sm" leftIcon={Search}>
              Search
            </Button>
          </div>
          <Select
            aria-label="Filter by category"
            value={catFilter}
            onChange={(e) => {
              setPage(1);
              setCatFilter(e.target.value);
            }}
            placeholder={null}
            options={CATEGORY_OPTIONS}
          />
        </form>
      </Card>

      {error ? (
        <ErrorState title="Achievements Unavailable" message={error} onRetry={() => loadAchievements(page)} />
      ) : (
        <Table
          columns={columns}
          data={rows}
          loading={loading}
          caption="Achievements management table"
          emptyTitle="No Achievements Yet"
          emptyDescription="Record student and club accomplishments to showcase them publicly."
        />
      )}

      <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        size="lg"
        title={editingId ? 'Edit Achievement' : 'Record Achievement'}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="achievement-form" variant="primary" size="sm" loading={saving} leftIcon={Award}>
              Save Achievement
            </Button>
          </>
        }
      >
        <form id="achievement-form" onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Achievement Title" required className="sm:col-span-2">
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </FormField>
          <FormField label="Category" required>
            <Select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              placeholder={null}
              options={CATEGORY_OPTIONS.filter((o) => o.value !== '')}
            />
          </FormField>
          <FormField label="Achieved Date" required>
            <Input
              type="date"
              value={form.achievedDate}
              onChange={(e) => setForm({ ...form, achievedDate: e.target.value })}
            />
          </FormField>
          <FormField label="Recipients / Team" required className="sm:col-span-2">
            <Input value={form.recipients} onChange={(e) => setForm({ ...form, recipients: e.target.value })} />
          </FormField>
          <FormField label="Description" required className="sm:col-span-2">
            <Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </FormField>
          <FormField label="Proof / Certificate URL" className="sm:col-span-2">
            <Input value={form.proofUrl} onChange={(e) => setForm({ ...form, proofUrl: e.target.value })} />
          </FormField>
          <div className="sm:col-span-2">
            <Checkbox
              label="Publish on Achievements page"
              checked={form.published}
              onChange={(e) => setForm({ ...form, published: e.target.checked })}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Achievement"
        description={`Delete "${deleteTarget?.title || ''}" permanently?`}
        confirmLabel="Delete"
        loading={saving}
      />
    </div>
  );
}
