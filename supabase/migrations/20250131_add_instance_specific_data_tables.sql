-- Add instance-specific data storage tables
-- This allows data to be stored per NetSuite instance rather than per user

-- Table for instance-specific financial data
CREATE TABLE IF NOT EXISTS instance_financial_data (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  instance_id UUID NOT NULL REFERENCES user_netsuite_tokens(id) ON DELETE CASCADE,
  data_type VARCHAR(50) NOT NULL, -- 'accounts', 'classes', 'departments', 'locations', 'subsidiaries', etc.
  data JSONB NOT NULL,
  last_synced_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Ensure unique data per instance and type
  UNIQUE(instance_id, data_type)
);

-- Table for instance-specific data configuration
CREATE TABLE IF NOT EXISTS instance_data_config (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  instance_id UUID NOT NULL REFERENCES user_netsuite_tokens(id) ON DELETE CASCADE,
  config_type VARCHAR(50) NOT NULL, -- 'account_classification', 'data_sync_settings', 'display_preferences', etc.
  config_data JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Ensure unique config per instance and type
  UNIQUE(instance_id, config_type)
);

-- Table for instance-specific cached queries
CREATE TABLE IF NOT EXISTS instance_query_cache (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  instance_id UUID NOT NULL REFERENCES user_netsuite_tokens(id) ON DELETE CASCADE,
  query_hash VARCHAR(64) NOT NULL, -- SHA256 hash of query parameters
  query_type VARCHAR(50) NOT NULL, -- 'financial_data', 'account_data', etc.
  query_params JSONB NOT NULL,
  result_data JSONB NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Ensure unique cache entries per instance, query type, and hash
  UNIQUE(instance_id, query_type, query_hash)
);

-- RLS Policies for instance-specific data
ALTER TABLE instance_financial_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE instance_data_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE instance_query_cache ENABLE ROW LEVEL SECURITY;

-- Policy for instance_financial_data: Users can only access data for their instances
CREATE POLICY "Users can access their instance financial data" ON instance_financial_data
  FOR ALL USING (
    instance_id IN (
      SELECT id FROM user_netsuite_tokens 
      WHERE user_id = auth.uid()
    )
  );

-- Policy for instance_data_config: Users can only access config for their instances
CREATE POLICY "Users can access their instance data config" ON instance_data_config
  FOR ALL USING (
    instance_id IN (
      SELECT id FROM user_netsuite_tokens 
      WHERE user_id = auth.uid()
    )
  );

-- Policy for instance_query_cache: Users can only access cache for their instances
CREATE POLICY "Users can access their instance query cache" ON instance_query_cache
  FOR ALL USING (
    instance_id IN (
      SELECT id FROM user_netsuite_tokens 
      WHERE user_id = auth.uid()
    )
  );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_instance_financial_data_instance_type ON instance_financial_data(instance_id, data_type);
CREATE INDEX IF NOT EXISTS idx_instance_data_config_instance_type ON instance_data_config(instance_id, config_type);
CREATE INDEX IF NOT EXISTS idx_instance_query_cache_instance_type ON instance_query_cache(instance_id, query_type);
CREATE INDEX IF NOT EXISTS idx_instance_query_cache_expires ON instance_query_cache(expires_at);

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_instance_data_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_instance_financial_data_updated_at
  BEFORE UPDATE ON instance_financial_data
  FOR EACH ROW
  EXECUTE PROCEDURE update_instance_data_updated_at();

CREATE TRIGGER update_instance_data_config_updated_at
  BEFORE UPDATE ON instance_data_config
  FOR EACH ROW
  EXECUTE PROCEDURE update_instance_data_updated_at();

-- Create function to clean up expired cache entries
CREATE OR REPLACE FUNCTION cleanup_expired_cache()
RETURNS void AS $$
BEGIN
  DELETE FROM instance_query_cache WHERE expires_at < NOW();
END;
$$ language 'plpgsql';

-- Create a scheduled job to clean up expired cache (if using pg_cron)
-- SELECT cron.schedule('cleanup-expired-cache', '0 2 * * *', 'SELECT cleanup_expired_cache();'); 