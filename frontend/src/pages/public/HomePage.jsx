import { ArrowRight, Award, Calendar, Compass, Cpu, Sparkles, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { SampleBanner } from '../../components/common/SampleBanner';
import {
  ParticleLattice,
  QuantumOrbital,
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
  LoadingState,
  SectionHeading,
} from '../../components/ui';
import { ABOUT_CONTENT, DOMAIN_DETAILS, MEMBERSHIP_CONTENT, SOCIAL_PLACEHOLDERS } from '../../data/publicContent';
import { SAMPLE_ACHIEVEMENTS, SAMPLE_EVENTS, SAMPLE_PROJECTS } from '../../data/sampleData';
import { usePageMeta } from '../../hooks/usePageMeta';
import { publicService } from '../../services/publicService';
import { CLUB_IDENTITY } from '../../utils/constants';

export function HomePage() {
  usePageMeta({
    title: 'Home',
    description:
      'MRU–QuantaNova — Future and Emerging Technologies Club at Malla Reddy University, Hyderabad. Building the Future, Together.',
  });

  const [eventsState, setEventsState] = useState({ items: [], source: 'api', loading: true });
  const [projectsState, setProjectsState] = useState({ items: [], source: 'api', loading: true });
  const [achievementsState, setAchievementsState] = useState({ items: [], source: 'api', loading: true });
  const [siteSettings, setSiteSettings] = useState({});

  useEffect(() => {
    let mounted = true;
    Promise.all([
      publicService.getEvents(SAMPLE_EVENTS),
      publicService.getProjects(SAMPLE_PROJECTS),
      publicService.getAchievements(SAMPLE_ACHIEVEMENTS),
      publicService.getPublicConfig().catch(() => null),
    ]).then(([evtRes, projRes, achRes, configRes]) => {
      if (!mounted) return;
      setEventsState({ items: evtRes.items, source: evtRes.source, loading: false });
      setProjectsState({ items: projRes.items, source: projRes.source, loading: false });
      setAchievementsState({ items: achRes.items, source: achRes.source, loading: false });
      if (configRes?.data?.siteSettings) {
        setSiteSettings(configRes.data.siteSettings);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const upcomingPreview = eventsState.items
    .map((e) => ({
      ...e,
      category: e.category || (e.allowTeamRegistration ? 'Team Event' : 'Workshop'),
      dateDisplay: e.dateDisplay || (e.eventDatetime ? new Date(e.eventDatetime).toLocaleDateString() : 'TBD'),
    }))
    .filter((e) => (e.timeline || (e.eventStatus === 'COMPLETED' ? 'PAST' : 'UPCOMING')) === 'UPCOMING')
    .slice(0, 3);
  const featuredProjects = projectsState.items.slice(0, 3).map((p) => ({
    ...p,
    domain: p.domain || p.domainName || 'Emerging Tech',
    leads: p.leads || p.leadNames || 'Student Research Squad',
  }));
  const achievementsPreview = achievementsState.items.slice(0, 3).map((a) => ({
    ...a,
    dateDisplay: a.dateDisplay || (a.achievedDate ? new Date(a.achievedDate).toLocaleDateString() : 'Milestone'),
  }));
  const channels = [
    {
      label: 'LinkedIn',
      href: siteSettings.socialLinkedinUrl,
      fallback: '/contact?channel=linkedin',
    },
    {
      label: 'GitHub',
      href: siteSettings.socialGithubUrl,
      fallback: '/contact?channel=github',
    },
    {
      label: 'Instagram',
      href: siteSettings.socialInstagramUrl,
      fallback: '/contact?channel=instagram',
    },
    ...SOCIAL_PLACEHOLDERS.filter((s) => s.label === 'X / Twitter' || s.label === 'YouTube').map((s) => ({
      label: s.label,
      href: '',
      fallback: s.to,
    })),
  ];

  return (
    <div>
      {/* 1. Premium Hero Section */}
      <section className="relative overflow-hidden border-b border-[#252525]">
        <ScientificLinePattern />
        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8 py-16 sm:py-24">
          <div className="lg:col-span-7 space-y-6">
            <Badge variant="gold">{CLUB_IDENTITY.institution}</Badge>
            {siteSettings.homepageAnnouncementBanner && (
              <div
                role="status"
                className="rounded-lg border border-[#B89A5A]/35 bg-[#161616] px-3.5 py-2 text-xs text-[#D8BD83]"
              >
                {siteSettings.homepageAnnouncementBanner}
              </div>
            )}
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#F5F5F5] uppercase">
              {CLUB_IDENTITY.name}
            </h1>
            <p className="font-display text-xl sm:text-2xl font-semibold text-[#F5F5F5]">
              {CLUB_IDENTITY.brandStatement}
            </p>
            <p className="font-display text-sm sm:text-base font-semibold tracking-[0.2em] text-[#D8BD83]">
              {CLUB_IDENTITY.tagline}
            </p>
            <p className="max-w-2xl text-base leading-relaxed text-[#A3A3A3]">
              Official Future and Emerging Technologies Club of Malla Reddy University—uniting undergraduate and
              postgraduate innovators across quantum computing, AI, robotics, cybersecurity, and frontier research.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button to="/domains" variant="primary" size="lg" rightIcon={ArrowRight}>
                Explore Domains
              </Button>
              <Button to="/membership" variant="outline" size="lg">
                Join MRU–QuantaNova
              </Button>
              <Button to="/events" variant="ghost" size="lg">
                Upcoming Events
              </Button>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col items-center justify-center">
            <div className="relative flex items-center justify-center rounded-2xl border border-[#252525] bg-[#141414]/85 p-6">
              <QuantumOrbital size={270} />
            </div>
            <ParticleLattice className="mt-4 w-full max-w-xs opacity-70" />
          </div>
        </div>
      </section>

      {/* 2. Club Introduction + Vision & Mission */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 space-y-10">
        <SectionHeading
          eyebrow="Club Charter"
          title="Advancing Interdisciplinary Research at MRU"
          subtitle={ABOUT_CONTENT.introduction}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card goldAccent>
            <CardHeader>
              <Compass className="h-5 w-5 text-[#D8BD83] mb-2" aria-hidden="true" />
              <CardTitle>Our Vision</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-[#A3A3A3] leading-relaxed">{ABOUT_CONTENT.vision}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Sparkles className="h-5 w-5 text-[#B89A5A] mb-2" aria-hidden="true" />
              <CardTitle>Our Mission</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-[#A3A3A3] leading-relaxed">{ABOUT_CONTENT.mission}</p>
            </CardContent>
          </Card>
        </div>

        <div>
          <Link to="/about" className="text-sm font-medium text-[#D8BD83] hover:underline">
            Read full charter, objectives, and core values →
          </Link>
        </div>
      </section>

      {/* 3. Technology Domains */}
      <section id="domains" className="border-t border-[#252525] bg-[#121212]">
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
                      <span className="font-mono text-[11px] text-[#B89A5A]">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <Cpu className="h-4 w-4 text-[#A3A3A3] group-hover:text-[#D8BD83] transition-colors" aria-hidden="true" />
                    </div>
                    <h3 className="font-display text-base font-semibold text-[#F5F5F5] group-hover:text-[#D8BD83] transition-colors">
                      {domain.name}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#A3A3A3] leading-relaxed">{domain.tagline}</p>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Upcoming Events */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 space-y-8 border-t border-[#252525]">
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

        <SampleBanner
          source={eventsState.source}
          label="Backend events endpoint is currently unreachable; displaying clearly labelled [Sample] event previews."
        />

        {eventsState.loading ? (
          <LoadingState message="Checking upcoming club events..." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {upcomingPreview.map((evt) => (
              <Card key={evt.id} interactive className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <Badge variant="gold">{evt.category}</Badge>
                    <span className="font-mono text-[11px] text-[#A3A3A3]">{evt.seatLimit} seats</span>
                  </div>
                  <CardTitle className="text-base">{evt.title}</CardTitle>
                  <CardDescription>{evt.description}</CardDescription>
                </CardHeader>
                <CardFooter className="text-xs text-[#A3A3A3]">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#B89A5A]" aria-hidden="true" />
                    {evt.dateDisplay}
                  </span>
                  <Link to="/events" className="text-[#D8BD83] font-medium hover:underline">
                    Details →
                  </Link>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* 5. Featured Projects & Club Achievements */}
      <section className="border-t border-[#252525] bg-[#121212]">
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
                    <p className="text-xs font-mono text-[#B89A5A]">{project.leads}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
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
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {achievementsPreview.map((item) => (
                <Card key={item.id} interactive>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <Award className="h-4 w-4 text-[#D8BD83]" aria-hidden="true" />
                      <span className="font-mono text-[11px] text-[#A3A3A3]">{item.dateDisplay}</span>
                    </div>
                    <CardTitle className="text-base">{item.title}</CardTitle>
                    <CardDescription>{item.description}</CardDescription>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Membership Invitation & Social Channels */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 space-y-10 border-t border-[#252525]">
        <Card goldAccent className="p-6 sm:p-10 bg-[#141414]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <Badge variant="champagne">Open to MRU Students</Badge>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F5F5]">
                Begin Your Research &amp; Engineering Journey
              </h2>
              <p className="text-sm sm:text-base text-[#A3A3A3] leading-relaxed">
                {MEMBERSHIP_CONTENT.introduction}
              </p>
              <p className="text-xs text-[#D8BD83]">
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

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[#252525] bg-[#161616] px-6 py-5">
          <div>
            <h3 className="font-display text-sm font-semibold text-[#F5F5F5]">Official Club Channels</h3>
            <p className="text-xs text-[#A3A3A3] mt-0.5">
              Connect through verified club URLs configured in settings or submit an inquiry on Contact Us.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {channels.map((social) => {
              const isExternal = social.href && /^https?:\/\//i.test(social.href);
              return isExternal ? (
                <a key={social.label} href={social.href} target="_blank" rel="noopener noreferrer">
                  <Badge variant="gold" className="hover:opacity-90 transition-opacity">
                    {social.label}
                  </Badge>
                </a>
              ) : (
                <Link key={social.label} to={social.fallback}>
                  <Badge variant="outline" className="hover:border-[#B89A5A] hover:text-[#D8BD83] transition-colors">
                    {social.label}
                  </Badge>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
