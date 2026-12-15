import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HeaderAccountBar } from '../components/layout/HeaderAccountBar';
import { Navbar } from '../components/layout/Navbar';
import { NotificationBell, canAccessNotificationLink } from '../components/layout/NotificationBell';
import { MediaFrame } from '../components/quantum';
import { RoleBadge } from '../components/ui/RoleBadge';
import { UserAvatar } from '../components/ui/UserAvatar';
import { AuthContext } from '../contexts/AuthContext';
import { NotificationContext } from '../contexts/NotificationContext';
import { ToastProvider } from '../contexts/ToastContext';
import { AdminLayout } from '../layouts/AdminLayout';
import { StudentLayout } from '../layouts/StudentLayout';
import { PortalProfilePage } from '../pages/portal/PortalProfilePage';
import { studentService } from '../services/studentService';

afterEach(() => {
  vi.restoreAllMocks();
});

const ALL_ROLES = [
  'SUPER_ADMIN',
  'PRESIDENT',
  'VICE_PRESIDENT',
  'TECHNICAL_ADMIN',
  'EVENT_ADMIN',
  'MEDIA_ADMIN',
  'MEMBER',
  'STUDENT',
];

function renderWithProviders(
  ui,
  {
    user = {
      id: 7,
      fullName: 'Satyam Kumar',
      email: 'satyam@mru.edu.in',
      studentId: 'MRU2026',
      department: 'CSE',
      academicYear: '3rd Year',
      phone: '9999988888',
      role: 'SUPER_ADMIN',
      avatarUrl: null,
    },
    isAuthenticated = Boolean(user),
    notifications = [],
    unreadCount = 0,
    filter = 'ALL',
    markAsRead = vi.fn().mockResolvedValue({}),
    markAllAsRead = vi.fn().mockResolvedValue({}),
    refreshNotifications = vi.fn().mockResolvedValue([]),
    setFilter = vi.fn(),
    refreshProfile = vi.fn().mockResolvedValue(user),
    logout = vi.fn().mockResolvedValue(undefined),
    route = '/',
  } = {},
) {
  const adminRoles = new Set([
    'SUPER_ADMIN',
    'PRESIDENT',
    'VICE_PRESIDENT',
    'TECHNICAL_ADMIN',
    'EVENT_ADMIN',
    'MEDIA_ADMIN',
  ]);
  const authValue = {
    user,
    accessToken: isAuthenticated ? 'test-jwt' : null,
    isAuthenticated,
    isAdmin: Boolean(user && adminRoles.has(user.role)),
    initialized: true,
    loading: false,
    logout,
    refreshProfile,
    setSession: vi.fn(),
  };
  const notifValue = {
    notifications,
    unreadCount,
    filter,
    setFilter,
    loading: false,
    error: '',
    refreshUnreadCount: vi.fn().mockResolvedValue(unreadCount),
    refreshNotifications,
    markAsRead,
    markAllAsRead,
  };

  return {
    ...render(
      <ToastProvider>
        <AuthContext.Provider value={authValue}>
          <NotificationContext.Provider value={notifValue}>
            <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
          </NotificationContext.Provider>
        </AuthContext.Provider>
      </ToastProvider>,
    ),
    authValue,
    notifValue,
  };
}

describe('Header User Profile, My Profile Sidebar & Notification Center', () => {
  it('renders user full name, blue role badge, and avatar or initials fallback across all 8 roles', () => {
    for (const role of ALL_ROLES) {
      const { unmount } = renderWithProviders(<HeaderAccountBar />, {
        user: {
          id: 1,
          fullName: 'Satyam Kumar',
          role,
          avatarUrl: null,
        },
      });
      expect(screen.getByText('Satyam Kumar')).toBeInTheDocument();
      const badge = screen.getByText(role);
      expect(badge).toBeInTheDocument();
      expect(badge.className).toContain('text-[#93C5FD]');
      expect(screen.getByText('SK')).toBeInTheDocument();
      unmount();
    }
  });

  it('falls back to initials cleanly when profile avatar image fails to load', () => {
    render(
      <UserAvatar
        fullName="Aarav Verma"
        avatarUrl="/api/v1/uploads/files/avatars/missing.png"
      />,
    );
    const img = screen.getByRole('img', { name: 'Aarav Verma profile photo' });
    fireEvent.error(img);
    expect(screen.getByText('AV')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('hides NotificationBell and profile header controls from anonymous visitors in Navbar', () => {
    renderWithProviders(<Navbar />, { user: null, isAuthenticated: false });
    expect(screen.queryByRole('button', { name: /Notifications/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Sign In/i })).toBeInTheDocument();
  });

  it('formats unread badge cleanly for 0 (hidden), 1-9, and 9+ (>9) and handles Notification Center actions', async () => {
    const emptyRender = renderWithProviders(<NotificationBell />, { unreadCount: 0 });
    expect(screen.queryByTestId('notification-unread-badge')).not.toBeInTheDocument();
    emptyRender.unmount();

    const nineRender = renderWithProviders(<NotificationBell />, { unreadCount: 5 });
    expect(screen.getByTestId('notification-unread-badge')).toHaveTextContent('5');
    nineRender.unmount();

    const markAsRead = vi.fn().mockResolvedValue({ read: true });
    const markAllAsRead = vi.fn().mockResolvedValue({ markedCount: 2 });
    const refreshNotifications = vi.fn().mockResolvedValue([]);
    const setFilter = vi.fn();

    renderWithProviders(
      <Routes>
        <Route path="/" element={<NotificationBell />} />
        <Route path="/events" element={<div>Events Destination</div>} />
      </Routes>,
      {
        unreadCount: 12,
        notifications: [
          {
            id: 101,
            category: 'EVENT',
            title: 'Quantum Hackathon',
            message: 'Team registration closes tomorrow.',
            linkPath: '/events',
            read: false,
            createdAt: '2026-12-16T08:30:00Z',
          },
          {
            id: 102,
            category: 'ADMINISTRATIVE',
            title: 'Audit Policy Updated',
            message: 'Security guidelines refreshed.',
            linkPath: '/admin/settings',
            read: true,
            createdAt: '2026-12-15T12:00:00Z',
          },
        ],
        markAsRead,
        markAllAsRead,
        refreshNotifications,
        setFilter,
      },
    );

    expect(screen.getByTestId('notification-unread-badge')).toHaveTextContent('9+');

    fireEvent.click(screen.getByRole('button', { name: /Notifications/i }));
    expect(await screen.findByRole('dialog', { name: 'Notification Center' })).toBeInTheDocument();
    expect(screen.getByText('Quantum Hackathon')).toBeInTheDocument();
    expect(screen.getByText('Team registration closes tomorrow.')).toBeInTheDocument();

    // Filter tabs work
    fireEvent.click(screen.getByRole('tab', { name: /Unread/i }));
    expect(setFilter).toHaveBeenCalledWith('UNREAD');
    expect(refreshNotifications).toHaveBeenCalledWith('UNREAD');

    // Mark single item as read
    fireEvent.click(screen.getByRole('button', { name: 'Mark Quantum Hackathon as read' }));
    await waitFor(() => expect(markAsRead).toHaveBeenCalledWith(101));

    // Mark all as read
    fireEvent.click(screen.getByRole('button', { name: /Mark All as Read/i }));
    await waitFor(() => expect(markAllAsRead).toHaveBeenCalledTimes(1));
  });

  it('prevents non-authorized roles from navigating via restricted admin notification links', () => {
    expect(canAccessNotificationLink({ role: 'STUDENT' }, '/admin/settings')).toBe(false);
    expect(canAccessNotificationLink({ role: 'PRESIDENT' }, '/admin/settings')).toBe(false);
    expect(canAccessNotificationLink({ role: 'PRESIDENT' }, '/admin/applications')).toBe(true);
    expect(canAccessNotificationLink({ role: 'SUPER_ADMIN' }, '/admin/settings')).toBe(true);
    expect(canAccessNotificationLink({ role: 'STUDENT' }, '/portal/events')).toBe(true);
    expect(canAccessNotificationLink({ role: 'STUDENT' }, 'https://evil.example')).toBe(false);
  });

  it('shows My Profile in AdminLayout and StudentLayout sidebars across all 8 roles with active route state', () => {
    const adminRoles = ALL_ROLES.filter((r) => !['STUDENT', 'MEMBER'].includes(r));
    for (const role of adminRoles) {
      const { unmount } = renderWithProviders(
        <AdminLayout roleLabel={role}>
          <div>Admin Page</div>
        </AdminLayout>,
        {
          user: { id: 10, fullName: 'Leader User', role, avatarUrl: null },
          route: '/admin/profile',
        },
      );
      const profileLinks = screen.getAllByRole('link', { name: 'My Profile' });
      expect(profileLinks[0]).toHaveAttribute('href', '/admin/profile');
      expect(profileLinks[0].className).toContain('bg-[#D4AF37]/15');

      // Mobile drawer also shows My Profile
      fireEvent.click(screen.getByRole('button', { name: /Open admin menu/i }));
      expect(screen.getAllByRole('link', { name: 'My Profile' }).length).toBeGreaterThanOrEqual(2);
      unmount();
    }

    for (const role of ['STUDENT', 'MEMBER']) {
      const { unmount } = renderWithProviders(
        <StudentLayout>
          <div>Student Page</div>
        </StudentLayout>,
        {
          user: { id: 20, fullName: 'Campus Member', role, avatarUrl: null },
          route: '/portal/profile',
        },
      );
      const profileLink = screen.getByRole('link', { name: 'My Profile' });
      expect(profileLink).toHaveAttribute('href', '/portal/profile');
      expect(profileLink.className).toContain('bg-[#D4AF37]/15');
      unmount();
    }
  });

  it('supports Edit Profile, Cancel, Avatar Upload, Save Changes, and AuthContext refresh on PortalProfilePage', async () => {
    const initialProfile = {
      id: 7,
      fullName: 'Satyam Kumar',
      email: 'satyam@mru.edu.in',
      studentId: 'MRU2026',
      department: 'CSE',
      academicYear: '3rd Year',
      phone: '9999988888',
      role: 'PRESIDENT',
      active: true,
      avatarUrl: null,
    };
    const updatedProfile = {
      ...initialProfile,
      fullName: 'Satyam K. Updated',
      department: 'Quantum Computing',
      avatarUrl: '/api/v1/uploads/files/avatars/11111111-2222-3333-4444-555555555555.png',
    };

    vi.spyOn(studentService, 'getProfile').mockResolvedValue({ data: initialProfile });
    vi.spyOn(studentService, 'uploadAvatar').mockResolvedValue({
      data: { url: updatedProfile.avatarUrl },
    });
    const updateSpy = vi.spyOn(studentService, 'updateProfile').mockResolvedValue({
      data: updatedProfile,
    });

    const { authValue } = renderWithProviders(<PortalProfilePage />, {
      user: initialProfile,
    });

    expect(await screen.findByDisplayValue('satyam@mru.edu.in')).toBeDisabled();
    expect(screen.getByDisplayValue('PRESIDENT')).toBeDisabled();

    // Enter edit mode, modify & cancel -> reverts
    fireEvent.click(screen.getByRole('button', { name: /Edit Profile/i }));
    const nameInput = screen.getByDisplayValue('Satyam Kumar');
    fireEvent.change(nameInput, { target: { value: 'Temporary Name' } });
    fireEvent.click(screen.getByRole('button', { name: /Cancel/i }));
    expect(screen.getByDisplayValue('Satyam Kumar')).toBeDisabled();

    // Enter edit mode again, upload avatar, edit name & department, and save
    fireEvent.click(screen.getByRole('button', { name: /Edit Profile/i }));
    const fileInput = screen.getByLabelText('Upload profile photo');
    const mockFile = new File(['png-bytes'], 'avatar.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [mockFile] } });
    await waitFor(() => expect(studentService.uploadAvatar).toHaveBeenCalledWith(mockFile));

    fireEvent.change(screen.getByDisplayValue('Satyam Kumar'), { target: { value: 'Satyam K. Updated' } });
    fireEvent.change(screen.getByDisplayValue('CSE'), { target: { value: 'Quantum Computing' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));

    await waitFor(() =>
      expect(updateSpy).toHaveBeenCalledWith({
        fullName: 'Satyam K. Updated',
        department: 'Quantum Computing',
        academicYear: '3rd Year',
        phone: '9999988888',
        avatarUrl: updatedProfile.avatarUrl,
      }),
    );
    expect(authValue.refreshProfile).toHaveBeenCalledTimes(1);
    expect(await screen.findByDisplayValue('Satyam K. Updated')).toBeDisabled();
  });

  it('navigates legacy and updated announcement notifications to /portal instead of 404', async () => {
    const markAsRead = vi.fn().mockResolvedValue({ read: true });
    renderWithProviders(
      <Routes>
        <Route path="/" element={<NotificationBell />} />
        <Route path="/portal" element={<div>Portal Recent Announcements View</div>} />
      </Routes>,
      {
        unreadCount: 1,
        notifications: [
          {
            id: 501,
            category: 'ANNOUNCEMENT',
            title: 'Club Townhall',
            message: 'Important announcement details.',
            linkPath: '/announcements',
            read: false,
            createdAt: '2026-12-16T09:00:00Z',
          },
        ],
        markAsRead,
      },
    );

    fireEvent.click(screen.getByRole('button', { name: /Notifications/i }));
    const itemHeading = await screen.findByText('Club Townhall');
    fireEvent.click(itemHeading);
    await waitFor(() => expect(markAsRead).toHaveBeenCalledWith(501));
    expect(await screen.findByText('Portal Recent Announcements View')).toBeInTheDocument();
  });

  it('MediaFrame sets resolved src immediately while showing loading overlay and reveals on load', () => {
    render(
      <MediaFrame
        src="/api/v1/uploads/files/committee/c7597ee6-2e5b-4c60-8f0f-38266b2a4448.png"
        alt="Satyam Jaiswal"
        ratio="4/5"
        fit="contain"
        loading="eager"
      />,
    );

    expect(screen.getByText('Loading media...')).toBeInTheDocument();
    const img = screen.getByRole('img', { name: 'Satyam Jaiswal' });
    expect(img).toHaveAttribute(
      'src',
      expect.stringContaining('/api/v1/uploads/files/committee/c7597ee6-2e5b-4c60-8f0f-38266b2a4448.png'),
    );
    expect(img.className).toContain('opacity-0');

    fireEvent.load(img);
    expect(img.className).toContain('opacity-100');
    expect(screen.queryByText('Loading media...')).not.toBeInTheDocument();
  });
});
