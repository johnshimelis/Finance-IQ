-- Add color column to saved_reports table
ALTER TABLE saved_reports ADD COLUMN IF NOT EXISTS color TEXT;

-- Update existing reports with default colors based on their category
UPDATE saved_reports 
SET color = 
  CASE 
    WHEN category = 'standard' THEN 'bg-blue-50 border-blue-200'
    WHEN category = 'executive' THEN 'bg-purple-50 border-purple-200'
    WHEN category = 'analysis' THEN 'bg-indigo-50 border-indigo-200'
    ELSE 'bg-cyan-50 border-cyan-200'
  END
WHERE color IS NULL; 