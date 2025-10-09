-- Add owner_email column to saved_boards table
-- This will store the board owner's email for email notifications

-- Add the column
ALTER TABLE saved_boards 
ADD COLUMN owner_email TEXT;

-- Add a comment to explain the column
COMMENT ON COLUMN saved_boards.owner_email IS 'Email address of the board owner for notifications';

-- Create an index for better query performance
CREATE INDEX IF NOT EXISTS idx_saved_boards_owner_email ON saved_boards(owner_email);

-- Update existing boards with their owner's email
-- This will populate the owner_email for existing boards
UPDATE saved_boards 
SET owner_email = (
  SELECT email 
  FROM auth.users 
  WHERE auth.users.id = saved_boards.user_id
)
WHERE owner_email IS NULL;
