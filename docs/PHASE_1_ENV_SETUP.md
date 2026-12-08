# Phase 1 Local Environment Setup (Windows)

## Verified Tools on Host
- **Node.js:** v26.9.0 (`npm.cmd` 11.19.1)
- **Git:** 2.56.0
- **MySQL Community Server:** 8.0.46 (`C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe`)

## Required Prerequisites Before Running Backend (`Phase 2+`)
1. **Java 21 LTS (Open Source):** Install Eclipse Temurin JDK 21 (x64 Windows MSI) and ensure `JAVA_HOME` and `%JAVA_HOME%\bin` are on `PATH`.
2. **Apache Maven 3.9+:** Install Maven and add `bin` to `PATH` (or run `./mvnw.cmd` once JDK 21 is available).
3. **Database Initialization:**
   ```sql
   CREATE DATABASE IF NOT EXISTS quantanova_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
4. **PowerShell npm Tip:** If `npm.ps1` is blocked by execution policy, invoke `npm.cmd` (e.g., `npm.cmd run build`).
