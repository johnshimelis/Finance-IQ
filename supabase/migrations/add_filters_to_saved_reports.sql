-- Add filters column to saved_reports table
ALTER TABLE saved_reports 
ADD COLUMN filters JSONB DEFAULT '{}'::jsonb;

-- Create index on filters column for performance
CREATE INDEX idx_saved_reports_filters 
ON saved_reports USING gin (filters);

-- Add comment to explain the filters column structure
COMMENT ON COLUMN saved_reports.filters IS 'JSONB column storing report filters as { [filterId]: { id, type, selectedValues } }';
