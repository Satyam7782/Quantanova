import { ArrowLeft, Calendar, Compass } from 'lucide-react';
import { Badge, Button, Card, CardContent } from '../../components/ui';
import { usePageMeta } from '../../hooks/usePageMeta';

export function NotFoundPage() {
  usePageMeta({
    title: 'Page Not Found',
    description: 'The requested page could not be found on the MRU–QuantaNova platform.',
  });

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-20">
      <Card goldAccent className="text-center">
        <CardContent className="py-12 px-6 space-y-6">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#D4AF37]/45 bg-[#D4AF37]/10 text-[#F5B041]">
            <Compass className="h-7 w-7" aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <Badge variant="gold">404 · Route Not Found</Badge>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#FFFFFF]">
              404 — Page Not Found
            </h1>
            <p className="mx-auto max-w-lg text-sm sm:text-base text-[#B8B8B8] leading-relaxed">
              The page you requested does not exist or may have moved on the MRU–QuantaNova platform.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button to="/" variant="primary" size="md" leftIcon={ArrowLeft}>
              Back to Home
            </Button>
            <Button to="/events" variant="outline" size="md" leftIcon={Calendar}>
              Explore Events
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
