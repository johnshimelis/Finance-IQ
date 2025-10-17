-- Add columns column to saved_reports table
ALTER TABLE public.saved_reports
ADD COLUMN columns jsonb DEFAULT '{}'::jsonb;

-- Create a GIN index on the columns column for efficient querying
CREATE INDEX saved_reports_columns_idx ON public.saved_reports USING GIN (columns);
