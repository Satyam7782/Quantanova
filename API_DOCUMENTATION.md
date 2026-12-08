# API ARCHITECTURE — MRU–QuantaNova

**Base URL:** `/api/v1`  
**Format:** `application/json` (UTF-8), ISO-8601 UTC/offset timestamps

## 1. Conventions & Envelopes

- **Naming:** Plural lowercase kebab-case nouns (`/membership-applications`, `/event-registrations`).
- **Success Response:**
  ```json
  {
    "success": true,
    "message": "Operation completed",
    "data": {},
    "timestamp": "2026-12-08T14:20:00Z"
  }
  ```
- **Error Response (Sanitized — Never Leaks Stack Traces or SQL):**
  ```json
  {
    "success": false,
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "fieldErrors": { "email": "Must be a valid email address" },
    "correlationId": "c7a91e4b-...",
    "timestamp": "2026-12-08T14:20:00Z"
  }
  ```

## 2. Endpoint Groups

| Group | Base Path | Primary Operations & Access |
| :--- | :--- | :--- |
| **Auth** | `/api/v1/auth` | `POST /register` (Student only), `POST /login`, `POST /refresh`, `POST /logout`, `GET /me` |
| **Users** | `/api/v1/users` | `GET/PUT /me` (authenticated profile), admin user listing/role assignment (`SUPER_ADMIN`) |
| **Members** | `/api/v1/members` | `GET /me` (confirmed student membership), admin member directory/status updates |
| **Membership Applications** | `/api/v1/membership-applications` | `POST /` (apply), `GET /me` (status), `GET /` & `PATCH /{id}/review` (Admin approve/reject) |
| **Events** | `/api/v1/events` | `GET /` & `GET /{slug}` (Public + live seats), `POST/PUT/DELETE /{id}` (Admin), `GET /{id}/export` (CSV) |
| **Event Registrations** | `/api/v1/event-registrations` | `POST /individual`, `GET /me`, `POST /{id}/cancel`, `GET /event/{eventId}` & `PATCH /{id}/attendance` (Admin) |
| **Teams** | `/api/v1/teams` | `POST /` (create team with size limits), `POST /join` (by `teamCode`), `GET /me`, `GET /event/{eventId}` (Admin) |
| **Committee** | `/api/v1/committee` | `GET /` (Public executive team), `POST/PUT/DELETE` (Admin) |
| **Projects** | `/api/v1/projects` | `GET /` (Public filterable by domain/status), `POST/PUT/DELETE` (Admin) |
| **Achievements** | `/api/v1/achievements` | `GET /` (Public), `POST/PUT/DELETE` (Admin) |
| **Announcements** | `/api/v1/announcements` | `GET /` (Public published notices), `POST/PUT/DELETE` (Admin) |
| **Gallery** | `/api/v1/gallery` | `GET /` (Public media), `POST/DELETE` (Admin validated image upload) |
| **Resources** | `/api/v1/resources` | `GET /` (Public/Member-gated learning resources + 11 domains), `POST/PUT/DELETE` (Admin) |
| **Contact** | `/api/v1/contact` | `POST /` (Public rate-limited submission), `GET /` & `PATCH /{id}/status` (Admin inbox) |
| **Admin** | `/api/v1/admin` | `GET /dashboard` (real DB metrics), `GET/PUT /settings` (incl. `membershipFeeEnabled`), `GET /audit-logs`, `GET /domains` |
