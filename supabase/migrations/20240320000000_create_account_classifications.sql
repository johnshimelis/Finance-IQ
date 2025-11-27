-- Create the account_classifications table
CREATE TABLE account_classifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  preferences JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE account_classifications ENABLE ROW LEVEL SECURITY;

-- Create policy to allow users to read their own classifications
CREATE POLICY "Users can view their own classifications"
  ON account_classifications
  FOR SELECT
  USING (auth.uid() = user_id);

-- Create policy to allow users to insert their own classifications
CREATE POLICY "Users can insert their own classifications"
  ON account_classifications
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Create policy to allow users to update their own classifications
CREATE POLICY "Users can update their own classifications"
  ON account_classifications
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create policy to allow users to delete their own classifications
CREATE POLICY "Users can delete their own classifications"
  ON account_classifications
  FOR DELETE
  USING (auth.uid() = user_id);

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically update updated_at
CREATE TRIGGER update_account_classifications_updated_at
  BEFORE UPDATE ON account_classifications
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column(); 