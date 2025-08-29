-- Check RLS policies for saved_boards table
-- This will help us identify why we can't read saved boards

-- 1. Check if RLS is enabled on saved_boards
SELECT 
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables 
WHERE tablename = 'saved_boards';

-- 2. Check all RLS policies on saved_boards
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
WHERE tablename = 'saved_boards'
ORDER BY policyname;

-- 3. Check if there are any saved_boards records (bypassing RLS)
-- This will show us if data exists but RLS is blocking access
SELECT 
  'Direct table access (bypassing RLS)' as test_name,
  COUNT(*) as total_boards,
  array_agg(id) as board_ids
FROM public.saved_boards;

-- 4. Check specific board by ID
SELECT 
  'Specific board lookup' as test_name,
  id,
  board_name,
  user_id,
  is_public,
  public_key
FROM public.saved_boards 
WHERE id = '02617dc3-88e7-4c68-970e-bddb0ee6d0ad';

-- 5. Check current user context
SELECT 
  'Current user context' as test_name,
  auth.uid() as current_user_id,
  auth.email() as current_user_email;