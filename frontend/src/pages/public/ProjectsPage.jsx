import { ExternalLink, FileText, FlaskConical, FolderGit2, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { SampleBanner } from '../../components/common/SampleBanner';
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  LoadingState,
  Modal,
  SectionHeading,
} from '../../components/ui';
import { SAMPLE_PROJECTS } from '../../data/sampleData';
import { usePageMeta } from '../../hooks/usePageMeta';
import { publicService } from '../../services/publicService';
import { resolveMediaUrl } from '../../services/apiClient';
import { isExternalOrApiUrl, sanitizeSafeHref } from '../../utils/urlSecurity';

const PROJECT_CATEGORIES = [
  'All',
  'Student Projects',
  'Research Initiatives',
  'Innovation Showcases',
  'Collaborative Projects',
  'Research Publications',
  'Project Documentation',
];

function inferCategory(item) {
  if (item.category) return item.category;
  const tags = (item.tags || '').toLowerCase();
  if (tags.includes('publication') || tags.includes('paper')) return 'Research Publications';
  if (tags.includes('doc') || tags.includes('playbook')) return 'Project Documentation';
  if (tags.includes('collab') || tags.includes('team')) return 'Collaborative Projects';
  if (item.status === 'IN_PROGRESS' || item.status === 'PROPOSED') return 'Research Initiatives';
  if (item.status === 'COMPLETED') return 'Innovation Showcases';
  return 'Student Projects';
}

export function ProjectsPage() {
  usePageMeta({
    title: 'Projects & Research',
    description:
      'Student projects, research initiatives, innovation showcases, collaborative builds, publications, and engineering documentation.',
  });

  const [state, setState] = useState({ items: [], source: 'api', loading: true });
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [selectedProject, setSelectedProject] = useState(null);

  useEffect(() => {
    let mounted = true;
    publicService.getProjects(SAMPLE_PROJECTS).then((res) => {
      if (!mounted) return;
      setState({ items: res.items, source: res.source, loading: false });
    });
    return () => {
      mounted = false;
    };
  }, []);

  const normalized = useMemo(
    () =>
      state.items.map((item) => ({
        ...item,
        domain: item.domain || item.domainName || 'Emerging Tech',
        leads: item.leads || item.leadNames || 'Student Research Squad',
        category: inferCategory(item),
      })),
    [state.items],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return normalized.filter((item) => {
      const matchesCat = category === 'All' || item.category === category;
      if (!matchesCat) return false;
      if (!q) return true;
      const haystack = [item.title, item.summary, item.details, item.domain, item.leads, item.tags]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [normalized, category, query]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="space-y-4">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Projects & Research' }]} />
        <SectionHeading
          as="h1"
          eyebrow="Public Section 07 · Applied Inquiry"
          title="Projects &amp; Research"
          subtitle="Interdisciplinary student engineering builds, research initiatives, publications, and reproducible project documentation."
        />
      </div>

      <SampleBanner
        source={state.source}
        label="Backend projects endpoint is unavailable; showing clearly labelled [Sample] project templates."
      />

      <div className="space-y-4">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B8B8B8]" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects by title, domain, tags, or leads..."
            className="pl-9"
            aria-label="Search projects"
          />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter projects by type">
          {PROJECT_CATEGORIES.map((cat) => (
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
        <LoadingState message="Loading project showcases..." />
      ) : !filtered.length ? (
        <EmptyState
          icon={FolderGit2}
          title="No Projects Found"
          description="No published projects matched your selected category or search query."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setCategory('All');
                setQuery('');
              }}
            >
              Show All Projects
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((project) => {
            const docTarget = sanitizeSafeHref(project.documentationUrl, { allowRelative: true }) || '/resources';
            return (
              <Card key={project.id} interactive className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <Badge variant="gold">{project.domain}</Badge>
                    <Badge variant="outline">{project.status}</Badge>
                  </div>
                  <CardTitle className="text-base">{project.title}</CardTitle>
                  <CardDescription>{project.summary}</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-[#B8B8B8]">
                    <span className="text-[#F5B041]">Category:</span> {project.category}
                  </p>
                  <p className="text-xs font-mono text-[#D4AF37] mt-1">{project.leads}</p>
                </CardContent>
                <CardFooter>
                  {isExternalOrApiUrl(docTarget) ? (
                    <a
                      href={resolveMediaUrl(docTarget)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-[#B8B8B8] hover:text-[#F5B041]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      Documentation
                    </a>
                  ) : (
                    <Link
                      to={docTarget}
                      className="inline-flex items-center gap-1.5 text-xs text-[#B8B8B8] hover:text-[#F5B041]"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      Documentation
                    </Link>
                  )}
                  <Button variant="outline" size="sm" onClick={() => setSelectedProject(project)}>
                    Inspect
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedProject)}
        onClose={() => setSelectedProject(null)}
        title={selectedProject?.title || ''}
        description={selectedProject ? `${selectedProject.category} · ${selectedProject.domain}` : ''}
        footer={
          <Button variant="primary" size="sm" onClick={() => setSelectedProject(null)}>
            Close
          </Button>
        }
      >
        {selectedProject && (
          <div className="space-y-4 text-sm text-[#B8B8B8]">
            <div className="flex items-center gap-2 text-xs text-[#F5B041]">
              <FlaskConical className="h-4 w-4" aria-hidden="true" />
              <span>Status: {selectedProject.status}</span>
            </div>
            <p className="text-[#FFFFFF] leading-relaxed">{selectedProject.details || selectedProject.summary}</p>
            <p className="text-xs font-mono text-[#D4AF37]">Leads: {selectedProject.leads}</p>
            {selectedProject.tags && (
              <p className="text-xs text-[#B8B8B8]">
                <span className="text-[#F5B041]">Tags:</span> {selectedProject.tags}
              </p>
            )}
            <div className="flex flex-wrap gap-3 pt-1">
              {(() => {
                const safeRepoHref = sanitizeSafeHref(selectedProject.repoUrl);
                return safeRepoHref ? (
                  <a
                    href={resolveMediaUrl(safeRepoHref)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F5B041] hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    Repository
                  </a>
                ) : null;
              })()}
              {(() => {
                const safeDocHref = sanitizeSafeHref(selectedProject.documentationUrl);
                return safeDocHref ? (
                  <a
                    href={resolveMediaUrl(safeDocHref)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F5B041] hover:underline"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    Documentation
                  </a>
                ) : null;
              })()}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
