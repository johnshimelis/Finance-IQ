-- Add updated_at column to board_shares table
ALTER TABLE board_shares ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Update the trigger to work with the new column
DROP TRIGGER IF EXISTS update_board_shares_updated_at ON board_shares;

CREATE TRIGGER update_board_shares_updated_at 
    BEFORE UPDATE ON board_shares 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();
