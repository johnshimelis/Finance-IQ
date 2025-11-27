-- Add database-side JSONB filtering function for NLQ optimization
-- This allows filtering financial data at the database level instead of loading everything into memory

CREATE OR REPLACE FUNCTION filter_financial_data_jsonb(
  p_user_id TEXT,
  p_instance_id UUID,
  p_periods TEXT[] DEFAULT NULL,
  p_filters JSONB DEFAULT '{}'::JSONB
)
RETURNS JSONB AS $$
DECLARE
  result JSONB;
BEGIN
  -- Extract and filter JSONB data in one query
  SELECT jsonb_object_agg(period_key, filtered_items)
  INTO result
  FROM (
    SELECT 
      period_key::TEXT,
      jsonb_agg(item) as filtered_items
    FROM 
      financial_data fd
      CROSS JOIN jsonb_each(fd.financial_data) as periods(period_key, period_data)
      CROSS JOIN jsonb_array_elements(period_data) as item
    WHERE 
      fd.user_id = p_user_id
      AND (p_instance_id IS NULL OR fd.instance_id = p_instance_id)
      AND (p_periods IS NULL OR period_key::TEXT = ANY(p_periods))
      -- Dynamic filters for dimensions using simpler syntax
      AND (
        p_filters->'account_types' IS NULL 
        OR p_filters->'account_types' = 'null'::jsonb
        OR jsonb_typeof(p_filters->'account_types') = 'null'
        OR EXISTS (
          SELECT 1 FROM jsonb_array_elements_text(p_filters->'account_types') AS filter_val
          WHERE item->>'account_type' = filter_val
        )
      )
      AND (
        p_filters->'departments' IS NULL 
        OR p_filters->'departments' = 'null'::jsonb
        OR jsonb_typeof(p_filters->'departments') = 'null'
        OR EXISTS (
          SELECT 1 FROM jsonb_array_elements_text(p_filters->'departments') AS filter_val
          WHERE item->>'department_name' = filter_val
        )
      )
      AND (
        p_filters->'classes' IS NULL 
        OR p_filters->'classes' = 'null'::jsonb
        OR jsonb_typeof(p_filters->'classes') = 'null'
        OR EXISTS (
          SELECT 1 FROM jsonb_array_elements_text(p_filters->'classes') AS filter_val
          WHERE item->>'class_name' = filter_val
        )
      )
      AND (
        p_filters->'locations' IS NULL 
        OR p_filters->'locations' = 'null'::jsonb
        OR jsonb_typeof(p_filters->'locations') = 'null'
        OR EXISTS (
          SELECT 1 FROM jsonb_array_elements_text(p_filters->'locations') AS filter_val
          WHERE item->>'location_name' = filter_val
        )
      )
      AND (
        p_filters->'subsidiaries' IS NULL 
        OR p_filters->'subsidiaries' = 'null'::jsonb
        OR jsonb_typeof(p_filters->'subsidiaries') = 'null'
        OR EXISTS (
          SELECT 1 FROM jsonb_array_elements_text(p_filters->'subsidiaries') AS filter_val
          WHERE item->>'subsidiary_name' = filter_val
        )
      )
      AND (
        p_filters->'accounts' IS NULL 
        OR p_filters->'accounts' = 'null'::jsonb
        OR jsonb_typeof(p_filters->'accounts') = 'null'
        OR EXISTS (
          SELECT 1 FROM jsonb_array_elements_text(p_filters->'accounts') AS filter_val
          WHERE item->>'account_name' = filter_val
        )
      )
    GROUP BY period_key
  ) filtered;
  
  RETURN COALESCE(result, '{}'::JSONB);
END;
$$ LANGUAGE plpgsql STABLE;

-- Add GIN index for better JSONB query performance
CREATE INDEX IF NOT EXISTS idx_financial_data_jsonb_gin 
  ON financial_data USING GIN (financial_data);

-- Grant execute permission to authenticated and anonymous users
GRANT EXECUTE ON FUNCTION filter_financial_data_jsonb TO authenticated, anon;

-- Add comment for documentation
COMMENT ON FUNCTION filter_financial_data_jsonb IS 
  'Filters financial data JSONB at database level. Used for NLQ optimization to avoid loading large datasets into memory.';

