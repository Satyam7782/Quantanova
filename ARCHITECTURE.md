# SYSTEM ARCHITECTURE — MRU–QuantaNova

## 1. High-Level Architecture

MRU–QuantaNova follows a **layered modular-monolith architecture** separating a React Single Page Application (SPA) from a stateless Spring Boot REST API backed by MySQL 8.0.

```mermaid
flowchart LR
    Browser["Client Browser (Public / Student / Admin)"] -->|HTTPS REST + Cookies| Filter["Spring Security 6 + Rate Limiter + CORS"]
    Filter --> Controller["REST Controllers (/api/v1/*)"]
    Controller --> Service["Transactional Service Layer"]
    Service --> Audit["Audit Log Service"]
    Service --> Storage["Local File Storage (Validated Uploads)"]
    Service --> Repo["Spring Data JPA / Hibernate"]
    Repo --> DB[("MySQL 8.0: quantanova_db")]
```

## 2. Frontend Architecture (`frontend/src/`)

- **layouts/** — `PublicLayout` (navbar + 12-section navigation + footer), `StudentLayout` (student sidebar), `AdminLayout` (permission-filtered admin sidebar).
- **routes/** — `AppRoutes` (route-level `React.lazy()` + `Suspense` code splitting eliminating >500 kB JS chunks), `ProtectedRoute` (role-aware route guards).
- **pages/** — Separated cleanly into `public/`, `auth/`, `portal/`, and `admin/`.
- **components/** — `ui/` (UI primitives: buttons, cards, modals, badges, loading/empty/error states, confirm dialogs, file uploads), `common/` (`SampleBanner`, skip link), and `quantum/` (restrained orbital/lattice SVG accents respecting `prefers-reduced-motion`).
- **services/** — `apiClient.js` (centralized fetch wrapper with automatic token refresh & normalized error handling) plus domain service modules (`authService`, `publicService`, `studentService`, `adminService`).
- **contexts/** — `AuthContext` (in-memory JWT access tokens + `HttpOnly` refresh lifecycle), `ToastContext`.
- **hooks/** — `useAuth`, `usePageMeta`, `useToast`.
- **utils/** & **styles/** — Formatters, validators, RBAC helpers (`permissions.js`), Tailwind CSS design tokens.

## 3. Backend Architecture (`backend/src/main/java/edu/mru/quantanova/`)

- **config/** — `SecurityConfig`, `CorsConfig`, `WebMvcConfig`, `FileStorageProperties`, `BootstrapAdminRunner`.
- **security/** — `JwtTokenProvider`, `JwtAuthenticationFilter`, `RateLimitingFilter`, `CustomUserDetailsService`, `AdminPermissionEvaluator`.
- **controller/** — Thin REST controllers mapped to `/api/v1/*` groups (`AuthController`, `UserController`, `MemberController`, `MembershipApplicationController`, `EventController`, `EventRegistrationController`, `TeamController`, `CommitteeController`, `ProjectController`, `AchievementController`, `AnnouncementController`, `GalleryController`, `ResourceController`, `ContactController`, `AdminController`).
- **service/** — Business logic, `@Transactional` boundaries, pessimistic locking on event seat counts & team capacities, audit event recording.
- **repository/** — Spring Data JPA interfaces with parameterized JPQL/derived queries.
- **entity/** — JPA entities mapped 1:1 with Flyway-managed tables in `quantanova_db`.
- **dto/** — Immutable request/response records with Jakarta Bean Validation annotations.
- **mapper/** — Clean entity-to-DTO mappers isolating persistence models from API payloads.
- **validation/** — Custom validators (team size bounds, password strength, safe upload checks).
- **exception/** — Centralized `@RestControllerAdvice` translating exceptions into safe, consistent `ApiError` responses without leaking stack traces.

## 4. Architectural Decisions

1. **Modular Monolith over Microservices:** Zero-budget hosting and single-team maintenance strongly favor one Spring Boot deployable with strict package boundaries.
2. **Flyway Migrations over Hibernate Auto-DDL:** Schema changes are versioned SQL (`db/migration/V*.sql`), with `spring.jpa.hibernate.ddl-auto=validate` preventing accidental drift.
3. **Server-Side Feature Flags (`system_settings`):** Keeps proposed ₹500 membership fee logic disabled and safely toggleable without redeployment.
