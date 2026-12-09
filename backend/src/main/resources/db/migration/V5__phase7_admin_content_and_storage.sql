-- =============================================================================
-- MRU-QuantaNova Phase 7 Migration: Complete Admin Content, Archives & Settings
-- =============================================================================

ALTER TABLE committee_members
    ADD COLUMN biography TEXT NULL AFTER department,
    ADD COLUMN term_year VARCHAR(30) NULL AFTER biography;

ALTER TABLE projects
    ADD COLUMN tags VARCHAR(300) NULL AFTER lead_names,
    ADD COLUMN documentation_url VARCHAR(500) NULL AFTER repo_url,
    ADD COLUMN is_published BOOLEAN NOT NULL DEFAULT TRUE AFTER is_featured;

ALTER TABLE announcements
    ADD COLUMN is_archived BOOLEAN NOT NULL DEFAULT FALSE AFTER is_published;

ALTER TABLE gallery
    ADD COLUMN media_type VARCHAR(24) NOT NULL DEFAULT 'IMAGE' AFTER category,
    ADD COLUMN album_name VARCHAR(120) NULL AFTER media_type,
    ADD COLUMN file_path VARCHAR(500) NULL AFTER image_url;

ALTER TABLE resources
    ADD COLUMN is_published BOOLEAN NOT NULL DEFAULT TRUE AFTER members_only;

ALTER TABLE achievements
    ADD COLUMN is_published BOOLEAN NOT NULL DEFAULT TRUE AFTER proof_url;

ALTER TABLE contact_messages
    ADD COLUMN inquiry_type VARCHAR(40) NOT NULL DEFAULT 'GENERAL' AFTER subject,
    ADD COLUMN admin_notes TEXT NULL AFTER status;

INSERT IGNORE INTO system_settings (setting_key, setting_value, description) VALUES
('official_contact_email', 'quantanova@mru.edu.in', 'Official club contact email placeholder displayed on public site'),
('official_contact_phone', '+91-000-000-0000 (Official Placeholder)', 'Official club contact number placeholder'),
('social_linkedin_url', 'https://linkedin.com/school/malla-reddy-university/', 'Official MRU-QuantaNova LinkedIn reference'),
('social_github_url', 'https://github.com/mru-quantanova-placeholder', 'Official MRU-QuantaNova GitHub organization reference'),
('social_instagram_url', 'https://instagram.com/mru-quantanova-placeholder', 'Official MRU-QuantaNova Instagram handle placeholder'),
('homepage_announcement_banner', 'INNOVATE. RESEARCH. COLLABORATE. LEAD. — Building the Future, Together.', 'Configurable homepage banner highlight text');
