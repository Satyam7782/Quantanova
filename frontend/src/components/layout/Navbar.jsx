import { ChevronDown, Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { PUBLIC_SECTIONS } from '../../utils/constants';
import { ClubEmblem } from '../quantum/ClubEmblem';
import { Button } from '../ui/Button';
import { HeaderAccountBar } from './HeaderAccountBar';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef(null);
  const { isAuthenticated, isAdmin, logout } = useAuth();

  const primaryLinks = PUBLIC_SECTIONS.filter((item) => item.primary);
  const secondaryLinks = PUBLIC_SECTIONS.filter((item) => !item.primary);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        setMoreOpen(false);
      }
    }
    function handleOutsideClick(e) {
      if (moreRef.current && !moreRef.current.contains(e.target)) {
        setMoreOpen(false);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, []);

  const navLinkClass = ({ isActive }) =>
    `text-sm transition-colors duration-150 ${
      isActive ? 'text-[#F5B041] font-medium' : 'text-[#B8B8B8] hover:text-[#F5B041]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#D4AF37]/25 bg-[#000000]/92 backdrop-blur-md">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-[#F5B041] focus:px-3 focus:py-1.5 focus:text-xs focus:font-semibold focus:text-[#000000]"
      >
        Skip to content
      </a>

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 py-3">
        <Link to="/" className="flex items-center gap-3 shrink-0 group">
          <div className="rounded-full p-0.5 transition-shadow duration-200 group-hover:shadow-[0_0_16px_rgba(245,176,65,0.4)]">
            <ClubEmblem size={40} animated={false} decorative />
          </div>
          <div>
            <span className="block font-display text-sm font-bold tracking-wider uppercase text-[#FFFFFF] group-hover:text-[#F5B041] transition-colors">
              MRU-<span className="text-[#F5B041]">QUANTANOVA CLUB</span>
            </span>
            <span className="block text-[11px] text-[#B8B8B8]">Malla Reddy University</span>
          </div>
        </Link>

        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6">
          {primaryLinks.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className={navLinkClass}>
              {item.label}
            </NavLink>
          ))}

          <div ref={moreRef} className="relative">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen((prev) => !prev)}
              className="inline-flex items-center gap-1 text-sm text-[#B8B8B8] hover:text-[#F5B041] transition-colors"
            >
              <span>More</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${moreOpen ? 'rotate-180 text-[#F5B041]' : ''}`}
                aria-hidden="true"
              />
            </button>

            {moreOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-3 w-56 rounded-xl border border-[#D4AF37]/30 bg-[#0A0A0A]/95 p-1.5 backdrop-blur-md shadow-qn-elevated"
              >
                {secondaryLinks.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    role="menuitem"
                    onClick={() => setMoreOpen(false)}
                    className={({ isActive }) =>
                      `block rounded-lg px-3 py-2 text-sm transition-colors ${
                        isActive
                          ? 'bg-[#D4AF37]/15 text-[#F5B041] font-medium'
                          : 'text-[#FFFFFF] hover:bg-[#D4AF37]/10 hover:text-[#F5B041]'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
                <div className="my-1 h-px bg-[#D4AF37]/20" />
                <NavLink
                  to="/design-system"
                  role="menuitem"
                  onClick={() => setMoreOpen(false)}
                  className="block rounded-lg px-3 py-2 text-xs text-[#D4AF37] hover:bg-[#D4AF37]/10 hover:text-[#F5B041]"
                >
                  Design System Specimen
                </NavLink>
              </div>
            )}
          </div>
        </nav>

        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          {isAuthenticated ? (
            <>
              <HeaderAccountBar />
              <Button to="/portal" variant="outline" size="sm">
                Student Portal
              </Button>
              {isAdmin && (
                <Button to="/admin" variant="primary" size="sm">
                  Admin
                </Button>
              )}
              <Button onClick={logout} variant="ghost" size="sm">
                Sign Out
              </Button>
            </>
          ) : (
            <>
              <Button to="/login" variant="outline" size="sm">
                Sign In
              </Button>
              <Button to="/register" variant="primary" size="sm">
                Register
              </Button>
            </>
          )}
        </div>

        <div className="flex lg:hidden items-center gap-2 shrink-0">
          {isAuthenticated && <HeaderAccountBar />}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#D4AF37]/35 bg-[#0A0A0A] text-[#FFFFFF] hover:border-[#F5B041] hover:text-[#F5B041] transition-colors"
          >
            {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-[#D4AF37]/25 bg-[#000000]/95 backdrop-blur-md px-4 py-4">
          {isAuthenticated && (
            <div className="mb-3 flex items-center justify-end border-b border-[#D4AF37]/20 pb-3">
              <HeaderAccountBar compact onProfileNavigate={() => setMobileOpen(false)} />
            </div>
          )}
          <nav aria-label="Mobile navigation" className="grid grid-cols-2 gap-2">
            {PUBLIC_SECTIONS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm transition-colors ${
                    isActive
                      ? 'bg-[#D4AF37]/15 text-[#F5B041] font-medium border border-[#D4AF37]/30'
                      : 'text-[#B8B8B8] hover:bg-[#0A0A0A] hover:text-[#F5B041]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-4 flex flex-wrap gap-2 border-t border-[#D4AF37]/20 pt-4">
            {isAuthenticated ? (
              <>
                <Button to="/portal" onClick={() => setMobileOpen(false)} variant="outline" size="sm" className="flex-1">
                  Student Portal
                </Button>
                {isAdmin && (
                  <Button to="/admin" onClick={() => setMobileOpen(false)} variant="primary" size="sm" className="flex-1">
                    Admin Console
                  </Button>
                )}
                <Button
                  onClick={() => {
                    setMobileOpen(false);
                    logout();
                  }}
                  variant="outline"
                  size="sm"
                  className="w-full"
                >
                  Sign Out
                </Button>
              </>
            ) : (
              <>
                <Button to="/login" onClick={() => setMobileOpen(false)} variant="outline" size="sm" className="flex-1">
                  Sign In
                </Button>
                <Button to="/register" onClick={() => setMobileOpen(false)} variant="primary" size="sm" className="flex-1">
                  Register
                </Button>
              </>
            )}
            <Button to="/design-system" onClick={() => setMobileOpen(false)} variant="ghost" size="sm" className="w-full">
              Design System
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
