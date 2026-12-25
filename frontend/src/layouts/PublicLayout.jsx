import { GlobalServerWakeBanner } from '../components/auth/ServerStatusBanner';
import { Footer } from '../components/layout/Footer';
import { Navbar } from '../components/layout/Navbar';

export function PublicLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#000000] text-[#FFFFFF]">
      <Navbar />
      <main id="main-content" className="flex-1">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <GlobalServerWakeBanner className="mt-4" />
        </div>
        {children}
      </main>
      <Footer />
    </div>
  );
}
