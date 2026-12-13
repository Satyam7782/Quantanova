import { Archive, ExternalLink, Shield, UserCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MediaFrame } from '../../components/quantum';
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  LoadingState,
  SectionHeading,
} from '../../components/ui';
import { TEAM_STRUCTURE } from '../../data/sampleData';
import { usePageMeta } from '../../hooks/usePageMeta';
import { publicService } from '../../services/publicService';
import { normalizeTrustedLinkedInUrl } from '../../utils/constants';

export function TeamPage() {
  usePageMeta({
    title: 'Our Team',
    description:
      'MRU–QuantaNova governance hierarchy: faculty coordinators, executive officers, core committee, domain leads, operational teams, and archives.',
  });

  const [viewMode, setViewMode] = useState('current');
  const [liveState, setLiveState] = useState({ items: [], source: 'sample', loading: true });

  useEffect(() => {
    let mounted = true;
    publicService.getCommitteeArchive().then((res) => {
      if (!mounted) return;
      setLiveState({ items: res.items, source: res.source, loading: false });
    });
    return () => {
      mounted = false;
    };
  }, []);

  const activeMembers = liveState.items.filter((m) => m.active !== false);
  const archivedMembers = liveState.items.filter((m) => m.active === false);
  const activeCycleBadge =
    liveState.source === 'api' && activeMembers.length > 0
      ? activeMembers[0]?.termYear
        ? `${activeMembers[0].termYear} Active Committee`
        : '2026–2027 Active Committee'
      : TEAM_STRUCTURE.currentCycle;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="space-y-4">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Our Team' }]} />
        <SectionHeading
          as="h1"
          eyebrow="Public Section 05 · Governance & Leadership"
          title="Our Team &amp; Committee Structure"
          subtitle="Structured leadership spanning faculty coordination, executive governance, domain leads, and specialized operational teams."
        />
      </div>

      {/* Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2">
          <Button
            size="sm"
            variant={viewMode === 'current' ? 'primary' : 'secondary'}
            onClick={() => setViewMode('current')}
          >
            Active Committee Structure
          </Button>
          <Button
            size="sm"
            variant={viewMode === 'archives' ? 'primary' : 'secondary'}
            leftIcon={Archive}
            onClick={() => setViewMode('archives')}
          >
            Previous Committee Archives
          </Button>
        </div>
        <Badge variant="outline">{activeCycleBadge}</Badge>
      </div>

      {liveState.loading ? (
        <LoadingState message="Checking committee directory..." />
      ) : viewMode === 'archives' ? (
        archivedMembers.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {archivedMembers.map((member, index) => {
              const linkedInHref = normalizeTrustedLinkedInUrl(member.linkedinUrl || member.linkedin);
              return (
                <Card key={member.id} interactive className="flex h-full flex-col">
                  <MediaFrame
                    src={member.photoUrl}
                    alt={member.fullName}
                    ratio="4/5"
                    fit="contain"
                    loading={index < 3 ? 'eager' : 'lazy'}
                    fetchPriority={index === 0 ? 'high' : undefined}
                    placeholderLabel={member.termYear || 'Archived Committee'}
                  />
                  <CardHeader>
                    <div className="flex flex-wrap gap-1.5 mb-1">
                      <Badge variant="gold">{member.designation}</Badge>
                      {member.termYear && <Badge variant="outline">{member.termYear}</Badge>}
                    </div>
                    <CardTitle className="text-base">{member.fullName}</CardTitle>
                    <CardDescription>{member.domainFocus || member.department}</CardDescription>
                  </CardHeader>
                  {(member.biography || linkedInHref) && (
                    <CardContent className="space-y-2">
                      {member.biography && <p className="text-xs text-[#B8B8B8]">{member.biography}</p>}
                      {linkedInHref && (
                        <a
                          href={linkedInHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F5B041] hover:underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          LinkedIn Profile
                        </a>
                      )}
                    </CardContent>
                  )}
                </Card>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {TEAM_STRUCTURE.archives.map((arc) => (
              <Card key={arc.cycle}>
                <CardHeader>
                  <Badge variant="gold" className="w-fit mb-2">
                    {arc.status}
                  </Badge>
                  <CardTitle>{arc.cycle}</CardTitle>
                  <CardDescription>{arc.notes}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        )
      ) : liveState.source === 'api' && activeMembers.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {activeMembers.map((member, index) => {
            const linkedInHref = normalizeTrustedLinkedInUrl(member.linkedinUrl || member.linkedin);
            return (
              <Card key={member.id} interactive className="flex h-full flex-col">
                <MediaFrame
                  src={member.photoUrl}
                  alt={member.fullName}
                  ratio="4/5"
                  fit="contain"
                  loading={index < 3 ? 'eager' : 'lazy'}
                  fetchPriority={index === 0 ? 'high' : undefined}
                  placeholderLabel={member.designation}
                />
                <CardHeader>
                  <Badge variant="gold" className="w-fit mb-1">
                    {member.designation}
                  </Badge>
                  <CardTitle className="text-base">{member.fullName}</CardTitle>
                  <CardDescription>{member.domainFocus || member.department}</CardDescription>
                </CardHeader>
                {(member.biography || linkedInHref) && (
                  <CardContent className="mt-auto space-y-2 pt-0">
                    {member.biography && <p className="text-xs text-[#B8B8B8]">{member.biography}</p>}
                    {linkedInHref && (
                      <a
                        href={linkedInHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F5B041] hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        LinkedIn Profile
                      </a>
                    )}
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="space-y-12">
          <div
            role="note"
            className="flex items-start gap-3 rounded-xl border border-[#D4AF37]/40 bg-[#0A0A0A] px-4 py-3 text-xs text-[#B8B8B8]"
          >
            <Shield className="h-4 w-4 shrink-0 text-[#F5B041] mt-0.5" aria-hidden="true" />
            <p>
              Official member names and photographs are not fabricated. Positions below reflect the approved
              organizational structure awaiting official university nominations and admin publishing.
            </p>
          </div>

          {TEAM_STRUCTURE.sections.map((section) => (
            <section key={section.group} className="space-y-5">
              <h2 className="font-display text-xl font-semibold text-[#FFFFFF] border-b border-[#D4AF37]/25 pb-2">
                {section.group}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {section.roles.map((entry) => (
                  <Card key={entry.role} className="flex h-full flex-col overflow-hidden">
                    <MediaFrame ratio="4/5" placeholderLabel={`${entry.role} · Photo Slot`} />
                    <CardHeader>
                      <div className="flex items-center gap-2 text-xs text-[#D4AF37] mb-1">
                        <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{entry.role}</span>
                      </div>
                      <CardTitle className="text-base">{entry.holder}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-xs text-[#B8B8B8]">{entry.focus}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
