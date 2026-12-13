import { BookOpen, CheckCircle2, Edit3, EyeOff, Plus, Search, Trash2 } from 'lucide-react';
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

const RESOURCE_TYPES = [
  { value: 'GUIDE', label: 'Beginner Guide / Tutorial' },
  { value: 'ARTICLE', label: 'Article / Research Paper' },
  { value: 'DOCUMENT', label: 'Technical Documentation (PDF)' },
  { value: 'REPOSITORY', label: 'Code Repository' },
  { value: 'DATASET', label: 'Dataset' },
  { value: 'VIDEO', label: 'Recorded Lecture / Video' },
];

const DIFFICULTY_LEVELS = [
  { value: 'BEGINNER', label: 'Beginner' },
  { value: 'INTERMEDIATE', label: 'Intermediate' },
  { value: 'ADVANCED', label: 'Advanced' },
];

function emptyResource(defaultDomainId = '') {
  return {
    domainId: defaultDomainId,
    title: '',
    resourceType: 'GUIDE',
    difficultyLevel: 'BEGINNER',
    description: '',
    resourceUrl: '',
    filePath: '',
    membersOnly: false,
    published: true,
  };
}

export function AdminResourcesPage() {
  usePageMeta({
    title: 'Learning Resources Management',
    description: 'Curate learning paths, upload PDF documentation, manage external tutorials, and toggle publication visibility.',
  });

  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [resources, setResources] = useState([]);
  const [domains, setDomains] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(() => emptyResource());
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  async function loadResources(targetPage = page) {
    setLoading(true);
    setError('');
    try {
      const [domRes, resData] = await Promise.all([
        domains.length ? Promise.resolve({ data: domains }) : adminService.listDomains(),
        adminService.listResources({
          page: targetPage - 1,
          size: 10,
          domainSlug: domainFilter,
          q: query,
        }),
      ]);
      setDomains(domRes?.data || []);
      setResources(resData?.data?.content || []);
      setTotalPages(Math.max(1, resData?.data?.totalPages || 1));
    } catch (err) {
      setError(err?.message || 'Unable to load learning resources.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadResources(page);
  }, [page, domainFilter, query]);

  function openCreate() {
    setEditingId(null);
    setForm(emptyResource(domains[0]?.id ? String(domains[0].id) : ''));
    setModalOpen(true);
  }

  function openEdit(r) {
    setEditingId(r.id);
    setForm({
      domainId: String(r.domainId || ''),
      title: r.title || '',
      resourceType: r.resourceType || 'GUIDE',
      difficultyLevel: r.difficultyLevel || 'BEGINNER',
      description: r.description || '',
      resourceUrl: r.resourceUrl || '',
      filePath: r.filePath || '',
      membersOnly: Boolean(r.membersOnly),
      published: Boolean(r.published),
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.domainId || !form.title.trim() || !form.description.trim()) {
      addToast({ title: 'Validation', message: 'Domain, title, and description are required.', tone: 'warning' });
      return;
    }
    setSaving(true);
    const payload = {
      domainId: Number(form.domainId),
      title: form.title.trim(),
      resourceType: form.resourceType,
      difficultyLevel: form.difficultyLevel,
      description: form.description.trim(),
      resourceUrl: form.resourceUrl.trim() || null,
      filePath: form.filePath.trim() || null,
      membersOnly: Boolean(form.membersOnly),
      published: Boolean(form.published),
    };
    try {
      if (editingId) {
        await adminService.updateResource(editingId, payload);
        addToast({ title: 'Updated', message: 'Resource saved.', tone: 'success' });
      } else {
        await adminService.createResource(payload);
        addToast({ title: 'Created', message: 'Resource published cleanly.', tone: 'success' });
      }
      setModalOpen(false);
      await loadResources(page);
    } catch (err) {
      addToast({ title: 'Save Failed', message: err?.message || 'Unable to save resource.', tone: 'warning' });
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(r) {
    try {
      await adminService.setResourcePublished(r.id, !r.published);
      addToast({
        title: !r.published ? 'Published' : 'Unpublished',
        message: `${r.title} visibility updated.`,
        tone: 'success',
      });
      await loadResources(page);
    } catch (err) {
      addToast({ title: 'Action Failed', message: err?.message || 'Unable to update publication.', tone: 'warning' });
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminService.deleteResource(deleteTarget.id);
      addToast({ title: 'Deleted', message: 'Resource deleted.', tone: 'info' });
      setDeleteTarget(null);
      await loadResources(page);
    } catch (err) {
      addToast({ title: 'Delete Failed', message: err?.message || 'Unable to delete.', tone: 'warning' });
    } finally {
      setSaving(false);
    }
  }

  const columns = [
    {
      key: 'title',
      header: 'Resource',
      render: (row) => (
        <div>
          <span className="block font-medium text-[#FFFFFF]">{row.title}</span>
          <span className="block text-xs text-[#B8B8B8]">
            {row.domainName} · {row.resourceType} ({row.difficultyLevel})
          </span>
        </div>
      ),
    },
    {
      key: 'access',
      header: 'Access & Visibility',
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          <Badge variant="outline">{row.membersOnly ? 'Members Only' : 'Public'}</Badge>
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
          eyebrow="Curriculum & Guides"
          title="Learning Resources"
          subtitle="Manage tutorials, research papers, external learning platforms, PDF document uploads, and publication toggles."
        />
        <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreate}>
          Add Resource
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
              aria-label="Search resources"
              placeholder="Search title or description..."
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
        </form>
      </Card>

      {error ? (
        <ErrorState title="Resources Unavailable" message={error} onRetry={() => loadResources(page)} />
      ) : (
        <Table
          columns={columns}
          data={resources}
          loading={loading}
          caption="Learning resources table"
          emptyTitle="No Resources Yet"
          emptyDescription="Add a beginner guide, research paper, or PDF tutorial."
        />
      )}

      <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        size="lg"
        title={editingId ? 'Edit Resource' : 'Create Learning Resource'}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="resource-form" variant="primary" size="sm" loading={saving} leftIcon={BookOpen}>
              Save Resource
            </Button>
          </>
        }
      >
        <form id="resource-form" onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Domain" required>
            <Select
              value={form.domainId}
              onChange={(e) => setForm({ ...form, domainId: e.target.value })}
              placeholder={null}
              options={domains.map((d) => ({ value: String(d.id), label: d.name }))}
            />
          </FormField>
          <FormField label="Category" required>
            <Select
              value={form.resourceType}
              onChange={(e) => setForm({ ...form, resourceType: e.target.value })}
              placeholder={null}
              options={RESOURCE_TYPES}
            />
          </FormField>
          <FormField label="Title" required>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </FormField>
          <FormField label="Difficulty" required>
            <Select
              value={form.difficultyLevel}
              onChange={(e) => setForm({ ...form, difficultyLevel: e.target.value })}
              placeholder={null}
              options={DIFFICULTY_LEVELS}
            />
          </FormField>
          <FormField label="Description" required className="sm:col-span-2">
            <Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </FormField>
          <FormField label="External Resource URL" className="sm:col-span-2">
            <Input
              value={form.resourceUrl}
              onChange={(e) => setForm({ ...form, resourceUrl: e.target.value })}
              placeholder="https://quantum.cloud.ibm.com/docs"
            />
          </FormField>
          <FormField label="Document Upload (PDF, max 10 MB)" className="sm:col-span-2">
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                value={form.filePath}
                onChange={(e) => setForm({ ...form, filePath: e.target.value })}
                placeholder="/api/v1/uploads/files/resources/..."
              />
              <FileUploadButton
                folder="resources"
                accept="application/pdf"
                label="Upload PDF"
                onUploaded={(file) => setForm((prev) => ({ ...prev, filePath: file.url }))}
              />
            </div>
          </FormField>
          <div className="sm:col-span-2 flex flex-wrap gap-6">
            <Checkbox
              label="Members-only resource"
              checked={form.membersOnly}
              onChange={(e) => setForm({ ...form, membersOnly: e.target.checked })}
            />
            <Checkbox
              label="Published publicly"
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
        title="Delete Resource"
        description={`Delete resource "${deleteTarget?.title || ''}"?`}
        confirmLabel="Delete"
        loading={saving}
      />
    </div>
  );
}
