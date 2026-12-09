# CHANGELOG — MRU–QuantaNova

All notable project milestones are recorded in this file.

## [0.9.0-rc-audit] - 2026-12-10
### Independent Release Candidate Audit & Fixes
- **Security Filter Hardening:** Tightened `SecurityConfig` public `GET` rules from broad `/**` wildcards to explicit collection/detail paths so unauthenticated calls to protected sub-resources (such as `GET /api/v1/events/{id}/export`) fail with `401 Unauthorized` at the security filter boundary. Added `IndependentSecurityMatrixTest` covering unauthenticated, ordinary, and all 6 admin roles across protected endpoints.
- **Frontend Auth & Empty-State Fixes:** Added single-flight request coalescing in `frontend/src/services/authService.js` to prevent React 18 `<StrictMode>` double-mount calls from triggering `REFRESH_TOKEN_REPLAY_DETECTED` on hard reloads, and fixed `EmptyState` `action` button rendering in `frontend/src/pages/public/DomainsPage.jsx`.
- **Backup & Recovery Script Reliability:** Updated `database/scripts/backup_db.ps1` (`--result-file` UTF-8 export + `MYSQL_PWD` support) and `database/scripts/restore_db.ps1` (MySQL 8.0 binary lookup + non-interactive `MYSQL_PWD` support while keeping `-ConfirmRestore` protection), verified via isolated temporary DB backup & restore (`19` tables).
- **Verified:** Backend `36/36` tests passing (`mvn.cmd package`), Frontend `7` files / `45/45` tests passing (`vitest`), `vite build` (`289.02 kB` entry JS), and live full-stack browser QA across an isolated temporary MySQL `8.0.46` database.

## [0.8.1-security-hardening] - 2026-12-10
### Security & Reliability Corrections
- **Password Recovery & Concurrency:** Added approved optional SMTP delivery (`SmtpPasswordRecoveryDeliveryService`), `SUPER_ADMIN` assisted recovery endpoint (`POST /api/v1/users/{id}/recovery-token`) & UI modal, atomic single-use `markUsedIfActive` reset claiming, and atomic `markRevokedIfActive` refresh rotation with replay session revocation (`REFRESH_TOKEN_REPLAY_DETECTED`).
- **Endpoint & Draft Protection:** Enforced `404` isolation on direct `GET /api/v1/projects/{id}` (unpublished) and `GET /api/v1/events/{slug}` (`DRAFT`) for public and unauthorized callers.
- **Rate Limiting, Team Leadership & Fee Guardrails:** Added bounded `MAX_BUCKETS` eviction and trusted-proxy IP resolution in `RateLimitingFilter`; standardized `Event -> Team` pessimistic lock order with deterministic leader transfer on cancellation; added `MemberStatus.PENDING_PAYMENT` and `MEMBERSHIP_FEE_POLICY_APPROVED=false` fee safeguard.
- **File Upload Hardening & Tests:** Added `ImageIO` structural verification, polyglot/script signature blocking, and sandboxed `Content-Security-Policy` headers on `UploadController`. Verified `35/35` backend tests, `43/43` frontend tests, `vite build`, and live MySQL `8.0.46` startup validation.

## [0.8.0-phase8] - 2026-12-09
### Added, Fixed & Verified
- **Full-Stack Integration & Search:** Wired `publicService.getPublicConfig()` `siteSettings` into `HomePage` and `ContactPage`, normalized live backend DTOs across all 12 public pages (including `TeamPage` inactive committee archives), added keyword search on `DomainsPage`, `ProjectsPage`, `ResourcesPage`, `AchievementsPage`, and `GalleryPage`, and removed obsolete phase copy.
- **Bug & Error Handling Fixes:** Fixed `ResourceType` enum values in `AdminResourcesPage.jsx` / `ResourcesPage.jsx` (`GUIDE`, `ARTICLE`, `DOCUMENT`, `REPOSITORY`, `DATASET`, `VIDEO`) and mapped `HttpMessageNotReadableException` to `400 INVALID_PAYLOAD` in `GlobalExceptionHandler`.
- **Performance & Security:** Converted routes in `AppRoutes.jsx` to `React.lazy()` + `Suspense` (entry JS reduced from `513.73 kB` to `288.96 kB`), added `Referrer-Policy` & `Permissions-Policy` HTTP headers in `SecurityConfig`, and added `application-prod.yml` + `database/scripts/restore_db.ps1`.
- **Documentation & Verification:** Completed `TESTING.md`, `DEPLOYMENT.md`, and updated all root Markdown docs. Verified `26/26` backend tests (`mvn.cmd package`), `43/43` frontend tests (`vitest`), `vite build`, and live MySQL 8.0.46 browser E2E QA (`users_left = 0` cleanup verified).

## [0.7.0-phase7] - 2026-12-09
### Added & Changed
- **Database & Storage:** Added Flyway `V5__phase7_admin_content_and_storage.sql` and `StorageService` / `LocalDiskStorageService` + `UploadController` (`/api/v1/uploads/**`) with magic-byte inspection and per-folder RBAC enforcement.
- **Complete Admin Modules (Tasks 1–14):** Completed Admin Overview analytics + recent activities, Committee/Archives, Projects + submission review, Announcements publish/archive, Gallery photo/video + albums, Resources + PDF upload, Achievements, Contact & Collaboration Inbox, Super Admin account provisioning + last-Super-Admin safeguard, Website Settings + institutional branding lock, filtered Audit Logs, and role-scoped `AdminLayout` + `AdminOverviewPage` navigation across all 6 admin roles.
- **Verified:** Backend `mvn.cmd -B -o -f backend/pom.xml package` (`24/24` tests passing), frontend `npm.cmd --prefix frontend test` (`42/42` tests passing) & `vite build`, and live MySQL `8.0.46` browser QA across `SUPER_ADMIN` and `EVENT_ADMIN` sessions.

## [0.6.0-phase6] - 2026-12-09
### Added & Changed
- **Database & Backend:** Added Flyway `V4__phase6_membership_event_fields.sql` (`events.event_end_datetime`, `membership_applications.skills` & `experience`), search/filtering across applications, members, and events (`/events/admin`), `GET /api/v1/members/{id}`, `POST /api/v1/teams/{id}/members`, `PATCH /api/v1/teams/{id}/status`, team cleanup on registration cancellation, bulk attendance updates, attendance summary reporting (`/report`), and CSV exports.
- **Frontend Admin & Portal:** Added `AdminOverviewPage`, `AdminApplicationsPage`, `AdminMembersPage`, `AdminEventsPage`, `AdminTeamsPage`, and `adminService.js`; enhanced `PortalMembershipPage`, `PortalEventsPage`, `PortalTeamsPage`, `AdminLayout`, `StudentLayout`, `Modal`, and `LoginPage`.
- **Verified:** Backend `mvn.cmd -B -o -f backend/pom.xml package` (`22/22` tests passing), frontend `npm.cmd --prefix frontend test` (`37/37` tests passing) & `vite build`, and live MySQL `8.0.46` full-stack browser QA across student and admin workflows.

## [0.5.0-phase5] - 2026-12-09
### Added & Changed
- **Backend Security & Recovery:** Added Flyway `V3__password_reset_and_email_domain.sql` (`password_reset_tokens` table + `allowed_university_email_domains` system setting), `GET /api/v1/auth/csrf`, `POST /api/v1/auth/reset-password`, CSRF protection (`CookieCsrfTokenRepository`) on `/auth/refresh` and `/auth/logout`, configurable email domain enforcement, `UserSummaryDto.phone` serialization, and `@Transactional(noRollbackFor = UnauthorizedException.class)` login lockout persistence.
- **Frontend Auth & Student Portal:** Added in-memory `AuthContext` (`HttpOnly` silent refresh + `X-XSRF-TOKEN`), `ProtectedRoute` (`403` admin boundary), auth pages (`/login`, `/register`, `/forgot-password`, `/reset-password`), Student Portal (`/portal`, `/portal/membership`, `/portal/events`, `/portal/teams`, `/portal/profile`), `authService`, and `studentService`.
- **Verified:** Backend `mvn.cmd -B -o -f backend/pom.xml package` (`20/20` tests), frontend `npm.cmd --prefix frontend test` (`33/33` tests) & `vite build`, and live full-stack MySQL browser QA (`http://localhost:5173` + Spring Boot `:8080` + MySQL `8.0.46`).

## [0.4.2-phase4-mysql-verified] - 2026-12-09
### Verified
- Initialized `quantanova_db` in MySQL `8.0.46` (`127.0.0.1:3306`) using externalized gitignored `.env` configuration.
- Verified live Flyway `V1` and `V2` execution, Hibernate `ddl-auto=validate` across all 18 entities, `/api/v1/health`, `/v3/api-docs`, `/swagger-ui/index.html`, `/api/v1/domains` (11 seeded tracks), signup, login, contact submission, membership application, event creation, and event registration against MySQL 8.0.
- Verified Spring Boot restart idempotency against `quantanova_db` (0 duplicate migrations or seed rows).
- Re-verified `mvn.cmd -B -o -f backend/pom.xml package` (`15/15` automated tests passing).

## [0.4.1-phase4-mysql-prep] - 2026-12-09
### Changed & Verified
- Inspected `init_quantanova_db.sql` and Flyway `V1`/`V2` scripts for schema consistency and FK dependency ordering.
- Configured `application.yml` and `.env.example` for `127.0.0.1:3306` and optional `.env` loading of `DB_USERNAME`, `DB_PASSWORD`, and `JWT_SECRET`.
- Re-verified `mvn.cmd -B -o -f backend/pom.xml package` (`15/15` tests passing); live MySQL 8.0 verification awaits local credential configuration.

## [0.4.0-phase4] - 2026-12-09
### Added
- Implemented complete Java 21 + Spring Boot 3.4 REST backend across 18 JPA entities, 18 repositories, DTOs, `DomainMapper`, and 17 REST controllers under `/api/v1/*`.
- Integrated Spring Security 6, BCrypt(12), JWT access tokens + SHA-256 `HttpOnly` refresh token rotation, 5-attempt account lockout, IP rate limiting (`RateLimitingFilter`), `@PreAuthorize` RBAC `PermissionGuard`, `AuditService`, and `BootstrapAdminRunner`.
- Integrated `springdoc-openapi` Swagger UI (`/swagger-ui.html`, `/v3/api-docs`).
- Implemented membership approval -> member provisioning (`feeRequired=false`), pessimistic-locked event capacity & team size (6–7) enforcement, cancellation cutoff rules, and CSV exports.
- Added JUnit 5, Mockito, `@DataJpaTest`, and `@SpringBootTest` `MockMvc` test suite (`15/15` passing) plus `database/scripts/init_quantanova_db.sql`.

## [0.3.0-phase3] - 2026-12-08
### Added
- Built all 12 official MRU–QuantaNova public website pages, SEO metadata, API/sample service integration, and RTL test suite (`29/29` passing).

## [0.2.1-phase2-qa] - 2026-12-08
### Fixed & Verified
- Locked desktop sidebars in `AdminLayout` and `StudentLayout`, repositioned `ToastViewport` to `top-20`, and verified across 4 viewports.

## [0.2.0-phase2] - 2026-12-08
### Added
- Implemented strict Black/Charcoal/Gold design system, reusable UI component library, quantum visuals, and three layouts.

## [0.1.0-phase1] - 2026-12-08
### Added
- Initialized Git repository, folder structure, documentation, frontend foundation, and Flyway backend foundation.
