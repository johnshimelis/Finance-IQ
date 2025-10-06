-- Create dedicated table for Tables page data
-- This stores NetSuite reference data (accounts, classes, departments, locations, subsidiaries)

CREATE TABLE IF NOT EXISTS tables_data (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  instance_id UUID NOT NULL REFERENCES user_netsuite_tokens(id) ON DELETE CASCADE,
  data_type VARCHAR(50) NOT NULL, -- 'accounts', 'classes', 'departments', 'locations', 'subsidiaries'
  data JSONB NOT NULL,
  last_synced_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Ensure unique data per instance and type
  UNIQUE(instance_id, data_type)
);

-- Enable Row Level Security
ALTER TABLE tables_data ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only access tables data for their instances
CREATE POLICY "Users can access their tables data" ON tables_data
  FOR ALL USING (
    instance_id IN (
      SELECT id FROM user_netsuite_tokens 
      WHERE user_id = auth.uid()
    )
  );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_tables_data_instance_type ON tables_data(instance_id, data_type);
CREATE INDEX IF NOT EXISTS idx_tables_data_last_synced ON tables_data(last_synced_at);

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_tables_data_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for updated_at
CREATE TRIGGER update_tables_data_updated_at
  BEFORE UPDATE ON tables_data
  FOR EACH ROW
  EXECUTE PROCEDURE update_tables_data_updated_at();

-- Create function to upsert tables data
CREATE OR REPLACE FUNCTION upsert_tables_data(
  p_instance_id UUID,
  p_data_type VARCHAR(50),
  p_data JSONB
)
RETURNS UUID AS $$
DECLARE
  result_id UUID;
BEGIN
  INSERT INTO tables_data (instance_id, data_type, data, last_synced_at)
  VALUES (p_instance_id, p_data_type, p_data, NOW())
  ON CONFLICT (instance_id, data_type)
  DO UPDATE SET
    data = EXCLUDED.data,
    last_synced_at = NOW(),
    updated_at = NOW()
  RETURNING id INTO result_id;
  
  RETURN result_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to get tables data for an instance
CREATE OR REPLACE FUNCTION get_tables_data_for_instance(p_instance_id UUID)
RETURNS TABLE (
  data_type VARCHAR(50),
  data JSONB,
  last_synced_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    td.data_type,
    td.data,
    td.last_synced_at
  FROM tables_data td
  WHERE td.instance_id = p_instance_id
  ORDER BY td.data_type;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to get specific table data
CREATE OR REPLACE FUNCTION get_table_data(
  p_instance_id UUID,
  p_data_type VARCHAR(50)
)
RETURNS TABLE (
  data JSONB,
  last_synced_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    td.data,
    td.last_synced_at
  FROM tables_data td
  WHERE td.instance_id = p_instance_id
  AND td.data_type = p_data_type;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to clear tables data for an instance
CREATE OR REPLACE FUNCTION clear_tables_data_for_instance(p_instance_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM tables_data WHERE instance_id = p_instance_id;
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count > 0;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant permissions
GRANT EXECUTE ON FUNCTION upsert_tables_data(UUID, VARCHAR(50), JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION get_tables_data_for_instance(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_table_data(UUID, VARCHAR(50)) TO authenticated;
GRANT EXECUTE ON FUNCTION clear_tables_data_for_instance(UUID) TO authenticated;



