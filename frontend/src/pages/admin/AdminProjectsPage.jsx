import { CheckCircle2, Cpu, Edit3, EyeOff, Plus, Search, Trash2 } from 'lucide-react';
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
  Pagination,
  SectionHeading,
  Select,
  Table,
  Textarea,
} from '../../components/ui';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useToast } from '../../hooks/useToast';
import { adminService } from '../../services/adminService';

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'PROPOSED', label: 'Proposed (Student Submission)' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'PUBLISHED', label: 'Published' },
];

function emptyProject(defaultDomainId = '') {
  return {
    domainId: defaultDomainId,
    title: '',
    summary: '',
    details: '',
    status: 'IN_PROGRESS',
    leadNames: '',
    tags: '',
    repoUrl: '',
    documentationUrl: '',
    imageUrl: '',
    featured: false,
    published: true,
  };
}

export function AdminProjectsPage() {
  usePageMeta({
    title: 'Domains & Projects Management',
    description: 'Create, edit, publish, unpublish, and review student project submissions across club technology domains.',
  });

  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [projects, setProjects] = useState([]);
  const [domains, setDomains] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [domainFilter, setDomainFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(() => emptyProject());
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  async function loadAll(targetPage = page) {
    setLoading(true);
    setError('');
    try {
      const [domRes, projRes] = await Promise.all([
        domains.length ? Promise.resolve({ data: domains }) : adminService.listDomains(),
        adminService.listProjects({
          page: targetPage - 1,
          size: 10,
          domainSlug: domainFilter,
          status: statusFilter,
          q: query,
        }),
      ]);
      setDomains(domRes?.data || []);
      setProjects(projRes?.data?.content || []);
      setTotalPages(Math.max(1, projRes?.data?.totalPages || 1));
    } catch (err) {
      setError(err?.message || 'Unable to load projects.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll(page);
  }, [page, domainFilter, statusFilter, query]);

  function openCreate() {
    setEditingId(null);
    setForm(emptyProject(domains[0]?.id ? String(domains[0].id) : ''));
    setModalOpen(true);
  }

  function openEdit(p) {
    setEditingId(p.id);
    setForm({
      domainId: String(p.domainId || ''),
      title: p.title || '',
      summary: p.summary || '',
      details: p.details || '',
      status: p.status || 'IN_PROGRESS',
      leadNames: p.leadNames || '',
      tags: p.tags || '',
      repoUrl: p.repoUrl || '',
      documentationUrl: p.documentationUrl || '',
      imageUrl: p.imageUrl || '',
      featured: Boolean(p.featured),
      published: Boolean(p.published),
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.domainId || !form.title.trim() || !form.summary.trim() || !form.details.trim() || !form.leadNames.trim()) {
      addToast({ title: 'Validation', message: 'Domain, title, summary, details, and lead names are required.', tone: 'warning' });
      return;
    }
    setSaving(true);
    const payload = {
      domainId: Number(form.domainId),
      title: form.title.trim(),
      summary: form.summary.trim(),
      details: form.details.trim(),
      status: form.status,
      leadNames: form.leadNames.trim(),
      tags: form.tags.trim() || null,
      repoUrl: form.repoUrl.trim() || null,
      documentationUrl: form.documentationUrl.trim() || null,
      imageUrl: form.imageUrl.trim() || null,
      featured: Boolean(form.featured),
      published: Boolean(form.published),
    };
    try {
      if (editingId) {
        await adminService.updateProject(editingId, payload);
        addToast({ title: 'Project Updated', message: 'Changes persisted to database.', tone: 'success' });
      } else {
        await adminService.createProject(payload);
        addToast({ title: 'Project Created', message: 'Project added cleanly.', tone: 'success' });
      }
      setModalOpen(false);
      await loadAll(page);
    } catch (err) {
      addToast({ title: 'Save Failed', message: err?.message || 'Unable to save project.', tone: 'warning' });
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(p) {
    try {
      await adminService.setProjectPublished(p.id, !p.published);
      addToast({
        title: !p.published ? 'Project Published' : 'Project Unpublished',
        message: `${p.title} visibility updated.`,
        tone: 'success',
      });
      await loadAll(page);
    } catch (err) {
      addToast({ title: 'Action Failed', message: err?.message || 'Unable to update publication.', tone: 'warning' });
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminService.deleteProject(deleteTarget.id);
      addToast({ title: 'Deleted', message: 'Project deleted cleanly.', tone: 'info' });
      setDeleteTarget(null);
      await loadAll(page);
    } catch (err) {
      addToast({ title: 'Delete Failed', message: err?.message || 'Unable to delete project.', tone: 'warning' });
    } finally {
      setSaving(false);
    }
  }

  const columns = [
    {
      key: 'title',
      header: 'Project',
      render: (row) => (
        <div>
          <span className="block font-medium text-[#FFFFFF]">{row.title}</span>
          <span className="block text-xs text-[#B8B8B8]">
            {row.domainName} · Leads: {row.leadNames}
          </span>
        </div>
      ),
    },
    {
      key: 'tags',
      header: 'Tags',
      render: (row) => <span className="text-xs text-[#B8B8B8]">{row.tags || '—'}</span>,
    },
    {
      key: 'status',
      header: 'Status & Visibility',
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          <Badge variant="gold">{row.status}</Badge>
          <Badge variant={row.published ? 'champagne' : 'outline'}>
            {row.published ? 'Published' : 'Unpublished'}
          </Badge>
        </div>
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
          eyebrow="Research & Innovation"
          title="Projects &amp; Submissions"
          subtitle="Manage research showcases, documentation links, technology tags, and review student project submissions."
        />
        <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreate}>
          Create Project
        </Button>
      </div>

      <Card className="p-4">
        <form
          className="grid grid-cols-1 md:grid-cols-4 gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setQuery(searchInput.trim());
          }}
        >
          <div className="md:col-span-2 flex gap-2">
            <Input
              aria-label="Search projects"
              placeholder="Search title, tags, or lead..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <Button type="submit" variant="outline" size="sm" leftIcon={Search}>
              Search
            </Button>
          </div>
          <Select
            aria-label="Filter by domain"
            value={domainFilter}
            onChange={(e) => {
              setPage(1);
              setDomainFilter(e.target.value);
            }}
            placeholder={null}
            options={[
              { value: '', label: 'All Domains' },
              ...domains.map((d) => ({ value: d.slug, label: d.name })),
            ]}
          />
          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            placeholder={null}
            options={STATUS_OPTIONS}
          />
        </form>
      </Card>

      {error ? (
        <ErrorState title="Projects Unavailable" message={error} onRetry={() => loadAll(page)} />
      ) : (
        <Table
          columns={columns}
          data={projects}
          loading={loading}
          caption="Projects and research table"
          emptyTitle="No Projects Recorded"
          emptyDescription="Create a project or invite students to submit research initiatives."
        />
      )}

      <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        size="lg"
        title={editingId ? 'Edit Project' : 'Create Project'}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="project-form" variant="primary" size="sm" loading={saving} leftIcon={Cpu}>
              Save Project
            </Button>
          </>
        }
      >
        <form id="project-form" onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Technology Domain" required>
            <Select
              value={form.domainId}
              onChange={(e) => setForm({ ...form, domainId: e.target.value })}
              placeholder={null}
              options={domains.map((d) => ({ value: String(d.id), label: d.name }))}
            />
          </FormField>
          <FormField label="Project Status" required>
            <Select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              placeholder={null}
              options={STATUS_OPTIONS.filter((o) => o.value !== '')}
            />
          </FormField>
          <FormField label="Project Title" required className="sm:col-span-2">
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </FormField>
          <FormField label="Lead Names" required>
            <Input value={form.leadNames} onChange={(e) => setForm({ ...form, leadNames: e.target.value })} />
          </FormField>
          <FormField label="Technology Tags">
            <Input
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              placeholder="e.g. Qiskit, PyTorch, ROS2"
            />
          </FormField>
          <FormField label="Short Summary" required className="sm:col-span-2">
            <Input value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
          </FormField>
          <FormField label="Full Technical Description" required className="sm:col-span-2">
            <Textarea rows={3} value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} />
          </FormField>
          <FormField label="Repository URL">
            <Input value={form.repoUrl} onChange={(e) => setForm({ ...form, repoUrl: e.target.value })} />
          </FormField>
          <FormField label="Documentation URL">
            <Input value={form.documentationUrl} onChange={(e) => setForm({ ...form, documentationUrl: e.target.value })} />
          </FormField>
          <FormField label="Project Image" className="sm:col-span-2">
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                placeholder="Image URL or upload cover..."
              />
              <FileUploadButton
                folder="projects"
                accept="image/png,image/jpeg,image/webp"
                label="Upload Image"
                onUploaded={(file) => setForm((prev) => ({ ...prev, imageUrl: file.url }))}
              />
            </div>
          </FormField>
          <div className="sm:col-span-2 flex flex-wrap gap-6">
            <Checkbox
              label="Featured on showcase"
              checked={form.featured}
              onChange={(e) => setForm({ ...form, featured: e.target.checked })}
            />
            <Checkbox
              label="Published on public website"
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
        title="Delete Project"
        description={`Delete project "${deleteTarget?.title || ''}" permanently?`}
        confirmLabel="Delete"
        loading={saving}
      />
    </div>
  );
}
