-- Complete SQL script to create board sharing functionality
-- Run this script in your Supabase SQL editor or database

-- Create table for saving dashboard boards
-- This allows users to save their custom board layouts with all elements and configurations

-- Create saved_boards table
CREATE TABLE IF NOT EXISTS saved_boards (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  instance_id TEXT, -- NetSuite instance ID if applicable
  
  -- Board metadata
  board_name TEXT NOT NULL,
  description TEXT,
  category TEXT DEFAULT 'dashboard', -- 'dashboard', 'executive', 'analysis', 'custom'
  
  -- Board configuration
  board_config JSONB NOT NULL DEFAULT '{}'::jsonb, -- Title, subtitle, theme, etc.
  elements JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of board element configurations
  layout_config JSONB NOT NULL DEFAULT '{}'::jsonb, -- Grid layout, responsive settings
  
  -- Financial period settings
  period_config JSONB NOT NULL DEFAULT '{}'::jsonb, -- viewMode, year, month, etc.
  
  -- Sharing and access
  is_public BOOLEAN DEFAULT FALSE,
  public_key TEXT UNIQUE, -- For public sharing links
  is_template BOOLEAN DEFAULT FALSE, -- Can be used as a template by others
  
  -- Metadata
  thumbnail_url TEXT, -- Preview image if generated
  tags TEXT[], -- Array of tags for categorization
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_accessed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_saved_boards_user_id ON saved_boards(user_id);
CREATE INDEX IF NOT EXISTS idx_saved_boards_instance_id ON saved_boards(instance_id);
CREATE INDEX IF NOT EXISTS idx_saved_boards_category ON saved_boards(category);
CREATE INDEX IF NOT EXISTS idx_saved_boards_is_public ON saved_boards(is_public);
CREATE INDEX IF NOT EXISTS idx_saved_boards_public_key ON saved_boards(public_key);
CREATE INDEX IF NOT EXISTS idx_saved_boards_is_template ON saved_boards(is_template);
CREATE INDEX IF NOT EXISTS idx_saved_boards_created_at ON saved_boards(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_saved_boards_updated_at ON saved_boards(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_saved_boards_last_accessed_at ON saved_boards(last_accessed_at DESC);

-- Create GIN index for JSONB columns for better search performance
CREATE INDEX IF NOT EXISTS idx_saved_boards_elements_gin ON saved_boards USING GIN (elements);
CREATE INDEX IF NOT EXISTS idx_saved_boards_config_gin ON saved_boards USING GIN (board_config);
CREATE INDEX IF NOT EXISTS idx_saved_boards_layout_gin ON saved_boards USING GIN (layout_config);
CREATE INDEX IF NOT EXISTS idx_saved_boards_period_gin ON saved_boards USING GIN (period_config);

-- Create full-text search index on board names and descriptions
CREATE INDEX IF NOT EXISTS idx_saved_boards_search ON saved_boards USING GIN (
  to_tsvector('english', board_name || ' ' || COALESCE(description, ''))
);

-- Enable Row Level Security
ALTER TABLE saved_boards ENABLE ROW LEVEL SECURITY;

-- RLS Policies for saved_boards

-- Users can view their own boards
CREATE POLICY "Users can view their own saved boards" ON saved_boards
  FOR SELECT USING (auth.uid() = user_id);

-- Users can view public boards and templates
CREATE POLICY "Users can view public boards and templates" ON saved_boards
  FOR SELECT USING (is_public = TRUE OR is_template = TRUE);

-- Users can insert their own boards
CREATE POLICY "Users can create their own saved boards" ON saved_boards
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own boards
CREATE POLICY "Users can update their own saved boards" ON saved_boards
  FOR UPDATE USING (auth.uid() = user_id);

-- Users can delete their own boards
CREATE POLICY "Users can delete their own saved boards" ON saved_boards
  FOR DELETE USING (auth.uid() = user_id);

-- Create table for board sharing (for collaborative features)
CREATE TABLE IF NOT EXISTS board_shares (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  board_id UUID NOT NULL REFERENCES saved_boards(id) ON DELETE CASCADE,
  shared_by_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shared_with_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE, -- NULL means public link
  shared_with_email TEXT, -- Email address for users who have been invited but may not have accounts yet
  
  -- Permissions
  can_view BOOLEAN DEFAULT TRUE,
  can_edit BOOLEAN DEFAULT FALSE,
  can_duplicate BOOLEAN DEFAULT TRUE,
  
  -- Share settings
  share_token TEXT UNIQUE, -- For restricted sharing links
  expires_at TIMESTAMP WITH TIME ZONE, -- Optional expiration
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  accessed_at TIMESTAMP WITH TIME ZONE -- Last time this share was accessed
);

-- Create indexes for board_shares
CREATE INDEX IF NOT EXISTS idx_board_shares_board_id ON board_shares(board_id);
CREATE INDEX IF NOT EXISTS idx_board_shares_shared_by_user_id ON board_shares(shared_by_user_id);
CREATE INDEX IF NOT EXISTS idx_board_shares_shared_with_user_id ON board_shares(shared_with_user_id);
CREATE INDEX IF NOT EXISTS idx_board_shares_shared_with_email ON board_shares(shared_with_email);
CREATE INDEX IF NOT EXISTS idx_board_shares_share_token ON board_shares(share_token);

-- Enable Row Level Security for board_shares
ALTER TABLE board_shares ENABLE ROW LEVEL SECURITY;

-- RLS Policies for board_shares

-- Users can view shares they created
CREATE POLICY "Users can view shares they created" ON board_shares
  FOR SELECT USING (auth.uid() = shared_by_user_id);

-- Users can view shares shared with them (by user ID or email)
CREATE POLICY "Users can view shares shared with them" ON board_shares
  FOR SELECT USING (
    auth.uid() = shared_with_user_id OR 
    (shared_with_email IS NOT NULL AND shared_with_email = auth.email())
  );

-- Users can create shares for boards they own
CREATE POLICY "Users can create shares for boards they own" ON board_shares
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM saved_boards 
      WHERE id = board_id AND user_id = auth.uid()
    )
  );

-- Users can update shares they created
CREATE POLICY "Users can update shares they created" ON board_shares
  FOR UPDATE USING (auth.uid() = shared_by_user_id);

-- Users can delete shares they created
CREATE POLICY "Users can delete shares they created" ON board_shares
  FOR DELETE USING (auth.uid() = shared_by_user_id);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for saved_boards
CREATE TRIGGER update_saved_boards_updated_at 
    BEFORE UPDATE ON saved_boards 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Create trigger for board_shares
CREATE TRIGGER update_board_shares_updated_at 
    BEFORE UPDATE ON board_shares 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Add comment to document the email field
COMMENT ON COLUMN board_shares.shared_with_email IS 'Email address for users who have been invited but may not have accounts yet';