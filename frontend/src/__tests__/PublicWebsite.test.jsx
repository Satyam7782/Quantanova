import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastViewport } from '../components/ui/ToastViewport';
import { AuthProvider } from '../contexts/AuthContext';
import { ToastProvider } from '../contexts/ToastContext';
import { AppRoutes } from '../routes/AppRoutes';

function renderRoute(initialEntry) {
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

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Phase 3 Public Website (12 Sections)', () => {
  it.each([
    ['/', /MRU-QUANTANOVA CLUB/i, /Home \| MRU–QuantaNova/i],
    ['/about', /About MRU–QuantaNova/i, /About Us \| MRU–QuantaNova/i],
    ['/domains', /Technology Domains/i, /Technology Domains \| MRU–QuantaNova/i],
    ['/events', /Events, Hackathons/i, /Events & Workshops \| MRU–QuantaNova/i],
    ['/team', /Our Team & Committee Structure/i, /Our Team \| MRU–QuantaNova/i],
    ['/membership', /Student Membership/i, /Membership \| MRU–QuantaNova/i],
    ['/projects', /Projects & Research/i, /Projects & Research \| MRU–QuantaNova/i],
    ['/collaborations', /Collaborations & External Engagement/i, /Collaborations \| MRU–QuantaNova/i],
    ['/resources', /Learning Resources & Study Paths/i, /Learning Resources \| MRU–QuantaNova/i],
    ['/gallery', /Media & Event Gallery/i, /Gallery \| MRU–QuantaNova/i],
    ['/achievements', /Club & Student Achievements/i, /Achievements \| MRU–QuantaNova/i],
    ['/contact', /Contact & Collaboration Enquiry/i, /Contact Us \| MRU–QuantaNova/i],
  ])('renders %s with heading and route metadata', async (path, headingRegex, titleRegex) => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline in test'));
    renderRoute(path);
    expect(await screen.findByRole('heading', { name: headingRegex })).toBeInTheDocument();
    await waitFor(() => expect(document.title).toMatch(titleRegex));
  });

  it('filters domains on DomainsPage and displays all 5 required subsections', async () => {
    renderRoute('/domains');
    const qcButton = await screen.findByRole('button', { name: 'Quantum Computing' });
    fireEvent.click(qcButton);
    expect(screen.getByText(/Qubits, quantum gates, superposition/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Applications' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Learning Opportunities' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Club Activities' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Learning Resources' })).toBeInTheDocument();
  });

  it('displays provisional INR 500 fee notice on MembershipPage', async () => {
    renderRoute('/membership');
    expect(await screen.findByText(/Provisional — Subject to Official University Approval/i)).toBeInTheDocument();
    expect(screen.getByText(/₹500 \/ year/i)).toBeInTheDocument();
  });

  it('switches to Previous Committee Archives on TeamPage without fabricated names', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline in test'));
    renderRoute('/team');
    expect(await screen.findByText(/Faculty Coordinators/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Previous Committee Archives/i }));
    expect(screen.getByText(/Inaugural Charter Cycle/i)).toBeInTheDocument();
  });

  it('loads sample fallback events and opens detail modal on EventsPage', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline in test'));
    renderRoute('/events');
    const detailButtons = await screen.findAllByRole('button', { name: 'View Details' });
    fireEvent.click(detailButtons[0]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Register in Student Portal/i })).toBeInTheDocument();
  });

  it('validates ContactPage and shows honest error when backend API is unavailable', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Connection refused'));
    renderRoute('/contact');

    fireEvent.click(screen.getByRole('button', { name: /Send Message/i }));
    expect(screen.getByText(/Full name is required\./i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Collaboration' }));
    expect(screen.getByLabelText(/Organization \/ Institution/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'Student User' } });
    fireEvent.change(screen.getByLabelText(/Email Address/i), { target: { value: 'student@mru.edu.in' } });
    fireEvent.change(screen.getByLabelText(/Organization \/ Institution/i), { target: { value: 'Tech Lab' } });
    fireEvent.change(screen.getByLabelText(/Subject/i), { target: { value: 'Workshop Proposal' } });
    fireEvent.change(screen.getByLabelText(/Message/i), {
      target: { value: 'Interested in hosting a quantum seminar for beginners.' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Send Message/i }));
    await waitFor(() => {
      expect(screen.getByText(/Unable to Deliver Message/i)).toBeInTheDocument();
    });
  });

  it('normalizes live backend ProjectDto and supports keyword search on ProjectsPage', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({
        success: true,
        data: [
          {
            id: 11,
            domainName: 'Quantum Computing',
            title: 'Live QAOA Route Optimizer',
            summary: 'Live database project evaluating variational routing circuits.',
            details: 'Detailed protocol and reproducible benchmark scripts.',
            status: 'IN_PROGRESS',
            leadNames: 'Quantum Student Cohort',
            tags: 'qiskit,research',
            documentationUrl: 'https://example.org/qaoa-docs',
          },
        ],
      }),
    });

    renderRoute('/projects');
    expect(await screen.findByText('Live QAOA Route Optimizer')).toBeInTheDocument();
    expect(screen.getByText('Quantum Student Cohort')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Search projects/i), { target: { value: 'nonexistent' } });
    expect(screen.getByText(/No Projects Found/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Search projects/i), { target: { value: 'QAOA' } });
    expect(screen.getByText('Live QAOA Route Optimizer')).toBeInTheDocument();
  });

  it('renders working Reset Search button when DomainsPage search matches nothing', async () => {
    renderRoute('/domains');
    const searchInput = await screen.findByLabelText(/Search technology domains/i);
    fireEvent.change(searchInput, { target: { value: 'zzznonexistent' } });
    expect(screen.getByText(/No Matching Domains/i)).toBeInTheDocument();
    const resetBtn = screen.getByRole('button', { name: /Reset Search/i });
    fireEvent.click(resetBtn);
    expect(screen.queryByText(/No Matching Domains/i)).not.toBeInTheDocument();
    expect(searchInput.value).toBe('');
  });

  it('filters live public Gallery entries using ONLY All plus the 8 approved category buttons', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({
        success: true,
        data: {
          content: [
            { id: 1, title: 'Hackathon Finals', category: 'Hackathons', mediaType: 'IMAGE', imageUrl: '/img/hack.jpg' },
            { id: 2, title: 'Legacy Cohort', category: 'Team', mediaType: 'IMAGE', imageUrl: '/img/team.jpg' },
          ],
        },
      }),
    });

    renderRoute('/gallery');
    expect(await screen.findByText('Hackathon Finals')).toBeInTheDocument();
    expect(screen.getByText('Legacy Cohort')).toBeInTheDocument();

    const filterGroup = screen.getByRole('group', { name: /Filter gallery by category/i });
    const filterLabels = Array.from(filterGroup.querySelectorAll('button')).map((b) => b.textContent);
    expect(filterLabels).toEqual([
      'All',
      'Events',
      'Workshops',
      'Seminars',
      'Hackathons',
      'Competitions',
      'Club Activities',
      'Achievements',
      'Other',
    ]);

    fireEvent.click(screen.getByRole('button', { name: 'Hackathons' }));
    expect(screen.getByText('Hackathon Finals')).toBeInTheDocument();
    expect(screen.queryByText('Legacy Cohort')).not.toBeInTheDocument();
  });

  it('renders AboutPage sections without the removed Digital Platform Overview diagram', async () => {
    renderRoute('/about');
    expect(await screen.findByRole('heading', { name: /About MRU–QuantaNova/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Club History & Evolution/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Objectives/i })).toBeInTheDocument();
    expect(screen.queryByText(/Digital Platform Overview/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/MRU-QuantaNova three-tier system architecture diagram/i)).not.toBeInTheDocument();
  });

  it('renders active and archived TeamPage portrait photos in uncropped 4:5 contain frames', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({
        success: true,
        data: [
          {
            id: 1,
            fullName: 'Satyam Jaiswal',
            designation: 'Domain Lead',
            domainFocus: 'Quantum Computing',
            photoUrl: '/api/v1/uploads/files/committee/portrait-1.png',
            active: true,
          },
          {
            id: 2,
            fullName: 'Former Coordinator',
            designation: 'President',
            department: 'CSE',
            termYear: '2025-26',
            photoUrl: '/api/v1/uploads/files/committee/portrait-2.png',
            active: false,
          },
        ],
      }),
    });

    renderRoute('/team');
    const activePhoto = await screen.findByAltText('Satyam Jaiswal');
    expect(activePhoto).toHaveClass('object-contain');
    expect(activePhoto).toHaveClass('object-center');
    expect(activePhoto).not.toHaveClass('object-cover');
    expect(activePhoto.parentElement).toHaveClass('aspect-[4/5]');
    expect(activePhoto.parentElement).toHaveClass('bg-[#000000]');

    fireEvent.click(screen.getByRole('button', { name: /Previous Committee Archives/i }));
    const archivedPhoto = await screen.findByAltText('Former Coordinator');
    expect(archivedPhoto).toHaveClass('object-contain');
    expect(archivedPhoto).toHaveClass('object-center');
    expect(archivedPhoto).not.toHaveClass('object-cover');
    expect(archivedPhoto.parentElement).toHaveClass('aspect-[4/5]');
    expect(archivedPhoto.parentElement).toHaveClass('bg-[#000000]');
  });

  it('renders Hero CTAs, Core Pillars grid, and official Connect With Us links accurately without fabricating LinkedIn URL', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline in test'));
    renderRoute('/');

    expect(await screen.findByRole('heading', { name: /MRU-QUANTANOVA CLUB/i })).toBeInTheDocument();
    expect(screen.getAllByText('Future & Emerging Technologies Club').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('link', { name: /Join the Club/i })).toHaveAttribute('href', '/membership');
    expect(screen.getByRole('link', { name: /Explore Events/i })).toHaveAttribute('href', '/events');
    expect(screen.getByRole('link', { name: /Collaborate With Us/i })).toHaveAttribute(
      'href',
      '/contact?type=collaboration',
    );

    expect(screen.getByRole('heading', { name: 'OUR CORE PILLARS' })).toBeInTheDocument();
    for (const pillar of ['EXPLORE', 'RESEARCH', 'COLLABORATE', 'INNOVATE']) {
      expect(screen.getByRole('heading', { name: pillar })).toBeInTheDocument();
    }

    expect(screen.getByRole('heading', { name: 'CONNECT WITH US' })).toBeInTheDocument();
    const emailLinks = screen.getAllByRole('link', { name: /mruquantanovaclub@gmail\.com/i });
    expect(emailLinks.length).toBeGreaterThanOrEqual(1);
    emailLinks.forEach((link) => {
      expect(link).toHaveAttribute('href', 'mailto:mruquantanovaclub@gmail.com');
    });

    const instaLinks = screen.getAllByRole('link', { name: /@mru_quanta_nova/i });
    expect(instaLinks.length).toBeGreaterThanOrEqual(1);
    instaLinks.forEach((link) => {
      expect(link).toHaveAttribute('href', 'https://www.instagram.com/mru_quanta_nova/');
    });

    const linkedinLinks = screen.getAllByRole('link', { name: /MRU-QuantaNova Admin/i });
    expect(linkedinLinks.length).toBeGreaterThanOrEqual(1);
    linkedinLinks.forEach((link) => {
      expect(link).toHaveAttribute('href', 'https://www.linkedin.com/in/mru-quantanova-admin-408582423');
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    });
    expect(screen.getByText(/© MRU-QuantaNova Club\. All rights reserved\./i)).toBeInTheDocument();
  });

  it('ignores legacy placeholder system_settings overrides so official email, Instagram, and LinkedIn links remain accurate', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.includes('/admin/public-config')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => ({
            success: true,
            data: {
              siteSettings: {
                officialContactEmail: 'quantanova@mru.edu.in',
                socialInstagramUrl: 'https://instagram.com/mru-quantanova-placeholder',
                socialLinkedinUrl: '',
                homepageAnnouncementBanner: 'INNOVATE. RESEARCH. COLLABORATE. LEAD. ? Building the Future, Together.',
              },
            },
          }),
        });
      }
      return Promise.reject(new Error('Fallback sample in test'));
    });

    renderRoute('/');
    expect(await screen.findByText(/INNOVATE\. RESEARCH\. COLLABORATE\. LEAD\. · Building the Future, Together\./i)).toBeInTheDocument();
    const emailLinks = screen.getAllByRole('link', { name: /mruquantanovaclub@gmail\.com/i });
    expect(emailLinks[0]).toHaveAttribute('href', 'mailto:mruquantanovaclub@gmail.com');
    const instaLinks = screen.getAllByRole('link', { name: /@mru_quanta_nova/i });
    expect(instaLinks[0]).toHaveAttribute('href', 'https://www.instagram.com/mru_quanta_nova/');
    const linkedinLinks = screen.getAllByRole('link', { name: /MRU-QuantaNova Admin/i });
    expect(linkedinLinks[0]).toHaveAttribute('href', 'https://www.linkedin.com/in/mru-quantanova-admin-408582423');
  });

  it('renders production NotFoundPage without development scaffolding copy on unknown routes', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline in test'));
    renderRoute('/unknown-p1-route');

    expect(await screen.findByRole('heading', { level: 1, name: /404 — Page Not Found/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Back to Home/i })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: /Explore Events/i })).toHaveAttribute('href', '/events');
    expect(screen.queryByText(/Design Layout Ready/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Inspect Design System/i })).not.toBeInTheDocument();
  });

  it('redirects /announcements safely to HomePage instead of rendering 404', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline in test'));
    renderRoute('/announcements');

    expect(await screen.findByRole('heading', { level: 1, name: /MRU-QUANTANOVA CLUB/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1, name: /404 — Page Not Found/i })).not.toBeInTheDocument();
  });

  it('transitions Upcoming Events from loading to empty state independently when /events returns []', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.endsWith('/events')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => ({ success: true, data: { content: [], totalElements: 0 } }),
        });
      }
      // Keep secondary endpoints pending to verify /events does not remain blocked by them
      return new Promise(() => {});
    });

    renderRoute('/');
    expect(await screen.findByText(/No Upcoming Events Scheduled/i)).toBeInTheDocument();
    expect(screen.queryByText(/Checking upcoming club events\.\.\./i)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Browse Events Calendar/i })).toHaveAttribute('href', '/events');
  });

  it('displays upcoming events and excludes completed/cancelled events on HomePage success', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.endsWith('/events')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => ({
            success: true,
            data: {
              content: [
                {
                  id: 101,
                  title: 'Quantum Circuit Design Lab',
                  description: 'Hands-on Qiskit gates session.',
                  seatLimit: 60,
                  eventDatetime: '2027-03-10T10:00:00Z',
                  eventStatus: 'UPCOMING',
                  allowTeamRegistration: false,
                },
                {
                  id: 102,
                  title: 'Cancelled Old Session',
                  description: 'Should not show in upcoming.',
                  seatLimit: 30,
                  eventDatetime: '2026-01-10T10:00:00Z',
                  eventStatus: 'CANCELLED',
                  allowTeamRegistration: false,
                },
              ],
            },
          }),
        });
      }
      return Promise.reject(new Error('Offline secondary'));
    });

    renderRoute('/');
    expect(await screen.findByText('Quantum Circuit Design Lab')).toBeInTheDocument();
    expect(screen.queryByText('Cancelled Old Session')).not.toBeInTheDocument();
    expect(screen.queryByText(/Checking upcoming club events\.\.\./i)).not.toBeInTheDocument();
  });

  it('renders Upcoming Events error state with working retry instead of staying stuck loading', async () => {
    let eventAttempt = 0;
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.endsWith('/events')) {
        eventAttempt += 1;
        if (eventAttempt === 1) {
          return Promise.reject(new Error('Network unavailable'));
        }
        return Promise.resolve({
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => ({
            success: true,
            data: {
              content: [
                {
                  id: 201,
                  title: 'Recovered Buildathon',
                  description: 'Loaded after retry.',
                  seatLimit: 80,
                  eventDatetime: '2027-04-01T10:00:00Z',
                  eventStatus: 'UPCOMING',
                  allowTeamRegistration: true,
                },
              ],
            },
          }),
        });
      }
      return Promise.reject(new Error('Offline secondary'));
    });

    renderRoute('/');
    expect(await screen.findByText(/Unable to Load Upcoming Events/i)).toBeInTheDocument();
    expect(screen.queryByText(/Checking upcoming club events\.\.\./i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Try Again/i }));
    expect(await screen.findByText('Recovered Buildathon')).toBeInTheDocument();
  });

  it('aborts hanging apiRequest calls cleanly when timeoutMs elapses', async () => {
    const { apiRequest } = await import('../services/apiClient');
    vi.spyOn(globalThis, 'fetch').mockImplementation((_url, init) => {
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const abortErr = new Error('Aborted');
          abortErr.name = 'AbortError';
          reject(abortErr);
        });
      });
    });

    await expect(apiRequest('/events', { timeoutMs: 25, skipAuthRetry: true })).rejects.toMatchObject({
      code: 'REQUEST_TIMEOUT',
      isTimeout: true,
    });
  });

  it('displays full uncropped portrait, landscape, square, and high-res Gallery images in cards and Open Preview modal', async () => {
    const samplePhotos = [
      {
        id: 60001,
        title: 'photo',
        category: 'Workshops',
        mediaType: 'IMAGE',
        albumName: 'Event 2026',
        imageUrl: '/api/v1/uploads/files/gallery/ede846d3-d348-421d-94fc-a0d107fafb89.png',
        filePath: '/api/v1/uploads/files/gallery/ede846d3-d348-421d-94fc-a0d107fafb89.png',
      },
      {
        id: 60002,
        title: 'Portrait Event Capture',
        category: 'Events',
        mediaType: 'IMAGE',
        imageUrl: '/api/v1/uploads/files/gallery/portrait.jpg',
      },
      {
        id: 60003,
        title: 'Square Competition Moment',
        category: 'Competitions',
        mediaType: 'IMAGE',
        imageUrl: '/api/v1/uploads/files/gallery/square.webp',
      },
    ];

    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({
        success: true,
        data: { content: samplePhotos, totalPages: 1 },
      }),
    });

    renderRoute('/gallery');
    const cardImg = await screen.findByAltText('photo');
    expect(cardImg).toHaveClass('object-contain', 'object-center', 'max-h-full', 'max-w-full', 'w-auto', 'h-auto');
    expect(cardImg).not.toHaveClass('object-cover');
    expect(cardImg.parentElement).toHaveClass('bg-[#000000]', 'flex', 'items-center', 'justify-center');

    for (const title of ['Portrait Event Capture', 'Square Competition Moment']) {
      const img = screen.getByAltText(title);
      expect(img).toHaveClass('object-contain', 'object-center');
      expect(img).not.toHaveClass('object-cover');
    }

    // Filter category check then return to All and open Preview
    fireEvent.click(screen.getByRole('button', { name: 'Workshops' }));
    expect(screen.getByAltText('photo')).toBeInTheDocument();
    expect(screen.queryByAltText('Portrait Event Capture')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Open Preview/i }));
    const dialog = screen.getByRole('dialog');
    const previewImgs = dialog.querySelectorAll('img');
    expect(previewImgs).toHaveLength(1);
    const previewImg = previewImgs[0];
    expect(previewImg).toHaveClass('object-contain', 'object-center', 'max-w-full', 'w-auto', 'h-auto', 'max-h-[66vh]');
    expect(previewImg).not.toHaveClass('object-cover', 'aspect-video');
    expect(previewImg.parentElement).toHaveClass('bg-[#000000]', 'flex', 'items-center', 'justify-center');
    expect(screen.getByRole('link', { name: /Open Original Media/i })).toHaveAttribute(
      'href',
      '/api/v1/uploads/files/gallery/ede846d3-d348-421d-94fc-a0d107fafb89.png',
    );

    fireEvent.click(screen.getByRole('button', { name: /Close Preview/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
