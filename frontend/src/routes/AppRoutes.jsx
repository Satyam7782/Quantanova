import { Route, Routes } from 'react-router-dom';
import { AdminLayout } from '../layouts/AdminLayout';
import { PublicLayout } from '../layouts/PublicLayout';
import { StudentLayout } from '../layouts/StudentLayout';
import { DesignSystemPage } from '../pages/DesignSystemPage';
import { SectionShellPage } from '../pages/SectionShellPage';
import { AdminAchievementsPage } from '../pages/admin/AdminAchievementsPage';
import { AdminAnnouncementsPage } from '../pages/admin/AdminAnnouncementsPage';
import { AdminApplicationsPage } from '../pages/admin/AdminApplicationsPage';
import { AdminAuditLogsPage } from '../pages/admin/AdminAuditLogsPage';
import { AdminCommitteePage } from '../pages/admin/AdminCommitteePage';
import { AdminContactPage } from '../pages/admin/AdminContactPage';
import { AdminEventsPage } from '../pages/admin/AdminEventsPage';
import { AdminGalleryPage } from '../pages/admin/AdminGalleryPage';
import { AdminMembersPage } from '../pages/admin/AdminMembersPage';
import { AdminOverviewPage } from '../pages/admin/AdminOverviewPage';
import { AdminProjectsPage } from '../pages/admin/AdminProjectsPage';
import { AdminResourcesPage } from '../pages/admin/AdminResourcesPage';
import { AdminSettingsPage } from '../pages/admin/AdminSettingsPage';
import { AdminTeamsPage } from '../pages/admin/AdminTeamsPage';
import { AdminUsersPage } from '../pages/admin/AdminUsersPage';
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

      {/* Protected Admin Console Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout breadcrumbs={[{ label: 'Public', to: '/' }, { label: 'Control Center' }]}>
              <AdminOverviewPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/applications"
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Membership Applications' }]}>
              <AdminApplicationsPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/members"
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Members Directory' }]}>
              <AdminMembersPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/events"
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Events & Attendance' }]}>
              <AdminEventsPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/teams"
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Event Teams' }]}>
              <AdminTeamsPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/messages"
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Contact Inbox' }]}>
              <AdminContactPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/projects"
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Domains & Projects' }]}>
              <AdminProjectsPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/resources"
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Resources' }]}>
              <AdminResourcesPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/achievements"
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Achievements' }]}>
              <AdminAchievementsPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/announcements"
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Announcements' }]}>
              <AdminAnnouncementsPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/gallery"
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Gallery' }]}>
              <AdminGalleryPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/committee"
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Committee' }]}>
              <AdminCommitteePage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Users & Roles' }]}>
              <AdminUsersPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Website Settings' }]}>
              <AdminSettingsPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/audit-logs"
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Audit Logs' }]}>
              <AdminAuditLogsPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/*"
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Control Center' }]}>
              <AdminOverviewPage />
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
