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
    ['/', /MRU–QuantaNova/i, /Home \| MRU–QuantaNova/i],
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
    expect(document.title).toMatch(titleRegex);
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
});
