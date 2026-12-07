-- Keep one active seller application per user without discarding history.
-- Check existing remote data for duplicates before applying this migration.
CREATE UNIQUE INDEX IF NOT EXISTS uq_seller_applications_one_open_per_user
ON seller_applications(user_id)
WHERE application_status IN ('pending', 'under_review');
