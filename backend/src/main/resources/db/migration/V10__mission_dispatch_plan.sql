ALTER TABLE rescue_missions ADD COLUMN dispatch_plan TEXT;
ALTER TABLE rescue_missions ADD COLUMN vehicle_id BIGINT;
ALTER TABLE rescue_missions ADD CONSTRAINT fk_rescue_missions_vehicle
	FOREIGN KEY (vehicle_id) REFERENCES rescue_vehicles (id);