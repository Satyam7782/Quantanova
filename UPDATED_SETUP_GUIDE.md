# UPDATED SETUP GUIDE (WINDOWS 11) — MRU–QuantaNova (RC1)

**Verified Local Toolchain:**
- **OS:** Windows 11 (PowerShell)
- **Java:** JDK `21.0.13.1` (Eclipse Adoptium)
- **Maven:** Apache Maven `3.10.2` (verified at `C:\Tools\apache-maven-3.10.2\apache-maven-3.10.2\bin\mvn.cmd`)
- **Node.js / npm:** Node `v26.9.0` / npm `11.19.1` *(project targets Node 20+ / npm 10+)*
- **Database:** MySQL Community Edition `8.0.46` (`127.0.0.1:3306`, CLI at `C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe`)
- **Git:** `2.56.0` (verified clean at commit `6725159` on `main`)

---

## 1. Environment Variables Setup (No Real Secrets Committed)

1. Copy `.env.example` to `.env` in the repository root:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Edit `.env` locally with your own secure credentials (**never commit `.env`**):
   - `DB_URL=jdbc:mysql://127.0.0.1:3306/quantanova_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Kolkata`
   - `DB_USERNAME=<your_mysql_user>` (use a dedicated least-privilege user like `quantanova_app` in production)
   - `DB_PASSWORD=<strong_local_mysql_password>`
   - `JWT_SECRET=<at_least_64_random_characters>` (generate e.g. via `[Convert]::ToBase64String((1..64 | ForEach-Object { Get-Random -Maximum 256 }))`)
   - `CORS_ALLOWED_ORIGINS=http://localhost:5173`
   - `COOKIE_SECURE=false` (local HTTP dev only; set `true` over HTTPS in production)
   - `FILE_UPLOAD_DIR=./uploads`
   - Keep `MEMBERSHIP_FEE_ENABLED=false` and `MEMBERSHIP_FEE_POLICY_APPROVED=false` unless formally approved.
   - Keep `MAIL_ENABLED=false` locally (or configure institutional SMTP variables when approved).

---

## 2. MySQL Database Creation & Flyway Migrations

1. Ensure Windows service `MySQL80` is running.
2. Create `quantanova_db` (`utf8mb4_unicode_ci`) once using the provided SQL script:
   ```powershell
   & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -h 127.0.0.1 -u root -p < database\scripts\init_quantanova_db.sql
   ```
   *(Optional least-privilege user lines are commented inside `database/scripts/init_quantanova_db.sql`.)*
3. **Flyway Migrations (`V1`–`V5`):** Do **not** manually import table DDL files. When Spring Boot starts, Flyway automatically executes `backend/src/main/resources/db/migration/V1__init_schema.sql` through `V5__phase7_admin_content_and_storage.sql`, creating all **19** tables and seeding the **11** technology domains and default `system_settings`. Hibernate validates schema parity (`ddl-auto: validate`).

---

## 3. Local Backend & Frontend Startup Commands

### Backend (`http://localhost:8080`)
Option A — Run directly via Maven:
```powershell
& "C:\Tools\apache-maven-3.10.2\apache-maven-3.10.2\bin\mvn.cmd" -f backend\pom.xml spring-boot:run
```
Option B — Run packaged executable JAR:
```powershell
& "C:\Tools\apache-maven-3.10.2\apache-maven-3.10.2\bin\mvn.cmd" -B -o -f backend\pom.xml package
java -jar backend\target\quantanova-backend-0.2.0-SNAPSHOT.jar
```
Verify health endpoint in browser or curl: `http://localhost:8080/api/v1/health` (`status: UP`, `membershipFeeEnabled: false`).

*First-Time Admin Bootstrap (Optional):* To seed an initial `SUPER_ADMIN` on an empty database, temporarily set `ADMIN_BOOTSTRAP_ENABLED=true`, `ADMIN_BOOTSTRAP_NAME`, `ADMIN_BOOTSTRAP_EMAIL`, and `ADMIN_BOOTSTRAP_PASSWORD` for **one startup only**, then set `ADMIN_BOOTSTRAP_ENABLED=false` and clear the password variable.

### Frontend (`http://localhost:5173`)
Vite automatically proxies `/api/*` requests to `http://localhost:8080` (`frontend/vite.config.js`).
```powershell
npm.cmd --prefix frontend install
npm.cmd --prefix frontend run dev
```
Open `http://localhost:5173/` in Chrome/Edge.

---

## 4. Automated Test & Build Commands

Run from repository root (`c:\Users\ksaty\Desktop\QUANTANOVA`):

```powershell
# 1. Backend tests (isolated H2 in-memory DB) + executable JAR package
& "C:\Tools\apache-maven-3.10.2\apache-maven-3.10.2\bin\mvn.cmd" -B -o -f backend\pom.xml package

# 2. Frontend component & integration tests (Vitest + React Testing Library)
npm.cmd --prefix frontend test

# 3. Frontend production bundle check (outputs frontend/dist/)
npm.cmd --prefix frontend run build
```

**Latest Observed Results (Commit `6725159`):**
- Backend: **36 passed, 0 failed, 0 skipped** (`BUILD SUCCESS` in `37.485 s`)
- Frontend Tests: **7 files, 45 passed, 0 failed** (`4.05s`)
- Frontend Build: **1673 modules compiled** (`2.81s`, entry JS `289.02 kB` gzip `88.68 kB`)

---

## 5. Backup & Restore Procedures (Windows PowerShell)

### Create Database Backup
Outputs timestamped UTF-8 `.sql` backup inside `.\backups` (gitignored):
```powershell
$env:MYSQL_PWD = "<mysql_password>"   # or omit to be prompted via -p
.\database\scripts\backup_db.ps1 -DbHost "127.0.0.1" -DbPort "3306" -DbName "quantanova_db" -DbUser "<mysql_user>"
Remove-Item Env:\MYSQL_PWD
```

### Restore Database (Isolated Verification / Disaster Recovery)
`restore_db.ps1` refuses execution unless `-ConfirmRestore` is passed explicitly. **Never run restores against a live production database without explicit approval.**
```powershell
.\database\scripts\restore_db.ps1 -BackupFile ".\backups\quantanova_db_YYYYMMDD_HHMMSS.sql" -TargetDatabase "quantanova_restore_verify" -DbHost "127.0.0.1" -Port 3306 -User "<mysql_user>" -ConfirmRestore
```

---

## 6. Production Deployment Requirements (`SPRING_PROFILES_ACTIVE=prod`)

1. Enable production profile via `SPRING_PROFILES_ACTIVE=prod`, activating [`backend/src/main/resources/application-prod.yml`](file:///c:/Users/ksaty/Desktop/QUANTANOVA/backend/src/main/resources/application-prod.yml).
2. Configure TLS-enforced MySQL URL (`useSSL=true&requireSSL=true`), non-root MySQL credentials, unique 64-byte `JWT_SECRET`, HTTPS reverse proxy (Nginx/Caddy/ingress) forwarding `X-Forwarded-*` headers, `COOKIE_SECURE=true`, and exact HTTPS `CORS_ALLOWED_ORIGINS`.
3. Confirm `SPRINGDOC_ENABLED=false` (Swagger/OpenAPI hidden in prod), `ADMIN_BOOTSTRAP_ENABLED=false`, `MEMBERSHIP_FEE_ENABLED=false`, `MEMBERSHIP_FEE_POLICY_APPROVED=false`, and persistent disk mount for `FILE_UPLOAD_DIR`.
4. Serve `frontend/dist` with SPA rewrite fallback (`try_files $uri /index.html;`) and reverse-proxy `/api/**` to Spring Boot on `:8080`.
