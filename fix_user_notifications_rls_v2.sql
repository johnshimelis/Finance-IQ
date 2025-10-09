-- Complete fix for user_notifications RLS policies

-- First, disable RLS temporarily to clear any issues
ALTER TABLE user_notifications DISABLE ROW LEVEL SECURITY;

-- Drop ALL existing policies (if any)
DO $$ 
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'user_notifications') LOOP
        EXECUTE 'DROP POLICY IF EXISTS "' || r.policyname || '" ON user_notifications';
    END LOOP;
END $$;

-- Re-enable RLS
ALTER TABLE user_notifications ENABLE ROW LEVEL SECURITY;

-- Create new, permissive policies
CREATE POLICY "Users can view their own notifications" ON user_notifications
  FOR SELECT USING (auth.uid() = user_id);

-- Allow ANYONE to create notifications (for system calls)
CREATE POLICY "Anyone can create notifications" ON user_notifications
  FOR INSERT WITH CHECK (true);

-- Users can update their own notifications
CREATE POLICY "Users can update their own notifications" ON user_notifications
  FOR UPDATE USING (auth.uid() = user_id);

-- Users can delete their own notifications
CREATE POLICY "Users can delete their own notifications" ON user_notifications
  FOR DELETE USING (auth.uid() = user_id);

-- Verify the policies were created
SELECT 
    policyname,
    cmd,
    permissive,
    roles
FROM pg_policies 
WHERE tablename = 'user_notifications'
ORDER BY policyname;
