-- Create user_notifications table for persistent notifications
CREATE TABLE IF NOT EXISTS user_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  type VARCHAR(20) NOT NULL CHECK (type IN ('info', 'success', 'warning', 'error')),
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  category VARCHAR(50) DEFAULT 'general',
  source VARCHAR(50) DEFAULT 'system',
  read BOOLEAN DEFAULT FALSE,
  action_url VARCHAR(500),
  action_label VARCHAR(100),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_notifications_user_id ON user_notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_user_notifications_read ON user_notifications(read);
CREATE INDEX IF NOT EXISTS idx_user_notifications_created_at ON user_notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_notifications_category ON user_notifications(category);
CREATE INDEX IF NOT EXISTS idx_user_notifications_source ON user_notifications(source);

-- Enable Row Level Security
ALTER TABLE user_notifications ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own notifications" ON user_notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can create notifications" ON user_notifications
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can update their own notifications" ON user_notifications
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own notifications" ON user_notifications
  FOR DELETE USING (auth.uid() = user_id);

-- Add comment
COMMENT ON TABLE user_notifications IS 'Stores persistent notifications for users across sessions';
COMMENT ON COLUMN user_notifications.type IS 'Notification type: info, success, warning, error';
COMMENT ON COLUMN user_notifications.category IS 'Notification category for filtering: board_access, system, netsuite, etc.';
COMMENT ON COLUMN user_notifications.source IS 'Source of notification: board_edit_request, system, etc.';
COMMENT ON COLUMN user_notifications.metadata IS 'Additional data like board_id, request_id, etc.';
COMMENT ON COLUMN user_notifications.action_url IS 'URL to navigate to when notification is clicked';
COMMENT ON COLUMN user_notifications.action_label IS 'Label for action button in notification';
