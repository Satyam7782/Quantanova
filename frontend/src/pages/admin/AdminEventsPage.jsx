import { Calendar, CheckSquare, Download, Edit3, Plus, Search, Users, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  ConfirmDialog,
  ErrorState,
  FileUploadButton,
  FormField,
  Input,
  LoadingState,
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

const EVENT_STATUS_OPTIONS = [
  { value: '', label: 'All Event Statuses' },
  { value: 'UPCOMING', label: 'Upcoming' },
  { value: 'ONGOING', label: 'Ongoing' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'DRAFT', label: 'Draft' },
];

const REG_MODE_OPTIONS = [
  { value: '', label: 'All Types' },
  { value: 'false', label: 'Individual Events' },
  { value: 'true', label: 'Team Events' },
];

function toLocalDateTimeInput(isoValue) {
  if (!isoValue) return '';
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function emptyEventForm() {
  const start = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
  const deadline = new Date(start.getTime() - 24 * 60 * 60 * 1000);
  return {
    title: '',
    slug: '',
    posterUrl: '',
    description: '',
    eventDatetime: toLocalDateTimeInput(start.toISOString()),
    eventEndDatetime: toLocalDateTimeInput(end.toISOString()),
    registrationDeadline: toLocalDateTimeInput(deadline.toISOString()),
    venue: '',
    eligibility: 'Open to all MRU students',
    seatLimit: '60',
    allowTeamRegistration: false,
    minTeamSize: '6',
    maxTeamSize: '7',
    cancellationAllowed: true,
    cancellationCutoffHours: '24',
    eventStatus: 'UPCOMING',
    registrationStatus: 'OPEN',
  };
}

export function AdminEventsPage() {
  usePageMeta({
    title: 'Events & Attendance Management',
    description: 'Create and update club events, enforce 50–60 seat limits, manage participant rosters, mark attendance, and export CSV reports.',
  });

  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [events, setEvents] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [teamFilter, setTeamFilter] = useState('');

  // Event Create / Edit Modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [eventForm, setEventForm] = useState(emptyEventForm);
  const [formErrors, setFormErrors] = useState({});
  const [savingEvent, setSavingEvent] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);

  // Participants & Attendance Modal
  const [rosterEvent, setRosterEvent] = useState(null);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [participants, setParticipants] = useState([]);
  const [report, setReport] = useState(null);
  const [participantFilter, setParticipantFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [busyRoster, setBusyRoster] = useState(false);

  async function loadEvents(targetPage = page) {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.listEvents({
        page: targetPage - 1,
        size: 10,
        status: statusFilter,
        teamOnly: teamFilter,
        q: query,
      });
      const data = res?.data;
      setEvents(data?.content || []);
      setTotalPages(Math.max(1, data?.totalPages || 1));
    } catch (err) {
      setError(err?.message || 'Unable to load events.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEvents(page);
  }, [page, statusFilter, teamFilter, query]);

  function openCreateModal() {
    setEditingId(null);
    setEventForm(emptyEventForm());
    setFormErrors({});
    setEditorOpen(true);
  }

  function openEditModal(evt) {
    setEditingId(evt.id);
    setEventForm({
      title: evt.title || '',
      slug: evt.slug || '',
      posterUrl: evt.posterUrl || '',
      description: evt.description || '',
      eventDatetime: toLocalDateTimeInput(evt.eventDatetime),
      eventEndDatetime: toLocalDateTimeInput(evt.eventEndDatetime),
      registrationDeadline: toLocalDateTimeInput(evt.registrationDeadline),
      venue: evt.venue || '',
      eligibility: evt.eligibility || '',
      seatLimit: String(evt.seatLimit ?? 60),
      allowTeamRegistration: Boolean(evt.allowTeamRegistration),
      minTeamSize: String(evt.allowTeamRegistration ? evt.minTeamSize : 6),
      maxTeamSize: String(evt.allowTeamRegistration ? evt.maxTeamSize : 7),
      cancellationAllowed: Boolean(evt.cancellationAllowed),
      cancellationCutoffHours: String(evt.cancellationCutoffHours ?? 24),
      eventStatus: evt.eventStatus || 'UPCOMING',
      registrationStatus: evt.registrationStatus || 'OPEN',
    });
    setFormErrors({});
    setEditorOpen(true);
  }

  async function handleSaveEvent(e) {
    e.preventDefault();
    const errs = {};
    if (!eventForm.title.trim()) errs.title = 'Event name is required.';
    if (!eventForm.description.trim()) errs.description = 'Description is required.';
    if (!eventForm.venue.trim()) errs.venue = 'Venue is required.';
    if (!eventForm.eligibility.trim()) errs.eligibility = 'Eligibility is required.';
    if (!eventForm.eventDatetime) errs.eventDatetime = 'Start date and time are required.';
    if (!eventForm.registrationDeadline) errs.registrationDeadline = 'Deadline is required.';
    const startMs = new Date(eventForm.eventDatetime).getTime();
    const endMs = eventForm.eventEndDatetime ? new Date(eventForm.eventEndDatetime).getTime() : null;
    const deadlineMs = new Date(eventForm.registrationDeadline).getTime();
    if (deadlineMs > startMs) errs.registrationDeadline = 'Deadline must be before event start time.';
    if (endMs && endMs <= startMs) errs.eventEndDatetime = 'End time must be after start time.';
    const seats = Number(eventForm.seatLimit);
    if (!seats || seats < 1 || seats > 500) errs.seatLimit = 'Seat limit must be between 1 and 500.';
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const payload = {
      title: eventForm.title.trim(),
      slug: eventForm.slug.trim() || null,
      posterUrl: eventForm.posterUrl.trim() || null,
      description: eventForm.description.trim(),
      eventDatetime: new Date(eventForm.eventDatetime).toISOString(),
      eventEndDatetime: eventForm.eventEndDatetime ? new Date(eventForm.eventEndDatetime).toISOString() : null,
      registrationDeadline: new Date(eventForm.registrationDeadline).toISOString(),
      venue: eventForm.venue.trim(),
      eligibility: eventForm.eligibility.trim(),
      seatLimit: seats,
      allowTeamRegistration: eventForm.allowTeamRegistration,
      minTeamSize: eventForm.allowTeamRegistration ? Number(eventForm.minTeamSize) || 6 : 1,
      maxTeamSize: eventForm.allowTeamRegistration ? Number(eventForm.maxTeamSize) || 7 : 1,
      cancellationAllowed: eventForm.cancellationAllowed,
      cancellationCutoffHours: Number(eventForm.cancellationCutoffHours) || 0,
      eventStatus: eventForm.eventStatus,
      registrationStatus: eventForm.registrationStatus,
    };

    setSavingEvent(true);
    try {
      if (editingId) {
        await adminService.updateEvent(editingId, payload);
        addToast({ title: 'Event Updated', message: 'Changes saved to quantanova_db.', tone: 'success' });
      } else {
        await adminService.createEvent(payload);
        addToast({ title: 'Event Created', message: 'Event published to database.', tone: 'success' });
      }
      setEditorOpen(false);
      await loadEvents(page);
    } catch (err) {
      addToast({ title: 'Save Failed', message: err?.message || 'Unable to save event.', tone: 'warning' });
    } finally {
      setSavingEvent(false);
    }
  }

  async function confirmCancelEvent() {
    if (!cancelTarget) return;
    setSavingEvent(true);
    try {
      await adminService.cancelEvent(cancelTarget.id);
      addToast({ title: 'Event Cancelled', message: `${cancelTarget.title} marked CANCELLED.`, tone: 'info' });
      setCancelTarget(null);
      await loadEvents(page);
    } catch (err) {
      addToast({ title: 'Cancel Failed', message: err?.message || 'Unable to cancel event.', tone: 'warning' });
    } finally {
      setSavingEvent(false);
    }
  }

  async function openParticipants(evt) {
    setRosterEvent(evt);
    setRosterLoading(true);
    setSelectedIds([]);
    setParticipantFilter('');
    try {
      const [partRes, repRes] = await Promise.all([
        adminService.getEventParticipants(evt.id),
        adminService.getAttendanceReport(evt.id),
      ]);
      setParticipants(partRes?.data || []);
      setReport(repRes?.data || null);
    } catch (err) {
      addToast({ title: 'Roster Unavailable', message: err?.message || 'Unable to load participants.', tone: 'warning' });
      setRosterEvent(null);
    } finally {
      setRosterLoading(false);
    }
  }

  async function refreshRoster() {
    if (!rosterEvent) return;
    const [partRes, repRes] = await Promise.all([
      adminService.getEventParticipants(rosterEvent.id),
      adminService.getAttendanceReport(rosterEvent.id),
    ]);
    setParticipants(partRes?.data || []);
    setReport(repRes?.data || null);
  }

  async function handleMarkAttendance(registrationId, status) {
    setBusyRoster(true);
    try {
      await adminService.updateAttendance(registrationId, status);
      addToast({ title: 'Attendance Updated', message: `Marked as ${status}.`, tone: 'success' });
      await refreshRoster();
    } catch (err) {
      addToast({ title: 'Attendance Failed', message: err?.message || 'Unable to mark attendance.', tone: 'warning' });
    } finally {
      setBusyRoster(false);
    }
  }

  async function handleBulkAttendance(status) {
    if (!rosterEvent || !selectedIds.length) return;
    setBusyRoster(true);
    try {
      await adminService.updateAttendanceBulk(rosterEvent.id, selectedIds, status);
      addToast({
        title: 'Bulk Attendance Updated',
        message: `${selectedIds.length} participant(s) marked ${status}.`,
        tone: 'success',
      });
      setSelectedIds([]);
      await refreshRoster();
    } catch (err) {
      addToast({ title: 'Bulk Update Failed', message: err?.message || 'Unable to mark attendance.', tone: 'warning' });
    } finally {
      setBusyRoster(false);
    }
  }

  async function handleExportParticipants() {
    if (!rosterEvent) return;
    setBusyRoster(true);
    try {
      await adminService.exportEventParticipantsCsv(rosterEvent.id);
      addToast({ title: 'Export Complete', message: 'Participant CSV downloaded.', tone: 'success' });
    } catch (err) {
      addToast({ title: 'Export Failed', message: err?.message || 'Unable to export CSV.', tone: 'warning' });
    } finally {
      setBusyRoster(false);
    }
  }

  const columns = [
    {
      key: 'title',
      header: 'Event',
      render: (row) => (
        <div>
          <span className="block font-medium text-[#FFFFFF]">{row.title}</span>
          <span className="block text-xs text-[#B8B8B8]">
            {new Date(row.eventDatetime).toLocaleString()} · {row.venue}
          </span>
        </div>
      ),
    },
    {
      key: 'capacity',
      header: 'Seats',
      render: (row) => (
        <span className="font-mono text-xs text-[#F5B041]">
          {row.registeredCount} / {row.seatLimit}
        </span>
      ),
    },
    {
      key: 'type',
      header: 'Registration',
      render: (row) => (
        <Badge variant="outline">
          {row.allowTeamRegistration ? `Team (${row.minTeamSize}–${row.maxTeamSize})` : 'Individual'}
        </Badge>
      ),
    },
    {
      key: 'statuses',
      header: 'Status',
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          <Badge variant="gold">{row.eventStatus}</Badge>
          <Badge variant={row.registrationStatus === 'OPEN' ? 'champagne' : 'outline'}>
            {row.registrationStatus}
          </Badge>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Operations',
      render: (row) => (
        <div className="flex flex-wrap gap-1.5">
          <Button variant="outline" size="sm" leftIcon={Users} onClick={() => openParticipants(row)}>
            Roster &amp; Attendance
          </Button>
          <Button variant="ghost" size="sm" leftIcon={Edit3} onClick={() => openEditModal(row)}>
            Edit
          </Button>
          {row.eventStatus !== 'CANCELLED' && (
            <Button variant="ghost" size="sm" leftIcon={XCircle} onClick={() => setCancelTarget(row)}>
              Cancel
            </Button>
          )}
        </div>
      ),
    },
  ];

  const visibleParticipants = participants.filter((p) => {
    const term = participantFilter.trim().toLowerCase();
    if (!term) return true;
    return (
      p.participantName.toLowerCase().includes(term) ||
      (p.studentId || '').toLowerCase().includes(term) ||
      p.email.toLowerCase().includes(term) ||
      (p.teamName || '').toLowerCase().includes(term)
    );
  });

  const activeVisibleIds = visibleParticipants.filter((p) => p.status === 'REGISTERED').map((p) => p.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <SectionHeading
          as="h1"
          eyebrow="Event Lifecycle"
          title="Events &amp; Attendance Management"
          subtitle="Create events with capacity controls (50–60+ seats), inspect participant rosters, mark attendance, and export CSV reports."
        />
        <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreateModal}>
          Create Event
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
              aria-label="Search events"
              placeholder="Search events by title or venue..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <Button type="submit" variant="outline" size="sm" leftIcon={Search}>
              Search
            </Button>
          </div>
          <Select
            aria-label="Filter by event status"
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            options={EVENT_STATUS_OPTIONS}
            placeholder={null}
          />
          <Select
            aria-label="Filter by registration type"
            value={teamFilter}
            onChange={(e) => {
              setPage(1);
              setTeamFilter(e.target.value);
            }}
            options={REG_MODE_OPTIONS}
            placeholder={null}
          />
        </form>
      </Card>

      {error ? (
        <ErrorState title="Events Unavailable" message={error} onRetry={() => loadEvents(page)} />
      ) : (
        <Table
          columns={columns}
          data={events}
          loading={loading}
          caption="Club events management table"
          emptyTitle="No Events Found"
          emptyDescription="Create an official event to open student registrations."
        />
      )}

      <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />

      {/* Create / Edit Event Modal */}
      <Modal
        isOpen={editorOpen}
        onClose={() => setEditorOpen(false)}
        size="lg"
        title={editingId ? 'Edit Event Configuration' : 'Create Official Club Event'}
        description="Configure event timing, capacity limits, team size rules (6–7 for team events), and cancellation cutoffs."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setEditorOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="admin-event-form" variant="primary" size="sm" loading={savingEvent} leftIcon={Calendar}>
              {editingId ? 'Save Changes' : 'Publish Event'}
            </Button>
          </>
        }
      >
        <form id="admin-event-form" onSubmit={handleSaveEvent} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Event Name" required error={formErrors.title} className="sm:col-span-2">
            <Input
              value={eventForm.title}
              onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
              placeholder="e.g. Quantum Algorithms Hackathon 2026"
            />
          </FormField>

          <FormField label="Event Poster (URL or Upload)" helperText="Optional image path, URL, or JPG/PNG/WebP upload (max 100 MB)" className="sm:col-span-2">
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                value={eventForm.posterUrl}
                onChange={(e) => setEventForm({ ...eventForm, posterUrl: e.target.value })}
                placeholder="https://... or /api/v1/uploads/files/posters/..."
              />
              <FileUploadButton
                folder="posters"
                accept="image/png,image/jpeg,image/webp"
                label="Upload Poster"
                onUploaded={(file) => setEventForm((prev) => ({ ...prev, posterUrl: file.url }))}
              />
            </div>
          </FormField>

          <FormField label="URL Slug" helperText="Auto-generated if blank">
            <Input
              value={eventForm.slug}
              onChange={(e) => setEventForm({ ...eventForm, slug: e.target.value })}
              placeholder="quantum-hackathon-2026"
            />
          </FormField>

          <FormField label="Description" required error={formErrors.description} className="sm:col-span-2">
            <Textarea
              rows={3}
              value={eventForm.description}
              onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
            />
          </FormField>

          <FormField label="Start Date & Time" required error={formErrors.eventDatetime}>
            <Input
              type="datetime-local"
              value={eventForm.eventDatetime}
              onChange={(e) => setEventForm({ ...eventForm, eventDatetime: e.target.value })}
            />
          </FormField>

          <FormField label="End Date & Time" error={formErrors.eventEndDatetime}>
            <Input
              type="datetime-local"
              value={eventForm.eventEndDatetime}
              onChange={(e) => setEventForm({ ...eventForm, eventEndDatetime: e.target.value })}
            />
          </FormField>

          <FormField label="Registration Deadline" required error={formErrors.registrationDeadline}>
            <Input
              type="datetime-local"
              value={eventForm.registrationDeadline}
              onChange={(e) => setEventForm({ ...eventForm, registrationDeadline: e.target.value })}
            />
          </FormField>

          <FormField label="Seat Limit (e.g. 50–60)" required error={formErrors.seatLimit}>
            <Input
              type="number"
              min={1}
              max={500}
              value={eventForm.seatLimit}
              onChange={(e) => setEventForm({ ...eventForm, seatLimit: e.target.value })}
            />
          </FormField>

          <FormField label="Venue" required error={formErrors.venue}>
            <Input
              value={eventForm.venue}
              onChange={(e) => setEventForm({ ...eventForm, venue: e.target.value })}
              placeholder="MRU Quantum Research Lab / Auditorium"
            />
          </FormField>

          <FormField label="Eligibility" required error={formErrors.eligibility}>
            <Input
              value={eventForm.eligibility}
              onChange={(e) => setEventForm({ ...eventForm, eligibility: e.target.value })}
            />
          </FormField>

          <div className="sm:col-span-2 rounded-lg border border-[#D4AF37]/25 bg-[#000000] p-4 space-y-3">
            <Checkbox
              label="Enable Team Registration (6–7 participants recommended for team events)"
              checked={eventForm.allowTeamRegistration}
              onChange={(e) => setEventForm({ ...eventForm, allowTeamRegistration: e.target.checked })}
            />
            {eventForm.allowTeamRegistration && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <FormField label="Min Team Size">
                  <Input
                    type="number"
                    min={1}
                    max={10}
                    value={eventForm.minTeamSize}
                    onChange={(e) => setEventForm({ ...eventForm, minTeamSize: e.target.value })}
                  />
                </FormField>
                <FormField label="Max Team Size">
                  <Input
                    type="number"
                    min={1}
                    max={10}
                    value={eventForm.maxTeamSize}
                    onChange={(e) => setEventForm({ ...eventForm, maxTeamSize: e.target.value })}
                  />
                </FormField>
              </div>
            )}
          </div>

          <FormField label="Event Status">
            <Select
              value={eventForm.eventStatus}
              onChange={(e) => setEventForm({ ...eventForm, eventStatus: e.target.value })}
              placeholder={null}
              options={[
                { value: 'DRAFT', label: 'DRAFT' },
                { value: 'UPCOMING', label: 'UPCOMING' },
                { value: 'ONGOING', label: 'ONGOING' },
                { value: 'COMPLETED', label: 'COMPLETED' },
                { value: 'CANCELLED', label: 'CANCELLED' },
              ]}
            />
          </FormField>

          <FormField label="Registration Status">
            <Select
              value={eventForm.registrationStatus}
              onChange={(e) => setEventForm({ ...eventForm, registrationStatus: e.target.value })}
              placeholder={null}
              options={[
                { value: 'OPEN', label: 'OPEN' },
                { value: 'CLOSED', label: 'CLOSED' },
                { value: 'FULL', label: 'FULL' },
              ]}
            />
          </FormField>

          <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#D4AF37]/25 bg-[#000000] p-4">
            <Checkbox
              label="Allow student self-cancellation"
              checked={eventForm.cancellationAllowed}
              onChange={(e) => setEventForm({ ...eventForm, cancellationAllowed: e.target.checked })}
            />
            {eventForm.cancellationAllowed && (
              <FormField label="Cutoff Hours Before Event" className="w-48">
                <Input
                  type="number"
                  min={0}
                  max={168}
                  value={eventForm.cancellationCutoffHours}
                  onChange={(e) => setEventForm({ ...eventForm, cancellationCutoffHours: e.target.value })}
                />
              </FormField>
            )}
          </div>
        </form>
      </Modal>

      {/* Participants & Attendance Modal */}
      <Modal
        isOpen={Boolean(rosterEvent)}
        onClose={() => setRosterEvent(null)}
        size="xl"
        title={rosterEvent ? `${rosterEvent.title} — Participants & Attendance` : ''}
        description={rosterEvent ? `Seat Limit: ${rosterEvent.seatLimit} · Venue: ${rosterEvent.venue}` : ''}
        footer={
          <div className="flex flex-wrap items-center justify-between gap-3 w-full">
            <Button variant="outline" size="sm" loading={busyRoster} leftIcon={Download} onClick={handleExportParticipants}>
              Export Participants CSV
            </Button>
            <Button variant="primary" size="sm" onClick={() => setRosterEvent(null)}>
              Done
            </Button>
          </div>
        }
      >
        {rosterLoading ? (
          <LoadingState message="Loading participant roster & attendance report..." />
        ) : (
          <div className="space-y-5">
            {report && (
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 text-center">
                <div className="rounded-lg border border-[#D4AF37]/25 bg-[#000000] p-2.5">
                  <span className="block text-[10px] uppercase text-[#B8B8B8]">Registered</span>
                  <span className="font-mono text-base font-bold text-[#FFFFFF]">{report.activeRegisteredCount}</span>
                </div>
                <div className="rounded-lg border border-[#D4AF37]/25 bg-[#000000] p-2.5">
                  <span className="block text-[10px] uppercase text-[#B8B8B8]">Present</span>
                  <span className="font-mono text-base font-bold text-[#F5B041]">{report.presentCount}</span>
                </div>
                <div className="rounded-lg border border-[#D4AF37]/25 bg-[#000000] p-2.5">
                  <span className="block text-[10px] uppercase text-[#B8B8B8]">Absent</span>
                  <span className="font-mono text-base font-bold text-[#FFFFFF]">{report.absentCount}</span>
                </div>
                <div className="rounded-lg border border-[#D4AF37]/25 bg-[#000000] p-2.5">
                  <span className="block text-[10px] uppercase text-[#B8B8B8]">Pending</span>
                  <span className="font-mono text-base font-bold text-[#B8B8B8]">{report.pendingCount}</span>
                </div>
                <div className="rounded-lg border border-[#D4AF37]/25 bg-[#000000] p-2.5">
                  <span className="block text-[10px] uppercase text-[#B8B8B8]">Cancelled</span>
                  <span className="font-mono text-base font-bold text-[#B8B8B8]">{report.cancelledCount}</span>
                </div>
                <div className="rounded-lg border border-[#D4AF37]/40 bg-[#000000] p-2.5">
                  <span className="block text-[10px] uppercase text-[#D4AF37]">Attendance Rate</span>
                  <span className="font-mono text-base font-bold text-[#F5B041]">{report.attendanceRatePercent}%</span>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <Input
                aria-label="Filter participants"
                placeholder="Filter by participant name, Student ID, or team..."
                value={participantFilter}
                onChange={(e) => setParticipantFilter(e.target.value)}
                className="sm:max-w-xs"
              />
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setSelectedIds((prev) => (prev.length === activeVisibleIds.length ? [] : activeVisibleIds))
                  }
                >
                  {selectedIds.length === activeVisibleIds.length && activeVisibleIds.length > 0
                    ? 'Clear Selection'
                    : 'Select All Active'}
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={!selectedIds.length}
                  loading={busyRoster}
                  leftIcon={CheckSquare}
                  onClick={() => handleBulkAttendance('PRESENT')}
                >
                  Mark Present ({selectedIds.length})
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!selectedIds.length}
                  loading={busyRoster}
                  onClick={() => handleBulkAttendance('ABSENT')}
                >
                  Mark Absent
                </Button>
              </div>
            </div>

            {!visibleParticipants.length ? (
              <p className="text-xs text-[#B8B8B8] py-6 text-center">No participant registrations recorded yet.</p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-[#D4AF37]/25">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#000000] border-b border-[#D4AF37]/25 text-[#D4AF37] uppercase">
                    <tr>
                      <th className="p-3 w-8">Pick</th>
                      <th className="p-3">Participant</th>
                      <th className="p-3">Type / Team</th>
                      <th className="p-3">Reg Status</th>
                      <th className="p-3">Attendance</th>
                      <th className="p-3">Manual Mark</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D4AF37]/20 bg-[#0A0A0A]">
                    {visibleParticipants.map((p) => {
                      const isActive = p.status === 'REGISTERED';
                      const checked = selectedIds.includes(p.id);
                      return (
                        <tr key={p.id}>
                          <td className="p-3">
                            {isActive && (
                              <input
                                type="checkbox"
                                aria-label={`Select ${p.participantName}`}
                                checked={checked}
                                onChange={(e) =>
                                  setSelectedIds((prev) =>
                                    e.target.checked ? [...prev, p.id] : prev.filter((id) => id !== p.id),
                                  )
                                }
                              />
                            )}
                          </td>
                          <td className="p-3">
                            <span className="block font-medium text-[#FFFFFF]">{p.participantName}</span>
                            <span className="block text-[#B8B8B8]">
                              {p.studentId} · {p.email}
                            </span>
                          </td>
                          <td className="p-3 text-[#B8B8B8]">
                            {p.registrationType}
                            {p.teamName ? ` (${p.teamName})` : ''}
                          </td>
                          <td className="p-3">
                            <Badge variant={isActive ? 'champagne' : 'outline'}>{p.status}</Badge>
                          </td>
                          <td className="p-3">
                            <Badge variant={p.attendanceStatus === 'PRESENT' ? 'gold' : 'outline'}>
                              {p.attendanceStatus}
                            </Badge>
                          </td>
                          <td className="p-3">
                            {isActive ? (
                              <div className="flex gap-1">
                                <Button
                                  variant={p.attendanceStatus === 'PRESENT' ? 'primary' : 'outline'}
                                  size="sm"
                                  disabled={busyRoster}
                                  onClick={() => handleMarkAttendance(p.id, 'PRESENT')}
                                >
                                  Present
                                </Button>
                                <Button
                                  variant={p.attendanceStatus === 'ABSENT' ? 'primary' : 'ghost'}
                                  size="sm"
                                  disabled={busyRoster}
                                  onClick={() => handleMarkAttendance(p.id, 'ABSENT')}
                                >
                                  Absent
                                </Button>
                              </div>
                            ) : (
                              <span className="text-[#B8B8B8]">Cancelled</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={confirmCancelEvent}
        title="Cancel & Archive Event"
        description={`Mark "${cancelTarget?.title || ''}" as CANCELLED and close registrations? This action affects active registrants.`}
        confirmLabel="Confirm Cancellation"
        loading={savingEvent}
      />
    </div>
  );
}
