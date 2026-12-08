import { Layers } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Breadcrumbs, Button, EmptyState, SectionHeading } from '../components/ui';

/**
 * Honest layout shell for modules scheduled in upcoming implementation phases (Phase 3–6).
 */
export function SectionShellPage({
  eyebrow = 'Platform Module',
  title,
  description,
  breadcrumbs,
  phaseTarget = 'Phase 5–6',
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
      <SectionHeading eyebrow={eyebrow} title={title} subtitle={description} />
      <EmptyState
        icon={Layers}
        title={`${title} — Design Layout Ready`}
        description={`This view uses the finalized MRU–QuantaNova design system. Live data wiring to the Spring Boot API and MySQL database is scheduled for ${phaseTarget}.`}
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/">
              <Button variant="outline" size="sm">
                Back to Home
              </Button>
            </Link>
            <Link to="/design-system">
              <Button variant="primary" size="sm">
                Inspect Design System
              </Button>
            </Link>
          </div>
        }
      />
    </div>
  );
}
