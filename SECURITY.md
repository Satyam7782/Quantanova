# SECURITY DESIGN — MRU–QuantaNova

## 1. Authentication Strategy

- **Student-Only Self-Registration:** `POST /api/v1/auth/register` validates DTO fields and strictly assigns `Role.STUDENT`. Public creation of any administrative role is blocked at both API and service layers.
- **Bootstrap Super Admin:** On startup, if zero `SUPER_ADMIN` accounts exist and `ADMIN_BOOTSTRAP_ENABLED=true`, `BootstrapAdminRunner` reads `ADMIN_BOOTSTRAP_NAME`, `ADMIN_BOOTSTRAP_EMAIL`, and `ADMIN_BOOTSTRAP_PASSWORD` from environment variables. Credentials are never hardcoded.
- **Password Hashing:** `BCryptPasswordEncoder` with strength/cost factor **12**.
- **Brute-Force Protection:** 5 consecutive failed logins temporarily lock the account for 15 minutes (`locked_until`), combined with IP-based rate limiting.

## 2. Token & Session Lifecycle

- **Access Token:** Short-lived JWT (default `15 minutes` / `900000 ms`) signed using `HS256` with an environment-supplied 256-bit `JWT_SECRET`. Held strictly in React memory (`AuthContext`) and sent via `Authorization: Bearer <token>`; zero tokens persisted in `localStorage` or `sessionStorage`.
- **Refresh Token Rotation & Replay Defense:** Cryptographically random opaque token stored as a **SHA-256 hash** in `refresh_tokens`, issued via `HttpOnly`, `SameSite=Strict`, `Secure` (in production) cookie. Each `/auth/refresh` atomically claims the active token (`UPDATE ... WHERE revoked = false AND expires_at > :now`) preventing concurrent double-rotation; any replay of an already-revoked refresh token revokes all active tokens for that account and records `REFRESH_TOKEN_REPLAY_DETECTED`.
- **CSRF Protection on Cookie Endpoints:** `CookieCsrfTokenRepository.withHttpOnlyFalse()` + `CsrfTokenRequestAttributeHandler` protects cookie-authenticated `/api/v1/auth/refresh` and `/api/v1/auth/logout` requests via `X-XSRF-TOKEN` (`GET /api/v1/auth/csrf`).
- **Password Recovery & Institutional Domain Policy:** `POST /api/v1/auth/recovery-request` prevents account enumeration (constant response), invalidates prior active tokens, and persists only a 15-minute SHA-256 token hash consumed atomically once by `POST /api/v1/auth/reset-password` (supporting optional approved SMTP email delivery via `SmtpPasswordRecoveryDeliveryService` when `MAIL_ENABLED=true`, or Super-Admin-assisted verified issuance via `POST /api/v1/users/{id}/recovery-token` when outbound email is disabled). Optional institutional email restrictions are governed by `allowed_university_email_domains` in `system_settings`.

## 3. Authorization & Six Administrative Roles

Permissions are enforced on the backend via Spring Security `@PreAuthorize` expressions and service-level checks:

| Capability | `SUPER_ADMIN` | `PRESIDENT` | `VICE_PRESIDENT` | `TECHNICAL_ADMIN` | `EVENT_ADMIN` | `MEDIA_ADMIN` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Users & Role Assignment | Full | Read | — | — | — | — |
| System Settings & Fee Flags | Full | Read | — | — | — | — |
| Audit Logs | Full | Read | Read | — | — | — |
| Membership Applications Review | Full | Full | Full | Read | Read | — |
| Members Directory | Full | Full | Full | Read | Read | Read |
| Events CRUD & Status | Full | Full | Full | Read | Full | Read |
| Attendance & CSV Export | Full | Full | Full | — | Full | — |
| Teams Management | Full | Full | Full | Read | Full | — |
| Domains, Projects & Resources | Full | Full | Full | Full | — | Read |
| Committee Members | Full | Full | Full | — | — | Read |
| Announcements & Achievements | Full | Full | Full | Project/Tech | Event Notices | Full |
| Gallery & Media Uploads | Full | Full | Full | — | Event Posters | Full |
| Contact Messages | Full | Full | Full | Tech Queries | Event Queries | Read/Reply |

## 4. Network, Input & Upload Security

- **CORS Policy:** Strictly allowlists configured `CORS_ALLOWED_ORIGINS` (default `http://localhost:5173` in dev; required explicitly in `application-prod.yml`); `allowCredentials = true` for refresh cookies.
- **HTTP Hardening Headers:** `SecurityConfig` configures `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
- **SQL Injection Prevention:** Exclusively parameterized Spring Data JPA / Hibernate queries; zero string-concatenated SQL.
- **Publication & Draft Visibility Isolation:** Public `GET /api/v1/projects/{id}` and `GET /api/v1/events/{slug}` enforce `published = true` / `eventStatus != DRAFT` respectively, returning `404` to unauthenticated and non-authorized callers while allowing authorized content/event admins (`TECHNICAL_CONTENT_MANAGE` / `EVENTS_MANAGE`, `ATTENDANCE_EXPORT`) full access.
- **Rate Limiting:** Bounded sliding-window `RateLimitingFilter` (`MAX_BUCKETS=10000` with periodic expiry eviction) throttles sensitive mutating endpoints (`POST /api/v1/auth/login`, `/register`, `/refresh`, `/recovery-request`, `/reset-password`, `/change-password`, and `POST /api/v1/contact`), honors `X-Forwarded-For` solely from trusted proxies when enabled, and emits `Retry-After` on `429 RATE_LIMITED`.
- **Secure File Uploads & Delivery:** Allowlist (`image/jpeg`, `image/png`, `image/webp`, `application/pdf`, `video/mp4`, `video/webm`), full 8-byte PNG / `ImageIO` structural decoding (max `8192x8192`), polyglot active-content marker rejection (`<script`, `<svg`, `<?php`, `javascript:`), max size limits (`5 MB` images / `10 MB` PDFs / `20 MB` videos), strict UUID filenames & symlink-escape checks, and sandboxed serving (`Content-Security-Policy: default-src 'none'; sandbox`, `X-Content-Type-Options: nosniff`, `attachment` disposition for PDFs).
- **Membership Fee Policy Safeguard:** `MEMBERSHIP_FEE_ENABLED=false` and `MEMBERSHIP_FEE_POLICY_APPROVED=false` double-interlock blocks accidental fee activation without university approval; if ever enabled, unpaid approvals provision `PENDING_PAYMENT` rather than `ACTIVE` and block `Role.MEMBER` promotion (`FEE_PAYMENT_REQUIRED`).
- **Sanitized Errors:** `@RestControllerAdvice` translates malformed JSON / invalid enum values cleanly to `400 INVALID_PAYLOAD` and strips internal stack traces, SQL states, and framework internals from client responses while logging correlation IDs server-side.
- **Production Profile Guardrails:** `application-prod.yml` disables Swagger/OpenAPI (`SPRINGDOC_ENABLED=false`), sets `COOKIE_SECURE=true`, enforces TLS database parameters by default, and disables `BootstrapAdminRunner`.
- **Secrets Management:** `.env` files are git-ignored; all secrets are injected via environment variables.
