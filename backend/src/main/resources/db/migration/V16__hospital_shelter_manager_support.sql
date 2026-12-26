-- Allow Hospital Manager and Shelter Manager to submit facility resource requests without a rescue mission ID.
ALTER TABLE resource_requests ALTER COLUMN mission_id DROP NOT NULL;
