import { AlertCircle, CheckCircle2, FileCheck2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Badge,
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
  LoadingState,
  SectionHeading,
  Select,
  Textarea,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useToast } from '../../hooks/useToast';
import { publicService } from '../../services/publicService';
import { studentService } from '../../services/studentService';

const CATEGORIES = [
  { value: 'GENERAL', label: 'General Member' },
  { value: 'TECHNICAL', label: 'Technical Member' },
  { value: 'RESEARCH', label: 'Research Associate' },
  { value: 'VOLUNTEER', label: 'Volunteer & Operations' },
];

export function PortalMembershipPage() {
  usePageMeta({
    title: 'Membership Portal',
    description: 'Apply for MRU–QuantaNova membership, track application status, and view membership confirmation.',
  });

  const { user, refreshProfile } = useAuth();
  const { addToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [applications, setApplications] = useState([]);
  const [membership, setMembership] = useState(null);
  const [feeEnabled, setFeeEnabled] = useState(false);

  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    universityEmail: user?.email || '',
    studentId: user?.studentId || '',
    department: user?.department || '',
    academicYear: user?.academicYear || '',
    contactInfo: user?.phone || '',
    areasOfInterest: '',
    skills: '',
    experience: '',
    membershipCategory: 'GENERAL',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  async function loadData() {
    setLoading(true);
    setLoadError('');
    try {
      const [appsRes, memRes, cfgRes] = await Promise.all([
        studentService.getMyApplications(),
        studentService.getMyMembership().catch(() => null),
        publicService.getPublicConfig().catch(() => null),
      ]);
      setApplications(appsRes?.data || []);
      setMembership(memRes?.data || null);
      setFeeEnabled(Boolean(cfgRes?.data?.membershipFeeEnabled));
    } catch (err) {
      setLoadError(err?.message || 'Unable to load membership data.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        fullName: prev.fullName || user.fullName || '',
        universityEmail: prev.universityEmail || user.email || '',
        studentId: prev.studentId || user.studentId || '',
        department: prev.department || user.department || '',
        academicYear: prev.academicYear || user.academicYear || '',
        contactInfo: prev.contactInfo || user.phone || '',
      }));
    }
  }, [user]);

  const activeApplication = applications.find((a) => ['PENDING', 'UNDER_REVIEW'].includes(a.status));

  async function handleSubmit(e) {
    e.preventDefault();
    const next = {};
    if (!form.fullName.trim()) next.fullName = 'Full name is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.universityEmail.trim())) next.universityEmail = 'Valid university email required.';
    if (!form.studentId.trim()) next.studentId = 'Student ID is required.';
    if (!form.department.trim()) next.department = 'Department is required.';
    if (!form.academicYear.trim()) next.academicYear = 'Academic year is required.';
    if (!form.contactInfo.trim()) next.contactInfo = 'Contact information is required.';
    if (!form.areasOfInterest.trim()) next.areasOfInterest = 'Share at least one area of interest.';
    if (!form.skills.trim()) next.skills = 'List your core technical or beginner skills.';
    if (!form.experience.trim()) next.experience = 'Describe your projects, coursework, or beginner goals.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      await studentService.submitApplication({
        ...form,
        fullName: form.fullName.trim(),
        universityEmail: form.universityEmail.trim(),
        studentId: form.studentId.trim(),
        department: form.department.trim(),
        academicYear: form.academicYear.trim(),
        contactInfo: form.contactInfo.trim(),
        areasOfInterest: form.areasOfInterest.trim(),
        skills: form.skills.trim(),
        experience: form.experience.trim(),
        skillsExperience: `Skills: ${form.skills.trim()}\nExperience: ${form.experience.trim()}`,
      });
      addToast({
        title: 'Application Submitted',
        message: 'Your membership application is now pending committee review.',
        tone: 'success',
      });
      await loadData();
      await refreshProfile();
    } catch (err) {
      addToast({ title: 'Submission Failed', message: err?.message || 'Unable to submit application.', tone: 'warning' });
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingState message="Loading membership status..." />;
  if (loadError) return <ErrorState title="Membership Unavailable" message={loadError} onRetry={loadData} />;

  return (
    <div className="space-y-8">
      <SectionHeading
        eyebrow="Membership Lifecycle"
        title="Club Membership &amp; Application"
        subtitle="Submit your membership application, track committee review status, and access your confirmed member credentials."
      />

      {/* Fee Policy Banner */}
      <Card className="p-4 flex items-start gap-3">
        <AlertCircle className="h-4 w-4 text-[#F5B041] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-xs text-[#B8B8B8]">
          <strong className="text-[#FFFFFF]">Fee Status:</strong>{' '}
          {feeEnabled
            ? 'Annual membership fee is active.'
            : 'Proposed ₹500 annual membership fee is NOT officially approved yet. Payment processing is disabled.'}
        </p>
      </Card>

      {/* Confirmed Membership Card */}
      {membership && (
        <Card goldAccent>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[#F5B041]">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                <span className="text-xs font-semibold uppercase tracking-wider">Membership Confirmed</span>
              </div>
              <Badge variant="champagne">{membership.status}</Badge>
            </div>
            <CardTitle className="text-2xl pt-1">{membership.fullName}</CardTitle>
            <CardDescription>
              Membership Code: <span className="font-mono text-[#F5B041]">{membership.membershipCode}</span>
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="block text-[#B8B8B8]">Category</span>
              <span className="text-[#FFFFFF] font-medium">{membership.category}</span>
            </div>
            <div>
              <span className="block text-[#B8B8B8]">Student ID</span>
              <span className="font-mono text-[#FFFFFF]">{membership.studentId}</span>
            </div>
            <div>
              <span className="block text-[#B8B8B8]">Joined Date</span>
              <span className="text-[#FFFFFF]">{membership.joinedDate}</span>
            </div>
            <div>
              <span className="block text-[#B8B8B8]">Valid Until</span>
              <span className="text-[#FFFFFF]">{membership.validUntil || '1 Year'}</span>
            </div>
            <div>
              <span className="block text-[#B8B8B8]">Fee Requirement</span>
              <span className="text-[#F5B041]">{membership.feeRequired ? (membership.feePaid ? 'Paid' : 'Pending') : 'Not Required'}</span>
            </div>
          </CardContent>
          <CardFooter>
            <span className="text-xs text-[#B8B8B8]">Official MRU–QuantaNova Member Credential</span>
            <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
              Print Confirmation
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* Application History / Tracker */}
      {applications.length > 0 && (
        <div className="space-y-4">
          <h3 className="font-display text-lg font-semibold text-[#FFFFFF]">Your Application History</h3>
          <div className="space-y-3">
            {applications.map((app) => (
              <Card key={app.id} className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FileCheck2 className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
                    <span className="text-sm font-semibold text-[#FFFFFF]">
                      Application #{app.id} · {app.membershipCategory}
                    </span>
                  </div>
                  <Badge variant={app.status === 'APPROVED' ? 'champagne' : 'gold'}>{app.status}</Badge>
                </div>
                <p className="text-xs text-[#B8B8B8]">
                  Interests: <span className="text-[#FFFFFF]">{app.areasOfInterest}</span>
                </p>
                {app.skills && (
                  <p className="text-xs text-[#B8B8B8]">
                    Skills: <span className="text-[#FFFFFF]">{app.skills}</span>
                  </p>
                )}
                {app.experience && (
                  <p className="text-xs text-[#B8B8B8]">
                    Experience: <span className="text-[#FFFFFF]">{app.experience}</span>
                  </p>
                )}
                {app.reviewNotes && (
                  <p className="text-xs text-[#F5B041] rounded-lg border border-[#D4AF37]/25 bg-[#000000] p-3">
                    Reviewer Notes: {app.reviewNotes}
                  </p>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Application Form (when neither confirmed member nor active pending application) */}
      {!membership && !activeApplication && (
        <Card>
          <form onSubmit={handleSubmit} noValidate>
            <CardHeader>
              <CardTitle>Membership Application Form</CardTitle>
              <CardDescription>
                Complete all required details. Submitted applications are stored in MySQL for committee review.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Full Name" required error={errors.fullName}>
                <Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
              </FormField>

              <FormField label="University Email" required error={errors.universityEmail}>
                <Input
                  type="email"
                  value={form.universityEmail}
                  onChange={(e) => setForm({ ...form, universityEmail: e.target.value })}
                />
              </FormField>

              <FormField label="Student ID" required error={errors.studentId}>
                <Input value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} />
              </FormField>

              <FormField label="Department" required error={errors.department}>
                <Input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
              </FormField>

              <FormField label="Academic Year" required error={errors.academicYear}>
                <Input value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })} />
              </FormField>

              <FormField label="Contact Information" required error={errors.contactInfo}>
                <Input
                  value={form.contactInfo}
                  onChange={(e) => setForm({ ...form, contactInfo: e.target.value })}
                  placeholder="Phone number or campus contact"
                />
              </FormField>

              <FormField label="Membership Category" required className="sm:col-span-2">
                <Select
                  value={form.membershipCategory}
                  onChange={(e) => setForm({ ...form, membershipCategory: e.target.value })}
                  options={CATEGORIES}
                  placeholder={null}
                />
              </FormField>

              <FormField label="Areas of Interest" required error={errors.areasOfInterest} className="sm:col-span-2">
                <Textarea
                  rows={2}
                  value={form.areasOfInterest}
                  onChange={(e) => setForm({ ...form, areasOfInterest: e.target.value })}
                  placeholder="e.g. Quantum Computing, Machine Learning, Robotics, Cybersecurity"
                />
              </FormField>

              <FormField label="Skills" required error={errors.skills}>
                <Textarea
                  rows={3}
                  value={form.skills}
                  onChange={(e) => setForm({ ...form, skills: e.target.value })}
                  placeholder="e.g. Python, C++, Linux, Qiskit, React"
                />
              </FormField>

              <FormField label="Experience" required error={errors.experience}>
                <Textarea
                  rows={3}
                  value={form.experience}
                  onChange={(e) => setForm({ ...form, experience: e.target.value })}
                  placeholder="Projects, coursework, hackathons, or beginner learning goals"
                />
              </FormField>
            </CardContent>
            <CardFooter>
              <span className="text-xs text-[#B8B8B8]">Reviewed by authorized club administrators</span>
              <Button type="submit" variant="primary" loading={submitting}>
                Submit Application
              </Button>
            </CardFooter>
          </form>
        </Card>
      )}
    </div>
  );
}
