import { CheckCircle2, ClipboardCheck, Eye, Search, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  FormField,
  Input,
  Modal,
  Pagination,
  SectionHeading,
  Select,
  Table,
  Textarea,
} from '../../components/ui';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useToast } from '../../hooks/useToast';
import { adminService } from '../../services/adminService';

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'UNDER_REVIEW', label: 'Under Review' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
];

const CATEGORY_OPTIONS = [
  { value: '', label: 'All Categories' },
  { value: 'GENERAL', label: 'General' },
  { value: 'TECHNICAL', label: 'Technical' },
  { value: 'RESEARCH', label: 'Research' },
  { value: 'VOLUNTEER', label: 'Volunteer' },
];

export function AdminApplicationsPage() {
  usePageMeta({
    title: 'Membership Applications Review',
    description: 'Inspect student membership applications, filter by status, record remarks, and approve or reject candidates.',
  });

  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [apps, setApps] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const [selectedApp, setSelectedApp] = useState(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [reviewing, setReviewing] = useState(false);

  async function loadApplications(targetPage = page) {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.listApplications({
        page: targetPage - 1,
        size: 10,
        status: statusFilter,
        category: categoryFilter,
        q: query,
      });
      const data = res?.data;
      setApps(data?.content || []);
      setTotalPages(Math.max(1, data?.totalPages || 1));
    } catch (err) {
      setError(err?.message || 'Unable to load membership applications.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadApplications(page);
  }, [page, statusFilter, categoryFilter, query]);

  function openReview(app) {
    setSelectedApp(app);
    setReviewNotes(app.reviewNotes || '');
  }

  async function submitDecision(decision) {
    if (!selectedApp) return;
    if (decision === 'REJECTED' && !reviewNotes.trim()) {
      addToast({ title: 'Remarks Required', message: 'Provide review remarks when rejecting an application.', tone: 'warning' });
      return;
    }
    setReviewing(true);
    try {
      await adminService.reviewApplication(selectedApp.id, {
        decision,
        reviewNotes: reviewNotes.trim() || null,
      });
      addToast({
        title: `Application ${decision}`,
        message:
          decision === 'APPROVED'
            ? `${selectedApp.fullName} has been provisioned as an active MRU–QuantaNova member.`
            : `Application status updated to ${decision}.`,
        tone: 'success',
      });
      setSelectedApp(null);
      await loadApplications(page);
    } catch (err) {
      addToast({ title: 'Review Failed', message: err?.message || 'Unable to process review.', tone: 'warning' });
    } finally {
      setReviewing(false);
    }
  }

  const columns = [
    {
      key: 'student',
      header: 'Applicant',
      render: (row) => (
        <div>
          <span className="block font-medium text-[#FFFFFF]">{row.fullName}</span>
          <span className="block text-xs text-[#B8B8B8]">
            {row.studentId} · {row.universityEmail}
          </span>
        </div>
      ),
    },
    {
      key: 'academic',
      header: 'Department & Year',
      render: (row) => (
        <span className="text-xs text-[#B8B8B8]">
          {row.department} ({row.academicYear})
        </span>
      ),
    },
    {
      key: 'membershipCategory',
      header: 'Category',
      render: (row) => <Badge variant="outline">{row.membershipCategory}</Badge>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge variant={row.status === 'APPROVED' ? 'champagne' : row.status === 'REJECTED' ? 'outline' : 'gold'}>
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Review',
      render: (row) => (
        <Button variant="ghost" size="sm" leftIcon={Eye} onClick={() => openReview(row)}>
          Inspect
        </Button>
      ),
    },
  ];

  const isFinalized = selectedApp && ['APPROVED', 'REJECTED'].includes(selectedApp.status);

  return (
    <div className="space-y-6">
      <SectionHeading
        as="h1"
        eyebrow="Membership Workflow"
        title="Membership Applications"
        subtitle="Filter pending submissions, evaluate skills and experience, record committee remarks, and activate memberships."
      />

      <Card className="p-4">
        <form
          className="grid grid-cols-1 md:grid-cols-4 gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setQuery(searchInput.trim());
          }}
        >
          <div className="md:col-span-2 flex gap-2">
            <Input
              aria-label="Search applications"
              placeholder="Search by name, Student ID, email, or department..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <Button type="submit" variant="outline" size="sm" leftIcon={Search}>
              Search
            </Button>
          </div>
          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            options={STATUS_OPTIONS}
            placeholder={null}
          />
          <Select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => {
              setPage(1);
              setCategoryFilter(e.target.value);
            }}
            options={CATEGORY_OPTIONS}
            placeholder={null}
          />
        </form>
      </Card>

      {error ? (
        <ErrorState title="Applications Unavailable" message={error} onRetry={() => loadApplications(page)} />
      ) : (
        <Table
          columns={columns}
          data={apps}
          loading={loading}
          caption="Membership applications table"
          emptyTitle="No Matching Applications"
          emptyDescription="No student membership applications match your active filters."
        />
      )}

      <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />

      <Modal
        isOpen={Boolean(selectedApp)}
        onClose={() => setSelectedApp(null)}
        size="lg"
        title={selectedApp ? `Application #${selectedApp.id} — ${selectedApp.fullName}` : ''}
        description={selectedApp ? `${selectedApp.studentId} · ${selectedApp.universityEmail}` : ''}
        footer={
          selectedApp && (
            <div className="flex flex-wrap items-center justify-end gap-2 w-full">
              <Button variant="ghost" size="sm" onClick={() => setSelectedApp(null)}>
                Close
              </Button>
              {!isFinalized && (
                <>
                  {selectedApp.status === 'PENDING' && (
                    <Button
                      variant="outline"
                      size="sm"
                      loading={reviewing}
                      leftIcon={ClipboardCheck}
                      onClick={() => submitDecision('UNDER_REVIEW')}
                    >
                      Mark Under Review
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    loading={reviewing}
                    leftIcon={XCircle}
                    onClick={() => submitDecision('REJECTED')}
                  >
                    Reject
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    loading={reviewing}
                    leftIcon={CheckCircle2}
                    onClick={() => submitDecision('APPROVED')}
                  >
                    Approve &amp; Activate
                  </Button>
                </>
              )}
            </div>
          )
        }
      >
        {selectedApp && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-[#D4AF37]/25 bg-[#000000] p-4">
              <div>
                <span className="block text-[#B8B8B8]">Department &amp; Year</span>
                <span className="text-[#FFFFFF]">
                  {selectedApp.department} · {selectedApp.academicYear}
                </span>
              </div>
              <div>
                <span className="block text-[#B8B8B8]">Contact Info</span>
                <span className="text-[#FFFFFF]">{selectedApp.contactInfo}</span>
              </div>
              <div>
                <span className="block text-[#B8B8B8]">Category</span>
                <span className="text-[#F5B041]">{selectedApp.membershipCategory}</span>
              </div>
              <div>
                <span className="block text-[#B8B8B8]">Current Status</span>
                <span className="text-[#FFFFFF]">{selectedApp.status}</span>
              </div>
            </div>

            <div>
              <span className="block font-medium text-[#F5B041] mb-1">Areas of Interest</span>
              <p className="rounded-lg border border-[#D4AF37]/25 bg-[#000000] p-3 text-[#FFFFFF]">
                {selectedApp.areasOfInterest}
              </p>
            </div>

            {selectedApp.skills && (
              <div>
                <span className="block font-medium text-[#F5B041] mb-1">Skills</span>
                <p className="rounded-lg border border-[#D4AF37]/25 bg-[#000000] p-3 text-[#FFFFFF]">{selectedApp.skills}</p>
              </div>
            )}

            {selectedApp.experience && (
              <div>
                <span className="block font-medium text-[#F5B041] mb-1">Experience</span>
                <p className="rounded-lg border border-[#D4AF37]/25 bg-[#000000] p-3 text-[#FFFFFF]">
                  {selectedApp.experience}
                </p>
              </div>
            )}

            {!selectedApp.skills && !selectedApp.experience && (
              <div>
                <span className="block font-medium text-[#F5B041] mb-1">Skills &amp; Experience</span>
                <p className="rounded-lg border border-[#D4AF37]/25 bg-[#000000] p-3 text-[#FFFFFF]">
                  {selectedApp.skillsExperience}
                </p>
              </div>
            )}

            <FormField
              label="Administrator Remarks"
              helperText={
                isFinalized
                  ? `Finalized${selectedApp.reviewedByName ? ` by ${selectedApp.reviewedByName}` : ''}.`
                  : 'Required for rejections; optional welcome remarks for approvals.'
              }
            >
              <Textarea
                rows={3}
                disabled={isFinalized}
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                placeholder="Enter review remarks..."
              />
            </FormField>
          </div>
        )}
      </Modal>
    </div>
  );
}
