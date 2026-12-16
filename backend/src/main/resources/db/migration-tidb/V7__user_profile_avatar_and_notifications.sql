-- =============================================================================
-- MRU-QuantaNova Profile Avatar & Persistent Notification Center Schema (TiDB)
-- =============================================================================

ALTER TABLE users
    ADD COLUMN avatar_url VARCHAR(500) NULL AFTER phone;

CREATE TABLE notifications (
    id BIGINT NOT NULL AUTO_INCREMENT,
    recipient_user_id BIGINT NOT NULL,
    category VARCHAR(32) NOT NULL,
    title VARCHAR(180) NOT NULL,
    message VARCHAR(1000) NOT NULL,
    link_path VARCHAR(255) NULL,
    reference_type VARCHAR(60) NULL,
    reference_id BIGINT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    read_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT fk_notifications_recipient FOREIGN KEY (recipient_user_id) REFERENCES users (id) ON DELETE CASCADE,
    INDEX idx_notifications_recipient_created (recipient_user_id, created_at, id),
    INDEX idx_notifications_recipient_unread (recipient_user_id, is_read, created_at, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
