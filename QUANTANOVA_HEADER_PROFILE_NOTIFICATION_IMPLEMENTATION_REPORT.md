# MRU–QuantaNova — Unified Header User Profile, My Profile & Notification Center Implementation Report

**Date:** 2026-12-16  
**Branch:** `feat/header-profile-notifications` (branched from `main` @ `8fda86a95984bf480dc26ddc7046a204007769c5`)  
**Status:** Local implementation and automated verification **COMPLETE** (uncommitted, unpushed, undeployed — awaiting review and explicit approval before commit/merge/push/deploy).

---

## 1. Executive Summary

Implemented one unified, reusable user profile header, `My Profile` sidebar navigation/view/edit experience, avatar upload pipeline, and persistent Notification Center across all eight authenticated QuantaNova roles (`SUPER_ADMIN`, `PRESIDENT`, `VICE_PRESIDENT`, `TECHNICAL_ADMIN`, `EVENT_ADMIN`, `MEDIA_ADMIN`, `MEMBER`, `STUDENT`), reusing existing Spring Security, Flyway, Storage, Audit, Toast, and Layout infrastructure without adding external paid dependencies or modifying production data.

---

## 2. Summary of Verified Changes

### 2.1 Database & Schema (Flyway V7)
- Added `V7__user_profile_avatar_and_notifications.sql` to both standard (`backend/src/main/resources/db/migration/`) and TiDB Cloud single-statement DDL (`backend/src/main/resources/db/migration-tidb/`):
  - `ALTER TABLE users ADD COLUMN avatar_url VARCHAR(500) NULL AFTER phone;`
  - `CREATE TABLE notifications (...)` with recipient foreign key (`ON DELETE CASCADE`) and covering indexes `idx_notifications_recipient_created` and `idx_notifications_recipient_unread`.
- Verified both `db/migration` and `db/migration-tidb` V1–V7 execute cleanly in H2 MySQL compatibility mode via `Phase1PerformanceOptimizationTest`.

### 2.2 Backend Profile, Avatar Storage & Security
- **`User.java` / `UserSummaryDto.java` / `UserMapper.java` / `UpdateProfileRequest`:** Added optional `avatarUrl` with backward-compatible record constructors.
- **`UserService.java`:** `updateProfile()` persists `fullName`, `department`, `academicYear`, `phone`, and validates `avatarUrl` (only `/api/v1/uploads/files/avatars/<uuid>.(jpg|png|webp)`, valid `https://` URI, or empty string to clear; rejects unsafe schemes like `javascript:` with `INVALID_AVATAR_URL` / HTTP `422`). Calls remain scoped to `principal.getUserId()` and ignore any client-supplied role/status fields.
- **`UploadValidator.java` / `UploadController.java` / `SecurityConfig.java`:** Added `"avatars"` folder with magic-byte image validation (`jpg`/`png`/`webp`), authenticated upload access for all 8 roles (`401` for anonymous), and public `GET`/`HEAD` showcase delivery under UUID filenames for `<img>` rendering while keeping private/admin folders protected.

### 2.3 Persistent Notification Center & Domain Triggers
- **Core Entities & API:** Added `NotificationCategory` (`EVENT`, `MEMBERSHIP`, `ANNOUNCEMENT`, `APPLICATION`, `ADMINISTRATIVE`), `Notification`, `NotificationRepository`, `NotificationDtos`, `NotificationService`, and `NotificationController` (`GET /api/v1/notifications`, `GET /api/v1/notifications/unread-count`, `PATCH /api/v1/notifications/{id}/read`, `POST /api/v1/notifications/read-all`).
- **Strict Ownership Enforcement:** `NotificationService.markAsRead()` verifies `recipient.id == principal.getUserId()` and throws `AccessDeniedException` (HTTP `403`) on cross-user access; `markAllAsRead()` and list/count queries filter strictly by authenticated `principal.getUserId()`. Internal `linkPath` values are sanitized.
- **Real Domain Lifecycle Integration:** Wired `NotificationService` (using `@Autowired(required = false)` setters) into `MembershipService`, `EventService`, `TeamService`, `ContentService`, `ContactService`, `UserService`, and `AuthService` for real application, membership, event registration/cancellation/update/attendance, team creation/join, announcement, project, gallery, contact inquiry, account creation/role-change, and password-update events. Draft/unpublished content does not trigger user notifications.

### 2.4 Unified Frontend Header, `My Profile` & Notification UI
- **Services & Context:** Added `notificationService.js`, `studentService.uploadAvatar()`, and `NotificationContext.jsx` (wrapped inside `AuthProvider` in `App.jsx` with 60s unread polling for authenticated users only).
- **Reusable UI Components:**
  - `UserAvatar.jsx`: circular avatar using `resolveMediaUrl()` with `onError` fallback to initials.
  - `RoleBadge.jsx` & `Badge.jsx` (`variant="blue"`): dynamic blue rounded badge rendering each user's actual role across all 8 roles.
  - `NotificationBell.jsx`: bell icon + red unread badge (hidden at `0`, exact `1..9`, `9+` when `> 9`) opening the Notification Center with `All` / `Unread` tabs, category badges, timestamps, `Mark as Read`, `Mark All as Read`, permission-checked click navigation (`canAccessNotificationLink`), loading/error/empty states, and Escape / outside-click dismissal.
  - `HeaderAccountBar.jsx`: shared header widget combining `NotificationBell`, dynamic `user.fullName`, blue `RoleBadge`, and circular `UserAvatar`, integrated into `Navbar.jsx` (desktop and mobile, hidden when unauthenticated), `StudentLayout.jsx`, and `AdminLayout.jsx`.
- **`My Profile` Navigation & Unified Page:**
  - Updated `STUDENT_NAV_ITEMS` in `constants.js` (`My Profile` -> `/portal/profile`).
  - Added unconditional `Account -> My Profile` (`/admin/profile`) to `ADMIN_NAV_GROUPS` in `constants.js` and `AppRoutes.jsx` so all 6 admin roles (`SUPER_ADMIN`, `PRESIDENT`, `VICE_PRESIDENT`, `TECHNICAL_ADMIN`, `EVENT_ADMIN`, `MEDIA_ADMIN`) can open the shared `PortalProfilePage` inside `AdminLayout`.
  - Upgraded `PortalProfilePage.jsx` with a profile identity header card, `Edit Profile` / `Save Changes` / `Cancel` mode, avatar upload (`Upload Photo` / `Remove Photo`), read-only institutional fields (`email`, `studentId`, `role`), live `AuthContext.refreshProfile()` synchronization, and existing password rotation.

---

## 3. Verification Results

| Check | Command | Result | Status |
|---|---|---|---|
| Backend Full Suite + Package | `mvn.cmd -o -B -Daether.syncContext.named.factory=noop -DargLine=-javaagent:... -f backend/pom.xml package` | `Tests run: 70, Failures: 0, Errors: 0, Skipped: 0`; JAR built | **PASS** |
| Frontend Vitest Suite | `npm.cmd --prefix frontend test` | `Test Files 10 passed (10)`, `Tests 94 passed (94)` | **PASS** |
| Frontend Production Build | `npm.cmd --prefix frontend run build` | `1686 modules transformed`, built in `4.00s` | **PASS** |
| Working Tree Diff Hygiene | `git diff --check` | Exit code `0` | **PASS** |
| Live Production / Staging UI Verification | Not performed against live production endpoints (local branch only) | Deferred until deployment approval | **BLOCKED (Awaiting Push/Deploy Approval)** |

### New Verification Suites Added
- `backend/src/test/java/edu/mru/quantanova/ProfileAndNotificationIntegrationTest.java`: tests all 8 roles for own-profile `GET`/`PUT`, `avatars` upload & delivery, role-tampering prevention, unsafe URL rejection, anonymous blocking, cross-user notification `403` isolation, unread filtering, `read-all`, and role-based domain routing.
- `frontend/src/__tests__/HeaderProfileAndNotifications.test.jsx`: tests `HeaderAccountBar` & `RoleBadge` across all 8 roles, `UserAvatar` initials fallback, anonymous hiding in `Navbar`, `NotificationBell` `0`/`1-9`/`9+` badge, `All`/`Unread` filtering, `Mark as Read` / `Mark All as Read`, restricted link blocking, `My Profile` desktop/mobile sidebar visibility & active states across all 8 roles, and `PortalProfilePage` Edit/Cancel/Avatar/Save flow.

---

## 4. Safety & Preservation Confirmation
- Current branch: `feat/header-profile-notifications`.
- `main` (`8fda86a95984bf480dc26ddc7046a204007769c5`), remote `origin/main`, Render, Vercel, TiDB production database, `.env`, and Backblaze B2 remain untouched.
- Membership fee and admin bootstrap flags remain disabled (`false`).
- All 30 pre-existing untracked Markdown audit/remediation reports remain preserved untouched.
