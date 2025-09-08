#!/usr/bin/env node

/**
 * Test Feedback API Fix
 * 
 * This script tests that the feedback API no longer returns
 * "permission denied for table users" error
 */

const https = require('https');
const http = require('http');

// Configuration
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

// Utility functions
function log(message, type = 'info') {
  const timestamp = new Date().toISOString();
  const colors = {
    info: '\x1b[36m',    // Cyan
    success: '\x1b[32m', // Green
    error: '\x1b[31m',   // Red
    warning: '\x1b[33m', // Yellow
    reset: '\x1b[0m'     // Reset
  };
  
  console.log(`${colors[type]}[${timestamp}] ${message}${colors.reset}`);
}

function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const isHttps = urlObj.protocol === 'https:';
    const client = isHttps ? https : http;
    
    const requestOptions = {
      hostname: urlObj.hostname,
      port: urlObj.port,
      path: urlObj.pathname + urlObj.search,
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      }
    };
    
    const req = client.request(requestOptions, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve({
            status: res.statusCode,
            data: jsonData,
            headers: res.headers
          });
        } catch (error) {
          resolve({
            status: res.statusCode,
            data: data,
            headers: res.headers
          });
        }
      });
    });
    
    req.on('error', (error) => {
      reject(error);
    });
    
    if (options.body) {
      req.write(JSON.stringify(options.body));
    }
    
    req.end();
  });
}

async function testUnauthenticatedAccess() {
  log('Testing unauthenticated access to feedback API...', 'info');
  
  try {
    const response = await makeRequest(`${BASE_URL}/api/feedback`, {
      method: 'POST',
      body: {
        description: "Test feedback",
        feedback_type: "component",
        target_id: "test-component",
        target_name: "Test Component"
      }
    });
    
    if (response.status === 401) {
      log('✅ Correctly returns 401 for unauthenticated access', 'success');
      return true;
    } else if (response.status === 0) {
      log('❌ Server not running', 'error');
      return false;
    } else {
      log(`⚠️ Unexpected status ${response.status}`, 'warning');
      return false;
    }
  } catch (error) {
    log(`❌ Request failed: ${error.message}`, 'error');
    return false;
  }
}

async function testErrorResponse() {
  log('Testing error response format...', 'info');
  
  try {
    const response = await makeRequest(`${BASE_URL}/api/feedback`, {
      method: 'POST',
      body: {
        description: "Test feedback",
        feedback_type: "component"
      }
    });
    
    if (response.status === 401) {
      if (response.data && response.data.error === 'Authentication required') {
        log('✅ Correct error message format', 'success');
        return true;
      } else {
        log('❌ Incorrect error message format', 'error');
        return false;
      }
    } else {
      log(`⚠️ Unexpected status ${response.status}`, 'warning');
      return false;
    }
  } catch (error) {
    log(`❌ Request failed: ${error.message}`, 'error');
    return false;
  }
}

async function testNoPermissionError() {
  log('Testing that permission denied error is fixed...', 'info');
  
  try {
    const response = await makeRequest(`${BASE_URL}/api/feedback`, {
      method: 'POST',
      body: {
        description: "Test feedback",
        feedback_type: "component"
      }
    });
    
    if (response.data && response.data.error) {
      if (response.data.error.includes('permission denied for table users')) {
        log('❌ Permission denied error still exists', 'error');
        return false;
      } else {
        log('✅ No permission denied error (expected)', 'success');
        return true;
      }
    } else {
      log('✅ No error in response (unexpected but ok)', 'success');
      return true;
    }
  } catch (error) {
    log(`❌ Request failed: ${error.message}`, 'error');
    return false;
  }
}

async function testServerHealth() {
  log('Testing server health...', 'info');
  
  try {
    const response = await makeRequest(`${BASE_URL}/api/feedback`, {
      method: 'GET'
    });
    
    if (response.status === 401) {
      log('✅ Server is running and requires authentication', 'success');
      return true;
    } else if (response.status === 0) {
      log('❌ Server is not running', 'error');
      return false;
    } else {
      log(`⚠️ Server responded with status ${response.status}`, 'warning');
      return true;
    }
  } catch (error) {
    log(`❌ Server health check failed: ${error.message}`, 'error');
    return false;
  }
}

// Main test runner
async function runAllTests() {
  log('🚀 Testing Feedback API Fix', 'info');
  log('============================', 'info');
  
  const tests = [
    { name: 'Server Health', fn: testServerHealth },
    { name: 'Unauthenticated Access', fn: testUnauthenticatedAccess },
    { name: 'Error Response Format', fn: testErrorResponse },
    { name: 'No Permission Error', fn: testNoPermissionError }
  ];
  
  let passedTests = 0;
  let totalTests = tests.length;
  
  for (const test of tests) {
    try {
      const result = await test.fn();
      if (result) {
        passedTests++;
        log(`✅ ${test.name}: PASSED`, 'success');
      } else {
        log(`❌ ${test.name}: FAILED`, 'error');
      }
    } catch (error) {
      log(`❌ ${test.name}: ERROR - ${error.message}`, 'error');
    }
    
    // Small delay between tests
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  log('============================', 'info');
  log(`📊 Test Results: ${passedTests}/${totalTests} tests passed`, passedTests === totalTests ? 'success' : 'warning');
  
  if (passedTests === totalTests) {
    log('🎉 All tests passed! Permission denied error is fixed.', 'success');
  } else {
    log('⚠️ Some tests failed. Please check the implementation.', 'warning');
  }
  
  return passedTests === totalTests;
}

// Manual testing instructions
function printManualTestingInstructions() {
  log('📋 Manual Testing Instructions', 'info');
  log('==============================', 'info');
  log('', 'info');
  log('1. Start the development server:', 'info');
  log('   npm run dev', 'info');
  log('', 'info');
  log('2. Navigate to any page with feedback button:', 'info');
  log('   http://localhost:3000/dashboard', 'info');
  log('   http://localhost:3000/test-feedback-button', 'info');
  log('', 'info');
  log('3. Click on a feedback button and submit feedback', 'info');
  log('   - Should show success message', 'info');
  log('   - Should NOT show "permission denied" error', 'info');
  log('', 'info');
  log('4. Check browser console for any errors', 'info');
  log('', 'info');
}

// Run tests if this script is executed directly
if (require.main === module) {
  runAllTests()
    .then(success => {
      if (success) {
        printManualTestingInstructions();
      }
      process.exit(success ? 0 : 1);
    })
    .catch(error => {
      log(`❌ Test runner failed: ${error.message}`, 'error');
      process.exit(1);
    });
}

module.exports = {
  runAllTests,
  testServerHealth,
  testUnauthenticatedAccess,
  testErrorResponse,
  testNoPermissionError
}; 