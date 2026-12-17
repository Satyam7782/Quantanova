import { Award, ExternalLink, Search } from 'lucide-react';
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
import { SAMPLE_ACHIEVEMENTS } from '../../data/sampleData';
import { usePageMeta } from '../../hooks/usePageMeta';
import { resolveMediaUrl } from '../../services/apiClient';
import { publicService } from '../../services/publicService';
import { sanitizeSafeHref } from '../../utils/urlSecurity';

const ACHIEVEMENT_CATEGORIES = [
  'All',
  'Club Accomplishments',
  'Competition Winners',
  'Certifications',
  'Recognitions',
  'Student Success Stories',
  'Project Achievements',
];

function matchAchievementCategory(itemCategory, selected) {
  if (selected === 'All') return true;
  const norm = (itemCategory || '').toLowerCase();
  const target = selected.toLowerCase();
  if (norm === target) return true;
  if (target === 'competition winners') return norm.includes('competition') || norm.includes('hackathon');
  if (target === 'certifications') return norm.includes('certif');
  if (target === 'recognitions') return norm.includes('recogni') || norm.includes('award');
  if (target === 'student success stories') return norm.includes('story') || norm.includes('student');
  if (target === 'project achievements') return norm.includes('project');
  if (target === 'club accomplishments') return norm.includes('club') || norm.includes('accomplish');
  return false;
}

export function AchievementsPage() {
  usePageMeta({
    title: 'Achievements',
    description:
      'MRU–QuantaNova milestones: club accomplishments, competition winners, certifications, recognitions, student stories, and project honours.',
  });

  const [state, setState] = useState({ items: [], source: 'api', loading: true });
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let mounted = true;
    publicService.getAchievements(SAMPLE_ACHIEVEMENTS).then((res) => {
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
        dateDisplay:
          item.dateDisplay || (item.achievedDate ? new Date(item.achievedDate).toLocaleDateString() : 'Milestone'),
      })),
    [state.items],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return normalized.filter((item) => {
      if (!matchAchievementCategory(item.category, category)) return false;
      if (!q) return true;
      const haystack = [item.title, item.description, item.recipients, item.category]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [normalized, category, query]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="space-y-4">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Achievements' }]} />
        <SectionHeading
          as="h1"
          eyebrow="Public Section 11 · Milestones & Recognition"
          title="Club &amp; Student Achievements"
          subtitle="Celebrating verified hackathon placements, certifications, institutional recognitions, and research milestones."
        />
      </div>

      <SampleBanner
        source={state.source}
        label="Backend achievements endpoint is unavailable; showing clearly labelled [Sample] milestone entries."
      />

      <div className="space-y-4">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B8B8B8]" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search achievements, recipients, or categories..."
            className="pl-9"
            aria-label="Search achievements"
          />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter achievements by category">
          {ACHIEVEMENT_CATEGORIES.map((cat) => (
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
        <LoadingState message="Loading achievements..." />
      ) : !filtered.length ? (
        <EmptyState
          icon={Award}
          title="No Achievements Found"
          description="Try selecting another achievement category or clearing your search."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setCategory('All');
                setQuery('');
              }}
            >
              View All Achievements
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => (
            <Card key={item.id} interactive className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <Badge variant="gold">{item.category}</Badge>
                  <span className="font-mono text-xs text-[#B8B8B8]">{item.dateDisplay}</span>
                </div>
                <CardTitle className="text-base">{item.title}</CardTitle>
                <CardDescription>{item.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-xs font-mono text-[#F5B041]">{item.recipients}</p>
                {(() => {
                  const safeProofHref = sanitizeSafeHref(item.proofUrl);
                  return safeProofHref ? (
                    <a
                      href={resolveMediaUrl(safeProofHref)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-[#B8B8B8] hover:text-[#F5B041]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      Verification Link
                    </a>
                  ) : null;
                })()}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
