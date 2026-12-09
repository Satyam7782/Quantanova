import { AlertCircle, Calendar, ClipboardCheck, Inbox, Network, Shield, Users } from 'lucide-react';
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
import { usePageMeta } from '../../hooks/usePageMeta';
import { adminService } from '../../services/adminService';

export function AdminOverviewPage() {
  usePageMeta({
    title: 'Admin Control Center',
    description: 'Role-scoped administration overview for MRU–QuantaNova membership, events, and operations.',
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

  if (loading) return <LoadingState message="Loading live administration metrics..." />;
  if (error) return <ErrorState title="Dashboard Unavailable" message={error} onRetry={loadStats} />;

  const metrics = [
    { label: 'Registered Accounts', value: stats?.totalUsers ?? 0, icon: Shield, to: '/admin/applications' },
    { label: 'Active Members', value: stats?.activeMembers ?? 0, icon: Users, to: '/admin/members' },
    { label: 'Pending Applications', value: stats?.pendingApplications ?? 0, icon: ClipboardCheck, to: '/admin/applications' },
    { label: 'Upcoming Events', value: stats?.upcomingEvents ?? 0, icon: Calendar, to: '/admin/events' },
    { label: 'New Contact Queries', value: stats?.newContactMessages ?? 0, icon: Inbox, to: '/admin/messages' },
    { label: 'Team Operations', value: stats?.totalProjects ?? 0, subLabel: 'Tracked Projects', icon: Network, to: '/admin/teams' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <SectionHeading
          eyebrow="Administration System"
          title="MRU–QuantaNova Control Center"
          subtitle={`Signed in as ${user?.fullName || 'Administrator'} (${user?.role || ''}). All metrics reflect live quantanova_db state.`}
        />
        <Badge variant="champagne">Role: {user?.role}</Badge>
      </div>

      <Card className="p-4 flex items-start gap-3">
        <AlertCircle className="h-4 w-4 text-[#D8BD83] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-xs text-[#A3A3A3]">
          <strong className="text-[#F5F5F5]">Membership Fee Policy:</strong>{' '}
          {stats?.membershipFeeEnabled
            ? 'Annual membership fee requirement is enabled.'
            : 'Proposed ₹500 annual membership fee is DISABLED until official university approval. Applications approve with feeRequired=false.'}
        </p>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <Card key={m.label} interactive>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardDescription>{m.label}</CardDescription>
                  <Icon className="h-4 w-4 text-[#B89A5A]" aria-hidden="true" />
                </div>
                <CardTitle className="text-3xl font-mono text-[#D8BD83] pt-1">{m.value}</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <Button to={m.to} variant="ghost" size="sm">
                  {m.subLabel || 'Manage'} →
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Membership Operations</CardTitle>
            <CardDescription>Review PENDING student applications, add committee remarks, inspect active members, and export CSV directories.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button to="/admin/applications" variant="primary" size="sm">
              Review Applications
            </Button>
            <Button to="/admin/members" variant="outline" size="sm">
              Members Directory
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Event &amp; Attendance Operations</CardTitle>
            <CardDescription>Create events with 50–60 seat limits, manage 6–7 member teams, mark participant attendance, and export attendance CSVs.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button to="/admin/events" variant="primary" size="sm">
              Events &amp; Attendance
            </Button>
            <Button to="/admin/teams" variant="outline" size="sm">
              Team Rosters
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
