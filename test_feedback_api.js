// Test feedback API with session authentication
const { createClient } = require('@supabase/supabase-js');

// Load environment variables from .env.local file
require('dotenv').config({ path: '.env.local' });

// Get Supabase URL and anon key from environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing Supabase URL or anon key in environment variables');
  process.exit(1);
}

// Create Supabase client with anon key (like the server client)
const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testFeedbackAPI() {
  try {
    console.log('Testing feedback API authentication...');
    
    // Test session-based authentication
    console.log('Testing session authentication...');
    
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError) {
      console.log('Session error:', sessionError);
    } else if (!session) {
      console.log('No active session found');
      console.log('This is expected if no user is logged in');
    } else {
      console.log('✅ Session found:', {
        userId: session.user.id,
        email: session.user.email,
        role: session.user.user_metadata?.role
      });
      
      // Test the feedback API endpoint
      console.log('\nTesting feedback submission...');
      
      const testFeedback = {
        description: 'Test feedback from API',
        feedback_type: 'page',
        target_id: '/test',
        target_name: 'Test Page'
      };
      
      // Simulate the API call
      const response = await fetch('http://localhost:3000/api/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Cookie': `sb-${supabaseUrl.split('//')[1].split('.')[0]}-auth-token=${session.access_token}`
        },
        body: JSON.stringify(testFeedback)
      });
      
      const result = await response.json();
      console.log('API Response:', result);
    }
    
  } catch (err) {
    console.error('Error testing feedback API:', err);
  }
}

testFeedbackAPI(); 