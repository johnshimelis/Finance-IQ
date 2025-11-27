-- Check RLS policies for saved_boards table (no auth required)

-- 1. Check if RLS is enabled on saved_boards
SELECT 
  'RLS Status' as check_type,
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables 
WHERE tablename = 'saved_boards';

-- 2. Check all RLS policies on saved_boards
SELECT 
  'RLS Policies' as check_type,
  policyname,
  cmd as operation,
  qual as condition,
  with_check as insert_condition
FROM pg_policies 
WHERE tablename = 'saved_boards'
ORDER BY policyname;

-- 3. Check if there are any saved_boards records (this will work in SQL editor)
SELECT 
  'Data Count' as check_type,
  COUNT(*) as total_boards
FROM public.saved_boards;

-- 4. Check specific board by ID (this will work in SQL editor)
SELECT 
  'Specific Board' as check_type,
  id,
  board_name,
  user_id,
  is_public,
  public_key
FROM public.saved_boards 
WHERE id = '02617dc3-88e7-4c68-970e-bddb0ee6d0ad';