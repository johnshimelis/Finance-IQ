-- Create table for saving financial reports
-- This allows users to save their custom reports with all blocks and configurations

-- Create saved_reports table
CREATE TABLE IF NOT EXISTS saved_reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Report metadata
  report_name TEXT NOT NULL,
  description TEXT,
  template_id TEXT, -- If created from a template
  category TEXT DEFAULT 'custom', -- 'standard', 'executive', 'analysis', 'custom'
  
  -- Report configuration
  report_config JSONB NOT NULL DEFAULT '{}'::jsonb, -- Title, subtitle, etc.
  blocks JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of block configurations
  
  -- Financial period settings
  period_config JSONB NOT NULL DEFAULT '{}'::jsonb, -- viewMode, year, month, etc.
  
  -- Sharing and access
  is_public BOOLEAN DEFAULT FALSE,
  is_template BOOLEAN DEFAULT FALSE, -- Can be used as a template by others
  
  -- Metadata
  thumbnail_url TEXT, -- Preview image if generated
  tags TEXT[], -- Array of tags for categorization
  estimated_time TEXT DEFAULT '5-10 minutes',
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_accessed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_saved_reports_user_id ON saved_reports(user_id);
CREATE INDEX IF NOT EXISTS idx_saved_reports_category ON saved_reports(category);
CREATE INDEX IF NOT EXISTS idx_saved_reports_is_public ON saved_reports(is_public);
CREATE INDEX IF NOT EXISTS idx_saved_reports_is_template ON saved_reports(is_template);
CREATE INDEX IF NOT EXISTS idx_saved_reports_created_at ON saved_reports(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_saved_reports_updated_at ON saved_reports(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_saved_reports_last_accessed_at ON saved_reports(last_accessed_at DESC);

-- Create GIN index for JSONB columns for better search performance
CREATE INDEX IF NOT EXISTS idx_saved_reports_blocks_gin ON saved_reports USING GIN (blocks);
CREATE INDEX IF NOT EXISTS idx_saved_reports_config_gin ON saved_reports USING GIN (report_config);
CREATE INDEX IF NOT EXISTS idx_saved_reports_period_gin ON saved_reports USING GIN (period_config);

-- Create full-text search index on report names and descriptions
CREATE INDEX IF NOT EXISTS idx_saved_reports_search ON saved_reports USING GIN (
  to_tsvector('english', report_name || ' ' || COALESCE(description, ''))
);

-- Enable Row Level Security
ALTER TABLE saved_reports ENABLE ROW LEVEL SECURITY;

-- RLS Policies for saved_reports

-- Users can view their own reports
CREATE POLICY "Users can view their own saved reports" ON saved_reports
  FOR SELECT USING (auth.uid() = user_id);

-- Users can view public reports and templates
CREATE POLICY "Users can view public reports and templates" ON saved_reports
  FOR SELECT USING (is_public = TRUE OR is_template = TRUE);

-- Users can insert their own reports
CREATE POLICY "Users can create their own saved reports" ON saved_reports
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own reports
CREATE POLICY "Users can update their own saved reports" ON saved_reports
  FOR UPDATE USING (auth.uid() = user_id);

-- Users can delete their own reports
CREATE POLICY "Users can delete their own saved reports" ON saved_reports
  FOR DELETE USING (auth.uid() = user_id);

-- Create table for report sharing (optional - for collaborative features)
CREATE TABLE IF NOT EXISTS report_shares (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  report_id UUID NOT NULL REFERENCES saved_reports(id) ON DELETE CASCADE,
  shared_by_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shared_with_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE, -- NULL means public link
  
  -- Permissions
  can_view BOOLEAN DEFAULT TRUE,
  can_edit BOOLEAN DEFAULT FALSE,
  can_duplicate BOOLEAN DEFAULT TRUE,
  
  -- Share settings
  share_token TEXT UNIQUE, -- For public sharing links
  expires_at TIMESTAMP WITH TIME ZONE, -- Optional expiration
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  accessed_at TIMESTAMP WITH TIME ZONE -- Last time this share was accessed
);

-- Indexes for report_shares
CREATE INDEX IF NOT EXISTS idx_report_shares_report_id ON report_shares(report_id);
CREATE INDEX IF NOT EXISTS idx_report_shares_shared_by ON report_shares(shared_by_user_id);
CREATE INDEX IF NOT EXISTS idx_report_shares_shared_with ON report_shares(shared_with_user_id);
CREATE INDEX IF NOT EXISTS idx_report_shares_share_token ON report_shares(share_token);
CREATE INDEX IF NOT EXISTS idx_report_shares_expires_at ON report_shares(expires_at);

-- Enable RLS for report_shares
ALTER TABLE report_shares ENABLE ROW LEVEL SECURITY;

-- RLS Policies for report_shares

-- Users can view shares they created or that are shared with them
CREATE POLICY "Users can view relevant report shares" ON report_shares
  FOR SELECT USING (
    auth.uid() = shared_by_user_id OR 
    auth.uid() = shared_with_user_id OR
    shared_with_user_id IS NULL -- Public shares
  );

-- Users can create shares for their own reports
CREATE POLICY "Users can create shares for their own reports" ON report_shares
  FOR INSERT WITH CHECK (
    auth.uid() = shared_by_user_id AND
    EXISTS (
      SELECT 1 FROM saved_reports 
      WHERE id = report_id AND user_id = auth.uid()
    )
  );

-- Users can update shares they created
CREATE POLICY "Users can update their own report shares" ON report_shares
  FOR UPDATE USING (auth.uid() = shared_by_user_id);

-- Users can delete shares they created
CREATE POLICY "Users can delete their own report shares" ON report_shares
  FOR DELETE USING (auth.uid() = shared_by_user_id);

-- Create table for tracking report usage analytics (optional)
CREATE TABLE IF NOT EXISTS report_analytics (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  report_id UUID NOT NULL REFERENCES saved_reports(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL, -- NULL for anonymous views
  
  -- Event tracking
  event_type TEXT NOT NULL, -- 'view', 'duplicate', 'download_pdf', 'edit', 'share'
  event_data JSONB DEFAULT '{}'::jsonb, -- Additional event metadata
  
  -- Context
  user_agent TEXT,
  ip_address INET,
  referrer TEXT,
  
  -- Timestamp
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for analytics
CREATE INDEX IF NOT EXISTS idx_report_analytics_report_id ON report_analytics(report_id);
CREATE INDEX IF NOT EXISTS idx_report_analytics_user_id ON report_analytics(user_id);
CREATE INDEX IF NOT EXISTS idx_report_analytics_event_type ON report_analytics(event_type);
CREATE INDEX IF NOT EXISTS idx_report_analytics_created_at ON report_analytics(created_at DESC);

-- Enable RLS for analytics (more permissive since it's for tracking)
ALTER TABLE report_analytics ENABLE ROW LEVEL SECURITY;

-- Allow users to view analytics for their own reports
CREATE POLICY "Users can view analytics for their own reports" ON report_analytics
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM saved_reports 
      WHERE id = report_id AND user_id = auth.uid()
    )
  );

-- Allow inserting analytics events (for tracking)
CREATE POLICY "Allow analytics event tracking" ON report_analytics
  FOR INSERT WITH CHECK (true);

-- Create functions for common operations

-- Function to update last_accessed_at when a report is viewed
CREATE OR REPLACE FUNCTION update_report_last_accessed()
RETURNS TRIGGER AS $$
BEGIN
  -- Only update if it's been more than 1 hour since last access
  IF OLD.last_accessed_at IS NULL OR OLD.last_accessed_at < NOW() - INTERVAL '1 hour' THEN
    NEW.last_accessed_at = NOW();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_saved_reports_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to generate share tokens
CREATE OR REPLACE FUNCTION generate_share_token()
RETURNS TEXT AS $$
BEGIN
  RETURN encode(gen_random_bytes(32), 'base64url');
END;
$$ LANGUAGE plpgsql;

-- Function to clean up expired shares
CREATE OR REPLACE FUNCTION cleanup_expired_shares()
RETURNS void AS $$
BEGIN
  DELETE FROM report_shares 
  WHERE expires_at IS NOT NULL AND expires_at < NOW();
END;
$$ LANGUAGE plpgsql;

-- Create triggers

-- Trigger to update updated_at timestamp
CREATE TRIGGER update_saved_reports_updated_at
  BEFORE UPDATE ON saved_reports
  FOR EACH ROW
  EXECUTE FUNCTION update_saved_reports_updated_at();

-- Trigger to update last_accessed_at (optional - only if you want to track access)
-- CREATE TRIGGER update_saved_reports_last_accessed
--   BEFORE UPDATE ON saved_reports
--   FOR EACH ROW
--   WHEN (OLD.* IS DISTINCT FROM NEW.*) -- Only when actual changes occur
--   EXECUTE FUNCTION update_report_last_accessed();

-- Create some helpful views

-- View for report statistics
CREATE OR REPLACE VIEW report_stats AS
SELECT 
  sr.id,
  sr.report_name,
  sr.user_id,
  sr.category,
  sr.is_public,
  sr.is_template,
  sr.created_at,
  sr.updated_at,
  sr.last_accessed_at,
  COALESCE(analytics.view_count, 0) as view_count,
  COALESCE(analytics.duplicate_count, 0) as duplicate_count,
  COALESCE(analytics.download_count, 0) as download_count,
  COALESCE(shares.share_count, 0) as share_count
FROM saved_reports sr
LEFT JOIN (
  SELECT 
    report_id,
    COUNT(*) FILTER (WHERE event_type = 'view') as view_count,
    COUNT(*) FILTER (WHERE event_type = 'duplicate') as duplicate_count,
    COUNT(*) FILTER (WHERE event_type = 'download_pdf') as download_count
  FROM report_analytics
  GROUP BY report_id
) analytics ON sr.id = analytics.report_id
LEFT JOIN (
  SELECT 
    report_id,
    COUNT(*) as share_count
  FROM report_shares
  GROUP BY report_id
) shares ON sr.id = shares.report_id;

-- Grant permissions for the view
ALTER VIEW report_stats OWNER TO postgres;

-- Add some helpful comments
COMMENT ON TABLE saved_reports IS 'Stores user-created financial reports with all configurations and blocks';
COMMENT ON TABLE report_shares IS 'Manages sharing permissions and public links for reports';
COMMENT ON TABLE report_analytics IS 'Tracks report usage analytics and events';

COMMENT ON COLUMN saved_reports.blocks IS 'JSONB array containing all report blocks with their configurations';
COMMENT ON COLUMN saved_reports.report_config IS 'JSONB object containing report title, subtitle, and other metadata';
COMMENT ON COLUMN saved_reports.period_config IS 'JSONB object containing financial period settings (viewMode, year, month, etc.)';
COMMENT ON COLUMN report_shares.share_token IS 'Unique token for public sharing links'; 