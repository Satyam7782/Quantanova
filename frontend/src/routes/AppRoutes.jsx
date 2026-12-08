import { Route, Routes } from 'react-router-dom';
import { AdminLayout } from '../layouts/AdminLayout';
import { PublicLayout } from '../layouts/PublicLayout';
import { StudentLayout } from '../layouts/StudentLayout';
import { DesignSystemPage } from '../pages/DesignSystemPage';
import { SectionShellPage } from '../pages/SectionShellPage';
import { AboutPage } from '../pages/public/AboutPage';
import { AchievementsPage } from '../pages/public/AchievementsPage';
import { CollaborationsPage } from '../pages/public/CollaborationsPage';
import { ContactPage } from '../pages/public/ContactPage';
import { DomainsPage } from '../pages/public/DomainsPage';
import { EventsPage } from '../pages/public/EventsPage';
import { GalleryPage } from '../pages/public/GalleryPage';
import { HomePage } from '../pages/public/HomePage';
import { MembershipPage } from '../pages/public/MembershipPage';
import { ProjectsPage } from '../pages/public/ProjectsPage';
import { ResourcesPage } from '../pages/public/ResourcesPage';
import { TeamPage } from '../pages/public/TeamPage';

export function AppRoutes() {
  return (
    <Routes>
      {/* 12 Official Public Website Sections */}
      <Route path="/" element={<PublicLayout><HomePage /></PublicLayout>} />
      <Route path="/about" element={<PublicLayout><AboutPage /></PublicLayout>} />
      <Route path="/domains" element={<PublicLayout><DomainsPage /></PublicLayout>} />
      <Route path="/events" element={<PublicLayout><EventsPage /></PublicLayout>} />
      <Route path="/team" element={<PublicLayout><TeamPage /></PublicLayout>} />
      <Route path="/membership" element={<PublicLayout><MembershipPage /></PublicLayout>} />
      <Route path="/projects" element={<PublicLayout><ProjectsPage /></PublicLayout>} />
      <Route path="/collaborations" element={<PublicLayout><CollaborationsPage /></PublicLayout>} />
      <Route path="/resources" element={<PublicLayout><ResourcesPage /></PublicLayout>} />
      <Route path="/gallery" element={<PublicLayout><GalleryPage /></PublicLayout>} />
      <Route path="/achievements" element={<PublicLayout><AchievementsPage /></PublicLayout>} />
      <Route path="/contact" element={<PublicLayout><ContactPage /></PublicLayout>} />

      {/* Design System Specimen */}
      <Route path="/design-system" element={<PublicLayout><DesignSystemPage /></PublicLayout>} />

      {/* Student Portal Layout Routes (Scheduled Phase 6) */}
      <Route
        path="/portal/*"
        element={
          <StudentLayout breadcrumbs={[{ label: 'Public', to: '/' }, { label: 'Student Portal' }]}>
            <SectionShellPage
              eyebrow="Student Workspace"
              title="Student Portal"
              description="Unified interface for student authentication, membership applications, event signups, and team coordination."
              phaseTarget="Phase 6"
            />
          </StudentLayout>
        }
      />

      {/* Admin Console Layout Routes (Scheduled Phase 6) */}
      <Route
        path="/admin/*"
        element={
          <AdminLayout breadcrumbs={[{ label: 'Public', to: '/' }, { label: 'Admin Console' }]}>
            <SectionShellPage
              eyebrow="Administration System"
              title="Admin Dashboard"
              description="Role-scoped operations console for applications, members, events, attendance exports, content, and audit logs."
              phaseTarget="Phase 6"
            />
          </AdminLayout>
        }
      />

      {/* Fallback */}
      <Route
        path="*"
        element={
          <PublicLayout>
            <SectionShellPage
              eyebrow="404"
              title="Page Not Found"
              description="The requested route does not exist on the MRU–QuantaNova platform."
              phaseTarget="Navigation"
            />
          </PublicLayout>
        }
      />
    </Routes>
  );
}
