import { Compass, ShieldCheck, Sparkles } from 'lucide-react';
import {
  Badge,
  Breadcrumbs,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  SectionHeading,
} from '../../components/ui';
import { ABOUT_CONTENT } from '../../data/publicContent';
import { usePageMeta } from '../../hooks/usePageMeta';

export function AboutPage() {
  usePageMeta({
    title: 'About Us',
    description:
      'Learn about MRU–QuantaNova history, vision, mission, objectives, core values, activities, and student opportunities at Malla Reddy University.',
  });

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-14">
      <div className="space-y-4">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'About Us' }]} />
        <SectionHeading
          as="h1"
          eyebrow="Public Section 02 · Charter"
          title="About MRU–QuantaNova"
          subtitle={ABOUT_CONTENT.introduction}
        />
      </div>

      {/* Vision & Mission */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card goldAccent>
          <CardHeader>
            <Compass className="h-5 w-5 text-[#F5B041] mb-2" aria-hidden="true" />
            <CardTitle>Vision</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-[#B8B8B8] leading-relaxed">{ABOUT_CONTENT.vision}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Sparkles className="h-5 w-5 text-[#D4AF37] mb-2" aria-hidden="true" />
            <CardTitle>Mission</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-[#B8B8B8] leading-relaxed">{ABOUT_CONTENT.mission}</p>
          </CardContent>
        </Card>
      </section>

      {/* History Timeline */}
      <section className="space-y-6">
        <h3 className="font-display text-2xl font-semibold text-[#FFFFFF]">Club History &amp; Evolution</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {ABOUT_CONTENT.history.map((item) => (
            <Card key={item.title} interactive>
              <CardHeader>
                <Badge variant="outline" className="w-fit mb-2">
                  {item.period}
                </Badge>
                <CardTitle className="text-base">{item.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-[#B8B8B8] leading-relaxed">{item.detail}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Core Values */}
      <section className="space-y-6">
        <h3 className="font-display text-2xl font-semibold text-[#FFFFFF]">Core Values</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ABOUT_CONTENT.coreValues.map((value) => (
            <Card key={value.title} className="p-5 space-y-2">
              <ShieldCheck className="h-5 w-5 text-[#D4AF37]" aria-hidden="true" />
              <h4 className="font-display text-base font-semibold text-[#FFFFFF]">{value.title}</h4>
              <p className="text-xs text-[#B8B8B8] leading-relaxed">{value.description}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Objectives, Activities & Opportunities */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Objectives</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5 text-sm text-[#B8B8B8]">
              {ABOUT_CONTENT.objectives.map((obj) => (
                <li key={obj} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D4AF37]" aria-hidden="true" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Club Activities</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5 text-sm text-[#B8B8B8]">
              {ABOUT_CONTENT.activities.map((act) => (
                <li key={act} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F5B041]" aria-hidden="true" />
                  <span>{act}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Student Opportunities</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5 text-sm text-[#B8B8B8]">
              {ABOUT_CONTENT.opportunities.map((opp) => (
                <li key={opp} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D4AF37]" aria-hidden="true" />
                  <span>{opp}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
