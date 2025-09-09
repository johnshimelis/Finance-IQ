// Test feedback API with authentication simulation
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

// Create Supabase client with anon key
const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testFeedbackWithAuth() {
  try {
    console.log('Testing feedback API with authentication...');
    
    // First, let's try to sign in with a test user
    console.log('Attempting to sign in...');
    
    const { data: { user }, error: signInError } = await supabase.auth.signInWithPassword({
      email: 'test@example.com',
      password: 'testpassword123'
    });
    
    if (signInError) {
      console.log('Sign in failed (expected if no test user exists):', signInError.message);
      console.log('\n📋 To test the feedback API:');
      console.log('1. Go to http://localhost:3000/log-in');
      console.log('2. Sign in with your credentials');
      console.log('3. Then try the feedback button on any page');
      console.log('4. The API should now work without permission errors');
      return;
    }
    
    if (user) {
      console.log('✅ Successfully signed in:', user.email);
      
      // Test the feedback API
      console.log('\nTesting feedback submission...');
      
      const testFeedback = {
        description: 'Test feedback from authenticated user',
        feedback_type: 'page',
        target_id: '/test',
        target_name: 'Test Page'
      };
      
      // Get the session
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session) {
        console.log('Session found, testing API...');
        
        // Test the feedback API endpoint
        const response = await fetch('http://localhost:3000/api/feedback', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`
          },
          body: JSON.stringify(testFeedback)
        });
        
        const result = await response.json();
        console.log('API Response:', result);
        
        if (result.success) {
          console.log('✅ Feedback submitted successfully!');
        } else {
          console.log('❌ Feedback submission failed:', result.error);
        }
      }
    }
    
  } catch (err) {
    console.error('Error testing feedback with auth:', err);
  }
}

testFeedbackWithAuth(); 