import { ArrowRight, Compass, Layers, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  ParticleLattice,
  QuantumOrbital,
  ScientificLinePattern,
  TechnicalDiagram,
} from '../components/quantum';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, SectionHeading } from '../components/ui';
import { CLUB_IDENTITY, TECHNOLOGY_DOMAINS } from '../utils/constants';

export function HomePage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#252525]">
        <ScientificLinePattern />
        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8 py-16 sm:py-24">
          <div className="lg:col-span-7 space-y-6">
            <Badge variant="gold">{CLUB_IDENTITY.institution}</Badge>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#F5F5F5]">
              {CLUB_IDENTITY.name}
            </h1>
            <p className="font-display text-base sm:text-lg font-semibold tracking-[0.16em] text-[#D8BD83]">
              {CLUB_IDENTITY.tagline}
            </p>
            <p className="max-w-2xl text-base leading-relaxed text-[#A3A3A3]">
              {CLUB_IDENTITY.category}. Advancing interdisciplinary student research across quantum computing,
              artificial intelligence, robotics, cybersecurity, and emerging systems.{' '}
              <span className="text-[#F5F5F5]">{CLUB_IDENTITY.brandStatement}</span>
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link to="/domains">
                <Button variant="primary" size="lg" rightIcon={ArrowRight}>
                  Explore 11 Domains
                </Button>
              </Link>
              <Link to="/membership">
                <Button variant="outline" size="lg">
                  Membership Overview
                </Button>
              </Link>
              <Link to="/design-system">
                <Button variant="ghost" size="lg">
                  Design System Specimen
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col items-center justify-center">
            <div className="relative flex items-center justify-center rounded-2xl border border-[#252525] bg-[#141414]/80 p-6">
              <QuantumOrbital size={270} />
            </div>
            <ParticleLattice className="mt-4 w-full max-w-xs opacity-70" />
          </div>
        </div>
      </section>

      {/* Platform Architecture Showcase */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 space-y-10">
        <SectionHeading
          eyebrow="Institutional Architecture"
          title="Three Connected Systems"
          subtitle="A unified digital platform engineered for public discovery, student membership and event participation, and role-based club governance."
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card interactive>
            <CardHeader>
              <Layers className="h-5 w-5 text-[#B89A5A] mb-2" aria-hidden="true" />
              <CardTitle>Public Website</CardTitle>
              <CardDescription>
                Twelve structured institutional sections highlighting domains, events, research, team, and resources.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link to="/about" className="text-xs font-medium text-[#D8BD83] hover:underline">
                View About Section →
              </Link>
            </CardContent>
          </Card>

          <Card interactive goldAccent>
            <CardHeader>
              <Compass className="h-5 w-5 text-[#D8BD83] mb-2" aria-hidden="true" />
              <CardTitle>Student Portal</CardTitle>
              <CardDescription>
                Dedicated workspace for membership applications, status tracking, and individual or team event signups.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link to="/portal" className="text-xs font-medium text-[#D8BD83] hover:underline">
                Open Student Layout →
              </Link>
            </CardContent>
          </Card>

          <Card interactive>
            <CardHeader>
              <ShieldCheck className="h-5 w-5 text-[#B89A5A] mb-2" aria-hidden="true" />
              <CardTitle>Admin Console</CardTitle>
              <CardDescription>
                Backend-enforced permissions across six administrative roles with full auditability and CSV exports.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link to="/admin" className="text-xs font-medium text-[#D8BD83] hover:underline">
                Open Admin Layout →
              </Link>
            </CardContent>
          </Card>
        </div>

        <TechnicalDiagram />
      </section>

      {/* 11 Domains Matrix */}
      <section id="domains" className="border-t border-[#252525] bg-[#121212]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 space-y-10">
          <SectionHeading
            eyebrow="Research & Learning Tracks"
            title="Eleven Technology Domains"
            subtitle="Beginner-friendly pathways bridging foundational theory, hands-on workshops, and applied research."
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {TECHNOLOGY_DOMAINS.map((domain, index) => (
              <Card key={domain} interactive className="p-5 flex items-center justify-between gap-4">
                <div>
                  <span className="block font-mono text-[11px] text-[#B89A5A] mb-1">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <h3 className="font-display text-sm font-semibold text-[#F5F5F5]">{domain}</h3>
                </div>
                <Badge variant="outline">Track</Badge>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
