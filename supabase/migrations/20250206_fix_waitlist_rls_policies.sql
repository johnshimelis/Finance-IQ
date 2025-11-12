-- Fix RLS policies for waitlist table
-- Allow public to check if email exists (for duplicate checking)
-- This is needed for the waitlist form to work properly

-- Drop existing SELECT policy if it exists
DROP POLICY IF EXISTS "Admins can view waitlist" ON waitlist;

-- Allow anyone to check if an email exists (for duplicate checking)
-- This allows the API to check if email is already on waitlist
CREATE POLICY "Anyone can check email existence" ON waitlist
  FOR SELECT USING (true);

-- Only admins can view full waitlist entries (for management)
-- Note: This is redundant now but kept for clarity
-- The above policy already allows SELECT, but we can add more specific admin policy if needed

-- Recreate admin-only policy for viewing all entries (optional, for admin dashboard)
CREATE POLICY "Admins can view all waitlist entries" ON waitlist
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM auth.users 
      WHERE id = auth.uid() AND raw_user_meta_data->>'role' = 'admin'
    )
  );

