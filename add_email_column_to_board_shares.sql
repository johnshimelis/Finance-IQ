-- Add shared_with_email column to existing board_shares table
-- This script safely adds the email field if it doesn't exist

-- Add the shared_with_email column if it doesn't exist
ALTER TABLE public.board_shares 
ADD COLUMN IF NOT EXISTS shared_with_email TEXT;

-- Create index for the new email field if it doesn't exist
CREATE INDEX IF NOT EXISTS idx_board_shares_shared_with_email ON public.board_shares USING btree (shared_with_email) TABLESPACE pg_default;

-- Update the RLS policy to allow users to view shares shared with their email
-- First, drop the existing policy if it exists
DROP POLICY IF EXISTS "Users can view shares shared with them" ON public.board_shares;

-- Create updated policy that includes email matching
CREATE POLICY "Users can view shares shared with them" ON public.board_shares
  FOR SELECT USING (
    auth.uid() = shared_with_user_id OR 
    (shared_with_email IS NOT NULL AND shared_with_email = auth.email())
  );

-- Add a comment to document the new field
COMMENT ON COLUMN public.board_shares.shared_with_email IS 'Email address for users who have been invited but may not have accounts yet';