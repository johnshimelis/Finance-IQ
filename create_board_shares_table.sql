-- Create board_shares table for board sharing functionality
-- This table manages permissions and invitations for shared boards

CREATE TABLE IF NOT EXISTS public.board_shares (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  board_id UUID NOT NULL,
  shared_by_user_id UUID NOT NULL,
  shared_with_user_id UUID NULL,
  shared_with_email TEXT NULL,
  
  -- Permissions
  can_view BOOLEAN NOT NULL DEFAULT true,
  can_edit BOOLEAN NOT NULL DEFAULT false,
  can_duplicate BOOLEAN NOT NULL DEFAULT true,
  
  -- Share settings
  share_token TEXT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NULL,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT now(),
  accessed_at TIMESTAMP WITH TIME ZONE NULL,
  
  -- Constraints
  CONSTRAINT board_shares_pkey PRIMARY KEY (id),
  CONSTRAINT board_shares_share_token_key UNIQUE (share_token),
  CONSTRAINT board_shares_board_id_fkey FOREIGN KEY (board_id) REFERENCES public.saved_boards(id) ON DELETE CASCADE,
  CONSTRAINT board_shares_shared_by_user_id_fkey FOREIGN KEY (shared_by_user_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT board_shares_shared_with_user_id_fkey FOREIGN KEY (shared_with_user_id) REFERENCES auth.users(id) ON DELETE CASCADE
) TABLESPACE pg_default;

-- Create indexes for board_shares
CREATE INDEX IF NOT EXISTS idx_board_shares_board_id ON public.board_shares USING btree (board_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_board_shares_shared_by_user_id ON public.board_shares USING btree (shared_by_user_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_board_shares_shared_with_user_id ON public.board_shares USING btree (shared_with_user_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_board_shares_shared_with_email ON public.board_shares USING btree (shared_with_email) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_board_shares_share_token ON public.board_shares USING btree (share_token) TABLESPACE pg_default;

-- Enable Row Level Security for board_shares
ALTER TABLE public.board_shares ENABLE ROW LEVEL SECURITY;

-- RLS Policies for board_shares

-- Users can view shares they created
CREATE POLICY "Users can view shares they created" ON public.board_shares
  FOR SELECT USING (auth.uid() = shared_by_user_id);

-- Users can view shares shared with them (by user ID or email)
CREATE POLICY "Users can view shares shared with them" ON public.board_shares
  FOR SELECT USING (
    auth.uid() = shared_with_user_id OR 
    (shared_with_email IS NOT NULL AND shared_with_email = auth.email())
  );

-- Users can create shares for boards they own
CREATE POLICY "Users can create shares for boards they own" ON public.board_shares
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.saved_boards 
      WHERE id = board_id AND user_id = auth.uid()
    )
  );

-- Users can update shares they created
CREATE POLICY "Users can update shares they created" ON public.board_shares
  FOR UPDATE USING (auth.uid() = shared_by_user_id);

-- Users can delete shares they created
CREATE POLICY "Users can delete shares they created" ON public.board_shares
  FOR DELETE USING (auth.uid() = shared_by_user_id);

-- Create trigger for board_shares (if the function doesn't exist, create it first)
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add comment to document the email field
COMMENT ON COLUMN public.board_shares.shared_with_email IS 'Email address for users who have been invited but may not have accounts yet';