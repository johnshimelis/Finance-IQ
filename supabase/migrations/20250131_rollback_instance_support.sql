-- Rollback script to undo instance support changes
-- This safely removes the instance support without losing data

-- Step 1: Remove instance_id column from financial_data (if it exists)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'financial_data' 
        AND column_name = 'instance_id'
    ) THEN
        ALTER TABLE financial_data DROP COLUMN instance_id;
        RAISE NOTICE 'Removed instance_id column from financial_data';
    ELSE
        RAISE NOTICE 'instance_id column does not exist in financial_data, skipping';
    END IF;
END $$;

-- Step 2: Drop indexes if they exist
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_indexes 
        WHERE indexname = 'idx_financial_data_instance_id'
    ) THEN
        DROP INDEX idx_financial_data_instance_id;
        RAISE NOTICE 'Dropped idx_financial_data_instance_id index';
    ELSE
        RAISE NOTICE 'idx_financial_data_instance_id index does not exist, skipping';
    END IF;
END $$;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_indexes 
        WHERE indexname = 'idx_financial_data_user_instance'
    ) THEN
        DROP INDEX idx_financial_data_user_instance;
        RAISE NOTICE 'Dropped idx_financial_data_user_instance index';
    ELSE
        RAISE NOTICE 'idx_financial_data_user_instance index does not exist, skipping';
    END IF;
END $$;

-- Step 3: Restore original constraints on user_netsuite_tokens
DO $$
BEGIN
    -- Drop new constraints if they exist
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'user_netsuite_tokens_user_instance_unique' 
        AND table_name = 'user_netsuite_tokens'
    ) THEN
        ALTER TABLE user_netsuite_tokens DROP CONSTRAINT user_netsuite_tokens_user_instance_unique;
        RAISE NOTICE 'Dropped user_netsuite_tokens_user_instance_unique constraint';
    END IF;
    
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'user_netsuite_tokens_global_instance_unique' 
        AND table_name = 'user_netsuite_tokens'
    ) THEN
        ALTER TABLE user_netsuite_tokens DROP CONSTRAINT user_netsuite_tokens_global_instance_unique;
        RAISE NOTICE 'Dropped user_netsuite_tokens_global_instance_unique constraint';
    END IF;
    
    -- Add back the simple unique constraint
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'user_netsuite_tokens_user_id_key' 
        AND table_name = 'user_netsuite_tokens'
    ) THEN
        ALTER TABLE user_netsuite_tokens ADD CONSTRAINT user_netsuite_tokens_user_id_key UNIQUE (user_id);
        RAISE NOTICE 'Restored user_netsuite_tokens_user_id_key constraint';
    ELSE
        RAISE NOTICE 'user_netsuite_tokens_user_id_key constraint already exists';
    END IF;
END $$;

-- Step 4: Restore original RLS policies
DO $$
BEGIN
    -- Drop new policies if they exist
    IF EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'financial_data' 
        AND policyname = 'Users can access their instance financial data'
    ) THEN
        DROP POLICY "Users can access their instance financial data" ON financial_data;
        RAISE NOTICE 'Dropped instance financial data policy';
    END IF;
    
    IF EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'financial_data' 
        AND policyname = 'Users can access their legacy financial data'
    ) THEN
        DROP POLICY "Users can access their legacy financial data" ON financial_data;
        RAISE NOTICE 'Dropped legacy financial data policy';
    END IF;
    
    -- Restore original policy
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'financial_data' 
        AND policyname = 'Allow public access to financial data'
    ) THEN
        CREATE POLICY "Allow public access to financial data" ON financial_data
          FOR ALL USING (true);
        RAISE NOTICE 'Restored original financial_data policy';
    ELSE
        RAISE NOTICE 'Original financial_data policy already exists';
    END IF;
END $$;

-- Step 5: Verify rollback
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