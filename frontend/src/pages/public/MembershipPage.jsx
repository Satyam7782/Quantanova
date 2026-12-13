import { AlertCircle, ArrowRight, CheckCircle2, Users } from 'lucide-react';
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
import { MEMBERSHIP_CONTENT } from '../../data/publicContent';
import { usePageMeta } from '../../hooks/usePageMeta';

export function MembershipPage() {
  usePageMeta({
    title: 'Membership',
    description:
      'MRU–QuantaNova student membership eligibility, benefits, categories, application steps, and provisional fee policy.',
  });

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="space-y-4">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Membership' }]} />
        <SectionHeading
          as="h1"
          eyebrow="Public Section 06 · Join the Club"
          title="Student Membership"
          subtitle={MEMBERSHIP_CONTENT.introduction}
        />
      </div>

      {/* Provisional Fee Policy Notice */}
      <Card goldAccent className="p-6 bg-[#151515]">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-[#F5B041] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-base font-semibold text-[#FFFFFF]">
                  Proposed Annual Fee: {MEMBERSHIP_CONTENT.feeNotice.proposedAmount}
                </h3>
                <Badge variant="gold">{MEMBERSHIP_CONTENT.feeNotice.status}</Badge>
              </div>
              <p className="text-sm text-[#B8B8B8] leading-relaxed">
                {MEMBERSHIP_CONTENT.feeNotice.detail}
              </p>
            </div>
          </div>
          <Button to="/portal/membership" variant="primary" size="md" rightIcon={ArrowRight} className="shrink-0">
            Apply via Student Portal
          </Button>
        </div>
      </Card>

      {/* Eligibility & Benefits */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Eligibility Criteria</CardTitle>
            <CardDescription>Open to curious learners across all MRU engineering and science departments.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3 text-sm text-[#B8B8B8]">
              {MEMBERSHIP_CONTENT.eligibility.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#D4AF37] mt-0.5" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Member Benefits</CardTitle>
            <CardDescription>Structured technical mentorship, project squads, and verified portal status.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3 text-sm text-[#B8B8B8]">
              {MEMBERSHIP_CONTENT.benefits.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#F5B041] mt-0.5" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </section>

      {/* Membership Categories */}
      <section className="space-y-6">
        <h3 className="font-display text-2xl font-semibold text-[#FFFFFF]">Membership Categories</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {MEMBERSHIP_CONTENT.categories.map((cat) => (
            <Card key={cat.name} interactive className="p-5 space-y-2">
              <Users className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
              <h4 className="font-display text-base font-semibold text-[#FFFFFF]">{cat.name}</h4>
              <p className="text-xs text-[#B8B8B8] leading-relaxed">{cat.description}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Application Process */}
      <section className="space-y-6">
        <h3 className="font-display text-2xl font-semibold text-[#FFFFFF]">Application Process</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {MEMBERSHIP_CONTENT.process.map((step) => (
            <Card key={step.step} className="p-5 space-y-2">
              <span className="font-mono text-xs font-bold text-[#F5B041]">STEP {step.step}</span>
              <h4 className="font-display text-base font-semibold text-[#FFFFFF]">{step.title}</h4>
              <p className="text-xs text-[#B8B8B8] leading-relaxed">{step.detail}</p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
