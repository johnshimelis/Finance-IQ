// Test feedback submission
const { createClient } = require('@supabase/supabase-js');

// Load environment variables from .env.local file
require('dotenv').config({ path: '.env.local' });

// Get Supabase URL and service key from environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase URL or service role key in environment variables');
  process.exit(1);
}

// Create Supabase client with service role key for admin access
const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function testFeedbackSubmission() {
  try {
    console.log('Testing feedback submission...');
    
    // Test data with proper UUID
    const testFeedback = {
      user_id: 'c4e5e967-2ab7-4007-a748-081b6becaf0f', // Using the user ID from the logs
      description: 'Test feedback from script',
      feedback_type: 'page',
      target_id: '/test',
      target_name: 'Test Page',
      status: 'pending'
    };
    
    console.log('Attempting to insert test feedback...');
    
    const { data, error } = await supabase
      .from('user_feedback')
      .insert(testFeedback)
      .select()
      .single();
      
    if (error) {
      console.log('Insert error:', error);
      
      // Try to check if it's a permission issue
      if (error.code === '42501') {
        console.log('\n🔍 Permission Issue Detected:');
        console.log('The service role key might not have proper permissions.');
        console.log('Check your Supabase RLS policies for the user_feedback table.');
      }
    } else {
      console.log('✅ Test feedback inserted successfully:', data);
      
      // Clean up - delete the test feedback
      const { error: deleteError } = await supabase
        .from('user_feedback')
        .delete()
        .eq('id', data.id);
        
      if (deleteError) {
        console.log('Warning: Could not delete test feedback:', deleteError);
      } else {
        console.log('✅ Test feedback cleaned up');
      }
    }
    
  } catch (err) {
    console.error('Error testing feedback submission:', err);
  }
}

testFeedbackSubmission(); 