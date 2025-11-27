-- Debug script to check board sharing data and RLS issues
-- Replace 'b8a869f7-3ed0-4575-a80c-3f8172abf0f5' with your actual board ID

-- 1. Check if the board exists in saved_boards
SELECT 
  id,
  board_name,
  user_id,
  is_public,
  public_key,
  created_at
FROM public.saved_boards 
WHERE id = 'b8a869f7-3ed0-4575-a80c-3f8172abf0f5';

-- 2. Check all shares for this board (bypassing RLS)
SELECT 
  bs.id,
  bs.board_id,
  bs.shared_by_user_id,
  bs.shared_with_user_id,
  bs.shared_with_email,
  bs.can_view,
  bs.can_edit,
  bs.can_duplicate,
  bs.created_at,
  -- Get user emails for reference
  shared_by.email as shared_by_email,
  shared_with.email as shared_with_email_from_users
FROM public.board_shares bs
LEFT JOIN auth.users shared_by ON bs.shared_by_user_id = shared_by.id
LEFT JOIN auth.users shared_with ON bs.shared_with_user_id = shared_with.id
WHERE bs.board_id = 'b8a869f7-3ed0-4575-a80c-3f8172abf0f5';

-- 3. Check current user context (run this while logged in)
SELECT 
  auth.uid() as current_user_id,
  auth.email() as current_user_email;

-- 4. Test RLS policies by checking what the current user can see
-- (This will show what RLS allows the current user to see)
SELECT 
  bs.id,
  bs.board_id,
  bs.shared_by_user_id,
  bs.shared_with_user_id,
  bs.shared_with_email,
  bs.can_view,
  bs.can_edit,
  bs.can_duplicate
FROM public.board_shares bs
WHERE bs.board_id = 'b8a869f7-3ed0-4575-a80c-3f8172abf0f5';

-- 5. Check if there are any RLS policies on board_shares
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

-- 6. Check if RLS is enabled on board_shares
SELECT 
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables 
WHERE tablename = 'board_shares';

-- 7. Manual test: Try to insert a test record (this will help identify RLS issues)
-- WARNING: This will create a test record, you can delete it after testing
INSERT INTO public.board_shares (
  board_id,
  shared_by_user_id,
  shared_with_email,
  can_view,
  can_edit,
  can_duplicate
) VALUES (
  'b8a869f7-3ed0-4575-a80c-3f8172abf0f5',
  auth.uid(),
  'test@example.com',
  true,
  false,
  true
) RETURNING *;

-- 8. Delete the test record (run this after step 7)
-- DELETE FROM public.board_shares WHERE shared_with_email = 'test@example.com' AND board_id = 'b8a869f7-3ed0-4575-a80c-3f8172abf0f5';