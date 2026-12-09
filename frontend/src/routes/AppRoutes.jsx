import { Route, Routes } from 'react-router-dom';
import { AdminLayout } from '../layouts/AdminLayout';
import { PublicLayout } from '../layouts/PublicLayout';
import { StudentLayout } from '../layouts/StudentLayout';
import { DesignSystemPage } from '../pages/DesignSystemPage';
import { SectionShellPage } from '../pages/SectionShellPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage';
import { PortalEventsPage } from '../pages/portal/PortalEventsPage';
import { PortalMembershipPage } from '../pages/portal/PortalMembershipPage';
import { PortalOverviewPage } from '../pages/portal/PortalOverviewPage';
import { PortalProfilePage } from '../pages/portal/PortalProfilePage';
import { PortalTeamsPage } from '../pages/portal/PortalTeamsPage';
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
import { ProtectedRoute } from './ProtectedRoute';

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

      {/* Authentication Routes */}
      <Route path="/login" element={<PublicLayout><LoginPage /></PublicLayout>} />
      <Route path="/register" element={<PublicLayout><RegisterPage /></PublicLayout>} />
      <Route path="/forgot-password" element={<PublicLayout><ForgotPasswordPage /></PublicLayout>} />
      <Route path="/reset-password" element={<PublicLayout><ResetPasswordPage /></PublicLayout>} />

      {/* Design System Specimen */}
      <Route path="/design-system" element={<PublicLayout><DesignSystemPage /></PublicLayout>} />

      {/* Protected Student Portal Routes */}
      <Route
        path="/portal"
        element={
          <ProtectedRoute>
            <StudentLayout breadcrumbs={[{ label: 'Public', to: '/' }, { label: 'Dashboard' }]}>
              <PortalOverviewPage />
            </StudentLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/portal/membership"
        element={
          <ProtectedRoute>
            <StudentLayout breadcrumbs={[{ label: 'Portal', to: '/portal' }, { label: 'Membership' }]}>
              <PortalMembershipPage />
            </StudentLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/portal/events"
        element={
          <ProtectedRoute>
            <StudentLayout breadcrumbs={[{ label: 'Portal', to: '/portal' }, { label: 'Events' }]}>
              <PortalEventsPage />
            </StudentLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/portal/teams"
        element={
          <ProtectedRoute>
            <StudentLayout breadcrumbs={[{ label: 'Portal', to: '/portal' }, { label: 'My Teams' }]}>
              <PortalTeamsPage />
            </StudentLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/portal/profile"
        element={
          <ProtectedRoute>
            <StudentLayout breadcrumbs={[{ label: 'Portal', to: '/portal' }, { label: 'Profile' }]}>
              <PortalProfilePage />
            </StudentLayout>
          </ProtectedRoute>
        }
      />

      {/* Protected Admin Console Layout Routes (Full modules in Phase 6) */}
      <Route
        path="/admin/*"
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout breadcrumbs={[{ label: 'Public', to: '/' }, { label: 'Admin Console' }]}>
              <SectionShellPage
                eyebrow="Administration System"
                title="Admin Dashboard"
                description="Role-scoped operations console for applications, members, events, attendance exports, content, and audit logs."
                phaseTarget="Phase 6"
              />
            </AdminLayout>
          </ProtectedRoute>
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
