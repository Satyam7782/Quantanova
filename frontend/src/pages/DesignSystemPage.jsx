import { Atom, Layers } from 'lucide-react';
import { useState } from 'react';
import { MediaFrame, QuantumOrbital, TechnicalDiagram } from '../components/quantum';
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
  Checkbox,
  Dropdown,
  EmptyState,
  ErrorState,
  FormField,
  Input,
  LoadingState,
  Modal,
  Pagination,
  SectionHeading,
  Select,
  Table,
  Textarea,
} from '../components/ui';
import { usePageMeta } from '../hooks/usePageMeta';
import { useToast } from '../hooks/useToast';

const COLOR_TOKENS = [
  { name: 'Primary Obsidian', hex: '#000000', role: 'Primary background canvas' },
  { name: 'Secondary Charcoal', hex: '#0A0A0A', role: 'Secondary & glassmorphism card surface' },
  { name: 'Primary Gold', hex: '#D4AF37', role: 'Primary accent, circuit traces, borders' },
  { name: 'Metallic Gold', hex: '#F5B041', role: 'Hero headline accent, CTAs, focus rings' },
  { name: 'Amber Highlight', hex: '#FFAA00', role: 'Quantum core & restrained hover glow' },
  { name: 'Primary Text', hex: '#FFFFFF', role: 'Primary readable text & headings' },
  { name: 'Secondary Text', hex: '#B8B8B8', role: 'Secondary & descriptive copy' },
];

const SPECIMEN_ROWS = [
  { id: 1, component: 'Button', category: 'Action', accessibility: 'Focus ring + disabled state' },
  { id: 2, component: 'Modal', category: 'Overlay', accessibility: 'ESC close + focus return' },
  { id: 3, component: 'Table', category: 'Data', accessibility: 'Scope headers + responsive scroll' },
  { id: 4, component: 'Pagination', category: 'Navigation', accessibility: 'aria-current="page"' },
];

/**
 * Interactive UI/UX Design System specimen page for verifying Phase 2 components.
 */
export function DesignSystemPage() {
  usePageMeta({
    title: 'Design System',
    description:
      'MRU–QuantaNova UI/UX Design System specimen: institutional black, charcoal, and gold tokens, typography scale, and reusable components.',
  });
  const { addToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [domainFilter, setDomainFilter] = useState('quantum');
  const [emailInput, setEmailInput] = useState('');
  const [emailError, setEmailError] = useState('');
  const [agreed, setAgreed] = useState(false);

  function handleValidateSpecimen(e) {
    e.preventDefault();
    if (!emailInput.includes('@')) {
      setEmailError('Please enter a valid university email address.');
      return;
    }
    setEmailError('');
    addToast({
      title: 'Form Validation Passed',
      message: `Validated specimen input for ${emailInput}.`,
      tone: 'success',
    });
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-16">
      <div className="space-y-4">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Design System Specimen' }]} />
        <SectionHeading
          as="h1"
          eyebrow="Phase 2 UI/UX Architecture"
          title="MRU–QuantaNova Design System"
          subtitle="Strict Black, Charcoal, and Gold institutional tokens, typography scale, reusable components, and restrained scientific visual elements."
        />
      </div>

      {/* 1. Colour Palette */}
      <section className="space-y-6">
        <h3 className="font-display text-xl font-semibold text-[#FFFFFF]">Approved Colour System</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {COLOR_TOKENS.map((token) => (
            <Card key={token.hex} className="p-4 flex items-center gap-4">
              <div
                className="h-12 w-12 shrink-0 rounded-lg border border-[#D4AF37]/25"
                style={{ backgroundColor: token.hex }}
              />
              <div>
                <p className="text-sm font-semibold text-[#FFFFFF]">{token.name}</p>
                <p className="font-mono text-xs text-[#F5B041]">{token.hex}</p>
                <p className="text-xs text-[#B8B8B8] mt-0.5">{token.role}</p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* 2. Buttons, Badges & Dropdown */}
      <section className="space-y-6">
        <h3 className="font-display text-xl font-semibold text-[#FFFFFF]">Buttons, Badges &amp; Overlays</h3>
        <Card>
          <CardContent className="pt-6 space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary">Primary Gold</Button>
              <Button variant="secondary">Secondary Charcoal</Button>
              <Button variant="outline">Outline Gold</Button>
              <Button variant="ghost">Ghost Action</Button>
              <Button variant="primary" loading>
                Processing
              </Button>
              <Button variant="outline" onClick={() => setModalOpen(true)}>
                Open Modal
              </Button>
              <Button
                variant="secondary"
                onClick={() =>
                  addToast({
                    title: 'Notification Specimen',
                    message: 'Toast notification rendered in accessible live region.',
                    tone: 'info',
                  })
                }
              >
                Trigger Toast
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#D4AF37]/25">
              <Badge variant="gold">Quantum Track</Badge>
              <Badge variant="champagne">Approved</Badge>
              <Badge variant="charcoal">Charcoal</Badge>
              <Badge variant="outline">Draft</Badge>
              <Dropdown
                label="Filter Track"
                selectedValue={domainFilter}
                onSelect={setDomainFilter}
                items={[
                  { value: 'quantum', label: 'Quantum Computing' },
                  { value: 'ai', label: 'Artificial Intelligence' },
                  { value: 'robotics', label: 'Robotics & Automation' },
                ]}
              />
            </div>
          </CardContent>
        </Card>
      </section>

      {/* 3. Form Controls */}
      <section className="space-y-6">
        <h3 className="font-display text-xl font-semibold text-[#FFFFFF]">Form Controls &amp; Validation</h3>
        <Card>
          <form onSubmit={handleValidateSpecimen}>
            <CardHeader>
              <CardTitle>Interactive Form Specimen</CardTitle>
              <CardDescription>Demonstrates accessible labels, helper text, and alert error feedback.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <FormField
                label="University Email"
                required
                helperText="Use your Malla Reddy University email format."
                error={emailError}
              >
                <Input
                  type="text"
                  placeholder="student@mru.edu.in"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                />
              </FormField>

              <FormField label="Primary Track">
                <Select
                  value={domainFilter}
                  onChange={(e) => setDomainFilter(e.target.value)}
                  options={[
                    { value: 'quantum', label: 'Quantum Computing' },
                    { value: 'ai', label: 'Artificial Intelligence' },
                    { value: 'cyber', label: 'Cybersecurity' },
                  ]}
                />
              </FormField>

              <FormField label="Research Interest Notes" className="md:col-span-2">
                <Textarea rows={3} placeholder="Summarize your technical interests..." />
              </FormField>

              <div className="md:col-span-2">
                <Checkbox
                  id="specimen-ack"
                  label="Confirm design specimen acknowledgement"
                  description="Keyboard-accessible checkbox styled in metallic gold."
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                />
              </div>
            </CardContent>
            <CardFooter>
              <span className="text-xs text-[#B8B8B8]">Client-side validation demonstration</span>
              <Button type="submit" variant="primary" size="sm">
                Validate Specimen
              </Button>
            </CardFooter>
          </form>
        </Card>
      </section>

      {/* 4. Data Table, Pagination & States */}
      <section className="space-y-6">
        <h3 className="font-display text-xl font-semibold text-[#FFFFFF]">Tables, Pagination &amp; System States</h3>
        <Table
          caption="Design system component inventory"
          columns={[
            { key: 'component', header: 'Component' },
            { key: 'category', header: 'Category' },
            { key: 'accessibility', header: 'Accessibility Behaviour' },
          ]}
          data={SPECIMEN_ROWS}
        />
        <Pagination currentPage={page} totalPages={5} onPageChange={setPage} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <LoadingState message="Synchronizing orbital telemetry..." />
          <EmptyState
            icon={Atom}
            title="No Pending Applications"
            description="Empty state displays clear guidance without fabricated records."
          />
          <ErrorState
            title="Sample Error State"
            message="Displays correlation reference and retry action cleanly."
            correlationId="SPECIMEN-403"
            onRetry={() =>
              addToast({
                title: 'Retry Triggered',
                message: 'Retry callback executed from ErrorState.',
                tone: 'info',
              })
            }
          />
        </div>
      </section>

      {/* 5. Scientific Visuals */}
      <section className="space-y-6">
        <h3 className="font-display text-xl font-semibold text-[#FFFFFF]">Scientific Visual Elements</h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
          <TechnicalDiagram />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card className="p-6 flex items-center justify-center">
              <QuantumOrbital size={190} />
            </Card>
            <MediaFrame
              ratio="1/1"
              placeholderLabel="MRU Lab Media"
              caption="Calibrated 1:1 editorial media frame"
            />
          </div>
        </div>
      </section>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Accessible Modal Dialog"
        description="Supports Escape key dismissal, backdrop close, and focus restoration."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={() => setModalOpen(false)}>
              Confirm
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-3">
          <Layers className="h-5 w-5 text-[#D4AF37] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-sm text-[#B8B8B8] leading-relaxed">
            Dialogs follow the strict Deep Black, Charcoal, and Gold contrast system for high readability across
            public, student, and admin views.
          </p>
        </div>
      </Modal>
    </div>
  );
}
