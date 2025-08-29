'use server';

import { revalidatePath } from 'next/cache';
import axios, { AxiosError } from 'axios';
import { createClient } from '@/utils/supabase/server';
import { getDemoFinancialData } from '../lib/demoData';

interface GetDataOAuth2Options {
  url: string;
  method?: 'GET' | 'POST';
  body?: any;
  revalidatePath?: string;
  headers?: Record<string, string>;
  instanceId?: string; // Optional instance ID to use specific NetSuite instance
}

interface NetSuiteTokens {
  access_token: string;
  refresh_token?: string;
  token_type: string;
  expires_in?: number;
  netsuite_company?: string;
}

/**
 * Server action to fetch data from NetSuite API using OAuth 2.0
 */
export async function getDataOAuth2<T>({
  url,
  method = 'GET',
  body,
  revalidatePath: path,
  headers = {},
  instanceId,
}: GetDataOAuth2Options): Promise<{
  data: T | null;
  error: string | null;
}> {
  try {
    // Handle demo instance
    if (instanceId === 'demo-instance') {
      // Return sample financial data that resembles NetSuite API response
      const sampleData = [
        {
          "id": "1",
          "accountsearchdisplaynamecopy": "Checking - Sub 2",
          "acctnumber": "1011",
          "accttype": "Bank",
          "balance": "778081.59",
          "statement": "Balance Sheet",
          "links": []
        },
        {
          "id": "2", 
          "accountsearchdisplaynamecopy": "Accrued Expenses",
          "acctnumber": "2210",
          "accttype": "OthCurrLiab",
          "balance": "-1322309.32425",
          "statement": "Balance Sheet",
          "links": []
        },
        {
          "id": "3",
          "accountsearchdisplaynamecopy": "Other Receivables", 
          "acctnumber": "1130",
          "accttype": "AcctRec",
          "balance": "1708466.1697",
          "statement": "Balance Sheet",
          "links": []
        },
        {
          "id": "4",
          "accountsearchdisplaynamecopy": "Revenue - Services",
          "acctnumber": "4210", 
          "accttype": "Income",
          "balance": "-1175483.57545",
          "statement": "Income Statement",
          "links": []
        },
        {
          "id": "5",
          "accountsearchdisplaynamecopy": "Marketing Events",
          "acctnumber": "6757",
          "accttype": "Expense", 
          "balance": "3306.18045",
          "statement": "Income Statement",
          "links": []
        }
      ] as T;
      
      return {
        data: sampleData,
        error: null,
      }
    }
    // Get current user and their NetSuite tokens
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return {
        data: null,
        error: 'User authentication required'
      };
    }

    // Fetch user's NetSuite tokens - ensuring user can only access their own tokens
    let tokenQuery = supabase
      .from('user_netsuite_tokens')
      .select('*')
      .eq('user_id', user.id);

    // If instanceId is provided, use specific instance, otherwise get the first available
    if (instanceId) {
      tokenQuery = tokenQuery.eq('id', instanceId);
      console.log('🔍 Looking for specific instance:', instanceId)
    } else {
      tokenQuery = tokenQuery.order('created_at', { ascending: false }).limit(1);
      console.log('🔍 Looking for most recent instance')
    }

    const { data: tokenData, error: tokenError } = await tokenQuery.single();
    // console.log("tokenData", tokenData)
    if (tokenError || !tokenData) {
      return {
        data: null,
        error: 'NetSuite authentication required. Please connect your NetSuite account.'
      };
    }

    // Check if token needs refresh (if expires_in is available)
    const shouldRefreshToken = tokenData.expires_in && 
      tokenData.updated_at && 
      (Date.now() - new Date(tokenData.updated_at).getTime()) > (tokenData.expires_in * 1000 - 300000); // Refresh 5 minutes before expiry

    let accessToken = tokenData.access_token;

    if (shouldRefreshToken && tokenData.refresh_token) {
      console.log("but refresh is not needed", tokenData.refresh_token, shouldRefreshToken)
      const refreshResult = await refreshAccessToken(tokenData.refresh_token, tokenData.netsuite_company);
      
      if (refreshResult.success) {
        accessToken = refreshResult.data.access_token;

        // Update tokens in database
        await supabase
          .from('user_netsuite_tokens')
          .update({
            access_token: refreshResult.data.access_token,
            refresh_token: refreshResult.data.refresh_token || tokenData.refresh_token,
            expires_in: refreshResult.data.expires_in,
            updated_at: new Date().toISOString()
          })
          .eq('user_id', user.id);
      } else { 
        return {
          data: null,
          error: 'NetSuite token refresh failed. Please re-authenticate.'
        };
      }
    }

    // Prepare request body
    const jsonBody = body ? JSON.stringify(body) : undefined;

    // Make API request with OAuth 2.0 Bearer token using NetSuite-specific headers
    const config = {
      method: method.toUpperCase(),
      url,
      headers: {
        'Content-Type': 'application/json',
        'Prefer': 'transient',
        'Authorization': `Bearer ${accessToken}`,
        'Accept': '*/*',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'User-Agent': 'PostmanRuntime/7.43.3',
        'Accept-Encoding': 'gzip, deflate, br',
        'Content-Length': jsonBody ? Buffer.byteLength(jsonBody) : 0,
        'Postman-Token': Math.random().toString(36).substring(2), // random token
        ...headers, // Any extra custom headers
      },
      data: jsonBody,
      validateStatus: (status: number) => true, // accept all responses like the working version
    };

    console.log('OAuth 2.0 Request config:', {
      url: config.url,
      method: config.method,
      headers: { ...config.headers, Authorization: 'Bearer [REDACTED]' }, // Don't log the actual token
      userId: user.id, // Log user ID for audit trail
      timestamp: new Date().toISOString()
    });

    const response = await axios(config);
    console.log("response✅", response)
    // Handle authorization errors
    if (response.status === 401) {
      return {
        data: null,
        error: 'NetSuite authorization expired. Please re-authenticate.'
      };
    }

    // Optionally revalidate cache
    if (path) {
      revalidatePath(path);
    }

    return {
      data: response.data,
      error: null,
    };

  } catch (error) {
    console.error('OAuth 2.0 API request error:', error);

    if (axios.isAxiosError(error) && error.response) {
      console.error('Error Response Status:', error.response.status);
      console.error('Error Response Data:', error.response.data);
      
      if (error.response.status === 401) {
        return {
          data: null,
          error: 'NetSuite authorization expired. Please re-authenticate.'
        };
      }
    }

    return {
      data: null,
      error: error instanceof Error ? error.message : 'An unknown error occurred'
    };
  }
}

/**
 * Refresh NetSuite access token using refresh token
 */
async function refreshAccessToken(refreshToken: string, accountId: string) {
  try {
    const clientId = process.env.NETSUITE_CLIENT_ID;
    const clientSecret = process.env.NETSUITE_CLIENT_SECRET;

    if (!clientId) {
      throw new Error('Missing NetSuite Client ID');
    }

    if (!clientSecret) {
      throw new Error('Missing NetSuite Client Secret');
    }

    // NetSuite OAuth 2.0 token refresh endpoint
    const tokenUrl = `https://${accountId}.suitetalk.api.netsuite.com/services/rest/auth/oauth2/v1/token`;
    
    const tokenData = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken
    });

    // Create Basic Auth header with base64 encoded clientId:clientSecret
    const credentials = `${clientId}:${clientSecret}`;
    const base64Credentials = Buffer.from(credentials).toString('base64');
    const authHeader = `Basic ${base64Credentials}`;

    const response = await axios.post(tokenUrl, tokenData, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json',
        'Authorization': authHeader
      }
    });

    return {
      success: true,
      data: response.data
    };

  } catch (error: any) {
    console.error('Token refresh error:', error.response?.data || error.message);
    return {
      success: false,
      error: error.response?.data || error.message
    };
  }
} 