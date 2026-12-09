import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastViewport } from '../components/ui/ToastViewport';
import { AuthProvider } from '../contexts/AuthContext';
import { ToastProvider } from '../contexts/ToastContext';
import { AppRoutes } from '../routes/AppRoutes';

function renderAs(role, initialEntry) {
  vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
    const target = String(url);
    if (target.includes('/auth/csrf')) return jsonRes({ success: true });
    if (target.includes('/auth/refresh')) {
      return jsonRes({
        success: true,
        data: {
          accessToken: 'admin-jwt',
          user: { id: 1, fullName: `${role} Lead`, email: `${role.toLowerCase()}@mru.edu.in`, role },
        },
      });
    }
    if (target.includes('/admin/dashboard')) {
      return jsonRes({
        success: true,
        data: {
          totalUsers: 80,
          activeMembers: 35,
          pendingApplications: 4,
          approvedApplications: 36,
          rejectedApplications: 3,
          upcomingEvents: 5,
          totalEventRegistrations: 142,
          openContactMessages: 2,
          publishedProjects: 6,
          membershipFeeEnabled: false,
          recentActivities: [
            {
              id: 1,
              actorRole: 'SUPER_ADMIN',
              action: 'ADMIN_LOGIN',
              targetEntity: 'users',
              targetId: '1',
              createdAt: '2026-12-09T10:00:00Z',
            },
          ],
        },
      });
    }
    if (target.includes('/users/admin') && init?.method === 'POST') {
      const body = JSON.parse(init.body);
      return jsonRes({ success: true, data: { id: 99, ...body, active: true } }, 201);
    }
    if (target.includes('/recovery-token') && init?.method === 'POST') {
      return jsonRes({
        success: true,
        data: {
          userId: 1,
          email: 'super@mru.edu.in',
          expiresAt: '2026-12-10T01:00:00Z',
          recoveryToken: 'sample-single-use-assisted-token',
        },
      }, 201);
    }
    if (target.includes('/users')) {
      return jsonRes({
        success: true,
        data: {
          content: [
            { id: 1, fullName: 'Super Admin', email: 'super@mru.edu.in', role: 'SUPER_ADMIN', active: true },
          ],
          totalPages: 1,
        },
      });
    }
    if (target.includes('/admin/settings/official_contact_email') && init?.method === 'PUT') {
      return jsonRes({ success: true, data: { settingKey: 'official_contact_email', settingValue: 'club@mru.edu.in' } });
    }
    if (target.includes('/admin/settings')) {
      return jsonRes({
        success: true,
        data: [
          {
            settingKey: 'official_contact_email',
            settingValue: 'quantanova@mru.edu.in',
            description: 'Official contact email',
          },
        ],
      });
    }
    if (target.includes('/admin/audit-logs')) {
      return jsonRes({
        success: true,
        data: {
          content: [
            {
              id: 500,
              actorUserId: 1,
              actorRole: 'SUPER_ADMIN',
              action: 'PROJECT_PUBLISHED',
              targetEntity: 'projects',
              targetId: '12',
              ipAddress: '127.0.0.1',
              createdAt: '2026-12-09T12:00:00Z',
            },
          ],
          totalPages: 1,
        },
      });
    }
    if (target.includes('/domains')) {
      return jsonRes({ success: true, data: [{ id: 1, name: 'Quantum Computing', slug: 'quantum-computing' }] });
    }
    if (target.includes('/projects/admin')) {
      return jsonRes({
        success: true,
        data: {
          content: [
            {
              id: 12,
              domainId: 1,
              domainName: 'Quantum Computing',
              title: 'VQE Research',
              leadNames: 'Neha',
              tags: 'Qiskit',
              status: 'PROPOSED',
              published: false,
            },
          ],
          totalPages: 1,
        },
      });
    }
    if (target.includes('/committee')) {
      return jsonRes({
        success: true,
        data: [
          {
            id: 5,
            fullName: 'Dr. Faculty',
            designation: 'Faculty Advisor',
            department: 'CSE',
            termYear: '2026-2027',
            active: true,
          },
        ],
      });
    }
    if (target.includes('/announcements/admin')) {
      return jsonRes({
        success: true,
        data: [
          {
            id: 9,
            title: 'Symposium CFP',
            content: 'Call for papers',
            priority: 'HIGH',
            published: true,
            archived: false,
          },
        ],
      });
    }
    if (target.includes('/contact')) {
      return jsonRes({
        success: true,
        data: {
          content: [
            {
              id: 21,
              senderName: 'Partner Lead',
              senderEmail: 'partner@example.org',
              subject: 'Workshop Partnership',
              inquiryType: 'COLLABORATION',
              message: 'Joint quantum seminar enquiry',
              status: 'NEW',
            },
          ],
          totalPages: 1,
        },
      });
    }
    return jsonRes({ success: true, data: { content: [], totalPages: 1 } });
  });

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

function jsonRes(body, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }),
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Phase 7 Complete Admin Dashboard & Content Management', () => {
  it('renders live analytics and recent audit feed on /admin', async () => {
    renderAs('SUPER_ADMIN', '/admin');
    expect(await screen.findByText('142')).toBeInTheDocument();
    expect(screen.getByText('36')).toBeInTheDocument();
    expect(screen.getByText('ADMIN_LOGIN')).toBeInTheDocument();
  });

  it('scopes admin sidebar links cleanly for EVENT_ADMIN vs SUPER_ADMIN', async () => {
    renderAs('EVENT_ADMIN', '/admin');
    expect(await screen.findByRole('link', { name: /Events & Attendance/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Members/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Users & Roles/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Audit Logs/i })).not.toBeInTheDocument();
  });

  it('allows SUPER_ADMIN to provision admin accounts on /admin/users', async () => {
    renderAs('SUPER_ADMIN', '/admin/users');
    expect(await screen.findByText('super@mru.edu.in')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Create Admin Account/i }));
    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'New Event Lead' } });
    fireEvent.change(screen.getByLabelText(/Institutional Email/i), { target: { value: 'lead@mru.edu.in' } });
    fireEvent.change(screen.getByLabelText(/Temporary Password/i), { target: { value: 'StrongPass@99' } });
    fireEvent.click(screen.getByRole('button', { name: /^Create Admin$/i }));

    await waitFor(() => {
      expect(screen.getByText(/Administrator Provisioned/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Recovery Token/i }));
    expect(await screen.findByText('sample-single-use-assisted-token')).toBeInTheDocument();
  });

  it('displays locked institutional branding and updates editable settings on /admin/settings', async () => {
    renderAs('SUPER_ADMIN', '/admin/settings');
    expect(await screen.findByText(/Protected Institutional Branding/i)).toBeInTheDocument();
    expect(screen.getByText('official_contact_email')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Save$/i }));
    await waitFor(() => {
      expect(screen.getByText(/Setting Updated/i)).toBeInTheDocument();
    });
  });

  it('renders projects, committee, announcements, contact inbox, and audit logs', async () => {
    renderAs('SUPER_ADMIN', '/admin/audit-logs');
    expect(await screen.findByText('PROJECT_PUBLISHED')).toBeInTheDocument();

    renderAs('SUPER_ADMIN', '/admin/projects');
    expect(await screen.findByText('VQE Research')).toBeInTheDocument();

    renderAs('SUPER_ADMIN', '/admin/committee');
    expect(await screen.findByText('Dr. Faculty')).toBeInTheDocument();

    renderAs('SUPER_ADMIN', '/admin/announcements');
    expect(await screen.findByText('Symposium CFP')).toBeInTheDocument();

    renderAs('SUPER_ADMIN', '/admin/messages');
    expect(await screen.findByText('Workshop Partnership')).toBeInTheDocument();
  });
});
