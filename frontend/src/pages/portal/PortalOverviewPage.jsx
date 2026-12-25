import { Calendar, IdCard, Megaphone, User } from 'lucide-react';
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
  EmptyState,
  ErrorState,
  LoadingState,
  SectionHeading,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useColdStartRecoveryRefresh } from '../../hooks/useBackendReadiness';
import { usePageMeta } from '../../hooks/usePageMeta';
import { studentService } from '../../services/studentService';

export function PortalOverviewPage() {
  usePageMeta({
    title: 'Student Dashboard',
    description: 'Overview of your MRU–QuantaNova membership, registered events, profile, and announcements.',
  });

  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState({
    membership: null,
    applications: [],
    registrations: [],
    announcements: [],
  });

  async function loadDashboard() {
    setLoading(true);
    setError('');
    try {
      const [appsRes, regsRes, annRes, memRes] = await Promise.all([
        studentService.getMyApplications(),
        studentService.getMyRegistrations(),
        studentService.getAnnouncements(),
        studentService.getMyMembership().catch(() => null),
      ]);
      setData({
        applications: appsRes?.data || [],
        registrations: regsRes?.data || [],
        announcements: annRes?.data || [],
        membership: memRes?.data || null,
      });
    } catch (err) {
      setError(err?.message || 'Unable to load portal summary.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  useColdStartRecoveryRefresh(loadDashboard);

  if (loading) return <LoadingState message="Loading your student workspace..." />;
  if (error) return <ErrorState title="Dashboard Unavailable" message={error} onRetry={loadDashboard} />;

  const latestApp = data.applications[0] || null;
  const activeRegistrations = data.registrations.filter((r) => r.status !== 'CANCELLED');

  return (
    <div className="space-y-8">
      <SectionHeading
        as="h1"
        eyebrow="Student Workspace"
        title={`Welcome, ${user?.fullName || 'Student'}`}
        subtitle="Manage your club membership, upcoming event registrations, team participation, and academic profile."
      />

      {/* Profile & Membership Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[#D4AF37]">
                <User className="h-4 w-4" aria-hidden="true" />
                <span className="text-xs font-semibold uppercase tracking-wider">Profile Summary</span>
              </div>
              <Badge variant="gold">{user?.role}</Badge>
            </div>
            <CardTitle className="pt-1">{user?.fullName}</CardTitle>
            <CardDescription>{user?.email}</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="block text-[#B8B8B8]">Student ID</span>
              <span className="font-mono text-[#FFFFFF]">{user?.studentId || '—'}</span>
            </div>
            <div>
              <span className="block text-[#B8B8B8]">Department</span>
              <span className="text-[#FFFFFF]">{user?.department || '—'}</span>
            </div>
            <div>
              <span className="block text-[#B8B8B8]">Academic Year</span>
              <span className="text-[#FFFFFF]">{user?.academicYear || '—'}</span>
            </div>
          </CardContent>
          <CardFooter>
            <Button to="/portal/profile" variant="outline" size="sm">
              Edit Profile &amp; Password
            </Button>
          </CardFooter>
        </Card>

        <Card goldAccent>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[#F5B041]">
                <IdCard className="h-4 w-4" aria-hidden="true" />
                <span className="text-xs font-semibold uppercase tracking-wider">Membership Status</span>
              </div>
              <Badge variant={data.membership ? 'champagne' : 'outline'}>
                {data.membership ? data.membership.status : latestApp ? latestApp.status : 'NOT APPLIED'}
              </Badge>
            </div>
            <CardTitle className="pt-1">
              {data.membership
                ? `Confirmed Member (${data.membership.membershipCode})`
                : latestApp
                  ? `Application ${latestApp.status}`
                  : 'Apply for Membership'}
            </CardTitle>
            <CardDescription>
              {data.membership
                ? `Category: ${data.membership.category} · Valid until ${data.membership.validUntil || 'Academic Cycle'}`
                : latestApp
                  ? `Submitted for ${latestApp.membershipCategory} track.`
                  : 'Submit your membership application to join research cohorts and project squads.'}
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Button to="/portal/membership" variant="primary" size="sm">
              {data.membership || latestApp ? 'View Membership Details' : 'Apply Now'}
            </Button>
          </CardFooter>
        </Card>
      </div>

      {/* Upcoming Registered Events & Announcements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#D4AF37]">
                <Calendar className="h-4 w-4" aria-hidden="true" />
                <CardTitle className="text-base">Your Active Event Registrations</CardTitle>
              </div>
              <Button to="/portal/events" variant="ghost" size="sm">
                Explore Events
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {!activeRegistrations.length ? (
              <EmptyState
                title="No Active Registrations"
                description="Browse upcoming workshops, hackathons, and technical competitions."
                action={<Button to="/portal/events" variant="outline" size="sm">Browse Events</Button>}
              />
            ) : (
              <ul className="space-y-3">
                {activeRegistrations.slice(0, 4).map((reg) => (
                  <li
                    key={reg.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[#D4AF37]/25 bg-[#000000] px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#FFFFFF]">{reg.eventTitle}</p>
                      <p className="text-[#B8B8B8] mt-0.5">
                        {reg.registrationType}
                        {reg.teamName ? ` · Team: ${reg.teamName}` : ''}
                      </p>
                    </div>
                    <Badge variant="gold">{reg.status}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2 text-[#D4AF37]">
              <Megaphone className="h-4 w-4" aria-hidden="true" />
              <CardTitle className="text-base">Recent Announcements</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            {!data.announcements.length ? (
              <EmptyState
                title="No Active Announcements"
                description="Official club bulletins and schedule updates will appear here."
              />
            ) : (
              <ul className="space-y-3">
                {data.announcements.slice(0, 4).map((ann) => (
                  <li key={ann.id} className="rounded-lg border border-[#D4AF37]/25 bg-[#000000] px-4 py-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#FFFFFF]">{ann.title}</p>
                      <Badge variant="outline">{ann.priority}</Badge>
                    </div>
                    <p className="text-xs text-[#B8B8B8]">{ann.content}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
