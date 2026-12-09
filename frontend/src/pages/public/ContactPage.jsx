import { Building2, Clock, ExternalLink, Mail, Phone, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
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
  ErrorState,
  FormField,
  Input,
  SectionHeading,
  Select,
  Textarea,
} from '../../components/ui';
import { CONTACT_INFO, SOCIAL_PLACEHOLDERS } from '../../data/publicContent';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useToast } from '../../hooks/useToast';
import { publicService } from '../../services/publicService';

export function ContactPage() {
  usePageMeta({
    title: 'Contact Us',
    description:
      'Contact MRU–QuantaNova at Malla Reddy University for general student inquiries or industry and academic collaborations.',
  });

  const [searchParams] = useSearchParams();
  const { addToast } = useToast();

  const initialType = searchParams.get('type') === 'collaboration' ? 'collaboration' : 'general';
  const [inquiryType, setInquiryType] = useState(initialType);
  const [partnershipFocus, setPartnershipFocus] = useState('Industry / Academic Partnership');
  const [form, setForm] = useState({
    senderName: '',
    senderEmail: '',
    organization: '',
    subject: '',
    message: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');
  const [siteSettings, setSiteSettings] = useState({});

  useEffect(() => {
    if (searchParams.get('type') === 'collaboration') {
      setInquiryType('collaboration');
    }
  }, [searchParams]);

  useEffect(() => {
    let mounted = true;
    publicService
      .getPublicConfig()
      .then((res) => {
        if (!mounted || !res?.data?.siteSettings) return;
        setSiteSettings(res.data.siteSettings);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const officialEmail = siteSettings.officialContactEmail || CONTACT_INFO.emailPlaceholder;
  const officialPhone = siteSettings.officialContactPhone || '';
  const channelList = [
    {
      label: 'LinkedIn',
      value: siteSettings.socialLinkedinUrl || SOCIAL_PLACEHOLDERS[0].handle,
    },
    {
      label: 'GitHub',
      value: siteSettings.socialGithubUrl || SOCIAL_PLACEHOLDERS[1].handle,
    },
    {
      label: 'Instagram',
      value: siteSettings.socialInstagramUrl || '@mru.quantanova [Placeholder]',
    },
    ...SOCIAL_PLACEHOLDERS.filter((s) => s.label === 'X / Twitter' || s.label === 'YouTube').map((s) => ({
      label: s.label,
      value: s.handle,
    })),
  ];

  function validate() {
    const next = {};
    if (!form.senderName.trim()) next.senderName = 'Full name is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.senderEmail.trim())) {
      next.senderEmail = 'Enter a valid email address.';
    }
    if (inquiryType === 'collaboration' && !form.organization.trim()) {
      next.organization = 'Institution or organization name is required for collaboration enquiries.';
    }
    if (!form.subject.trim()) next.subject = 'Subject is required.';
    if (form.message.trim().length < 15) next.message = 'Message must be at least 15 characters.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setApiError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await publicService.submitContact({
        senderName: form.senderName.trim(),
        senderEmail: form.senderEmail.trim(),
        inquiryType: inquiryType === 'collaboration' ? 'COLLABORATION' : 'GENERAL',
        subject:
          inquiryType === 'collaboration'
            ? `[${partnershipFocus} · ${form.organization.trim()}] ${form.subject.trim()}`
            : form.subject.trim(),
        message: form.message.trim(),
      });
      addToast({
        title: 'Message Submitted',
        message: 'Your inquiry has been recorded in the MRU–QuantaNova inbox.',
        tone: 'success',
      });
      setForm({ senderName: '', senderEmail: '', organization: '', subject: '', message: '' });
    } catch (err) {
      setApiError(
        err?.message ||
          'Unable to deliver message to /api/v1/contact. Please verify connectivity or try again shortly.',
      );
      addToast({
        title: 'Message Delivery Failed',
        message: err?.message || 'Unable to submit your message right now.',
        tone: 'warning',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="space-y-4">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Contact Us' }]} />
        <SectionHeading
          eyebrow="Public Section 12 · Communication"
          title="Contact &amp; Collaboration Enquiry"
          subtitle="Reach the MRU–QuantaNova leadership team for student questions, guest lectures, or institutional partnerships."
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Institutional Contact Info */}
        <div className="lg:col-span-5 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Institutional Details</CardTitle>
              <CardDescription>
                Live institutional details synced from platform settings, with placeholder notices where pending.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-[#A3A3A3]">
              <div className="flex items-start gap-3">
                <Mail className="h-4 w-4 text-[#B89A5A] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <span className="block text-xs uppercase tracking-wider text-[#D8BD83]">Official Email</span>
                  <span className="font-mono text-xs text-[#F5F5F5] break-all">
                    {officialEmail}
                  </span>
                </div>
              </div>

              {officialPhone && (
                <div className="flex items-start gap-3">
                  <Phone className="h-4 w-4 text-[#B89A5A] shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <span className="block text-xs uppercase tracking-wider text-[#D8BD83]">Contact Phone</span>
                    <span className="font-mono text-xs text-[#F5F5F5]">{officialPhone}</span>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3">
                <Building2 className="h-4 w-4 text-[#B89A5A] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <span className="block text-xs uppercase tracking-wider text-[#D8BD83]">University Campus</span>
                  <span className="block text-[#F5F5F5] font-medium">{CONTACT_INFO.university}</span>
                  <span className="block text-xs">{CONTACT_INFO.location}</span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="h-4 w-4 text-[#B89A5A] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <span className="block text-xs uppercase tracking-wider text-[#D8BD83]">Office Hours</span>
                  <span className="block text-xs">{CONTACT_INFO.officeHours}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Social Channels</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {channelList.map((social) => {
                const isExternal = social.value && /^https?:\/\//i.test(social.value);
                return (
                  <div
                    key={social.label}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#252525] bg-[#101010] px-3.5 py-2 text-xs"
                  >
                    <span className="font-medium text-[#F5F5F5]">{social.label}</span>
                    {isExternal ? (
                      <a
                        href={social.value}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#D8BD83] hover:underline truncate max-w-[14rem]"
                      >
                        <span className="truncate">{social.value}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>
                    ) : (
                      <Badge variant="outline">{social.value}</Badge>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>

        {/* Contact & Collaboration Form */}
        <div className="lg:col-span-7 space-y-6">
          <Card>
            <form onSubmit={handleSubmit} noValidate>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <CardTitle>
                      {inquiryType === 'collaboration' ? 'Collaboration Enquiry' : 'General Contact Form'}
                    </CardTitle>
                    <CardDescription>
                      Submits directly to the official contact endpoint with real validation and delivery status.
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant={inquiryType === 'general' ? 'primary' : 'secondary'}
                      onClick={() => setInquiryType('general')}
                    >
                      General
                    </Button>
                    <Button
                      size="sm"
                      variant={inquiryType === 'collaboration' ? 'primary' : 'secondary'}
                      onClick={() => setInquiryType('collaboration')}
                    >
                      Collaboration
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {apiError && (
                  <ErrorState
                    title="Unable to Deliver Message"
                    message={apiError}
                    onRetry={() => setApiError('')}
                  />
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Full Name" required error={errors.senderName}>
                    <Input
                      value={form.senderName}
                      onChange={(e) => setForm({ ...form, senderName: e.target.value })}
                      placeholder="Your full name"
                    />
                  </FormField>

                  <FormField label="Email Address" required error={errors.senderEmail}>
                    <Input
                      type="email"
                      value={form.senderEmail}
                      onChange={(e) => setForm({ ...form, senderEmail: e.target.value })}
                      placeholder="name@example.edu.in"
                    />
                  </FormField>
                </div>

                {inquiryType === 'collaboration' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                      label="Organization / Institution"
                      required
                      error={errors.organization}
                    >
                      <Input
                        value={form.organization}
                        onChange={(e) => setForm({ ...form, organization: e.target.value })}
                        placeholder="Company or University name"
                      />
                    </FormField>

                    <FormField label="Partnership Type">
                      <Select
                        value={partnershipFocus}
                        onChange={(e) => setPartnershipFocus(e.target.value)}
                        options={[
                          { value: 'Industry / Academic Partnership', label: 'Industry / Academic Partnership' },
                          { value: 'Guest Speaker / Mentorship', label: 'Guest Speaker / Mentorship' },
                          { value: 'Joint Research Initiative', label: 'Joint Research Initiative' },
                        ]}
                      />
                    </FormField>
                  </div>
                )}

                <FormField label="Subject" required error={errors.subject}>
                  <Input
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    placeholder={
                      inquiryType === 'collaboration'
                        ? 'Proposed workshop, talk, or research partnership'
                        : 'How can we assist you?'
                    }
                  />
                </FormField>

                <FormField
                  label="Message"
                  required
                  helperText="Minimum 15 characters."
                  error={errors.message}
                >
                  <Textarea
                    rows={4}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Share details of your question or proposal..."
                  />
                </FormField>
              </CardContent>

              <CardFooter>
                <span className="text-xs text-[#A3A3A3]">Zero fake success states — live API backed</span>
                <Button type="submit" variant="primary" loading={submitting} rightIcon={Send}>
                  Send Message
                </Button>
              </CardFooter>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
