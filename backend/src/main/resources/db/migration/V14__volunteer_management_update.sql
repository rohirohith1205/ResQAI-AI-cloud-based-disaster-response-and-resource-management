-- =====================================================================
-- V14: Volunteer Management update - volunteer_id, age, gender,
-- specialization, experience, availability string, and status.
-- Compatible with PostgreSQL and H2 (PostgreSQL compatibility mode)
-- =====================================================================

ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS volunteer_id VARCHAR(50);
ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS age INT;
ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS gender VARCHAR(50);
ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS specialization VARCHAR(100);
ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS experience VARCHAR(50);
ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS availability VARCHAR(50) DEFAULT 'Available';
ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Active';

CREATE UNIQUE INDEX IF NOT EXISTS idx_volunteers_volunteer_id ON volunteers (volunteer_id);
CREATE INDEX IF NOT EXISTS idx_volunteers_specialization ON volunteers (specialization);
CREATE INDEX IF NOT EXISTS idx_volunteers_availability_str ON volunteers (availability);

