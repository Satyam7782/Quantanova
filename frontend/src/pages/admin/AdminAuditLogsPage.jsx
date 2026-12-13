import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Input,
  Pagination,
  SectionHeading,
  Select,
  Table,
} from '../../components/ui';
import { usePageMeta } from '../../hooks/usePageMeta';
import { adminService } from '../../services/adminService';

const ROLE_FILTERS = [
  { value: '', label: 'All Actor Roles' },
  { value: 'SUPER_ADMIN', label: 'SUPER_ADMIN' },
  { value: 'PRESIDENT', label: 'PRESIDENT' },
  { value: 'VICE_PRESIDENT', label: 'VICE_PRESIDENT' },
  { value: 'TECHNICAL_ADMIN', label: 'TECHNICAL_ADMIN' },
  { value: 'EVENT_ADMIN', label: 'EVENT_ADMIN' },
  { value: 'MEDIA_ADMIN', label: 'MEDIA_ADMIN' },
  { value: 'STUDENT', label: 'STUDENT' },
];

export function AdminAuditLogsPage() {
  usePageMeta({
    title: 'Security Audit Trail',
    description: 'Inspect immutable security and administrative audit logs with actor, action, target, and timestamp filters.',
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [logs, setLogs] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [actionInput, setActionInput] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [entityFilter, setEntityFilter] = useState('');
  const [entityInput, setEntityInput] = useState('');

  async function loadLogs(targetPage = page) {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.listAuditLogs({
        page: targetPage - 1,
        size: 20,
        action: actionFilter,
        actorRole: roleFilter,
        targetEntity: entityFilter,
      });
      setLogs(res?.data?.content || []);
      setTotalPages(Math.max(1, res?.data?.totalPages || 1));
    } catch (err) {
      setError(err?.message || 'Unable to load audit logs.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadLogs(page);
  }, [page, actionFilter, roleFilter, entityFilter]);

  const columns = [
    {
      key: 'timestamp',
      header: 'Timestamp',
      render: (row) => (
        <span className="font-mono text-xs text-[#B8B8B8]">
          {new Date(row.createdAt).toLocaleString()}
        </span>
      ),
    },
    {
      key: 'actor',
      header: 'Actor Role & ID',
      render: (row) => (
        <div>
          <Badge variant="gold">{row.actorRole}</Badge>
          <span className="block text-[11px] font-mono text-[#B8B8B8] mt-1">
            User #{row.actorUserId ?? 'SYS'}
          </span>
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (row) => <span className="font-mono text-xs text-[#F5B041]">{row.action}</span>,
    },
    {
      key: 'target',
      header: 'Affected Record',
      render: (row) => (
        <span className="text-xs text-[#FFFFFF]">
          {row.targetEntity} #{row.targetId || '—'}
        </span>
      ),
    },
    {
      key: 'details',
      header: 'Details / IP',
      render: (row) => (
        <span className="text-[11px] font-mono text-[#B8B8B8]">
          {row.detailsJson || row.ipAddress || '—'}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <SectionHeading
        as="h1"
        eyebrow="Immutable Security Trail"
        title="Audit Logs"
        subtitle="Restricted activity trail tracking administrator logins, membership decisions, event updates, content publishing, and role assignments."
      />

      <Card className="p-4">
        <form
          className="grid grid-cols-1 md:grid-cols-4 gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setActionFilter(actionInput.trim());
            setEntityFilter(entityInput.trim());
          }}
        >
          <Input
            aria-label="Filter by action"
            placeholder="Action (e.g. ADMIN_LOGIN)..."
            value={actionInput}
            onChange={(e) => setActionInput(e.target.value)}
          />
          <Input
            aria-label="Filter by target table"
            placeholder="Entity (e.g. events, users)..."
            value={entityInput}
            onChange={(e) => setEntityInput(e.target.value)}
          />
          <Select
            aria-label="Filter by actor role"
            value={roleFilter}
            onChange={(e) => {
              setPage(1);
              setRoleFilter(e.target.value);
            }}
            placeholder={null}
            options={ROLE_FILTERS}
          />
          <Button type="submit" variant="outline" size="sm" leftIcon={Search}>
            Filter Logs
          </Button>
        </form>
      </Card>

      {error ? (
        <ErrorState title="Audit Trail Restricted or Unavailable" message={error} onRetry={() => loadLogs(page)} />
      ) : (
        <Table
          columns={columns}
          data={logs}
          loading={loading}
          caption="Audit log entries table"
          emptyTitle="No Matching Audit Logs"
          emptyDescription="Recorded security and administration actions will appear here."
        />
      )}

      <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}
