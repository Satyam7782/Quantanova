# CHANGELOG — MRU–QuantaNova

All notable project milestones are recorded in this file.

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
