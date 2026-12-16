import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { LoadingState } from '../components/ui';
import { AdminLayout } from '../layouts/AdminLayout';
import { PublicLayout } from '../layouts/PublicLayout';
import { StudentLayout } from '../layouts/StudentLayout';
import { HomePage } from '../pages/public/HomePage';
import { ProtectedRoute } from './ProtectedRoute';

const lazyPage = (importer, exportName) =>
  lazy(() => importer().then((mod) => ({ default: mod[exportName] })));

const DesignSystemPage = lazyPage(() => import('../pages/DesignSystemPage'), 'DesignSystemPage');
const NotFoundPage = lazyPage(() => import('../pages/public/NotFoundPage'), 'NotFoundPage');
const AboutPage = lazyPage(() => import('../pages/public/AboutPage'), 'AboutPage');
const AchievementsPage = lazyPage(() => import('../pages/public/AchievementsPage'), 'AchievementsPage');
const CollaborationsPage = lazyPage(() => import('../pages/public/CollaborationsPage'), 'CollaborationsPage');
const ContactPage = lazyPage(() => import('../pages/public/ContactPage'), 'ContactPage');
const DomainsPage = lazyPage(() => import('../pages/public/DomainsPage'), 'DomainsPage');
const EventsPage = lazyPage(() => import('../pages/public/EventsPage'), 'EventsPage');
const GalleryPage = lazyPage(() => import('../pages/public/GalleryPage'), 'GalleryPage');
const MembershipPage = lazyPage(() => import('../pages/public/MembershipPage'), 'MembershipPage');
const ProjectsPage = lazyPage(() => import('../pages/public/ProjectsPage'), 'ProjectsPage');
const ResourcesPage = lazyPage(() => import('../pages/public/ResourcesPage'), 'ResourcesPage');
const TeamPage = lazyPage(() => import('../pages/public/TeamPage'), 'TeamPage');

const ForgotPasswordPage = lazyPage(() => import('../pages/auth/ForgotPasswordPage'), 'ForgotPasswordPage');
const LoginPage = lazyPage(() => import('../pages/auth/LoginPage'), 'LoginPage');
const RegisterPage = lazyPage(() => import('../pages/auth/RegisterPage'), 'RegisterPage');
const ResetPasswordPage = lazyPage(() => import('../pages/auth/ResetPasswordPage'), 'ResetPasswordPage');

const PortalEventsPage = lazyPage(() => import('../pages/portal/PortalEventsPage'), 'PortalEventsPage');
const PortalMembershipPage = lazyPage(() => import('../pages/portal/PortalMembershipPage'), 'PortalMembershipPage');
const PortalOverviewPage = lazyPage(() => import('../pages/portal/PortalOverviewPage'), 'PortalOverviewPage');
const PortalProfilePage = lazyPage(() => import('../pages/portal/PortalProfilePage'), 'PortalProfilePage');
const PortalTeamsPage = lazyPage(() => import('../pages/portal/PortalTeamsPage'), 'PortalTeamsPage');

const AdminAchievementsPage = lazyPage(() => import('../pages/admin/AdminAchievementsPage'), 'AdminAchievementsPage');
const AdminAnnouncementsPage = lazyPage(() => import('../pages/admin/AdminAnnouncementsPage'), 'AdminAnnouncementsPage');
const AdminApplicationsPage = lazyPage(() => import('../pages/admin/AdminApplicationsPage'), 'AdminApplicationsPage');
const AdminAuditLogsPage = lazyPage(() => import('../pages/admin/AdminAuditLogsPage'), 'AdminAuditLogsPage');
const AdminCommitteePage = lazyPage(() => import('../pages/admin/AdminCommitteePage'), 'AdminCommitteePage');
const AdminContactPage = lazyPage(() => import('../pages/admin/AdminContactPage'), 'AdminContactPage');
const AdminEventsPage = lazyPage(() => import('../pages/admin/AdminEventsPage'), 'AdminEventsPage');
const AdminGalleryPage = lazyPage(() => import('../pages/admin/AdminGalleryPage'), 'AdminGalleryPage');
const AdminMembersPage = lazyPage(() => import('../pages/admin/AdminMembersPage'), 'AdminMembersPage');
const AdminOverviewPage = lazyPage(() => import('../pages/admin/AdminOverviewPage'), 'AdminOverviewPage');
const AdminProjectsPage = lazyPage(() => import('../pages/admin/AdminProjectsPage'), 'AdminProjectsPage');
const AdminResourcesPage = lazyPage(() => import('../pages/admin/AdminResourcesPage'), 'AdminResourcesPage');
const AdminSettingsPage = lazyPage(() => import('../pages/admin/AdminSettingsPage'), 'AdminSettingsPage');
const AdminTeamsPage = lazyPage(() => import('../pages/admin/AdminTeamsPage'), 'AdminTeamsPage');
const AdminUsersPage = lazyPage(() => import('../pages/admin/AdminUsersPage'), 'AdminUsersPage');

export function AppRoutes() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-16">
          <LoadingState message="Loading module..." />
        </div>
      }
    >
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
      <Route path="/announcements" element={<Navigate to="/" replace />} />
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
            <StudentLayout breadcrumbs={[{ label: 'Portal', to: '/portal' }, { label: 'My Profile' }]}>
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
          <ProtectedRoute requireAdmin requiredPermissions={['APPLICATIONS_REVIEW']}>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Membership Applications' }]}>
              <AdminApplicationsPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/members"
        element={
          <ProtectedRoute requireAdmin requiredPermissions={['MEMBERS_READ']}>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Members Directory' }]}>
              <AdminMembersPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/events"
        element={
          <ProtectedRoute requireAdmin requiredPermissions={['EVENTS_MANAGE', 'ATTENDANCE_EXPORT']}>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Events & Attendance' }]}>
              <AdminEventsPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/teams"
        element={
          <ProtectedRoute requireAdmin requiredPermissions={['TEAMS_MANAGE', 'EVENTS_MANAGE']}>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Event Teams' }]}>
              <AdminTeamsPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/messages"
        element={
          <ProtectedRoute requireAdmin requiredPermissions={['CONTACT_MANAGE']}>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Contact Inbox' }]}>
              <AdminContactPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/projects"
        element={
          <ProtectedRoute requireAdmin requiredPermissions={['TECHNICAL_CONTENT_MANAGE']}>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Domains & Projects' }]}>
              <AdminProjectsPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/resources"
        element={
          <ProtectedRoute requireAdmin requiredPermissions={['TECHNICAL_CONTENT_MANAGE']}>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Resources' }]}>
              <AdminResourcesPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/achievements"
        element={
          <ProtectedRoute requireAdmin requiredPermissions={['ANNOUNCEMENTS_MANAGE']}>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Achievements' }]}>
              <AdminAchievementsPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/announcements"
        element={
          <ProtectedRoute requireAdmin requiredPermissions={['ANNOUNCEMENTS_MANAGE']}>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Announcements' }]}>
              <AdminAnnouncementsPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/gallery"
        element={
          <ProtectedRoute requireAdmin requiredPermissions={['GALLERY_MANAGE']}>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Gallery' }]}>
              <AdminGalleryPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/committee"
        element={
          <ProtectedRoute requireAdmin requiredPermissions={['COMMITTEE_MANAGE']}>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Committee' }]}>
              <AdminCommitteePage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute requireAdmin requiredPermissions={['USERS_MANAGE']}>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Users & Roles' }]}>
              <AdminUsersPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <ProtectedRoute requireAdmin requiredPermissions={['SETTINGS_MANAGE']}>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Website Settings' }]}>
              <AdminSettingsPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/audit-logs"
        element={
          <ProtectedRoute requireAdmin requiredPermissions={['AUDIT_LOGS_READ']}>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Audit Logs' }]}>
              <AdminAuditLogsPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/profile"
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'My Profile' }]}>
              <PortalProfilePage />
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
            <NotFoundPage />
          </PublicLayout>
        }
      />
      </Routes>
    </Suspense>
  );
}
