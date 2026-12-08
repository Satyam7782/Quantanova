import { Atom } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CLUB_IDENTITY } from '../utils/constants';

export function Navbar() {
  return (
    <header className="border-b border-[#252525] bg-[#101010]/95 sticky top-0 z-30">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link to="/" className="flex items-center gap-3 text-[#F5F5F5]">
          <Atom className="h-6 w-6 text-[#B89A5A]" aria-hidden="true" />
          <div>
            <span className="block text-sm font-semibold tracking-wider text-[#F5F5F5]">
              {CLUB_IDENTITY.name}
            </span>
            <span className="block text-xs text-[#A3A3A3]">Malla Reddy University</span>
          </div>
        </Link>
        <nav aria-label="Primary navigation" className="flex items-center gap-6 text-sm text-[#A3A3A3]">
          <Link to="/" className="hover:text-[#D8BD83] transition-colors">
            Overview
          </Link>
          <a href="#domains" className="hover:text-[#D8BD83] transition-colors">
            Domains
          </a>
        </nav>
      </div>
    </header>
  );
}
