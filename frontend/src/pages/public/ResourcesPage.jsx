import { BookOpen, ExternalLink, GraduationCap } from 'lucide-react';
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
  LoadingState,
  SectionHeading,
} from '../../components/ui';
import { LEARNING_PATHS, RECOMMENDED_PLATFORMS } from '../../data/publicContent';
import { SAMPLE_RESOURCES } from '../../data/sampleData';
import { usePageMeta } from '../../hooks/usePageMeta';
import { publicService } from '../../services/publicService';

const RESOURCE_TYPES = [
  'All',
  'Quantum Resources',
  'Tutorials',
  'Research Papers',
  'Technical Documentation',
];

export function ResourcesPage() {
  usePageMeta({
    title: 'Learning Resources',
    description:
      'Beginner learning paths, quantum computing guides, tutorials, research papers, technical documentation, and free platforms.',
  });

  const [state, setState] = useState({ items: [], source: 'api', loading: true });
  const [resourceType, setResourceType] = useState('All');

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

  const filtered = useMemo(() => {
    if (resourceType === 'All') return state.items;
    return state.items.filter((r) => r.type === resourceType);
  }, [state.items, resourceType]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-14">
      <div className="space-y-4">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Resources' }]} />
        <SectionHeading
          eyebrow="Public Section 09 · Knowledge Base"
          title="Learning Resources &amp; Study Paths"
          subtitle="Beginner-friendly learning roadmaps, curated quantum guides, tutorials, research papers, and zero-cost open educational platforms."
        />
      </div>

      {/* Beginner Learning Paths */}
      <section className="space-y-6">
        <h3 className="font-display text-2xl font-semibold text-[#F5F5F5]">Beginner Learning Paths</h3>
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
                <ol className="space-y-2 text-xs text-[#A3A3A3]">
                  {path.steps.map((step, i) => (
                    <li key={step} className="flex items-start gap-2">
                      <span className="font-mono text-[#D8BD83]">{i + 1}.</span>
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
        <h3 className="font-display text-2xl font-semibold text-[#F5F5F5]">
          Quantum Resources, Tutorials, Papers &amp; Documentation
        </h3>

        <SampleBanner
          source={state.source}
          label="Showing clearly labelled [Sample] study materials until the Phase 4–5 resources API is connected."
        />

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

        {state.loading ? (
          <LoadingState message="Loading learning resources..." />
        ) : !filtered.length ? (
          <EmptyState
            icon={BookOpen}
            title="No Resources Found"
            description="No resources match the selected filter."
            action={
              <Button variant="outline" size="sm" onClick={() => setResourceType('All')}>
                Show All Resources
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map((item) => (
              <Card key={item.id} interactive>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <Badge variant="gold">{item.domain}</Badge>
                    <Badge variant="outline">{item.difficulty}</Badge>
                  </div>
                  <CardTitle className="text-base">{item.title}</CardTitle>
                  <CardDescription>{item.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <span className="text-xs font-mono text-[#B89A5A]">{item.type}</span>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Recommended Platforms */}
      <section className="space-y-6">
        <div className="flex items-center gap-2.5">
          <GraduationCap className="h-5 w-5 text-[#B89A5A]" aria-hidden="true" />
          <h3 className="font-display text-2xl font-semibold text-[#F5F5F5]">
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
                <h4 className="font-display text-base font-semibold text-[#F5F5F5]">{platform.name}</h4>
                <p className="text-xs text-[#A3A3A3] mt-1">{platform.category}</p>
              </div>
              <a
                href={platform.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D8BD83] hover:underline"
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
