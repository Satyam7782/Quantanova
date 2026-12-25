import { ArrowLeft, Calendar, IdCard, LayoutDashboard, LogOut, Menu, User, UserCog, Users, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { GlobalServerWakeBanner } from '../components/auth/ServerStatusBanner';
import { HeaderAccountBar } from '../components/layout/HeaderAccountBar';
import { ClubEmblem } from '../components/quantum/ClubEmblem';
import { Badge } from '../components/ui/Badge';
import { Breadcrumbs } from '../components/ui/Breadcrumbs';
import { useAuth } from '../hooks/useAuth';
import { CLUB_IDENTITY, STUDENT_NAV_ITEMS } from '../utils/constants';

const ICONS = { LayoutDashboard, IdCard, Calendar, Users, User, UserCog };

export function StudentLayout({ children, breadcrumbs = [{ label: 'Student Portal' }] }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    navigate('/login', { replace: true });
    await logout();
  }

  const renderLinks = (onNavigate) => (
    <nav aria-label="Student portal navigation" className="space-y-1">
      {STUDENT_NAV_ITEMS.map((item) => {
        const Icon = ICONS[item.icon] || LayoutDashboard;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/portal'}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                isActive
                  ? 'bg-[#D4AF37]/15 text-[#F5B041] border border-[#D4AF37]/40 font-medium'
                  : 'text-[#B8B8B8] border border-transparent hover:bg-[#141414]/60 hover:text-[#FFFFFF]'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-[#000000] text-[#FFFFFF]">
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:flex-col border-r border-[#D4AF37]/25 bg-[#0A0A0A]">
        <div className="flex items-center gap-2.5 border-b border-[#D4AF37]/25 px-5 py-4">
          <ClubEmblem size={30} animated={false} decorative />
          <div>
            <span className="block font-display text-sm font-bold text-[#FFFFFF]">{CLUB_IDENTITY.shortName}</span>
            <span className="block text-[11px] text-[#B8B8B8]">Student Portal</span>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4">{renderLinks()}</div>
        <div className="border-t border-[#D4AF37]/25 p-4 space-y-2.5">
          {user && (
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2 text-xs text-[#F5B041] hover:text-[#FFFFFF] transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          )}
          <Link
            to="/"
            className="flex items-center gap-2 text-xs text-[#B8B8B8] hover:text-[#F5B041] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Return to Public Website</span>
          </Link>
        </div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#000000]/80" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 flex w-72 flex-col border-r border-[#D4AF37]/25 bg-[#0A0A0A] p-4">
            <div className="flex items-center justify-between border-b border-[#D4AF37]/25 pb-3 mb-4">
              <span className="font-display text-sm font-bold text-[#FFFFFF]">Student Portal</span>
              <button
                type="button"
                aria-label="Close student menu"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-1.5 text-[#B8B8B8] hover:bg-[#141414]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1">{renderLinks(() => setSidebarOpen(false))}</div>
            <div className="border-t border-[#D4AF37]/25 pt-3 space-y-2.5">
              {user && (
                <button
                  type="button"
                  onClick={() => {
                    setSidebarOpen(false);
                    handleLogout();
                  }}
                  className="flex w-full items-center gap-2 text-xs text-[#F5B041] hover:text-[#FFFFFF]"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              )}
              <Link
                to="/"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-2 text-xs text-[#B8B8B8] hover:text-[#F5B041]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Return to Public Website</span>
              </Link>
            </div>
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="flex items-center justify-between gap-2 sm:gap-4 border-b border-[#D4AF37]/25 bg-[#000000] px-3 sm:px-6 py-3 sm:py-3.5">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open student menu"
              className="lg:hidden shrink-0 rounded-lg border border-[#D4AF37]/25 bg-[#0A0A0A] p-2 text-[#FFFFFF]"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <Breadcrumbs items={breadcrumbs} className="min-w-0 flex-1" />
          </div>
          <div className="shrink-0">
            {user ? <HeaderAccountBar /> : <Badge variant="gold">Student Workspace</Badge>}
          </div>
        </header>

        <main className="flex-1 min-w-0 overflow-x-hidden p-4 sm:p-6 lg:p-8">
          <GlobalServerWakeBanner className="mb-4" />
          {children}
        </main>
      </div>
    </div>
  );
}
