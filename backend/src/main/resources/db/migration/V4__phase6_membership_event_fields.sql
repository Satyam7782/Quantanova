-- =============================================================================
-- MRU-QuantaNova Phase 6 Migration: Event End Time & Separated Skills/Experience
-- =============================================================================

ALTER TABLE events
    ADD COLUMN event_end_datetime DATETIME(6) NULL AFTER event_datetime;

ALTER TABLE membership_applications
    ADD COLUMN skills TEXT NULL AFTER areas_of_interest,
    ADD COLUMN experience TEXT NULL AFTER skills;
