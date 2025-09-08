// Test script for feedback API functionality
// Run this after setting up the database migration

const BASE_URL = 'http://localhost:3000';

async function testFeedbackAPI() {
  console.log('🧪 Testing Feedback API...\n');

  // Test 1: Create feedback (requires authentication)
  console.log('1. Testing POST /api/feedback (requires auth)');
  try {
    const response = await fetch(`${BASE_URL}/api/feedback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        description: 'Test feedback from API',
        feedback_type: 'component',
        target_id: 'test-component',
        target_name: 'Test Component'
      })
    });
    
    const result = await response.json();
    console.log('Response:', result);
    console.log('Status:', response.status);
  } catch (error) {
    console.error('Error:', error.message);
  }

  // Test 2: Get feedback (requires authentication)
  console.log('\n2. Testing GET /api/feedback (requires auth)');
  try {
    const response = await fetch(`${BASE_URL}/api/feedback`);
    const result = await response.json();
    console.log('Response:', result);
    console.log('Status:', response.status);
  } catch (error) {
    console.error('Error:', error.message);
  }

  console.log('\n✅ Test completed. Check console for results.');
  console.log('Note: These tests will fail without authentication.');
  console.log('To test properly, you need to be logged in to the application.');
}

// Run the test
testFeedbackAPI(); 