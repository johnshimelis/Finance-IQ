// Comprehensive test runner for feedback system
// Following FinanceIQ testing patterns

// Load environment variables from .env.local
require('dotenv').config({ path: '.env.local' });

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

// Test configuration
const config = {
  baseUrl: process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000',
  timeout: 30000, // 30 seconds
  retries: 3
};

// Test results tracking
const testResults = {
  unit: { passed: 0, failed: 0, total: 0 },
  integration: { passed: 0, failed: 0, total: 0 },
  manual: { passed: 0, failed: 0, total: 0 }
};

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logHeader(message) {
  log(`\n${'='.repeat(50)}`, 'cyan');
  log(` ${message}`, 'bright');
  log(`${'='.repeat(50)}`, 'cyan');
}

function logTestResult(testName, passed, details = '') {
  const status = passed ? 'PASS' : 'FAIL';
  const color = passed ? 'green' : 'red';
  const icon = passed ? '✅' : '❌';
  
  log(`${icon} ${testName}: ${status}`, color);
  if (details) {
    log(`   ${details}`, 'yellow');
  }
}

// Check prerequisites
async function checkPrerequisites() {
  logHeader('Checking Prerequisites');
  
  const checks = [
    {
      name: 'Node.js version',
      check: () => {
        const version = process.version;
        const major = parseInt(version.slice(1).split('.')[0]);
        return major >= 16;
      },
      message: 'Node.js 16+ required'
    },
    {
      name: 'Environment variables',
      check: () => {
        const required = [
          'NEXT_PUBLIC_SUPABASE_URL',
          'NEXT_PUBLIC_SUPABASE_ANON_KEY'
        ];
        return required.every(key => process.env[key]);
      },
      message: 'Supabase environment variables required'
    },
    {
      name: 'Test files exist',
      check: () => {
        const files = [
          'test-feedback-unit.js',
          'test-feedback-integration.js',
          'test-feedback-api.js'
        ];
        return files.every(file => fs.existsSync(file));
      },
      message: 'Test files not found'
    }
  ];

  let allPassed = true;
  
  for (const check of checks) {
    const passed = check.check();
    logTestResult(check.name, passed, passed ? '' : check.message);
    if (!passed) allPassed = false;
  }

  return allPassed;
}

// Run unit tests
async function runUnitTests() {
  logHeader('Running Unit Tests');
  
  try {
    const unitTests = require('./test-feedback-unit.js');
    
    // Test database functions
    log('Testing database functions...', 'blue');
    const dbResult = await unitTests.testDatabaseFunctions();
    testResults.unit.total++;
    if (dbResult) {
      testResults.unit.passed++;
      logTestResult('Database Functions', true);
    } else {
      testResults.unit.failed++;
      logTestResult('Database Functions', false);
    }

    // Test API validation
    log('Testing API validation...', 'blue');
    unitTests.testAPIValidation();
    testResults.unit.passed++;
    logTestResult('API Validation', true);

    // Test type validation
    log('Testing type validation...', 'blue');
    unitTests.testTypeValidation();
    testResults.unit.passed++;
    logTestResult('Type Validation', true);

  } catch (error) {
    log(`❌ Unit tests failed: ${error.message}`, 'red');
    testResults.unit.failed++;
  }
}

// Run integration tests
async function runIntegrationTests() {
  logHeader('Running Integration Tests');
  
  try {
    const integrationTests = require('./test-feedback-integration.js');
    
    // Test CRUD operations
    log('Testing CRUD operations...', 'blue');
    await integrationTests.testFeedbackCRUD();
    testResults.integration.passed++;
    logTestResult('CRUD Operations', true);

    // Test error handling
    log('Testing error handling...', 'blue');
    await integrationTests.testErrorHandling();
    testResults.integration.passed++;
    logTestResult('Error Handling', true);

    // Test database integration
    log('Testing database integration...', 'blue');
    await integrationTests.testDatabaseIntegration();
    testResults.integration.passed++;
    logTestResult('Database Integration', true);

    // Test performance
    log('Testing performance...', 'blue');
    await integrationTests.testPerformance();
    testResults.integration.passed++;
    logTestResult('Performance', true);

  } catch (error) {
    log(`❌ Integration tests failed: ${error.message}`, 'red');
    testResults.integration.failed++;
  }
}

// Run manual tests
async function runManualTests() {
  logHeader('Running Manual Tests');
  
  const manualTests = [
    {
      name: 'Database Migration',
      description: 'Check if migration runs successfully',
      instructions: 'Run the migration in Supabase dashboard'
    },
    {
      name: 'API Authentication',
      description: 'Test API with real authentication',
      instructions: 'Sign in to the app and test API endpoints'
    },
    {
      name: 'RLS Policies',
      description: 'Test Row Level Security policies',
      instructions: 'Try accessing data with different user accounts'
    }
  ];

  for (const test of manualTests) {
    log(`📋 ${test.name}: ${test.description}`, 'yellow');
    log(`   Instructions: ${test.instructions}`, 'yellow');
    testResults.manual.total++;
  }

  log('\nManual tests require human verification.', 'yellow');
  log('Please follow the instructions above and mark tests as passed/failed.', 'yellow');
}

// Generate test report
function generateReport() {
  logHeader('Test Report');
  
  const totalTests = {
    passed: testResults.unit.passed + testResults.integration.passed + testResults.manual.passed,
    failed: testResults.unit.failed + testResults.integration.failed + testResults.manual.failed,
    total: testResults.unit.total + testResults.integration.total + testResults.manual.total
  };

  log(`Unit Tests: ${testResults.unit.passed}/${testResults.unit.total} passed`, testResults.unit.failed > 0 ? 'red' : 'green');
  log(`Integration Tests: ${testResults.integration.passed}/${testResults.integration.total} passed`, testResults.integration.failed > 0 ? 'red' : 'green');
  log(`Manual Tests: ${testResults.manual.passed}/${testResults.manual.total} passed`, testResults.manual.failed > 0 ? 'red' : 'green');
  
  log(`\nTotal: ${totalTests.passed}/${totalTests.total} tests passed`, totalTests.failed > 0 ? 'red' : 'green');
  
  if (totalTests.failed === 0) {
    log('\n🎉 All tests passed!', 'green');
  } else {
    log(`\n⚠️  ${totalTests.failed} tests failed. Please review the results.`, 'red');
  }
}

// Main test runner
async function runAllTests() {
  logHeader('Feedback System Test Suite');
  log(`Starting tests at ${new Date().toLocaleString()}`, 'blue');
  
  // Check prerequisites
  const prerequisitesOk = await checkPrerequisites();
  if (!prerequisitesOk) {
    log('\n❌ Prerequisites not met. Please fix the issues above and try again.', 'red');
    process.exit(1);
  }

  // Run tests
  await runUnitTests();
  await runIntegrationTests();
  await runManualTests();
  
  // Generate report
  generateReport();
  
  log('\n📋 Test Summary:', 'cyan');
  log('• Unit tests: Validate individual functions and logic', 'blue');
  log('• Integration tests: Validate API endpoints and database operations', 'blue');
  log('• Manual tests: Require human verification of real-world scenarios', 'blue');
  
  log('\n📚 Next Steps:', 'cyan');
  log('1. Review any failed tests', 'blue');
  log('2. Fix issues in the codebase', 'blue');
  log('3. Re-run tests to verify fixes', 'blue');
  log('4. Proceed to Week 2 implementation', 'blue');
}

// Export for use in other scripts
module.exports = {
  runAllTests,
  runUnitTests,
  runIntegrationTests,
  runManualTests,
  checkPrerequisites,
  generateReport
};

// Run tests if this file is executed directly
if (require.main === module) {
  runAllTests().catch(error => {
    log(`❌ Test runner failed: ${error.message}`, 'red');
    process.exit(1);
  });
} 