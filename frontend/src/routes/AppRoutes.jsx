import { Route, Routes } from 'react-router-dom';
import { AdminLayout } from '../layouts/AdminLayout';
import { PublicLayout } from '../layouts/PublicLayout';
import { StudentLayout } from '../layouts/StudentLayout';
import { DesignSystemPage } from '../pages/DesignSystemPage';
import { HomePage } from '../pages/HomePage';
import { SectionShellPage } from '../pages/SectionShellPage';

export function AppRoutes() {
  return (
    <Routes>
      {/* Public Website Routes */}
      <Route path="/" element={<PublicLayout><HomePage /></PublicLayout>} />
      <Route path="/design-system" element={<PublicLayout><DesignSystemPage /></PublicLayout>} />
      <Route
        path="/about"
        element={
          <PublicLayout>
            <SectionShellPage
              eyebrow="Public Section 02"
              title="About MRU–QuantaNova"
              description="Mission, vision, institutional charter, and interdisciplinary research mandate at Malla Reddy University."
              breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'About Us' }]}
            />
          </PublicLayout>
        }
      />
      <Route
        path="/domains"
        element={
          <PublicLayout>
            <SectionShellPage
              eyebrow="Public Section 03"
              title="Technology Domains"
              description="Beginner-friendly introductions, learning opportunities, and activities across all 11 club domains."
              breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Domains' }]}
            />
          </PublicLayout>
        }
      />
      <Route
        path="/events"
        element={
          <PublicLayout>
            <SectionShellPage
              eyebrow="Public Section 04"
              title="Events & Workshops"
              description="Workshops, hackathons, research seminars, seat availability, and registration timelines."
              breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Events' }]}
            />
          </PublicLayout>
        }
      />
      <Route
        path="/team"
        element={
          <PublicLayout>
            <SectionShellPage
              eyebrow="Public Section 05"
              title="Our Team & Committee"
              description="Faculty mentors, executive leadership, and technical leads driving MRU–QuantaNova."
              breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Our Team' }]}
            />
          </PublicLayout>
        }
      />
      <Route
        path="/membership"
        element={
          <PublicLayout>
            <SectionShellPage
              eyebrow="Public Section 06"
              title="Club Membership"
              description="Membership categories, student eligibility, and application workflow (annual fee currently disabled)."
              breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Membership' }]}
            />
          </PublicLayout>
        }
      />
      <Route
        path="/projects"
        element={
          <PublicLayout>
            <SectionShellPage
              eyebrow="Public Section 07"
              title="Projects & Research"
              description="Student-led research prototypes, technical initiatives, and domain publications."
              breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Projects & Research' }]}
            />
          </PublicLayout>
        }
      />
      <Route
        path="/collaborations"
        element={
          <PublicLayout>
            <SectionShellPage
              eyebrow="Public Section 08"
              title="Collaborations"
              description="Academic departments, industry partners, and inter-university technical collaborations."
              breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Collaborations' }]}
            />
          </PublicLayout>
        }
      />
      <Route
        path="/resources"
        element={
          <PublicLayout>
            <SectionShellPage
              eyebrow="Public Section 09"
              title="Learning Resources"
              description="Curated beginner guides, reading lists, and domain-aligned study material."
              breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Resources' }]}
            />
          </PublicLayout>
        }
      />
      <Route
        path="/gallery"
        element={
          <PublicLayout>
            <SectionShellPage
              eyebrow="Public Section 10"
              title="Gallery"
              description="Curated photography from workshops, symposiums, and laboratory builds."
              breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Gallery' }]}
            />
          </PublicLayout>
        }
      />
      <Route
        path="/achievements"
        element={
          <PublicLayout>
            <SectionShellPage
              eyebrow="Public Section 11"
              title="Achievements"
              description="Hackathon distinctions, research publications, and institutional milestones."
              breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Achievements' }]}
            />
          </PublicLayout>
        }
      />
      <Route
        path="/contact"
        element={
          <PublicLayout>
            <SectionShellPage
              eyebrow="Public Section 12"
              title="Contact Us"
              description="Official communication channel for students, faculty, and external collaborators."
              breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Contact Us' }]}
            />
          </PublicLayout>
        }
      />

      {/* Student Portal Layout Routes */}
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

      {/* Admin Console Layout Routes */}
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
