import { ArrowRight, Award, Calendar, Compass, Cpu, Instagram, Linkedin, Mail, Sparkles, Users } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { SampleBanner } from '../../components/common/SampleBanner';
import {
  CircuitCorners,
  ClubEmblem,
  PillarCollaborateIcon,
  PillarExploreIcon,
  PillarInnovateIcon,
  PillarResearchIcon,
  ScientificLinePattern,
} from '../../components/quantum';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  LoadingState,
  SectionHeading,
} from '../../components/ui';
import { ABOUT_CONTENT, DOMAIN_DETAILS, MEMBERSHIP_CONTENT } from '../../data/publicContent';
import { SAMPLE_ACHIEVEMENTS, SAMPLE_PROJECTS } from '../../data/sampleData';
import { usePublicConfig } from '../../contexts/PublicConfigContext';
import { useColdStartRecoveryRefresh } from '../../hooks/useBackendReadiness';
import { usePageMeta } from '../../hooks/usePageMeta';
import { publicService } from '../../services/publicService';
import { CLUB_IDENTITY, resolveOfficialContact } from '../../utils/constants';

const CORE_PILLARS = [
  {
    key: 'EXPLORE',
    title: 'EXPLORE',
    Icon: PillarExploreIcon,
    description:
      'Discover next-generation frontiers, explore quantum computing and stay ahead of emerging technology trends.',
  },
  {
    key: 'RESEARCH',
    title: 'RESEARCH',
    Icon: PillarResearchIcon,
    description:
      'Engage in deep technical inquiry, explore academic research and develop experimental R&D projects.',
  },
  {
    key: 'COLLABORATE',
    title: 'COLLABORATE',
    Icon: PillarCollaborateIcon,
    description:
      'Build meaningful connections through peer teamwork, hackathons, industry networking and interdisciplinary projects.',
  },
  {
    key: 'INNOVATE',
    title: 'INNOVATE',
    Icon: PillarInnovateIcon,
    description:
      'Transform bold ideas into working prototypes and develop innovative solutions to real-world challenges.',
  },
];

export function HomePage() {
  usePageMeta({
    title: 'Home',
    description:
      'MRU-QUANTANOVA CLUB — Future & Emerging Technologies Club at Malla Reddy University, Hyderabad. Building the Future, Together.',
  });

  const [eventsState, setEventsState] = useState({ items: [], status: 'loading', error: '' });
  const [projectsState, setProjectsState] = useState({ items: [], source: 'api', loading: true });
  const [achievementsState, setAchievementsState] = useState({ items: [], source: 'api', loading: true });
  const { siteSettings } = usePublicConfig();

  const mountedRef = useRef(true);
  const eventsAbortRef = useRef(null);
  const eventsReqSeqRef = useRef(0);

  const loadUpcomingEvents = useCallback(async () => {
    eventsAbortRef.current?.abort();
    const controller = new AbortController();
    eventsAbortRef.current = controller;
    eventsReqSeqRef.current += 1;
    const reqId = eventsReqSeqRef.current;

    setEventsState({ items: [], status: 'loading', error: '' });
    try {
      const rawEvents = await publicService.getLiveEvents({ signal: controller.signal });
      if (!mountedRef.current || reqId !== eventsReqSeqRef.current) return;
      const upcomingItems = rawEvents
        .map((e) => ({
          ...e,
          category: e.category || (e.allowTeamRegistration ? 'Team Event' : 'Workshop'),
          dateDisplay: e.dateDisplay || (e.eventDatetime ? new Date(e.eventDatetime).toLocaleDateString() : 'TBD'),
        }))
        .filter((e) => {
          if (e.eventStatus === 'COMPLETED' || e.eventStatus === 'CANCELLED' || e.eventStatus === 'DRAFT') {
            return false;
          }
          return (e.timeline || 'UPCOMING') === 'UPCOMING';
        })
        .slice(0, 3);

      setEventsState({
        items: upcomingItems,
        status: upcomingItems.length > 0 ? 'success' : 'empty',
        error: '',
      });
    } catch (err) {
      if (!mountedRef.current || reqId !== eventsReqSeqRef.current) return;
      if (controller.signal.aborted && !err?.isTimeout) return;
      setEventsState({
        items: [],
        status: 'error',
        error: err?.isTimeout
          ? 'The server is taking longer than expected to respond. Please try again in a moment.'
          : err?.message || 'Unable to load upcoming events right now.',
      });
    }
  }, []);

  const loadSecondaryCatalogs = useCallback(() => {
    return Promise.allSettled([
      publicService.getProjects(SAMPLE_PROJECTS),
      publicService.getAchievements(SAMPLE_ACHIEVEMENTS),
    ]).then(([projResult, achResult]) => {
      if (!mountedRef.current) return;
      if (projResult.status === 'fulfilled' && projResult.value) {
        setProjectsState({ items: projResult.value.items, source: projResult.value.source, loading: false });
      } else {
        setProjectsState({ items: SAMPLE_PROJECTS, source: 'sample', loading: false });
      }
      if (achResult.status === 'fulfilled' && achResult.value) {
        setAchievementsState({ items: achResult.value.items, source: achResult.value.source, loading: false });
      } else {
        setAchievementsState({ items: SAMPLE_ACHIEVEMENTS, source: 'sample', loading: false });
      }
    });
  }, []);

  const refreshHomeLiveContent = useCallback(() => {
    loadUpcomingEvents();
    loadSecondaryCatalogs();
  }, [loadUpcomingEvents, loadSecondaryCatalogs]);

  useEffect(() => {
    mountedRef.current = true;
    loadUpcomingEvents();
    loadSecondaryCatalogs();

    return () => {
      mountedRef.current = false;
      eventsAbortRef.current?.abort();
    };
  }, [loadUpcomingEvents, loadSecondaryCatalogs]);

  useColdStartRecoveryRefresh(refreshHomeLiveContent);

  const upcomingPreview = eventsState.items;
  const featuredProjects = projectsState.items.slice(0, 3).map((p) => ({
    ...p,
    domain: p.domain || p.domainName || 'Emerging Tech',
    leads: p.leads || p.leadNames || 'Student Research Squad',
  }));
  const achievementsPreview = achievementsState.items.slice(0, 3).map((a) => ({
    ...a,
    dateDisplay: a.dateDisplay || (a.achievedDate ? new Date(a.achievedDate).toLocaleDateString() : 'Milestone'),
  }));

  const {
    email: contactEmail,
    instagramHandle,
    instagramUrl,
    linkedinLabel,
    linkedinUrl: linkedinHref,
    banner: announcementBanner,
  } = resolveOfficialContact(siteSettings);

  return (
    <div className="bg-[#000000]">
      {/* 1. Luxury Dark-Tech Hero Section */}
      <section className="relative overflow-hidden border-b border-[#D4AF37]/25 bg-[#000000]">
        <ScientificLinePattern />
        <CircuitCorners opacityClass="opacity-45" />

        {/* Restrained centered ambient gold radial glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-14 h-96 w-96 -translate-x-1/2 rounded-full bg-[#F5B041]/10 blur-3xl"
        />

        <div className="relative mx-auto flex max-w-5xl flex-col items-center px-4 sm:px-6 lg:px-8 py-10 sm:py-12 lg:py-14 text-center space-y-5">
          {announcementBanner && (
            <div
              role="status"
              className="rounded-full border border-[#D4AF37]/40 bg-[#0A0A0A]/90 px-4 py-1.5 text-xs text-[#F5B041] backdrop-blur-md"
            >
              {announcementBanner}
            </div>
          )}

          {/* Official Circular Gold Emblem */}
          <div className="relative flex items-center justify-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-4 rounded-full bg-[#FFAA00]/15 blur-2xl"
            />
            <ClubEmblem size={196} animated className="relative h-36 w-36 sm:h-44 sm:w-44 lg:h-48 lg:w-48 drop-shadow-[0_0_24px_rgba(212,175,55,0.22)]" />
          </div>

          <div className="space-y-3">
            <Badge variant="gold" className="mx-auto">
              {CLUB_IDENTITY.institution}
            </Badge>

            <h1
              aria-label="MRU-QUANTANOVA CLUB"
              className="font-display text-3xl sm:text-5xl lg:text-[3.25rem] font-bold tracking-tight uppercase leading-tight"
            >
              <span className="text-[#FFFFFF]">MRU-</span>
              <span className="text-[#F5B041]">QUANTANOVA CLUB</span>
            </h1>

            <p className="font-display text-lg sm:text-2xl font-medium text-[#FFFFFF]">
              Future &amp; Emerging Technologies Club
            </p>
          </div>

          {/* Tagline with horizontal metallic gold rules on both sides */}
          <div className="flex w-full max-w-2xl items-center justify-center gap-4 pt-0.5">
            <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-r from-transparent to-[#D4AF37]" />
            <p className="font-display text-xs sm:text-sm md:text-base font-bold uppercase tracking-[0.2em] text-[#F5B041]">
              BUILDING THE FUTURE, TOGETHER.
            </p>
            <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-l from-transparent to-[#D4AF37]" />
          </div>

          <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-[#B8B8B8]">
            Official deep-technology and research collective at Malla Reddy University—uniting student innovators
            across quantum computing, AI, robotics, cybersecurity, cloud engineering, and interdisciplinary research.
          </p>

          {/* Hero Action CTAs */}
          <div className="flex flex-wrap items-center justify-center gap-3.5 pt-1">
            <Button to="/membership" variant="primary" size="lg" rightIcon={ArrowRight}>
              Join the Club
            </Button>
            <Button to="/events" variant="primary" size="lg">
              Explore Events
            </Button>
            <Button to="/contact?type=collaboration" variant="outline" size="lg">
              Collaborate With Us
            </Button>
          </div>
        </div>
      </section>

      {/* 2. OUR CORE PILLARS — 4-Column Responsive Glassmorphism Grid */}
      <section className="relative border-b border-[#D4AF37]/20 bg-[#0A0A0A]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 space-y-10">
          <SectionHeading
            align="center"
            eyebrow="Institutional Ethos"
            title="OUR CORE PILLARS"
            subtitle="Four foundational disciplines guiding student exploration, deep inquiry, collaboration, and engineering execution."
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {CORE_PILLARS.map((pillar) => {
              const IconComponent = pillar.Icon;
              return (
                <Card
                  key={pillar.key}
                  interactive
                  goldAccent
                  className="flex h-full flex-col items-center text-center p-6 bg-[rgba(10,10,10,0.88)] backdrop-blur-md hover:-translate-y-0.5 hover:shadow-[0_0_28px_-6px_rgba(245,176,65,0.28)] transition-all duration-200"
                >
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-xl border border-[#D4AF37]/30 bg-[#000000]">
                    <IconComponent className="h-11 w-11" />
                  </div>
                  <h3 className="font-display text-lg font-bold tracking-[0.14em] text-[#FFFFFF]">
                    {pillar.title}
                  </h3>
                  <div className="my-3 h-px w-14 bg-gradient-to-r from-transparent via-[#F5B041] to-transparent" />
                  <p className="text-sm leading-relaxed text-[#B8B8B8]">{pillar.description}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Club Charter + Vision & Mission */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 space-y-10 bg-[#000000]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <SectionHeading
            eyebrow="Club Charter"
            title="Advancing Interdisciplinary Research at MRU"
            subtitle={ABOUT_CONTENT.introduction}
          />
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#D4AF37] shrink-0">
            {CLUB_IDENTITY.tagline}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card goldAccent interactive>
            <CardHeader>
              <Compass className="h-5 w-5 text-[#F5B041] mb-2" aria-hidden="true" />
              <CardTitle>Our Vision</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-[#B8B8B8] leading-relaxed">{ABOUT_CONTENT.vision}</p>
            </CardContent>
          </Card>

          <Card interactive>
            <CardHeader>
              <Sparkles className="h-5 w-5 text-[#D4AF37] mb-2" aria-hidden="true" />
              <CardTitle>Our Mission</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-[#B8B8B8] leading-relaxed">{ABOUT_CONTENT.mission}</p>
            </CardContent>
          </Card>
        </div>

        <div>
          <Link to="/about" className="text-sm font-medium text-[#F5B041] hover:underline">
            Read full charter, objectives, and core values →
          </Link>
        </div>
      </section>

      {/* 4. Technology Domains */}
      <section id="domains" className="border-t border-[#D4AF37]/20 bg-[#0A0A0A]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <SectionHeading
              eyebrow="Research & Learning Tracks"
              title="Technology Domains"
              subtitle="Beginner-friendly entry points into quantum computing, AI, robotics, cybersecurity, and emerging research."
            />
            <Button to="/domains" variant="outline" size="sm" rightIcon={ArrowRight} className="shrink-0">
              All Domain Guides
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {DOMAIN_DETAILS.map((domain, index) => (
              <Link key={domain.slug} to={`/domains#${domain.slug}`} className="block group">
                <Card interactive className="h-full p-5 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-mono text-[11px] text-[#D4AF37]">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <Cpu className="h-4 w-4 text-[#B8B8B8] group-hover:text-[#F5B041] transition-colors" aria-hidden="true" />
                    </div>
                    <h3 className="font-display text-base font-semibold text-[#FFFFFF] group-hover:text-[#F5B041] transition-colors">
                      {domain.name}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#B8B8B8] leading-relaxed">{domain.tagline}</p>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Upcoming Events */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 space-y-8 border-t border-[#D4AF37]/20 bg-[#000000]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <SectionHeading
            eyebrow="Calendar & Workshops"
            title="Upcoming Events"
            subtitle="Technical workshops, 6–7 member buildathons, competitions, and guest colloquia."
          />
          <Button to="/events" variant="outline" size="sm" rightIcon={ArrowRight} className="shrink-0">
            View All Events
          </Button>
        </div>

        {eventsState.status === 'loading' && (
          <LoadingState message="Checking upcoming club events..." />
        )}

        {eventsState.status === 'error' && (
          <ErrorState
            title="Unable to Load Upcoming Events"
            message={eventsState.error}
            onRetry={loadUpcomingEvents}
          />
        )}

        {eventsState.status === 'empty' && (
          <EmptyState
            icon={Calendar}
            title="No Upcoming Events Scheduled"
            description="No upcoming workshops, buildathons, or colloquia are currently scheduled. Explore past sessions or check back soon."
            action={
              <Button to="/events" variant="outline" size="sm">
                Browse Events Calendar
              </Button>
            }
          />
        )}

        {eventsState.status === 'success' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {upcomingPreview.map((evt) => (
              <Card key={evt.id} interactive className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <Badge variant="gold">{evt.category}</Badge>
                    <span className="font-mono text-[11px] text-[#B8B8B8]">{evt.seatLimit} seats</span>
                  </div>
                  <CardTitle className="text-base">{evt.title}</CardTitle>
                  <CardDescription>{evt.description}</CardDescription>
                </CardHeader>
                <CardFooter className="text-xs text-[#B8B8B8]">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
                    {evt.dateDisplay}
                  </span>
                  <Link to="/events" className="text-[#F5B041] font-medium hover:underline">
                    Details →
                  </Link>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* 6. Featured Projects & Club Achievements */}
      <section className="border-t border-[#D4AF37]/20 bg-[#0A0A0A]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 space-y-14">
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <SectionHeading
                eyebrow="Engineering & Inquiry"
                title="Featured Projects & Research"
                subtitle="Student prototypes, interdisciplinary builds, and research documentation."
              />
              <Button to="/projects" variant="outline" size="sm" rightIcon={ArrowRight} className="shrink-0">
                All Projects
              </Button>
            </div>
            {projectsState.loading ? (
              <LoadingState message="Loading featured projects..." />
            ) : projectsState.source === 'api' && featuredProjects.length === 0 ? (
              <EmptyState
                icon={Cpu}
                title="Featured Projects Coming Soon"
                description="Student engineering builds, research papers, and interdisciplinary prototypes will appear here once published."
              />
            ) : (
              <>
                <SampleBanner
                  source={projectsState.source}
                  label="Displaying clearly labelled [Sample] project showcases until official project records are published."
                />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {featuredProjects.map((project) => (
                    <Card key={project.id} interactive>
                      <CardHeader>
                        <Badge variant="outline" className="w-fit mb-2">
                          {project.domain}
                        </Badge>
                        <CardTitle className="text-base">{project.title}</CardTitle>
                        <CardDescription>{project.summary}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <p className="text-xs font-mono text-[#D4AF37]">{project.leads}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="gold-rule" />

          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <SectionHeading
                eyebrow="Milestones"
                title="Club Achievements"
                subtitle="Recognitions, certifications, competition highlights, and student progress."
              />
              <Button to="/achievements" variant="outline" size="sm" rightIcon={ArrowRight} className="shrink-0">
                All Achievements
              </Button>
            </div>
            {achievementsState.loading ? (
              <LoadingState message="Loading club achievements..." />
            ) : achievementsState.source === 'api' && achievementsPreview.length === 0 ? (
              <EmptyState
                icon={Award}
                title="Achievements Coming Soon"
                description="Verified student competition awards, certifications, and research milestones will appear here once published."
              />
            ) : (
              <>
                <SampleBanner
                  source={achievementsState.source}
                  label="Displaying clearly labelled [Sample] achievement records until official milestones are published."
                />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {achievementsPreview.map((item) => (
                    <Card key={item.id} interactive>
                      <CardHeader>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <Award className="h-4 w-4 text-[#F5B041]" aria-hidden="true" />
                          <span className="font-mono text-[11px] text-[#B8B8B8]">{item.dateDisplay}</span>
                        </div>
                        <CardTitle className="text-base">{item.title}</CardTitle>
                        <CardDescription>{item.description}</CardDescription>
                      </CardHeader>
                    </Card>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* 7. Membership Invitation & Direct Official Contact */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 space-y-10 border-t border-[#D4AF37]/20 bg-[#000000]">
        <Card goldAccent className="p-6 sm:p-10 bg-[rgba(10,10,10,0.88)] backdrop-blur-md">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <Badge variant="champagne">Open to MRU Students</Badge>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FFFFFF]">
                Begin Your Research &amp; Engineering Journey
              </h2>
              <p className="text-sm sm:text-base text-[#B8B8B8] leading-relaxed">
                {MEMBERSHIP_CONTENT.introduction}
              </p>
              <p className="text-xs text-[#F5B041]">
                Fee Notice: {MEMBERSHIP_CONTENT.feeNotice.proposedAmount} ({MEMBERSHIP_CONTENT.feeNotice.status}) —
                No payment is collected during application.
              </p>
            </div>
            <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
              <Button to="/membership" variant="primary" size="lg" leftIcon={Users}>
                Membership Guide
              </Button>
              <Button to="/portal/membership" variant="outline" size="lg">
                Student Portal
              </Button>
            </div>
          </div>
        </Card>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 rounded-xl border border-[#D4AF37]/25 bg-[rgba(10,10,10,0.88)] px-6 py-5 backdrop-blur-md">
          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-[0.18em] text-[#F5B041]">
              Official Club Channels
            </h3>
            <p className="text-xs text-[#B8B8B8] mt-1">
              Reach MRU-QUANTANOVA CLUB directly via email, Instagram, or club administration.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={`mailto:${contactEmail}`}
              className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-[#000000] px-3.5 py-1.5 text-xs text-[#FFFFFF] hover:border-[#F5B041] hover:text-[#F5B041] transition-colors"
            >
              <Mail className="h-3.5 w-3.5 text-[#F5B041]" aria-hidden="true" />
              <span>{contactEmail}</span>
            </a>
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-[#000000] px-3.5 py-1.5 text-xs text-[#FFFFFF] hover:border-[#F5B041] hover:text-[#F5B041] transition-colors"
            >
              <Instagram className="h-3.5 w-3.5 text-[#F5B041]" aria-hidden="true" />
              <span>{instagramHandle}</span>
            </a>
            {linkedinHref ? (
              <a
                href={linkedinHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-[#000000] px-3.5 py-1.5 text-xs text-[#FFFFFF] hover:border-[#F5B041] hover:text-[#F5B041] transition-colors"
              >
                <Linkedin className="h-3.5 w-3.5 text-[#F5B041]" aria-hidden="true" />
                <span>{linkedinLabel}</span>
              </a>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/30 bg-[#000000] px-3.5 py-1.5 text-xs text-[#FFFFFF]">
                <Linkedin className="h-3.5 w-3.5 text-[#F5B041]" aria-hidden="true" />
                <span>{linkedinLabel}</span>
              </span>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
