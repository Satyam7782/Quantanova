import {
  ArrowLeft,
  Atom,
  Award,
  BookOpen,
  Calendar,
  ClipboardCheck,
  Cpu,
  FileText,
  Image,
  Inbox,
  KeyRound,
  LogOut,
  Megaphone,
  Menu,
  Network,
  Shield,
  SlidersHorizontal,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useContext, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Breadcrumbs } from '../components/ui/Breadcrumbs';
import { AuthContext } from '../contexts/AuthContext';
import { ADMIN_NAV_GROUPS, CLUB_IDENTITY, hasAdminPermission } from '../utils/constants';

const ADMIN_ICONS = {
  Shield,
  ClipboardCheck,
  Users,
  Calendar,
  Network,
  Inbox,
  Cpu,
  BookOpen,
  Award,
  Megaphone,
  Image,
  UserCheck,
  KeyRound,
  SlidersHorizontal,
  FileText,
};

export function AdminLayout({
  children,
  breadcrumbs = [{ label: 'Admin Console' }],
  roleLabel,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const auth = useContext(AuthContext);
  const navigate = useNavigate();
  const displayRole = roleLabel || auth?.user?.role || 'Admin Console';

  async function handleLogout() {
    if (auth?.logout) {
      navigate('/login', { replace: true });
      await auth.logout();
    }
  }

  const canSeeItem = (item) => {
    if (!item.permissions && !item.roles) return true;
    if (!displayRole || displayRole === 'Admin Console') return true;
    if (item.roles && item.roles.includes(displayRole)) return true;
    if (item.permissions && item.permissions.some((perm) => hasAdminPermission(displayRole, perm))) {
      return true;
    }
    return false;
  };

  const renderGroups = (onNavigate) => (
    <nav aria-label="Admin navigation" className="space-y-5">
      {ADMIN_NAV_GROUPS.map((group) => {
        const visibleItems = group.items.filter(canSeeItem);
        if (!visibleItems.length) return null;
        return (
          <div key={group.heading}>
            <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#B89A5A]">
              {group.heading}
            </p>
            <div className="space-y-0.5">
              {visibleItems.map((item) => {
                const Icon = ADMIN_ICONS[item.icon] || Shield;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/admin'}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs transition-colors ${
                        isActive
                          ? 'bg-[#B89A5A]/15 text-[#D8BD83] border border-[#B89A5A]/40 font-medium'
                          : 'text-[#A3A3A3] border border-transparent hover:bg-[#252525]/60 hover:text-[#F5F5F5]'
                      }`
                    }
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-[#101010] text-[#F5F5F5]">
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:flex-col border-r border-[#252525] bg-[#121212]">
        <div className="flex items-center gap-2.5 border-b border-[#252525] px-5 py-4">
          <Atom className="h-5 w-5 text-[#B89A5A]" aria-hidden="true" />
          <div>
            <span className="block font-display text-sm font-bold text-[#F5F5F5]">{CLUB_IDENTITY.name}</span>
            <span className="block text-[11px] text-[#A3A3A3]">Administration</span>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-3.5">{renderGroups()}</div>
        <div className="border-t border-[#252525] p-4">
          <Link
            to="/"
            className="flex items-center gap-2 text-xs text-[#A3A3A3] hover:text-[#D8BD83] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Public Website</span>
          </Link>
        </div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#101010]/80" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 flex w-72 flex-col border-r border-[#252525] bg-[#121212] p-4 overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#252525] pb-3 mb-4">
              <span className="font-display text-sm font-bold text-[#F5F5F5]">Admin Console</span>
              <button
                type="button"
                aria-label="Close admin menu"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-1.5 text-[#A3A3A3] hover:bg-[#252525]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1">{renderGroups(() => setSidebarOpen(false))}</div>
            <div className="border-t border-[#252525] pt-3 mt-4">
              <Link
                to="/"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-2 text-xs text-[#A3A3A3] hover:text-[#D8BD83]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Public Website</span>
              </Link>
            </div>
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        <header className="flex items-center justify-between gap-4 border-b border-[#252525] bg-[#101010] px-4 sm:px-6 py-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden rounded-lg border border-[#252525] bg-[#161616] p-2 text-[#F5F5F5]"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <Breadcrumbs items={breadcrumbs} />
          </div>
          <div className="flex items-center gap-2.5">
            <Badge variant="gold">{displayRole}</Badge>
            {auth?.user && (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#252525] px-2.5 py-1 text-xs text-[#A3A3A3] hover:border-[#B89A5A] hover:text-[#F5F5F5] transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
