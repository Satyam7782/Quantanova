import { Copy, Plus, UserPlus, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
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
  Input,
  LoadingState,
  SectionHeading,
  Select,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useToast } from '../../hooks/useToast';
import { studentService } from '../../services/studentService';

export function PortalTeamsPage() {
  usePageMeta({
    title: 'My Teams',
    description: 'Create or join 6–7 member teams for MRU–QuantaNova team events.',
  });

  const { user } = useAuth();
  const { addToast } = useToast();
  const [searchParams] = useSearchParams();
  const initialEventId = searchParams.get('eventId') || '';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [teams, setTeams] = useState([]);
  const [teamEvents, setTeamEvents] = useState([]);

  const [selectedEventId, setSelectedEventId] = useState(initialEventId);
  const [teamName, setTeamName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [inviteInputs, setInviteInputs] = useState({});
  const [submitting, setSubmitting] = useState(false);

  async function loadTeams() {
    setLoading(true);
    setError('');
    try {
      const [teamsRes, eventsRes] = await Promise.all([
        studentService.getMyTeams(),
        studentService.getEvents(),
      ]);
      setTeams(teamsRes?.data || []);
      const eligible = (eventsRes?.data?.content || []).filter(
        (e) => e.allowTeamRegistration && e.registrationStatus === 'OPEN',
      );
      setTeamEvents(eligible);
      if (eligible.length && !selectedEventId) {
        setSelectedEventId(String(eligible[0].id));
      }
    } catch (err) {
      setError(err?.message || 'Unable to load teams.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTeams();
  }, []);

  async function handleCreateTeam(e) {
    e.preventDefault();
    if (!selectedEventId || teamName.trim().length < 2) {
      addToast({ title: 'Validation', message: 'Select an event and enter a team name.', tone: 'warning' });
      return;
    }
    setSubmitting(true);
    try {
      await studentService.createTeam({ eventId: Number(selectedEventId), teamName: teamName.trim() });
      addToast({ title: 'Team Created', message: 'Share your invite code with teammates.', tone: 'success' });
      setTeamName('');
      await loadTeams();
    } catch (err) {
      addToast({ title: 'Create Failed', message: err?.message || 'Unable to create team.', tone: 'warning' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleJoinTeam(e) {
    e.preventDefault();
    if (!joinCode.trim()) {
      addToast({ title: 'Validation', message: 'Enter a valid team invite code.', tone: 'warning' });
      return;
    }
    setSubmitting(true);
    try {
      await studentService.joinTeam({ teamCode: joinCode.trim() });
      addToast({ title: 'Joined Team', message: 'Your team event registration is active.', tone: 'success' });
      setJoinCode('');
      await loadTeams();
    } catch (err) {
      addToast({ title: 'Join Failed', message: err?.message || 'Unable to join team.', tone: 'warning' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddMember(teamId) {
    const identifier = (inviteInputs[teamId] || '').trim();
    if (!identifier) {
      addToast({ title: 'Validation', message: 'Enter teammate Student ID or University Email.', tone: 'warning' });
      return;
    }
    setSubmitting(true);
    try {
      await studentService.addTeamMember(teamId, identifier);
      addToast({ title: 'Teammate Added', message: 'Participant added and registered under your team.', tone: 'success' });
      setInviteInputs((prev) => ({ ...prev, [teamId]: '' }));
      await loadTeams();
    } catch (err) {
      addToast({ title: 'Add Member Failed', message: err?.message || 'Unable to add teammate.', tone: 'warning' });
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingState message="Loading your event teams..." />;
  if (error) return <ErrorState title="Teams Unavailable" message={error} onRetry={loadTeams} />;

  return (
    <div className="space-y-10">
      <SectionHeading
        as="h1"
        eyebrow="Team Coordination"
        title="My Event Teams"
        subtitle="Form a new squad or join an existing team via invite code for team-based hackathons and buildathons."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <form onSubmit={handleCreateTeam}>
            <CardHeader>
              <CardTitle className="text-base">Create a Team</CardTitle>
              <CardDescription>Generates a unique invite code for teammates to join.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField label="Team-Enabled Event">
                <Select
                  value={selectedEventId}
                  onChange={(e) => setSelectedEventId(e.target.value)}
                  placeholder={teamEvents.length ? null : 'No open team events available'}
                  disabled={!teamEvents.length}
                  options={teamEvents.map((ev) => ({
                    value: String(ev.id),
                    label: `${ev.title} (${ev.minTeamSize}–${ev.maxTeamSize} members)`,
                  }))}
                />
              </FormField>
              <FormField label="Team Name">
                <Input
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="e.g. Quantum Synthesizers"
                  disabled={!teamEvents.length}
                />
              </FormField>
            </CardContent>
            <CardFooter>
              <Button type="submit" variant="primary" size="sm" loading={submitting} disabled={!teamEvents.length} leftIcon={Plus}>
                Create Team
              </Button>
            </CardFooter>
          </form>
        </Card>

        <Card>
          <form onSubmit={handleJoinTeam}>
            <CardHeader>
              <CardTitle className="text-base">Join via Invite Code</CardTitle>
              <CardDescription>Enter the QN-XXXXXX code shared by your team leader.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField label="Team Invite Code">
                <Input
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="QN-XXXXXX"
                />
              </FormField>
            </CardContent>
            <CardFooter>
              <Button type="submit" variant="outline" size="sm" loading={submitting} leftIcon={Users}>
                Join Team
              </Button>
            </CardFooter>
          </form>
        </Card>
      </div>

      <section className="space-y-4">
        <h3 className="font-display text-lg font-semibold text-[#FFFFFF]">Joined Teams</h3>
        {!teams.length ? (
          <EmptyState
            icon={Users}
            title="No Teams Joined"
            description="Create a team or enter an invite code above to participate in team events."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {teams.map((team) => (
              <Card key={team.id} goldAccent>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="gold">{team.status}</Badge>
                    <span className="font-mono text-xs text-[#F5B041]">
                      {team.memberCount}/{team.maxTeamSize} members
                    </span>
                  </div>
                  <CardTitle className="pt-1">{team.teamName}</CardTitle>
                  <CardDescription>{team.eventTitle}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between rounded-lg border border-[#D4AF37]/25 bg-[#000000] px-3 py-2 text-xs">
                    <span className="text-[#B8B8B8]">
                      Invite Code: <strong className="font-mono text-[#F5B041]">{team.teamCode}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(team.teamCode);
                        addToast({ title: 'Copied', message: `Team code ${team.teamCode} copied.`, tone: 'info' });
                      }}
                      className="inline-flex items-center gap-1 text-[#B8B8B8] hover:text-[#FFFFFF]"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy</span>
                    </button>
                  </div>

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

                  <p className="text-[11px] text-[#B8B8B8]">
                    {team.memberCount >= team.minTeamSize
                      ? `Minimum requirement met (${team.minTeamSize}–${team.maxTeamSize} participants).`
                      : `Requires at least ${team.minTeamSize - team.memberCount} more member(s) to confirm team (${team.minTeamSize}–${team.maxTeamSize}).`}
                  </p>

                  {user?.id === team.leaderUserId && team.memberCount < team.maxTeamSize && team.status !== 'CANCELLED' && (
                    <div className="pt-2 border-t border-[#D4AF37]/25 flex gap-2">
                      <Input
                        aria-label={`Add teammate to ${team.teamName}`}
                        placeholder="Student ID or Email"
                        value={inviteInputs[team.id] || ''}
                        onChange={(e) => setInviteInputs((prev) => ({ ...prev, [team.id]: e.target.value }))}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        loading={submitting}
                        leftIcon={UserPlus}
                        onClick={() => handleAddMember(team.id)}
                      >
                        Add
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
