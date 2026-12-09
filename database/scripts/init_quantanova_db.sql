-- Run this script once in MySQL Workbench or mysql CLI as root/admin
CREATE DATABASE IF NOT EXISTS quantanova_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

-- Optional dedicated least-privilege application account (replace placeholder password):
-- CREATE USER IF NOT EXISTS 'quantanova_app'@'localhost' IDENTIFIED BY 'CHANGE_ME_STRONG_DB_PASSWORD';
-- GRANT ALL PRIVILEGES ON quantanova_db.* TO 'quantanova_app'@'localhost';
-- FLUSH PRIVILEGES;
