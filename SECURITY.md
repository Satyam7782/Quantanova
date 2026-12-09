# SECURITY DESIGN — MRU–QuantaNova

## 1. Authentication Strategy

- **Student-Only Self-Registration:** `POST /api/v1/auth/register` validates DTO fields and strictly assigns `Role.STUDENT`. Public creation of any administrative role is blocked at both API and service layers.
- **Bootstrap Super Admin:** On startup, if zero `SUPER_ADMIN` accounts exist and `ADMIN_BOOTSTRAP_ENABLED=true`, `BootstrapAdminRunner` reads `ADMIN_BOOTSTRAP_NAME`, `ADMIN_BOOTSTRAP_EMAIL`, and `ADMIN_BOOTSTRAP_PASSWORD` from environment variables. Credentials are never hardcoded.
- **Password Hashing:** `BCryptPasswordEncoder` with strength/cost factor **12**.
- **Brute-Force Protection:** 5 consecutive failed logins temporarily lock the account for 15 minutes (`locked_until`), combined with IP-based rate limiting.

## 2. Token & Session Lifecycle

- **Access Token:** Short-lived JWT (default `15 minutes` / `900000 ms`) signed using `HS256` with an environment-supplied 256-bit `JWT_SECRET`. Held strictly in React memory (`AuthContext`) and sent via `Authorization: Bearer <token>`; zero tokens persisted in `localStorage` or `sessionStorage`.
- **Refresh Token:** Cryptographically random opaque token stored as a **SHA-256 hash** in `refresh_tokens`, issued via `HttpOnly`, `SameSite=Strict`, `Secure` (in production) cookie. Each `/auth/refresh` rotates the token and revokes the previous record.
- **CSRF Protection on Cookie Endpoints:** `CookieCsrfTokenRepository.withHttpOnlyFalse()` + `CsrfTokenRequestAttributeHandler` protects cookie-authenticated `/api/v1/auth/refresh` and `/api/v1/auth/logout` requests via `X-XSRF-TOKEN` (`GET /api/v1/auth/csrf`).
- **Password Recovery & Institutional Domain Policy:** `POST /api/v1/auth/recovery-request` creates single-use SHA-256-hashed 15-minute `password_reset_tokens` records consumed by `POST /api/v1/auth/reset-password`. Optional institutional email restrictions are governed by the `allowed_university_email_domains` setting in `system_settings` (configurable until official confirmation).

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
- **Rate Limiting:** Bucket4j filter protects `/api/v1/auth/**` and `/api/v1/contact`.
- **Secure File Uploads:** Allowlist (`image/jpeg`, `image/png`, `image/webp`, `application/pdf`), magic-byte inspection, max size enforcement (`MAX_FILE_SIZE_MB=20`, per-category limits on posters/gallery/documents), randomized UUID filenames stored outside executable paths.
- **Sanitized Errors:** `@RestControllerAdvice` translates malformed JSON / invalid enum values cleanly to `400 INVALID_PAYLOAD` and strips internal stack traces, SQL states, and framework internals from client responses while logging correlation IDs server-side.
- **Production Profile Guardrails:** `application-prod.yml` disables Swagger/OpenAPI (`SPRINGDOC_ENABLED=false`), sets `COOKIE_SECURE=true`, enforces TLS database parameters by default, and disables `BootstrapAdminRunner`.
- **Secrets Management:** `.env` files are git-ignored; all secrets are injected via environment variables.
