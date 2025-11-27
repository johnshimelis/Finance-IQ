-- Add refresh_token_issued_at field to track when refresh token was actually issued
-- This field will only be updated when a new refresh token is received, not when access token is refreshed

-- Add the new column
ALTER TABLE user_netsuite_tokens 
ADD COLUMN IF NOT EXISTS refresh_token_issued_at TIMESTAMP WITH TIME ZONE;

-- For existing records, set refresh_token_issued_at to updated_at as a fallback
-- This ensures existing data has a reasonable value
UPDATE user_netsuite_tokens 
SET refresh_token_issued_at = updated_at 
WHERE refresh_token_issued_at IS NULL;

-- Make the column NOT NULL after setting default values
ALTER TABLE user_netsuite_tokens 
ALTER COLUMN refresh_token_issued_at SET NOT NULL;

-- Add a comment to clarify the purpose
COMMENT ON COLUMN user_netsuite_tokens.refresh_token_issued_at IS 'Timestamp when the refresh token was last issued/renewed. Used for calculating refresh token expiry (7 days from this timestamp).';
