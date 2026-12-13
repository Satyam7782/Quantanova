-- =============================================================================
-- MRU-QuantaNova Performance Indexes (V6 - TiDB Cloud Starter compatible)
-- Single CREATE INDEX DDL statements compatible with TiDB Serverless/Starter.
-- =============================================================================

CREATE INDEX idx_audit_created_at ON audit_logs (created_at);
CREATE INDEX idx_audit_role_time ON audit_logs (actor_role, created_at);

CREATE INDEX idx_refresh_expires_at ON refresh_tokens (expires_at);
CREATE INDEX idx_pwd_reset_expires_at ON password_reset_tokens (expires_at);

CREATE INDEX idx_reg_user_time ON event_registrations (user_id, registered_at);

CREATE INDEX idx_app_user_created ON membership_applications (user_id, created_at);
CREATE INDEX idx_app_status_cat ON membership_applications (status, membership_category);

CREATE INDEX idx_projects_pub_status ON projects (is_published, status, created_at);
CREATE INDEX idx_achievements_pub_date ON achievements (is_published, achieved_date);
CREATE INDEX idx_announcements_active ON announcements (is_published, is_archived, expires_at);
CREATE INDEX idx_resources_pub_members ON resources (is_published, members_only, domain_id);
CREATE INDEX idx_gallery_media_cat ON gallery (media_type, category);
