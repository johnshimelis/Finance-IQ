# Feedback System Testing Guide

## Overview

This guide covers testing the feedback system implementation from Week 1. The testing approach follows FinanceIQ's existing patterns and includes unit tests, integration tests, and manual verification steps.

## Test Structure

```
├── test-feedback-manual.md          # Manual testing guide
├── test-feedback-unit.js            # Unit tests
├── test-feedback-integration.js     # Integration tests
├── test-feedback-api.js             # API tests
├── run-feedback-tests.js            # Test runner
└── docs/FEEDBACK_TESTING_GUIDE.md   # This guide
```

## Quick Start

### 1. Run All Tests
```bash
npm test
```

### 2. Run Specific Test Types
```bash
# Unit tests only
npm run test:unit

# Integration tests only
npm run test:integration

# API tests only
npm run test:api
```

## Test Categories

### 🔬 Unit Tests (`test-feedback-unit.js`)

**Purpose**: Test individual functions and logic in isolation

**What's Tested**:
- Database function logic
- API validation rules
- TypeScript type validation
- Error handling patterns

**Example**:
```javascript
// Test database function structure
const result = await testCreateFeedback();
console.log('✅ Create feedback:', result.success ? 'PASS' : 'FAIL');
```

### 🔗 Integration Tests (`test-feedback-integration.js`)

**Purpose**: Test API endpoints and database operations together

**What's Tested**:
- CRUD operations (Create, Read, Update, Delete)
- Error handling for invalid requests
- Database integration
- Performance benchmarks

**Example**:
```javascript
// Test API endpoint
const response = await axios.post('/api/feedback', testData);
console.log('✅ Create feedback:', response.status === 200 ? 'PASS' : 'FAIL');
```

### 📋 Manual Tests (`test-feedback-manual.md`)

**Purpose**: Human verification of real-world scenarios

**What's Tested**:
- Database migration execution
- Authentication flow
- RLS policy enforcement
- User experience validation

## Testing Prerequisites

### Environment Setup

1. **Environment Variables**
   ```bash
   # .env.local
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
   ```

2. **Database Migration**
   ```sql
   -- Run in Supabase SQL Editor
   -- Copy from: supabase/migrations/20241201000000_create_user_feedback_tables.sql
   ```

3. **Development Server**
   ```bash
   npm run dev
   ```

## Test Execution

### Automated Tests

1. **Unit Tests**
   ```bash
   npm run test:unit
   ```
   - Tests function logic without external dependencies
   - Validates data structures and validation rules
   - Runs quickly and doesn't require database connection

2. **Integration Tests**
   ```bash
   npm run test:integration
   ```
   - Tests API endpoints with mock authentication
   - Validates database operations
   - Tests error handling and performance

3. **Comprehensive Test Suite**
   ```bash
   npm test
   ```
   - Runs all automated tests
   - Generates detailed report
   - Checks prerequisites

### Manual Verification

1. **Database Migration Test**
   - Go to Supabase Dashboard → SQL Editor
   - Run the migration SQL
   - Verify table creation and RLS policies

2. **Authentication Test**
   - Start development server: `npm run dev`
   - Sign in to the application
   - Test API endpoints with real authentication

3. **RLS Policy Test**
   - Create feedback with one user account
   - Try to access feedback with another user account
   - Verify data isolation

## Test Results Interpretation

### ✅ Success Indicators

**Unit Tests**:
- All function logic tests pass
- Type validation succeeds
- Error handling works correctly

**Integration Tests**:
- API endpoints return correct status codes
- Database operations complete successfully
- Performance benchmarks are met (< 1 second response time)

**Manual Tests**:
- Migration executes without errors
- Authentication flow works end-to-end
- RLS policies enforce data isolation

### ❌ Failure Indicators

**Common Issues**:
- Missing environment variables
- Database connection failures
- Authentication errors
- RLS policy violations
- API validation failures

**Debugging Steps**:
1. Check environment variables
2. Verify database migration
3. Test authentication flow
4. Review error logs
5. Validate API request/response format

## Test Coverage

### Database Layer
- ✅ Table creation and structure
- ✅ RLS policy enforcement
- ✅ CRUD operations
- ✅ Data validation

### API Layer
- ✅ Authentication requirements
- ✅ Request validation
- ✅ Response formatting
- ✅ Error handling

### Type Safety
- ✅ TypeScript type definitions
- ✅ Runtime validation
- ✅ Enum value checking

### Security
- ✅ Row Level Security (RLS)
- ✅ Authentication checks
- ✅ Authorization validation
- ✅ Input sanitization

## Performance Benchmarks

### Response Time Targets
- **Create feedback**: < 500ms
- **Get feedback**: < 300ms
- **Update feedback**: < 400ms
- **Delete feedback**: < 300ms

### Database Performance
- **Connection time**: < 100ms
- **Query execution**: < 200ms
- **RLS overhead**: < 50ms

## Troubleshooting

### Common Issues

1. **"Authentication required" errors**
   - Check Supabase configuration
   - Verify environment variables
   - Test authentication flow

2. **"Database connection failed"**
   - Verify Supabase URL and keys
   - Check network connectivity
   - Review database migration

3. **"RLS policy violation"**
   - Verify user authentication
   - Check policy syntax
   - Test with different user accounts

4. **"API validation failed"**
   - Check request format
   - Verify required fields
   - Review TypeScript types

### Debug Commands

```bash
# Check environment variables
node -e "console.log('SUPABASE_URL:', process.env.NEXT_PUBLIC_SUPABASE_URL ? 'SET' : 'MISSING')"

# Test database connection
node -e "
const { createClient } = require('@supabase/supabase-js');
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
console.log('Database connection test completed');
"

# Run specific test with verbose output
DEBUG=* npm run test:unit
```

## Next Steps After Testing

1. **If all tests pass**:
   - Proceed to Week 2 (Component-level feedback UI)
   - Document any manual verification steps completed

2. **If tests fail**:
   - Review error messages and logs
   - Fix issues in the codebase
   - Re-run tests to verify fixes
   - Update documentation if needed

3. **For production deployment**:
   - Run tests in staging environment
   - Verify with real user accounts
   - Test admin functionality
   - Monitor performance metrics

## Test Maintenance

### Regular Tasks
- Update tests when API changes
- Add new test cases for new features
- Review and update performance benchmarks
- Maintain test documentation

### Best Practices
- Keep tests focused and isolated
- Use descriptive test names
- Include both positive and negative test cases
- Document manual testing procedures
- Maintain test data consistency 