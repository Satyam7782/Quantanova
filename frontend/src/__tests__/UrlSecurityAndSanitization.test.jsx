import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../contexts/ToastContext';
import { AchievementsPage } from '../pages/public/AchievementsPage';
import { GalleryPage } from '../pages/public/GalleryPage';
import { ProjectsPage } from '../pages/public/ProjectsPage';
import { ResourcesPage } from '../pages/public/ResourcesPage';
import { resolveAuthorizedDownloadTarget, resolveMediaUrl } from '../services/apiClient';
import { publicService } from '../services/publicService';
import { isExternalOrApiUrl, isSafeAppRelativePath, sanitizeSafeHref } from '../utils/urlSecurity';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('URI scheme sanitization and F-02 regression coverage', () => {
  it('blocks dangerous schemes and protocol-relative URLs while preserving safe HTTP(S) and app paths', () => {
    const unsafePayloads = [
      '',
      '   ',
      'javascript:alert(1)',
      '  JaVaScRiPt:alert(document.cookie)',
      'jav\tascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'blob:https://evil.example/id',
      'vbscript:msgbox(1)',
      'file:///etc/passwd',
      '//evil.example/phish',
      '/javascript:alert(1)',
      '/api/v1/../../secret',
      'https:\\\\evil.example',
      'https://user:pass@evil.example/login',
      'example.org/missing-scheme',
    ];

    for (const payload of unsafePayloads) {
      expect(sanitizeSafeHref(payload)).toBe('');
      expect(sanitizeSafeHref(payload, { allowRelative: true })).toBe('');
      expect(resolveMediaUrl(payload, 'https://quantanova-api.onrender.com/api/v1')).toBe('');
      expect(isExternalOrApiUrl(payload)).toBe(false);
    }

    expect(isSafeAppRelativePath('/resources')).toBe(true);
    expect(isSafeAppRelativePath('//evil.example')).toBe(false);
    expect(sanitizeSafeHref('/resources')).toBe('');
    expect(sanitizeSafeHref('/resources', { allowRelative: true })).toBe('/resources');
    expect(sanitizeSafeHref('/api/v1/uploads/files/gallery/550e8400-e29b-41d4-a716-446655440000.png')).toBe(
      '/api/v1/uploads/files/gallery/550e8400-e29b-41d4-a716-446655440000.png',
    );
    expect(sanitizeSafeHref('https://github.com/Satyam7782/Quantanova')).toBe(
      'https://github.com/Satyam7782/Quantanova',
    );
    expect(sanitizeSafeHref('http://localhost:5173/demo')).toBe('http://localhost:5173/demo');
    expect(isExternalOrApiUrl('https://github.com/Satyam7782/Quantanova')).toBe(true);
    expect(isExternalOrApiUrl('/api/v1/uploads/files/resources/doc.pdf')).toBe(true);
    expect(resolveMediaUrl('/api/v1/uploads/files/avatars/avatar.png', 'https://quantanova-api.onrender.com/api/v1')).toBe(
      'https://quantanova-api.onrender.com/api/v1/uploads/files/avatars/avatar.png',
    );
  });

  it('rejects javascript:, data:, and control-char schemes in resolveAuthorizedDownloadTarget', () => {
    for (const bad of ['javascript:alert(1)', 'jav\tascript:alert(1)', 'data:text/html,hi']) {
      expect(() => resolveAuthorizedDownloadTarget(bad, 'https://quantanova-api.onrender.com/api/v1')).toThrow();
    }
    const ok = resolveAuthorizedDownloadTarget(
      '/api/v1/uploads/files/resources/doc.pdf',
      'https://quantanova-api.onrender.com/api/v1',
    );
    expect(ok.targetUrl).toBe('https://quantanova-api.onrender.com/api/v1/uploads/files/resources/doc.pdf');
    expect(ok.isApiOrigin).toBe(true);
  });

  it('does not render unsafe proofUrl links in AchievementsPage', async () => {
    vi.spyOn(publicService, 'getAchievements').mockResolvedValue({
      source: 'api',
      items: [
        {
          id: 1,
          title: 'Malicious Proof',
          category: 'Recognitions',
          description: 'Injected proof scheme',
          recipients: 'Test Squad',
          achievedDate: '2026-04-01',
          proofUrl: 'javascript:alert(1)',
        },
        {
          id: 2,
          title: 'Verified Hackathon Win',
          category: 'Competition Winners',
          description: 'Legitimate HTTPS proof',
          recipients: 'Quantum Team',
          achievedDate: '2026-04-02',
          proofUrl: 'https://example.org/certificate/123',
        },
      ],
    });

    render(
      <MemoryRouter>
        <AchievementsPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Malicious Proof')).toBeInTheDocument();
    });

    const links = screen.getAllByRole('link', { name: /Verification Link/i });
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute('href', 'https://example.org/certificate/123');
  });

  it('blocks unsafe resourceUrl and filePath anchors in ResourcesPage', async () => {
    vi.spyOn(publicService, 'getResources').mockResolvedValue({
      source: 'api',
      items: [
        {
          id: 10,
          title: 'Unsafe Links Resource',
          domainName: 'Quantum Computing',
          resourceType: 'GUIDE',
          difficultyLevel: 'BEGINNER',
          description: 'Bad link test',
          membersOnly: false,
          filePath: 'javascript:alert(1)',
          resourceUrl: 'data:text/html,<script>alert(1)</script>',
        },
        {
          id: 11,
          title: 'Safe Quantum Guide',
          domainName: 'Quantum Computing',
          resourceType: 'GUIDE',
          difficultyLevel: 'BEGINNER',
          description: 'Legit guide',
          membersOnly: false,
          filePath: '/api/v1/uploads/files/resources/guide.pdf',
          resourceUrl: 'https://learning.quantum.ibm.com/',
        },
      ],
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <ResourcesPage />
        </ToastProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Unsafe Links Resource')).toBeInTheDocument();
    });

    const downloads = screen.getAllByRole('link', { name: /Download File/i });
    expect(downloads).toHaveLength(1);
    expect(downloads[0].getAttribute('href')).toContain('/api/v1/uploads/files/resources/guide.pdf');

    const externals = screen.getAllByRole('link', { name: /Open Resource/i });
    expect(externals).toHaveLength(1);
    expect(externals[0]).toHaveAttribute('href', 'https://learning.quantum.ibm.com/');
  });

  it('sanitizes project documentation and repository links in ProjectsPage', async () => {
    vi.spyOn(publicService, 'getProjects').mockResolvedValue({
      source: 'api',
      items: [
        {
          id: 21,
          title: 'Unsafe Project Links',
          summary: 'XSS scheme resilience',
          details: 'Full technical writeup',
          domain: 'Cybersecurity',
          leads: 'Security Lead',
          status: 'COMPLETED',
          documentationUrl: 'javascript:alert(1)',
          repoUrl: 'vbscript:msgbox(1)',
        },
      ],
    });

    render(
      <MemoryRouter>
        <ProjectsPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Unsafe Project Links')).toBeInTheDocument();
    });

    const cardDocLink = screen.getByRole('link', { name: /Documentation/i });
    expect(cardDocLink).toHaveAttribute('href', '/resources');

    fireEvent.click(screen.getByRole('button', { name: /Inspect/i }));
    await waitFor(() => {
      expect(screen.getByText('Full technical writeup')).toBeInTheDocument();
    });

    expect(screen.queryByRole('link', { name: /Repository/i })).toBeNull();
  });

  it('omits unsafe media URLs from GalleryPage modal Open Original Media anchor', async () => {
    vi.spyOn(publicService, 'getGallery').mockResolvedValue({
      source: 'api',
      items: [
        {
          id: 31,
          title: 'Injected Gallery Item',
          category: 'Events',
          mediaType: 'IMAGE',
          imageUrl: 'javascript:alert(1)',
          caption: 'Clean lab caption',
        },
      ],
    });

    render(
      <MemoryRouter>
        <GalleryPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Injected Gallery Item')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Open Preview/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Close Preview/i })).toBeInTheDocument();
    });

    expect(screen.queryByRole('link', { name: /Open Original Media/i })).toBeNull();
  });
});
