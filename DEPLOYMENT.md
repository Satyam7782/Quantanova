# DEPLOYMENT GUIDE — MRU–QuantaNova

**Target Topology:** React + Vite static SPA (`frontend/dist`) + Spring Boot 3.4 REST API (`backend/target/*.jar`, profile `prod`) + MySQL 8.0 (`quantanova_db`)

> **Governance Rule:** Do **NOT** deploy publicly, purchase domains, purchase paid hosting, or enable live ₹500 membership fee collection without explicit user and university authorization.

---

## 1. Prerequisites & Build Artifacts

- **Java:** JDK 21+
- **Build Tool:** Apache Maven 3.9+
- **Node.js:** Node 20+ / npm 10+ (for building static frontend assets)
- **Database:** MySQL Community Edition 8.0 (`utf8mb4_unicode_ci`)

Build commands:

```powershell
# 1. Production Frontend Build (outputs frontend/dist/)
npm.cmd --prefix frontend run build

# 2. Production Backend JAR (outputs backend/target/quantanova-backend-0.2.0-SNAPSHOT.jar)
mvn.cmd -B -o -f backend/pom.xml package
```

---

## 2. Database Initialization & Migrations

1. Create `quantanova_db` using [`database/scripts/init_quantanova_db.sql`](database/scripts/init_quantanova_db.sql) with a dedicated least-privilege MySQL application user (avoid using `root` in production).
2. Flyway runs automatically on Spring Boot startup (`db/migration/V1__*.sql` through `V5__*.sql`), seeding the 11 technology domains and default `system_settings` (`membership_fee_enabled=false`, `public_registration_open=true`).
3. Hibernate runs with `spring.jpa.hibernate.ddl-auto=validate`, ensuring zero unversioned schema drift.

---

## 3. Environment Variables & Production Profile (`application-prod.yml`)

Activate the hardened production profile using `SPRING_PROFILES_ACTIVE=prod` (see [`.env.example`](.env.example) and [`backend/src/main/resources/application-prod.yml`](backend/src/main/resources/application-prod.yml)).

Required production environment variables:

| Variable | Example / Guidance | Security Requirement |
| :--- | :--- | :--- |
| `SPRING_PROFILES_ACTIVE` | `prod` | Enables TLS MySQL defaults, disables Swagger, secures cookies |
| `DB_URL` | `jdbc:mysql://<host>:3306/quantanova_db?useSSL=true&requireSSL=true&serverTimezone=Asia/Kolkata` | Encrypted DB transport |
| `DB_USERNAME` / `DB_PASSWORD` | Dedicated app user | Never commit credentials or `.env` |
| `JWT_SECRET` | 64+ random bytes (`openssl rand -base64 64`) | Required for HS256 JWT signing |
| `COOKIE_SECURE` | `true` | Requires HTTPS in production |
| `CORS_ALLOWED_ORIGINS` | `https://quantanova.mru.edu.in` | Exact HTTPS frontend origin(s), no wildcards |
| `FILE_UPLOAD_DIR` | `/var/quantanova/uploads` | Persistent volume outside webroot |
| `MEMBERSHIP_FEE_ENABLED` | `false` | Keep `false` until official university approval |
| `MEMBERSHIP_FEE_POLICY_APPROVED` | `false` | Server-level approval gate required before `membership_fee_enabled` can be enabled |
| `RATE_LIMIT_TRUST_FORWARDED_HEADERS` | `true` (in `prod`) | Honors `X-Forwarded-For` strictly from `RATE_LIMIT_TRUSTED_PROXIES` |
| `MAIL_ENABLED` / `MAIL_HOST` | `false` / `""` | Enable only when approved university SMTP relay is configured |
| `SPRINGDOC_ENABLED` | `false` | Disables `/swagger-ui.html` and `/v3/api-docs` in prod |

### Required University Approval Before Fee Activation
The proposed ₹500 annual membership fee is **not approved** and online payment collection is unimplemented. Enabling fee enforcement requires: (1) formal Malla Reddy University written fee-policy approval, (2) setting server environment variable `MEMBERSHIP_FEE_POLICY_APPROVED=true`, and (3) configuring payment reconciliation before allowing `MEMBERSHIP_FEE_ENABLED=true`. While disabled, approved students become `ACTIVE` with `feeRequired=false`. If fee enforcement is ever turned on, unpaid approvals enter `MemberStatus.PENDING_PAYMENT` and are blocked from becoming `ACTIVE`.

---

## 4. HTTPS, Reverse Proxy & CORS

- Terminate TLS at Nginx / Caddy / cloud ingress and forward `X-Forwarded-*` headers (`server.forward-headers-strategy: framework` is configured in `application-prod.yml`).
- Serve `frontend/dist` over HTTPS with SPA history fallback (`try_files $uri /index.html;`) and proxy `/api/**` to `http://127.0.0.1:8080`.
- Verify `GET /api/v1/health` returns `200 OK` with `"status": "UP"` and HTTP security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`).

---

## 5. Zero-Budget Hosting Options & Free-Tier Limitations

Under the ₹0 budget constraint:

| Option | Suitable For | Known Free-Tier Limitations |
| :--- | :--- | :--- |
| **University On-Premise VM / Lab Server** | Official campus deployment | Requires university IT port/TLS setup and local MySQL disk monitoring |
| **Vercel / Netlify / Cloudflare Pages (Frontend) + Free Container PaaS (Backend) + Managed Free MySQL** | Staging / evaluation demos | Cold-start sleep delays (`15–30s`), ephemeral container filesystems (local `/uploads` reset on redeploy without attached volume), strict free DB storage (`500 MB–1 GB`) and connection caps |

---

## 6. Backup & Operations Checklist

- Schedule daily `database/scripts/backup_db.ps1` (or Linux `mysqldump --single-transaction`) backups before deployments.
- Monitor `${LOG_FILE_PATH}` (`./logs/quantanova-prod.log`) for `WARN`/`ERROR` entries and Audit Log entries inside `/admin/audit-logs`.
- Bootstrap initial `SUPER_ADMIN` strictly once via `ADMIN_BOOTSTRAP_ENABLED=true`, then immediately clear the env vars and keep `ADMIN_BOOTSTRAP_ENABLED=false` (enforced by default in `application-prod.yml`).
