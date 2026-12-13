import { Download, Eye, Search, UserCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  FormField,
  Input,
  LoadingState,
  Modal,
  Pagination,
  SectionHeading,
  Select,
  Table,
} from '../../components/ui';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useToast } from '../../hooks/useToast';
import { adminService } from '../../services/adminService';

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'PENDING_PAYMENT', label: 'Pending Payment' },
  { value: 'SUSPENDED', label: 'Suspended' },
  { value: 'EXPIRED', label: 'Expired' },
];

const CATEGORY_OPTIONS = [
  { value: '', label: 'All Categories' },
  { value: 'GENERAL', label: 'General' },
  { value: 'TECHNICAL', label: 'Technical' },
  { value: 'RESEARCH', label: 'Research' },
  { value: 'VOLUNTEER', label: 'Volunteer' },
];

export function AdminMembersPage() {
  usePageMeta({
    title: 'Members Directory',
    description: 'Search confirmed MRU–QuantaNova members, view member profiles, update status, and export CSV directories.',
  });

  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [members, setMembers] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [exporting, setExporting] = useState(false);

  const [profileOpen, setProfileOpen] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileData, setProfileData] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  async function loadMembers(targetPage = page) {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.listMembers({
        page: targetPage - 1,
        size: 10,
        status: statusFilter,
        category: categoryFilter,
        q: query,
      });
      const data = res?.data;
      setMembers(data?.content || []);
      setTotalPages(Math.max(1, data?.totalPages || 1));
    } catch (err) {
      setError(err?.message || 'Unable to load members directory.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMembers(page);
  }, [page, statusFilter, categoryFilter, query]);

  async function openProfile(memberId) {
    setProfileOpen(true);
    setProfileLoading(true);
    setProfileData(null);
    try {
      const res = await adminService.getMemberProfile(memberId);
      setProfileData(res?.data || null);
    } catch (err) {
      addToast({ title: 'Profile Unavailable', message: err?.message || 'Unable to load member profile.', tone: 'warning' });
      setProfileOpen(false);
    } finally {
      setProfileLoading(false);
    }
  }

  async function handleStatusChange(memberId, nextStatus) {
    setUpdatingStatus(true);
    try {
      await adminService.updateMemberStatus(memberId, nextStatus);
      addToast({ title: 'Member Status Updated', message: `Membership status changed to ${nextStatus}.`, tone: 'success' });
      if (profileData?.member?.id === memberId) {
        setProfileData((prev) => ({ ...prev, member: { ...prev.member, status: nextStatus } }));
      }
      await loadMembers(page);
    } catch (err) {
      addToast({ title: 'Update Failed', message: err?.message || 'Unable to update member status.', tone: 'warning' });
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function handleExport() {
    setExporting(true);
    try {
      await adminService.exportMembersCsv(statusFilter);
      addToast({ title: 'Export Complete', message: 'Members CSV downloaded.', tone: 'success' });
    } catch (err) {
      addToast({ title: 'Export Failed', message: err?.message || 'Unable to export members.', tone: 'warning' });
    } finally {
      setExporting(false);
    }
  }

  const columns = [
    {
      key: 'code',
      header: 'Member Code',
      render: (row) => <span className="font-mono text-xs text-[#F5B041]">{row.membershipCode}</span>,
    },
    {
      key: 'member',
      header: 'Member',
      render: (row) => (
        <div>
          <span className="block font-medium text-[#FFFFFF]">{row.fullName}</span>
          <span className="block text-xs text-[#B8B8B8]">
            {row.studentId} · {row.email}
          </span>
        </div>
      ),
    },
    {
      key: 'department',
      header: 'Department',
      render: (row) => <span className="text-xs text-[#B8B8B8]">{row.department}</span>,
    },
    {
      key: 'category',
      header: 'Category',
      render: (row) => <Badge variant="outline">{row.category}</Badge>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge variant={row.status === 'ACTIVE' ? 'champagne' : 'outline'}>{row.status}</Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Profile',
      render: (row) => (
        <Button variant="ghost" size="sm" leftIcon={Eye} onClick={() => openProfile(row.id)}>
          View Profile
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <SectionHeading
          as="h1"
          eyebrow="Confirmed Roster"
          title="Members Directory"
          subtitle="Search confirmed MRU–QuantaNova members, inspect profiles, update status, and export authorized CSV records."
        />
        <Button variant="outline" size="sm" loading={exporting} leftIcon={Download} onClick={handleExport}>
          Export Members CSV
        </Button>
      </div>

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
              aria-label="Search members"
              placeholder="Search by code, name, Student ID, email, or department..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <Button type="submit" variant="outline" size="sm" leftIcon={Search}>
              Search
            </Button>
          </div>
          <Select
            aria-label="Filter members by status"
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            options={STATUS_OPTIONS}
            placeholder={null}
          />
          <Select
            aria-label="Filter members by category"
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
        <ErrorState title="Directory Unavailable" message={error} onRetry={() => loadMembers(page)} />
      ) : (
        <Table
          columns={columns}
          data={members}
          loading={loading}
          caption="Confirmed club members table"
          emptyTitle="No Members Found"
          emptyDescription="Approved membership applications will appear in the members directory."
        />
      )}

      <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />

      <Modal
        isOpen={profileOpen}
        onClose={() => setProfileOpen(false)}
        size="lg"
        title={profileData ? `${profileData.member.fullName} — Member Profile` : 'Member Profile'}
        description={
          profileData
            ? `${profileData.member.membershipCode} · ${profileData.member.studentId} · ${profileData.member.email}`
            : ''
        }
        footer={
          <Button variant="primary" size="sm" onClick={() => setProfileOpen(false)}>
            Close
          </Button>
        }
      >
        {profileLoading ? (
          <LoadingState message="Loading member profile..." />
        ) : (
          profileData && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-lg border border-[#D4AF37]/25 bg-[#000000] p-4">
                <div>
                  <span className="block text-[#B8B8B8]">Department &amp; Year</span>
                  <span className="text-[#FFFFFF]">
                    {profileData.member.department} ({profileData.academicYear || 'N/A'})
                  </span>
                </div>
                <div>
                  <span className="block text-[#B8B8B8]">Contact</span>
                  <span className="text-[#FFFFFF]">{profileData.contactInfo || profileData.phone || '—'}</span>
                </div>
                <div>
                  <span className="block text-[#B8B8B8]">Fee Policy</span>
                  <span className="text-[#F5B041]">
                    {profileData.member.feeRequired ? (profileData.member.feePaid ? 'Paid' : 'Pending') : 'Not Required (Fee Disabled)'}
                  </span>
                </div>
                <div>
                  <span className="block text-[#B8B8B8]">Joined Date</span>
                  <span className="text-[#FFFFFF]">{profileData.member.joinedDate}</span>
                </div>
                <div>
                  <span className="block text-[#B8B8B8]">Valid Until</span>
                  <span className="text-[#FFFFFF]">{profileData.member.validUntil || '—'}</span>
                </div>
                <div>
                  <span className="block text-[#B8B8B8]">Category</span>
                  <span className="text-[#FFFFFF]">{profileData.member.category}</span>
                </div>
              </div>

              <div>
                <span className="block font-medium text-[#F5B041] mb-1">Areas of Interest</span>
                <p className="rounded-lg border border-[#D4AF37]/25 bg-[#000000] p-3 text-[#FFFFFF]">
                  {profileData.areasOfInterest}
                </p>
              </div>

              {(profileData.skills || profileData.experience) ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="block font-medium text-[#F5B041] mb-1">Skills</span>
                    <p className="rounded-lg border border-[#D4AF37]/25 bg-[#000000] p-3 text-[#FFFFFF]">
                      {profileData.skills || '—'}
                    </p>
                  </div>
                  <div>
                    <span className="block font-medium text-[#F5B041] mb-1">Experience</span>
                    <p className="rounded-lg border border-[#D4AF37]/25 bg-[#000000] p-3 text-[#FFFFFF]">
                      {profileData.experience || '—'}
                    </p>
                  </div>
                </div>
              ) : (
                <div>
                  <span className="block font-medium text-[#F5B041] mb-1">Skills &amp; Experience</span>
                  <p className="rounded-lg border border-[#D4AF37]/25 bg-[#000000] p-3 text-[#FFFFFF]">
                    {profileData.skillsExperience}
                  </p>
                </div>
              )}

              {profileData.reviewNotes && (
                <p className="rounded-lg border border-[#D4AF37]/30 bg-[#000000] p-3 text-[#F5B041]">
                  Approval Remarks: {profileData.reviewNotes}
                </p>
              )}

              <FormField label="Membership Status Control" helperText="Authorized administrators can suspend or reactivate membership.">
                <div className="flex flex-wrap gap-2 pt-1">
                  {['ACTIVE', 'SUSPENDED', 'EXPIRED'].map((statusOpt) => (
                    <Button
                      key={statusOpt}
                      type="button"
                      variant={profileData.member.status === statusOpt ? 'primary' : 'outline'}
                      size="sm"
                      loading={updatingStatus}
                      leftIcon={UserCheck}
                      onClick={() => handleStatusChange(profileData.member.id, statusOpt)}
                    >
                      {statusOpt}
                    </Button>
                  ))}
                </div>
              </FormField>
            </div>
          )
        )}
      </Modal>
    </div>
  );
}
