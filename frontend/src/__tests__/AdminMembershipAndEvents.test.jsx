import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastViewport } from '../components/ui/ToastViewport';
import { AuthProvider } from '../contexts/AuthContext';
import { ToastProvider } from '../contexts/ToastContext';
import { AppRoutes } from '../routes/AppRoutes';

function renderAdmin(initialEntry) {
  return render(
    <ToastProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={[initialEntry]}>
          <AppRoutes />
          <ToastViewport />
        </MemoryRouter>
      </AuthProvider>
    </ToastProvider>,
  );
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

function mockAdminAuth(url) {
  const target = String(url);
  if (target.includes('/auth/csrf')) return Promise.resolve(jsonResponse({ success: true }));
  if (target.includes('/auth/refresh')) {
    return Promise.resolve(
      jsonResponse({
        success: true,
        data: {
          accessToken: 'admin-jwt',
          user: {
            id: 10,
            fullName: 'Club President',
            email: 'president@mru.edu.in',
            studentId: 'MRU0001',
            role: 'PRESIDENT',
          },
        },
      }),
    );
  }
  return null;
}

describe('Phase 6 Admin Membership & Event Management', () => {
  it('renders live dashboard statistics on /admin', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const auth = mockAdminAuth(url);
      if (auth) return auth;
      if (String(url).includes('/admin/dashboard')) {
        return Promise.resolve(
          jsonResponse({
            success: true,
            data: {
              totalUsers: 42,
              activeMembers: 18,
              pendingApplications: 5,
              upcomingEvents: 3,
              newContactMessages: 2,
              totalProjects: 4,
              membershipFeeEnabled: false,
            },
          }),
        );
      }
      return Promise.resolve(jsonResponse({ success: true, data: [] }));
    });

    renderAdmin('/admin');
    expect(await screen.findByText('18')).toBeInTheDocument();
    expect(screen.getByText(/Role: PRESIDENT/i)).toBeInTheDocument();
    expect(screen.getByText(/Proposed ₹500 annual membership fee is DISABLED/i)).toBeInTheDocument();
  });

  it('reviews and approves a pending membership application with remarks', async () => {
    let reviewedPayload = null;
    vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
      const auth = mockAdminAuth(url);
      if (auth) return auth;
      const target = String(url);
      if (target.includes('/membership-applications/7/review') && init?.method === 'PATCH') {
        reviewedPayload = JSON.parse(init.body);
        return Promise.resolve(
          jsonResponse({
            success: true,
            data: { id: 7, status: reviewedPayload.decision },
          }),
        );
      }
      if (target.includes('/membership-applications')) {
        return Promise.resolve(
          jsonResponse({
            success: true,
            data: {
              content: [
                {
                  id: 7,
                  fullName: 'Meera Iyer',
                  universityEmail: 'meera@mru.edu.in',
                  studentId: 'MRU2640',
                  department: 'CSE',
                  academicYear: '2nd Year',
                  contactInfo: '+91-9123456789',
                  areasOfInterest: 'Quantum Computing',
                  skills: 'Python, Qiskit',
                  experience: 'Quantum workshop finalist',
                  membershipCategory: 'TECHNICAL',
                  status: 'PENDING',
                },
              ],
              totalPages: 1,
            },
          }),
        );
      }
      return Promise.resolve(jsonResponse({ success: true, data: [] }));
    });

    renderAdmin('/admin/applications');
    expect(await screen.findByText('Meera Iyer')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Inspect/i }));
    expect(await screen.findByText(/Quantum workshop finalist/i)).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/Enter review remarks/i), {
      target: { value: 'Strong technical background' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Approve & Activate/i }));

    await waitFor(() => {
      expect(reviewedPayload).toEqual({
        decision: 'APPROVED',
        reviewNotes: 'Strong technical background',
      });
    });
  });

  it('loads members directory, views full member profile, and updates status', async () => {
    let statusBody = null;
    vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
      const auth = mockAdminAuth(url);
      if (auth) return auth;
      const target = String(url);
      if (target.includes('/members/33/status') && init?.method === 'PATCH') {
        statusBody = JSON.parse(init.body);
        return Promise.resolve(jsonResponse({ success: true, data: { id: 33, status: 'SUSPENDED' } }));
      }
      if (target.includes('/members/33')) {
        return Promise.resolve(
          jsonResponse({
            success: true,
            data: {
              member: {
                id: 33,
                fullName: 'Vikram Singh',
                email: 'vikram@mru.edu.in',
                studentId: 'MRU2655',
                department: 'AI & ML',
                membershipCode: 'QN-2026-0033',
                category: 'RESEARCH',
                status: 'ACTIVE',
                feeRequired: false,
                feePaid: false,
                joinedDate: '2026-12-09',
                validUntil: '2027-12-09',
              },
              academicYear: '3rd Year',
              contactInfo: '+91-9888888888',
              areasOfInterest: 'QML',
              skills: 'PyTorch, PennyLane',
              experience: 'Research paper draft',
              reviewNotes: 'Approved by President',
            },
          }),
        );
      }
      if (target.includes('/members')) {
        return Promise.resolve(
          jsonResponse({
            success: true,
            data: {
              content: [
                {
                  id: 33,
                  fullName: 'Vikram Singh',
                  email: 'vikram@mru.edu.in',
                  studentId: 'MRU2655',
                  department: 'AI & ML',
                  membershipCode: 'QN-2026-0033',
                  category: 'RESEARCH',
                  status: 'ACTIVE',
                },
              ],
              totalPages: 1,
            },
          }),
        );
      }
      return Promise.resolve(jsonResponse({ success: true, data: [] }));
    });

    renderAdmin('/admin/members');
    expect(await screen.findByText('QN-2026-0033')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /View Profile/i }));
    expect(await screen.findByText(/PyTorch, PennyLane/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'SUSPENDED' }));
    await waitFor(() => {
      expect(statusBody).toEqual({ status: 'SUSPENDED' });
    });
  });

  it('creates an event and marks participant attendance inside roster modal', async () => {
    let createdPayload = null;
    let attendanceBody = null;
    vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
      const auth = mockAdminAuth(url);
      if (auth) return auth;
      const target = String(url);
      if (target.includes('/events/admin')) {
        return Promise.resolve(
          jsonResponse({
            success: true,
            data: {
              content: [
                {
                  id: 50,
                  title: 'Quantum Buildathon',
                  slug: 'quantum-buildathon',
                  description: '6-7 team hackathon',
                  eventDatetime: '2026-12-20T09:00:00Z',
                  eventEndDatetime: '2026-12-20T17:00:00Z',
                  venue: 'Main Auditorium',
                  eligibility: 'All MRU Students',
                  registrationDeadline: '2026-12-19T18:00:00Z',
                  seatLimit: 60,
                  registeredCount: 1,
                  seatsRemaining: 59,
                  allowTeamRegistration: true,
                  minTeamSize: 6,
                  maxTeamSize: 7,
                  cancellationAllowed: true,
                  cancellationCutoffHours: 24,
                  registrationStatus: 'OPEN',
                  eventStatus: 'UPCOMING',
                },
              ],
              totalPages: 1,
            },
          }),
        );
      }
      if (target.endsWith('/events') && init?.method === 'POST') {
        createdPayload = JSON.parse(init.body);
        return Promise.resolve(jsonResponse({ success: true, data: { id: 51, ...createdPayload } }, 201));
      }
      if (target.includes('/event-registrations/event/50/report')) {
        return Promise.resolve(
          jsonResponse({
            success: true,
            data: {
              eventId: 50,
              seatLimit: 60,
              activeRegisteredCount: 1,
              cancelledCount: 0,
              presentCount: 0,
              absentCount: 0,
              pendingCount: 1,
              attendanceRatePercent: 0,
            },
          }),
        );
      }
      if (target.includes('/event-registrations/event/50')) {
        return Promise.resolve(
          jsonResponse({
            success: true,
            data: [
              {
                id: 901,
                participantName: 'Rohan Verma',
                studentId: 'MRU2699',
                email: 'rohan@mru.edu.in',
                registrationType: 'TEAM',
                teamName: 'Qubit Six',
                status: 'REGISTERED',
                attendanceStatus: 'PENDING',
              },
            ],
          }),
        );
      }
      if (target.includes('/event-registrations/901/attendance') && init?.method === 'PATCH') {
        attendanceBody = JSON.parse(init.body);
        return Promise.resolve(jsonResponse({ success: true, data: { id: 901, attendanceStatus: 'PRESENT' } }));
      }
      return Promise.resolve(jsonResponse({ success: true, data: [] }));
    });

    renderAdmin('/admin/events');
    expect(await screen.findByText('Quantum Buildathon')).toBeInTheDocument();

    // Open Roster & Attendance and mark Rohan PRESENT
    fireEvent.click(screen.getByRole('button', { name: /Roster & Attendance/i }));
    expect(await screen.findByText('Rohan Verma')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Present$/i }));
    await waitFor(() => {
      expect(attendanceBody).toEqual({ attendanceStatus: 'PRESENT' });
    });
    fireEvent.click(screen.getByRole('button', { name: /^Done$/i }));

    // Create Event
    fireEvent.click(screen.getByRole('button', { name: /Create Event/i }));
    fireEvent.change(screen.getByLabelText(/Event Name/i), { target: { value: 'Qiskit Winter Lab' } });
    fireEvent.change(screen.getByLabelText(/^Description/i), { target: { value: 'Hands-on lab session' } });
    fireEvent.change(screen.getByLabelText(/^Venue/i), { target: { value: 'Room 401' } });
    fireEvent.click(screen.getByRole('button', { name: /Publish Event/i }));

    await waitFor(() => {
      expect(createdPayload?.title).toBe('Qiskit Winter Lab');
      expect(createdPayload?.seatLimit).toBe(60);
    });
  });
});
