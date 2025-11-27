const axios = require('axios');

async function debugNetSuiteOAuth() {
  console.log('=== NetSuite OAuth 2.0 PKCE Debug Script ===\n');

  // Manual input - replace with your actual values
  const clientId = '36948f877c7315247095e8d25d1c99c0101e669bff13b0c618c10f96a89cebc3';
  const accountId = 'TD2968907';
  const redirectUri = 'https://finance-iq-sigma.vercel.app/api/auth/netsuite/callback';

  console.log('Configuration Check:');
  console.log('- Client ID:', clientId ? `${clientId.substring(0, 10)}...` : 'MISSING');
  console.log('- Account ID:', accountId);
  console.log('- Redirect URI:', redirectUri);
  console.log('- Auth Type: Public Client (PKCE - no client secret needed)');
  console.log('');

  if (!clientId) {
    console.error('❌ Missing Client ID');
    return;
  }

  // Check client ID format
  console.log('Client ID Analysis:');
  console.log('- Length:', clientId.length);
  console.log('- Format check:', /^[a-f0-9]{64}$/.test(clientId) ? '✅ Valid hex format' : '⚠️  Unexpected format');
  console.log('');

  // Test token endpoint availability
  const tokenUrl = `https://${accountId}.suitetalk.api.netsuite.com/services/rest/auth/oauth2/v1/token`;
  console.log('Token Endpoint Test:');
  console.log('- URL:', tokenUrl);

  try {
    // Test with a minimal request to see if endpoint is reachable
    const testResponse = await axios.post(tokenUrl, new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: clientId,
      code: 'test_code',
      redirect_uri: redirectUri,
      code_verifier: 'test_verifier'
    }), {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json'
      },
      timeout: 10000,
      validateStatus: () => true // Accept all status codes
    });

    console.log('- Status:', testResponse.status);
    console.log('- Response:', testResponse.data);
    
    if (testResponse.status === 401) {
      const wwwAuth = testResponse.headers['www-authenticate'];
      console.log('- WWW-Authenticate header:', wwwAuth);
      
      if (wwwAuth && wwwAuth.includes('invalid_client')) {
        console.log('');
        console.log('🔍 DIAGNOSIS: Invalid Client Error');
        console.log('This typically means:');
        console.log('1. ❌ Client ID is incorrect');
        console.log('2. ❌ Integration is not enabled in NetSuite');
        console.log('3. ❌ Integration is not configured as a Public Client');
        console.log('4. ❌ Account ID mismatch');
        console.log('');
        console.log('📋 TROUBLESHOOTING STEPS:');
        console.log('1. In NetSuite, go to: Setup > Integration > Manage Integrations');
        console.log('2. Find your integration and verify:');
        console.log('   - State: Enabled');
        console.log('   - Client ID matches exactly');
        console.log('   - Public Client: ✅ Checked');
        console.log('   - Authorization Code Grant: ✅ Enabled');
        console.log('3. Check OAuth 2.0 configuration:');
        console.log('   - Redirect URI: Must match exactly');
        console.log('4. Verify account permissions and features are enabled');
      }
    } else if (testResponse.status === 400) {
      console.log('✅ Client credentials are valid (400 = bad request parameters)');
      console.log('✅ This confirms the integration is properly configured as a public client');
    }

  } catch (error) {
    console.log('- Error:', error.message);
    if (error.code === 'ENOTFOUND') {
      console.log('⚠️  DNS resolution failed - check account ID');
    }
  }

  console.log('');
  console.log('📝 IMPORTANT NOTES:');
  console.log('- This integration uses PKCE (Public Client) - no client secret needed');
  console.log('- Make sure "Public Client" checkbox is enabled in NetSuite integration');
  console.log('- Authorization Code Grant must be enabled');
  console.log('- Redirect URI must match exactly in both NetSuite and your app');
}

debugNetSuiteOAuth().catch(console.error); 