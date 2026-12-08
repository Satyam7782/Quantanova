import { Image as ImageIcon, PlayCircle } from 'lucide-react';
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
  LoadingState,
  Modal,
  SectionHeading,
} from '../../components/ui';
import { SAMPLE_GALLERY } from '../../data/sampleData';
import { usePageMeta } from '../../hooks/usePageMeta';
import { publicService } from '../../services/publicService';

const GALLERY_CATEGORIES = ['All', 'Events', 'Workshops', 'Team', 'Competitions', 'Videos'];

export function GalleryPage() {
  usePageMeta({
    title: 'Gallery',
    description:
      'Explore MRU–QuantaNova event photographs, workshop highlights, team archives, competition moments, and video recordings.',
  });

  const [state, setState] = useState({ items: [], source: 'api', loading: true });
  const [category, setCategory] = useState('All');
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
    if (category === 'All') return state.items;
    return state.items.filter((item) => item.category === category);
  }, [state.items, category]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="space-y-4">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Gallery' }]} />
        <SectionHeading
          eyebrow="Public Section 10 · Visual Archive"
          title="Media &amp; Event Gallery"
          subtitle="Categorized archive of workshops, campus hackathons, team sessions, competitions, and recorded seminar highlights."
        />
      </div>

      <SampleBanner
        source={state.source}
        label="No fabricated photographs are used; displaying clearly labelled [Sample] media placeholders until official club uploads are added."
      />

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter gallery by category">
        {GALLERY_CATEGORIES.map((cat) => (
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

      {state.loading ? (
        <LoadingState message="Loading gallery items..." />
      ) : !filtered.length ? (
        <EmptyState
          icon={ImageIcon}
          title="No Media in This Category"
          description="Select another category to view gallery entries."
          action={
            <Button variant="outline" size="sm" onClick={() => setCategory('All')}>
              Show All Media
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => (
            <Card key={item.id} interactive className="overflow-hidden flex flex-col justify-between">
              <div>
                <MediaFrame
                  src={item.imageUrl}
                  alt={item.title}
                  ratio="16/9"
                  placeholderLabel={`${item.category} · ${item.mediaType || 'Media'}`}
                />
                <CardHeader>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <Badge variant="gold">{item.category}</Badge>
                    {item.category === 'Videos' && (
                      <PlayCircle className="h-4 w-4 text-[#D8BD83]" aria-hidden="true" />
                    )}
                  </div>
                  <CardTitle className="text-base">{item.title}</CardTitle>
                </CardHeader>
              </div>
              <CardContent className="space-y-3">
                <p className="text-xs text-[#A3A3A3]">{item.caption}</p>
                <Button variant="outline" size="sm" onClick={() => setActiveMedia(item)}>
                  Open Preview
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(activeMedia)}
        onClose={() => setActiveMedia(null)}
        title={activeMedia?.title || ''}
        description={activeMedia ? `${activeMedia.category} · ${activeMedia.mediaType || 'Media'}` : ''}
        size="lg"
        footer={
          <Button variant="primary" size="sm" onClick={() => setActiveMedia(null)}>
            Close Preview
          </Button>
        }
      >
        {activeMedia && (
          <div className="space-y-4">
            <MediaFrame
              src={activeMedia.imageUrl}
              alt={activeMedia.title}
              ratio="16/9"
              placeholderLabel={`${activeMedia.category} · ${activeMedia.mediaType || 'Preview'}`}
            />
            <p className="text-sm text-[#A3A3A3]">{activeMedia.caption}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
