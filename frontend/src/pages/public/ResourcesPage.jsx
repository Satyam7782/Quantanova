import { BookOpen, Download, ExternalLink, GraduationCap, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { SampleBanner } from '../../components/common/SampleBanner';
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  LoadingState,
  SectionHeading,
} from '../../components/ui';
import { LEARNING_PATHS, RECOMMENDED_PLATFORMS } from '../../data/publicContent';
import { SAMPLE_RESOURCES } from '../../data/sampleData';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useToast } from '../../hooks/useToast';
import { publicService } from '../../services/publicService';
import { downloadAuthorizedFile, resolveMediaUrl } from '../../services/apiClient';
import { sanitizeSafeHref } from '../../utils/urlSecurity';

const RESOURCE_TYPES = [
  'All',
  'Quantum Resources',
  'Tutorials',
  'Research Papers',
  'Technical Documentation',
  'Video Lectures',
];

const RESOURCE_TYPE_LABELS = {
  GUIDE: 'Tutorials',
  ARTICLE: 'Research Papers',
  DOCUMENT: 'Technical Documentation',
  REPOSITORY: 'Quantum Resources',
  DATASET: 'Quantum Resources',
  VIDEO: 'Video Lectures',
};

export function ResourcesPage() {
  usePageMeta({
    title: 'Learning Resources',
    description:
      'Beginner learning paths, quantum computing guides, tutorials, research papers, technical documentation, and free platforms.',
  });

  const { addToast } = useToast();
  const [state, setState] = useState({ items: [], source: 'api', loading: true });
  const [resourceType, setResourceType] = useState('All');
  const [query, setQuery] = useState('');
  const [downloadingId, setDownloadingId] = useState(null);

  async function handleAuthorizedDownload(item) {
    if (downloadingId === item.id) return;
    setDownloadingId(item.id);
    const fallbackName = item.filePath?.split('/').pop() || 'resource-file';
    try {
      await downloadAuthorizedFile(item.filePath, fallbackName);
    } catch (err) {
      let title = 'Download Failed';
      let message = 'Unable to download this file right now. Please check your connection and try again.';
      if (err?.status === 401) {
        title = 'Sign In Required';
        message = 'Your session expired or you are not signed in. Please sign in to download member resources.';
      } else if (err?.status === 403) {
        title = 'Access Restricted';
        message = 'Active club membership or authorized permissions are required to download this file.';
      } else if (err?.status === 404) {
        title = 'File Not Found';
        message = 'This resource file is unavailable or has been removed.';
      }
      addToast({ title, message, tone: 'warning' });
    } finally {
      setDownloadingId(null);
    }
  }

  useEffect(() => {
    let mounted = true;
    publicService.getResources(SAMPLE_RESOURCES).then((res) => {
      if (!mounted) return;
      setState({ items: res.items, source: res.source, loading: false });
    });
    return () => {
      mounted = false;
    };
  }, []);

  const normalized = useMemo(
    () =>
      state.items.map((r) => ({
        ...r,
        domain: r.domain || r.domainName || 'Emerging Tech',
        difficulty: r.difficulty || r.difficultyLevel || 'BEGINNER',
        type: r.type || RESOURCE_TYPE_LABELS[r.resourceType] || r.resourceType || 'Tutorials',
      })),
    [state.items],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return normalized.filter((r) => {
      const matchesType = resourceType === 'All' || r.type === resourceType;
      if (!matchesType) return false;
      if (!q) return true;
      const haystack = [r.title, r.description, r.domain, r.type, r.difficulty]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [normalized, resourceType, query]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-14">
      <div className="space-y-4">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Resources' }]} />
        <SectionHeading
          as="h1"
          eyebrow="Public Section 09 · Knowledge Base"
          title="Learning Resources &amp; Study Paths"
          subtitle="Beginner-friendly learning roadmaps, curated quantum guides, tutorials, research papers, and zero-cost open educational platforms."
        />
      </div>

      {/* Beginner Learning Paths */}
      <section className="space-y-6">
        <h3 className="font-display text-2xl font-semibold text-[#FFFFFF]">Beginner Learning Paths</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {LEARNING_PATHS.map((path) => (
            <Card key={path.title} goldAccent>
              <CardHeader>
                <Badge variant="gold" className="w-fit mb-2">
                  {path.level}
                </Badge>
                <CardTitle className="text-base">{path.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <ol className="space-y-2 text-xs text-[#B8B8B8]">
                  {path.steps.map((step, i) => (
                    <li key={step} className="flex items-start gap-2">
                      <span className="font-mono text-[#F5B041]">{i + 1}.</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Curated Library */}
      <section className="space-y-6">
        <h3 className="font-display text-2xl font-semibold text-[#FFFFFF]">
          Quantum Resources, Tutorials, Papers &amp; Documentation
        </h3>

        <SampleBanner
          source={state.source}
          label="Backend resources endpoint is unavailable; showing clearly labelled [Sample] study materials."
        />

        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B8B8B8]" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tutorials, papers, guides, or domain..."
              className="pl-9"
              aria-label="Search learning resources"
            />
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter resources by type">
            {RESOURCE_TYPES.map((type) => (
              <Button
                key={type}
                size="sm"
                variant={resourceType === type ? 'primary' : 'secondary'}
                onClick={() => setResourceType(type)}
              >
                {type}
              </Button>
            ))}
          </div>
        </div>

        {state.loading ? (
          <LoadingState message="Loading learning resources..." />
        ) : !filtered.length ? (
          <EmptyState
            icon={BookOpen}
            title="No Resources Found"
            description="No resources match the selected filter or search query."
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setResourceType('All');
                  setQuery('');
                }}
              >
                Show All Resources
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map((item) => (
              <Card key={item.id} interactive className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <Badge variant="gold">{item.domain}</Badge>
                    <Badge variant="outline">{item.difficulty}</Badge>
                  </div>
                  <CardTitle className="text-base">{item.title}</CardTitle>
                  <CardDescription>{item.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-mono text-[#D4AF37]">{item.type}</span>
                  <div className="flex flex-wrap items-center gap-3">
                    {item.filePath && (
                      item.membersOnly ? (
                        <button
                          type="button"
                          disabled={downloadingId === item.id}
                          onClick={() => handleAuthorizedDownload(item)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F5B041] hover:underline disabled:opacity-60"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          {downloadingId === item.id ? 'Downloading...' : 'Download Member File'}
                        </button>
                      ) : resolveMediaUrl(item.filePath) ? (
                        <a
                          href={resolveMediaUrl(item.filePath)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F5B041] hover:underline"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          Download File
                        </a>
                      ) : null
                    )}
                    {(() => {
                      const safeResourceHref = sanitizeSafeHref(item.resourceUrl);
                      return safeResourceHref ? (
                        <a
                          href={resolveMediaUrl(safeResourceHref)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F5B041] hover:underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          Open Resource
                        </a>
                      ) : null;
                    })()}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Recommended Platforms */}
      <section className="space-y-6">
        <div className="flex items-center gap-2.5">
          <GraduationCap className="h-5 w-5 text-[#D4AF37]" aria-hidden="true" />
          <h3 className="font-display text-2xl font-semibold text-[#FFFFFF]">
            Recommended Free Learning Platforms
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {RECOMMENDED_PLATFORMS.map((platform) => (
            <Card key={platform.name} interactive className="p-5 flex flex-col justify-between gap-3">
              <div>
                <Badge variant="outline" className="mb-2">
                  {platform.cost}
                </Badge>
                <h4 className="font-display text-base font-semibold text-[#FFFFFF]">{platform.name}</h4>
                <p className="text-xs text-[#B8B8B8] mt-1">{platform.category}</p>
              </div>
              <a
                href={platform.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F5B041] hover:underline"
              >
                <span>Open Platform</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
