import { ExternalLink, Image as ImageIcon, PlayCircle, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { SampleBanner } from '../../components/common/SampleBanner';
import { MediaFrame } from '../../components/quantum';
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  LoadingState,
  Modal,
  SectionHeading,
} from '../../components/ui';
import { SAMPLE_GALLERY } from '../../data/sampleData';
import { usePageMeta } from '../../hooks/usePageMeta';
import { publicService } from '../../services/publicService';
import { resolveMediaUrl } from '../../services/apiClient';
import { GALLERY_CATEGORIES, isReadableCaption } from '../../utils/constants';

const GALLERY_FILTER_OPTIONS = ['All', ...GALLERY_CATEGORIES];

function isVideoMedia(item) {
  return item?.category === 'Videos' || String(item?.mediaType || '').toUpperCase() === 'VIDEO';
}

function isDirectVideoFile(url) {
  return Boolean(url && /\.(mp4|webm|ogg)(\?.*)?$/i.test(url));
}

export function GalleryPage() {
  usePageMeta({
    title: 'Gallery',
    description:
      'Explore MRU–QuantaNova event photographs, workshop highlights, team archives, competition moments, and video recordings.',
  });

  const [state, setState] = useState({ items: [], source: 'api', loading: true });
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [activeMedia, setActiveMedia] = useState(null);

  useEffect(() => {
    let mounted = true;
    publicService.getGallery(SAMPLE_GALLERY).then((res) => {
      if (!mounted) return;
      setState({ items: res.items, source: res.source, loading: false });
    });
    return () => {
      mounted = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.items.filter((item) => {
      const matchesCategory =
        category === 'All' ||
        item.category === category ||
        (category === 'Videos' && isVideoMedia(item));
      if (!matchesCategory) return false;
      if (!q) return true;
      const haystack = [item.title, item.category, item.albumName, item.caption]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [state.items, category, query]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="space-y-4">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Gallery' }]} />
        <SectionHeading
          as="h1"
          eyebrow="Public Section 10 · Visual Archive"
          title="Media &amp; Event Gallery"
          subtitle="Categorized archive of workshops, campus hackathons, team sessions, competitions, and recorded seminar highlights."
        />
      </div>

      <SampleBanner
        source={state.source}
        label="No fabricated photographs are used; displaying clearly labelled [Sample] media placeholders while the gallery service is unavailable."
      />

      <div className="space-y-4">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B8B8B8]" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search albums, titles, or captions..."
            className="pl-9"
            aria-label="Search gallery"
          />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter gallery by category">
          {GALLERY_FILTER_OPTIONS.map((cat) => (
            <Button
              key={cat}
              size="sm"
              variant={category === cat ? 'primary' : 'secondary'}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </Button>
          ))}
        </div>
      </div>

      {state.loading ? (
        <LoadingState message="Loading gallery items..." />
      ) : !filtered.length ? (
        <EmptyState
          icon={ImageIcon}
          title="No Media Found"
          description="No gallery entries matched the selected category or search query."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setCategory('All');
                setQuery('');
              }}
            >
              Show All Media
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item, index) => {
            const mediaSrc = item.filePath || item.imageUrl;
            const videoItem = isVideoMedia(item);
            const showCaption = isReadableCaption(item.caption);
            return (
              <Card key={item.id} interactive className="overflow-hidden flex flex-col justify-between">
                <div>
                  <MediaFrame
                    src={videoItem ? undefined : mediaSrc}
                    alt={item.title}
                    ratio="4/3"
                    fit="contain"
                    loading={index < 3 ? 'eager' : 'lazy'}
                    placeholderLabel={`${item.category} · ${item.mediaType || 'Media'}`}
                  />
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="gold">{item.category}</Badge>
                        {item.albumName && <Badge variant="outline">{item.albumName}</Badge>}
                      </div>
                      {videoItem && <PlayCircle className="h-4 w-4 text-[#F5B041]" aria-hidden="true" />}
                    </div>
                    <CardTitle className="text-base">{item.title}</CardTitle>
                  </CardHeader>
                </div>
                <CardContent className="space-y-3">
                  {showCaption && <p className="text-xs text-[#B8B8B8]">{item.caption}</p>}
                  <Button variant="outline" size="sm" onClick={() => setActiveMedia(item)}>
                    Open Preview
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(activeMedia)}
        onClose={() => setActiveMedia(null)}
        title={activeMedia?.title || ''}
        description={
          activeMedia
            ? `${activeMedia.category} · ${activeMedia.albumName || activeMedia.mediaType || 'Media'}`
            : ''
        }
        size="xl"
        footer={
          <Button variant="primary" size="sm" onClick={() => setActiveMedia(null)}>
            Close Preview
          </Button>
        }
      >
        {activeMedia && (
          <div className="space-y-4">
            {isVideoMedia(activeMedia) && isDirectVideoFile(activeMedia.filePath || activeMedia.imageUrl) ? (
              <video
                src={resolveMediaUrl(activeMedia.filePath || activeMedia.imageUrl)}
                controls
                preload="metadata"
                className="max-h-[68vh] w-full rounded-xl border border-[#D4AF37]/25 bg-[#000000] object-contain"
              />
            ) : !isVideoMedia(activeMedia) && (activeMedia.filePath || activeMedia.imageUrl) ? (
              <div className="flex min-h-[200px] max-h-[70vh] w-full items-center justify-center rounded-xl border border-[#D4AF37]/25 bg-[#000000] p-2">
                <img
                  src={resolveMediaUrl(activeMedia.filePath || activeMedia.imageUrl)}
                  alt={activeMedia.title}
                  className="max-h-[66vh] max-w-full w-auto h-auto object-contain object-center"
                />
              </div>
            ) : (
              <MediaFrame
                src={undefined}
                alt={activeMedia.title}
                ratio="4/3"
                fit="contain"
                placeholderLabel={`${activeMedia.category} · ${activeMedia.mediaType || 'Preview'}`}
              />
            )}
            {isReadableCaption(activeMedia.caption) && (
              <p className="text-sm text-[#B8B8B8]">{activeMedia.caption}</p>
            )}
            {!activeMedia.isSample && resolveMediaUrl(activeMedia.filePath || activeMedia.imageUrl) && (
              <a
                href={resolveMediaUrl(activeMedia.filePath || activeMedia.imageUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F5B041] hover:underline"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Open Original Media
              </a>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
