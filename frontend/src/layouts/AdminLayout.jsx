import {
  ArrowLeft,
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
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useContext, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { GlobalServerWakeBanner } from '../components/auth/ServerStatusBanner';
import { HeaderAccountBar } from '../components/layout/HeaderAccountBar';
import { ClubEmblem } from '../components/quantum/ClubEmblem';
import { Breadcrumbs } from '../components/ui/Breadcrumbs';
import { RoleBadge } from '../components/ui/RoleBadge';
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
  User,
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
    if (item.roles && !item.roles.includes(displayRole)) return false;
    if (item.permissions && !item.permissions.some((perm) => hasAdminPermission(displayRole, perm))) {
      return false;
    }
    return true;
  };

  const renderGroups = (onNavigate) => (
    <nav aria-label="Admin navigation" className="space-y-5">
      {ADMIN_NAV_GROUPS.map((group) => {
        const visibleItems = group.items.filter(canSeeItem);
        if (!visibleItems.length) return null;
        return (
          <div key={group.heading}>
            <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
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
                          ? 'bg-[#D4AF37]/15 text-[#F5B041] border border-[#D4AF37]/40 font-medium'
                          : 'text-[#B8B8B8] border border-transparent hover:bg-[#141414]/60 hover:text-[#FFFFFF]'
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
    <div className="min-h-screen flex bg-[#000000] text-[#FFFFFF]">
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:flex-col border-r border-[#D4AF37]/25 bg-[#0A0A0A]">
        <div className="flex items-center gap-2.5 border-b border-[#D4AF37]/25 px-5 py-4">
          <ClubEmblem size={30} animated={false} decorative />
          <div>
            <span className="block font-display text-sm font-bold text-[#FFFFFF]">{CLUB_IDENTITY.shortName}</span>
            <span className="block text-[11px] text-[#B8B8B8]">Administration</span>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-3.5">{renderGroups()}</div>
        <div className="border-t border-[#D4AF37]/25 p-4">
          <Link
            to="/"
            className="flex items-center gap-2 text-xs text-[#B8B8B8] hover:text-[#F5B041] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Public Website</span>
          </Link>
        </div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#000000]/80" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 flex w-72 flex-col border-r border-[#D4AF37]/25 bg-[#0A0A0A] p-4 overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#D4AF37]/25 pb-3 mb-4">
              <span className="font-display text-sm font-bold text-[#FFFFFF]">Admin Console</span>
              <button
                type="button"
                aria-label="Close admin menu"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-1.5 text-[#B8B8B8] hover:bg-[#141414]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1">{renderGroups(() => setSidebarOpen(false))}</div>
            <div className="border-t border-[#D4AF37]/25 pt-3 mt-4">
              <Link
                to="/"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-2 text-xs text-[#B8B8B8] hover:text-[#F5B041]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Public Website</span>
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
              aria-label="Open admin menu"
              className="lg:hidden shrink-0 rounded-lg border border-[#D4AF37]/25 bg-[#0A0A0A] p-2 text-[#FFFFFF]"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <Breadcrumbs items={breadcrumbs} className="min-w-0 flex-1" />
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {auth?.user ? <HeaderAccountBar /> : <RoleBadge role={displayRole} />}
            {auth?.user && (
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sign Out"
                title="Sign Out"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#D4AF37]/25 px-2 sm:px-2.5 py-1.5 sm:py-1 text-xs text-[#B8B8B8] hover:border-[#D4AF37] hover:text-[#FFFFFF] transition-colors"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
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
