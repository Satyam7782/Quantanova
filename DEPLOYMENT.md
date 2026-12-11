# DEPLOYMENT GUIDE — MRU–QuantaNova

**Target Topology:** React + Vite SPA (`frontend/dist` on **Vercel**) + Spring Boot 3.4 + Java 21 Docker Web Service (`backend/Dockerfile` on **Render**) + External Managed **MySQL 8** (`quantanova_db`)

> **Governance Rule:** Do **NOT** deploy publicly, purchase domains, purchase paid hosting, or enable live ₹500 membership fee collection without explicit user and university authorization. Keep `MEMBERSHIP_FEE_ENABLED=false` and `MEMBERSHIP_FEE_POLICY_APPROVED=false`.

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
| `DB_URL` | `jdbc:mysql://<host>:<port>/quantanova_db?useSSL=true&requireSSL=true&enabledTLSProtocols=TLSv1.2,TLSv1.3&serverTimezone=Asia/Kolkata` | Encrypted DB transport (`port` 4000 for TiDB Cloud) |
| `DB_USERNAME` / `DB_PASSWORD` | Dedicated app user | Never commit credentials or `.env` |
| `FLYWAY_LOCATIONS` | `classpath:db/migration-tidb` (TiDB) or `classpath:db/migration` (MySQL 8) | Single-statement `ALTER TABLE` scripts for TiDB DDL |
| `JWT_SECRET` | 64+ random bytes (`openssl rand -base64 64`) | Required for HS256 JWT signing |
| `COOKIE_SECURE` | `true` | Requires HTTPS in production |
| `COOKIE_SAME_SITE` | `None` (cross-origin Vercel+Render) or `Strict` (same-origin) | Enables cross-origin refresh & CSRF cookies over HTTPS |
| `CORS_ALLOWED_ORIGINS` | `https://<app>.vercel.app` | Exact HTTPS frontend origin(s), no wildcards |
| `FRONTEND_BASE_URL` | `https://<app>.vercel.app` | Base URL for recovery links in prod |
| `STORAGE_TYPE` | `s3` (Cloudflare R2) or `local` (local/persistent disk) | Required `s3` on Render Free to prevent media loss on restart |
| `R2_ENDPOINT` / `R2_BUCKET` | `https://<account>.r2.cloudflarestorage.com` / `quantanova-media` | Cloudflare R2 S3-compatible endpoint & bucket |
| `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` | Scoped R2 API token (Object Read & Write) | Never commit or expose to `VITE_` frontend env |
| `FILE_UPLOAD_DIR` | `/tmp/uploads` (when `STORAGE_TYPE=s3`) or `/var/quantanova/uploads` | Local disk fallback / multipart temp path |
| `MAX_IMAGE_SIZE_MB` / `MAX_VIDEO_SIZE_MB` | `100` / `500` | Enforces 100 MB images (JPG/JPEG/PNG/WebP) and 500 MB videos (MP4/WebM); set `MAX_REQUEST_SIZE_MB=520` |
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
- For 500 MB video uploads behind Nginx, configure `client_max_body_size 520M;`, `proxy_request_buffering off;`, `proxy_read_timeout 300s;`, and `proxy_send_timeout 300s;`. *(Note: reverse proxies with lower body caps—such as Cloudflare Free's 100 MB request cap—would require direct campus ingress or adding TUS/chunked upload support before enabling >100 MB public video uploads over those proxies.)*
- Verify `GET /api/v1/health` returns `200 OK` with `"status": "UP"` and HTTP security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`).

---

## 5. Cloud Architecture (Vercel + Render + External MySQL + Storage)

| Layer | Provider / Setup | Free Tier (`$0/mo`) | Production Notes & Paid Options |
| :--- | :--- | :--- | :--- |
| **Frontend SPA** | **Vercel** (`Root Directory: frontend`, `vercel.json` SPA rewrites) | `$0/mo` (Hobby) | Set `VITE_API_BASE_URL=https://<render-app>.onrender.com/api/v1` directly to bypass Vercel's 4.5 MB serverless body limit |
| **Backend API** | **Render** (`Docker` via `backend/Dockerfile`, `render.yaml`) | `$0/mo` (750 hrs/mo, 512 MB RAM, 15m idle sleep, ephemeral disk) | Render Starter (`$7/mo`, always-on) + Persistent Disk (`$0.25/GB/mo`) for persistent `./uploads` |
| **Production MySQL** | External Managed MySQL (Render has no native MySQL) | **TiDB Cloud Starter** (`$0/mo`, 5 GiB row storage, TLS MySQL 8 protocol, `FLYWAY_LOCATIONS=classpath:db/migration-tidb`) | Verified TiDB-compatible `V1`–`V5` scripts; for native MySQL 8.0 use `classpath:db/migration` |
| **Large Media (100 MB / 500 MB)** | `StorageService` (`LocalDiskStorageService` + `S3StorageService`, HTTP 206 `Range` supported) | **Cloudflare R2** (`STORAGE_TYPE=s3`, `$0/mo` up to 10 GB, 0 egress) | Set `R2_*` env vars on Render; keeps media across Render Free restarts/redeploys |
| **CI/CD** | **GitHub Actions** (`.github/workflows/ci-cd.yml`) | `$0/mo` (public repo) | Runs Maven package + Vitest + Vite build on `main` and `develop`; gate Vercel/Render auto-deploy on passing checks |

---

## 6. Backup & Operations Checklist

- Schedule daily `database/scripts/backup_db.ps1` (or Linux `mysqldump --single-transaction`) backups before deployments.
- Monitor `${LOG_FILE_PATH}` (`./logs/quantanova-prod.log`) for `WARN`/`ERROR` entries and Audit Log entries inside `/admin/audit-logs`.
- Bootstrap initial `SUPER_ADMIN` strictly once via `ADMIN_BOOTSTRAP_ENABLED=true`, then immediately clear the env vars and keep `ADMIN_BOOTSTRAP_ENABLED=false` (enforced by default in `application-prod.yml`).
