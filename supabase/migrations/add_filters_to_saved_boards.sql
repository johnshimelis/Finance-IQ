-- Add filters and columns columns to saved_boards table
-- This allows dashboards to support multiple filters like reports

-- Add filters column to saved_boards table
ALTER TABLE saved_boards 
ADD COLUMN filters JSONB DEFAULT '{}'::jsonb;

-- Add columns column to saved_boards table
ALTER TABLE saved_boards 
ADD COLUMN columns JSONB DEFAULT '{}'::jsonb;

-- Create indexes on filters and columns columns for performance
CREATE INDEX idx_saved_boards_filters 
ON saved_boards USING gin (filters);

CREATE INDEX idx_saved_boards_columns 
ON saved_boards USING gin (columns);

-- Add comments to explain the columns structure
COMMENT ON COLUMN saved_boards.filters IS 'JSONB column storing dashboard filters as { [filterId]: { id, type, selectedValues } }';
COMMENT ON COLUMN saved_boards.columns IS 'JSONB column storing dimension column configurations for tables';
