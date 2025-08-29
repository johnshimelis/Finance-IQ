'use server';

import { revalidatePath } from 'next/cache';
import axios, { AxiosError } from 'axios';
import OAuth from 'oauth-1.0a';
import CryptoJS from 'crypto-js';

interface GetDataOptions {
  url: string;
  method?: 'GET' | 'POST';
  body?: any;
  revalidatePath?: string;
  headers?: Record<string, string>;
  oauth?: {
    consumerKey: string;
    consumerSecret: string;
    token: string;
    tokenSecret: string;
    realm: string; // 🛠 Added realm
  };
}

// OAuth credentials
const defaultOAuth = {
  consumerKey: '36948f877c7315247095e8d25d1c99c0101e669bff13b0c618c10f96a89cebc3',
  consumerSecret: '771062dcd9f6b1c466ba78d58d57705f2157050f132aac0c5df79fe446d194be',
  token: '172c47a0537dc50e348e70b95687114a8964935d5bd6ae6f18d3be8145b0c6f1',
  tokenSecret: 'de591e22b602d9e5cfc33de6d6e25b98c01033b04e22b63d4d2703514f84b269',
  realm: 'TD2968907',
};

/**
 * Server action to fetch data from an API
 */
export async function getData<T>({
  url,
  method = 'GET',
  body,
  revalidatePath: path,
  headers = {},
  oauth = defaultOAuth,
}: GetDataOptions): Promise<{
  data: T | null;
  error: string | null;
}> {
  try {
    // Initialize OAuth 1.0a
    const oauthInstance = new OAuth({
      consumer: { key: oauth.consumerKey, secret: oauth.consumerSecret },
      signature_method: 'HMAC-SHA256',
      hash_function(baseString, key) {
        return CryptoJS.HmacSHA256(baseString, key).toString(CryptoJS.enc.Base64);
      },
    });

    const methodUpper = method.toUpperCase();
    const bodyParams = body && typeof body === 'object' ? body : {};

    // Stringify body if it's JSON
    const jsonBody = JSON.stringify(
      body || {
        q: "SELECT child.id, child.acctnumber, child.accountsearchdisplaynamecopy, child.parent,parentAccount.accountsearchdisplaynamecopy AS parent_account, child.currency,c.name as currency_name,child.issummary, child.isinactive,child.accttype FROM account AS child LEFT JOIN account AS parentAccount ON child.parent = parentAccount.id LEFT JOIN Currency as c ON child.currency = c .id",
      }
    );

    // 🛠 Correct signing: Do NOT include body in signing if Content-Type is JSON
    const requestDataForSigning = {
      url,
      method: methodUpper,
      ...(methodUpper === 'POST' ? {} : { data: bodyParams }), // only for x-www-form-urlencoded
    };

    const authorization = oauthInstance.authorize(requestDataForSigning, {
      key: oauth.token,
      secret: oauth.tokenSecret,
    });

    let authHeader = oauthInstance.toHeader(authorization).Authorization;
    authHeader = `OAuth realm="${oauth.realm}", ` + authHeader.replace(/^OAuth\s*/, '');

    const config = {
      method: methodUpper,
      url,
      headers: {
        'Content-Type': 'application/json',
        'Prefer': 'transient',
        'Authorization': authHeader,
        'Accept': '*/*',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'User-Agent': 'PostmanRuntime/7.43.3',
        'Accept-Encoding': 'gzip, deflate, br',
        'Content-Length': Buffer.byteLength(jsonBody),
        'Postman-Token': Math.random().toString(36).substring(2), // random token
        ...headers, // Any extra custom headers
      },
      data: jsonBody,
      validateStatus: (status: number) => true, // accept all responses
    };

    console.log('Request config:', {
      url: config.url,
      method: config.method,
      headers: config.headers,
      data: config.data,
    });

    const response = await axios(config);

    // Optionally revalidate cache
    if (path) {
      revalidatePath(path);
    }


    return {
      data: response.data,
      error: null,
    };
  } catch (error) {
    console.log('Complete error object:', error);

    if (axios.isAxiosError(error) && error.response) {
      console.log('Error Response Status:', error.response.status);
      console.log('Error Response Headers:', error.response.headers);
      console.log('Error Response Data:', error.response.data);
    }

    return {
      data: null,
      error: error instanceof Error ? error.message : 'An unknown error occurred'
    };
  }
}
