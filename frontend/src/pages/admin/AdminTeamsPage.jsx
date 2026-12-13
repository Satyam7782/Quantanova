import { CheckCircle2, Network, Users, XCircle } from 'lucide-react';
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
  FormField,
  LoadingState,
  SectionHeading,
  Select,
} from '../../components/ui';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useToast } from '../../hooks/useToast';
import { adminService } from '../../services/adminService';

export function AdminTeamsPage() {
  usePageMeta({
    title: 'Event Teams Oversight',
    description: 'Inspect registered teams for team-enabled events, verify 6–7 member compliance, and manage team statuses.',
  });

  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [teams, setTeams] = useState([]);
  const [teamsLoading, setTeamsLoading] = useState(false);

  async function loadTeamEvents() {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.listEvents({ size: 50, teamOnly: true });
      const list = res?.data?.content || [];
      setEvents(list);
      if (list.length) {
        const firstId = String(list[0].id);
        setSelectedEventId(firstId);
        await loadTeams(firstId);
      }
    } catch (err) {
      setError(err?.message || 'Unable to load team events.');
    } finally {
      setLoading(false);
    }
  }

  async function loadTeams(eventId) {
    if (!eventId) {
      setTeams([]);
      return;
    }
    setTeamsLoading(true);
    try {
      const res = await adminService.getEventTeams(eventId);
      setTeams(res?.data || []);
    } catch (err) {
      addToast({ title: 'Teams Error', message: err?.message || 'Unable to load event teams.', tone: 'warning' });
    } finally {
      setTeamsLoading(false);
    }
  }

  useEffect(() => {
    loadTeamEvents();
  }, []);

  async function handleStatus(teamId, status) {
    try {
      await adminService.updateTeamStatus(teamId, status);
      addToast({ title: 'Team Updated', message: `Team status set to ${status}.`, tone: 'success' });
      await loadTeams(selectedEventId);
    } catch (err) {
      addToast({ title: 'Update Failed', message: err?.message || 'Unable to update team.', tone: 'warning' });
    }
  }

  if (loading) return <LoadingState message="Loading team-enabled events..." />;
  if (error) return <ErrorState title="Teams Unavailable" message={error} onRetry={loadTeamEvents} />;

  return (
    <div className="space-y-8">
      <SectionHeading
        as="h1"
        eyebrow="Squad Governance"
        title="Event Team Rosters"
        subtitle="Inspect team rosters, monitor minimum/maximum team sizes (such as 6–7 members), and manage team confirmation states."
      />

      {!events.length ? (
        <EmptyState
          icon={Network}
          title="No Team-Enabled Events"
          description="Enable team registration when creating an event in Events & Attendance Management."
        />
      ) : (
        <>
          <Card className="p-4">
            <FormField label="Select Team Event" className="max-w-md">
              <Select
                value={selectedEventId}
                onChange={(e) => {
                  setSelectedEventId(e.target.value);
                  loadTeams(e.target.value);
                }}
                placeholder={null}
                options={events.map((ev) => ({
                  value: String(ev.id),
                  label: `${ev.title} (${ev.minTeamSize}–${ev.maxTeamSize} members)`,
                }))}
              />
            </FormField>
          </Card>

          {teamsLoading ? (
            <LoadingState message="Loading event teams..." />
          ) : !teams.length ? (
            <EmptyState
              icon={Users}
              title="No Teams Registered Yet"
              description="Student leaders have not created any squads for this event yet."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {teams.map((team) => (
                <Card key={team.id} goldAccent>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={team.status === 'CONFIRMED' ? 'champagne' : 'gold'}>{team.status}</Badge>
                      <span className="font-mono text-xs text-[#F5B041]">
                        {team.memberCount} / {team.maxTeamSize} (min {team.minTeamSize})
                      </span>
                    </div>
                    <CardTitle className="pt-1">{team.teamName}</CardTitle>
                    <CardDescription>
                      Invite Code: <span className="font-mono text-[#F5B041]">{team.teamCode}</span>
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-1.5 text-xs">
                      {(team.members || []).map((m) => (
                        <li key={m.userId} className="flex items-center justify-between text-[#B8B8B8]">
                          <span className="text-[#FFFFFF]">
                            {m.fullName} ({m.studentId})
                          </span>
                          <Badge variant="outline">{m.memberRole}</Badge>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                  <CardFooter className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={CheckCircle2}
                      onClick={() => handleStatus(team.id, 'CONFIRMED')}
                    >
                      Confirm Team
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={XCircle}
                      onClick={() => handleStatus(team.id, 'CANCELLED')}
                    >
                      Cancel Team
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
