import { Edit3, Image, Plus, Search, Trash2, Video } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  FileUploadButton,
  FormField,
  Input,
  LoadingState,
  Modal,
  Pagination,
  SectionHeading,
  Select,
  Textarea,
} from '../../components/ui';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useToast } from '../../hooks/useToast';
import { adminService } from '../../services/adminService';
import { resolveMediaUrl } from '../../services/apiClient';
import { GALLERY_CATEGORIES } from '../../utils/constants';

const MEDIA_TYPES = [
  { value: 'IMAGE', label: 'Photograph (JPG / PNG / WebP)' },
  { value: 'VIDEO', label: 'Video (MP4 / WebM or Link)' },
];

const GALLERY_CATEGORY_OPTIONS = GALLERY_CATEGORIES.map((category) => ({
  value: category,
  label: category,
}));

function emptyGallery() {
  return {
    title: '',
    category: '',
    mediaType: 'IMAGE',
    albumName: '',
    imageUrl: '',
    filePath: '',
    caption: '',
  };
}

export function AdminGalleryPage() {
  usePageMeta({
    title: 'Gallery & Media Management',
    description: 'Upload validated event photographs and videos, organize albums, edit captions, and delete media.',
  });

  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [categoryInput, setCategoryInput] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [albumInput, setAlbumInput] = useState('');
  const [albumFilter, setAlbumFilter] = useState('');
  const [mediaFilter, setMediaFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyGallery);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  async function loadGallery(targetPage = page) {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.listGallery({
        page: targetPage - 1,
        size: 12,
        category: categoryFilter,
        albumName: albumFilter,
        mediaType: mediaFilter,
      });
      setItems(res?.data?.content || []);
      setTotalPages(Math.max(1, res?.data?.totalPages || 1));
    } catch (err) {
      setError(err?.message || 'Unable to load gallery items.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadGallery(page);
  }, [page, categoryFilter, albumFilter, mediaFilter]);

  function openCreate() {
    setEditingId(null);
    setForm(emptyGallery());
    setModalOpen(true);
  }

  function openEdit(item) {
    setEditingId(item.id);
    setForm({
      title: item.title || '',
      category: item.category || 'Events',
      mediaType: item.mediaType || 'IMAGE',
      albumName: item.albumName || '',
      imageUrl: item.imageUrl || '',
      filePath: item.filePath || '',
      caption: item.caption || '',
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.title.trim() || !form.category.trim() || !form.imageUrl.trim()) {
      addToast({ title: 'Validation', message: 'Title, category, and media URL/upload are required.', tone: 'warning' });
      return;
    }
    setSaving(true);
    const payload = {
      title: form.title.trim(),
      category: form.category.trim(),
      mediaType: form.mediaType,
      albumName: form.albumName.trim() || null,
      imageUrl: form.imageUrl.trim(),
      filePath: form.filePath.trim() || null,
      caption: form.caption.trim() || null,
      eventId: null,
    };
    try {
      if (editingId) {
        await adminService.updateGalleryItem(editingId, payload);
        addToast({ title: 'Metadata Updated', message: 'Gallery item saved.', tone: 'success' });
      } else {
        await adminService.createGalleryItem(payload);
        addToast({ title: 'Media Added', message: 'Gallery entry saved to quantanova_db.', tone: 'success' });
      }
      setModalOpen(false);
      await loadGallery(page);
    } catch (err) {
      addToast({ title: 'Save Failed', message: err?.message || 'Unable to save media item.', tone: 'warning' });
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminService.deleteGalleryItem(deleteTarget.id);
      addToast({ title: 'Media Deleted', message: 'Removed from database and storage.', tone: 'info' });
      setDeleteTarget(null);
      await loadGallery(page);
    } catch (err) {
      addToast({ title: 'Delete Failed', message: err?.message || 'Unable to delete item.', tone: 'warning' });
    } finally {
      setSaving(false);
    }
  }

  const formCategoryOptions =
    editingId && form.category && !GALLERY_CATEGORIES.includes(form.category)
      ? [...GALLERY_CATEGORY_OPTIONS, { value: form.category, label: `${form.category} (Existing)` }]
      : GALLERY_CATEGORY_OPTIONS;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <SectionHeading
          as="h1"
          eyebrow="Media Vault"
          title="Gallery &amp; Albums Management"
          subtitle="Upload validated photographs and permitted videos via local storage abstraction, organize albums, and edit captions."
        />
        <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreate}>
          Add Media
        </Button>
      </div>

      <Card className="p-4">
        <form
          className="grid grid-cols-1 md:grid-cols-4 gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setCategoryFilter(categoryInput.trim());
            setAlbumFilter(albumInput.trim());
          }}
        >
          <Select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => {
              setPage(1);
              setCategoryInput(e.target.value);
              setCategoryFilter(e.target.value);
            }}
            placeholder={null}
            options={[{ value: '', label: 'All' }, ...GALLERY_CATEGORY_OPTIONS]}
          />
          <Input
            aria-label="Filter by album"
            placeholder="Album name..."
            value={albumInput}
            onChange={(e) => setAlbumInput(e.target.value)}
          />
          <Select
            aria-label="Filter by media type"
            value={mediaFilter}
            onChange={(e) => {
              setPage(1);
              setMediaFilter(e.target.value);
            }}
            placeholder={null}
            options={[
              { value: '', label: 'All Media Types' },
              { value: 'IMAGE', label: 'Photographs Only' },
              { value: 'VIDEO', label: 'Videos Only' },
            ]}
          />
          <Button type="submit" variant="outline" size="sm" leftIcon={Search}>
            Apply Filters
          </Button>
        </form>
      </Card>

      {loading ? (
        <LoadingState message="Loading media gallery..." />
      ) : error ? (
        <ErrorState title="Gallery Unavailable" message={error} onRetry={() => loadGallery(page)} />
      ) : !items.length ? (
        <EmptyState
          icon={Image}
          title="No Media Items"
          description="Upload a validated photograph or add a permitted video link to build the club gallery."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <Card key={item.id}>
              <div className="h-52 bg-[#000000] border-b border-[#D4AF37]/25 overflow-hidden flex items-center justify-center p-2">
                {item.mediaType === 'VIDEO' ? (
                  (item.filePath || item.imageUrl || '').startsWith('/api/v1/uploads/files/') ||
                  /\.(mp4|webm)(\?|#|$)/i.test(item.filePath || item.imageUrl || '') ? (
                    <video
                      src={resolveMediaUrl(item.filePath || item.imageUrl)}
                      controls
                      preload="metadata"
                      className="max-h-full max-w-full w-auto h-auto object-contain object-center"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-[#F5B041] text-xs p-4 text-center">
                      <Video className="h-8 w-8" aria-hidden="true" />
                      <span className="truncate max-w-full">{item.imageUrl}</span>
                    </div>
                  )
                ) : (
                  <img
                    src={resolveMediaUrl(item.filePath || item.imageUrl)}
                    alt={item.title}
                    className="max-h-full max-w-full w-auto h-auto object-contain object-center"
                    loading="lazy"
                  />
                )}
              </div>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap gap-1.5 mb-1">
                  <Badge variant="gold">{item.category}</Badge>
                  <Badge variant="outline">{item.mediaType}</Badge>
                  {item.albumName && <Badge variant="champagne">{item.albumName}</Badge>}
                </div>
                <CardTitle className="text-base">{item.title}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-[#B8B8B8] pt-0">
                {item.caption || 'No caption'}
              </CardContent>
              <CardFooter>
                <Button variant="ghost" size="sm" leftIcon={Edit3} onClick={() => openEdit(item)}>
                  Edit
                </Button>
                <Button variant="ghost" size="sm" leftIcon={Trash2} onClick={() => setDeleteTarget(item)}>
                  Delete
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        size="lg"
        title={editingId ? 'Edit Media Metadata' : 'Upload or Add Gallery Media'}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="gallery-form" variant="primary" size="sm" loading={saving}>
              Save Media
            </Button>
          </>
        }
      >
        <form id="gallery-form" onSubmit={handleSave} noValidate className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Media Title" required className="sm:col-span-2">
            <Input value={form.title} onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))} />
          </FormField>
          <FormField label="Category" required>
            <Select
              required
              value={form.category}
              onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
              placeholder="Select a category"
              options={formCategoryOptions}
            />
          </FormField>
          <FormField label="Album Name">
            <Input
              value={form.albumName}
              onChange={(e) => setForm((prev) => ({ ...prev, albumName: e.target.value }))}
              placeholder="e.g. Inauguration 2026"
            />
          </FormField>
          <FormField label="Media Type" required className="sm:col-span-2">
            <Select
              value={form.mediaType}
              onChange={(e) => setForm({ ...form, mediaType: e.target.value })}
              placeholder={null}
              options={MEDIA_TYPES}
            />
          </FormField>
          <FormField
            label="Media URL or Uploaded File"
            required
            helperText="Max 100 MB for JPG/JPEG/PNG/WebP images; max 500 MB for MP4/WebM videos. Keep direct videos below 50 MB on Render Free, or use an external HTTPS link."
            className="sm:col-span-2"
          >
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                placeholder="/api/v1/uploads/files/gallery/... or video URL"
              />
              <FileUploadButton
                folder="gallery"
                accept="image/png,image/jpeg,image/webp,video/mp4,video/webm"
                label="Upload Media"
                onUploaded={(file) =>
                  setForm((prev) => ({
                    ...prev,
                    imageUrl: file.url,
                    filePath: file.url,
                    mediaType: file.contentType?.startsWith('video/') ? 'VIDEO' : 'IMAGE',
                  }))
                }
              />
            </div>
            {form.mediaType === 'VIDEO' && (
              <p role="note" className="mt-2 rounded-lg border border-[#D4AF37]/35 bg-[#0A0A0A] px-3 py-2 text-xs text-[#B8B8B8]">
                <strong className="text-[#F5B041]">Large Video Advisory:</strong> For best reliability on Render Free hosting, keep direct MP4/WebM uploads under <strong className="text-[#FFFFFF]">50 MB</strong> or provide an external HTTPS video link above.
              </p>
            )}
          </FormField>
          <FormField label="Caption" className="sm:col-span-2">
            <Textarea rows={2} value={form.caption} onChange={(e) => setForm({ ...form, caption: e.target.value })} />
          </FormField>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Media Item"
        description={`Remove "${deleteTarget?.title || ''}" from the gallery? Locally stored files will also be removed.`}
        confirmLabel="Delete"
        loading={saving}
      />
    </div>
  );
}
