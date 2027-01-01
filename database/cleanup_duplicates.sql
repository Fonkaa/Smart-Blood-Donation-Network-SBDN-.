-- ============================================================================
-- Smart Blood Donation Network (SBDN) - Safe Deduplication & Unique Guards
-- Review before running against production data!
-- ============================================================================

-- 1. Preview duplicate emergency responses (currently ON CONFLICT DO NOTHING
--    in bloodController.js is a no-op until this unique index exists).
SELECT request_id, donor_id, COUNT(*) AS duplicate_count, array_agg(id ORDER BY id) AS row_ids
FROM emergency_responses
GROUP BY request_id, donor_id
HAVING COUNT(*) > 1;

-- Keep the earliest response row per (request_id, donor_id) and remove extras:
-- DELETE FROM emergency_responses er
-- USING emergency_responses keep
-- WHERE er.request_id = keep.request_id
--   AND er.donor_id = keep.donor_id
--   AND er.id > keep.id;

-- Once deduplicated, enforce uniqueness so ON CONFLICT DO NOTHING actually works:
-- CREATE UNIQUE INDEX IF NOT EXISTS emergency_responses_request_donor_uidx
--   ON emergency_responses (request_id, donor_id);


-- 2. Preview duplicate phone numbers on users:
SELECT phone, COUNT(*) AS duplicate_count, array_agg(id ORDER BY id) AS user_ids
FROM users
WHERE phone IS NOT NULL AND TRIM(phone) <> ''
GROUP BY phone
HAVING COUNT(*) > 1;

-- After updating or removing duplicate phone entries manually, enable:
-- CREATE UNIQUE INDEX IF NOT EXISTS users_phone_unique_idx
--   ON users (phone)
--   WHERE phone IS NOT NULL AND TRIM(phone) <> '';
