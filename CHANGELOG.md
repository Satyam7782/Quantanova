# CHANGELOG — MRU–QuantaNova

All notable project milestones are recorded in this file.

## [0.2.1-phase2-qa] - 2026-12-08
### Fixed & Verified
- Locked desktop sidebars in `AdminLayout` and `StudentLayout` to `lg:sticky lg:top-0 lg:h-screen` so navigation scrolls cleanly within `768px`-tall laptop viewports without pushing footer links below the fold.
- Repositioned `ToastViewport` to `top-20` with `pointer-events-none` container and capped stack size at 3 toasts so notifications do not occlude bottom action controls.
- Completed visual & interactive browser QA across `/`, `/design-system`, `/portal`, and `/admin` at `375×812`, `768×1024`, `1366×768`, and `1920×1080`, plus post-fix Vitest (`12/12`) and Vite production build (`2.33 s`).

## [0.2.0-phase2] - 2026-12-08
### Added
- Strict Black/Charcoal/Gold CSS design tokens, Tailwind theme tokens, `Manrope` + `Inter` typography, and `prefers-reduced-motion` safeguards.
- Complete reusable UI component library (`frontend/src/components/ui/`) and accessible toast notification system (`ToastContext` / `useToast`).
- Restrained quantum and scientific visual components (`QuantumOrbital`, `ScientificLinePattern`, `ParticleLattice`, `TechnicalDiagram`, `MediaFrame`).
- Distinct responsive layouts (`PublicLayout` with `Navbar`/`Footer`, `StudentLayout`, `AdminLayout`) and interactive `/design-system` specimen route.
- Design documentation (`docs/DESIGN_SYSTEM.md`) and React Testing Library component/layout test suite (`12/12` passing).

## [0.1.0-phase1] - 2026-12-08
### Added
- Initialized Git repository and modular workspace structure (`frontend/`, `backend/`, `database/`, `docs/`, `assets/`, `scripts/`).
- Created `.gitignore` and `.env.example` with zero hardcoded credentials.
- Authored core documentation: `README.md`, `PROJECT_REQUIREMENTS.md`, `ARCHITECTURE.md`, `DATABASE_DESIGN.md`, `API_DOCUMENTATION.md`, `SECURITY.md`, `DEVELOPMENT_PROGRESS.md`.
- Created initial React + Vite + Tailwind CSS frontend foundation and Spring Boot 3.4 + Flyway backend foundation.
