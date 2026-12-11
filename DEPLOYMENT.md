# DEPLOYMENT GUIDE — MRU–QuantaNova (Strict ₹0 Card-Free Architecture)

**Target Topology (Stage 1 — ₹0 Temporary Storage):** React + Vite SPA (`frontend/dist` on **Vercel Hobby**) + Spring Boot 3.4 + Java 21 Docker Web Service (`backend/Dockerfile` on **Render Free**) + External **TiDB Cloud Starter** (`quantanova_db`, TLS MySQL-compatible)

> **Stage 1 Temporary Ephemeral Storage Warning:** Object storage (Backblaze B2 / S3) is currently deferred. On **Render Free**, `STORAGE_TYPE=local` uses ephemeral `/tmp/uploads` (wiped on every container sleep, restart, or redeploy), so `UPLOADS_ENABLED=false` is enforced in production to prevent silent upload loss. External HTTPS media/document links remain fully functional across Gallery, Events, Committee, Projects, and Resources.

> **Governance & Budget Rules:**
> - **₹0 / Card-Free Policy:** Deploy using free tiers that require **zero credit/debit cards** and **zero paid subscriptions**. Never purchase a custom domain or activate billing.
> - **Fee Policy Lock:** Keep `MEMBERSHIP_FEE_ENABLED=false` and `MEMBERSHIP_FEE_POLICY_APPROVED=false` unless formally approved by Malla Reddy University.
> - **Secret Hygiene:** Never paste passwords, tokens, DB credentials, or S3 keys into chat, frontend `VITE_*` env vars, documentation, or Git commits.

---

## 1. Prerequisites & Build Artifacts

- **Java:** JDK 21+
- **Build Tool:** Apache Maven 3.9+
- **Node.js:** Node 20+ / npm 10+
- **Local Development Database:** MySQL Community Edition 8.0 (`utf8mb4_unicode_ci`, `STORAGE_TYPE=local`, `./uploads`)

Local verification commands:

```powershell
# 1. Frontend Tests & Production Build (outputs frontend/dist/)
npm.cmd --prefix frontend test
npm.cmd --prefix frontend run build

# 2. Backend Tests & JAR Build (outputs backend/target/quantanova-backend-0.2.0-SNAPSHOT.jar)
mvn.cmd -B -o -f backend/pom.xml package
```

---

## 2. Database Setup & Flyway Compatibility (TiDB Cloud Starter — ₹0, No Card)

1. Provision a **TiDB Cloud Starter** cluster (`$0/month` spending limit, **MySQL Compatible**, e.g., AWS `Singapore ap-southeast-1`) with **no payment method**.
2. Create `quantanova_db` in TiDB SQL Editor:
   ```sql
   CREATE DATABASE IF NOT EXISTS quantanova_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
3. Set `FLYWAY_LOCATIONS=classpath:db/migration-tidb` on Render.
   - Local development (`STORAGE_TYPE=local`, native MySQL 8) keeps `classpath:db/migration`.
   - `migration-tidb/V1`–`V5` breaks multi-column `ALTER TABLE ... ADD COLUMN ... AFTER` in `V4`/`V5` into single-statement DDL supported by TiDB while preserving identical schemas and seeds.
4. Configure TLS connectivity on Render:
   ```text
   DB_URL=jdbc:mysql://<tidb-host>:4000/quantanova_db?sslMode=VERIFY_IDENTITY&enabledTLSProtocols=TLSv1.2,TLSv1.3&serverTimezone=Asia/Kolkata
   ```
5. Hibernate runs with `spring.jpa.hibernate.ddl-auto=validate`, ensuring schema integrity against Flyway migrations.
6. HikariCP low-memory defaults in `application-prod.yml` (`DB_POOL_MAX=10`, `DB_POOL_MIN=2`) protect both Render Free's 512 MB RAM and TiDB Starter connection limits.

---

## 3. Private Media Storage (Backblaze B2 — ₹0, 10 GB Always-Free, No Card)

QuantaNova keeps uploaded files **private** inside Backblaze B2 (`S3StorageService` with `STORAGE_TYPE=s3`) and serves validated downloads and HTTP `206` `Range` streams safely through `GET /api/v1/uploads/files/{folder}/{filename}`.

### Step 3.1 Create a Card-Free Account & Private Bucket
1. Sign up at Backblaze B2 (**Start Free** / **Try for Free**) using your email without entering any credit/debit card (skip any optional billing prompt).
2. Enable **B2 Cloud Storage** under **My Settings → Enabled Products** if not already active.
3. Open **B2 Cloud Storage → Buckets → Create a Bucket**:
   - **Bucket Unique Name:** e.g., `mru-quantanova-media` (globally unique lowercase).
   - **Files in Bucket Are:** **Private** *(CRITICAL: keep **Private** — Public buckets require identity/card verification and expose raw storage URLs).*
   - Leave encryption/lifecycle at free defaults and click **Create a Bucket**.
4. Note the **Endpoint** shown on your bucket card (for example, `https://s3.us-east-005.backblazeb2.com`) and the region substring (e.g., `us-east-005`).

### Step 3.2 Create a Restricted Application Key
1. Open **B2 Cloud Storage → Application Keys → Add a New Application Key**.
2. Set:
   - **Name of Key:** `quantanova-render-prod`
   - **Allow access to Bucket(s):** Select **only** your newly created private bucket.
   - **Type of Access:** **Read and Write**
   - Leave filename prefix blank and duration blank (no expiry).
3. Click **Create New Key** and copy **`keyID`** (`S3_ACCESS_KEY`) and **`applicationKey`** (`S3_SECRET_KEY`) directly into your password manager / Render environment form (the secret `applicationKey` is shown only once).

> **Important Free-Tier Upload Proxy Note:** Although Spring Boot multipart limits permit `100 MB` images and `500 MB` videos (`MAX_REQUEST_SIZE_MB=520`), Render Free runs on `512 MB` RAM / `0.1` shared CPU behind Cloudflare's proxy layer. Proxied uploads up to `100 MB` work cleanly, whereas `500 MB` single-POST video uploads through Render Free's proxy have not been verified in production and may encounter Cloudflare's `100 MB` request cap or proxy timeouts until direct presigned/chunked uploads are added.

---

## 4. Environment Variables Reference (`application-prod.yml`)

| Variable | Value / Guidance | Purpose & Security Rule |
| :--- | :--- | :--- |
| `SPRING_PROFILES_ACTIVE` | `prod` | Enables prod security, disables Swagger/H2/stacktraces |
| `FLYWAY_LOCATIONS` | `classpath:db/migration-tidb` | Selects TiDB-safe `V1`–`V5` migrations |
| `DB_URL` | `jdbc:mysql://<host>:4000/quantanova_db?sslMode=VERIFY_IDENTITY&enabledTLSProtocols=TLSv1.2,TLSv1.3&serverTimezone=Asia/Kolkata` | Encrypted TiDB TLS JDBC connection |
| `DB_USERNAME` / `DB_PASSWORD` | Generated TiDB Starter user & password | Enter directly in Render UI; never commit |
| `DB_POOL_MAX` / `DB_POOL_MIN` | `10` / `2` | Low-memory HikariCP sizing for 512 MB Render |
| `JWT_SECRET` | Random 64+ chars (`openssl rand -base64 64`) | Required for HS256 JWT signing |
| `COOKIE_SECURE` / `COOKIE_SAME_SITE` | `true` / `None` | Cross-origin HTTPS refresh & CSRF cookies (Vercel ↔ Render) |
| `CORS_ALLOWED_ORIGINS` | `https://<your-vercel-app>.vercel.app` | Exact Vercel HTTPS origin (no trailing slash or wildcard) |
| `FRONTEND_BASE_URL` | `https://<your-vercel-app>.vercel.app` | Password-recovery base URL |
| `STORAGE_TYPE` | `local` (Stage 1 temporary) / `s3` (Stage 2 persistent) | `local` uses ephemeral `/tmp/uploads`; switch to `s3` only when persistent storage is configured |
| `UPLOADS_ENABLED` | `false` (Stage 1 prod) / `true` (local dev or Stage 2 `s3`) | Rejects binary uploads in prod while storage is ephemeral; preserves external HTTPS URLs |
| `FILE_UPLOAD_DIR` | `/tmp/uploads` | Ephemeral temporary directory on Render Free |
| `MEMBERSHIP_FEE_ENABLED` / `MEMBERSHIP_FEE_POLICY_APPROVED` | `false` / `false` | Keeps provisional ₹500 fee disabled |
| `ADMIN_BOOTSTRAP_ENABLED` | `false` | Never expose public admin provisioning |
| `SPRINGDOC_ENABLED` | `false` | Disables `/swagger-ui.html` and `/v3/api-docs` in prod |

---

## 5. Deploy Backend to Render Free (`₹0`, No Card)

1. Sign into **Render** (`https://dashboard.render.com`) via GitHub (**no credit card required** for Free Web Services).
2. Click **New → Blueprint** (or **New → Web Service** if setting vars manually):
   - Repository: `Satyam7782/Quantanova`, Branch: `main`
   - Root Directory: `backend`, Runtime: **Docker**, Plan: **Free** (`$0/month`)
   - Region: **Singapore** (matches TiDB `ap-southeast-1` for lowest latency)
   - Health Check Path: `/api/v1/health`
3. Enter the `sync: false` secrets directly in Render (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`). Initially set `CORS_ALLOWED_ORIGINS` and `FRONTEND_BASE_URL` to a placeholder origin (then update them as soon as Vercel generates your `.vercel.app` URL).
4. Trigger deploy and monitor Render logs:
   - Confirm Flyway executes `V1` through `V5` against `quantanova_db` with zero errors.
   - Confirm Spring Boot starts cleanly and `GET https://<render-app>.onrender.com/api/v1/health` returns `200 OK` (`{"status":"UP"}`).

> **Render Free Limitations:** `512 MB` RAM (`-XX:MaxRAMPercentage=75.0`), `0.1` shared CPU, `750` instance hours/month, and automatic spin-down after `15` minutes of inactivity (`30–60s` cold start on first request).

---

## 6. Deploy Frontend to Vercel Hobby (`₹0`, No Card)

1. Sign into **Vercel** (`https://vercel.com`) via GitHub (**Hobby** plan, **no credit card required**).
2. Click **Add New → Project** and import `Satyam7782/Quantanova`.
3. Configure Build Settings:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Production Branch:** `main`
4. Add Environment Variable (Frontend-safe only):
   - `VITE_API_BASE_URL` = `https://<your-render-app>.onrender.com/api/v1`
5. Click **Deploy**, note the live `https://<your-vercel-app>.vercel.app` domain, and update `CORS_ALLOWED_ORIGINS` and `FRONTEND_BASE_URL` on Render to that exact origin (Trigger manual redeploy on Render after updating env vars).

> `frontend/vercel.json` handles SPA nested-route fallback rewrites and security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).

---

## 7. Post-Deployment Verification Checklist

Run these checks manually against the live Vercel + Render + TiDB + Backblaze B2 deployment before marking production verified:

1. **Health & DB Connectivity:** `GET https://<render-app>.onrender.com/api/v1/health` returns `200 OK` and TiDB SQL Editor confirms tables `users`, `members`, `events`, `gallery`, `flyway_schema_history` (`5` applied migrations).
2. **CORS & SPA Routing:** Load public routes (`/`, `/events`, `/gallery`, `/team`) on Vercel and hard-refresh a nested route (`/events`) without 404 or CORS console errors.
3. **Auth, Cookies & CSRF:** Register a test student, log in, hard-refresh `/portal` (verifies cross-origin `HttpOnly` refresh cookie + `X-XSRF-TOKEN` CSRF handshake with `SameSite=None; Secure`), and log out.
4. **Private Upload & Authorized Delivery:** Upload an image (and test video if `<100 MB` over Render Free proxy) via Admin Dashboard → Gallery, verify Backblaze B2 stores it inside the **Private** bucket, confirm direct B2 URL access returns `401/403` (private), and verify `/api/v1/uploads/files/gallery/<uuid>.<ext>` renders cleanly in Gallery and returns `206 Partial Content` for `Range: bytes=0-1023` video requests.
5. **Cleanup & Operations:** Run `database/scripts/backup_db.ps1` (or `mysqldump --single-transaction`) before schema updates, keep `ADMIN_BOOTSTRAP_ENABLED=false` once initial admin exists, and monitor Render logs + Backblaze B2 10 GB usage meter.
