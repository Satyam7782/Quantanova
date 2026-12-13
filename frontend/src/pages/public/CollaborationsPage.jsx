import { ArrowRight, Building2, GraduationCap, Handshake, Mic, Microscope } from 'lucide-react';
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
import { COLLABORATIONS_CONTENT } from '../../data/publicContent';
import { usePageMeta } from '../../hooks/usePageMeta';

const TRACK_ICONS = [Building2, GraduationCap, Mic, Handshake, Microscope];

export function CollaborationsPage() {
  usePageMeta({
    title: 'Collaborations',
    description:
      'Partner with MRU–QuantaNova across industry partnerships, university collaborations, guest speakers, mentorship, and joint research.',
  });

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="space-y-4">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Collaborations' }]} />
        <SectionHeading
          as="h1"
          eyebrow="Public Section 08 · Partnerships"
          title="Collaborations &amp; External Engagement"
          subtitle="Connecting Malla Reddy University student cohorts with industry engineers, academic departments, guest speakers, and research mentors."
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {COLLABORATIONS_CONTENT.tracks.map((track, idx) => {
          const Icon = TRACK_ICONS[idx % TRACK_ICONS.length];
          return (
            <Card key={track.title} interactive>
              <CardHeader>
                <Icon className="h-5 w-5 text-[#D4AF37] mb-2" aria-hidden="true" />
                <CardTitle>{track.title}</CardTitle>
                <CardDescription>{track.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <Badge variant="outline">Open for Proposals</Badge>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card goldAccent className="p-6 sm:p-8 bg-[#151515]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <Badge variant="champagne">Partnership Enquiry</Badge>
            <h3 className="font-display text-2xl font-bold text-[#FFFFFF]">
              Collaborate with MRU–QuantaNova
            </h3>
            <p className="text-sm text-[#B8B8B8] leading-relaxed">
              Interested in delivering a technical guest talk, mentoring a student research team, or co-hosting
              a workshop? Submit a partnership enquiry through our official contact channel.
            </p>
          </div>
          <Button to="/contact?type=collaboration" variant="primary" size="lg" rightIcon={ArrowRight} className="shrink-0">
            Submit Partnership Enquiry
          </Button>
        </div>
      </Card>
    </div>
  );
}
