-- =============================================================================
-- MRU-QuantaNova Phase 7 Migration (TiDB Cloud Starter compatible single-ALTER form)
-- =============================================================================

ALTER TABLE committee_members
    ADD COLUMN biography TEXT NULL AFTER department;

ALTER TABLE committee_members
    ADD COLUMN term_year VARCHAR(30) NULL AFTER biography;

ALTER TABLE projects
    ADD COLUMN tags VARCHAR(300) NULL AFTER lead_names;

ALTER TABLE projects
    ADD COLUMN documentation_url VARCHAR(500) NULL AFTER repo_url;

ALTER TABLE projects
    ADD COLUMN is_published BOOLEAN NOT NULL DEFAULT TRUE AFTER is_featured;

ALTER TABLE announcements
    ADD COLUMN is_archived BOOLEAN NOT NULL DEFAULT FALSE AFTER is_published;

ALTER TABLE gallery
    ADD COLUMN media_type VARCHAR(24) NOT NULL DEFAULT 'IMAGE' AFTER category;

ALTER TABLE gallery
    ADD COLUMN album_name VARCHAR(120) NULL AFTER media_type;

ALTER TABLE gallery
    ADD COLUMN file_path VARCHAR(500) NULL AFTER image_url;

ALTER TABLE resources
    ADD COLUMN is_published BOOLEAN NOT NULL DEFAULT TRUE AFTER members_only;

ALTER TABLE achievements
    ADD COLUMN is_published BOOLEAN NOT NULL DEFAULT TRUE AFTER proof_url;

ALTER TABLE contact_messages
    ADD COLUMN inquiry_type VARCHAR(40) NOT NULL DEFAULT 'GENERAL' AFTER subject;

ALTER TABLE contact_messages
    ADD COLUMN admin_notes TEXT NULL AFTER status;

INSERT IGNORE INTO system_settings (setting_key, setting_value, description) VALUES
('official_contact_email', 'mruquantanovaclub@gmail.com', 'Official MRU-QuantaNova Club contact email'),
('official_contact_phone', '', 'Optional official club contact phone'),
('social_linkedin_url', 'https://www.linkedin.com/in/mru-quantanova-admin-408582423', 'Official MRU-QuantaNova LinkedIn profile URL'),
('social_github_url', 'https://github.com/Satyam7782/Quantanova', 'Official MRU-QuantaNova GitHub repository URL'),
('social_instagram_url', 'https://www.instagram.com/mru_quanta_nova/', 'Official MRU-QuantaNova Instagram handle URL'),
('homepage_announcement_banner', 'INNOVATE. RESEARCH. COLLABORATE. LEAD. · Building the Future, Together.', 'Configurable homepage banner highlight text');
