-- =====================================================================
-- V17: Disaster Case Studies module extensions
-- Links case studies to resolved disasters and adds optional Admin Insights,
-- disaster image, and publish state. Compatible with H2 and PostgreSQL.
-- =====================================================================

ALTER TABLE case_studies ADD COLUMN IF NOT EXISTS disaster_id BIGINT;
ALTER TABLE case_studies ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE case_studies ADD COLUMN IF NOT EXISTS response_strategy VARCHAR(4000);
ALTER TABLE case_studies ADD COLUMN IF NOT EXISTS challenges_faced VARCHAR(4000);
ALTER TABLE case_studies ADD COLUMN IF NOT EXISTS solutions_implemented VARCHAR(4000);
ALTER TABLE case_studies ADD COLUMN IF NOT EXISTS published BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE case_studies ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP;

CREATE UNIQUE INDEX IF NOT EXISTS idx_case_studies_disaster_id ON case_studies (disaster_id);
