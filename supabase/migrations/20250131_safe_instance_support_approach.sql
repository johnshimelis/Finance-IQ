-- Safe non-destructive approach to enable instance support
-- This approach uses separate tables and views instead of modifying existing tables

-- Step 1: Create a view for user_netsuite_tokens that supports multiple instances
-- This keeps the original table intact but provides instance-aware access
CREATE OR REPLACE VIEW user_netsuite_instances AS
SELECT 
    id,
    user_id,
    netsuite_company,
    netsuite_role,
    netsuite_entity,
    created_at,
    updated_at,
    ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at DESC) as instance_order
FROM user_netsuite_tokens
WHERE user_id IS NOT NULL;

-- Step 2: Create a view for financial_data that supports instance-aware queries
-- This keeps the original table intact but provides instance-aware access
CREATE OR REPLACE VIEW financial_data_with_instances AS
SELECT 
    fd.id,
    fd.user_id,
    fd.company_name,
    fd.date_range,
    fd.start_date,
    fd.end_date,
    fd.last_updated,
    fd.financial_data,
    fd.accounts,
    COALESCE(fd.instance_id, unt.id) as instance_id,
    unt.netsuite_company,
    unt.netsuite_role,
    unt.netsuite_entity
FROM financial_data fd
LEFT JOIN user_netsuite_tokens unt ON fd.user_id::uuid = unt.user_id
WHERE fd.user_id IS NOT NULL;

-- Step 3: Create a function to get the primary instance for a user
CREATE OR REPLACE FUNCTION get_primary_instance(user_uuid UUID)
RETURNS UUID AS $$
DECLARE
    primary_instance_id UUID;
BEGIN
    SELECT id INTO primary_instance_id
    FROM user_netsuite_tokens
    WHERE user_id = user_uuid
    ORDER BY created_at DESC
    LIMIT 1;
    
    RETURN primary_instance_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 4: Create a function to get financial data for a specific instance
CREATE OR REPLACE FUNCTION get_financial_data_for_instance(user_uuid UUID, instance_uuid UUID DEFAULT NULL)
RETURNS TABLE (
    id UUID,
    user_id UUID,
    company_name TEXT,
    date_range TEXT,
    start_date TEXT,
    end_date TEXT,
    last_updated TEXT,
    financial_data JSONB,
    accounts JSONB,
    instance_id UUID
) AS $$
BEGIN
    -- If no instance specified, use primary instance
    IF instance_uuid IS NULL THEN
        instance_uuid := get_primary_instance(user_uuid);
    END IF;
    
    RETURN QUERY
    SELECT 
        fd.id,
        fd.user_id::uuid,
        fd.company_name,
        fd.date_range,
        fd.start_date,
        fd.end_date,
        fd.last_updated,
        fd.financial_data,
        fd.accounts,
        COALESCE(fd.instance_id, instance_uuid) as instance_id
    FROM financial_data fd
    WHERE fd.user_id::uuid = user_uuid
    AND (instance_uuid IS NULL OR fd.instance_id = instance_uuid OR fd.instance_id IS NULL);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 5: Create RLS policies for the views
-- Enable RLS on the views
ALTER VIEW user_netsuite_instances SET (security_invoker = true);
ALTER VIEW financial_data_with_instances SET (security_invoker = true);

-- Step 6: Create a function to upsert financial data with instance awareness
CREATE OR REPLACE FUNCTION upsert_financial_data_with_instance(
    p_user_id UUID,
    p_company_name TEXT,
    p_date_range TEXT,
    p_start_date TEXT,
    p_end_date TEXT,
    p_last_updated TEXT,
    p_financial_data JSONB,
    p_accounts JSONB DEFAULT NULL,
    p_instance_id UUID DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
    existing_id UUID;
    result_id UUID;
BEGIN
    -- If no instance specified, use primary instance
    IF p_instance_id IS NULL THEN
        p_instance_id := get_primary_instance(p_user_id);
    END IF;
    
    -- Check if data exists for this user
    SELECT id INTO existing_id
    FROM financial_data
    WHERE user_id::uuid = p_user_id;
    
    IF existing_id IS NOT NULL THEN
        -- Update existing record
        UPDATE financial_data SET
            company_name = p_company_name,
            date_range = p_date_range,
            start_date = p_start_date,
            end_date = p_end_date,
            last_updated = p_last_updated,
            financial_data = p_financial_data,
            accounts = p_accounts,
            instance_id = p_instance_id
        WHERE id = existing_id;
        
        result_id := existing_id;
    ELSE
        -- Insert new record
        INSERT INTO financial_data (
            user_id,
            company_name,
            date_range,
            start_date,
            end_date,
            last_updated,
            financial_data,
            accounts,
            instance_id
        ) VALUES (
            p_user_id::text,
            p_company_name,
            p_date_range,
            p_start_date,
            p_end_date,
            p_last_updated,
            p_financial_data,
            p_accounts,
            p_instance_id
        ) RETURNING id INTO result_id;
    END IF;
    
    RETURN result_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 7: Create a function to delete financial data for a specific instance
CREATE OR REPLACE FUNCTION delete_financial_data_for_instance(
    p_user_id UUID,
    p_instance_id UUID DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    -- If no instance specified, delete all data for user
    IF p_instance_id IS NULL THEN
        DELETE FROM financial_data
        WHERE user_id::uuid = p_user_id;
        
        GET DIAGNOSTICS deleted_count = ROW_COUNT;
    ELSE
        -- Delete data for the specific instance
        DELETE FROM financial_data
        WHERE user_id::uuid = p_user_id
        AND instance_id = p_instance_id;
        
        GET DIAGNOSTICS deleted_count = ROW_COUNT;
    END IF;
    
    RETURN deleted_count > 0;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 8: Grant permissions
GRANT SELECT ON user_netsuite_instances TO authenticated;
GRANT SELECT ON financial_data_with_instances TO authenticated;
GRANT EXECUTE ON FUNCTION get_primary_instance(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_financial_data_for_instance(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION upsert_financial_data_with_instance(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, JSONB, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION delete_financial_data_for_instance(UUID, UUID) TO authenticated;

-- Step 9: Verify the setup
SELECT 'Views created successfully' as status;

-- Show the structure of our new views
SELECT 
    table_name,
    column_name,
    data_type
FROM information_schema.columns 
WHERE table_name IN ('user_netsuite_instances', 'financial_data_with_instances')
ORDER BY table_name, ordinal_position; 