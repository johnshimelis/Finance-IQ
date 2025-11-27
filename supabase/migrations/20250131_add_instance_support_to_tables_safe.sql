-- Safe migration to add instance support to user_netsuite_tokens and financial_data tables
-- This migration checks for existing columns and constraints before adding them

-- Step 1: Update user_netsuite_tokens to support multiple instances
-- Check if the simple unique constraint exists before dropping it
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'user_netsuite_tokens_user_id_key' 
        AND table_name = 'user_netsuite_tokens'
    ) THEN
        ALTER TABLE user_netsuite_tokens DROP CONSTRAINT user_netsuite_tokens_user_id_key;
        RAISE NOTICE 'Dropped user_netsuite_tokens_user_id_key constraint';
    ELSE
        RAISE NOTICE 'user_netsuite_tokens_user_id_key constraint does not exist, skipping';
    END IF;
END $$;

-- Add new constraints only if they don't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'user_netsuite_tokens_user_instance_unique' 
        AND table_name = 'user_netsuite_tokens'
    ) THEN
        ALTER TABLE user_netsuite_tokens ADD CONSTRAINT user_netsuite_tokens_user_instance_unique 
        UNIQUE (user_id, netsuite_entity, netsuite_company, netsuite_role);
        RAISE NOTICE 'Added user_netsuite_tokens_user_instance_unique constraint';
    ELSE
        RAISE NOTICE 'user_netsuite_tokens_user_instance_unique constraint already exists';
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'user_netsuite_tokens_global_instance_unique' 
        AND table_name = 'user_netsuite_tokens'
    ) THEN
        ALTER TABLE user_netsuite_tokens ADD CONSTRAINT user_netsuite_tokens_global_instance_unique 
        UNIQUE (netsuite_entity, netsuite_company, netsuite_role);
        RAISE NOTICE 'Added user_netsuite_tokens_global_instance_unique constraint';
    ELSE
        RAISE NOTICE 'user_netsuite_tokens_global_instance_unique constraint already exists';
    END IF;
END $$;

-- Make columns NOT NULL only if they aren't already
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_netsuite_tokens' 
        AND column_name = 'netsuite_entity' 
        AND is_nullable = 'YES'
    ) THEN
        ALTER TABLE user_netsuite_tokens ALTER COLUMN netsuite_entity SET NOT NULL;
        RAISE NOTICE 'Made netsuite_entity NOT NULL';
    ELSE
        RAISE NOTICE 'netsuite_entity is already NOT NULL';
    END IF;
END $$;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_netsuite_tokens' 
        AND column_name = 'netsuite_company' 
        AND is_nullable = 'YES'
    ) THEN
        ALTER TABLE user_netsuite_tokens ALTER COLUMN netsuite_company SET NOT NULL;
        RAISE NOTICE 'Made netsuite_company NOT NULL';
    ELSE
        RAISE NOTICE 'netsuite_company is already NOT NULL';
    END IF;
END $$;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_netsuite_tokens' 
        AND column_name = 'netsuite_role' 
        AND is_nullable = 'YES'
    ) THEN
        ALTER TABLE user_netsuite_tokens ALTER COLUMN netsuite_role SET NOT NULL;
        RAISE NOTICE 'Made netsuite_role NOT NULL';
    ELSE
        RAISE NOTICE 'netsuite_role is already NOT NULL';
    END IF;
END $$;

-- Step 2: Add instance_id column to financial_data table only if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'financial_data' 
        AND column_name = 'instance_id'
    ) THEN
        ALTER TABLE financial_data ADD COLUMN instance_id UUID REFERENCES user_netsuite_tokens(id) ON DELETE CASCADE;
        RAISE NOTICE 'Added instance_id column to financial_data';
    ELSE
        RAISE NOTICE 'instance_id column already exists in financial_data';
    END IF;
END $$;

-- Create indexes only if they don't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes 
        WHERE indexname = 'idx_financial_data_instance_id'
    ) THEN
        CREATE INDEX idx_financial_data_instance_id ON financial_data(instance_id);
        RAISE NOTICE 'Created idx_financial_data_instance_id index';
    ELSE
        RAISE NOTICE 'idx_financial_data_instance_id index already exists';
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes 
        WHERE indexname = 'idx_financial_data_user_instance'
    ) THEN
        CREATE INDEX idx_financial_data_user_instance ON financial_data(user_id, instance_id);
        RAISE NOTICE 'Created idx_financial_data_user_instance index';
    ELSE
        RAISE NOTICE 'idx_financial_data_user_instance index already exists';
    END IF;
END $$;

-- Step 3: Update RLS policies for financial_data
DO $$
BEGIN
    -- Drop existing policies if they exist
    IF EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'financial_data' 
        AND policyname = 'Allow public access to financial data'
    ) THEN
        DROP POLICY "Allow public access to financial data" ON financial_data;
        RAISE NOTICE 'Dropped old financial_data policy';
    END IF;
    
    -- Create new policies only if they don't exist
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'financial_data' 
        AND policyname = 'Users can access their instance financial data'
    ) THEN
        CREATE POLICY "Users can access their instance financial data" ON financial_data
          FOR ALL USING (
            instance_id IN (
              SELECT id FROM user_netsuite_tokens 
              WHERE user_id = auth.uid()::uuid
            )
          );
        RAISE NOTICE 'Created instance financial data policy';
    ELSE
        RAISE NOTICE 'Instance financial data policy already exists';
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'financial_data' 
        AND policyname = 'Users can access their legacy financial data'
    ) THEN
        CREATE POLICY "Users can access their legacy financial data" ON financial_data
          FOR ALL USING (
            user_id = auth.uid()::text AND instance_id IS NULL
          );
        RAISE NOTICE 'Created legacy financial data policy';
    ELSE
        RAISE NOTICE 'Legacy financial data policy already exists';
    END IF;
END $$;

-- Step 4: Update RLS policy for user_netsuite_tokens
DO $$
BEGIN
    -- Drop existing policy if it exists
    IF EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'user_netsuite_tokens' 
        AND policyname = 'Users can only access their own NetSuite tokens'
    ) THEN
        DROP POLICY "Users can only access their own NetSuite tokens" ON user_netsuite_tokens;
        RAISE NOTICE 'Dropped old user_netsuite_tokens policy';
    END IF;
    
    -- Create new policy only if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'user_netsuite_tokens' 
        AND policyname = 'Users can only access their own NetSuite tokens'
    ) THEN
        CREATE POLICY "Users can only access their own NetSuite tokens" ON user_netsuite_tokens
          FOR ALL USING (user_id = auth.uid()::uuid);
        RAISE NOTICE 'Created new user_netsuite_tokens policy';
    ELSE
        RAISE NOTICE 'user_netsuite_tokens policy already exists';
    END IF;
END $$;

-- Step 5: Verify the changes
SELECT 
    tc.table_name,
    tc.constraint_name,
    tc.constraint_type,
    kcu.column_name
FROM 
    information_schema.table_constraints AS tc 
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
WHERE tc.table_name = 'user_netsuite_tokens'
ORDER BY tc.constraint_name, kcu.ordinal_position;

-- Check financial_data table structure
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'financial_data' 
ORDER BY ordinal_position; 