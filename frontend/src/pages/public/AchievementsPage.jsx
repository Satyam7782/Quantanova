import { Award } from 'lucide-react';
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
import { SAMPLE_ACHIEVEMENTS } from '../../data/sampleData';
import { usePageMeta } from '../../hooks/usePageMeta';
import { publicService } from '../../services/publicService';

const ACHIEVEMENT_CATEGORIES = [
  'All',
  'Club Accomplishments',
  'Competition Winners',
  'Certifications',
  'Recognitions',
  'Student Success Stories',
  'Project Achievements',
];

export function AchievementsPage() {
  usePageMeta({
    title: 'Achievements',
    description:
      'MRU–QuantaNova milestones: club accomplishments, competition winners, certifications, recognitions, student stories, and project honours.',
  });

  const [state, setState] = useState({ items: [], source: 'api', loading: true });
  const [category, setCategory] = useState('All');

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

  const filtered = useMemo(() => {
    if (category === 'All') return state.items;
    return state.items.filter((item) => item.category === category);
  }, [state.items, category]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="space-y-4">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Achievements' }]} />
        <SectionHeading
          eyebrow="Public Section 11 · Milestones & Recognition"
          title="Club &amp; Student Achievements"
          subtitle="Celebrating verified hackathon placements, certifications, institutional recognitions, and research milestones."
        />
      </div>

      <SampleBanner
        source={state.source}
        label="Showing clearly labelled [Sample] achievement entries until verified records are published in the database."
      />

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

      {state.loading ? (
        <LoadingState message="Loading achievements..." />
      ) : !filtered.length ? (
        <EmptyState
          icon={Award}
          title="No Achievements in Category"
          description="Try selecting another achievement category."
          action={
            <Button variant="outline" size="sm" onClick={() => setCategory('All')}>
              View All Achievements
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => (
            <Card key={item.id} interactive>
              <CardHeader>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <Badge variant="gold">{item.category}</Badge>
                  <span className="font-mono text-xs text-[#A3A3A3]">{item.dateDisplay}</span>
                </div>
                <CardTitle className="text-base">{item.title}</CardTitle>
                <CardDescription>{item.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-xs font-mono text-[#D8BD83]">{item.recipients}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
