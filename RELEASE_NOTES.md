# RELEASE NOTES — MRU–QuantaNova RC1

**Release Candidate:** `MRU–QuantaNova RC1` (`0.9.0-rc-audit`)  
**Frozen Commit:** `6725159` on branch `main`  
**Build Versions:** Backend `quantanova-backend` `0.2.0-SNAPSHOT` | Frontend `mru-quantanova-frontend` `0.1.0`  
**Audit Determination:** **CONDITIONAL PASS**

> **Release Freeze Notice:** No release Git tag has been created, public deployment has **not** occurred, and annual ₹500 membership fee collection remains **disabled** (`MEMBERSHIP_FEE_ENABLED=false`, `MEMBERSHIP_FEE_POLICY_APPROVED=false`) pending official university authorization.

---

## 1. Included Capabilities (Phases 1–8 + Security Hardening + RC1 Audit)

### Public Website (12 Sections)
- **Complete Navigation & Brand Identity:** Deep Black (`#101010`), Charcoal (`#252525`), Metallic/Champagne Gold (`#B89A5A`/`#D8BD83`), Off White (`#F5F5F5`), Neutral Grey (`#A3A3A3`), quantum-inspired line/orbital graphics respecting `prefers-reduced-motion`, skip-to-content navigation, and visible focus outlines.
- **Dynamic Sections:** `Home`, `About Us`, `Domains` (all 11 emerging technology tracks + live keyword filter/reset), `Events` (public upcoming/past only; `DRAFT` hidden), `Our Team` (including Previous Committee Archives), `Membership` (disabled provisional ₹500 notice), `Projects & Research` (published only + keyword filter), `Collaborations`, `Resources` (normalized `ResourceType` filters + search), `Gallery` (media & album filters), `Achievements` (published highlights + search), and `Contact Us` (general & `COLLABORATION` enquiries persisted to MySQL).

### Student Portal & Security
- **Authentication & Session Safety:** BCrypt(12) passwords, 5-attempt lockout, in-memory JWT access tokens (`AuthContext`, zero `localStorage`/`sessionStorage` secrets), rotating SHA-256 `HttpOnly` refresh cookies (`SameSite=Strict`), CSRF protection (`X-XSRF-TOKEN`) on cookie-backed auth endpoints, replay detection revoking all user refresh tokens, and single-flight client refresh coalescing preventing React 18 `<StrictMode>` hard-reload races.
- **Password Recovery:** Enumeration-safe recovery request logging, atomic single-use expiring reset tokens (`markUsedIfActive`), optional approved SMTP delivery (`MAIL_ENABLED`), and `SUPER_ADMIN`-assisted single-use token generation when SMTP is disabled.
- **Membership & Events:** Membership application workflow (`PENDING` -> `APPROVED`/`REJECTED` -> `ACTIVE` member with `feeRequired=false`), individual registrations, team registrations (`6–7` participant support, unique join codes), pessimistic `Event -> Team` locking preventing seat overbooking, and deterministic team leader transfer / clean empty-team cancellation on leader withdrawal.

### Admin Dashboard (15 Modules & 6 RBAC Roles)
- Complete backend + frontend role-scoped administration (`SUPER_ADMIN`, `PRESIDENT`, `VICE_PRESIDENT`, `TECHNICAL_ADMIN`, `EVENT_ADMIN`, `MEDIA_ADMIN`) across Control Center analytics, Applications, Members Directory & CSV export, Events & Attendance (bulk/manual marking, report metrics, CSV export), Teams, Contact Inbox, Domains & Projects, Learning Resources, Achievements, Announcements, Gallery + validated file uploads (`ImageIO` bounds, polyglot check, sandboxed CSP serving), Committee & Archives, Users & Roles (including last-`SUPER_ADMIN` safeguard), Website Settings (`BRANDING_LOCKED` & fee approval lock), and filtered Audit Logs.

---

## 2. Key Fixes Landed in Security Hardening (`6669d5c`) & RC1 Audit (`6725159`)

1. **Strict Filter-Level Public `GET` Isolation (`SecurityConfig.java`):** Removed broad `/**` wildcards from public `GET` matchers so unauthenticated calls to protected sub-routes (e.g., `GET /api/v1/events/{id}/export`) return `401 Unauthorized` at the security filter chain; verified with `IndependentSecurityMatrixTest`.
2. **React 18 `<StrictMode>` Single-Flight Refresh (`authService.js`):** Coalesced simultaneous `authService.refresh()` calls into one shared request promise so hard browser reloads (`page.goto`) never trigger false refresh-token replay revocations.
3. **`DomainsPage` Empty-State Reset CTA (`DomainsPage.jsx`):** Fixed `EmptyState` action button rendering (`"Reset Search"`) when domain searches yield zero matches.
4. **Windows Backup & Restore Script Fixes (`backup_db.ps1`, `restore_db.ps1`):** Switched `mysqldump` export to UTF-8 `--result-file`, added MySQL 8.0 binary path lookup and optional `MYSQL_PWD` support, and preserved `-ConfirmRestore` safety enforcement.

---

## 3. Verification Summary at Freeze Commit `6725159`

- **Backend (`mvn.cmd -B -o -f backend/pom.xml package`):** **36/36 tests passing** (`0` failures, `0` errors, `0` skipped; `37.485 s`) on isolated H2 test DB.
- **Frontend (`npm.cmd --prefix frontend test`):** **7 test files, 45/45 tests passing** (`4.05s`).
- **Frontend Bundle (`npm.cmd --prefix frontend run build`):** `1673` modules compiled in `2.81s`; entry JS `289.02 kB` (`gzip: 88.68 kB`).
- **Live Browser & Isolated MySQL `8.0.46` QA:** Passed across all 12 public routes, student & team lifecycles, all 15 admin modules, hard reload refresh persistence, backup & gated restore (`19` tables), and 4 responsive viewports (`375x812`, `768x1024`, `1366x768`, `1920x1080`).

---

## 4. Explicit Exclusions / Post-Approval Dependencies

- Membership payments remain disabled (`MEMBERSHIP_FEE_ENABLED=false`, `MEMBERSHIP_FEE_POLICY_APPROVED=false`).
- Email password-reset delivery defaults to disabled (`MAIL_ENABLED=false`) until Malla Reddy University SMTP credentials are supplied.
- Public deployment, domain DNS, SSL termination, persistent upload volume provisioning, and scheduled server backups await formal institutional infrastructure & governance approval.
