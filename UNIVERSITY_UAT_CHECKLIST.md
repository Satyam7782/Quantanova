# UNIVERSITY UAT & APPROVAL CHECKLIST — MRU–QuantaNova (RC1)

**Release Candidate:** Commit `6725159` on `main` (`0.9.0-rc-audit` / Backend `0.2.0-SNAPSHOT`)  
**Institution:** Malla Reddy University, Hyderabad, Telangana, India  
**Prerequisite:** All automated checks (`36/36` backend, `45/45` frontend, clean `vite build`) already verified. Conduct institutional UAT in an isolated staging environment prior to any public go-live.

---

## 1. Institutional Branding, Content & Governance Review

- [ ] Verify official club identity appears consistently (`MRU–QuantaNova`, `Malla Reddy University`, `INNOVATE. RESEARCH. COLLABORATE. LEAD.`, `Building the Future, Together.`).
- [ ] Verify strict visual palette compliance across Public, Student Portal, and Admin views (Deep Black `#101010`, Charcoal `#252525`, Metallic/Champagne Gold `#B89A5A`/`#D8BD83`, Off White `#F5F5F5`, Neutral Grey `#A3A3A3`).
- [ ] Replace any clearly labelled sample/placeholder content (`[Sample]` fallbacks, contact email, social URLs, committee biographies/archives) via `/admin/settings`, `/admin/committee`, `/admin/projects`, `/admin/resources`, `/admin/achievements`, `/admin/gallery`, and `/admin/announcements`.
- [ ] Confirm `membership_fee_enabled` remains **`false`** and **no payment flow** is exposed until written university fee approval is granted.
- [ ] Confirm institutional domain policy in `/admin/settings` (`allowed_university_email_domains`) reflects authorized Malla Reddy University student email domain rules (e.g., `@mru.edu.in` or open during evaluation).

---

## 2. Public Website UAT (All 12 Sections)

- [ ] `/` (`HomePage`) — Hero section, domains overview, upcoming events, announcements banner, live settings channels.
- [ ] `/about` (`AboutPage`) — Introduction, history, vision, mission, objectives, core values.
- [ ] `/domains` (`DomainsPage`) — All 11 technology domains load, domain subsections render, keyword search & `"Reset Search"` CTA work.
- [ ] `/events` (`EventsPage`) — Published events render, modal details work, unpublished `DRAFT` events are hidden.
- [ ] `/team` (`TeamPage`) — Faculty coordinators, current leadership/teams, and Previous Committee Archives tab toggle work cleanly.
- [ ] `/membership` (`MembershipPage`) — Eligibility, categories, application CTA, provisional ₹500 disabled notice clearly shown.
- [ ] `/projects` (`ProjectsPage`) — Only published (`published=true`) projects appear; keyword filter works.
- [ ] `/collaborations` (`CollaborationsPage`) — Partnership tracks and enquiry navigation link to `/contact`.
- [ ] `/resources` (`ResourcesPage`) — Beginner study paths, all valid resource categories (`GUIDE`, `ARTICLE`, `DOCUMENT`, `REPOSITORY`, `DATASET`, `VIDEO`), search & file previews.
- [ ] `/gallery` (`GalleryPage`) — Album/category filters and uploaded image previews load cleanly.
- [ ] `/achievements` (`AchievementsPage`) — Published achievements & search filter work.
- [ ] `/contact` (`ContactPage`) — Form validation, general vs `COLLABORATION` enquiry fields, submission saved to `/admin/messages`.

---

## 3. Student Portal & Concurrency UAT

- [ ] **Account Registration & Login (`/register`, `/login`):** Duplicate email/student ID rejected cleanly; valid student signs in; hard browser refresh (`F5`) preserves session via single `/api/v1/auth/refresh`.
- [ ] **Role Boundary:** Attempting to open `/admin` as `STUDENT` or `MEMBER` renders `403 — Access Denied` and backend returns `403`.
- [ ] **Profile & Password Rotation (`/portal/profile`):** Update contact details; change password; confirm active refresh session invalidates and new password logs in cleanly.
- [ ] **Password Recovery (`/forgot-password`, `/reset-password`):** Submit recovery request (no account enumeration); generate assisted single-use token via `SUPER_ADMIN` `/admin/users` modal (if SMTP disabled); reset password and verify old token cannot be reused.
- [ ] **Membership Lifecycle (`/portal/membership`):** Submit application (`PENDING`); duplicate application prevented; after admin approval, student receives `ACTIVE` confirmation card (`feeRequired=false`).
- [ ] **Individual Event Registration (`/portal/events`):** Register for upcoming event (available seats decrement); duplicate registration blocked; cancel registration within cutoff (seats restore).
- [ ] **Team Event Registration (`/portal/teams`):** Create team (`FORMING`), invite/join teammate by student ID/email, enforce min/max team size (`6–7` where configured), test leader cancellation promoting next longest-standing member (`TEAM_LEADERSHIP_TRANSFERRED`).

---

## 4. Admin Dashboard UAT (15 Modules & 6 Roles)

Verify sidebar visibility and backend API enforcement for sample test accounts in each role:

- [ ] `SUPER_ADMIN`: Full access across all 15 modules (`/admin` through `/admin/audit-logs`), admin user creation, assisted recovery token modal, website settings (`BRANDING_LOCKED` protects core institution title), and last-`SUPER_ADMIN` demotion protection.
- [ ] `PRESIDENT` & `VICE_PRESIDENT`: Applications review, members directory & updates, events, attendance/CSV exports, teams, committee, technical content, announcements, gallery, contact inbox, audit logs (cannot create admins or mutate security-restricted system settings).
- [ ] `TECHNICAL_ADMIN`: Projects & submissions, learning resources, announcements, contact inbox, read-only members (blocked with `403` on events, applications, users, settings, audit logs).
- [ ] `EVENT_ADMIN`: Events, attendance marking & CSV exports, teams, announcements, gallery, contact inbox, read-only members (blocked with `403` on applications, projects, committee, users, audit logs).
- [ ] `MEDIA_ADMIN`: Gallery upload/management, announcements, contact inbox, read-only members (blocked with `403` on applications, events, projects, users, audit logs).
- [ ] Verify real-time dashboard analytics (`/admin`) and audit trail entries (`/admin/audit-logs`) reflect live actions with zero hardcoded metrics.

---

## 5. Responsive & Operational Pre-Launch Gate

- [ ] Verify responsive rendering with zero horizontal overflow at Mobile (`375x812`), Tablet (`768x1024`), Laptop (`1366x768`), and Desktop (`1920x1080`).
- [ ] Verify TLS reverse proxy, exact `CORS_ALLOWED_ORIGINS`, `COOKIE_SECURE=true`, `SPRINGDOC_ENABLED=false`, `ADMIN_BOOTSTRAP_ENABLED=false`, and persistent `FILE_UPLOAD_DIR` mount in target production environment.
- [ ] Run dry backup (`database/scripts/backup_db.ps1`) and isolated staging restore (`database/scripts/restore_db.ps1 -ConfirmRestore`).

---

## 6. Formal University Sign-Off

| Reviewer Role | Name & Designation | Status (Approved / Changes Requested) | Date & Signature |
| :--- | :--- | :--- | :--- |
| Faculty Coordinator | | | |
| Club President (MRU–QuantaNova) | | | |
| Technical Lead / Reviewer | | | |
| University IT & Administration | | | |
