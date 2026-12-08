import { Navbar } from '../components/Navbar';
import { CLUB_IDENTITY } from '../utils/constants';

export function PublicLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#101010] text-[#F5F5F5]">
      <Navbar />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-[#252525] bg-[#101010] py-8 px-6">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#A3A3A3]">
          <p>
            {CLUB_IDENTITY.name} — {CLUB_IDENTITY.institution}
          </p>
          <p className="text-[#B89A5A] tracking-wide">{CLUB_IDENTITY.brandStatement}</p>
        </div>
      </footer>
    </div>
  );
}
