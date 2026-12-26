-- =====================================================================
-- V15: Missing performance indexes for high-frequency queries
-- Only adds indexes not already created in V1–V14.
-- Compatible with both H2 (PostgreSQL mode) and Neon PostgreSQL.
-- =====================================================================

-- Global unread notification count (AdminController.getNotifications)
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications (is_read);

-- Ordered timeline lookups (AnalyticsService + Disaster timeline)
CREATE INDEX IF NOT EXISTS idx_status_timeline_disaster_time ON status_timeline (disaster_id, changed_at);

-- Filtered + time-ordered inventory transaction queries
CREATE INDEX IF NOT EXISTS idx_inv_trans_warehouse_created ON inventory_transactions (warehouse_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inv_trans_resource_created ON inventory_transactions (resource_id, created_at DESC);

-- Resource requests filtered by warehouse
CREATE INDEX IF NOT EXISTS idx_resource_requests_warehouse ON resource_requests (warehouse_id, requested_at DESC);

-- Drone status counts and live-mission filtering (LocationTrackingService)
CREATE INDEX IF NOT EXISTS idx_drones_status ON drones (status);

-- User lookups by role (ResourceRequestService notifications)
CREATE INDEX IF NOT EXISTS idx_users_role ON users (role);
