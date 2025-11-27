-- Enable UUID generation extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create financial_data table for storing financial data
CREATE TABLE financial_data (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id TEXT NOT NULL,
  company_name TEXT NOT NULL,
  date_range TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  last_updated TEXT NOT NULL,
  financial_data JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster user queries
CREATE INDEX financial_data_user_id_idx ON financial_data(user_id);

-- Create RLS (Row Level Security) policies for data access
-- For development, we'll use a more permissive policy
ALTER TABLE financial_data ENABLE ROW LEVEL SECURITY;

-- Option 1: Allow public access with anon key for development
-- This allows operations with the anon key, but you should restrict this in production
CREATE POLICY "Allow public access to financial data" ON financial_data
  FOR ALL USING (true);

-- Option 2 (commented out): Use this in production for better security
-- This requires proper auth setup
/*
-- Allow users to view only their own data
CREATE POLICY "Users can view their own financial data" ON financial_data
  FOR SELECT USING (auth.uid()::text = user_id);

-- Allow users to insert their own data
CREATE POLICY "Users can insert their own financial data" ON financial_data
  FOR INSERT WITH CHECK (auth.uid()::text = user_id);

-- Allow users to update their own data
CREATE POLICY "Users can update their own financial data" ON financial_data
  FOR UPDATE USING (auth.uid()::text = user_id);

-- Allow users to delete their own data
CREATE POLICY "Users can delete their own financial data" ON financial_data
  FOR DELETE USING (auth.uid()::text = user_id);
*/

-- Create function to automatically update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to call the function
CREATE TRIGGER update_financial_data_updated_at
BEFORE UPDATE ON financial_data
FOR EACH ROW
EXECUTE FUNCTION update_modified_column(); 