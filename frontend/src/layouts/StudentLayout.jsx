import {
  ArrowLeft,
  Atom,
  Calendar,
  IdCard,
  LayoutDashboard,
  LogOut,
  Menu,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Breadcrumbs } from '../components/ui/Breadcrumbs';
import { useAuth } from '../hooks/useAuth';
import { CLUB_IDENTITY, STUDENT_NAV_ITEMS } from '../utils/constants';

const ICONS = { LayoutDashboard, IdCard, Calendar, Users, UserCog };

export function StudentLayout({ children, breadcrumbs = [{ label: 'Student Portal' }] }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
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
                  ? 'bg-[#B89A5A]/15 text-[#D8BD83] border border-[#B89A5A]/40 font-medium'
                  : 'text-[#A3A3A3] border border-transparent hover:bg-[#252525]/60 hover:text-[#F5F5F5]'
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
    <div className="min-h-screen flex bg-[#101010] text-[#F5F5F5]">
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:flex-col border-r border-[#252525] bg-[#131313]">
        <div className="flex items-center gap-2.5 border-b border-[#252525] px-5 py-4">
          <Atom className="h-5 w-5 text-[#B89A5A]" aria-hidden="true" />
          <div>
            <span className="block font-display text-sm font-bold text-[#F5F5F5]">{CLUB_IDENTITY.name}</span>
            <span className="block text-[11px] text-[#A3A3A3]">Student Portal</span>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4">{renderLinks()}</div>
        <div className="border-t border-[#252525] p-4 space-y-2.5">
          {user && (
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2 text-xs text-[#D8BD83] hover:text-[#F5F5F5] transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          )}
          <Link
            to="/"
            className="flex items-center gap-2 text-xs text-[#A3A3A3] hover:text-[#D8BD83] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Return to Public Website</span>
          </Link>
        </div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#101010]/80" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 flex w-72 flex-col border-r border-[#252525] bg-[#131313] p-4">
            <div className="flex items-center justify-between border-b border-[#252525] pb-3 mb-4">
              <span className="font-display text-sm font-bold text-[#F5F5F5]">Student Portal</span>
              <button
                type="button"
                aria-label="Close student menu"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-1.5 text-[#A3A3A3] hover:bg-[#252525]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1">{renderLinks(() => setSidebarOpen(false))}</div>
            <div className="border-t border-[#252525] pt-3 space-y-2.5">
              {user && (
                <button
                  type="button"
                  onClick={() => {
                    setSidebarOpen(false);
                    handleLogout();
                  }}
                  className="flex w-full items-center gap-2 text-xs text-[#D8BD83] hover:text-[#F5F5F5]"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              )}
              <Link
                to="/"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-2 text-xs text-[#A3A3A3] hover:text-[#D8BD83]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Return to Public Website</span>
              </Link>
            </div>
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="flex items-center justify-between gap-4 border-b border-[#252525] bg-[#101010] px-4 sm:px-6 py-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open student menu"
              className="lg:hidden rounded-lg border border-[#252525] bg-[#161616] p-2 text-[#F5F5F5]"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <Breadcrumbs items={breadcrumbs} />
          </div>
          <Badge variant="gold">{user?.role || 'Student Workspace'}</Badge>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
