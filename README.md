# MRU–QuantaNova

**Official Future and Emerging Technologies Club Platform**  
*Malla Reddy University, Hyderabad, Telangana, India*

> **INNOVATE. RESEARCH. COLLABORATE. LEAD.**  
> *Building the Future, Together.*

---

## System Overview

MRU–QuantaNova integrates three connected web modules backed by a single Java Spring Boot REST API and MySQL 8.0 database (`quantanova_db`):

1. **Public Website** — 12 institutional sections (`Home`, `About Us`, `Domains`, `Events`, `Our Team`, `Membership`, `Projects and Research`, `Collaborations`, `Resources`, `Gallery`, `Achievements`, `Contact Us`) with live backend syncing, keyword search, and clearly labelled sample fallback previews when offline.
2. **Student Portal** — Authenticated student registration, login, silent `HttpOnly` refresh session handling, membership application workflow (with disabled provisional ₹500 fee notice), individual & 6–7 member team event registration, cancellation, and profile/password management.
3. **Admin Dashboard** — Role-scoped governance console enforcing 6 backend administrative roles (`SUPER_ADMIN`, `PRESIDENT`, `VICE_PRESIDENT`, `TECHNICAL_ADMIN`, `EVENT_ADMIN`, `MEDIA_ADMIN`) across analytics, applications, members, events, attendance, CSV exports, teams, committee/archives, projects, announcements, gallery uploads, learning resources, achievements, contact inbox, user roles, settings, and immutable audit logs.

---

## Technology Stack

- **Frontend:** React 18, Vite 6, JavaScript, Tailwind CSS 3, React Router 6, Lucide React icons
- **Backend:** Java 21, Spring Boot 3.4, Spring Security 6, Spring Data JPA, Hibernate 6, Flyway, Bucket4j, JJWT, springdoc-openapi, Maven 3.10
- **Database:** MySQL Community Edition 8.0 (`quantanova_db`)

---

## Local Development Setup

### 1. Database & Environment Variables
1. Initialize MySQL 8.0 schema using [`database/scripts/init_quantanova_db.sql`](database/scripts/init_quantanova_db.sql).
2. Copy [`.env.example`](.env.example) to `.env` (git-ignored) and set `DB_USERNAME`, `DB_PASSWORD`, and a strong random `JWT_SECRET`.

### 2. Run Backend (`http://localhost:8080`)
```powershell
mvn.cmd -f backend/pom.xml spring-boot:run
```
*(Or package & run the production-like executable JAR via `mvn.cmd -B -o -f backend/pom.xml package` and `java -jar backend/target/quantanova-backend-0.2.0-SNAPSHOT.jar`.)*

### 3. Run Frontend (`http://localhost:5173`)
```powershell
npm.cmd --prefix frontend install
npm.cmd --prefix frontend run dev
```

### 4. Automated Test & Build Commands
```powershell
npm.cmd --prefix frontend test
npm.cmd --prefix frontend run build
mvn.cmd -B -o -f backend/pom.xml package
```

---

## Project Documentation

- [`PROJECT_REQUIREMENTS.md`](PROJECT_REQUIREMENTS.md) — Functional & non-functional specification and club identity
- [`ARCHITECTURE.md`](ARCHITECTURE.md) — Modular monolith design, frontend layers, and key architectural decisions
- [`DATABASE_DESIGN.md`](DATABASE_DESIGN.md) — ER diagram, 18 Flyway-managed tables, indexes, constraints, and backup/restore strategy
- [`API_DOCUMENTATION.md`](API_DOCUMENTATION.md) — REST endpoints (`/api/v1/*`), envelopes, OpenAPI/Swagger notes, and error codes
- [`SECURITY.md`](SECURITY.md) — Authentication lifecycle, CSRF/CORS, 6-role RBAC matrix, upload checks, and hardening headers
- [`TESTING.md`](TESTING.md) — JUnit, Mockito, Vitest/RTL, security tests, and verified full-stack MySQL QA results
- [`DEPLOYMENT.md`](DEPLOYMENT.md) — Production profile (`application-prod.yml`), HTTPS/CORS checklist, and ₹0 hosting guidance
- [`DEVELOPMENT_PROGRESS.md`](DEVELOPMENT_PROGRESS.md) — Phase-by-phase engineering log (Phases 0–8)
- [`CHANGELOG.md`](CHANGELOG.md) — Release history and milestone notes
