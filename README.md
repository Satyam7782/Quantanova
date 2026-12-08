# MRU–QuantaNova Official Platform

**Malla Reddy University — Future & Emerging Technologies Club**  
*INNOVATE. RESEARCH. COLLABORATE. LEAD.* — *Building the Future, Together.*

## Overview

MRU–QuantaNova is a full-stack university technology club management platform connecting three integrated modules through a common Spring Boot REST API and MySQL 8.0 (`quantanova_db`) database:

1. **Public Website** — 12 institutional sections covering club mission, 11 technology domains, events, projects, achievements, committee/team, collaborations, resources, gallery, membership details, and contact intake.
2. **Student Portal** — Student registration, secure login, membership applications (with payment features disabled pending official fee approval), application status tracking, and individual/team event registrations.
3. **Admin Dashboard** — Role-scoped administration across 6 distinct roles (`SUPER_ADMIN`, `PRESIDENT`, `VICE_PRESIDENT`, `TECHNICAL_ADMIN`, `EVENT_ADMIN`, `MEDIA_ADMIN`) with real-time database metrics, membership approvals, attendance tracking, CSV exports, CMS management, and audit logs.

## Technology Stack

- **Frontend:** React, Vite, JavaScript, Tailwind CSS, React Router, Lucide React
- **Backend:** Java 21 LTS, Spring Boot 3.4, Spring Security 6, Spring Data JPA, Hibernate, Flyway, Maven
- **Database:** MySQL Community Edition 8.0 (`quantanova_db`)
- **Testing:** JUnit 5, Mockito, Spring MockMvc, Vitest, React Testing Library

## Repository Layout

```text
QUANTANOVA/
├── frontend/     # React + Vite + Tailwind CSS client
├── backend/      # Java Spring Boot REST API & Flyway migrations
├── database/     # Schema references, ER diagram, and backup scripts
├── docs/         # Supplemental setup guides and operational notes
├── assets/       # Brand & static media assets
├── scripts/      # Local verification and helper scripts
└── *.md          # Core engineering documentation
```

## Documentation Index

- [PROJECT_REQUIREMENTS.md](file:///c:/Users/ksaty/Desktop/QUANTANOVA/PROJECT_REQUIREMENTS.md)
- [ARCHITECTURE.md](file:///c:/Users/ksaty/Desktop/QUANTANOVA/ARCHITECTURE.md)
- [DATABASE_DESIGN.md](file:///c:/Users/ksaty/Desktop/QUANTANOVA/DATABASE_DESIGN.md)
- [API_DOCUMENTATION.md](file:///c:/Users/ksaty/Desktop/QUANTANOVA/API_DOCUMENTATION.md)
- [SECURITY.md](file:///c:/Users/ksaty/Desktop/QUANTANOVA/SECURITY.md)
- [DEVELOPMENT_PROGRESS.md](file:///c:/Users/ksaty/Desktop/QUANTANOVA/DEVELOPMENT_PROGRESS.md)
- [CHANGELOG.md](file:///c:/Users/ksaty/Desktop/QUANTANOVA/CHANGELOG.md)

## Quick Start (Local Development)

1. Copy `.env.example` to `.env` and fill in local MySQL credentials and a 256-bit `JWT_SECRET`.
2. Ensure MySQL 8.0 is running and create database `quantanova_db`.
3. Install frontend dependencies and start dev server:
   - `cd frontend && npm.cmd install && npm.cmd run dev`
4. Run the Spring Boot backend (requires Java 21 LTS + Maven):
   - `cd backend && mvn spring-boot:run`
