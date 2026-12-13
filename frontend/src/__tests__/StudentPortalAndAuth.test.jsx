import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastViewport } from '../components/ui/ToastViewport';
import { AuthProvider, clearSessionHint, setSessionHint } from '../contexts/AuthContext';
import { ToastProvider } from '../contexts/ToastContext';
import { AppRoutes } from '../routes/AppRoutes';
import { resetCsrfTokenCache } from '../services/apiClient';
import { resetBackendReadiness } from '../services/backendReadiness';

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
  resetBackendReadiness();
  resetCsrfTokenCache();
  clearSessionHint();
  vi.useRealTimers();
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
    setSessionHint();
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

  it('enforces 20s public default timeout, 120s auth timeout, and 240s readiness budget', async () => {
    const apiClient = await import('../services/apiClient');
    const readinessMod = await import('../services/backendReadiness');
    expect(apiClient.DEFAULT_REQUEST_TIMEOUT_MS).toBe(20000);
    expect(apiClient.AUTH_REQUEST_TIMEOUT_MS).toBe(120000);
    expect(readinessMod.READINESS_MAX_WAIT_MS).toBe(240000);
  });

  it('completes warm login flow after readiness and prevents duplicate login submissions', async () => {
    let healthCalls = 0;
    let loginCalls = 0;
    let resolveLogin;
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
      const target = String(url);
      if (target.includes('/health')) {
        healthCalls += 1;
        return Promise.resolve(jsonResponse({ success: true, data: { status: 'UP' } }, 200));
      }
      if (target.includes('/auth/csrf')) {
        return Promise.resolve(jsonResponse({ success: true, data: { token: 'warm-csrf-token' } }, 200));
      }
      if (target.includes('/auth/refresh')) {
        return Promise.resolve(jsonResponse({ success: false }, 401));
      }
      if (target.includes('/auth/login') && init?.method === 'POST') {
        loginCalls += 1;
        return new Promise((resolve) => {
          resolveLogin = resolve;
        });
      }
      return Promise.resolve(jsonResponse({ success: true, data: [] }));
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

    expect(await screen.findByText(/Server ready\. You can now sign in\./i)).toBeInTheDocument();
    expect(healthCalls).toBe(1);

    fireEvent.change(screen.getByLabelText(/Email Address/i), { target: { value: 'qa.student@mru.edu.in' } });
    fireEvent.change(screen.getByLabelText(/Password/i), { target: { value: 'SyntheticPass@123' } });

    const submitBtn = screen.getByRole('button', { name: /Sign In/i });
    fireEvent.click(submitBtn);
    fireEvent.click(submitBtn);

    await waitFor(() => expect(loginCalls).toBe(1));
    expect(healthCalls).toBe(1);

    resolveLogin(
      jsonResponse({
        success: true,
        data: {
          accessToken: 'warm-jwt-token',
          user: { id: 10, fullName: 'QA Student', email: 'qa.student@mru.edu.in', role: 'STUDENT' },
        },
      }),
    );

    expect(await screen.findByRole('heading', { name: /Welcome, QA Student/i })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalled();
  });

  it('shows waking progress during slow backend startup, holds login credentials until ready, and then signs in', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let healthAttempts = 0;
    let loginSentWhileNotReady = false;
    let isBackendReady = false;

    vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
      const target = String(url);
      if (target.includes('/health')) {
        healthAttempts += 1;
        if (healthAttempts < 3) {
          return Promise.reject(new Error('Cold start waking'));
        }
        isBackendReady = true;
        return Promise.resolve(jsonResponse({ success: true, data: { status: 'UP' } }, 200));
      }
      if (target.includes('/auth/csrf')) {
        return Promise.resolve(jsonResponse({ success: true, data: { token: 'csrf-after-wake' } }, 200));
      }
      if (target.includes('/auth/refresh')) {
        return Promise.resolve(jsonResponse({ success: false }, 401));
      }
      if (target.includes('/auth/login') && init?.method === 'POST') {
        if (!isBackendReady) {
          loginSentWhileNotReady = true;
        }
        return Promise.resolve(
          jsonResponse({
            success: true,
            data: {
              accessToken: 'post-wake-jwt',
              user: { id: 11, fullName: 'Wake Verified Student', email: 'wake@mru.edu.in', role: 'STUDENT' },
            },
          }),
        );
      }
      return Promise.resolve(jsonResponse({ success: true, data: [] }));
    });

    renderWithRouter('/login');

    expect(await screen.findByText(/Server is waking up\. Please wait\.\.\./i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Email Address/i), { target: { value: 'wake@mru.edu.in' } });
    fireEvent.change(screen.getByLabelText(/Password/i), { target: { value: 'SyntheticPass@123' } });
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(loginSentWhileNotReady).toBe(false);

    await vi.advanceTimersByTimeAsync(7000);

    expect(await screen.findByRole('heading', { name: /Welcome, Wake Verified Student/i })).toBeInTheDocument();
    expect(loginSentWhileNotReady).toBe(false);
    expect(healthAttempts).toBe(3);
  });

  it('stops polling with SERVER_STARTUP_TIMEOUT when backend never becomes ready within timeout budget', async () => {
    const { ensureBackendReady, subscribeBackendReadiness } = await import('../services/backendReadiness');
    const statuses = [];
    const unsubscribe = subscribeBackendReadiness((snap) => statuses.push(snap.status));

    vi.spyOn(globalThis, 'fetch').mockImplementation((_url, init) => {
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const abortErr = new Error('Aborted');
          abortErr.name = 'AbortError';
          reject(abortErr);
        });
      });
    });

    await expect(
      ensureBackendReady({
        force: true,
        maxWaitMs: 65,
        attemptTimeoutMs: 20,
        pollIntervalMs: 10,
        wakeupThresholdMs: 5,
      }),
    ).rejects.toMatchObject({
      code: 'SERVER_STARTUP_TIMEOUT',
    });

    expect(statuses).toContain('connecting');
    expect(statuses).toContain('waking');
    expect(statuses[statuses.length - 1]).toBe('error');
    unsubscribe();
  });

  it('surfaces actionable error and avoids submitting login credentials if CSRF initialization fails', async () => {
    let loginAttempted = false;
    vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
      const target = String(url);
      if (target.includes('/health')) {
        return Promise.resolve(jsonResponse({ success: true, data: { status: 'UP' } }, 200));
      }
      if (target.includes('/auth/csrf')) {
        return Promise.resolve(jsonResponse({ success: false, message: 'CSRF unavailable' }, 500));
      }
      if (target.includes('/auth/refresh')) {
        return Promise.resolve(jsonResponse({ success: false }, 401));
      }
      if (target.includes('/auth/login') && init?.method === 'POST') {
        loginAttempted = true;
      }
      return Promise.resolve(jsonResponse({ success: true, data: [] }));
    });

    renderWithRouter('/login');
    expect(await screen.findByText(/Server ready\. You can now sign in\./i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Email Address/i), { target: { value: 'qa.student@mru.edu.in' } });
    fireEvent.change(screen.getByLabelText(/Password/i), { target: { value: 'SyntheticPass@123' } });
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(await screen.findByText(/Unable to initialize security token/i)).toBeInTheDocument();
    expect(loginAttempted).toBe(false);
  });
});
