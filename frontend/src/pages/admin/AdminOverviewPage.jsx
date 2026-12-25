import {
  Activity,
  AlertCircle,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Inbox,
  Shield,
  Users,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorState,
  LoadingState,
  SectionHeading,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useColdStartRecoveryRefresh } from '../../hooks/useBackendReadiness';
import { usePageMeta } from '../../hooks/usePageMeta';
import { adminService } from '../../services/adminService';
import { hasAdminPermission } from '../../utils/constants';

export function AdminOverviewPage() {
  usePageMeta({
    title: 'Admin Control Center',
    description: 'Role-scoped administration overview for MRU–QuantaNova membership, events, content, and activity.',
  });

  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState(null);

  async function loadStats() {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.getDashboardStats();
      setStats(res?.data || null);
    } catch (err) {
      setError(err?.message || 'Unable to load dashboard statistics.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStats();
  }, []);

  useColdStartRecoveryRefresh(loadStats);

  if (loading) return <LoadingState message="Loading live administration metrics..." />;
  if (error) return <ErrorState title="Dashboard Unavailable" message={error} onRetry={loadStats} />;

  const metrics = [
    { label: 'Total Registered Users', value: stats?.totalUsers ?? 0, icon: Shield, to: '/admin/users', perm: 'USERS_MANAGE' },
    { label: 'Active Members', value: stats?.activeMembers ?? 0, icon: Users, to: '/admin/members', perm: 'MEMBERS_READ' },
    { label: 'Pending Applications', value: stats?.pendingApplications ?? 0, icon: ClipboardCheck, to: '/admin/applications', perm: 'APPLICATIONS_REVIEW' },
    { label: 'Approved Applications', value: stats?.approvedApplications ?? 0, icon: CheckCircle2, to: '/admin/applications', perm: 'APPLICATIONS_REVIEW' },
    { label: 'Rejected Applications', value: stats?.rejectedApplications ?? 0, icon: XCircle, to: '/admin/applications', perm: 'APPLICATIONS_REVIEW' },
    { label: 'Upcoming Events', value: stats?.upcomingEvents ?? 0, icon: Calendar, to: '/admin/events', perm: 'EVENTS_MANAGE' },
    { label: 'Event Registrations', value: stats?.totalEventRegistrations ?? 0, icon: Activity, to: '/admin/events', perm: 'EVENTS_MANAGE' },
    { label: 'Open Contact Inquiries', value: stats?.openContactMessages ?? 0, icon: Inbox, to: '/admin/messages', perm: 'CONTACT_MANAGE' },
  ];

  const recentActivities = stats?.recentActivities || [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <SectionHeading
          as="h1"
          eyebrow="Administration System"
          title="MRU–QuantaNova Control Center"
          subtitle={`Signed in as ${user?.fullName || 'Administrator'} (${user?.role || ''}). All counts reflect live quantanova_db state.`}
        />
        <Badge variant="champagne">Role: {user?.role}</Badge>
      </div>

      <Card className="p-4 flex items-start gap-3">
        <AlertCircle className="h-4 w-4 text-[#F5B041] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-xs text-[#B8B8B8]">
          <strong className="text-[#FFFFFF]">Membership Fee Policy:</strong>{' '}
          {stats?.membershipFeeEnabled
            ? 'Annual membership fee requirement is enabled.'
            : 'Proposed ₹500 annual membership fee is DISABLED until official university approval. Applications approve with feeRequired=false.'}
        </p>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <Card key={m.label} interactive>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardDescription>{m.label}</CardDescription>
                  <Icon className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
                </div>
                <CardTitle className="text-3xl font-mono text-[#F5B041] pt-1">{m.value}</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                {hasAdminPermission(user?.role, m.perm) && (
                  <Button to={m.to} variant="ghost" size="sm">
                    Inspect →
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Recent Administrative Activity</CardTitle>
            <CardDescription>
              Latest persisted audit events across authentication, membership, events, and content publishing.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!recentActivities.length ? (
              <p className="text-xs text-[#B8B8B8]">No recent audit entries recorded yet.</p>
            ) : (
              <ul className="divide-y divide-[#D4AF37]/20 text-xs">
                {recentActivities.map((log) => (
                  <li key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="gold">{log.action}</Badge>
                      <span className="text-[#FFFFFF]">
                        {log.targetEntity} #{log.targetId || '—'}
                      </span>
                    </div>
                    <span className="text-[#B8B8B8] font-mono">
                      {log.actorRole} · {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Quick Operations</CardTitle>
            <CardDescription>
              Jump directly to membership, events, content publishing, or governance modules.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5">
            {hasAdminPermission(user?.role, 'APPLICATIONS_REVIEW') && (
              <Button to="/admin/applications" variant="primary" size="sm">
                Review Pending Applications
              </Button>
            )}
            {hasAdminPermission(user?.role, 'EVENTS_MANAGE') && (
              <Button to="/admin/events" variant="outline" size="sm">
                Manage Events &amp; Attendance
              </Button>
            )}
            {hasAdminPermission(user?.role, 'TECHNICAL_CONTENT_MANAGE') && (
              <Button to="/admin/projects" variant="outline" size="sm">
                Review Projects ({stats?.publishedProjects ?? 0} Published)
              </Button>
            )}
            {hasAdminPermission(user?.role, 'ANNOUNCEMENTS_MANAGE') && (
              <Button to="/admin/announcements" variant="outline" size="sm">
                Publish Announcements
              </Button>
            )}
            {hasAdminPermission(user?.role, 'AUDIT_LOGS_READ') && (
              <Button to="/admin/audit-logs" variant="ghost" size="sm">
                Full Audit Trail →
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
