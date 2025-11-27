-- Copy and paste this entire file into the Supabase SQL Editor
-- Then click "Run" to execute the migration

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

-- Check if chat_sessions table already exists
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT FROM pg_tables
        WHERE schemaname = 'public'
        AND tablename = 'chat_sessions'
    ) THEN
        -- Create chat sessions table if it doesn't exist
        CREATE TABLE IF NOT EXISTS chat_sessions (
          id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
          user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
          session_name TEXT NOT NULL DEFAULT 'Chat Session',
          messages JSONB NOT NULL DEFAULT '[]'::jsonb,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          last_message_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );

        -- Create indexes for faster lookups
        CREATE INDEX IF NOT EXISTS idx_chat_sessions_user_id ON chat_sessions(user_id);
        CREATE INDEX IF NOT EXISTS idx_chat_sessions_updated_at ON chat_sessions(updated_at DESC);
        CREATE INDEX IF NOT EXISTS idx_chat_sessions_last_message_at ON chat_sessions(last_message_at DESC);

        -- Enable Row Level Security
        ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;

        -- Create policies to allow users to only access their own chat sessions
        CREATE POLICY "Users can view their own chat sessions" ON chat_sessions
          FOR SELECT USING (auth.uid() = user_id);

        CREATE POLICY "Users can insert their own chat sessions" ON chat_sessions
          FOR INSERT WITH CHECK (auth.uid() = user_id);

        CREATE POLICY "Users can update their own chat sessions" ON chat_sessions
          FOR UPDATE USING (auth.uid() = user_id);

        CREATE POLICY "Users can delete their own chat sessions" ON chat_sessions
          FOR DELETE USING (auth.uid() = user_id);

        -- Create function to automatically update the updated_at timestamp
        CREATE OR REPLACE FUNCTION update_chat_sessions_updated_at()
        RETURNS TRIGGER AS $$
        BEGIN
          NEW.updated_at = NOW();
          NEW.last_message_at = NOW();
          RETURN NEW;
        END;
        $$ language 'plpgsql';

        -- Create trigger to automatically update timestamps when row is modified
        CREATE TRIGGER update_chat_sessions_updated_at
          BEFORE UPDATE ON chat_sessions
          FOR EACH ROW
          EXECUTE PROCEDURE update_chat_sessions_updated_at();
    END IF;
END $$;

-- Check if both tables were created successfully
SELECT 
    EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'netsuite_oauth_sessions') AS netsuite_oauth_sessions_exists,
    EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'chat_sessions') AS chat_sessions_exists; 