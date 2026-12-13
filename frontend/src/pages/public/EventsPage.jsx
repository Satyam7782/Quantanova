import { Calendar, MapPin, Search, Users } from 'lucide-react';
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
import { SAMPLE_EVENTS } from '../../data/sampleData';
import { usePageMeta } from '../../hooks/usePageMeta';
import { publicService } from '../../services/publicService';

const EVENT_CATEGORIES = [
  'All',
  'Workshop',
  'Hackathon',
  'Technical Competition',
  'Guest Lecture',
  'Expert Session',
  'Research Presentation',
];

export function EventsPage() {
  usePageMeta({
    title: 'Events & Workshops',
    description:
      'Explore MRU–QuantaNova upcoming and past workshops, hackathons, technical competitions, guest lectures, and research presentations.',
  });

  const [state, setState] = useState({ items: [], source: 'api', loading: true });
  const [timeline, setTimeline] = useState('ALL');
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [activeEvent, setActiveEvent] = useState(null);

  useEffect(() => {
    let mounted = true;
    publicService.getEvents(SAMPLE_EVENTS).then((res) => {
      if (!mounted) return;
      setState({ items: res.items, source: res.source, loading: false });
    });
    return () => {
      mounted = false;
    };
  }, []);

  const normalized = useMemo(() => {
    return state.items.map((evt) => ({
      ...evt,
      category: evt.category || (evt.allowTeamRegistration ? 'Hackathon' : 'Workshop'),
      timeline: evt.timeline || (evt.eventStatus === 'COMPLETED' ? 'PAST' : 'UPCOMING'),
      dateDisplay: evt.dateDisplay || (evt.eventDatetime ? new Date(evt.eventDatetime).toLocaleString() : 'TBD'),
      deadlineDisplay:
        evt.deadlineDisplay || (evt.registrationDeadline ? new Date(evt.registrationDeadline).toLocaleString() : 'TBD'),
      teamMode:
        evt.teamMode ||
        (evt.allowTeamRegistration
          ? `Team Registration (${evt.minTeamSize}–${evt.maxTeamSize} members)`
          : `Individual (Max ${evt.seatLimit} seats)`),
    }));
  }, [state.items]);

  const filtered = useMemo(() => {
    return normalized.filter((evt) => {
      const evtTimeline = evt.timeline || 'UPCOMING';
      const matchesTimeline = timeline === 'ALL' || evtTimeline === timeline;
      const matchesCategory = category === 'All' || evt.category === category;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        evt.title.toLowerCase().includes(q) ||
        evt.description.toLowerCase().includes(q);
      return matchesTimeline && matchesCategory && matchesQuery;
    });
  }, [normalized, timeline, category, query]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="space-y-4">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Events' }]} />
        <SectionHeading
          as="h1"
          eyebrow="Public Section 04 · Calendar"
          title="Events, Hackathons &amp; Colloquia"
          subtitle="Dynamic event catalog featuring workshops, 6–7 member team hackathons, competitions, guest lectures, and research presentations."
        />
      </div>

      <SampleBanner
        source={state.source}
        label="Events load dynamically from /api/v1/events when connected; currently showing clearly labelled [Sample] event formats."
      />

      {/* Filter Toolbar */}
      <div className="space-y-4 rounded-xl border border-[#D4AF37]/25 bg-[#0A0A0A] p-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by timeline">
            {[
              { id: 'ALL', label: 'All Events' },
              { id: 'UPCOMING', label: 'Upcoming' },
              { id: 'PAST', label: 'Past' },
            ].map((tab) => (
              <Button
                key={tab.id}
                size="sm"
                variant={timeline === tab.id ? 'primary' : 'secondary'}
                onClick={() => setTimeline(tab.id)}
              >
                {tab.label}
              </Button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B8B8B8]"
              aria-hidden="true"
            />
            <Input
              type="search"
              aria-label="Search events"
              placeholder="Search events..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-2 border-t border-[#D4AF37]/25" role="group" aria-label="Filter by category">
          {EVENT_CATEGORIES.map((cat) => (
            <Button
              key={cat}
              size="sm"
              variant={category === cat ? 'outline' : 'ghost'}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </Button>
          ))}
        </div>
      </div>

      {state.loading ? (
        <LoadingState message="Fetching club events..." />
      ) : !filtered.length ? (
        <EmptyState
          title="No Matching Events"
          description="Try clearing the search query or selecting a different event category."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setTimeline('ALL');
                setCategory('All');
                setQuery('');
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((evt) => (
            <Card key={evt.id} interactive className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <Badge variant="gold">{evt.category}</Badge>
                  <Badge variant={evt.registrationStatus === 'OPEN' ? 'champagne' : 'outline'}>
                    {evt.registrationStatus || 'OPEN'}
                  </Badge>
                </div>
                <CardTitle className="text-lg">{evt.title}</CardTitle>
                <CardDescription>{evt.description}</CardDescription>
              </CardHeader>

              <CardContent className="space-y-2 text-xs text-[#B8B8B8]">
                <p className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
                  <span>{evt.dateDisplay}</span>
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
                  <span>{evt.venue}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Users className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
                  <span>{evt.teamMode || `Limit: ${evt.seatLimit} participants`}</span>
                </p>
              </CardContent>

              <CardFooter>
                <span className="font-mono text-xs text-[#B8B8B8]">
                  Seats: {evt.seatsRemaining ?? evt.seatLimit}/{evt.seatLimit}
                </span>
                <Button variant="outline" size="sm" onClick={() => setActiveEvent(evt)}>
                  View Details
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(activeEvent)}
        onClose={() => setActiveEvent(null)}
        title={activeEvent?.title || ''}
        description={activeEvent ? `${activeEvent.category} · ${activeEvent.venue}` : ''}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setActiveEvent(null)}>
              Close
            </Button>
            <Button to="/portal/events" onClick={() => setActiveEvent(null)} variant="primary" size="sm">
              Register in Student Portal
            </Button>
          </>
        }
      >
        {activeEvent && (
          <div className="space-y-3 text-sm text-[#B8B8B8]">
            <p className="text-[#FFFFFF] leading-relaxed">{activeEvent.description}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-[#D4AF37]/25 bg-[#000000] p-4 text-xs">
              <div>
                <span className="block text-[#D4AF37] uppercase">Eligibility</span>
                <span className="text-[#FFFFFF]">{activeEvent.eligibility}</span>
              </div>
              <div>
                <span className="block text-[#D4AF37] uppercase">Deadline</span>
                <span className="text-[#FFFFFF]">{activeEvent.deadlineDisplay}</span>
              </div>
              <div>
                <span className="block text-[#D4AF37] uppercase">Participation Mode</span>
                <span className="text-[#FFFFFF]">{activeEvent.teamMode}</span>
              </div>
              <div>
                <span className="block text-[#D4AF37] uppercase">Capacity</span>
                <span className="text-[#FFFFFF]">{activeEvent.seatLimit} participants</span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
