# API ARCHITECTURE & REFERENCE — MRU–QuantaNova

**Base URL:** `/api/v1`  
**Interactive OpenAPI / Swagger UI:** `/swagger-ui.html` (verified live `200 OK` on `dev` MySQL runtime; disabled when `SPRING_PROFILES_ACTIVE=prod`)  
**OpenAPI Spec JSON:** `/v3/api-docs` (verified live `200 OK` on `dev` MySQL runtime; disabled when `SPRING_PROFILES_ACTIVE=prod`)  
**Format:** `application/json` (UTF-8), ISO-8601 UTC timestamps

## 1. Response & Error Envelopes

- **Success (`ApiResponse<T>`):** `{ "success": true, "message": "...", "data": ..., "timestamp": "..." }`
- **Paginated List (`PagedResponse<T>`):** `{ "content": [...], "page": 0, "size": 20, "totalElements": 0, "totalPages": 0, "last": true }`
- **Error (`ApiError`):** `{ "success": false, "code": "VALIDATION_ERROR", "message": "...", "fieldErrors": {...}, "correlationId": "uuid", "timestamp": "..." }`
- **Common Error Codes:** `VALIDATION_ERROR` / `INVALID_PAYLOAD` (400), `UNAUTHORIZED` (401), `ACCESS_DENIED` (403), `NOT_FOUND` (404), `CONFLICT` / `DATA_CONFLICT` (409), `EVENT_FULL` / `TEAM_SIZE_EXCEEDED` / `DEADLINE_PASSED` / `INVALID_TRANSITION` (422), `RATE_LIMITED` (429).

## 2. Implemented Endpoint Groups

| Group | Base Path | Endpoints & Security |
| :--- | :--- | :--- |
| **Health** | `/api/v1/health` | `GET /` (Public runtime health + `membershipFeeEnabled` flag) |
| **Auth** | `/api/v1/auth` | `GET /csrf` (Public CSRF cookie bootstrap), `POST /register` (Public, `STUDENT` only, configurable email domain validation), `POST /login` (Public + rate-limited + 5-fail lockout), `POST /refresh` (Public, atomic single-use `HttpOnly` cookie + replay defense + `X-XSRF-TOKEN`), `POST /logout` (Cookie revocation + `X-XSRF-TOKEN`), `POST /recovery-request` (Public enumeration-safe, 15-min SHA-256 token + optional approved SMTP delivery), `POST /reset-password` (Public, atomic single-use token verification), `GET /me` (Auth), `POST /change-password` (Auth) |
| **Users** | `/api/v1/users` | `GET /me`, `PUT /me`, `GET /permissions` (Auth); `GET /` (`USERS_MANAGE` \| `MEMBERS_READ`); `POST /admin` (`USERS_MANAGE` / `SUPER_ADMIN` only); `PATCH /{id}/role` (`USERS_MANAGE` + last Super Admin guard); `POST /{id}/recovery-token` (`USERS_MANAGE`, single-use 15-min assisted reset token) |
| **Membership Applications** | `/api/v1/membership-applications` | `POST /` (accepts separated `skills`, `experience`, `skillsExperience`), `GET /me` (Auth); `GET /` (`status`, `category`, `q` search + pagination; `APPLICATIONS_REVIEW` \| `MEMBERS_READ`); `PATCH /{id}/review` (`APPLICATIONS_REVIEW`) |
| **Members** | `/api/v1/members` | `GET /me` (Auth); `GET /` (`status`, `category`, `q` search + pagination; `MEMBERS_READ`); `GET /{id}` (`MemberProfileDto`, `MEMBERS_READ`); `PATCH /{id}/status` (`MEMBERS_MANAGE`; enforces `FEE_PAYMENT_REQUIRED` if fee enforcement active & unpaid) |
| **Events** | `/api/v1/events` | `GET /` (`status`, `registrationStatus`, `teamOnly`, `q` search, excludes drafts), `GET /{slug}` (`DRAFT` restricted to `EVENTS_MANAGE` \| `ATTENDANCE_EXPORT`); `GET /admin` (includes drafts, `EVENTS_MANAGE` \| `ATTENDANCE_EXPORT`); `POST /`, `PUT /{id}`, `DELETE /{id}` (`EVENTS_MANAGE`, includes `eventEndDatetime`); `GET /{id}/export` (`ATTENDANCE_EXPORT`, `text/csv`) |
| **Event Registrations** | `/api/v1/event-registrations` | `POST /individual/{eventId}`, `GET /me`, `POST /{id}/cancel` (Auth, deterministic team leadership transfer or empty-team cancellation); `GET /event/{eventId}`, `GET /event/{eventId}/report` (`EVENTS_MANAGE` \| `ATTENDANCE_EXPORT`); `PATCH /{id}/attendance`, `PATCH /event/{eventId}/attendance/bulk` (`ATTENDANCE_EXPORT`) |
| **Teams** | `/api/v1/teams` | `POST /`, `POST /join`, `GET /me` (Auth); `POST /{id}/members` (Leader or `TEAMS_MANAGE`); `GET /event/{eventId}` (`TEAMS_MANAGE` \| `EVENTS_MANAGE`); `PATCH /{id}/status` (`TEAMS_MANAGE`) |
| **Domains** | `/api/v1/domains` | `GET /` (Public) |
| **Projects** | `/api/v1/projects` | `GET /`, `GET /{id}` (Public restricted to `published=true`; unpublished restricted to `TECHNICAL_CONTENT_MANAGE`); `GET /admin` (`TECHNICAL_CONTENT_MANAGE`); `POST /` (`TECHNICAL_CONTENT_MANAGE` \| `STUDENT` \| `MEMBER`); `PUT /{id}`, `PATCH /{id}/publish`, `DELETE /{id}` (`TECHNICAL_CONTENT_MANAGE`) |
| **Committee** | `/api/v1/committee` | `GET /` (`includeInactive` for archives); `POST /`, `PUT /{id}`, `DELETE /{id}` (`COMMITTEE_MANAGE`) |
| **Achievements** | `/api/v1/achievements` | `GET /` (Public, `published=true`); `GET /admin` (`ANNOUNCEMENTS_MANAGE`); `POST /`, `PUT /{id}`, `PATCH /{id}/publish`, `DELETE /{id}` (`ANNOUNCEMENTS_MANAGE`) |
| **Announcements** | `/api/v1/announcements` | `GET /` (Public active); `GET /admin`, `POST /`, `PUT /{id}`, `PATCH /{id}/state`, `DELETE /{id}` (`ANNOUNCEMENTS_MANAGE`) |
| **Gallery** | `/api/v1/gallery` | `GET /` (`category`, `albumName`, `mediaType`); `POST /`, `PUT /{id}`, `DELETE /{id}` (`GALLERY_MANAGE`) |
| **Resources** | `/api/v1/resources` | `GET /` (Public filters `published=true` & `membersOnly=false`); `GET /admin`, `POST /`, `PUT /{id}`, `PATCH /{id}/publish`, `DELETE /{id}` (`TECHNICAL_CONTENT_MANAGE`) |
| **Contact** | `/api/v1/contact` | `POST /` (Public, rate-limited, `inquiryType`: `GENERAL` \| `COLLABORATION`); `GET /` (`status`, `inquiryType`, `q`), `PATCH /{id}/status` (`status` + `adminNotes`; `CONTACT_MANAGE`) |
| **Uploads** | `/api/v1/uploads` | `POST /{folder}` (`posters`, `committee`, `gallery`, `projects`, `resources` with magic-byte, size, & permission validation); `GET /files/{folder}/{filename}` (Public sanitized stream) |
| **Admin** | `/api/v1/admin` | `GET /public-config` (Public + `siteSettings`); `GET /dashboard` (Any Admin + recent activities); `GET /settings` (`SETTINGS_MANAGE` \| `PRESIDENT`); `PUT /settings/{key}` (`SETTINGS_MANAGE`, branding locked); `GET /audit-logs` (`action`, `actorRole`, `targetEntity`; `AUDIT_LOGS_READ`); `GET /export/members` (optional `status` filter; `MEMBERS_READ`, `text/csv`) |
