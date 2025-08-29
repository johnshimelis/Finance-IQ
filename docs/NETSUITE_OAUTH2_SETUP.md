# NetSuite OAuth 2.0 Setup Guide

This guide will help you set up NetSuite OAuth 2.0 authentication for the FinanceIQ application.

## Overview

The application now supports NetSuite OAuth 2.0 authentication, which is the preferred and more secure method compared to OAuth 1.0a. This implementation includes:

- ✅ Authorization code grant flow
- ✅ Automatic token refresh
- ✅ Secure token storage in Supabase
- ✅ User-specific authentication
- ✅ Proper error handling

## Prerequisites

1. **NetSuite Account** with administrator access
2. **Supabase Project** configured and running
3. **Next.js Application** (FinanceIQ) deployed or running locally

## Step 1: Create NetSuite Integration

1. **Login to NetSuite** as an Administrator
2. Navigate to **Setup > Integration > Manage Integrations > New**
3. Fill in the integration details:
   - **Name**: `FinanceIQ OAuth 2.0`
   - **State**: `Enabled`
   - **Description**: `OAuth 2.0 integration for FinanceIQ application`

4. **Configure OAuth 2.0 Settings**:
   - ✅ **Authorization Code Grant**: Enable
   - ✅ **Rest Web Services**: Enable
   - **Redirect URI**: `https://yourdomain.com/api/auth/netsuite/callback`
     - For local development: `http://localhost:3000/api/auth/netsuite/callback`

5. **Save** the integration and copy:
   - **Client ID** (Consumer Key)
   - **Client Secret** (Consumer Secret)

## Step 2: Enable NetSuite Features

### SuiteCloud Tab
Navigate to **Setup > Company > Enable Features > SuiteCloud**:
- ✅ **SuiteScript** > Client SuiteScript & Server SuiteScript
- ✅ **SuiteTalk** > Rest Web Services
- ✅ **Manage Authentication** > OAuth 2.0

### Analytics Tab (Optional)
Navigate to **Setup > Company > Enable Features > Analytics**:
- ✅ **SuiteAnalytics Workbook**

## Step 3: Configure User Permissions

1. Navigate to **Setup > Users/Roles > Manage Roles**
2. Edit your role and add these permissions:
   - **Reports** > SuiteAnalytics Workbook (Edit)
   - **Setup** > Custom Fields (View)
   - **Setup** > Custom Record Types (View)
   - **Setup** > Log in using OAuth 2.0 Access Tokens (Full)
   - **Setup** > OAuth 2.0 Authorize Applications Management (Full)
   - **Setup** > REST Web Services (Full)

## Step 4: Environment Variables

Add these environment variables to your `.env.local` file:

```bash
# NetSuite OAuth 2.0 Configuration
NETSUITE_CLIENT_ID=your_client_id_here
NETSUITE_CLIENT_SECRET=your_client_secret_here
NETSUITE_ACCOUNT_ID=your_account_id_here
NETSUITE_REDIRECT_URI=http://localhost:3000/api/auth/netsuite/callback

# For production
NEXT_PUBLIC_SITE_URL=https://yourdomain.com
```

## Step 5: Database Migration

Run the Supabase migration to create the token storage table:

```sql
-- This creates the user_netsuite_tokens table
-- The migration file is already created at: supabase/migrations/create_user_netsuite_tokens.sql
```

## Step 6: Implementation Files

The following files have been created for OAuth 2.0 support:

### API Endpoints
- `app/api/auth/netsuite/authorize/route.ts` - Initiates OAuth flow
- `app/api/auth/netsuite/callback/route.ts` - Handles callback and token exchange

### Data Functions
- `app/actions/getDataOAuth2.ts` - OAuth 2.0 version of getData function

### UI Components
- `app/components/NetSuiteOAuth2Connect.tsx` - Connection UI component

### Database
- `supabase/migrations/create_user_netsuite_tokens.sql` - Token storage table

## Step 7: Usage

### Connect NetSuite Account

1. Import and use the connection component:
```tsx
import NetSuiteOAuth2Connect from '@/app/components/NetSuiteOAuth2Connect'

function SettingsPage() {
  return (
    <div>
      <NetSuiteOAuth2Connect />
    </div>
  )
}
```

### Use OAuth 2.0 for API Calls

Replace `getData` with `getDataOAuth2`:

```tsx
import { getDataOAuth2 } from '@/app/actions/getDataOAuth2'

// Old way (OAuth 1.0a)
const result = await getData({
  url: 'https://td2968907.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql',
  method: 'POST',
  body: { q: "SELECT * FROM account" }
})

// New way (OAuth 2.0)
const result = await getDataOAuth2({
  url: 'https://td2968907.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql',
  method: 'POST',
  body: { q: "SELECT * FROM account" }
})
```

## Step 8: Testing

1. **Start your application**:
   ```bash
   npm run dev
   ```

2. **Navigate to the connection page** and click "Connect NetSuite Account"

3. **You should be redirected to NetSuite** for authorization

4. **After successful authorization**, you'll be redirected back with tokens stored

## Callback URL for NetSuite Integration

**Production URL**: `https://yourdomain.com/api/auth/netsuite/callback`
**Development URL**: `http://localhost:3000/api/auth/netsuite/callback`

## Security Features

- ✅ **State parameter** for CSRF protection
- ✅ **Secure token storage** in Supabase with RLS
- ✅ **Automatic token refresh** before expiration
- ✅ **User isolation** - each user's tokens are separate
- ✅ **No credential storage** - only tokens are stored

## Troubleshooting

### Common Issues

1. **Invalid Redirect URI**
   - Ensure the redirect URI in NetSuite matches exactly
   - Check for trailing slashes or protocol mismatches

2. **Missing Permissions**
   - Verify all required permissions are enabled
   - Check that the user role has OAuth 2.0 permissions

3. **Token Refresh Fails**
   - Check that refresh tokens are being stored
   - Verify client credentials are correct

4. **CORS Issues**
   - Ensure your domain is properly configured
   - Check NetSuite CORS settings if applicable

### Logs to Check

- Browser console for frontend errors
- Server logs for API endpoint errors
- Supabase logs for database issues
- NetSuite logs for integration issues

## Migration from OAuth 1.0a

To gradually migrate from OAuth 1.0a to OAuth 2.0:

1. Keep both `getData` and `getDataOAuth2` functions
2. Update components one by one to use `getDataOAuth2`
3. Provide fallback to OAuth 1.0a if OAuth 2.0 tokens are not available
4. Eventually remove OAuth 1.0a implementation

## Support

For issues with this implementation:
1. Check the troubleshooting section above
2. Review NetSuite OAuth 2.0 documentation
3. Check application logs for specific error messages 