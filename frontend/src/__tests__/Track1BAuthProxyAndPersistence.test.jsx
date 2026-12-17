import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { EventEmitter } from 'node:events';
import handler, {
  ALLOWED_AUTH_ENDPOINTS,
  PRODUCTION_ORIGIN,
  STAGING_ORIGIN,
  resolveAuthEndpoint,
  resolveUpstreamOrigin,
} from '../../api/v1/auth/[...slug].js';
import {
  AuthProvider,
  SESSION_HINT_KEY,
  clearSessionHint,
  hasSessionHint,
  setSessionHint,
} from '../contexts/AuthContext';
import { useAuth } from '../hooks/useAuth';
import { resetCsrfTokenCache } from '../services/apiClient';
import { resetBackendReadiness } from '../services/backendReadiness';

function createMockRes() {
  const headers = {};
  const res = {
    statusCode: 200,
    headers,
    bodyBuffer: null,
    setHeader(name, value) {
      headers[name.toLowerCase()] = value;
    },
    getHeader(name) {
      return headers[name.toLowerCase()];
    },
    end(chunk) {
      if (chunk === undefined || chunk === null) {
        this.bodyBuffer = Buffer.alloc(0);
      } else {
        this.bodyBuffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
      }
    },
    json() {
      return JSON.parse(this.bodyBuffer.toString('utf8'));
    },
  };
  return res;
}

function jsonFetchResponse(payload, status = 200, setCookies = []) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get: (name) => (name?.toLowerCase() === 'content-type' ? 'application/json' : null),
      getSetCookie: () => setCookies,
    },
    json: async () => payload,
    text: async () => JSON.stringify(payload),
    arrayBuffer: async () => Buffer.from(JSON.stringify(payload), 'utf8'),
  };
}

function SessionProbe() {
  const { initializing, isAuthenticated, user } = useAuth();
  if (initializing) return <div>Initializing</div>;
  if (!isAuthenticated) return <div>Signed Out</div>;
  return <div>Signed In:{user?.email}:{user?.role}</div>;
}

describe('Track 1B: Same-origin Auth Proxy & Session Persistence', () => {
  const originalTarget = process.env.AUTH_PROXY_TARGET;

  beforeEach(() => {
    process.env.AUTH_PROXY_TARGET = STAGING_ORIGIN;
    clearSessionHint();
    document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    resetCsrfTokenCache();
    resetBackendReadiness();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    if (originalTarget === undefined) {
      delete process.env.AUTH_PROXY_TARGET;
    } else {
      process.env.AUTH_PROXY_TARGET = originalTarget;
    }
    clearSessionHint();
    document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    resetCsrfTokenCache();
    resetBackendReadiness();
  });

  it('strictly enforces the allowlist of auth endpoints and HTTP methods', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonFetchResponse({ success: true }));

    for (const [slug, method] of ALLOWED_AUTH_ENDPOINTS.entries()) {
      expect(resolveAuthEndpoint({ url: `/api/v1/auth/${slug}`, query: { slug: [slug] } })).toBe(slug);
      const req = {
        method,
        url: `/api/v1/auth/${slug}`,
        query: { slug: [slug] },
        headers: { cookie: 'qn_refresh_token=opaque; XSRF-TOKEN=xsrf-1', 'x-xsrf-token': 'xsrf-1' },
        body: method === 'POST' ? { ok: true } : undefined,
      };
      const res = createMockRes();
      await handler(req, res);
      expect(res.statusCode).toBe(200);
    }
    expect(fetchSpy).toHaveBeenCalledTimes(ALLOWED_AUTH_ENDPOINTS.size);

    fetchSpy.mockClear();
    const blockedUrls = [
      { url: '/api/v1/auth/admin/users', query: { slug: ['admin', 'users'] } },
      { url: '/api/v1/auth/../../admin/users', query: { slug: ['..', '..', 'admin', 'users'] } },
      { url: '/api/v1/auth/%2e%2e/users', query: { slug: ['..'] } },
      { url: '/api/v1/auth/uploads', query: { slug: ['uploads'] } },
      { url: '/api/v1/notifications', query: { slug: ['notifications'] } },
    ];

    for (const blocked of blockedUrls) {
      const res = createMockRes();
      await handler({ method: 'GET', headers: {}, ...blocked }, res);
      expect(res.statusCode).toBe(404);
      expect(res.json().code).toBe('NOT_FOUND');
    }
    expect(fetchSpy).not.toHaveBeenCalled();

    const wrongMethodRes = createMockRes();
    await handler({ method: 'GET', url: '/api/v1/auth/login', query: { slug: ['login'] }, headers: {} }, wrongMethodRes);
    expect(wrongMethodRes.statusCode).toBe(405);
    expect(wrongMethodRes.getHeader('allow')).toBe('POST');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('fails closed when AUTH_PROXY_TARGET is missing, untrusted, or mismatched with environment/branch', async () => {
    expect(() => resolveUpstreamOrigin({})).toThrow();
    expect(() => resolveUpstreamOrigin({ AUTH_PROXY_TARGET: '   ' })).toThrow();
    expect(() => resolveUpstreamOrigin({ VERCEL: '1', AUTH_PROXY_TARGET: STAGING_ORIGIN })).toThrow();

    expect(resolveUpstreamOrigin({ AUTH_PROXY_TARGET: STAGING_ORIGIN, VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: 'feat/track1b-same-origin-auth-proxy' })).toBe(STAGING_ORIGIN);
    expect(resolveUpstreamOrigin({ AUTH_PROXY_TARGET: PRODUCTION_ORIGIN, VERCEL_ENV: 'production', VERCEL_GIT_COMMIT_REF: 'main' })).toBe(PRODUCTION_ORIGIN);

    // Preview cannot route to Production; Production cannot route to Staging; mismatched env/branch fails closed
    expect(() => resolveUpstreamOrigin({ AUTH_PROXY_TARGET: PRODUCTION_ORIGIN, VERCEL_ENV: 'preview' })).toThrow();
    expect(() => resolveUpstreamOrigin({ AUTH_PROXY_TARGET: PRODUCTION_ORIGIN, VERCEL_ENV: 'development' })).toThrow();
    expect(() => resolveUpstreamOrigin({ AUTH_PROXY_TARGET: PRODUCTION_ORIGIN, VERCEL_GIT_COMMIT_REF: 'feat/track1b-same-origin-auth-proxy' })).toThrow();
    expect(() => resolveUpstreamOrigin({ AUTH_PROXY_TARGET: STAGING_ORIGIN, VERCEL_ENV: 'production' })).toThrow();
    expect(() => resolveUpstreamOrigin({ AUTH_PROXY_TARGET: STAGING_ORIGIN, VERCEL_GIT_COMMIT_REF: 'main' })).toThrow();
    expect(() => resolveUpstreamOrigin({ AUTH_PROXY_TARGET: PRODUCTION_ORIGIN, VERCEL_ENV: 'production', VERCEL_GIT_COMMIT_REF: 'feat/track1b-same-origin-auth-proxy' })).toThrow();
    expect(() => resolveUpstreamOrigin({ AUTH_PROXY_TARGET: STAGING_ORIGIN, VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: 'main' })).toThrow();
    expect(() => resolveUpstreamOrigin({ AUTH_PROXY_TARGET: STAGING_ORIGIN, VERCEL_ENV: 'staging-unknown' })).toThrow();

    const maliciousTargets = [
      '',
      'http://quantanova-api.onrender.com',
      'https://evil.example.com',
      'https://169.254.169.254',
      'https://quantanova-api.onrender.com/api/v1',
      'https://user:pass@quantanova-api.onrender.com',
      'https://quantanova-api.onrender.com?redirect=evil',
    ];

    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    for (const target of maliciousTargets) {
      if (target) {
        expect(() => resolveUpstreamOrigin({ AUTH_PROXY_TARGET: target })).toThrow();
      }
      process.env.AUTH_PROXY_TARGET = target;
      const res = createMockRes();
      await handler({ method: 'GET', url: '/api/v1/auth/csrf', query: { slug: ['csrf'] }, headers: {} }, res);
      expect(res.statusCode).toBe(500);
      expect(res.json().code).toBe('AUTH_PROXY_MISCONFIGURED');
      expect(JSON.stringify(res.json())).not.toContain('onrender.com');
    }

    delete process.env.AUTH_PROXY_TARGET;
    const missingRes = createMockRes();
    await handler({ method: 'GET', url: '/api/v1/auth/csrf', query: { slug: ['csrf'] }, headers: {} }, missingRes);
    expect(missingRes.statusCode).toBe(500);
    expect(missingRes.json().code).toBe('AUTH_PROXY_MISCONFIGURED');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('preserves multiple Set-Cookie headers independently, forwards CSRF/Cookie headers, and streams bodies', async () => {
    const setCookies = [
      'XSRF-TOKEN=xsrf-value-123; Path=/; Secure; SameSite=None; Partitioned',
      'qn_refresh_token=rot-refresh-1; Path=/api/v1/auth; HttpOnly; Secure; SameSite=None; Partitioned',
    ];
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonFetchResponse({ success: true, data: { accessToken: 'jwt-1' } }, 200, setCookies),
    );

    const streamReq = new EventEmitter();
    streamReq.method = 'POST';
    streamReq.url = '/api/v1/auth/refresh';
    streamReq.query = { slug: ['refresh'] };
    streamReq.headers = {
      cookie: 'qn_refresh_token=old-rt; XSRF-TOKEN=xsrf-old',
      'x-xsrf-token': 'xsrf-old',
      origin: 'https://quantanova-iota.vercel.app',
      host: 'quantanova-iota.vercel.app',
    };

    const res = createMockRes();
    const pending = handler(streamReq, res);
    streamReq.emit('data', Buffer.from('{}'));
    streamReq.emit('end');
    await pending;

    expect(res.statusCode).toBe(200);
    expect(res.getHeader('set-cookie')).toEqual(setCookies);
    expect(res.getHeader('cache-control')).toBe('no-store, private');
    expect(fetchSpy).toHaveBeenCalledWith(
      `${STAGING_ORIGIN}/api/v1/auth/refresh`,
      expect.objectContaining({
        method: 'POST',
        redirect: 'manual',
        headers: expect.objectContaining({
          cookie: 'qn_refresh_token=old-rt; XSRF-TOKEN=xsrf-old',
          'x-xsrf-token': 'xsrf-old',
          origin: 'https://quantanova-iota.vercel.app',
        }),
      }),
    );
    expect(fetchSpy.mock.calls[0][1].headers.host).toBeUndefined();
  });

  it('returns 502/504 cleanly when upstream Render backend is unreachable or times out', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('connect ECONNREFUSED'));
    const res502 = createMockRes();
    await handler({ method: 'POST', url: '/api/v1/auth/refresh', query: { slug: ['refresh'] }, headers: {} }, res502);
    expect(res502.statusCode).toBe(502);
    expect(res502.json().code).toBe('BAD_GATEWAY');

    const abortErr = new Error('Timed out');
    abortErr.name = 'AbortError';
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(abortErr);
    const res504 = createMockRes();
    await handler({ method: 'POST', url: '/api/v1/auth/refresh', query: { slug: ['refresh'] }, headers: {} }, res504);
    expect(res504.statusCode).toBe(504);
    expect(res504.json().code).toBe('GATEWAY_TIMEOUT');
  });

  it('rejects oversized (>64 KB) auth payloads with 413 and malformed streams with 400', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const oversizedReq = {
      method: 'POST',
      url: '/api/v1/auth/login',
      query: { slug: ['login'] },
      headers: {},
      body: 'x'.repeat(64 * 1024 + 1),
    };
    const res413 = createMockRes();
    await handler(oversizedReq, res413);
    expect(res413.statusCode).toBe(413);
    expect(res413.json().code).toBe('PAYLOAD_TOO_LARGE');

    const oversizedStream = {
      method: 'POST',
      url: '/api/v1/auth/login',
      query: { slug: ['login'] },
      headers: {},
      async *[Symbol.asyncIterator]() {
        yield Buffer.alloc(40 * 1024, 97);
        yield Buffer.alloc(30 * 1024, 98);
      },
    };
    const stream413 = createMockRes();
    await handler(oversizedStream, stream413);
    expect(stream413.statusCode).toBe(413);
    expect(stream413.json().code).toBe('PAYLOAD_TOO_LARGE');

    const badStream = {
      method: 'POST',
      url: '/api/v1/auth/login',
      query: { slug: ['login'] },
      headers: {},
      async *[Symbol.asyncIterator]() {
        yield Buffer.from('{');
        throw new Error('broken stream');
      },
    };
    const res400 = createMockRes();
    await handler(badStream, res400);
    expect(res400.statusCode).toBe(400);
    expect(res400.json().code).toBe('INVALID_REQUEST_BODY');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('routes auth via same-origin /api/v1/auth/* while keeping uploads, notifications, and media on direct API_BASE_URL', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://quantanova-api.onrender.com/api/v1');
    vi.resetModules();

    const apiMod = await import('../services/apiClient');
    const authMod = await import('../services/authService');

    const calledUrls = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      calledUrls.push(String(url));
      if (String(url).endsWith('/auth/csrf')) {
        return jsonFetchResponse({ success: true, data: { token: 'csrf-proxy-token' } });
      }
      if (String(url).includes('/uploads/')) {
        return jsonFetchResponse({ success: true, data: { url: '/api/v1/media/avatars/user-1.png' } });
      }
      return jsonFetchResponse({ success: true, data: {} });
    });

    await authMod.authService.login({ email: 'sa@mru.edu.in', password: 'Password@123' });
    await authMod.authService.refresh();
    await authMod.authService.logout();
    await apiMod.apiRequest('/notifications?page=0&size=20');
    await apiMod.uploadMultipartFile('avatars', new File(['img'], 'avatar.png', { type: 'image/png' }));

    expect(apiMod.AUTH_BASE_URL).toBe('/api/v1');
    expect(apiMod.API_BASE_URL).toBe('https://quantanova-api.onrender.com/api/v1');
    expect(calledUrls).toContain('/api/v1/auth/login');
    expect(calledUrls).toContain('/api/v1/auth/csrf');
    expect(calledUrls).toContain('/api/v1/auth/refresh');
    expect(calledUrls).toContain('/api/v1/auth/logout');
    expect(calledUrls).toContain('https://quantanova-api.onrender.com/api/v1/notifications?page=0&size=20');
    expect(calledUrls).toContain('https://quantanova-api.onrender.com/api/v1/uploads/avatars');
    expect(apiMod.resolveMediaUrl('/api/v1/media/avatars/user-1.png')).toBe(
      'https://quantanova-api.onrender.com/api/v1/media/avatars/user-1.png',
    );
  });

  it('restores authenticated session on hard reload with CSRF double-submit + single-flight refresh rotation and logout', async () => {
    setSessionHint();
    const calls = [];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, init = {}) => {
      const target = String(url);
      calls.push({ url: target, headers: init.headers || {} });
      if (target === '/api/v1/auth/csrf') {
        document.cookie = 'XSRF-TOKEN=double-submit-123; path=/';
        return jsonFetchResponse({ success: true, data: { token: 'double-submit-123' } });
      }
      if (target === '/api/v1/auth/refresh') {
        return jsonFetchResponse({
          success: true,
          data: {
            accessToken: 'rotated-jwt',
            user: { id: 1, fullName: 'Super Admin', email: 'superadmin@quantanova.mru.edu.in', role: 'SUPER_ADMIN' },
          },
        });
      }
      return jsonFetchResponse({ success: false }, 404);
    });

    render(
      <AuthProvider>
        <SessionProbe />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Signed In:superadmin@quantanova.mru.edu.in:SUPER_ADMIN')).toBeInTheDocument();
    });

    const refreshCalls = calls.filter((c) => c.url === '/api/v1/auth/refresh');
    expect(refreshCalls).toHaveLength(1);
    expect(refreshCalls[0].headers['X-XSRF-TOKEN']).toBe('double-submit-123');
  });

  it('retries session restoration exactly once after backend readiness on transient 502/504', async () => {
    setSessionHint();
    document.cookie = 'XSRF-TOKEN=xsrf-ready; path=/';

    let refreshAttempts = 0;
    let healthChecks = 0;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const target = String(url);
      if (target.endsWith('/auth/refresh')) {
        refreshAttempts += 1;
        if (refreshAttempts === 1) {
          return jsonFetchResponse({ success: false, code: 'BAD_GATEWAY', message: 'Backend starting' }, 502);
        }
        return jsonFetchResponse({
          success: true,
          data: {
            accessToken: 'recovered-jwt',
            user: { id: 2, fullName: 'Admin One', email: 'admin@mru.edu.in', role: 'PRESIDENT' },
          },
        });
      }
      if (target.endsWith('/health')) {
        healthChecks += 1;
        return jsonFetchResponse({ success: true, data: { status: 'UP' } }, 200);
      }
      return jsonFetchResponse({ success: false }, 404);
    });

    render(
      <AuthProvider>
        <SessionProbe />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Signed In:admin@mru.edu.in:PRESIDENT')).toBeInTheDocument();
    });
    expect(refreshAttempts).toBe(2);
    expect(healthChecks).toBe(1);
  });

  it('deduplicates concurrent refreshSession 502/504 recovery under React StrictMode', async () => {
    setSessionHint();
    document.cookie = 'XSRF-TOKEN=xsrf-strict; path=/';

    let refreshAttempts = 0;
    let healthChecks = 0;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const target = String(url);
      if (target.endsWith('/auth/refresh')) {
        refreshAttempts += 1;
        if (refreshAttempts === 1) {
          return jsonFetchResponse({ success: false, code: 'GATEWAY_TIMEOUT', message: 'Waking up' }, 504);
        }
        return jsonFetchResponse({
          success: true,
          data: {
            accessToken: 'strict-recovered-jwt',
            user: { id: 3, fullName: 'Strict User', email: 'strict@mru.edu.in', role: 'MEMBER' },
          },
        });
      }
      if (target.endsWith('/health')) {
        healthChecks += 1;
        return jsonFetchResponse({ success: true, data: { status: 'UP' } }, 200);
      }
      return jsonFetchResponse({ success: false }, 404);
    });

    render(
      <StrictMode>
        <AuthProvider>
          <SessionProbe />
        </AuthProvider>
      </StrictMode>,
    );

    await waitFor(() => {
      expect(screen.getByText('Signed In:strict@mru.edu.in:MEMBER')).toBeInTheDocument();
    });
    expect(refreshAttempts).toBe(2);
    expect(healthChecks).toBe(1);
    expect(hasSessionHint()).toBe(true);
  });

  it('invalidates session immediately on 401/403 (including replay rejection) without retrying', async () => {
    for (const statusCode of [401, 403]) {
      setSessionHint();
      document.cookie = 'XSRF-TOKEN=xsrf-token; path=/';

      let refreshAttempts = 0;
      let healthChecks = 0;
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
        const target = String(url);
        if (target.endsWith('/auth/refresh')) {
          refreshAttempts += 1;
          return jsonFetchResponse({ success: false, code: 'TOKEN_REPLAY', message: 'Session revoked' }, statusCode);
        }
        if (target.endsWith('/health')) {
          healthChecks += 1;
          return jsonFetchResponse({ success: true }, 200);
        }
        return jsonFetchResponse({ success: false }, 404);
      });

      const { unmount } = render(
        <AuthProvider>
          <SessionProbe />
        </AuthProvider>,
      );

      await waitFor(() => {
        expect(screen.getByText('Signed Out')).toBeInTheDocument();
      });
      expect(refreshAttempts).toBe(1);
      expect(healthChecks).toBe(0);
      expect(hasSessionHint()).toBe(false);
      expect(window.sessionStorage.getItem(SESSION_HINT_KEY)).toBeNull();
      unmount();
      vi.restoreAllMocks();
    }
  });
});
