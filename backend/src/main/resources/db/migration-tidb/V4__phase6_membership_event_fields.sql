-- =============================================================================
-- MRU-QuantaNova Phase 6 Migration (TiDB Cloud Starter compatible single-ALTER form)
-- =============================================================================

ALTER TABLE events
    ADD COLUMN event_end_datetime DATETIME(6) NULL AFTER event_datetime;

ALTER TABLE membership_applications
    ADD COLUMN skills TEXT NULL AFTER areas_of_interest;

ALTER TABLE membership_applications
    ADD COLUMN experience TEXT NULL AFTER skills;
