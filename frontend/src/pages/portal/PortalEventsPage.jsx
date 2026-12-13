import { Calendar, MapPin, Search, Users } from 'lucide-react';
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
  Input,
  LoadingState,
  Modal,
  SectionHeading,
  Select,
} from '../../components/ui';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useToast } from '../../hooks/useToast';
import { studentService } from '../../services/studentService';

export function PortalEventsPage() {
  usePageMeta({
    title: 'Event Registrations',
    description: 'Explore live MRU–QuantaNova events, register individually, and manage cancellations.',
  });

  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [events, setEvents] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  async function loadEvents() {
    setLoading(true);
    setError('');
    try {
      const [evtRes, regRes] = await Promise.all([
        studentService.getEvents({ status: statusFilter, q: query }),
        studentService.getMyRegistrations(),
      ]);
      setEvents(evtRes?.data?.content || []);
      setRegistrations(regRes?.data || []);
    } catch (err) {
      setError(err?.message || 'Unable to load events.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEvents();
  }, [statusFilter, query]);

  async function handleRegister(eventId) {
    setBusyId(eventId);
    try {
      await studentService.registerIndividual(eventId);
      addToast({ title: 'Registered', message: 'Your seat has been reserved.', tone: 'success' });
      setSelectedEvent(null);
      await loadEvents();
    } catch (err) {
      addToast({ title: 'Registration Error', message: err?.message || 'Unable to register.', tone: 'warning' });
    } finally {
      setBusyId(null);
    }
  }

  async function handleCancel(registrationId) {
    setBusyId(registrationId);
    try {
      await studentService.cancelRegistration(registrationId);
      addToast({ title: 'Registration Cancelled', message: 'Your seat has been released.', tone: 'info' });
      await loadEvents();
    } catch (err) {
      addToast({ title: 'Cancellation Blocked', message: err?.message || 'Unable to cancel.', tone: 'warning' });
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <LoadingState message="Loading live events..." />;
  if (error) return <ErrorState title="Events Unavailable" message={error} onRetry={loadEvents} />;

  const activeByEvent = new Map(
    registrations.filter((r) => r.status === 'REGISTERED').map((r) => [r.eventId, r]),
  );

  return (
    <div className="space-y-10">
      <SectionHeading
        as="h1"
        eyebrow="Portal Events"
        title="Explore &amp; Register for Events"
        subtitle="Real-time seat availability, individual registration, and rule-based cancellations."
      />

      {/* Available Events */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-lg font-semibold text-[#FFFFFF]">Published Events</h3>
          <Button to="/portal/teams" variant="outline" size="sm">
            Team Registrations
          </Button>
        </div>

        <form
          className="grid grid-cols-1 md:grid-cols-3 gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            setQuery(searchInput.trim());
          }}
        >
          <div className="md:col-span-2 flex gap-2">
            <Input
              aria-label="Search portal events"
              placeholder="Search events by title or venue..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <Button type="submit" variant="outline" size="sm" leftIcon={Search}>
              Search
            </Button>
          </div>
          <Select
            aria-label="Filter events by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            placeholder={null}
            options={[
              { value: '', label: 'All Events' },
              { value: 'UPCOMING', label: 'Upcoming' },
              { value: 'ONGOING', label: 'Ongoing' },
              { value: 'COMPLETED', label: 'Completed' },
            ]}
          />
        </form>

        {!events.length ? (
          <EmptyState
            title="No Published Events Yet"
            description="Events created by club administrators will appear here for registration."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {events.map((evt) => {
              const myReg = activeByEvent.get(evt.id);
              return (
                <Card key={evt.id} interactive>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <Badge variant="gold">{evt.eventStatus}</Badge>
                      <Badge variant={evt.registrationStatus === 'OPEN' ? 'champagne' : 'outline'}>
                        {evt.registrationStatus}
                      </Badge>
                    </div>
                    <CardTitle>{evt.title}</CardTitle>
                    <CardDescription>{evt.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs text-[#B8B8B8]">
                    <p className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
                      <span>
                        {new Date(evt.eventDatetime).toLocaleString()}
                        {evt.eventEndDatetime
                          ? ` – ${new Date(evt.eventEndDatetime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                          : ''}
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
                      <span>{evt.venue}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Users className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
                      <span>
                        Seats Remaining: {evt.seatsRemaining} / {evt.seatLimit}
                        {evt.allowTeamRegistration ? ` · Team (${evt.minTeamSize}–${evt.maxTeamSize})` : ' · Individual'}
                      </span>
                    </p>
                  </CardContent>
                  <CardFooter>
                    <Button variant="ghost" size="sm" onClick={() => setSelectedEvent(evt)}>
                      Details
                    </Button>
                    {myReg ? (
                      <Badge variant="champagne">Registered</Badge>
                    ) : evt.allowTeamRegistration ? (
                      <Button to={`/portal/teams?eventId=${evt.id}`} variant="outline" size="sm">
                        Register via Team
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        loading={busyId === evt.id}
                        disabled={evt.registrationStatus !== 'OPEN'}
                        onClick={() => handleRegister(evt.id)}
                      >
                        Register
                      </Button>
                    )}
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Personal Registrations */}
      <section className="space-y-4">
        <h3 className="font-display text-lg font-semibold text-[#FFFFFF]">My Event Registrations</h3>
        {!registrations.length ? (
          <EmptyState
            title="No Registrations Recorded"
            description="Your individual and team event registrations will appear here."
          />
        ) : (
          <div className="space-y-3">
            {registrations.map((reg) => (
              <Card key={reg.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#FFFFFF]">{reg.eventTitle}</span>
                    <Badge variant="gold">{reg.status}</Badge>
                    <Badge variant="outline">Attendance: {reg.attendanceStatus}</Badge>
                  </div>
                  <p className="text-xs text-[#B8B8B8]">
                    {reg.registrationType}
                    {reg.teamName ? ` · Team: ${reg.teamName}` : ''}
                  </p>
                </div>
                {reg.status === 'REGISTERED' && (
                  <Button
                    variant="outline"
                    size="sm"
                    loading={busyId === reg.id}
                    onClick={() => handleCancel(reg.id)}
                  >
                    Cancel Registration
                  </Button>
                )}
              </Card>
            ))}
          </div>
        )}
      </section>

      <Modal
        isOpen={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        title={selectedEvent?.title || ''}
        description={selectedEvent?.venue || ''}
        footer={
          <Button variant="primary" size="sm" onClick={() => setSelectedEvent(null)}>
            Close
          </Button>
        }
      >
        {selectedEvent && (
          <div className="space-y-3 text-xs text-[#B8B8B8]">
            <p className="text-sm text-[#FFFFFF]">{selectedEvent.description}</p>
            <p>Eligibility: {selectedEvent.eligibility}</p>
            <p>Deadline: {new Date(selectedEvent.registrationDeadline).toLocaleString()}</p>
            <p>
              Cancellation Policy:{' '}
              {selectedEvent.cancellationAllowed
                ? `Allowed up to ${selectedEvent.cancellationCutoffHours}h before start`
                : 'Disabled for this event'}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
