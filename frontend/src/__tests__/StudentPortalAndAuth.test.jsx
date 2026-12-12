import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastViewport } from '../components/ui/ToastViewport';
import { AuthProvider } from '../contexts/AuthContext';
import { ToastProvider } from '../contexts/ToastContext';
import { AppRoutes } from '../routes/AppRoutes';

function renderWithRouter(initialEntry) {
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
  localStorage.clear();
});

describe('Phase 5 Authentication & Student Portal', () => {
  it('redirects unauthenticated access to /portal to /login', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ success: false, message: 'No session' }, 401));
    renderWithRouter('/portal');
    expect(await screen.findByRole('heading', { name: /Sign In to MRU–QuantaNova/i })).toBeInTheDocument();
  });

  it('registers a student without storing tokens in localStorage and enters /portal', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.includes('/auth/csrf')) return Promise.resolve(jsonResponse({ success: true }, 200));
      if (target.includes('/auth/refresh')) return Promise.resolve(jsonResponse({ success: false }, 401));
      if (target.includes('/auth/register')) {
        return Promise.resolve(
          jsonResponse(
            {
              success: true,
              data: {
                accessToken: 'in-memory-jwt',
                expiresInMs: 900000,
                user: {
                  id: 1,
                  fullName: 'Ananya Rao',
                  email: 'ananya@mru.edu.in',
                  studentId: 'MRU2610',
                  department: 'CSE',
                  academicYear: '2nd Year',
                  role: 'STUDENT',
                  active: true,
                },
              },
            },
            201,
          ),
        );
      }
      if (target.includes('/membership-applications/me')) return Promise.resolve(jsonResponse({ success: true, data: [] }));
      if (target.includes('/event-registrations/me')) return Promise.resolve(jsonResponse({ success: true, data: [] }));
      if (target.includes('/announcements')) return Promise.resolve(jsonResponse({ success: true, data: [] }));
      if (target.includes('/members/me')) return Promise.resolve(jsonResponse({ success: false }, 404));
      return Promise.resolve(jsonResponse({ success: true, data: [] }));
    });

    renderWithRouter('/register');
    await screen.findByRole('heading', { name: /Create Student Account/i });

    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'Ananya Rao' } });
    fireEvent.change(screen.getByLabelText(/University Email/i), { target: { value: 'ananya@mru.edu.in' } });
    fireEvent.change(screen.getByLabelText(/Student ID/i), { target: { value: 'MRU2610' } });
    fireEvent.change(screen.getByLabelText(/Department/i), { target: { value: 'CSE' } });
    fireEvent.change(screen.getByLabelText(/Academic Year/i), { target: { value: '2nd Year' } });
    fireEvent.change(screen.getByLabelText(/^Password/i), { target: { value: 'SecurePass@123' } });
    fireEvent.change(screen.getByLabelText(/Confirm Password/i), { target: { value: 'SecurePass@123' } });

    fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

    expect(await screen.findByRole('heading', { name: /Welcome, Ananya Rao/i })).toBeInTheDocument();
    expect(localStorage.length).toBe(0);
    expect(fetchMock).toHaveBeenCalled();
  });

  it('blocks STUDENT account from /admin with 403 Access Denied', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.includes('/auth/csrf')) return Promise.resolve(jsonResponse({ success: true }, 200));
      if (target.includes('/auth/refresh')) {
        return Promise.resolve(
          jsonResponse({
            success: true,
            data: {
              accessToken: 'student-jwt',
              user: { id: 2, fullName: 'Student User', email: 's@mru.edu.in', role: 'STUDENT' },
            },
          }),
        );
      }
      return Promise.resolve(jsonResponse({ success: true, data: [] }));
    });

    renderWithRouter('/admin');
    expect(await screen.findByText(/403 — Access Denied/i)).toBeInTheDocument();
  });

  it('submits membership application in PortalMembershipPage with fee disabled', async () => {
    const apps = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
      const target = String(url);
      if (target.includes('/auth/csrf')) return Promise.resolve(jsonResponse({ success: true }, 200));
      if (target.includes('/auth/refresh')) {
        return Promise.resolve(
          jsonResponse({
            success: true,
            data: {
              accessToken: 'student-jwt',
              user: {
                id: 3,
                fullName: 'Kiran Patel',
                email: 'kiran@mru.edu.in',
                studentId: 'MRU2622',
                department: 'AI & ML',
                academicYear: '3rd Year',
                role: 'STUDENT',
              },
            },
          }),
        );
      }
      if (target.includes('/auth/me')) {
        return Promise.resolve(jsonResponse({ success: true, data: { id: 3, fullName: 'Kiran Patel', role: 'STUDENT' } }));
      }
      if (target.includes('/membership-applications/me')) return Promise.resolve(jsonResponse({ success: true, data: apps }));
      if (target.includes('/membership-applications') && init?.method === 'POST') {
        apps.push({
          id: 99,
          membershipCategory: 'TECHNICAL',
          status: 'PENDING',
          areasOfInterest: 'Quantum Computing',
        });
        return Promise.resolve(jsonResponse({ success: true, data: apps[0] }, 201));
      }
      if (target.includes('/admin/public-config')) {
        return Promise.resolve(jsonResponse({ success: true, data: { membershipFeeEnabled: false } }));
      }
      if (target.includes('/members/me')) return Promise.resolve(jsonResponse({ success: false }, 404));
      return Promise.resolve(jsonResponse({ success: true, data: [] }));
    });

    renderWithRouter('/portal/membership');
    expect(await screen.findByText(/Proposed ₹500 annual membership fee is NOT officially approved yet/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Contact Information/i), { target: { value: '+91-9999999999' } });
    fireEvent.change(screen.getByLabelText(/Areas of Interest/i), { target: { value: 'Quantum Computing' } });
    fireEvent.change(screen.getByLabelText(/^Skills/i), { target: { value: 'Python and Qiskit' } });
    fireEvent.change(screen.getByLabelText(/^Experience/i), { target: { value: 'Beginner labs' } });

    fireEvent.click(screen.getByRole('button', { name: /Submit Application/i }));

    await waitFor(() => {
      expect(screen.getByText(/Application #99 · TECHNICAL/i)).toBeInTheDocument();
    });
  });

  it('deduplicates concurrent StrictMode mount refresh calls to prevent token replay', async () => {
    let refreshCallCount = 0;
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.includes('/auth/csrf')) return Promise.resolve(jsonResponse({ success: true }, 200));
      if (target.includes('/auth/refresh')) {
        refreshCallCount += 1;
        return new Promise((resolve) => {
          setTimeout(() => {
            resolve(
              jsonResponse({
                success: true,
                data: {
                  accessToken: 'single-flight-token',
                  user: { id: 9, fullName: 'StrictMode User', role: 'SUPER_ADMIN', email: 'admin@mru.edu.in' },
                },
              }),
            );
          }, 25);
        });
      }
      return Promise.resolve(jsonResponse({ success: true, data: {} }));
    });

    const { StrictMode } = await import('react');
    render(
      <StrictMode>
        <ToastProvider>
          <AuthProvider>
            <MemoryRouter initialEntries={['/login']}>
              <AppRoutes />
              <ToastViewport />
            </MemoryRouter>
          </AuthProvider>
        </ToastProvider>
      </StrictMode>,
    );

    await waitFor(() => {
      expect(refreshCallCount).toBe(1);
    });
  });

  it('extracts token from pasted reset URL on ResetPasswordPage and submits raw token', async () => {
    let submittedPayload = null;
    vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
      const target = String(url);
      if (target.includes('/auth/refresh')) return Promise.resolve(jsonResponse({ success: false }, 401));
      if (target.includes('/auth/reset-password') && init?.method === 'POST') {
        submittedPayload = JSON.parse(init.body);
        return Promise.resolve(jsonResponse({ success: true, message: 'Password reset complete; please sign in.' }, 200));
      }
      return Promise.resolve(jsonResponse({ success: true, data: {} }));
    });

    renderWithRouter('/reset-password');
    const tokenInput = await screen.findByLabelText(/Recovery Token/i);
    fireEvent.change(tokenInput, {
      target: { value: '  http://localhost:5173/reset-password?token=raw_Url-Safe_Token_123  ' },
    });
    fireEvent.change(screen.getByLabelText(/^New Password/i), { target: { value: 'Recovered@2026' } });
    fireEvent.change(screen.getByLabelText(/Confirm New Password/i), { target: { value: 'Recovered@2026' } });
    fireEvent.click(screen.getByRole('button', { name: /Reset Password/i }));

    await waitFor(() => {
      expect(submittedPayload).toEqual({
        token: 'raw_Url-Safe_Token_123',
        newPassword: 'Recovered@2026',
      });
    });
  });

  it('caches CSRF token from /auth/csrf JSON response for cross-origin refresh/logout and resolves media URLs cleanly', async () => {
    const { apiRequest, ensureCsrfCookie, resolveMediaUrl } = await import('../services/apiClient');
    expect(resolveMediaUrl('/api/v1/uploads/files/committee/pic.png')).toBe('/api/v1/uploads/files/committee/pic.png');
    expect(resolveMediaUrl('https://cdn.example.org/banner.jpg')).toBe('https://cdn.example.org/banner.jpg');

    let capturedXsrfHeader = null;
    vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
      const target = String(url);
      if (target.includes('/auth/csrf')) {
        return Promise.resolve(
          jsonResponse({ success: true, data: { token: 'cross-origin-xsrf-123', headerName: 'X-XSRF-TOKEN' } }),
        );
      }
      if (target.includes('/auth/logout')) {
        capturedXsrfHeader = init?.headers?.['X-XSRF-TOKEN'] || null;
        return Promise.resolve(jsonResponse({ success: true }));
      }
      return Promise.resolve(jsonResponse({ success: true }));
    });

    const resolvedToken = await ensureCsrfCookie();
    expect(resolvedToken).toBe('cross-origin-xsrf-123');

    await apiRequest('/auth/logout', { method: 'POST', skipAuthRetry: true });
    expect(capturedXsrfHeader).toBe('cross-origin-xsrf-123');
  });

  it('shows pre-submit Automated Recovery Email Disabled notice on ForgotPasswordPage when mailDeliveryEnabled is false', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.includes('/auth/refresh')) return Promise.resolve(jsonResponse({ success: false }, 401));
      if (target.includes('/admin/public-config')) {
        return Promise.resolve(
          jsonResponse({
            success: true,
            data: {
              membershipFeeEnabled: false,
              notes: { mailDeliveryEnabled: 'false' },
            },
          }),
        );
      }
      return Promise.resolve(jsonResponse({ success: true, data: {} }));
    });

    renderWithRouter('/forgot-password');
    expect(await screen.findByText(/Automated Recovery Email Disabled/i)).toBeInTheDocument();
    expect(screen.getByText(/Users & Roles/i)).toBeInTheDocument();
  });
});
