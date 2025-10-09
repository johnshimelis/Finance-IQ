-- Fix RLS policies for board_edit_requests table
-- The current policies are too restrictive and preventing inserts

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view their own edit requests" ON board_edit_requests;
DROP POLICY IF EXISTS "Board owners can view requests for their boards" ON board_edit_requests;
DROP POLICY IF EXISTS "Users can create edit requests for viewable boards" ON board_edit_requests;
DROP POLICY IF EXISTS "Board owners can update request status" ON board_edit_requests;

-- Create more permissive policies

-- Users can view their own requests
CREATE POLICY "Users can view their own edit requests" ON board_edit_requests
  FOR SELECT USING (auth.uid() = requester_user_id);

-- Board owners can view requests for their boards
CREATE POLICY "Board owners can view requests for their boards" ON board_edit_requests
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM saved_boards 
      WHERE id = board_id AND user_id = auth.uid()
    )
  );

-- Users can create requests (more permissive - just check if user is authenticated)
CREATE POLICY "Authenticated users can create edit requests" ON board_edit_requests
  FOR INSERT WITH CHECK (auth.uid() = requester_user_id);

-- Board owners can update request status
CREATE POLICY "Board owners can update request status" ON board_edit_requests
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM saved_boards 
      WHERE id = board_id AND user_id = auth.uid()
    )
  );

-- Board owners can delete requests for their boards
CREATE POLICY "Board owners can delete requests for their boards" ON board_edit_requests
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM saved_boards 
      WHERE id = board_id AND user_id = auth.uid()
    )
  );

-- Add comment
COMMENT ON TABLE board_edit_requests IS 'Stores requests from users who want edit access to boards they can view';
