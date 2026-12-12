import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastViewport } from '../components/ui/ToastViewport';
import { AuthProvider } from '../contexts/AuthContext';
import { ToastProvider } from '../contexts/ToastContext';
import { AppRoutes } from '../routes/AppRoutes';

function renderAs(role, initialEntry) {
  vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
    const target = String(url);
    if (target.includes('/auth/csrf')) return jsonRes({ success: true });
    if (target.includes('/auth/refresh')) {
      return jsonRes({
        success: true,
        data: {
          accessToken: 'admin-jwt',
          user: { id: 1, fullName: `${role} Lead`, email: `${role.toLowerCase()}@mru.edu.in`, role },
        },
      });
    }
    if (target.includes('/admin/dashboard')) {
      return jsonRes({
        success: true,
        data: {
          totalUsers: 80,
          activeMembers: 35,
          pendingApplications: 4,
          approvedApplications: 36,
          rejectedApplications: 3,
          upcomingEvents: 5,
          totalEventRegistrations: 142,
          openContactMessages: 2,
          publishedProjects: 6,
          membershipFeeEnabled: false,
          recentActivities: [
            {
              id: 1,
              actorRole: 'SUPER_ADMIN',
              action: 'ADMIN_LOGIN',
              targetEntity: 'users',
              targetId: '1',
              createdAt: '2026-12-09T10:00:00Z',
            },
          ],
        },
      });
    }
    if (target.includes('/users/admin') && init?.method === 'POST') {
      const body = JSON.parse(init.body);
      return jsonRes({ success: true, data: { id: 99, ...body, active: true } }, 201);
    }
    if (target.includes('/recovery-token') && init?.method === 'POST') {
      return jsonRes({
        success: true,
        data: {
          userId: 1,
          email: 'super@mru.edu.in',
          expiresAt: '2026-12-10T01:00:00Z',
          recoveryToken: 'sample-single-use-assisted-token',
        },
      }, 201);
    }
    if (target.includes('/users')) {
      return jsonRes({
        success: true,
        data: {
          content: [
            { id: 1, fullName: 'Super Admin', email: 'super@mru.edu.in', role: 'SUPER_ADMIN', active: true },
          ],
          totalPages: 1,
        },
      });
    }
    if (target.includes('/admin/settings/official_contact_email') && init?.method === 'PUT') {
      return jsonRes({ success: true, data: { settingKey: 'official_contact_email', settingValue: 'club@mru.edu.in' } });
    }
    if (target.includes('/admin/settings')) {
      return jsonRes({
        success: true,
        data: [
          {
            settingKey: 'official_contact_email',
            settingValue: 'quantanova@mru.edu.in',
            description: 'Official contact email',
          },
        ],
      });
    }
    if (target.includes('/admin/audit-logs')) {
      return jsonRes({
        success: true,
        data: {
          content: [
            {
              id: 500,
              actorUserId: 1,
              actorRole: 'SUPER_ADMIN',
              action: 'PROJECT_PUBLISHED',
              targetEntity: 'projects',
              targetId: '12',
              ipAddress: '127.0.0.1',
              createdAt: '2026-12-09T12:00:00Z',
            },
          ],
          totalPages: 1,
        },
      });
    }
    if (target.includes('/domains')) {
      return jsonRes({ success: true, data: [{ id: 1, name: 'Quantum Computing', slug: 'quantum-computing' }] });
    }
    if (target.includes('/projects/admin')) {
      return jsonRes({
        success: true,
        data: {
          content: [
            {
              id: 12,
              domainId: 1,
              domainName: 'Quantum Computing',
              title: 'VQE Research',
              leadNames: 'Neha',
              tags: 'Qiskit',
              status: 'PROPOSED',
              published: false,
            },
          ],
          totalPages: 1,
        },
      });
    }
    if (target.includes('/committee')) {
      return jsonRes({
        success: true,
        data: [
          {
            id: 5,
            fullName: 'Dr. Faculty',
            designation: 'Faculty Advisor',
            department: 'CSE',
            termYear: '2026-2027',
            active: true,
          },
        ],
      });
    }
    if (target.includes('/announcements/admin')) {
      return jsonRes({
        success: true,
        data: [
          {
            id: 9,
            title: 'Symposium CFP',
            content: 'Call for papers',
            priority: 'HIGH',
            published: true,
            archived: false,
          },
        ],
      });
    }
    if (target.includes('/contact')) {
      return jsonRes({
        success: true,
        data: {
          content: [
            {
              id: 21,
              senderName: 'Partner Lead',
              senderEmail: 'partner@example.org',
              subject: 'Workshop Partnership',
              inquiryType: 'COLLABORATION',
              message: 'Joint quantum seminar enquiry',
              status: 'NEW',
            },
          ],
          totalPages: 1,
        },
      });
    }
    return jsonRes({ success: true, data: { content: [], totalPages: 1 } });
  });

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

function jsonRes(body, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }),
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Phase 7 Complete Admin Dashboard & Content Management', () => {
  it('renders live analytics and recent audit feed on /admin', async () => {
    renderAs('SUPER_ADMIN', '/admin');
    expect(await screen.findByText('142')).toBeInTheDocument();
    expect(screen.getByText('36')).toBeInTheDocument();
    expect(screen.getByText('ADMIN_LOGIN')).toBeInTheDocument();
  });

  it('scopes admin sidebar links cleanly for EVENT_ADMIN vs SUPER_ADMIN', async () => {
    renderAs('EVENT_ADMIN', '/admin');
    expect(await screen.findByRole('link', { name: /Events & Attendance/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Members/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Users & Roles/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Audit Logs/i })).not.toBeInTheDocument();
  });

  it('allows SUPER_ADMIN to provision admin accounts on /admin/users without losing input focus while typing', async () => {
    renderAs('SUPER_ADMIN', '/admin/users');
    expect(await screen.findByText('super@mru.edu.in')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Create Admin Account/i }));

    const fullNameInput = screen.getByLabelText(/Full Name/i);
    fullNameInput.focus();
    for (const partial of ['N', 'Ne', 'New', 'New ', 'New Event Lead']) {
      fireEvent.change(fullNameInput, { target: { value: partial } });
      expect(document.activeElement).toBe(fullNameInput);
    }

    const emailInput = screen.getByLabelText(/Institutional Email/i);
    emailInput.focus();
    for (const partial of ['l', 'le', 'lead@mru.edu.in']) {
      fireEvent.change(emailInput, { target: { value: partial } });
      expect(document.activeElement).toBe(emailInput);
    }

    fireEvent.change(screen.getByLabelText(/ID \/ Code/i), { target: { value: 'MRU-ADM-02' } });
    fireEvent.change(screen.getByLabelText(/Department/i), { target: { value: 'Computer Science' } });
    fireEvent.change(screen.getByLabelText(/Assigned Admin Role/i), { target: { value: 'EVENT_ADMIN' } });
    fireEvent.change(screen.getByLabelText(/Temporary Password/i), { target: { value: 'StrongPass@99' } });
    fireEvent.click(screen.getByRole('button', { name: /^Create Admin$/i }));

    await waitFor(() => {
      expect(screen.getByText(/Administrator Provisioned/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Recovery Token/i }));
    expect(await screen.findByText('sample-single-use-assisted-token')).toBeInTheDocument();
  });

  it('validates Provision Administrator Account modal and closes cleanly via Cancel button', async () => {
    renderAs('SUPER_ADMIN', '/admin/users');
    expect(await screen.findByText('super@mru.edu.in')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Create Admin Account/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Create Admin$/i }));
    expect(await screen.findByText(/8\+ character password are required/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Cancel$/i }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('displays locked institutional branding and updates editable settings on /admin/settings', async () => {
    renderAs('SUPER_ADMIN', '/admin/settings');
    expect(await screen.findByText(/Protected Institutional Branding/i)).toBeInTheDocument();
    expect(screen.getByText('official_contact_email')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Save$/i }));
    await waitFor(() => {
      expect(screen.getByText(/Setting Updated/i)).toBeInTheDocument();
    });
  });

  it('renders projects, committee, announcements, contact inbox, and audit logs', async () => {
    renderAs('SUPER_ADMIN', '/admin/audit-logs');
    expect(await screen.findByText('PROJECT_PUBLISHED')).toBeInTheDocument();

    renderAs('SUPER_ADMIN', '/admin/projects');
    expect(await screen.findByText('VQE Research')).toBeInTheDocument();

    renderAs('SUPER_ADMIN', '/admin/committee');
    expect(await screen.findByText('Dr. Faculty')).toBeInTheDocument();

    renderAs('SUPER_ADMIN', '/admin/announcements');
    expect(await screen.findByText('Symposium CFP')).toBeInTheDocument();

    renderAs('SUPER_ADMIN', '/admin/messages');
    expect(await screen.findByText('Workshop Partnership')).toBeInTheDocument();
  });

  it('uploads gallery media up to 100MB images / 500MB videos without manual Content-Type and rejects oversized files', async () => {
    let uploadedHeaders = null;
    let uploadedBodyIsFormData = false;
    const galleryItems = [];

    vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
      const target = String(url);
      if (target.includes('/auth/csrf')) return jsonRes({ success: true });
      if (target.includes('/auth/refresh')) {
        return jsonRes({
          success: true,
          data: {
            accessToken: 'admin-jwt',
            user: { id: 1, fullName: 'Super Admin', email: 'super@mru.edu.in', role: 'SUPER_ADMIN' },
          },
        });
      }
      if (target.includes('/uploads/gallery') && init?.method === 'POST') {
        uploadedHeaders = init.headers;
        uploadedBodyIsFormData = init.body instanceof FormData;
        return jsonRes({
          success: true,
          data: {
            folder: 'gallery',
            fileName: 'sample.jpg',
            url: '/api/v1/uploads/files/gallery/sample.jpg',
            contentType: 'image/jpeg',
            sizeBytes: 1200,
          },
        }, 201);
      }
      if (target.includes('/gallery') && init?.method === 'POST') {
        const body = JSON.parse(init.body);
        const created = { id: 77, ...body };
        galleryItems.push(created);
        return jsonRes({ success: true, data: created }, 201);
      }
      if (target.includes('/gallery')) {
        return jsonRes({ success: true, data: { content: galleryItems, totalPages: 1 } });
      }
      return jsonRes({ success: true, data: { content: [], totalPages: 1 } });
    });

    render(
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={['/admin/gallery']}>
            <AppRoutes />
            <ToastViewport />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>,
    );

    fireEvent.click(await screen.findByRole('button', { name: /Add Media/i }));
    const adminFilterOptions = Array.from(screen.getByLabelText(/Filter by category/i).querySelectorAll('option')).map(
      (o) => o.textContent,
    );
    expect(adminFilterOptions).toEqual([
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
    expect(screen.getByText(/Max 100 MB for JPG\/JPEG\/PNG\/WebP images; max 500 MB for MP4\/WebM videos\./i)).toBeInTheDocument();
    const mediaTypeSelect = screen.getByLabelText(/^Media Type/i);
    fireEvent.change(mediaTypeSelect, { target: { value: 'VIDEO' } });
    expect(screen.getByRole('note')).toHaveTextContent(/Large Video Advisory:.*50 MB/i);
    fireEvent.change(mediaTypeSelect, { target: { value: 'IMAGE' } });
    const fileInput = document.querySelector('input[type="file"]');

    // > 100 MB image rejected client-side
    const hugeImg = new File(['x'], 'huge.png', { type: 'image/png' });
    Object.defineProperty(hugeImg, 'size', { value: 101 * 1024 * 1024 });
    fireEvent.change(fileInput, { target: { files: [hugeImg] } });
    expect(await screen.findByText(/Image exceeds maximum permitted limit of 100 MB\./i)).toBeInTheDocument();

    // > 500 MB video rejected client-side
    const hugeVid = new File(['x'], 'huge.mp4', { type: 'video/mp4' });
    Object.defineProperty(hugeVid, 'size', { value: 501 * 1024 * 1024 });
    fireEvent.change(fileInput, { target: { files: [hugeVid] } });
    expect(await screen.findByText(/Video exceeds maximum permitted limit of 500 MB\./i)).toBeInTheDocument();

    // Valid image under 100 MB uploads via FormData cleanly without manual Content-Type
    const validJpg = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], 'club.jpg', { type: 'image/jpeg' });
    Object.defineProperty(validJpg, 'size', { value: 25 * 1024 * 1024 });
    fireEvent.change(fileInput, { target: { files: [validJpg] } });

    await waitFor(() => {
      expect(uploadedBodyIsFormData).toBe(true);
    });
    expect(uploadedHeaders?.['Content-Type']).toBeUndefined();
    expect(uploadedHeaders?.Authorization).toBe('Bearer admin-jwt');

    fireEvent.change(screen.getByLabelText(/Media Title/i), { target: { value: 'Workshop Photo' } });

    // Category dropdown is mandatory and contains ONLY the 8 approved options in exact order (no "All" or removed categories)
    const categorySelect = screen.getByLabelText(/^Category/i);
    expect(categorySelect.tagName).toBe('SELECT');
    const optionValues = Array.from(categorySelect.querySelectorAll('option')).map((opt) => opt.textContent);
    expect(optionValues).toEqual([
      'Select a category',
      'Events',
      'Workshops',
      'Seminars',
      'Hackathons',
      'Competitions',
      'Club Activities',
      'Achievements',
      'Other',
    ]);
    expect(optionValues).not.toContain('All');
    expect(optionValues).not.toContain('Campus Life');
    expect(optionValues).not.toContain('Team Activities');
    expect(optionValues).not.toContain('Projects & Research');

    fireEvent.click(screen.getByRole('button', { name: /Save Media/i }));
    expect(await screen.findByText(/Title, category, and media URL\/upload are required\./i)).toBeInTheDocument();

    fireEvent.change(categorySelect, { target: { value: 'Club Activities' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Media/i }));
    expect(await screen.findByText('Workshop Photo')).toBeInTheDocument();
    expect(screen.getAllByText('Club Activities').some((el) => el.tagName === 'SPAN')).toBe(true);
  });

  it('preserves existing legacy category options when editing an existing Gallery item', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.includes('/auth/csrf')) return jsonRes({ success: true });
      if (target.includes('/auth/refresh')) {
        return jsonRes({
          success: true,
          data: {
            accessToken: 'admin-jwt',
            user: { id: 1, fullName: 'Super Admin', email: 'super@mru.edu.in', role: 'SUPER_ADMIN' },
          },
        });
      }
      if (target.includes('/gallery')) {
        return jsonRes({
          success: true,
          data: {
            content: [
              {
                id: 88,
                title: 'Legacy Archive Photo',
                category: 'Team',
                mediaType: 'IMAGE',
                imageUrl: '/api/v1/uploads/files/gallery/legacy.jpg',
                caption: 'Inaugural cohort',
              },
            ],
            totalPages: 1,
          },
        });
      }
      return jsonRes({ success: true, data: { content: [], totalPages: 1 } });
    });

    render(
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={['/admin/gallery']}>
            <AppRoutes />
            <ToastViewport />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>,
    );

    expect(await screen.findByText('Legacy Archive Photo')).toBeInTheDocument();
    const adminImg = screen.getByAltText('Legacy Archive Photo');
    expect(adminImg).toHaveClass('object-contain', 'object-center');
    expect(adminImg).not.toHaveClass('object-cover');
    fireEvent.click(screen.getByRole('button', { name: /^Edit$/i }));
    const categorySelect = screen.getByLabelText(/^Category/i);
    expect(categorySelect.value).toBe('Team');
    expect(categorySelect).toHaveTextContent('Team (Existing)');
  });

  it('uses mandatory Designation and Domain Focus dropdowns in Add Committee Member and preserves legacy values on edit', async () => {
    const committeeRows = [
      {
        id: 3,
        fullName: 'Satyam Jaiswal',
        designation: 'Domain Lead',
        domainFocus: 'Tech lead',
        department: 'CSE',
        termYear: '2026-2027',
        displayOrder: 0,
        active: true,
      },
    ];
    let lastCreatedPayload = null;

    vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
      const target = String(url);
      if (target.includes('/auth/csrf')) return jsonRes({ success: true });
      if (target.includes('/auth/refresh')) {
        return jsonRes({
          success: true,
          data: {
            accessToken: 'admin-jwt',
            user: { id: 1, fullName: 'Super Admin', email: 'super@mru.edu.in', role: 'SUPER_ADMIN' },
          },
        });
      }
      if (target.includes('/committee') && init?.method === 'POST') {
        lastCreatedPayload = JSON.parse(init.body);
        const created = { id: 14, ...lastCreatedPayload };
        committeeRows.push(created);
        return jsonRes({ success: true, data: created }, 201);
      }
      if (target.includes('/committee')) {
        return jsonRes({ success: true, data: [...committeeRows] });
      }
      return jsonRes({ success: true, data: { content: [], totalPages: 1 } });
    });

    render(
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={['/admin/committee']}>
            <AppRoutes />
            <ToastViewport />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>,
    );

    expect(await screen.findByText('Satyam Jaiswal')).toBeInTheDocument();

    // Edit legacy record preserves legacy domainFocus option without breaking
    fireEvent.click(screen.getByRole('button', { name: /^Edit$/i }));
    const editDomainSelect = screen.getByLabelText(/^Domain Focus/i);
    expect(editDomainSelect.tagName).toBe('SELECT');
    expect(editDomainSelect.value).toBe('Tech lead');
    expect(editDomainSelect).toHaveTextContent('Tech lead (Existing)');
    fireEvent.click(screen.getByRole('button', { name: /^Cancel$/i }));

    // Open Add Committee Member modal -> inspect exact dropdown options & mandatory validation
    fireEvent.click(screen.getByRole('button', { name: /Add Committee Member/i }));

    const designationSelect = screen.getByLabelText(/^Designation/i);
    const domainFocusSelect = screen.getByLabelText(/^Domain Focus/i);
    expect(designationSelect.tagName).toBe('SELECT');
    expect(domainFocusSelect.tagName).toBe('SELECT');
    expect(designationSelect).toBeRequired();
    expect(domainFocusSelect).toBeRequired();

    const designationLabels = Array.from(designationSelect.querySelectorAll('option')).map((o) => o.textContent);
    expect(designationLabels).toEqual([
      'Select designation',
      'President',
      'Vice President',
      'Secretary',
      'Joint Secretary',
      'Treasurer',
      'Technical Lead',
      'Domain Lead',
      'Event Coordinator',
      'Research Lead',
      'Media & Design Lead',
      'Marketing & Outreach Lead',
      'Member',
    ]);

    const domainLabels = Array.from(domainFocusSelect.querySelectorAll('option')).map((o) => o.textContent);
    expect(domainLabels).toEqual([
      'Select domain focus',
      'Quantum Computing',
      'Artificial Intelligence',
      'Machine Learning',
      'Robotics & Automation',
      'Cybersecurity',
      'Cloud Computing',
      'Internet of Things (IoT)',
      'Blockchain',
      'Emerging Technologies',
      'Research & Innovation',
      'General',
    ]);

    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'Ananya Sharma' } });
    fireEvent.change(designationSelect, { target: { value: 'Technical Lead' } });

    // Submit with missing Domain Focus -> blocked with validation toast
    fireEvent.click(screen.getByRole('button', { name: /Save Profile/i }));
    expect(await screen.findByText(/Full name, designation, and domain focus are required\./i)).toBeInTheDocument();
    expect(lastCreatedPayload).toBeNull();

    // Select Domain Focus and submit -> saved cleanly
    fireEvent.change(domainFocusSelect, { target: { value: 'Internet of Things (IoT)' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Profile/i }));

    await waitFor(() => {
      expect(lastCreatedPayload?.designation).toBe('Technical Lead');
      expect(lastCreatedPayload?.domainFocus).toBe('Internet of Things (IoT)');
    });
    expect(await screen.findByText('Ananya Sharma')).toBeInTheDocument();
  });
});
