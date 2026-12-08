import { Atom } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CLUB_IDENTITY, PUBLIC_SECTIONS } from '../../utils/constants';

export function Footer() {
  const firstHalf = PUBLIC_SECTIONS.slice(0, 6);
  const secondHalf = PUBLIC_SECTIONS.slice(6);

  return (
    <footer className="border-t border-[#252525] bg-[#101010] text-[#A3A3A3]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-[#F5F5F5]">
              <Atom className="h-5 w-5 text-[#B89A5A]" aria-hidden="true" />
              <span className="font-display text-sm font-bold tracking-wider">{CLUB_IDENTITY.name}</span>
            </div>
            <p className="text-xs leading-relaxed text-[#A3A3A3]">{CLUB_IDENTITY.institution}</p>
            <p className="text-xs font-medium tracking-wider text-[#B89A5A]">{CLUB_IDENTITY.tagline}</p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F5F5F5] mb-3">
              Platform
            </h3>
            <ul className="space-y-2 text-xs">
              {firstHalf.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="hover:text-[#D8BD83] transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F5F5F5] mb-3">
              Community
            </h3>
            <ul className="space-y-2 text-xs">
              {secondHalf.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="hover:text-[#D8BD83] transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F5F5F5] mb-3">
              Portals &amp; Architecture
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/portal" className="hover:text-[#D8BD83] transition-colors">
                  Student Portal
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-[#D8BD83] transition-colors">
                  Admin Dashboard
                </Link>
              </li>
              <li>
                <Link to="/design-system" className="hover:text-[#D8BD83] transition-colors">
                  UI/UX Design System
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="gold-rule my-8" />

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <p>{CLUB_IDENTITY.name} · {CLUB_IDENTITY.category}</p>
          <p className="text-[#D8BD83]">{CLUB_IDENTITY.brandStatement}</p>
        </div>
      </div>
    </footer>
  );
}
