-- Create table for storing NetSuite OAuth 2.0 tokens
CREATE TABLE IF NOT EXISTS user_netsuite_tokens (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  token_type VARCHAR(50) DEFAULT 'Bearer',
  expires_in INTEGER,
  scope TEXT,
  netsuite_role VARCHAR(100),
  netsuite_entity VARCHAR(100),
  netsuite_company VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_user_netsuite_tokens_user_id ON user_netsuite_tokens(user_id);

-- Enable Row Level Security
ALTER TABLE user_netsuite_tokens ENABLE ROW LEVEL SECURITY;

-- Create policy to allow users to only access their own tokens
CREATE POLICY "Users can only access their own NetSuite tokens" ON user_netsuite_tokens
  FOR ALL USING (auth.uid() = user_id);

-- Create function to automatically update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically update updated_at when row is modified
CREATE TRIGGER update_user_netsuite_tokens_updated_at
  BEFORE UPDATE ON user_netsuite_tokens
  FOR EACH ROW
  EXECUTE PROCEDURE update_updated_at_column(); 