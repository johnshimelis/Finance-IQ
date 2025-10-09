-- FINAL FIX: Completely reset user_notifications RLS policies

-- Step 1: Disable RLS completely
ALTER TABLE user_notifications DISABLE ROW LEVEL SECURITY;

-- Step 2: Drop ALL existing policies (force drop)
DO $$ 
DECLARE
    r RECORD;
BEGIN
    FOR r IN (
        SELECT policyname 
        FROM pg_policies 
        WHERE tablename = 'user_notifications'
    ) LOOP
        EXECUTE 'DROP POLICY IF EXISTS "' || r.policyname || '" ON user_notifications CASCADE';
    END LOOP;
END $$;

-- Step 3: Verify no policies exist
SELECT 'Policies after cleanup:' as status;
SELECT policyname FROM pg_policies WHERE tablename = 'user_notifications';

-- Step 4: Re-enable RLS
ALTER TABLE user_notifications ENABLE ROW LEVEL SECURITY;

-- Step 5: Create completely permissive policies
CREATE POLICY "allow_all_select" ON user_notifications
  FOR SELECT USING (true);

CREATE POLICY "allow_all_insert" ON user_notifications
  FOR INSERT WITH CHECK (true);

CREATE POLICY "allow_all_update" ON user_notifications
  FOR UPDATE USING (true);

CREATE POLICY "allow_all_delete" ON user_notifications
  FOR DELETE USING (true);

-- Step 6: Verify policies were created
SELECT 'Final policies:' as status;
SELECT 
    policyname,
    cmd,
    permissive,
    roles
FROM pg_policies 
WHERE tablename = 'user_notifications'
ORDER BY policyname;
