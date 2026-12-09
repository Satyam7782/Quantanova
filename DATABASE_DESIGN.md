# DATABASE DESIGN — `quantanova_db`

**Engine:** MySQL Community Edition 8.0 (`InnoDB`, `utf8mb4_unicode_ci`)  
**Migration Tool:** Flyway (`backend/src/main/resources/db/migration/`)

## 1. Entity-Relationship Diagram

The schema includes all **15 required core tables** (`users`, `members`, `membership_applications`, `events`, `event_registrations`, `teams`, `team_members`, `committee_members`, `projects`, `achievements`, `announcements`, `gallery`, `resources`, `contact_messages`, `audit_logs`) plus **3 supporting tables** (`technology_domains`, `refresh_tokens`, `system_settings`) justified for normalization, token revocation, and dynamic feature flags.

```mermaid
erDiagram
    users ||--o| members : "has_membership"
    users ||--o{ membership_applications : "submits"
    users ||--o{ membership_applications : "reviews"
    users ||--o{ event_registrations : "registers"
    users ||--o{ teams : "leads"
    users ||--o{ team_members : "belongs_to"
    users ||--o{ refresh_tokens : "owns"
    users ||--o{ audit_logs : "performs"

    events ||--o{ event_registrations : "receives"
    events ||--o{ teams : "hosts"
    events ||--o{ gallery : "featured_in"
    teams ||--o{ team_members : "contains"
    teams ||--o{ event_registrations : "linked_to"

    technology_domains ||--o{ projects : "categorizes"
    technology_domains ||--o{ resources : "organizes"

    users {
        bigint id PK
        varchar full_name
        varchar email UK
        varchar student_id UK
        varchar password_hash
        varchar department
        varchar academic_year
        varchar phone
        enum role
        boolean is_active
        int failed_login_attempts
        datetime locked_until
        datetime created_at
        datetime updated_at
    }

    membership_applications {
        bigint id PK
        bigint user_id FK
        varchar full_name
        varchar university_email
        varchar student_id
        varchar department
        varchar academic_year
        varchar contact_info
        text areas_of_interest
        text skills
        text experience
        text skills_experience
        enum membership_category
        enum status
        bigint reviewed_by FK
        text review_notes
        datetime reviewed_at
        datetime created_at
        datetime updated_at
    }

    members {
        bigint id PK
        bigint user_id FK
        bigint application_id FK
        varchar membership_code UK
        enum category
        enum status
        boolean fee_required
        boolean fee_paid
        date joined_date
        date valid_until
        datetime created_at
        datetime updated_at
    }

    events {
        bigint id PK
        varchar title
        varchar slug UK
        text description
        varchar poster_url
        datetime event_datetime
        datetime event_end_datetime
        varchar venue
        varchar eligibility
        datetime registration_deadline
        int seat_limit
        boolean allow_team_registration
        int min_team_size
        int max_team_size
        boolean cancellation_allowed
        int cancellation_cutoff_hours
        enum registration_status
        enum event_status
        bigint created_by FK
        datetime created_at
        datetime updated_at
    }

    teams {
        bigint id PK
        bigint event_id FK
        varchar team_name
        varchar team_code UK
        bigint leader_user_id FK
        enum status
        datetime created_at
        datetime updated_at
    }

    team_members {
        bigint id PK
        bigint team_id FK
        bigint user_id FK
        enum member_role
        datetime joined_at
    }

    event_registrations {
        bigint id PK
        bigint event_id FK
        bigint user_id FK
        bigint team_id FK
        enum registration_type
        enum status
        enum attendance_status
        datetime registered_at
        datetime cancelled_at
        datetime updated_at
    }

    committee_members {
        bigint id PK
        bigint user_id FK
        varchar full_name
        varchar designation
        varchar domain_focus
        varchar department
        text biography
        varchar term_year
        varchar photo_url
        varchar linkedin_url
        int display_order
        boolean is_active
        datetime created_at
        datetime updated_at
    }

    technology_domains {
        bigint id PK
        varchar name UK
        varchar slug UK
        varchar tagline
        text introduction
        text learning_opportunities
        text activities
        int display_order
        boolean is_active
        datetime created_at
        datetime updated_at
    }

    projects {
        bigint id PK
        bigint domain_id FK
        varchar title
        text summary
        text details
        enum status
        varchar lead_names
        varchar tags
        varchar repo_url
        varchar documentation_url
        varchar image_url
        boolean is_featured
        boolean is_published
        datetime created_at
        datetime updated_at
    }

    achievements {
        bigint id PK
        varchar title
        varchar category
        text description
        date achieved_date
        varchar recipients
        varchar proof_url
        boolean is_published
        datetime created_at
        datetime updated_at
    }

    announcements {
        bigint id PK
        varchar title
        text content
        enum priority
        boolean is_published
        boolean is_archived
        datetime expires_at
        bigint created_by FK
        datetime created_at
        datetime updated_at
    }

    gallery {
        bigint id PK
        varchar title
        varchar category
        varchar media_type
        varchar album_name
        varchar image_url
        varchar file_path
        varchar caption
        bigint event_id FK
        datetime created_at
        datetime updated_at
    }

    resources {
        bigint id PK
        bigint domain_id FK
        varchar title
        enum resource_type
        enum difficulty_level
        text description
        varchar resource_url
        varchar file_path
        boolean members_only
        boolean is_published
        datetime created_at
        datetime updated_at
    }

    contact_messages {
        bigint id PK
        varchar sender_name
        varchar sender_email
        varchar subject
        varchar inquiry_type
        text message
        enum status
        text admin_notes
        bigint handled_by FK
        datetime created_at
        datetime updated_at
    }

    audit_logs {
        bigint id PK
        bigint actor_user_id FK
        varchar actor_role
        varchar action
        varchar target_entity
        varchar target_id
        text details_json
        varchar ip_address
        datetime created_at
    }

    refresh_tokens {
        bigint id PK
        bigint user_id FK
        varchar token_hash UK
        datetime expires_at
        boolean revoked
        datetime created_at
    }

    system_settings {
        varchar setting_key PK
        varchar setting_value
        varchar description
        bigint updated_by FK
        datetime updated_at
    }
```

## 2. Core Table Definitions, Keys & Constraints

| Table | Primary Key | Foreign Keys | Unique Constraints | Key Indexes |
| :--- | :--- | :--- | :--- | :--- |
| `users` | `id` (BIGINT AI) | — | `uk_users_email(email)`, `uk_users_student_id(student_id)` | `idx_users_role`, `idx_users_active` |
| `membership_applications` | `id` | `user_id -> users(id)`, `reviewed_by -> users(id)` | — | `idx_app_user_status(user_id, status)`, `idx_app_status(status)` |
| `members` | `id` | `user_id -> users(id)`, `application_id -> membership_applications(id)` | `uk_members_user(user_id)`, `uk_members_code(membership_code)`, `uk_members_app(application_id)` | `idx_members_status(status)` |
| `events` | `id` | `created_by -> users(id)` | `uk_events_slug(slug)` | `idx_events_status_dt(event_status, event_datetime)`, `idx_events_reg_status(registration_status)` |
| `teams` | `id` | `event_id -> events(id)`, `leader_user_id -> users(id)` | `uk_teams_code(team_code)`, `uk_teams_event_name(event_id, team_name)` | `idx_teams_event(event_id)` |
| `team_members` | `id` | `team_id -> teams(id)`, `user_id -> users(id)` | `uk_team_members_pair(team_id, user_id)` | `idx_tm_user(user_id)` |
| `event_registrations` | `id` | `event_id -> events(id)`, `user_id -> users(id)`, `team_id -> teams(id)` | `uk_reg_event_user(event_id, user_id)` | `idx_reg_event_status(event_id, status)`, `idx_reg_team(team_id)` |
| `committee_members` | `id` | `user_id -> users(id) NULL` | — | `idx_committee_order(is_active, display_order)` |
| `technology_domains` | `id` | — | `uk_domains_name(name)`, `uk_domains_slug(slug)` | `idx_domains_order(is_active, display_order)` |
| `projects` | `id` | `domain_id -> technology_domains(id)` | — | `idx_projects_domain_feat(domain_id, is_featured)` |
| `achievements` | `id` | — | — | `idx_achievements_date(achieved_date)` |
| `announcements` | `id` | `created_by -> users(id)` | — | `idx_announcements_pub(is_published, expires_at)` |
| `gallery` | `id` | `event_id -> events(id) NULL` | — | `idx_gallery_cat(category)` |
| `resources` | `id` | `domain_id -> technology_domains(id)` | — | `idx_resources_domain(domain_id, members_only)` |
| `contact_messages` | `id` | `handled_by -> users(id) NULL` | — | `idx_contact_status(status, created_at)` |
| `audit_logs` | `id` | `actor_user_id -> users(id) NULL` | — | `idx_audit_actor_time(actor_user_id, created_at)`, `idx_audit_entity(target_entity, target_id)` |
| `refresh_tokens` | `id` | `user_id -> users(id)` | `uk_refresh_token_hash(token_hash)` | `idx_refresh_user(user_id, revoked)` |
| `system_settings` | `setting_key` | `updated_by -> users(id) NULL` | `PK(setting_key)` | — |

## 3. Status Enums & Audit Columns

- **`users.role`:** `STUDENT`, `MEMBER`, `SUPER_ADMIN`, `PRESIDENT`, `VICE_PRESIDENT`, `TECHNICAL_ADMIN`, `EVENT_ADMIN`, `MEDIA_ADMIN`
- **`membership_applications.membership_category` / `members.category`:** `GENERAL`, `RESEARCH`, `TECHNICAL`, `VOLUNTEER`
- **`membership_applications.status`:** `PENDING`, `UNDER_REVIEW`, `APPROVED`, `REJECTED`
- **`members.status`:** `ACTIVE`, `PENDING_PAYMENT`, `SUSPENDED`, `EXPIRED` *(Stored in existing `VARCHAR(32)` column; no DDL schema migration needed)*
- **`events.registration_status`:** `OPEN`, `CLOSED`, `FULL`
- **`events.event_status`:** `DRAFT`, `UPCOMING`, `ONGOING`, `COMPLETED`, `CANCELLED`
- **`teams.status`:** `FORMING`, `CONFIRMED`, `CANCELLED`
- **`team_members.member_role`:** `LEADER`, `MEMBER`
- **`event_registrations.registration_type`:** `INDIVIDUAL`, `TEAM`
- **`event_registrations.status`:** `REGISTERED`, `WAITLISTED`, `CANCELLED`
- **`event_registrations.attendance_status`:** `PENDING`, `PRESENT`, `ABSENT`
- **`projects.status`:** `PROPOSED`, `IN_PROGRESS`, `COMPLETED`, `PUBLISHED`
- **`announcements.priority`:** `LOW`, `NORMAL`, `HIGH`, `URGENT`
- **`resources.resource_type`:** `ARTICLE`, `GUIDE`, `VIDEO`, `DATASET`, `REPOSITORY`, `DOCUMENT`
- **`resources.difficulty_level`:** `BEGINNER`, `INTERMEDIATE`, `ADVANCED`
- **`contact_messages.status`:** `NEW`, `IN_PROGRESS`, `RESOLVED`, `ARCHIVED`

**Audit & Timestamp Standard:** Every mutable table includes `created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)` and `updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)`.

## 4. Deletion & Concurrency Strategy

- **Referential Integrity:** `ON DELETE RESTRICT` is applied to `users`, `events`, `membership_applications`, and `audit_logs` to prevent orphaned records or lost compliance trails. Cancellation/deactivation uses status transitions (`is_active=false`, `status=CANCELLED`).
- **Concurrency:** Registration and team join services lock the parent `events` / `teams` row with `PESSIMISTIC_WRITE` (`SELECT ... FOR UPDATE`) inside `@Transactional` boundaries so capacity (e.g., 50–60 seats) and team limits (e.g., 6–7 members) are strictly enforced.

## 5. Backup, Recovery & Migration Strategy

- **Automated Logical Backups:** Run `database/scripts/backup_db.ps1` (`mysqldump --single-transaction --routines --triggers --databases quantanova_db`) into timestamped `.sql` archives stored off-host or on encrypted local storage.
- **Restoration Safety:** `database/scripts/restore_db.ps1` requires an explicit `-TargetDatabase` and `-ConfirmRestore` flag to guard against accidental overwrite of a live production schema. **Never run restoration tests against a live production database without explicit approval; test restores against a staging/isolated database instance.**
- **Retention & Recovery:** Maintain daily automated snapshots for 14 days and weekly pre-migration snapshots prior to deploying new `V*__*.sql` Flyway scripts. Recovery procedure: (1) put API in maintenance mode, (2) restore latest verified dump into an isolated database, (3) verify Flyway schema history (`flyway_schema_history`) and row counts, and (4) swap datasource pointer / restart backend with `spring.flyway.validate-on-migrate=true`.
