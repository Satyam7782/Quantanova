import { BookOpen, Compass, Cpu, FlaskConical, Layers } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  SectionHeading,
} from '../../components/ui';
import { DOMAIN_DETAILS } from '../../data/publicContent';
import { usePageMeta } from '../../hooks/usePageMeta';

export function DomainsPage() {
  usePageMeta({
    title: 'Technology Domains',
    description:
      'Explore Quantum Computing, Quantum Technologies, AI, Machine Learning, Robotics, Cybersecurity, Cloud, IoT, Blockchain, and Research tracks.',
  });

  const [selectedSlug, setSelectedSlug] = useState('all');
  const visibleDomains =
    selectedSlug === 'all'
      ? DOMAIN_DETAILS
      : DOMAIN_DETAILS.filter((domain) => domain.slug === selectedSlug);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="space-y-4">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Domains' }]} />
        <SectionHeading
          eyebrow="Public Section 03 · Technical Disciplines"
          title="Technology Domains"
          subtitle="Structured, beginner-friendly tracks covering theory, applications, guided workshops, and open-source resources."
        />
      </div>

      {/* Domain Filter Pills */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter technology domains">
        <Button
          size="sm"
          variant={selectedSlug === 'all' ? 'primary' : 'secondary'}
          onClick={() => setSelectedSlug('all')}
        >
          All Domains ({DOMAIN_DETAILS.length})
        </Button>
        {DOMAIN_DETAILS.map((domain) => (
          <Button
            key={domain.slug}
            size="sm"
            variant={selectedSlug === domain.slug ? 'primary' : 'secondary'}
            onClick={() => setSelectedSlug(domain.slug)}
          >
            {domain.name}
          </Button>
        ))}
      </div>

      {/* Detailed Domain Cards */}
      <div className="space-y-8">
        {visibleDomains.map((domain, index) => (
          <Card key={domain.slug} id={domain.slug} className="overflow-hidden">
            <CardHeader className="border-b border-[#252525] bg-[#141414]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <Badge variant="gold">Domain {String(index + 1).padStart(2, '0')}</Badge>
                    <span className="text-xs text-[#A3A3A3]">{domain.tagline}</span>
                  </div>
                  <CardTitle className="text-xl sm:text-2xl pt-1">{domain.name}</CardTitle>
                </div>
                <Button to="/resources" variant="outline" size="sm">
                  Related Resources
                </Button>
              </div>
              <CardDescription className="pt-2 text-sm">{domain.introduction}</CardDescription>
            </CardHeader>

            <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="space-y-2">
                <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#D8BD83]">
                  <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                  Applications
                </h4>
                <ul className="space-y-1.5 text-xs text-[#A3A3A3]">
                  {domain.applications.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#D8BD83]">
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  Learning Opportunities
                </h4>
                <ul className="space-y-1.5 text-xs text-[#A3A3A3]">
                  {domain.learningOpportunities.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#D8BD83]">
                  <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                  Club Activities
                </h4>
                <ul className="space-y-1.5 text-xs text-[#A3A3A3]">
                  {domain.activities.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#D8BD83]">
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  Learning Resources
                </h4>
                <ul className="space-y-1.5 text-xs text-[#A3A3A3]">
                  {domain.learningResources.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Layers className="h-5 w-5 text-[#B89A5A] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h3 className="font-display text-base font-semibold text-[#F5F5F5]">New to these domains?</h3>
            <p className="text-xs text-[#A3A3A3] mt-0.5">
              Start with our zero-to-one beginner roadmaps and curated free learning platforms.
            </p>
          </div>
        </div>
        <Button to="/resources" variant="primary" size="sm">
          Beginner Learning Paths
        </Button>
      </Card>
    </div>
  );
}
