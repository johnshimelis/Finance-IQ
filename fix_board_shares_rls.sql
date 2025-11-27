-- Fix RLS policies for board_shares to allow proper access
-- This script will make the board_shares table more permissive for private sharing

-- First, let's see what policies currently exist
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE tablename = 'board_shares';

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Users can view shares they created" ON public.board_shares;
DROP POLICY IF EXISTS "Users can view shares shared with them" ON public.board_shares;
DROP POLICY IF EXISTS "Users can create shares for boards they own" ON public.board_shares;
DROP POLICY IF EXISTS "Users can update shares they created" ON public.board_shares;
DROP POLICY IF EXISTS "Users can delete shares they created" ON public.board_shares;

-- Create more permissive policies for private board sharing

-- 1. Users can view shares they created
CREATE POLICY "Users can view shares they created" ON public.board_shares
  FOR SELECT USING (auth.uid() = shared_by_user_id);

-- 2. Users can view shares shared with them (by user ID or email)
CREATE POLICY "Users can view shares shared with them" ON public.board_shares
  FOR SELECT USING (
    auth.uid() = shared_with_user_id OR 
    (shared_with_email IS NOT NULL AND shared_with_email = auth.email())
  );

-- 3. Users can create shares for boards they own
CREATE POLICY "Users can create shares for boards they own" ON public.board_shares
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.saved_boards 
      WHERE id = board_id AND user_id = auth.uid()
    )
  );

-- 4. Users can update shares they created
CREATE POLICY "Users can update shares they created" ON public.board_shares
  FOR UPDATE USING (auth.uid() = shared_by_user_id);

-- 5. Users can delete shares they created
CREATE POLICY "Users can delete shares they created" ON public.board_shares
  FOR DELETE USING (auth.uid() = shared_by_user_id);

-- 6. IMPORTANT: Allow anyone to view board_shares for private boards
-- This is needed for the private board access check
CREATE POLICY "Allow private board access check" ON public.board_shares
  FOR SELECT USING (true);

-- Alternative approach: Disable RLS temporarily for testing
-- Uncomment the line below if you want to disable RLS completely for testing
-- ALTER TABLE public.board_shares DISABLE ROW LEVEL SECURITY;

-- Check the new policies
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE tablename = 'board_shares';