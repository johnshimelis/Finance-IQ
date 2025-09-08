#!/usr/bin/env node

/**
 * Test Admin Client Access
 * 
 * This script tests if the admin client can access the user_feedback table
 */

// Load environment variables
require('dotenv').config({ path: '.env.local' });

const { createAdminClient } = require('./utils/supabase/admin');

async function testAdminClient() {
  console.log('🧪 Testing Admin Client Access...');
  
  try {
    const supabase = createAdminClient();
    
    // Test if we can access the user_feedback table
    const { data, error } = await supabase
      .from('user_feedback')
      .select('count')
      .limit(1);
    
    if (error) {
      console.log('❌ Admin client error:', error);
      return false;
    } else {
      console.log('✅ Admin client can access user_feedback table');
      return true;
    }
  } catch (error) {
    console.log('❌ Admin client test failed:', error.message);
    return false;
  }
}

async function testEnvironmentVariables() {
  console.log('🔧 Testing Environment Variables...');
  
  const requiredVars = [
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_ROLE_KEY'
  ];
  
  let allPresent = true;
  
  for (const varName of requiredVars) {
    const value = process.env[varName];
    if (value) {
      console.log(`✅ ${varName}: Present`);
    } else {
      console.log(`❌ ${varName}: Missing`);
      allPresent = false;
    }
  }
  
  return allPresent;
}

async function runTests() {
  console.log('🚀 Starting Admin Client Tests');
  console.log('==============================');
  
  const envTest = await testEnvironmentVariables();
  const adminTest = await testAdminClient();
  
  console.log('==============================');
  
  if (envTest && adminTest) {
    console.log('🎉 All tests passed! Admin client is working.');
  } else {
    console.log('⚠️ Some tests failed. Please check the configuration.');
  }
  
  return envTest && adminTest;
}

if (require.main === module) {
  runTests()
    .then(success => {
      process.exit(success ? 0 : 1);
    })
    .catch(error => {
      console.error('❌ Test runner failed:', error.message);
      process.exit(1);
    });
} 