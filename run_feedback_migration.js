// Script to test feedback table access
const { createClient } = require('@supabase/supabase-js');

// Load environment variables from .env.local file
require('dotenv').config({ path: '.env.local' });

// Get Supabase URL and service key from environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase URL or service role key in environment variables');
  console.log('Supabase URL:', supabaseUrl ? 'Set' : 'Missing');
  console.log('Service Key:', supabaseServiceKey ? 'Set' : 'Missing');
  process.exit(1);
}

// Create Supabase client with service role key for admin access
const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function testFeedbackTable() {
  try {
    console.log('Testing user_feedback table access...');
    
    // Try to access the user_feedback table
    const { data, error } = await supabase
      .from('user_feedback')
      .select('*')
      .limit(1);
      
    if (error) {
      console.log('Table access error:', error);
      console.log('\n📋 Manual Migration Required:');
      console.log('1. Go to your Supabase dashboard');
      console.log('2. Navigate to SQL Editor');
      console.log('3. Run the SQL from: supabase/migrations/20241201000000_create_user_feedback_tables.sql');
      console.log('4. This will create the user_feedback table with proper RLS policies');
    } else {
      console.log('✅ user_feedback table exists and is accessible');
      console.log('Sample data:', data);
    }
    
  } catch (err) {
    console.error('Error testing table:', err);
  }
}

testFeedbackTable(); 