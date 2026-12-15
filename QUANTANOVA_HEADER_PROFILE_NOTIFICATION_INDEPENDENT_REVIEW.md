# MRU–QuantaNova — Independent Security & Code Review Report
## Header Profile, My Profile & Notification Center

**Review Date:** 2026-12-16  
**Branch Reviewed:** `feat/header-profile-notifications` (uncommitted working tree diff against `main` @ `8fda86a95984bf480dc26ddc7046a204007769c5`)  
**Implementation Report Reviewed:** `QUANTANOVA_HEADER_PROFILE_NOTIFICATION_IMPLEMENTATION_REPORT.md`  
**Audit Mode:** Strictly READ-ONLY (zero source, test, migration, configuration, Git history, or production modifications)  
**Final Verdict:** **PASS**

---

## 1. Category-by-Category Assessment

| # | Review Category | Verdict | Key Verification Basis |
|---|---|---|---|
| 1 | Backend Security Review | **PASS** | Strict `principal.getUserId()` scoping, role/status immutability on `/users/me`, `403` cross-user notification isolation, JSON `401` on unauthenticated calls, safe `avatarUrl` & `linkPath` sanitization |
| 2 | Database Migration Review | **PASS** | Consistent single-statement DDL in `db/migration` & `db/migration-tidb` `V7`, non-destructive `NULL` column addition, cascade FK & covering unread/created indexes, verified V1–V7 in H2 MySQL mode |
| 3 | Avatar Upload Security | **PASS** | Auth required (`401` anonymous), all 8 roles permitted for `avatars`, admin folders still RBAC-restricted, magic bytes + `ImageIO` structural decode + UUID filenames, B2 config untouched |
| 4 | Notification Lifecycle Review | **PASS** | Validated triggers across all 7 domain services (`MembershipService`, `EventService`, `TeamService`, `ContentService`, `ContactService`, `UserService`, `AuthService`), rollback atomicity, draft suppression, deduplication |
| 5 | Frontend Review | **PASS** | `HeaderAccountBar`, `NotificationBell`, `NotificationContext`, `UserAvatar`, `RoleBadge`, `Navbar`, `StudentLayout`, `AdminLayout`, `constants.js`, `AppRoutes`, and `PortalProfilePage` verified across all 8 roles |
| 6 | Regression Review | **PASS** | Login/registration, cookie/CSRF/refresh session handling, 8-role RBAC matrix (including `PRESIDENT` exclusion from `/admin/settings` & `/admin/users`), media delivery/ETag, and `application-prod.yml` safety flags unchanged |
| 7 | Test Verification | **PASS** | Independently ran Backend Maven (`70/70`), Frontend Vitest (`97/97` across 10 files), and Vite production build (`1,686` modules, 0 errors) |
| 8 | Git & Production Safety | **PASS** | `main` unchanged at `8fda86a95984bf480dc26ddc7046a204007769c5`; zero commits/pushes/merges/deployments; all existing Markdown reports preserved untouched |
| 9 | Post-Audit `DEFECT-01` Remediation Review | **PASS** | Reviewed `ContentService.java`, `NotificationBell.jsx`, `AppRoutes.jsx`, and 3 regression test additions; announcement links cleanly open `/portal`, direct `/announcements` redirects to `/` |

---

## 2. File-by-File Security & Architecture Findings

### 2.1 Backend Security, Schema & Uploads
- **`backend/src/main/java/edu/mru/quantanova/controller/UserController.java` & `service/UserService.java`:**
  - `GET /api/v1/users/me` and `PUT /api/v1/users/me` bind `@AuthenticationPrincipal CustomUserDetails principal` and update only `principal.getUserId()`.
  - `AuthDtos.UpdateProfileRequest` limits writable fields to `fullName`, `department`, `academicYear`, `phone`, and optional `avatarUrl`. Client-supplied `role` or `active` fields cannot escalate privileges.
  - `validateAndNormalizeAvatarUrl()` rejects URIs exceeding 500 chars and permits only `""` (clear), relative `/api/v1/uploads/files/avatars/<uuid>.(jpg|png|webp)` paths, or valid `https://` URIs with non-blank hosts; unsafe schemes (e.g., `javascript:alert(1)`) throw `BusinessRuleException("INVALID_AVATAR_URL")` (HTTP `422`).
  - `UserSummaryDto` is returned only to the authenticated owner or `USERS_MANAGE`/`MEMBERS_READ` admin endpoints and contains no password hashes or tokens.
- **`backend/src/main/java/edu/mru/quantanova/controller/NotificationController.java`, `service/NotificationService.java`, `repository/NotificationRepository.java`:**
  - `SecurityConfig` requires authentication on `/api/v1/notifications/**` via `.anyRequest().authenticated()`, returning `401` JSON (`UNAUTHORIZED`) with `Cache-Control: no-store`.
  - `listNotifications()` clamps page size (`1..50`) and queries strictly by authenticated `userId`.
  - `markAsRead()` verifies `Objects.equals(ownerId, userId)` and throws `AccessDeniedException` (HTTP `403`) for any cross-user attempt.
  - `markAllAsRead()` updates only `WHERE n.recipient.id = :recipientId AND n.read = false`.
  - `sanitizeInternalPath()` rejects external or protocol-relative (`//`) links, preventing open-redirect payloads via notification metadata.
- **`backend/src/main/java/edu/mru/quantanova/controller/UploadController.java`, `service/UploadValidator.java`, `config/SecurityConfig.java`:**
  - `POST /api/v1/uploads/avatars` allows any authenticated `principal` across all 8 roles (`401` anonymous), while keeping `posters`, `committee`, `gallery`, `projects`, `resources`, and unknown folders guarded by `RolePermissions`.
  - `UploadValidator` checks file emptiness, path traversal characters, magic bytes (`jpg`/`png`/`webp` only for `avatars`), MIME consistency, `ImageIO` dimensions/pixels/structural decode, and active script/polyglot signatures, then stores under an immutable server-generated `UUID` filename so one user cannot overwrite or delete another user's avatar.
  - `GET`/`HEAD /api/v1/uploads/files/avatars/*` permit anonymous `<img>` fetches with UUID path regex validation and no impact on private `resources/*` authorization or Backblaze B2 permissions.
- **`db/migration/V7__user_profile_avatar_and_notifications.sql` & `db/migration-tidb/V7__user_profile_avatar_and_notifications.sql`:**
  - Both files match verbatim and use TiDB-compatible single-statement DDL (`ALTER TABLE users ADD COLUMN avatar_url ...` + `CREATE TABLE notifications ...` with `fk_notifications_recipient` and composite indexes `idx_notifications_recipient_created`, `idx_notifications_recipient_unread`). Existing user rows remain intact (`avatar_url` defaults to `NULL`).
  - Production TiDB was not touched.

### 2.2 Notification Lifecycle Triggers
- **Verified Services:** `MembershipService`, `EventService`, `TeamService`, `ContentService`, `ContactService`, `UserService`, `AuthService`.
- All 7 services use `@Autowired(required = false)` setter injection (preserving existing constructors) and execute inside caller `@Transactional` scopes, ensuring rolled-back domain mutations do not persist orphan notifications.
- `NotificationService.saveForRecipients()` deduplicates recipient IDs via `LinkedHashMap`, ignores inactive accounts, and respects `excludeUserId`.
- Draft events (`EventStatus.DRAFT`), unpublished/archived announcements, and unpublished student project proposals (`PROPOSED`) do not broadcast to club members (`STUDENT`/`MEMBER`); instead, proposals and contact inquiries route strictly to roles holding `TECHNICAL_CONTENT_MANAGE` or `CONTACT_MANAGE`.

### 2.3 Frontend Implementation & Regression Checks
- **`HeaderAccountBar.jsx`, `UserAvatar.jsx`, `RoleBadge.jsx`, `NotificationBell.jsx`, `NotificationContext.jsx`:**
  - Authenticated users across all 8 roles display `NotificationBell` (badge hidden at `0`, exact count `1..9`, `9+` when `> 9`), dynamic `user.fullName`, blue `RoleBadge`, and circular `UserAvatar` with `onError` initials fallback.
  - Anonymous visitors see no bell or account summary in `Navbar.jsx`.
  - `NotificationBell` supports `All` vs `Unread` tabs, per-item `Mark as Read`, `Mark All as Read`, empty/loading/error states, Escape/outside-click dismissal, and role-aware click guard (`canAccessNotificationLink`) blocking unauthorized `/admin/*` navigation.
  - `NotificationContext` clears notification list and unread count immediately when `isAuthenticated` becomes `false` (logout/expiration).
- **Unified `My Profile` (`constants.js`, `StudentLayout.jsx`, `AdminLayout.jsx`, `AppRoutes.jsx`, `PortalProfilePage.jsx`):**
  - `My Profile` renders for `STUDENT`/`MEMBER` (`/portal/profile`) and all 6 admin roles (`/admin/profile` via unconditional `Account` group in `ADMIN_NAV_GROUPS`), visible in desktop sidebars and mobile drawers with active highlight states.
  - `PortalProfilePage` locks `email`, `studentId`, and `role` as read-only, provides explicit `Edit Profile` / `Save Changes` / `Cancel` controls and avatar upload/removal, and calls `AuthContext.refreshProfile()` after saving to synchronize header UI state.

---

## 3. Non-Blocking Advisory Notes (No Fixes Applied)

1. **Low / Responsive Drawer Popover Positioning (`Navbar.jsx` + `NotificationBell.jsx`):** On very narrow viewports (`<375px`), if an authenticated user opens the mobile hamburger drawer and clicks the secondary `NotificationBell` nested inside the drawer row rather than the primary top-bar bell, its `right-0 w-80` popover can extend slightly past the left viewport edge. No blocker for standard `375px`+ layouts or primary header bell interaction.
2. **Low / Future Broadcast Scale (`NotificationService.notifyAllActiveUsers`):** Fan-out queries `userRepository.findByActiveTrue()` synchronously within the publishing transaction. Suitable for current club scale on TiDB Free Starter; batch/async post-commit fan-out is recommended only if total active accounts grow by an order of magnitude.

---

## 4. Independent Verification Evidence

| Verification Command | Result | Status |
|---|---|---|
| `mvn.cmd -o -B -Daether.syncContext.named.factory=noop -DargLine=... -f backend/pom.xml package` | `Tests run: 70, Failures: 0, Errors: 0, Skipped: 0`; `quantanova-backend-0.2.0-SNAPSHOT.jar` packaged (`58.035 s`) | **PASS** |
| `npm.cmd --prefix frontend test` | `Test Files 10 passed (10)`, `Tests 97 passed (97)` (`0 failed, 0 skipped`) | **PASS** |
| `npm.cmd --prefix frontend run build` | `1686 modules transformed`, built in `3.37s` | **PASS** |
| `git diff --check` | Exit code `0` (clean whitespace hygiene) | **PASS** |
| `git branch` / `git rev-parse` / `git status --short` | On `feat/header-profile-notifications`; `main` unchanged at `8fda86a95984bf480dc26ddc7046a204007769c5`; all existing `.md` reports intact | **PASS** |
| Live Render/Vercel/TiDB Production Inspection | Verified baseline `8fda86a9...` public + `SUPER_ADMIN` live; `feat/header-profile-notifications` remains unpushed/undeployed | **BLOCKED (Not Yet Deployed)** |

### Required Fixes
None. Zero security vulnerabilities, authorization bypasses, migration conflicts, or test regressions were identified.

---

## 5. Final Verdict

**PASS** — `feat/header-profile-notifications` is approved from a local security, migration, architecture, UI, and regression standpoint for your next separately authorized commit, merge, push, and deployment workflow. No commits, pushes, merges, deployments, or production modifications were performed during this review.
