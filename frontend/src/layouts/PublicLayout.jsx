import { Footer } from '../components/layout/Footer';
import { Navbar } from '../components/layout/Navbar';

export function PublicLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#101010] text-[#F5F5F5]">
      <Navbar />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
}
