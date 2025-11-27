-- Add shared_with_email field to board_shares table for email-based invitations
-- This allows sharing boards with users who don't have accounts yet

-- Add the shared_with_email column
ALTER TABLE board_shares 
ADD COLUMN IF NOT EXISTS shared_with_email TEXT;

-- Create index for the new email field
CREATE INDEX IF NOT EXISTS idx_board_shares_shared_with_email ON board_shares(shared_with_email);

-- Update the RLS policy to allow users to view shares shared with their email
-- First, drop the existing policy
DROP POLICY IF EXISTS "Users can view shares shared with them" ON board_shares;

-- Create updated policy that includes email matching
CREATE POLICY "Users can view shares shared with them" ON board_shares
  FOR SELECT USING (
    auth.uid() = shared_with_user_id OR 
    (shared_with_email IS NOT NULL AND shared_with_email = auth.email())
  );

-- Add a comment to document the new field
COMMENT ON COLUMN board_shares.shared_with_email IS 'Email address for users who have been invited but may not have accounts yet';