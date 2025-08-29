-- Update table for storing NetSuite OAuth 2.0 tokens for multiple instances
-- Drop existing unique constraint and add new one that supports multiple instances
ALTER TABLE user_netsuite_tokens DROP CONSTRAINT IF EXISTS user_netsuite_tokens_user_id_key;

-- Add new unique constraint that prevents duplicates globally for same entity/company/role combination
-- This means NO USER can register the same NetSuite instance (entity + company + role)
ALTER TABLE user_netsuite_tokens ADD CONSTRAINT user_netsuite_tokens_unique_instance 
  UNIQUE (netsuite_entity, netsuite_company, netsuite_role);

-- Ensure netsuite_entity column is not nullable since it's part of unique constraint
ALTER TABLE user_netsuite_tokens ALTER COLUMN netsuite_entity SET NOT NULL;

-- Create RLS policy for multiple instances
DROP POLICY IF EXISTS "Users can only access their own NetSuite tokens" ON user_netsuite_tokens;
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

-- Drop and recreate trigger to ensure it works properly
DROP TRIGGER IF EXISTS update_user_netsuite_tokens_updated_at ON user_netsuite_tokens;
CREATE TRIGGER update_user_netsuite_tokens_updated_at
  BEFORE UPDATE ON user_netsuite_tokens
  FOR EACH ROW
  EXECUTE PROCEDURE update_updated_at_column(); 