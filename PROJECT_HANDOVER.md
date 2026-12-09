# PROJECT HANDOVER — MRU–QuantaNova (RC1)

**Project:** MRU–QuantaNova — Future and Emerging Technologies Club Platform  
**Institution:** Malla Reddy University, Hyderabad, Telangana, India  
**Tagline:** `INNOVATE. RESEARCH. COLLABORATE. LEAD.`  
**Brand Statement:** *Building the Future, Together.*  
**RC1 Freeze Commit:** `6725159` on branch `main`  
**Artifact Versions:** Backend `0.2.0-SNAPSHOT` (`edu.mru:quantanova-backend`) | Frontend `0.1.0` (`mru-quantanova-frontend`) | Platform Release Label `0.9.0-rc-audit` (**RC1**)  
**Audit Status:** **CONDITIONAL PASS** (Technical verification complete; institutional sign-off and production infrastructure configuration required prior to public deployment)

---

## 1. Platform Summary & Governance Constraints

MRU–QuantaNova combines a **Public Website** (12 sections), **Student Portal** (5 modules + auth/recovery), and **Admin Dashboard** (15 modules governed by 6 backend RBAC roles) over a unified Java Spring Boot REST API and MySQL 8.0 schema (`quantanova_db`).

### Mandatory Design & Governance Rules
- **Approved Visual Palette:** Deep Black (`#101010`), Charcoal (`#252525`), Metallic Gold (`#B89A5A`), Champagne Gold (`#D8BD83`), Off White (`#F5F5F5`), Neutral Grey (`#A3A3A3`).
- **Provisional Fee Policy (Disabled):** The proposed ₹500 annual membership fee is **NOT officially approved**. Payment processing is not enabled (`MEMBERSHIP_FEE_ENABLED=false` and `MEMBERSHIP_FEE_POLICY_APPROVED=false`).
- **Zero-Budget & Public Deployment Policy:** Built strictly on open-source software (zero paid APIs/subscriptions). Do **not** deploy publicly or alter official university details without formal Malla Reddy University approval.

---

## 2. System Architecture

### A. Frontend Architecture (`frontend/src/`)
Built with **React 18 (`^18.3.1`)**, **Vite 6 (`^6.0.7`)**, **React Router DOM (`^7.1.1`)**, **Tailwind CSS (`^3.4.17`)**, and **Lucide React (`^0.469.0`)**.

- `styles/index.css` — Design tokens, CSS custom properties, gold focus indicators, and `@media (prefers-reduced-motion: reduce)` handling.
- `components/ui/` — Reusable primitives (`Button`, `Card`, `Badge`, `Breadcrumbs`, `Input`, `SelectDropdown`, `FormField`, `Modal`, `ConfirmDialog`, `FileUploadField`, `Table`, `Pagination`, `Loading`, `EmptyState`, `ErrorState`, `SectionHeading`, `ToastViewport`).
- `components/common/` & `components/quantum/` — `Navbar`, `Footer`, `SampleBanner`, `MediaFrame`, `QuantumOrbital`, `ParticleLattice`, `ScientificLinePattern`, `TechnicalDiagram`.
- `layouts/` — `PublicLayout`, `StudentLayout`, `AdminLayout` (dynamically filters admin navigation links via `hasAdminPermission`).
- `routes/` — `AppRoutes` (uses `React.lazy()` + `Suspense` route code-splitting) and `ProtectedRoute` (`requireAdmin` boundary returning `403 — Access Denied` to non-admin roles).
- `contexts/` & `hooks/` — `AuthContext` (in-memory JWT access tokens only; **zero** `localStorage`/`sessionStorage` token persistence), `ToastContext`, `useAuth`, `useToast`, `usePageMeta`.
- `services/` — `apiClient.js` (CSRF `X-XSRF-TOKEN` handling, `credentials: 'include'`, single-flight `401` refresh retry), `authService.js` (single-flight refresh coalescing preventing React 18 `<StrictMode>` replay races), `publicService.js`, `studentService.js`, `adminService.js` (authenticated API actions + CSV exports).

### B. Backend Architecture (`backend/src/main/java/edu/mru/quantanova/`)
Built with **Java 21**, **Spring Boot 3.4.1**, **Spring Security 6**, **Spring Data JPA / Hibernate**, **Flyway**, **MySQL Connector/J**, **JJWT `0.12.6`**, and **springdoc-openapi `2.8.3`**.

- `config/` — `SecurityConfig`, `CorsConfig`, `OpenApiConfig`, `BootstrapAdminRunner` (disabled by default).
- `security/` — `RolePermissions` (6-role RBAC permission matrix), `PermissionGuard`, `JwtTokenProvider`, `JwtAuthenticationFilter`, `CustomUserDetailsService`, `CustomUserDetails`, `RateLimitingFilter` (bounded `MAX_BUCKETS` map, `Retry-After`, trusted-proxy `X-Forwarded-For`).
- `controller/` (18 controllers under `/api/v1/*`) — `AuthController`, `UserController`, `MemberController`, `MembershipApplicationController`, `EventController`, `EventRegistrationController`, `TeamController`, `CommitteeController`, `DomainController`, `ProjectController`, `AchievementController`, `AnnouncementController`, `GalleryController`, `ResourceController`, `ContactController`, `AdminController`, `UploadController`, `HealthController`.
- `service/` — Transactional domain logic (`AuthService`, `UserService`, `MembershipService`, `EventService`, `TeamService`, `ContentService`, `ContactService`, `AdminService`, `AuditService`, `SystemStatusService`), storage abstraction (`StorageService`, `LocalDiskStorageService`), and recovery delivery abstraction (`PasswordRecoveryDeliveryService`, `SmtpPasswordRecoveryDeliveryService`).
- `entity/`, `repository/`, `dto/`, `mapper/`, `validation/`, `exception/` — Clean DTO isolation (no raw JPA entities returned), Jakarta validation + `UniversityEmailValidator`, pessimistic row locks (`Event -> Team` ordered), and `GlobalExceptionHandler` normalizing errors (`400`, `401`, `403`, `404`, `409`, `422`, `429`) without leaking stack traces.

### C. Database Architecture (`quantanova_db`, MySQL 8.0)
Managed by **Flyway (`V1` through `V5`)** with Hibernate `ddl-auto: validate` (`open-in-view: false`):

| Migration File | Summary |
| :--- | :--- |
| `V1__init_schema.sql` | 18 initial tables: `users`, `membership_applications`, `members`, `events`, `teams`, `team_members`, `event_registrations`, `committee_members`, `technology_domains`, `projects`, `achievements`, `announcements`, `gallery`, `resources`, `contact_messages`, `audit_logs`, `refresh_tokens`, `system_settings` |
| `V2__seed_domains_and_settings.sql` | Seeds all 11 official Technology Domains and 3 core `system_settings` (`membership_fee_enabled=false`, `membership_fee_amount_inr=500`, `public_registration_open=true`) |
| `V3__password_reset_and_email_domain.sql` | Adds `password_reset_tokens` (table #19) and `allowed_university_email_domains` setting |
| `V4__phase6_membership_event_fields.sql` | Adds `events.event_end_datetime` and separates `membership_applications.skills` & `experience` |
| `V5__phase7_admin_content_and_storage.sql` | Extends `committee_members`, `projects`, `announcements`, `gallery`, `resources`, `achievements`, and `contact_messages` for full Admin CMS and local storage paths |

---

## 3. All 12 Official Public Website Sections

All 12 routes render inside `PublicLayout` and sync dynamically with `/api/v1/*` (displaying `SampleBanner` only when an endpoint returns empty/unreachable in standalone preview):

| # | Section | Route | Component | Key Capabilities |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Home | `/` | `HomePage` | Club identity, tagline, vision/mission, domains snapshot, upcoming events, announcements banner & live config from `/admin/public-config` |
| 2 | About Us | `/about` | `AboutPage` | Club history, mission, objectives, core values, student research activities |
| 3 | Domains | `/domains` | `DomainsPage` | All 11 tracks (introductions, applications, opportunities, activities, resources), keyword search + working `Reset Search` action |
| 4 | Events | `/events` | `EventsPage` | Published upcoming/past events, hackathons, workshops, detail modal, portal registration CTA (unpublished `DRAFT` events excluded) |
| 5 | Our Team | `/team` | `TeamPage` | Current leadership/committee directory plus Previous Committee Archives (`active=false`), no fabricated official photos |
| 6 | Membership | `/membership` | `MembershipPage` | Eligibility, categories, application process, transparent provisional ₹500 (not approved/disabled) notice |
| 7 | Projects & Research | `/projects` | `ProjectsPage` | Published student projects & research showcases only, keyword filter, technology tags, documentation links |
| 8 | Collaborations | `/collaborations` | `CollaborationsPage` | Industry, academic, guest speaker, mentorship overview & collaboration enquiry path |
| 9 | Resources | `/resources` | `ResourcesPage` | Beginner learning paths, tutorials, research papers, documentation (`GUIDE`, `ARTICLE`, `DOCUMENT`, `REPOSITORY`, `DATASET`, `VIDEO`), keyword search |
| 10 | Gallery | `/gallery` | `GalleryPage` | Event/workshop/team/competition media, album filters, safe local `/uploads/files/*/*` previews, search |
| 11 | Achievements | `/achievements` | `AchievementsPage` | Published club accomplishments, competition winners, certifications, student highlights, search |
| 12 | Contact Us | `/contact` | `ContactPage` | Official contact & social placeholders (sourced from public config), validated Contact & `COLLABORATION` enquiry form (`POST /api/v1/contact`) |

---

## 4. All 15 Admin Dashboard Modules (`AdminLayout` + `AppRoutes`)

| # | Module | Route | Component | Required Permission(s) / Role Gate |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Control Center (Overview) | `/admin` | `AdminOverviewPage` | Any of the 6 Admin Roles |
| 2 | Membership Applications | `/admin/applications` | `AdminApplicationsPage` | `APPLICATIONS_REVIEW` |
| 3 | Members Directory | `/admin/members` | `AdminMembersPage` | `MEMBERS_READ` (updates require `MEMBERS_MANAGE`) |
| 4 | Events & Attendance | `/admin/events` | `AdminEventsPage` | `EVENTS_MANAGE` / `ATTENDANCE_EXPORT` |
| 5 | Event Teams | `/admin/teams` | `AdminTeamsPage` | `TEAMS_MANAGE` / `EVENTS_MANAGE` |
| 6 | Contact Inbox | `/admin/messages` | `AdminContactPage` | `CONTACT_MANAGE` |
| 7 | Domains & Projects | `/admin/projects` | `AdminProjectsPage` | `TECHNICAL_CONTENT_MANAGE` |
| 8 | Learning Resources | `/admin/resources` | `AdminResourcesPage` | `TECHNICAL_CONTENT_MANAGE` |
| 9 | Achievements | `/admin/achievements` | `AdminAchievementsPage` | `ANNOUNCEMENTS_MANAGE` |
| 10 | Announcements | `/admin/announcements` | `AdminAnnouncementsPage` | `ANNOUNCEMENTS_MANAGE` |
| 11 | Media Gallery | `/admin/gallery` | `AdminGalleryPage` | `GALLERY_MANAGE` |
| 12 | Committee & Archives | `/admin/committee` | `AdminCommitteePage` | `COMMITTEE_MANAGE` |
| 13 | Users & Roles | `/admin/users` | `AdminUsersPage` | `USERS_MANAGE` (`SUPER_ADMIN` only) |
| 14 | Website Settings | `/admin/settings` | `AdminSettingsPage` | `SETTINGS_MANAGE` (`SUPER_ADMIN` / UI gated to `SUPER_ADMIN`, `PRESIDENT`) |
| 15 | Audit Logs | `/admin/audit-logs` | `AdminAuditLogsPage` | `AUDIT_LOGS_READ` |

---

## 5. Role-Based Access Control Matrix (`RolePermissions.java`)

Every permission is enforced server-side via `@PreAuthorize("@permissionGuard.has(...)")` in addition to `SecurityConfig`. Ordinary roles (`STUDENT`, `MEMBER`) receive **zero** admin permissions and cannot register as administrators publicly.

| Permission | `SUPER_ADMIN` | `PRESIDENT` | `VICE_PRESIDENT` | `TECHNICAL_ADMIN` | `EVENT_ADMIN` | `MEDIA_ADMIN` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `USERS_MANAGE` | Yes | No | No | No | No | No |
| `SETTINGS_MANAGE` | Yes | No | No | No | No | No |
| `AUDIT_LOGS_READ` | Yes | Yes | Yes | No | No | No |
| `APPLICATIONS_REVIEW` | Yes | Yes | Yes | No | No | No |
| `MEMBERS_READ` | Yes | Yes | Yes | Yes | Yes | Yes |
| `MEMBERS_MANAGE` | Yes | Yes | Yes | No | No | No |
| `EVENTS_MANAGE` | Yes | Yes | Yes | No | Yes | No |
| `ATTENDANCE_EXPORT` | Yes | Yes | Yes | No | Yes | No |
| `TEAMS_MANAGE` | Yes | Yes | Yes | No | Yes | No |
| `TECHNICAL_CONTENT_MANAGE` | Yes | Yes | Yes | Yes | No | No |
| `COMMITTEE_MANAGE` | Yes | Yes | Yes | No | No | No |
| `ANNOUNCEMENTS_MANAGE` | Yes | Yes | Yes | Yes | Yes | Yes |
| `GALLERY_MANAGE` | Yes | Yes | Yes | No | Yes | Yes |
| `CONTACT_MANAGE` | Yes | Yes | Yes | Yes | Yes | Yes |

*Note:* The Settings API permission `SETTINGS_MANAGE` is restricted strictly to `SUPER_ADMIN` in `RolePermissions.java` (while `AdminLayout` sidebar shows `Settings` for `SUPER_ADMIN`/`PRESIDENT` and backend returns `403` if an unauthorized role invokes restricted `PUT` endpoints).

---

## 6. Student Registration, Membership & Event Workflows

1. **Registration & Auth (`/register`, `/login`, `/forgot-password`, `/reset-password`):**
   - `POST /api/v1/auth/register` always creates `STUDENT` accounts with BCrypt hashing and duplicate email / student ID checks.
   - Login issues a short-lived in-memory JWT access token (`900s`) and an `HttpOnly`, `SameSite=Strict` refresh cookie (`qn_refresh_token`, path `/api/v1/auth`, rotated atomically on `/auth/refresh` with replay session revocation).
   - 5 failed logins trigger temporary account lockout; password change (`/auth/change-password`) and password reset (`/auth/reset-password`) revoke active sessions.
   - Password recovery (`/auth/recovery-request`) prevents account enumeration; if institutional SMTP (`MAIL_ENABLED=true`) is not yet configured, `SUPER_ADMIN` issues time-limited single-use reset tokens via `/admin/users` (`POST /api/v1/users/{id}/recovery-token`).
2. **Membership Application Workflow (`/portal/membership`):**
   - Student submits full profile, category, areas of interest, skills, experience (`POST /api/v1/membership-applications`, status `PENDING`; duplicates blocked).
   - Authorized admin (`APPLICATIONS_REVIEW`) reviews in `/admin/applications` and approves/rejects with remarks.
   - Approval provisions an `ACTIVE` record in `members` (`feeRequired=false` while fees are disabled) and updates the student portal confirmation card. If fee policy enforcement is ever enabled in future (`MEMBERSHIP_FEE_POLICY_APPROVED=true` + `MEMBERSHIP_FEE_ENABLED=true`), unpaid approvals default to `MemberStatus.PENDING_PAYMENT`.
3. **Event & Team Registration Workflow (`/portal/events`, `/portal/teams`):**
   - Individual registration (`POST /api/v1/event-registrations/individual/{eventId}`) checks status (`UPCOMING`), deadline, duplicate entry, and pessimistic-locked seat limits (`50–60` typical capacity).
   - Team events support team sizes (including `6–7` participants where configured on the event), unique team codes (`QN-XXXXXX`), leader joins, member additions/joins, and safe cancellation (`Event -> Team` deterministic lock ordering). When a team leader cancels registration, leadership deterministically transfers to the longest-standing remaining member (`TEAM_LEADERSHIP_TRANSFERRED`); if none remain, the empty team is cleanly cancelled (`TEAM_CANCELLED_EMPTY`).

---

## 7. Security Controls, Environment Variables & Operations

- **Environment Configuration:** Supplied exclusively via environment variables or gitignored `.env` (template in [`.env.example`](file:///c:/Users/ksaty/Desktop/QUANTANOVA/.env.example), hardened prod defaults in [`application-prod.yml`](file:///c:/Users/ksaty/Desktop/QUANTANOVA/backend/src/main/resources/application-prod.yml)). **Never commit `.env`, database passwords, or `JWT_SECRET`.**
- **Upload Security:** Validated MIME + binary inspection (`ImageIO` decoding bounded to `8192x8192`, polyglot marker rejection), UUID filenames, traversal blocking, and sandboxed serving headers (`Content-Security-Policy: default-src 'none'; sandbox`, `X-Content-Type-Options: nosniff`).
- **Backup & Restore:** Verified PowerShell automation in [`database/scripts/backup_db.ps1`](file:///c:/Users/ksaty/Desktop/QUANTANOVA/database/scripts/backup_db.ps1) and [`database/scripts/restore_db.ps1`](file:///c:/Users/ksaty/Desktop/QUANTANOVA/database/scripts/restore_db.ps1) (requires `-ConfirmRestore`).

---

## 8. Companion Handover Documents

- [`UPDATED_SETUP_GUIDE.md`](file:///c:/Users/ksaty/Desktop/QUANTANOVA/UPDATED_SETUP_GUIDE.md) — Windows installation, `.env` template usage, MySQL & Flyway setup, startup, tests, backup/restore, and prod requirements.
- [`UNIVERSITY_UAT_CHECKLIST.md`](file:///c:/Users/ksaty/Desktop/QUANTANOVA/UNIVERSITY_UAT_CHECKLIST.md) — Institutional UAT verification and formal launch approval sign-off sheet.
- [`RELEASE_NOTES.md`](file:///c:/Users/ksaty/Desktop/QUANTANOVA/RELEASE_NOTES.md) — RC1 freeze scope, verified test/build metrics, security fixes, and exclusions.

---

## 9. Known Limitations & Pending Organizational Dependencies

1. **University Governance Approvals Pending:** Public website launch, official replacing of `[Sample]`/placeholder copy (club email, social links, faculty/committee names & photos), and any future ₹500 fee activation (`MEMBERSHIP_FEE_ENABLED=false` / `MEMBERSHIP_FEE_POLICY_APPROVED=false` remain locked).
2. **SMTP Mail Delivery Optional/Disabled:** Automated password reset emails require institutional SMTP relay credentials (`MAIL_ENABLED=true`, `MAIL_HOST`, etc.); until configured, recovery operates via `SUPER_ADMIN`-assisted single-use reset tokens.
3. **Single-Node Local Storage:** `LocalDiskStorageService` stores uploads in `FILE_UPLOAD_DIR`; production deployment requires a persistent disk volume (not ephemeral free-tier container storage).
4. **Accessibility & Performance Auditing:** Keyboard navigation, focus rings, reduced motion CSS, and 4-viewport responsiveness (`375x812`, `768x1024`, `1366x768`, `1920x1080`) passed browser QA; formal Lighthouse score audits and screen-reader (NVDA/VoiceOver) sessions were not run in the build environment.
5. **QR Attendance:** Manual and bulk attendance marking + CSV exports are active; QR check-in remains deferred as a future enhancement.
