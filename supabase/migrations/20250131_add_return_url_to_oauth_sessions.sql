-- Add return_to and instance_id fields to netsuite_oauth_sessions table
-- to support instance-specific reconnections

ALTER TABLE netsuite_oauth_sessions 
ADD COLUMN IF NOT EXISTS return_to TEXT,
ADD COLUMN IF NOT EXISTS instance_id TEXT;

-- Add index for instance_id lookups
CREATE INDEX IF NOT EXISTS idx_netsuite_oauth_sessions_instance_id ON netsuite_oauth_sessions(instance_id);

-- Add comment to document the new fields
COMMENT ON COLUMN netsuite_oauth_sessions.return_to IS 'URL to redirect to after successful OAuth callback';
COMMENT ON COLUMN netsuite_oauth_sessions.instance_id IS 'NetSuite instance ID that the user is trying to reconnect';
