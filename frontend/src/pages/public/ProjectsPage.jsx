import { FileText, FlaskConical, FolderGit2 } from 'lucide-react';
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
  LoadingState,
  Modal,
  SectionHeading,
} from '../../components/ui';
import { SAMPLE_PROJECTS } from '../../data/sampleData';
import { usePageMeta } from '../../hooks/usePageMeta';
import { publicService } from '../../services/publicService';

const PROJECT_CATEGORIES = [
  'All',
  'Student Projects',
  'Research Initiatives',
  'Innovation Showcases',
  'Collaborative Projects',
  'Research Publications',
  'Project Documentation',
];

export function ProjectsPage() {
  usePageMeta({
    title: 'Projects & Research',
    description:
      'Student projects, research initiatives, innovation showcases, collaborative builds, publications, and engineering documentation.',
  });

  const [state, setState] = useState({ items: [], source: 'api', loading: true });
  const [category, setCategory] = useState('All');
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

  const filtered = useMemo(() => {
    if (category === 'All') return state.items;
    return state.items.filter((item) => item.category === category);
  }, [state.items, category]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="space-y-4">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Projects & Research' }]} />
        <SectionHeading
          eyebrow="Public Section 07 · Applied Inquiry"
          title="Projects &amp; Research"
          subtitle="Interdisciplinary student engineering builds, research initiatives, publications, and reproducible project documentation."
        />
      </div>

      <SampleBanner
        source={state.source}
        label="Showing clearly labelled [Sample] projects and research templates until live project records are published."
      />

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

      {state.loading ? (
        <LoadingState message="Loading project showcases..." />
      ) : !filtered.length ? (
        <EmptyState
          icon={FolderGit2}
          title="No Projects in This Category"
          description="Select another project category to explore active and sample research initiatives."
          action={
            <Button variant="outline" size="sm" onClick={() => setCategory('All')}>
              Show All Projects
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((project) => (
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
                <p className="text-xs text-[#A3A3A3]">
                  <span className="text-[#D8BD83]">Category:</span> {project.category}
                </p>
                <p className="text-xs font-mono text-[#B89A5A] mt-1">{project.leads}</p>
              </CardContent>
              <CardFooter>
                <Link
                  to={project.documentationUrl || '/resources'}
                  className="inline-flex items-center gap-1.5 text-xs text-[#A3A3A3] hover:text-[#D8BD83]"
                >
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  Documentation
                </Link>
                <Button variant="outline" size="sm" onClick={() => setSelectedProject(project)}>
                  Inspect
                </Button>
              </CardFooter>
            </Card>
          ))}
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
          <div className="space-y-4 text-sm text-[#A3A3A3]">
            <div className="flex items-center gap-2 text-xs text-[#D8BD83]">
              <FlaskConical className="h-4 w-4" aria-hidden="true" />
              <span>Status: {selectedProject.status}</span>
            </div>
            <p className="text-[#F5F5F5] leading-relaxed">{selectedProject.summary}</p>
            <p className="text-xs font-mono text-[#B89A5A]">Leads: {selectedProject.leads}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
