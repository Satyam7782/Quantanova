import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastViewport } from '../components/ui/ToastViewport';
import { AuthProvider, clearSessionHint, setSessionHint } from '../contexts/AuthContext';
import { PublicConfigProvider } from '../contexts/PublicConfigContext';
import { ToastProvider } from '../contexts/ToastContext';
import { AdminLayout } from '../layouts/AdminLayout';
import { StudentLayout } from '../layouts/StudentLayout';
import { AppRoutes } from '../routes/AppRoutes';
import { apiRequest, resetInFlightSafeReads, uploadMultipartFile } from '../services/apiClient';
import {
  COLD_START_RETRY_MAX_WAIT_MS,
  READINESS_MAX_WAIT_MS,
  ensureBackendReady,
  getBackendReadinessSnapshot,
  resetBackendReadiness,
} from '../services/backendReadiness';

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function renderWithApp(initialEntry) {
  return render(
    <ToastProvider>
      <PublicConfigProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={[initialEntry]}>
            <AppRoutes />
            <ToastViewport />
          </MemoryRouter>
        </AuthProvider>
      </PublicConfigProvider>
    </ToastProvider>,
  );
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  resetInFlightSafeReads();
  resetBackendReadiness();
  clearSessionHint();
});

describe('Frontend Cold-Start Loading & Bounded 180s Automatic Retry', () => {
  it('enforces 180s max auto-retry window while preserving 240s interactive auth readiness constant', () => {
    expect(COLD_START_RETRY_MAX_WAIT_MS).toBe(180000);
    expect(READINESS_MAX_WAIT_MS).toBe(240000);
  });

  it.each([502, 503, 504])(
    'automatically recovers safe GET requests on HTTP %i via single /health readiness wake',
    async (statusCode) => {
      let eventsCalls = 0;
      let healthCalls = 0;
      let awake = false;

      vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
        const target = String(url);
        if (target.endsWith('/health')) {
          healthCalls += 1;
          if (healthCalls === 1) {
            return Promise.resolve(jsonResponse({ success: false, message: 'Booting' }, 503));
          }
          awake = true;
          return Promise.resolve(jsonResponse({ success: true, data: { status: 'UP' } }, 200));
        }
        if (target.endsWith('/events')) {
          eventsCalls += 1;
          if (!awake) {
            return Promise.resolve(new Response('<html>Bad Gateway</html>', { status: statusCode }));
          }
          return Promise.resolve(jsonResponse({ success: true, data: [{ id: 1, title: 'Live Event' }] }, 200));
        }
        return Promise.resolve(jsonResponse({ success: true, data: [] }, 200));
      });

      const res = await apiRequest('/events', {
        coldStartMaxWaitMs: 500,
        coldStartPollIntervalMs: 5,
        coldStartAttemptTimeoutMs: 50,
      });

      expect(res.data).toEqual([{ id: 1, title: 'Live Event' }]);
      expect(eventsCalls).toBe(2);
      expect(healthCalls).toBe(2);
    },
  );

  it('recovers safe GET requests after request timeout abort and browser network TypeError', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let eventsCalls = 0;
    let healthCalls = 0;
    let awake = false;

    vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
      const target = String(url);
      if (target.endsWith('/health')) {
        healthCalls += 1;
        awake = true;
        return Promise.resolve(jsonResponse({ success: true, data: { status: 'UP' } }, 200));
      }
      if (target.endsWith('/events')) {
        eventsCalls += 1;
        if (eventsCalls === 1) {
          return new Promise((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => {
              const err = new Error('Aborted');
              err.name = 'AbortError';
              reject(err);
            });
          });
        }
        return Promise.resolve(jsonResponse({ success: true, data: [{ id: 2, title: 'After Timeout' }] }, 200));
      }
      if (target.endsWith('/projects')) {
        if (!awake) {
          return Promise.reject(new TypeError('Failed to fetch'));
        }
        return Promise.resolve(jsonResponse({ success: true, data: [{ id: 9, title: 'After Network Error' }] }, 200));
      }
      return Promise.resolve(jsonResponse({ success: true, data: [] }, 200));
    });

    const timeoutPromise = apiRequest('/events', {
      timeoutMs: 30,
      coldStartMaxWaitMs: 500,
      coldStartPollIntervalMs: 5,
      coldStartAttemptTimeoutMs: 50,
    });
    await vi.advanceTimersByTimeAsync(60);
    const eventsRes = await timeoutPromise;
    expect(eventsRes.data[0].title).toBe('After Timeout');
    expect(healthCalls).toBe(1);

    awake = false;
    resetBackendReadiness();
    const networkRes = await apiRequest('/projects', {
      coldStartMaxWaitMs: 500,
      coldStartPollIntervalMs: 5,
      coldStartAttemptTimeoutMs: 50,
    });
    expect(networkRes.data[0].title).toBe('After Network Error');
  });

  it('deduplicates concurrent health checks and prevents duplicate GET replays', async () => {
    let eventsCalls = 0;
    let projectsCalls = 0;
    let healthCalls = 0;
    let awake = false;

    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.endsWith('/health')) {
        healthCalls += 1;
        if (healthCalls >= 2) {
          awake = true;
          return Promise.resolve(jsonResponse({ success: true, data: { status: 'UP' } }, 200));
        }
        return Promise.resolve(jsonResponse({ success: false }, 503));
      }
      if (target.endsWith('/events')) {
        eventsCalls += 1;
        if (!awake) return Promise.resolve(jsonResponse({ success: false }, 502));
        return Promise.resolve(jsonResponse({ success: true, data: [{ id: 1, title: 'Shared Event' }] }, 200));
      }
      if (target.endsWith('/projects')) {
        projectsCalls += 1;
        if (!awake) return Promise.resolve(jsonResponse({ success: false }, 504));
        return Promise.resolve(jsonResponse({ success: true, data: [{ id: 2, title: 'Shared Project' }] }, 200));
      }
      return Promise.resolve(jsonResponse({ success: true, data: {} }, 200));
    });

    const opts = {
      coldStartMaxWaitMs: 500,
      coldStartPollIntervalMs: 5,
      coldStartAttemptTimeoutMs: 50,
    };

    const [ev1, ev2, proj1] = await Promise.all([
      apiRequest('/events', opts),
      apiRequest('/events', opts),
      apiRequest('/projects', opts),
    ]);

    expect(ev1).toEqual(ev2);
    expect(ev1.data[0].title).toBe('Shared Event');
    expect(proj1.data[0].title).toBe('Shared Project');
    expect(eventsCalls).toBe(2);
    expect(projectsCalls).toBe(2);
    expect(healthCalls).toBe(2);
  });

  it('never automatically retries POST, PUT, PATCH, DELETE, auth mutations, uploads, or 4xx/500 errors', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.endsWith('/health')) {
        return Promise.resolve(jsonResponse({ success: true, data: { status: 'UP' } }, 200));
      }
      if (target.includes('/client-error')) {
        return Promise.resolve(jsonResponse({ success: false, message: 'Bad Request' }, 400));
      }
      if (target.includes('/server-error')) {
        return Promise.resolve(jsonResponse({ success: false, message: 'Internal Error' }, 500));
      }
      return Promise.resolve(jsonResponse({ success: false, message: 'Gateway down' }, 503));
    });

    const unsafeMutations = [
      ['/contact', 'POST'],
      ['/users/me', 'PUT'],
      ['/notifications/1/read', 'PATCH'],
      ['/events/1', 'DELETE'],
      ['/auth/login', 'POST'],
      ['/auth/register', 'POST'],
      ['/auth/logout', 'POST'],
    ];

    for (const [path, method] of unsafeMutations) {
      await expect(
        apiRequest(path, { method, skipAuthRetry: true, body: method === 'DELETE' ? undefined : JSON.stringify({}) }),
      ).rejects.toMatchObject({ status: 503 });
    }

    const fakeFile = new File(['png'], 'avatar.png', { type: 'image/png' });
    await expect(uploadMultipartFile('avatars', fakeFile)).rejects.toMatchObject({ status: 503 });

    await expect(apiRequest('/client-error', { skipAuthRetry: true })).rejects.toMatchObject({ status: 400 });
    await expect(apiRequest('/server-error', { skipAuthRetry: true })).rejects.toMatchObject({ status: 500 });

    const healthCalls = fetchSpy.mock.calls.filter(([u]) => String(u).endsWith('/health'));
    expect(healthCalls).toHaveLength(0);
    expect(fetchSpy).toHaveBeenCalledTimes(unsafeMutations.length + 3);
  });

  it('caps automatic cold-start retry window at 180 seconds and reports SERVER_STARTUP_TIMEOUT', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.endsWith('/health') || target.endsWith('/events')) {
        return Promise.resolve(jsonResponse({ success: false, message: 'Waking' }, 502));
      }
      return Promise.resolve(jsonResponse({ success: true, data: {} }, 200));
    });

    const reqPromise = apiRequest('/events');
    const caughtPromise = reqPromise.catch((err) => err);
    await vi.advanceTimersByTimeAsync(181000);

    const err = await caughtPromise;
    expect(err).toMatchObject({ code: 'SERVER_STARTUP_TIMEOUT' });
    expect(err.message).toMatch(/180 seconds/i);
    expect(getBackendReadinessSnapshot().status).toBe('error');
  });

  it('cancels waiting cleanly via caller AbortSignal without breaking shared recovery for remaining waiters', async () => {
    let releaseHealth;
    let eventsCalls = 0;
    let awake = false;

    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.endsWith('/health')) {
        return new Promise((resolve) => {
          releaseHealth = () => {
            awake = true;
            resolve(jsonResponse({ success: true, data: { status: 'UP' } }, 200));
          };
        });
      }
      if (target.endsWith('/events')) {
        eventsCalls += 1;
        if (!awake) return Promise.resolve(jsonResponse({ success: false }, 502));
        return Promise.resolve(jsonResponse({ success: true, data: [{ id: 5, title: 'Kept Alive' }] }, 200));
      }
      return Promise.resolve(jsonResponse({ success: true, data: [] }, 200));
    });

    const c1 = new AbortController();
    const p1 = apiRequest('/events', { signal: c1.signal, coldStartMaxWaitMs: 5000, coldStartPollIntervalMs: 5 });
    const p2 = apiRequest('/events', { coldStartMaxWaitMs: 5000, coldStartPollIntervalMs: 5 });

    await waitFor(() => expect(typeof releaseHealth).toBe('function'));
    c1.abort();
    await expect(p1).rejects.toMatchObject({ name: 'AbortError' });

    releaseHealth();
    const res2 = await p2;
    expect(res2.data[0].title).toBe('Kept Alive');
    expect(eventsCalls).toBe(2);
  });

  it('extends AuthContext refreshSession single recovery to HTTP 503 while preserving 401 immediate invalidation', async () => {
    setSessionHint();
    document.cookie = 'XSRF-TOKEN=xsrf-503; path=/';

    let refreshAttempts = 0;
    let healthChecks = 0;
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.endsWith('/auth/refresh')) {
        refreshAttempts += 1;
        if (refreshAttempts === 1) {
          return Promise.resolve(jsonResponse({ success: false, message: 'Service Unavailable' }, 503));
        }
        return Promise.resolve(
          jsonResponse({
            success: true,
            data: {
              accessToken: 'jwt-after-503',
              user: { id: 7, fullName: 'Recovered Member', email: 'm@mru.edu.in', role: 'STUDENT' },
            },
          }),
        );
      }
      if (target.endsWith('/health')) {
        healthChecks += 1;
        return Promise.resolve(jsonResponse({ success: true, data: { status: 'UP' } }, 200));
      }
      if (target.includes('/members/me')) {
        return Promise.resolve(jsonResponse({ success: true, data: null }, 200));
      }
      if (target.includes('/admin/public-config')) {
        return Promise.resolve(jsonResponse({ success: true, data: {} }, 200));
      }
      return Promise.resolve(jsonResponse({ success: true, data: [] }, 200));
    });

    renderWithApp('/portal');
    expect(await screen.findByRole('heading', { name: /Welcome, Recovered Member/i })).toBeInTheDocument();
    expect(refreshAttempts).toBe(2);
    expect(healthChecks).toBe(1);
  });

  it('renders QuantaNova waking UI during cold start, auto-recovers HomePage live events, and supports manual Retry Now', async () => {
    let releaseSecondHealth;
    let healthCalls = 0;
    let awake = false;

    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.endsWith('/health')) {
        healthCalls += 1;
        if (healthCalls === 1) {
          return Promise.resolve(jsonResponse({ success: false }, 503));
        }
        return new Promise((resolve) => {
          releaseSecondHealth = () => {
            awake = true;
            resolve(jsonResponse({ success: true, data: { status: 'UP' } }, 200));
          };
        });
      }
      if (target.endsWith('/events')) {
        if (!awake) return Promise.resolve(jsonResponse({ success: false }, 502));
        return Promise.resolve(
          jsonResponse({
            success: true,
            data: [
              {
                id: 301,
                title: 'Cold-Start Recovered Quantum Summit',
                description: 'Loaded automatically after server wake.',
                seatLimit: 120,
                eventDatetime: '2027-05-01T10:00:00Z',
                eventStatus: 'UPCOMING',
              },
            ],
          }),
        );
      }
      if (target.endsWith('/projects') || target.endsWith('/achievements')) {
        if (!awake) return Promise.resolve(jsonResponse({ success: false }, 502));
        return Promise.resolve(jsonResponse({ success: true, data: [] }));
      }
      if (target.includes('/admin/public-config')) {
        if (!awake) return Promise.resolve(jsonResponse({ success: false }, 502));
        return Promise.resolve(
          jsonResponse({
            success: true,
            data: { membershipFeeEnabled: false, siteSettings: {}, notes: {} },
          }),
        );
      }
      return Promise.resolve(jsonResponse({ success: true, data: {} }));
    });

    renderWithApp('/');

    expect(await screen.findByText(/Waking QuantaNova Server/i)).toBeInTheDocument();
    expect(screen.queryByText(/Unable to Load Upcoming Events/i)).not.toBeInTheDocument();

    await waitFor(() => expect(typeof releaseSecondHealth).toBe('function'), { timeout: 6000 });
    await act(async () => {
      releaseSecondHealth();
    });

    expect(await screen.findByText('Cold-Start Recovered Quantum Summit')).toBeInTheDocument();
    expect(screen.queryByText(/Waking QuantaNova Server/i)).not.toBeInTheDocument();
  });

  it('displays global Retry Now button on Student and Admin layouts after wake timeout and recovers cleanly', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => {
      return Promise.resolve(jsonResponse({ success: false, message: 'Unavailable' }, 503));
    });

    await expect(
      ensureBackendReady({
        force: true,
        maxWaitMs: 30,
        attemptTimeoutMs: 10,
        pollIntervalMs: 5,
        wakeupThresholdMs: 5,
        trigger: 'cold_start',
      }),
    ).rejects.toMatchObject({ code: 'SERVER_STARTUP_TIMEOUT' });

    const { unmount } = render(
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={['/portal']}>
            <StudentLayout>
              <div>Student Body</div>
            </StudentLayout>
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>,
    );
    expect(await screen.findByRole('button', { name: /Retry Now/i })).toBeInTheDocument();
    unmount();

    let recovered = false;
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (String(url).endsWith('/health')) {
        recovered = true;
        return Promise.resolve(jsonResponse({ success: true, data: { status: 'UP' } }, 200));
      }
      return Promise.resolve(jsonResponse({ success: true, data: {} }, 200));
    });

    render(
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={['/admin']}>
            <AdminLayout>
              <div>Admin Body</div>
            </AdminLayout>
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>,
    );

    const retryBtn = await screen.findByRole('button', { name: /Retry Now/i });
    fireEvent.click(retryBtn);

    await waitFor(() => expect(recovered).toBe(true));
    expect(await screen.findByText(/QuantaNova server is active/i)).toBeInTheDocument();
  });
});
