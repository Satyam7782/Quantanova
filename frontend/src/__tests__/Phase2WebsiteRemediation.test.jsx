import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MediaFrame } from '../components/quantum';
import { Input, ToastViewport } from '../components/ui';
import { AuthProvider, clearSessionHint, setSessionHint } from '../contexts/AuthContext';
import { PublicConfigProvider } from '../contexts/PublicConfigContext';
import { ToastProvider } from '../contexts/ToastContext';
import { AdminLayout } from '../layouts/AdminLayout';
import { DesignSystemPage } from '../pages/DesignSystemPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage';
import { AboutPage } from '../pages/public/AboutPage';
import { ContactPage } from '../pages/public/ContactPage';
import { GalleryPage } from '../pages/public/GalleryPage';
import { HomePage } from '../pages/public/HomePage';
import { TeamPage } from '../pages/public/TeamPage';
import { AppRoutes } from '../routes/AppRoutes';

function renderWithProviders(ui, { initialEntries = ['/'] } = {}) {
  return render(
    <ToastProvider>
      <PublicConfigProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={initialEntries}>
            {ui}
            <ToastViewport />
          </MemoryRouter>
        </AuthProvider>
      </PublicConfigProvider>
    </ToastProvider>,
  );
}

function mockJsonResponse(body, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

afterEach(() => {
  clearSessionHint();
  vi.restoreAllMocks();
});

describe('Phase 2.2 Website Remediation Regression Suite', () => {
  it('MediaFrame shows loading skeleton, reveals on load, and falls back safely on error', () => {
    const { container } = render(
      <MediaFrame src="/api/v1/uploads/files/committee/portrait.png" alt="Club Advisor" placeholderLabel="Advisor" />,
    );
    expect(screen.getByText('Loading media...')).toBeInTheDocument();
    const img = screen.getByRole('img', { name: 'Club Advisor' });
    expect(img).toHaveAttribute('decoding', 'async');
    expect(img).toHaveAttribute('loading', 'lazy');

    fireEvent.load(img);
    expect(screen.queryByText('Loading media...')).not.toBeInTheDocument();
    expect(img.className).toMatch(/opacity-100/);

    fireEvent.error(img);
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText('Advisor')).toBeInTheDocument();
  });

  it('AdminLayout hides Settings and Users for PRESIDENT and shows them for SUPER_ADMIN', () => {
    const { unmount } = render(
      <MemoryRouter>
        <AdminLayout roleLabel="PRESIDENT">
          <div>President Panel</div>
        </AdminLayout>
      </MemoryRouter>,
    );
    expect(screen.queryByRole('link', { name: /Settings/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Users & Roles/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Audit Logs/i })).toBeInTheDocument();
    unmount();

    render(
      <MemoryRouter>
        <AdminLayout roleLabel="SUPER_ADMIN">
          <div>Super Panel</div>
        </AdminLayout>
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: /Settings/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Users & Roles/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Audit Logs/i })).toBeInTheDocument();
  });

  it('ProtectedRoute blocks PRESIDENT from direct navigation to /admin/settings and EVENT_ADMIN from /admin/users', async () => {
    setSessionHint();
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.includes('/auth/refresh')) {
        return mockJsonResponse({
          success: true,
          data: {
            accessToken: 'pres-jwt',
            user: { id: 2, fullName: 'Club President', email: 'pres@mru.edu.in', role: 'PRESIDENT' },
          },
        });
      }
      return mockJsonResponse({ success: true, data: {} });
    });

    const { unmount } = renderWithProviders(<AppRoutes />, { initialEntries: ['/admin/settings'] });
    expect(await screen.findByRole('heading', { name: /403 — Access Denied/i })).toBeInTheDocument();
    expect(screen.getByText(/does not include permission to access this module/i)).toBeInTheDocument();
    unmount();

    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.includes('/auth/refresh')) {
        return mockJsonResponse({
          success: true,
          data: {
            accessToken: 'evt-jwt',
            user: { id: 3, fullName: 'Event Admin', email: 'evt@mru.edu.in', role: 'EVENT_ADMIN' },
          },
        });
      }
      return mockJsonResponse({ success: true, data: {} });
    });

    renderWithProviders(<AppRoutes />, { initialEntries: ['/admin/users'] });
    expect(await screen.findByRole('heading', { name: /403 — Access Denied/i })).toBeInTheDocument();
  });

  it('ProtectedRoute allows SUPER_ADMIN to open /admin/settings with semantic h1', async () => {
    setSessionHint();
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.includes('/auth/refresh')) {
        return mockJsonResponse({
          success: true,
          data: {
            accessToken: 'super-jwt',
            user: { id: 1, fullName: 'Super Admin', email: 'super@mru.edu.in', role: 'SUPER_ADMIN' },
          },
        });
      }
      if (target.includes('/admin/settings')) {
        return mockJsonResponse({
          success: true,
          data: [{ settingKey: 'official_email', settingValue: 'club@mru.edu.in' }],
        });
      }
      return mockJsonResponse({ success: true, data: {} });
    });

    renderWithProviders(<AppRoutes />, { initialEntries: ['/admin/settings'] });
    expect(await screen.findByRole('heading', { level: 1, name: /Website & Governance Settings/i })).toBeInTheDocument();
  });

  it('TeamPage hides pending placeholders when active members load and validates LinkedIn URLs', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.includes('/committee')) {
        return mockJsonResponse({
          success: true,
          data: [
            {
              id: 10,
              fullName: 'Dr. Kavitha Rao',
              designation: 'Faculty Advisor',
              domainFocus: 'Quantum Systems',
              termYear: '2026–2027',
              linkedinUrl: 'linkedin.com/in/kavitha-rao',
              active: true,
            },
            {
              id: 11,
              fullName: 'Unsafe Profile',
              designation: 'Core Coordinator',
              domainFocus: 'Security',
              termYear: '2026–2027',
              linkedinUrl: 'javascript:alert(1)',
              active: true,
            },
          ],
        });
      }
      return mockJsonResponse({ success: true, data: {} });
    });

    renderWithProviders(<TeamPage />);
    expect(await screen.findByText('Dr. Kavitha Rao')).toBeInTheDocument();
    expect(screen.queryByText(/Official Appointments Pending/i)).not.toBeInTheDocument();
    expect(screen.getByText(/2026–2027 Active Committee/i)).toBeInTheDocument();

    const safeLink = screen.getByRole('link', { name: /LinkedIn Profile/i });
    expect(safeLink).toHaveAttribute('href', 'https://linkedin.com/in/kavitha-rao');
    expect(safeLink).toHaveAttribute('rel', expect.stringContaining('noopener'));
    expect(screen.getAllByRole('link', { name: /LinkedIn Profile/i })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Our Team & Committee Structure/i);
  });

  it('GalleryPage suppresses unintelligible keymash captions while keeping genuine captions', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.includes('/gallery')) {
        return mockJsonResponse({
          success: true,
          data: [
            {
              id: 1,
              title: 'Sample Upload',
              category: 'Events',
              caption: 'sjghfdsjbgdjfbg',
              filePath: '/api/v1/uploads/files/gallery/test1.png',
            },
            {
              id: 2,
              title: 'Quantum Workshop',
              category: 'Workshops',
              caption: 'Hands-on Qiskit circuit design session with students.',
              filePath: '/api/v1/uploads/files/gallery/test2.png',
            },
          ],
        });
      }
      return mockJsonResponse({ success: true, data: {} });
    });

    renderWithProviders(<GalleryPage />);
    expect(await screen.findByText('Quantum Workshop')).toBeInTheDocument();
    expect(screen.queryByText('sjghfdsjbgdjfbg')).not.toBeInTheDocument();
    expect(screen.getByText('Hands-on Qiskit circuit design session with students.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Media & Event Gallery/i);
  });

  it('HomePage renders clean empty states instead of empty space when live API returns []', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.includes('/admin/public-config')) {
        return mockJsonResponse({ success: true, data: { membershipFeeEnabled: false } });
      }
      return mockJsonResponse({ success: true, data: [] });
    });

    renderWithProviders(<HomePage />);
    expect(await screen.findByText(/Featured Projects Coming Soon/i)).toBeInTheDocument();
    expect(await screen.findByText(/Achievements Coming Soon/i)).toBeInTheDocument();
  });

  it('ContactPage cleans up developer/placeholder copy and guards against duplicate submissions', async () => {
    let resolveSubmit;
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (String(url).includes('/contact')) {
        return new Promise((resolve) => {
          resolveSubmit = () =>
            resolve(
              new Response(JSON.stringify({ success: true, data: { id: 99 } }), {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
              }),
            );
        });
      }
      return mockJsonResponse({ success: true, data: {} });
    });

    renderWithProviders(<ContactPage />);
    expect(screen.queryByText(/placeholder/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Zero fake success states/i)).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Contact & Collaboration Enquiry/i);

    fireEvent.change(screen.getByPlaceholderText('Your full name'), { target: { value: 'Aarav Sharma' } });
    fireEvent.change(screen.getByPlaceholderText('name@example.edu.in'), {
      target: { value: 'aarav@mru.edu.in' },
    });
    fireEvent.change(screen.getByPlaceholderText('How can we assist you?'), {
      target: { value: 'Workshop Inquiry' },
    });
    fireEvent.change(screen.getByPlaceholderText('Share details of your question or proposal...'), {
      target: { value: 'Interested in collaborating on an upcoming quantum colloquium.' },
    });

    const submitButton = screen.getByRole('button', { name: /Send Message/i });
    fireEvent.click(submitButton);
    fireEvent.click(submitButton);

    await waitFor(() => {
      const contactCalls = fetchMock.mock.calls.filter(([reqUrl]) => String(reqUrl).includes('/contact'));
      expect(contactCalls).toHaveLength(1);
    });
    resolveSubmit();
    expect(await screen.findByText('Message Submitted')).toBeInTheDocument();
  });

  it('DesignSystemPage sets document.title cleanly and renders semantic h1 alongside auth/public headings', () => {
    renderWithProviders(<DesignSystemPage />);
    expect(document.title).toContain('Design System');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/MRU–QuantaNova Design System/i);
  });

  it('Auth pages render semantic h1 and Input supports accessible password visibility toggle', () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => mockJsonResponse({ success: true, data: {} }));

    const { unmount: u1 } = renderWithProviders(<LoginPage />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Sign In to MRU–QuantaNova/i);
    const pwdInput = screen.getByPlaceholderText('Enter your password');
    expect(pwdInput).toHaveAttribute('type', 'password');
    const toggleBtn = screen.getByRole('button', { name: 'Reveal characters' });
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(toggleBtn);
    expect(pwdInput).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Hide characters' })).toHaveAttribute('aria-pressed', 'true');
    u1();

    const { unmount: u2 } = renderWithProviders(<RegisterPage />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Create Student Account/i);
    u2();

    const { unmount: u3 } = renderWithProviders(<ForgotPasswordPage />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Request Password Recovery/i);
    u3();

    const { unmount: u4 } = renderWithProviders(<ResetPasswordPage />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Reset Your Password/i);
    u4();

    renderWithProviders(<AboutPage />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/About MRU–QuantaNova/i);
  });
});
