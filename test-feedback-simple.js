#!/usr/bin/env node

/**
 * Simple Feedback System Test
 * 
 * This script tests the feedback system without external dependencies
 */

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

// Test functions
function testComponentStructure() {
  log('Testing FeedbackButton component structure...', 'info');
  
  const requiredFiles = [
    'components/ui/feedback-button.tsx',
    'types/feedback.ts',
    'app/api/feedback/route.ts',
    'app/test-feedback-button/page.tsx'
  ];
  
  const fs = require('fs');
  let allFilesExist = true;
  
  for (const file of requiredFiles) {
    if (fs.existsSync(file)) {
      log(`✅ ${file} exists`, 'success');
    } else {
      log(`❌ ${file} missing`, 'error');
      allFilesExist = false;
    }
  }
  
  return allFilesExist;
}

function testComponentIntegration() {
  log('Testing component integration...', 'info');
  
  const integratedComponents = [
    'app/dashboard/componenets/kpi-dashboard.tsx',
    'app/dashboard/componenets/cfo-chatbot.tsx',
    'app/finance-report/FinanceReportView.tsx',
    'app/dashboard/forecast/page.tsx'
  ];
  
  const fs = require('fs');
  let allIntegrated = true;
  
  for (const file of integratedComponents) {
    if (fs.existsSync(file)) {
      const content = fs.readFileSync(file, 'utf8');
      if (content.includes('FeedbackButton')) {
        log(`✅ ${file} has FeedbackButton integration`, 'success');
      } else {
        log(`❌ ${file} missing FeedbackButton integration`, 'error');
        allIntegrated = false;
      }
    } else {
      log(`❌ ${file} not found`, 'error');
      allIntegrated = false;
    }
  }
  
  return allIntegrated;
}

function testTypeDefinitions() {
  log('Testing TypeScript type definitions...', 'info');
  
  const fs = require('fs');
  
  if (fs.existsSync('types/feedback.ts')) {
    const content = fs.readFileSync('types/feedback.ts', 'utf8');
    
    const requiredTypes = [
      'FeedbackType',
      'FeedbackStatus',
      'UserFeedback',
      'CreateFeedbackRequest'
    ];
    
    let allTypesPresent = true;
    
    for (const type of requiredTypes) {
      if (content.includes(type)) {
        log(`✅ ${type} type defined`, 'success');
      } else {
        log(`❌ ${type} type missing`, 'error');
        allTypesPresent = false;
      }
    }
    
    return allTypesPresent;
  } else {
    log('❌ types/feedback.ts not found', 'error');
    return false;
  }
}

function testAPIRoute() {
  log('Testing API route structure...', 'info');
  
  const fs = require('fs');
  
  if (fs.existsSync('app/api/feedback/route.ts')) {
    const content = fs.readFileSync('app/api/feedback/route.ts', 'utf8');
    
    const requiredElements = [
      'POST',
      'createUserFeedback',
      'NextResponse'
    ];
    
    let allElementsPresent = true;
    
    for (const element of requiredElements) {
      if (content.includes(element)) {
        log(`✅ API route includes ${element}`, 'success');
      } else {
        log(`❌ API route missing ${element}`, 'error');
        allElementsPresent = false;
      }
    }
    
    return allElementsPresent;
  } else {
    log('❌ app/api/feedback/route.ts not found', 'error');
    return false;
  }
}

function testDatabaseMigration() {
  log('Testing database migration...', 'info');
  
  const fs = require('fs');
  const supabaseDir = 'supabase/migrations';
  
  if (fs.existsSync(supabaseDir)) {
    const files = fs.readdirSync(supabaseDir);
    const feedbackMigration = files.find(file => file.includes('feedback'));
    
    if (feedbackMigration) {
      log(`✅ Feedback migration found: ${feedbackMigration}`, 'success');
      return true;
    } else {
      log('❌ Feedback migration not found', 'error');
      return false;
    }
  } else {
    log('❌ Supabase migrations directory not found', 'error');
    return false;
  }
}

function testPageNameMapping() {
  log('Testing page name mapping...', 'info');
  
  const fs = require('fs');
  
  if (fs.existsSync('components/ui/feedback-button.tsx')) {
    const content = fs.readFileSync('components/ui/feedback-button.tsx', 'utf8');
    
    const requiredPages = [
      '/dashboard',
      '/dashboard/forecast',
      '/finance-report'
    ];
    
    let allPagesMapped = true;
    
    for (const page of requiredPages) {
      if (content.includes(page)) {
        log(`✅ Page mapping for ${page}`, 'success');
      } else {
        log(`❌ Page mapping missing for ${page}`, 'error');
        allPagesMapped = false;
      }
    }
    
    return allPagesMapped;
  } else {
    log('❌ FeedbackButton component not found', 'error');
    return false;
  }
}

// Main test runner
async function runAllTests() {
  log('🚀 Starting Feedback System Tests', 'info');
  log('================================', 'info');
  
  const tests = [
    { name: 'Component Structure', fn: testComponentStructure },
    { name: 'Component Integration', fn: testComponentIntegration },
    { name: 'Type Definitions', fn: testTypeDefinitions },
    { name: 'API Route', fn: testAPIRoute },
    { name: 'Database Migration', fn: testDatabaseMigration },
    { name: 'Page Name Mapping', fn: testPageNameMapping }
  ];
  
  let passedTests = 0;
  let totalTests = tests.length;
  
  for (const test of tests) {
    try {
      const result = test.fn();
      if (result) {
        passedTests++;
        log(`✅ ${test.name}: PASSED`, 'success');
      } else {
        log(`❌ ${test.name}: FAILED`, 'error');
      }
    } catch (error) {
      log(`❌ ${test.name}: ERROR - ${error.message}`, 'error');
    }
  }
  
  log('================================', 'info');
  log(`📊 Test Results: ${passedTests}/${totalTests} tests passed`, passedTests === totalTests ? 'success' : 'warning');
  
  if (passedTests === totalTests) {
    log('🎉 All tests passed! Feedback system is ready for testing.', 'success');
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
  log('2. Navigate to the test page:', 'info');
  log('   http://localhost:3000/test-feedback-button', 'info');
  log('', 'info');
  log('3. Test the FeedbackButton component:', 'info');
  log('   - Click on different feedback buttons', 'info');
  log('   - Fill out the feedback form', 'info');
  log('   - Submit feedback and verify success message', 'info');
  log('', 'info');
  log('4. Test integration in existing components:', 'info');
  log('   - Navigate to /dashboard (KPI Dashboard)', 'info');
  log('   - Navigate to /dashboard/forecast (Forecast Tool)', 'info');
  log('   - Navigate to /finance-report (Finance Report Builder)', 'info');
  log('   - Look for feedback buttons in the headers', 'info');
  log('', 'info');
  log('5. Test different feedback types:', 'info');
  log('   - Component feedback (specific UI components)', 'info');
  log('   - Page feedback (entire pages)', 'info');
  log('   - Feature feedback (specific features)', 'info');
  log('', 'info');
  log('6. Verify dynamic page naming:', 'info');
  log('   - Check that feedback labels show correct page names', 'info');
  log('   - Test on different pages to ensure proper mapping', 'info');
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
  testComponentStructure,
  testComponentIntegration,
  testTypeDefinitions,
  testAPIRoute,
  testDatabaseMigration,
  testPageNameMapping
}; 