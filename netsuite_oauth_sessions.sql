-- Create table for storing NetSuite OAuth sessions (PKCE code verifiers and state)
CREATE TABLE IF NOT EXISTS netsuite_oauth_sessions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    state TEXT NOT NULL UNIQUE,
    code_verifier TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_netsuite_oauth_sessions_state ON netsuite_oauth_sessions(state);
CREATE INDEX IF NOT EXISTS idx_netsuite_oauth_sessions_user_id ON netsuite_oauth_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_netsuite_oauth_sessions_expires_at ON netsuite_oauth_sessions(expires_at);

-- Enable RLS
ALTER TABLE netsuite_oauth_sessions ENABLE ROW LEVEL SECURITY;

-- RLS policy: Users can only access their own sessions
CREATE POLICY "Users can manage their own OAuth sessions" ON netsuite_oauth_sessions
    FOR ALL USING (auth.uid() = user_id);

-- Clean up expired sessions automatically (optional cleanup function)
CREATE OR REPLACE FUNCTION cleanup_expired_oauth_sessions()
RETURNS void AS $$
BEGIN
    DELETE FROM netsuite_oauth_sessions WHERE expires_at < NOW();
END;
$$ LANGUAGE plpgsql;

-- Check if the table was created successfully
SELECT EXISTS (
    SELECT FROM pg_tables
    WHERE schemaname = 'public'
    AND tablename = 'netsuite_oauth_sessions'
) AS netsuite_oauth_sessions_created; 