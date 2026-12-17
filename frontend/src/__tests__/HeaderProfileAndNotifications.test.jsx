import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HeaderAccountBar } from '../components/layout/HeaderAccountBar';
import { Navbar } from '../components/layout/Navbar';
import { NotificationBell, canAccessNotificationLink } from '../components/layout/NotificationBell';
import { MediaFrame } from '../components/quantum';
import { RoleBadge } from '../components/ui/RoleBadge';
import { UserAvatar } from '../components/ui/UserAvatar';
import { AuthContext } from '../contexts/AuthContext';
import { NotificationContext, NotificationProvider } from '../contexts/NotificationContext';
import { ToastProvider } from '../contexts/ToastContext';
import { AdminLayout } from '../layouts/AdminLayout';
import { StudentLayout } from '../layouts/StudentLayout';
import { PortalProfilePage } from '../pages/portal/PortalProfilePage';
import { notificationService } from '../services/notificationService';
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
    const markBtn = screen.getByRole('button', { name: 'Mark Club Townhall as read' });
    const navBtn = itemHeading.closest('button');
    expect(navBtn).not.toBeNull();
    expect(navBtn.contains(markBtn)).toBe(false);

    fireEvent.click(itemHeading);
    await waitFor(() => expect(markAsRead).toHaveBeenCalledWith(501));
    expect(await screen.findByText('Portal Recent Announcements View')).toBeInTheDocument();
  });

  it('closes Notification Center on Escape and returns focus to bell trigger', async () => {
    renderWithProviders(<NotificationBell />, { unreadCount: 0, notifications: [] });
    const bellBtn = screen.getByRole('button', { name: 'Notifications' });
    fireEvent.click(bellBtn);

    const refreshBtn = await screen.findByRole('button', { name: 'Refresh notifications' });
    refreshBtn.focus();
    expect(document.activeElement).toBe(refreshBtn);
    expect(screen.getByRole('dialog', { name: 'Notification Center' })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Notification Center' })).not.toBeInTheDocument());
    expect(document.activeElement).toBe(bellBtn);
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

  it('keeps NotificationBell popover within viewport at 360px, 375px, 390px, 768px, 1280px, and 1440px without clipping', async () => {
    const originalInnerWidth = window.innerWidth;
    try {
      for (const vw of [360, 375, 390]) {
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: vw });
        const { unmount } = renderWithProviders(
          <AdminLayout roleLabel="PRESIDENT" breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Membership Applications' }]}>
            <div>Admin Content</div>
          </AdminLayout>,
          { user: { id: 7, fullName: 'Staging Super Admin', role: 'PRESIDENT', avatarUrl: null } },
        );
        const bellBtn = screen.getByRole('button', { name: /Notifications/i });
        const wrapper = bellBtn.parentElement;
        vi.spyOn(wrapper, 'getBoundingClientRect').mockReturnValue({
          top: 12,
          bottom: 48,
          left: 170,
          right: 206,
          width: 36,
          height: 36,
        });
        fireEvent.click(bellBtn);
        const dialog = await screen.findByRole('dialog', { name: 'Notification Center' });
        expect(dialog.className).toContain('fixed');
        expect(dialog.className).toContain('inset-x-3');
        expect(dialog.className).toContain('max-w-[calc(100vw-1.5rem)]');
        expect(dialog.style.top).toBe('56px');
        unmount();
      }

      // At 768px when bell sits left of wide controls and naturalLeft < 12, panel shifts right safely
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: 768 });
      const tabletRender = renderWithProviders(<NotificationBell />);
      const tabletBell = screen.getByRole('button', { name: /Notifications/i });
      vi.spyOn(tabletBell.parentElement, 'getBoundingClientRect').mockReturnValue({
        top: 12,
        bottom: 48,
        left: 310,
        right: 346,
        width: 36,
        height: 36,
      });
      fireEvent.click(tabletBell);
      const tabletDialog = await screen.findByRole('dialog', { name: 'Notification Center' });
      expect(tabletDialog.className).toContain('md:absolute');
      expect(tabletDialog.style.right).toBe('-50px');
      expect(tabletDialog.style.width).toBe('384px');
      tabletRender.unmount();

      // Desktop 1280px and 1440px use default right-0 alignment without manual shift
      for (const vw of [1280, 1440]) {
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: vw });
        const desktopRender = renderWithProviders(<NotificationBell />);
        const desktopBell = screen.getByRole('button', { name: /Notifications/i });
        vi.spyOn(desktopBell.parentElement, 'getBoundingClientRect').mockReturnValue({
          top: 12,
          bottom: 48,
          left: vw - 300,
          right: vw - 264,
          width: 36,
          height: 36,
        });
        fireEvent.click(desktopBell);
        const desktopDialog = await screen.findByRole('dialog', { name: 'Notification Center' });
        expect(desktopDialog.style.right).toBe('');
        desktopRender.unmount();
      }
    } finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth });
    }
  });

  it('prevents AdminLayout header crowding with truncating breadcrumbs and compact Sign Out button', () => {
    const { container } = renderWithProviders(
      <AdminLayout roleLabel="SUPER_ADMIN" breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Membership Applications' }]}>
        <div>Admin Workspace</div>
      </AdminLayout>,
      { user: { id: 1, fullName: 'Staging Super Admin', role: 'SUPER_ADMIN', avatarUrl: null } },
    );

    const header = container.querySelector('header');
    expect(header.className).toContain('px-3');
    const flexColumn = header.parentElement;
    expect(flexColumn.className).not.toContain('overflow-x-hidden');
    expect(container.querySelector('main').className).toContain('overflow-x-hidden');

    const crumbPage = screen.getByText('Membership Applications');
    expect(crumbPage.className).toContain('truncate');
    expect(crumbPage.className).toContain('max-w-[145px]');

    const signOutBtn = screen.getByRole('button', { name: 'Sign Out' });
    expect(signOutBtn).toBeInTheDocument();
    expect(screen.getByText('Sign Out').className).toContain('hidden sm:inline');
  });

  it('prevents duplicate mark-as-read API requests and double-decrement on rapid clicks, and reconciles poll failures', async () => {
    let resolveMark;
    const pendingMarkPromise = new Promise((resolve) => {
      resolveMark = resolve;
    });

    const unreadSpy = vi
      .spyOn(notificationService, 'getUnreadCount')
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({ data: { unreadCount: 2 } })
      .mockResolvedValueOnce({ data: { unreadCount: 1 } });

    const listSpy = vi.spyOn(notificationService, 'listNotifications').mockResolvedValue({
      data: {
        content: [
          {
            id: 901,
            category: 'EVENT',
            title: 'Quantum Workshop',
            message: 'Starts at 10 AM.',
            linkPath: '/events',
            read: false,
            createdAt: '2026-12-16T09:00:00Z',
          },
          {
            id: 902,
            category: 'ANNOUNCEMENT',
            title: 'Club Briefing',
            message: 'Weekly briefing.',
            linkPath: '/portal',
            read: false,
            createdAt: '2026-12-16T08:00:00Z',
          },
        ],
      },
    });
    const markSpy = vi.spyOn(notificationService, 'markAsRead').mockReturnValue(pendingMarkPromise);

    const authValue = {
      user: { id: 7, fullName: 'Satyam Kumar', role: 'STUDENT', avatarUrl: null },
      accessToken: 'jwt',
      isAuthenticated: true,
      isAdmin: false,
    };

    render(
      <ToastProvider>
        <AuthContext.Provider value={authValue}>
          <NotificationProvider>
            <MemoryRouter>
              <NotificationBell />
            </MemoryRouter>
          </NotificationProvider>
        </AuthContext.Provider>
      </ToastProvider>,
    );

    // Initial poll failed transiently -> opens dialog -> refresh recovers count (2)
    await waitFor(() => expect(unreadSpy).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: /Notifications/i }));

    expect(await screen.findByText('Quantum Workshop')).toBeInTheDocument();
    expect(screen.getByTestId('notification-unread-badge')).toHaveTextContent('2');
    expect(screen.queryByText(/Sync delayed/i)).not.toBeInTheDocument();

    // Rapid double-click on Mark as Read sends only ONE API request
    const markBtn = screen.getByRole('button', { name: 'Mark Quantum Workshop as read' });
    fireEvent.click(markBtn);
    fireEvent.click(markBtn);

    expect(markSpy).toHaveBeenCalledTimes(1);
    expect(markSpy).toHaveBeenCalledWith(901);
    expect(markBtn).toBeDisabled();

    await act(async () => {
      resolveMark({ data: { id: 901, read: true, readAt: '2026-12-16T10:00:00Z' } });
    });

    await waitFor(() => expect(screen.getByTestId('notification-unread-badge')).toHaveTextContent('1'));
    expect(listSpy).toHaveBeenCalledTimes(1);
  });

  it('positions NotificationBell cleanly inside backdrop-filtered mobile drawer and guards epoch and tab-switch races', async () => {
    const originalInnerWidth = window.innerWidth;
    const originalInnerHeight = window.innerHeight;
    const originalGetComputedStyle = window.getComputedStyle;
    try {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: 360 });
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: 640 });

      const drawerRender = renderWithProviders(
        <Navbar />,
        { user: { id: 7, fullName: 'Staging Super Admin', role: 'STUDENT', avatarUrl: null } },
      );

      fireEvent.click(screen.getByRole('button', { name: /Open navigation menu/i }));
      const drawerNav = screen.getByRole('navigation', { name: 'Mobile navigation' });
      const drawerEl = drawerNav.parentElement;
      const drawerBell = screen.getAllByRole('button', { name: /Notifications/i }).at(-1);

      vi.spyOn(drawerEl, 'getBoundingClientRect').mockReturnValue({
        top: 65,
        bottom: 420,
        left: 0,
        right: 360,
        width: 360,
        height: 355,
      });
      vi.spyOn(drawerBell.parentElement, 'getBoundingClientRect').mockReturnValue({
        top: 76,
        bottom: 112,
        left: 70,
        right: 106,
        width: 36,
        height: 36,
      });
      vi.spyOn(window, 'getComputedStyle').mockImplementation((node) => {
        const real = originalGetComputedStyle(node);
        if (node === drawerEl) {
          return { ...real, backdropFilter: 'blur(12px)', transform: 'none', filter: 'none', perspective: 'none', contain: 'none' };
        }
        return real;
      });

      fireEvent.click(drawerBell);
      const drawerDialog = await screen.findByRole('dialog', { name: 'Notification Center' });
      // viewportTop = 112 + 8 = 120; cbRect.top = 65 -> topPx = 55px, maxHeight = 640 - 120 - 12 = 508px
      expect(drawerDialog.style.top).toBe('55px');
      expect(drawerDialog.style.maxHeight).toBe('508px');
      drawerRender.unmount();
    } finally {
      window.getComputedStyle = originalGetComputedStyle;
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth });
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: originalInnerHeight });
    }

    // Concurrent epoch & out-of-order ALL->UNREAD list switch guard
    let resolveSlowReconcile;
    let resolveSlowAllList;
    let resolveUnreadList;
    const getUnreadCountSpy = vi
      .spyOn(notificationService, 'getUnreadCount')
      .mockResolvedValueOnce({ data: { unreadCount: 2 } }) // initial mount
      .mockResolvedValueOnce({ data: { unreadCount: 2 } }) // opening panel
      .mockImplementationOnce(() => new Promise((r) => { resolveSlowReconcile = r; })) // markAsRead reconcile (stale!)
      .mockResolvedValue({ data: { unreadCount: 1 } });

    vi.spyOn(notificationService, 'listNotifications')
      .mockResolvedValueOnce({
        data: {
          content: [
            { id: 1, category: 'EVENT', title: 'Item One', message: 'Body', linkPath: '/events', read: false },
            { id: 2, category: 'EVENT', title: 'Item Two', message: 'Body', linkPath: '/events', read: false },
          ],
        },
      })
      .mockImplementationOnce(() => new Promise((r) => { resolveSlowAllList = r; }))
      .mockImplementationOnce(() => new Promise((r) => { resolveUnreadList = r; }));

    vi.spyOn(notificationService, 'markAsRead').mockResolvedValue({ data: { id: 1, read: true } });
    vi.spyOn(notificationService, 'markAllAsRead').mockResolvedValue({ data: { markedCount: 2 } });

    const authValue = {
      user: { id: 7, fullName: 'Satyam Kumar', role: 'STUDENT', avatarUrl: null },
      accessToken: 'jwt',
      isAuthenticated: true,
      isAdmin: false,
    };

    render(
      <ToastProvider>
        <AuthContext.Provider value={authValue}>
          <NotificationProvider>
            <MemoryRouter>
              <NotificationBell />
            </MemoryRouter>
          </NotificationProvider>
        </AuthContext.Provider>
      </ToastProvider>,
    );

    await waitFor(() => expect(getUnreadCountSpy).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getAllByRole('button', { name: /Notifications/i }).at(-1));
    expect(await screen.findByText('Item One')).toBeInTheDocument();

    // Start markAsRead(1) whose reconcile will resolve slowly AFTER markAllAsRead()
    fireEvent.click(screen.getByRole('button', { name: 'Mark Item One as read' }));
    await waitFor(() => expect(getUnreadCountSpy).toHaveBeenCalledTimes(3));

    fireEvent.click(screen.getByRole('button', { name: /Mark All as Read/i }));
    await waitFor(() => expect(screen.queryByTestId('notification-unread-badge')).not.toBeInTheDocument());

    // Now stale reconcile resolves with unreadCount: 1 — MUST be ignored because markAllAsRead bumped epoch
    await act(async () => {
      resolveSlowReconcile({ data: { unreadCount: 1 } });
    });
    expect(screen.queryByTestId('notification-unread-badge')).not.toBeInTheDocument();

    // Rapid refresh ALL then UNREAD: UNREAD resolves first, slow ALL resolves later and MUST NOT overwrite UNREAD
    fireEvent.click(screen.getByRole('tab', { name: /^All$/i }));
    fireEvent.click(screen.getByRole('tab', { name: /^Unread/i }));
    await act(async () => {
      resolveUnreadList({
        data: { content: [{ id: 2, category: 'EVENT', title: 'Unread Only Item', message: 'Unread', linkPath: '/events', read: false }] },
      });
    });
    expect(await screen.findByText('Unread Only Item')).toBeInTheDocument();
    await act(async () => {
      resolveSlowAllList({
        data: { content: [{ id: 99, category: 'EVENT', title: 'Stale All Item', message: 'Old', linkPath: '/events', read: true }] },
      });
    });
    expect(screen.getByText('Unread Only Item')).toBeInTheDocument();
    expect(screen.queryByText('Stale All Item')).not.toBeInTheDocument();
  });
});
