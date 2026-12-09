# TESTING & VERIFICATION REPORT — MRU–QuantaNova

This document records the test suites, live integration checks, and observed QA results across Frontend, Backend, Security, Database, Responsiveness, and Accessibility.

---

## 1. Automated Test Commands

```powershell
# Frontend unit & component tests (Vitest + React Testing Library)
npm.cmd --prefix frontend test

# Frontend production bundle check
npm.cmd --prefix frontend run build

# Backend JUnit 5, Mockito & Spring Security integration tests + JAR build (H2 isolated test DB)
mvn.cmd -B -o -f backend/pom.xml package
```

---

## 2. Automated Test Coverage Summary (Latest Clean Run)

### Backend (`mvn.cmd -B -o -f backend/pom.xml package` — H2 Isolated Test DB)
- **Result:** **35 passed / 0 failed / 0 errors / 0 skipped** (`BUILD SUCCESS` in `37.138 s`)
- **Test Suites Executed:**
  1. `ApiEndToEndIntegrationTest` (3 tests) — End-to-end REST controller & persistence flows
  2. `AuthAndMembershipServiceTest` (Mockito unit suite) — Password encoding, signup rules, membership application status transitions
  3. `EventAndTeamServiceTest` (Mockito unit suite) — Event seat capacity checks, team sizes (6–7), cancellation cutoffs
  4. `Phase6MembershipAndEventIntegrationTest` — Server-side filters, attendance bulk marking, reports, team roster cleanup, CSV exports
  5. `Phase7AdminContentAndPermissionTest` — All 6 admin roles across CMS/uploads/settings, last-`SUPER_ADMIN` protection, branding lock, filtered audit logs, structural 1x1 PNG upload
  6. `RateLimitingFilterTest` (2 tests) — Bounded bucket eviction, `MAX_BUCKETS` cap, `429 Retry-After`, non-sensitive route exemption, and trusted-proxy `X-Forwarded-For` handling
  7. `RepositoryIntegrationTest` (2 tests) — `@DataJpaTest` unique constraints & indexed domain/project queries
  8. `RolePermissionsTest` (3 tests) — RBAC permission matrix unit checks
  9. `SecurityCorrectionsIntegrationTest` (7 tests) — Unpublished project ID (`404`) & draft event slug (`404`) visibility across all event statuses (`DRAFT`, `UPCOMING`, `COMPLETED`, `CANCELLED`), enumeration-safe recovery + approved mail delivery hook + `SUPER_ADMIN` assisted recovery token, multi-thread simultaneous refresh-token race + replay revocation, team leader transfer + empty team + concurrent multi-thread joins, membership fee safety gate (`FEE_POLICY_NOT_APPROVED`, `PENDING_PAYMENT`, `FEE_PAYMENT_REQUIRED`), and polyglot/ImageIO/sandboxed upload security
  10. `SecurityHardeningIntegrationTest` (7 tests) — `401`/`403` RBAC isolation, 5-attempt account lockout & BCrypt storage, CSRF on `/auth/refresh`, student data isolation, expiring SHA-256 reset tokens, configurable email domain validation, HTTP security hardening headers, and `400 INVALID_PAYLOAD` handling.

### Frontend (`npm.cmd --prefix frontend test` — Vitest + React Testing Library)
- **Result:** **7 test files, 43 passed / 0 failed** (`Duration 3.56s`)
- **Test Suites Executed:**
  1. `App.test.jsx` (1 test) — Application shell branding & domains
  2. `Layouts.test.jsx` (3 tests) — Public, Student Portal, and Admin layouts + mobile navigation
  3. `DesignSystemComponents.test.jsx` (8 tests) — UI primitive controls, modals, forms, badges, states
  4. `PublicWebsite.test.jsx` (18 tests) — All 12 public route renders & metadata, Domain subsections, provisional ₹500 notice, Team archives fallback, Events modal, Contact validation/error handling, live `ProjectDto` normalization & keyword search
  5. `StudentPortalAndAuth.test.jsx` (4 tests) — Login, registration, Student Portal routes, RBAC admin boundary
  6. `AdminMembershipAndEvents.test.jsx` (4 tests) — Admin applications, members, events, and team views
  7. `Phase7AdminModules.test.jsx` (5 tests) — Role-scoped Admin sidebar, projects, committee, announcements, contact inbox, audit logs, and `SUPER_ADMIN` assisted recovery token generation

### Production Build (`npm.cmd --prefix frontend run build`)
- **Result:** `vite v6.4.6` compiled `1673` modules cleanly in `2.64s`.
- **Route Splitting Optimization:** Entry bundle `index-Cw6O3Rw7.js` = **`288.96 kB`** (`gzip: 88.64 kB`) with zero `>500 kB` chunk warnings.

---

## 3. Live Full-Stack Integration & Browser QA (MySQL 8.0.46)

- **Environment:** `http://localhost:5173` (Vite proxy) -> Spring Boot `:8080` -> MySQL `8.0.46` (`127.0.0.1:3306/quantanova_db`, Flyway v5).
- **Verified Live Workflows:**
  - `SUPER_ADMIN` authentication (`200 OK`), `/admin/settings` updates (`homepage_announcement_banner`, `social_linkedin_url`), `/admin/projects`, `/admin/resources` (`201 Created`, verified fix for `ResourceType` enum alignment), `/admin/achievements`, `/admin/committee` (archived member `active=false`), and `/admin/events`.
  - All 12 public pages rendered with live MySQL records (no `[Sample]` fallback banners when API data existed), working keyword search & empty-state resets on `/domains`, `/projects`, `/resources`, and `/achievements`, archived committee rendering on `/team`, and real `POST /api/v1/contact` submission (`201 Created`) persisted in `/admin/messages`.
  - Student signup (`/register` -> `201`), `/portal/membership` application (`PENDING`, disabled ₹500 notice), `/portal/events` registration (capacity decrement `55/55` -> `54/55`), Admin `/admin/applications` approval (`APPROVED`), real `/admin` dashboard DB counters, and `/admin/audit-logs` trail.
  - Observed live HTTP headers on `GET /api/v1/health`: `200 OK`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Cache-Control: no-cache, no-store, max-age=0, must-revalidate`.
- **Responsiveness & Accessibility Verified:**
  - Zero horizontal bounding overflow (`bodyWidth <= viewportWidth`) checked across Mobile (`375x812`), Tablet (`768x1024`), Laptop (`1366x768`), and Desktop (`1920x1080`) on `/`, `/events`, `/portal`, and `/admin`.
  - Keyboard `Tab` navigation confirmed visible skip-link focus (`Skip to content` `#main-content`) and gold focus outlines.
  - CSS `prefers-reduced-motion: reduce` rule verified in `frontend/src/styles/index.css`.
- **Known Verification Constraints:**
  - Sandboxed headless browser worker disabled arbitrary `page.evaluate`, `emulateMedia`, and direct `localStorage`/`performance.getEntriesByType` API inspection; client-side token isolation (`AuthContext` memory-only tokens) is established by code inspection and `AuthContext` unit coverage, while Lighthouse CLI was not run in this environment.
