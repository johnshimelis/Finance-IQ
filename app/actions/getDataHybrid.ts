'use server';

import { revalidatePath } from 'next/cache';
import axios, { AxiosError } from 'axios';
import { createClient } from '@/utils/supabase/server';

interface GetDataOptions {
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

async function refreshAccessToken(refreshToken: string, realm: string): Promise<{
  success: boolean;
  data?: any;
  error?: string;
}> {
  try {
    const response = await axios.post(
      `https://${realm}.suitetalk.api.netsuite.com/services/rest/auth/oauth2/v1/token`,
      new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: process.env.NETSUITE_CLIENT_ID || '',
        client_secret: process.env.NETSUITE_CLIENT_SECRET || '',
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Accept': 'application/json',
        },
      }
    );

    return {
      success: true,
      data: response.data
    };
  } catch (error) {
    console.error('Token refresh error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Token refresh failed'
    };
  }
}

/**
 * OAuth 2.0 only server action for NetSuite API calls
 */
export async function getDataHybrid<T>({
  url,
  method = 'GET',
  body,
  revalidatePath: path,
  headers = {},
  instanceId,
}: GetDataOptions): Promise<{
  data: T | null;
  error: string | null;
  authMethod?: 'oauth2';
}> {
  try {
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
    } else {
      tokenQuery = tokenQuery.order('created_at', { ascending: false }).limit(1);
    }

    const { data: tokenData, error: tokenError } = await tokenQuery.single();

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
      const refreshResult = await refreshAccessToken(tokenData.refresh_token, tokenData.netsuite_company || 'TD2968907');
      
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
          .eq('id', tokenData.id);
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
      validateStatus: (status: number) => true, // accept all responses
    };

    console.log('OAuth 2.0 Request config:', {
      url: config.url,
      method: config.method,
      headers: { ...config.headers, Authorization: 'Bearer [REDACTED]' }, // Don't log the actual token
      userId: user.id, // Log user ID for audit trail
      timestamp: new Date().toISOString()
    });

    const response = await axios(config);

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
      authMethod: 'oauth2'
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


 