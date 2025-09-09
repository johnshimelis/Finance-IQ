-- Add updated_at column if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'financial_data'
        AND column_name = 'updated_at'
    ) THEN
        ALTER TABLE financial_data 
        ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;
END $$;

-- Drop existing RLS policies if they exist
DO $$
BEGIN
    -- Check if RLS is enabled
    IF EXISTS (
        SELECT 1 
        FROM pg_tables 
        WHERE tablename = 'financial_data' 
        AND rowsecurity = true
    ) THEN
        -- Drop existing policies
        DROP POLICY IF EXISTS "Users can view their own financial data" ON financial_data;
        DROP POLICY IF EXISTS "Users can insert their own financial data" ON financial_data;
        DROP POLICY IF EXISTS "Users can update their own financial data" ON financial_data;
        DROP POLICY IF EXISTS "Users can delete their own financial data" ON financial_data;
    END IF;
END $$;

-- Enable RLS on the table
ALTER TABLE financial_data ENABLE ROW LEVEL SECURITY;

-- Create the permissive policy for all operations
DROP POLICY IF EXISTS "Allow public access to financial data" ON financial_data;
CREATE POLICY "Allow public access to financial data" ON financial_data
  FOR ALL USING (true);

-- Create or replace the function to automatically update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create the trigger if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_trigger
        WHERE tgname = 'update_financial_data_updated_at'
    ) THEN
        CREATE TRIGGER update_financial_data_updated_at
        BEFORE UPDATE ON financial_data
        FOR EACH ROW
        EXECUTE FUNCTION update_modified_column();
    END IF;
END $$;

-- Create index for faster user queries if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_indexes
        WHERE indexname = 'financial_data_user_id_idx'
    ) THEN
        CREATE INDEX financial_data_user_id_idx ON financial_data(user_id);
    END IF;
END $$; 