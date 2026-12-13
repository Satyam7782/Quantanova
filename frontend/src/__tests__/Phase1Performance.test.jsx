import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastViewport } from '../components/ui/ToastViewport';
import { AuthProvider, clearSessionHint, setSessionHint } from '../contexts/AuthContext';
import { PublicConfigProvider } from '../contexts/PublicConfigContext';
import { ToastProvider } from '../contexts/ToastContext';
import { AppRoutes } from '../routes/AppRoutes';
import {
  configureAuthTransport,
  downloadAuthorizedFile,
  resolveAuthorizedDownloadTarget,
} from '../services/apiClient';
import { resetPublicConfigInFlight } from '../services/publicService';

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

afterEach(() => {
  clearSessionHint();
  resetPublicConfigInFlight();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('Phase 1 Zero-Cost Frontend API Request Reduction', () => {
  it('avoids /auth/csrf and /auth/refresh and deduplicates /admin/public-config on anonymous homepage visit', async () => {
    const calledPaths = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      calledPaths.push(target);
      if (target.includes('/admin/public-config')) {
        return Promise.resolve(
          jsonResponse({
            success: true,
            data: {
              membershipFeeEnabled: false,
              siteSettings: { officialContactEmail: 'mruquantanovaclub@gmail.com' },
              notes: { mailDeliveryEnabled: 'false' },
            },
          }),
        );
      }
      if (target.includes('/events') || target.includes('/projects') || target.includes('/achievements')) {
        return Promise.resolve(jsonResponse({ success: true, data: [] }));
      }
      return Promise.resolve(jsonResponse({ success: true, data: {} }));
    });

    render(
      <ToastProvider>
        <PublicConfigProvider>
          <AuthProvider>
            <MemoryRouter initialEntries={['/']}>
              <AppRoutes />
              <ToastViewport />
            </MemoryRouter>
          </AuthProvider>
        </PublicConfigProvider>
      </ToastProvider>,
    );

    expect(await screen.findByRole('heading', { name: /Upcoming Events/i })).toBeInTheDocument();
    await waitFor(() => {
      const publicConfigCalls = calledPaths.filter((p) => p.includes('/admin/public-config'));
      expect(publicConfigCalls).toHaveLength(1);
    });

    expect(calledPaths.filter((p) => p.includes('/auth/csrf'))).toHaveLength(0);
    expect(calledPaths.filter((p) => p.includes('/auth/refresh'))).toHaveLength(0);
  });

  it('restores authenticated session via refresh only when session hint exists', async () => {
    setSessionHint();
    const calledPaths = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      calledPaths.push(target);
      if (target.includes('/auth/csrf')) {
        return Promise.resolve(jsonResponse({ success: true, data: { token: 'csrf-1' } }));
      }
      if (target.includes('/auth/refresh')) {
        return Promise.resolve(
          jsonResponse({
            success: true,
            data: {
              accessToken: 'jwt-restored',
              user: { id: 10, fullName: 'Student Member', email: 'm@mru.edu.in', role: 'STUDENT' },
            },
          }),
        );
      }
      return Promise.resolve(jsonResponse({ success: true, data: {} }));
    });

    render(
      <ToastProvider>
        <PublicConfigProvider>
          <AuthProvider>
            <MemoryRouter initialEntries={['/login']}>
              <AppRoutes />
              <ToastViewport />
            </MemoryRouter>
          </AuthProvider>
        </PublicConfigProvider>
      </ToastProvider>,
    );

    await waitFor(() => {
      expect(calledPaths.filter((p) => p.includes('/auth/refresh'))).toHaveLength(1);
    });
  });
});

describe('AUDIT-MEDIA-01 Authorized Resource Downloads & Origin Security', () => {
  const SAMPLE_RESOURCE_PATH = '/api/v1/uploads/files/resources/11111111-1111-1111-1111-111111111111.pdf';
  const PROD_API_BASE = 'https://quantanova-api.onrender.com/api/v1';

  afterEach(() => {
    configureAuthTransport({ getToken: () => null, onRefresh: null });
    delete URL.createObjectURL;
    delete URL.revokeObjectURL;
  });

  it('normalizes relative /api/v1, absolute API URLs, and relative endpoints without duplicating /api/v1', () => {
    expect(resolveAuthorizedDownloadTarget(SAMPLE_RESOURCE_PATH, PROD_API_BASE)).toEqual({
      targetUrl: `https://quantanova-api.onrender.com${SAMPLE_RESOURCE_PATH}`,
      isApiOrigin: true,
    });
    expect(resolveAuthorizedDownloadTarget(SAMPLE_RESOURCE_PATH, '/api/v1')).toEqual({
      targetUrl: SAMPLE_RESOURCE_PATH,
      isApiOrigin: true,
    });
    expect(
      resolveAuthorizedDownloadTarget(`https://quantanova-api.onrender.com${SAMPLE_RESOURCE_PATH}`, PROD_API_BASE),
    ).toEqual({
      targetUrl: `https://quantanova-api.onrender.com${SAMPLE_RESOURCE_PATH}`,
      isApiOrigin: true,
    });
    expect(resolveAuthorizedDownloadTarget('/admin/export/members?status=ACTIVE', PROD_API_BASE)).toEqual({
      targetUrl: 'https://quantanova-api.onrender.com/api/v1/admin/export/members?status=ACTIVE',
      isApiOrigin: true,
    });
    expect(resolveAuthorizedDownloadTarget('https://cdn.example.org/guide.pdf', PROD_API_BASE)).toEqual({
      targetUrl: 'https://cdn.example.org/guide.pdf',
      isApiOrigin: false,
    });
    expect(resolveAuthorizedDownloadTarget('//evil.example.org/api/v1/uploads/files/x.pdf', PROD_API_BASE)).toEqual({
      targetUrl: '//evil.example.org/api/v1/uploads/files/x.pdf',
      isApiOrigin: false,
    });
  });

  it('attaches Authorization & restricts 401 refresh retry strictly to configured API origin', async () => {
    let activeToken = 'initial-jwt';
    const onRefresh = vi.fn().mockImplementation(async () => {
      activeToken = 'refreshed-jwt';
      return activeToken;
    });
    configureAuthTransport({ getToken: () => activeToken, onRefresh });

    URL.createObjectURL = vi.fn(() => 'blob:mock-pdf');
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const fetchCalls = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
      fetchCalls.push({ url: String(url), headers: init?.headers || {}, credentials: init?.credentials });
      if (String(url).startsWith('https://external.example.org/')) {
        return Promise.resolve(new Response('Unauthorized', { status: 401 }));
      }
      if (fetchCalls.filter((c) => c.url.includes(SAMPLE_RESOURCE_PATH)).length === 1) {
        return Promise.resolve(new Response('Expired', { status: 401 }));
      }
      return Promise.resolve(new Response('%PDF-1.7', { status: 200, headers: { 'Content-Type': 'application/pdf' } }));
    });

    await downloadAuthorizedFile(SAMPLE_RESOURCE_PATH, 'guide.pdf', { baseUrl: PROD_API_BASE });

    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(fetchCalls[0]).toEqual({
      url: `https://quantanova-api.onrender.com${SAMPLE_RESOURCE_PATH}`,
      headers: { Authorization: 'Bearer initial-jwt' },
      credentials: 'include',
    });
    expect(fetchCalls[1]).toEqual({
      url: `https://quantanova-api.onrender.com${SAMPLE_RESOURCE_PATH}`,
      headers: { Authorization: 'Bearer refreshed-jwt' },
      credentials: 'include',
    });

    await expect(
      downloadAuthorizedFile('https://external.example.org/secret.pdf', 'secret.pdf', { baseUrl: PROD_API_BASE }),
    ).rejects.toMatchObject({ status: 401 });

    const externalCall = fetchCalls[fetchCalls.length - 1];
    expect(externalCall.headers.Authorization).toBeUndefined();
    expect(externalCall.credentials).toBe('omit');
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('clicks Download Member File on ResourcesPage for authenticated member without double /api/v1 and preserves public links', async () => {
    setSessionHint();
    URL.createObjectURL = vi.fn(() => 'blob:member-resource');
    URL.revokeObjectURL = vi.fn();
    const clickedDownloads = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function recordClick() {
      clickedDownloads.push(this.getAttribute('download'));
    });

    const requestedUrls = [];
    let memberDownloadAuthHeader = null;

    vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
      const target = String(url);
      requestedUrls.push({ target, auth: init?.headers?.Authorization || null });
      if (target.includes('/auth/refresh')) {
        return Promise.resolve(
          jsonResponse({
            success: true,
            data: {
              accessToken: 'member-jwt-token',
              user: { id: 22, fullName: 'Active Member', email: 'member@mru.edu.in', role: 'MEMBER' },
            },
          }),
        );
      }
      if (target.includes('/admin/public-config')) {
        return Promise.resolve(jsonResponse({ success: true, data: { membershipFeeEnabled: false, siteSettings: {} } }));
      }
      if (target.endsWith('/resources')) {
        return Promise.resolve(
          jsonResponse({
            success: true,
            data: {
              content: [
                {
                  id: 101,
                  domainName: 'Quantum Computing',
                  title: 'Member Quantum Notes',
                  resourceType: 'DOCUMENT',
                  difficultyLevel: 'INTERMEDIATE',
                  description: 'Internal study sheet for active members.',
                  filePath: SAMPLE_RESOURCE_PATH,
                  membersOnly: true,
                  published: true,
                },
                {
                  id: 102,
                  domainName: 'Cloud Computing',
                  title: 'Public Syllabus Guide',
                  resourceType: 'DOCUMENT',
                  difficultyLevel: 'BEGINNER',
                  description: 'Open access syllabus.',
                  filePath: '/api/v1/uploads/files/resources/22222222-2222-2222-2222-222222222222.pdf',
                  membersOnly: false,
                  published: true,
                },
              ],
            },
          }),
        );
      }
      if (target.includes(SAMPLE_RESOURCE_PATH)) {
        memberDownloadAuthHeader = init?.headers?.Authorization || null;
        return Promise.resolve(new Response('%PDF-1.7', { status: 200, headers: { 'Content-Type': 'application/pdf' } }));
      }
      return Promise.resolve(jsonResponse({ success: true, data: {} }));
    });

    render(
      <ToastProvider>
        <PublicConfigProvider>
          <AuthProvider>
            <MemoryRouter initialEntries={['/resources']}>
              <AppRoutes />
              <ToastViewport />
            </MemoryRouter>
          </AuthProvider>
        </PublicConfigProvider>
      </ToastProvider>,
    );

    const memberDownloadBtn = await screen.findByRole('button', { name: /Download Member File/i });
    const publicDownloadLink = screen.getByRole('link', { name: /^Download File$/i });
    expect(publicDownloadLink).toHaveAttribute(
      'href',
      '/api/v1/uploads/files/resources/22222222-2222-2222-2222-222222222222.pdf',
    );

    fireEvent.click(memberDownloadBtn);

    await waitFor(() => {
      expect(clickedDownloads).toContain('11111111-1111-1111-1111-111111111111.pdf');
    });

    const downloadCalls = requestedUrls.filter((c) => c.target.includes('/uploads/files/resources/'));
    expect(downloadCalls).toHaveLength(1);
    expect(downloadCalls[0].target).toBe(SAMPLE_RESOURCE_PATH);
    expect(downloadCalls[0].target).not.toContain('/api/v1/api/v1');
    expect(memberDownloadAuthHeader).toBe('Bearer member-jwt-token');
  });

  it('displays visible error toast when member resource download fails instead of failing silently', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.includes('/admin/public-config')) {
        return Promise.resolve(jsonResponse({ success: true, data: { membershipFeeEnabled: false, siteSettings: {} } }));
      }
      if (target.endsWith('/resources')) {
        return Promise.resolve(
          jsonResponse({
            success: true,
            data: {
              content: [
                {
                  id: 103,
                  domainName: 'Cybersecurity',
                  title: 'Restricted Research Pack',
                  resourceType: 'DOCUMENT',
                  difficultyLevel: 'ADVANCED',
                  description: 'Requires active membership.',
                  filePath: SAMPLE_RESOURCE_PATH,
                  membersOnly: true,
                  published: true,
                },
              ],
            },
          }),
        );
      }
      if (target.includes(SAMPLE_RESOURCE_PATH)) {
        return Promise.resolve(
          jsonResponse({ success: false, code: 'ACCESS_DENIED', message: 'Active membership required' }, 403),
        );
      }
      return Promise.resolve(jsonResponse({ success: true, data: {} }));
    });

    render(
      <ToastProvider>
        <PublicConfigProvider>
          <AuthProvider>
            <MemoryRouter initialEntries={['/resources']}>
              <AppRoutes />
              <ToastViewport />
            </MemoryRouter>
          </AuthProvider>
        </PublicConfigProvider>
      </ToastProvider>,
    );

    const memberBtn = await screen.findByRole('button', { name: /Download Member File/i });
    fireEvent.click(memberBtn);

    expect(await screen.findByText(/Access Restricted/i)).toBeInTheDocument();
    expect(screen.getByText(/Active club membership or authorized permissions are required/i)).toBeInTheDocument();
  });
});
