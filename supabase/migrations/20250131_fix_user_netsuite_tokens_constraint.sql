-- Fix user_netsuite_tokens table to support multiple instances per user
-- This migration removes the unique constraint on user_id and adds proper constraints for multiple instances

DO $$ BEGIN
  -- Step 1: Drop the unique constraint on user_id if it exists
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

DO $$ BEGIN
  -- Step 2: Add unique constraint for user + company combination to prevent duplicate connections
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'user_netsuite_tokens_user_company_unique' 
    AND table_name = 'user_netsuite_tokens'
  ) THEN
    ALTER TABLE user_netsuite_tokens ADD CONSTRAINT user_netsuite_tokens_user_company_unique 
    UNIQUE (user_id, netsuite_company);
    RAISE NOTICE 'Added user_netsuite_tokens_user_company_unique constraint';
  ELSE
    RAISE NOTICE 'user_netsuite_tokens_user_company_unique constraint already exists';
  END IF;
END $$;

DO $$ BEGIN
  -- Step 3: Add unique constraint for user + entity combination as backup
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'user_netsuite_tokens_user_entity_unique' 
    AND table_name = 'user_netsuite_tokens'
  ) THEN
    ALTER TABLE user_netsuite_tokens ADD CONSTRAINT user_netsuite_tokens_user_entity_unique 
    UNIQUE (user_id, netsuite_entity);
    RAISE NOTICE 'Added user_netsuite_tokens_user_entity_unique constraint';
  ELSE
    RAISE NOTICE 'user_netsuite_tokens_user_entity_unique constraint already exists';
  END IF;
END $$;

-- Step 4: Update RLS policy to handle multiple instances
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'user_netsuite_tokens' 
    AND policyname = 'Users can only access their own NetSuite tokens'
  ) THEN
    DROP POLICY "Users can only access their own NetSuite tokens" ON user_netsuite_tokens;
    RAISE NOTICE 'Dropped old user_netsuite_tokens policy';
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'user_netsuite_tokens' 
    AND policyname = 'Users can only access their own NetSuite tokens'
  ) THEN
    CREATE POLICY "Users can only access their own NetSuite tokens" ON user_netsuite_tokens
    FOR ALL USING (auth.uid() = user_id);
    RAISE NOTICE 'Created new user_netsuite_tokens policy';
  ELSE
    RAISE NOTICE 'user_netsuite_tokens policy already exists';
  END IF;
END $$; 