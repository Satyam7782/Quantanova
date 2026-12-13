import { Archive, Eye, Inbox, Search } from 'lucide-react';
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
  { value: 'NEW', label: 'New' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'ARCHIVED', label: 'Archived' },
];

const TYPE_OPTIONS = [
  { value: '', label: 'All Inquiry Types' },
  { value: 'GENERAL', label: 'General Contact' },
  { value: 'COLLABORATION', label: 'Collaboration Enquiry' },
];

export function AdminContactPage() {
  usePageMeta({
    title: 'Contact & Collaborations Inbox',
    description: 'Manage public contact messages, industry/university collaboration enquiries, admin notes, and archive states.',
  });

  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [messages, setMessages] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const [selected, setSelected] = useState(null);
  const [nextStatus, setNextStatus] = useState('IN_PROGRESS');
  const [adminNotes, setAdminNotes] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadMessages(targetPage = page) {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.listMessages({
        page: targetPage - 1,
        size: 10,
        status: statusFilter,
        inquiryType: typeFilter,
        q: query,
      });
      setMessages(res?.data?.content || []);
      setTotalPages(Math.max(1, res?.data?.totalPages || 1));
    } catch (err) {
      setError(err?.message || 'Unable to load contact messages.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMessages(page);
  }, [page, statusFilter, typeFilter, query]);

  function openMessage(msg) {
    setSelected(msg);
    setNextStatus(msg.status);
    setAdminNotes(msg.adminNotes || '');
  }

  async function handleSave(statusOverride) {
    if (!selected) return;
    setSaving(true);
    const targetStatus = statusOverride || nextStatus;
    try {
      await adminService.updateMessageStatus(selected.id, {
        status: targetStatus,
        adminNotes: adminNotes.trim() || null,
      });
      addToast({ title: 'Inquiry Updated', message: `Status saved as ${targetStatus}.`, tone: 'success' });
      setSelected(null);
      await loadMessages(page);
    } catch (err) {
      addToast({ title: 'Update Failed', message: err?.message || 'Unable to update inquiry.', tone: 'warning' });
    } finally {
      setSaving(false);
    }
  }

  const columns = [
    {
      key: 'sender',
      header: 'Sender',
      render: (row) => (
        <div>
          <span className="block font-medium text-[#FFFFFF]">{row.senderName}</span>
          <span className="block text-xs text-[#B8B8B8]">{row.senderEmail}</span>
        </div>
      ),
    },
    {
      key: 'subject',
      header: 'Subject & Type',
      render: (row) => (
        <div>
          <span className="block text-xs text-[#FFFFFF]">{row.subject}</span>
          <Badge variant="outline" className="mt-1">
            {row.inquiryType || 'GENERAL'}
          </Badge>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge variant={row.status === 'NEW' ? 'gold' : row.status === 'RESOLVED' ? 'champagne' : 'outline'}>
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Inspect',
      render: (row) => (
        <Button variant="ghost" size="sm" leftIcon={Eye} onClick={() => openMessage(row)}>
          Open
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <SectionHeading
        as="h1"
        eyebrow="Communications"
        title="Contact &amp; Collaboration Inbox"
        subtitle="Review incoming enquiries, record administrative response notes, resolve requests, and archive completed threads."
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
              aria-label="Search contact messages"
              placeholder="Search sender, email, or subject..."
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
            aria-label="Filter by inquiry type"
            value={typeFilter}
            onChange={(e) => {
              setPage(1);
              setTypeFilter(e.target.value);
            }}
            options={TYPE_OPTIONS}
            placeholder={null}
          />
        </form>
      </Card>

      {error ? (
        <ErrorState title="Inbox Unavailable" message={error} onRetry={() => loadMessages(page)} />
      ) : (
        <Table
          columns={columns}
          data={messages}
          loading={loading}
          caption="Contact messages and collaboration enquiries"
          emptyTitle="Inbox Clear"
          emptyDescription="No contact or collaboration messages match your filter."
        />
      )}

      <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        size="lg"
        title={selected?.subject || 'Inquiry Details'}
        description={selected ? `${selected.senderName} (${selected.senderEmail}) · ${selected.inquiryType || 'GENERAL'}` : ''}
        footer={
          selected && (
            <div className="flex flex-wrap justify-end gap-2 w-full">
              <Button variant="ghost" size="sm" onClick={() => setSelected(null)}>
                Close
              </Button>
              <Button
                variant="outline"
                size="sm"
                loading={saving}
                leftIcon={Archive}
                onClick={() => handleSave('ARCHIVED')}
              >
                Archive
              </Button>
              <Button variant="primary" size="sm" loading={saving} leftIcon={Inbox} onClick={() => handleSave()}>
                Save Update
              </Button>
            </div>
          )
        }
      >
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="rounded-lg border border-[#D4AF37]/25 bg-[#000000] p-4 text-sm text-[#FFFFFF] whitespace-pre-wrap">
              {selected.message}
            </div>
            <FormField label="Status">
              <Select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
                placeholder={null}
                options={STATUS_OPTIONS.filter((o) => o.value !== '')}
              />
            </FormField>
            <FormField label="Internal Admin Notes">
              <Textarea
                rows={3}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Record follow-up actions, assignee, or partnership status..."
              />
            </FormField>
          </div>
        )}
      </Modal>
    </div>
  );
}
