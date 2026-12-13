import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, clearSessionHint, setSessionHint } from '../contexts/AuthContext';
import { AdminLayout } from '../layouts/AdminLayout';
import { PublicLayout } from '../layouts/PublicLayout';
import { StudentLayout } from '../layouts/StudentLayout';

afterEach(() => {
  clearSessionHint();
  vi.restoreAllMocks();
});

describe('Three Interface Layouts & Responsive Navigation', () => {
  it('renders PublicLayout with mobile navigation toggle and footer links', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline'));
    render(
      <AuthProvider>
        <MemoryRouter>
          <PublicLayout>
            <div>Public Content</div>
          </PublicLayout>
        </MemoryRouter>
      </AuthProvider>,
    );
    expect(screen.getByText('Public Content')).toBeInTheDocument();
    const menuToggle = screen.getByRole('button', { name: /Open navigation menu/i });
    fireEvent.click(menuToggle);
    expect(screen.getByRole('navigation', { name: 'Mobile navigation' })).toBeInTheDocument();
  });

  it('renders StudentLayout with sidebar navigation and mobile drawer toggle', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline'));
    render(
      <AuthProvider>
        <MemoryRouter>
          <StudentLayout breadcrumbs={[{ label: 'Portal' }, { label: 'Membership' }]}>
            <div>Student Content</div>
          </StudentLayout>
        </MemoryRouter>
      </AuthProvider>,
    );
    expect(await screen.findByText('Student Workspace')).toBeInTheDocument();
    expect(screen.getByText('Student Content')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Open student menu/i }));
    expect(screen.getByRole('button', { name: /Close student menu/i })).toBeInTheDocument();
  });

  it('renders AdminLayout with grouped navigation and role badge', () => {
    render(
      <MemoryRouter>
        <AdminLayout roleLabel="SUPER_ADMIN">
          <div>Admin Content</div>
        </AdminLayout>
      </MemoryRouter>,
    );
    expect(screen.getByText('SUPER_ADMIN')).toBeInTheDocument();
    expect(screen.getByText('Control Center')).toBeInTheDocument();
    expect(screen.getByText('Audit Logs')).toBeInTheDocument();
  });

  it('renders high-contrast primary gold Admin CTA in desktop and mobile PublicLayout navbars', async () => {
    setSessionHint();
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (String(url).includes('/auth/refresh')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              success: true,
              data: {
                accessToken: 'admin-jwt',
                user: { id: 1, fullName: 'Super Admin', email: 'super@mru.edu.in', role: 'SUPER_ADMIN' },
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      return Promise.resolve(new Response(JSON.stringify({ success: true, data: {} }), { status: 200 }));
    });

    render(
      <AuthProvider>
        <MemoryRouter>
          <PublicLayout>
            <div>Authenticated Home</div>
          </PublicLayout>
        </MemoryRouter>
      </AuthProvider>,
    );

    const desktopAdminLink = await screen.findByRole('link', { name: /^Admin$/i });
    expect(desktopAdminLink.className).toMatch(/from-\[#D4AF37\]/);
    expect(desktopAdminLink.className).toMatch(/text-\[#000000\]/);
    expect(desktopAdminLink.className).not.toMatch(/bg-\[#0A0A0A\]/);

    fireEvent.click(screen.getByRole('button', { name: /Open navigation menu/i }));
    const mobileAdminLink = screen.getByRole('link', { name: /Admin Console/i });
    expect(mobileAdminLink.className).toMatch(/from-\[#D4AF37\]/);
    expect(mobileAdminLink.className).toMatch(/text-\[#000000\]/);
  });
});
