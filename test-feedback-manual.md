# Manual Testing Guide for Feedback System

## Prerequisites

1. **Database Setup**
   ```bash
   # Run the migration in your Supabase database
   # You can use the Supabase dashboard or run the SQL directly
   ```

2. **Environment Variables**
   Ensure your `.env.local` file has:
   ```
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
   ```

## Testing Steps

### Step 1: Database Migration Test

1. **Run Migration**
   ```bash
   # Apply the migration to your Supabase database
   # You can copy the SQL from supabase/migrations/20241201000000_create_user_feedback_tables.sql
   # and run it in your Supabase SQL editor
   ```

2. **Verify Table Creation**
   - Go to Supabase Dashboard → Table Editor
   - Check that `user_feedback` table exists
   - Verify RLS policies are enabled

### Step 2: API Testing

1. **Start Development Server**
   ```bash
   npm run dev
   ```

2. **Test Authentication**
   - Open browser to `http://localhost:3000`
   - Sign in to your account
   - Check browser console for any auth errors

3. **Test API Endpoints**

   **Create Feedback (POST /api/feedback)**
   ```bash
   curl -X POST http://localhost:3000/api/feedback \
     -H "Content-Type: application/json" \
     -H "Cookie: your_auth_cookie" \
     -d '{
       "description": "Test feedback",
       "feedback_type": "component",
       "target_id": "test-component",
       "target_name": "Test Component"
     }'
   ```

   **Get Feedback (GET /api/feedback)**
   ```bash
   curl http://localhost:3000/api/feedback \
     -H "Cookie: your_auth_cookie"
   ```

### Step 3: Database Verification

1. **Check Data in Supabase**
   - Go to Supabase Dashboard → Table Editor
   - Select `user_feedback` table
   - Verify your test data appears

2. **Test RLS Policies**
   - Try accessing data with different user accounts
   - Verify users can only see their own feedback
   - Test admin access (if you have admin role)

### Step 4: Error Handling Test

1. **Test Invalid Requests**
   ```bash
   # Missing required fields
   curl -X POST http://localhost:3000/api/feedback \
     -H "Content-Type: application/json" \
     -d '{"description": "Test"}'
   ```

2. **Test Unauthorized Access**
   ```bash
   # Without authentication
   curl http://localhost:3000/api/feedback
   ```

## Expected Results

### ✅ Success Cases
- Migration runs without errors
- API returns 200 status for valid requests
- Data appears in Supabase table
- RLS policies work correctly

### ❌ Error Cases
- 401 for unauthenticated requests
- 400 for invalid request data
- 403 for unauthorized admin operations

## Troubleshooting

### Common Issues

1. **Migration Fails**
   - Check Supabase connection
   - Verify SQL syntax
   - Ensure you have proper permissions

2. **API Returns 401**
   - Check authentication setup
   - Verify cookies are being sent
   - Check Supabase auth configuration

3. **RLS Policy Issues**
   - Verify user roles in Supabase
   - Check policy syntax
   - Test with different user accounts

### Debug Commands

```bash
# Check Supabase connection
node -e "
const { createClient } = require('@supabase/supabase-js');
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
console.log('Supabase client created successfully');
"

# Test database functions
node test-feedback-api.js
``` 