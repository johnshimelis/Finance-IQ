"use server";

import { revalidatePath } from "next/cache";
import axios, { AxiosError } from "axios";
import { createClient } from "@/utils/supabase/server";
import { getDemoFinancialData } from "../lib/demoData";

interface GetDataOAuth2Options {
  url: string;
  method?: "GET" | "POST";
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
  method = "GET",
  body,
  revalidatePath: path,
  headers = {},
  instanceId,
}: GetDataOAuth2Options): Promise<{
  data: T | null;
  error: string | null;
}> {
  console.log("🚀 [GET DATA OAUTH2] getDataOAuth2 called", {
    url,
    method,
    instanceId,
    body: body ? JSON.stringify(body).substring(0, 200) : null,
    stackTrace: new Error().stack?.split('\n').slice(1, 6).join('\n'),
  });

  try {
    // Handle demo instance
    if (instanceId === "demo-instance") {
      // Return sample financial data that resembles NetSuite API response
      const sampleData = {
        items: [
          {
            id: "1",
            accountsearchdisplaynamecopy: "Checking - Sub 2",
            acctnumber: "1011",
            accttype: "Bank",
            balance: "778081.59",
            statement: "Balance Sheet",
            links: [],
          },
          {
            id: "2",
            accountsearchdisplaynamecopy: "Accrued Expenses",
            acctnumber: "2210",
            accttype: "OthCurrLiab",
            balance: "-1322309.32425",
            statement: "Balance Sheet",
            links: [],
          },
          {
            id: "3",
            accountsearchdisplaynamecopy: "Other Receivables",
            acctnumber: "1130",
            accttype: "AcctRec",
            balance: "1708466.1697",
            statement: "Balance Sheet",
            links: [],
          },
          {
            id: "4",
            accountsearchdisplaynamecopy: "Revenue - Services",
            acctnumber: "4210",
            accttype: "Income",
            balance: "-1175483.57545",
            statement: "Income Statement",
            links: [],
          },
          {
            id: "5",
            accountsearchdisplaynamecopy: "Marketing Events",
            acctnumber: "6757",
            accttype: "Expense",
            balance: "3306.18045",
            statement: "Income Statement",
            links: [],
          },
        ],
        count: 5,
        hasMore: false,
        links: [],
      } as T;

      return {
        data: sampleData,
        error: null,
      };
    }
    // Get current user and their NetSuite tokens
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        data: null,
        error: "User authentication required",
      };
    }

    // Fetch user's NetSuite tokens - ensuring user can only access their own tokens
    let tokenQuery = supabase
      .from("user_netsuite_tokens")
      .select("*")
      .eq("user_id", user.id);

    // If instanceId is provided, use specific instance, otherwise get the first available
    if (instanceId) {
      tokenQuery = tokenQuery.eq("id", instanceId);
    } else {
      tokenQuery = tokenQuery
        .order("created_at", { ascending: false })
        .limit(1);
    }

    const { data: tokenData, error: tokenError } = await tokenQuery.single();
    if (tokenError || !tokenData) {
      return {
        data: null,
        error:
          "NetSuite authentication required. Please connect your NetSuite account.",
      };
    }

    // Use the access token directly - automatic refresh is handled by AuthProvider
    const accessToken = tokenData.access_token;

    // Prepare request body
    const jsonBody = body ? JSON.stringify(body) : undefined;

    // Make API request with OAuth 2.0 Bearer token using NetSuite-specific headers
    const config = {
      method: method.toUpperCase(),
      url,
      headers: {
        "Content-Type": "application/json",
        Prefer: "transient",
        Authorization: `Bearer ${accessToken}`,
        Accept: "*/*",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
        "User-Agent": "PostmanRuntime/7.43.3",
        "Accept-Encoding": "gzip, deflate, br",
        "Content-Length": jsonBody ? Buffer.byteLength(jsonBody) : 0,
        "Postman-Token": Math.random().toString(36).substring(2), // random token
        ...headers, // Any extra custom headers
      },
      data: jsonBody,
      validateStatus: (status: number) => true, // accept all responses like the working version
    };

    const response = await axios(config);

    // Enhanced logging for debugging field names
    console.log("=== GET DATA OAUTH2 - NETSUITE RESPONSE ===");
    console.log("Status:", response.status);
    console.log("Has data:", !!response.data);
    console.log("Data type:", typeof response.data);
    console.log("Request URL:", config.url);
    console.log("Request method:", config.method);
    console.log("Request body:", JSON.stringify(config.data, null, 2));

    if (response.data?.items && response.data.items.length > 0) {
      console.log("Number of items:", response.data.items.length);
      console.log("First item keys:", Object.keys(response.data.items[0]));
      console.log(
        "First item sample:",
        JSON.stringify(response.data.items[0], null, 2)
      );

      // Check for dimension fields specifically
      const firstItem = response.data.items[0];
      console.log("=== DIMENSION FIELDS CHECK ===");
      console.log(
        "Class field:",
        firstItem.Class || firstItem.class_name || "NOT FOUND"
      );
      console.log(
        "Department field:",
        firstItem.Department || firstItem.department_name || "NOT FOUND"
      );
      console.log(
        "Subsidiary field:",
        firstItem.Subsidiary || firstItem.subsidiary_name || "NOT FOUND"
      );
      console.log(
        "Location field:",
        firstItem.Location || firstItem.location_name || "NOT FOUND"
      );
      console.log("=== END DIMENSION FIELDS CHECK ===");
    } else {
      console.log("No items found in response");
      console.log(
        "Full response data:",
        JSON.stringify(response.data, null, 2)
      );
    }
    console.log("=== END GET DATA OAUTH2 - NETSUITE RESPONSE ===");

    // Handle authorization errors
    if (response.status === 401) {
      return {
        data: null,
        error: "NetSuite authorization expired. Please re-authenticate.",
      };
    }

    // Handle 403 Forbidden errors (REST Web Services not enabled)
    if (response.status === 403) {
      return {
        data: null,
        error:
          "NetSuite REST Web Services not enabled. Please enable REST Web Services and OAuth 2.0 in your NetSuite account.",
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
    if (axios.isAxiosError(error) && error.response) {
      if (error.response.status === 401) {
        return {
          data: null,
          error: "NetSuite authorization expired. Please re-authenticate.",
        };
      }
      if (error.response.status === 403) {
        return {
          data: null,
          error:
            "NetSuite REST Web Services not enabled. Please enable REST Web Services and OAuth 2.0 in your NetSuite account.",
        };
      }
    }

    return {
      data: null,
      error:
        error instanceof Error ? error.message : "An unknown error occurred",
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
      throw new Error("Missing NetSuite Client ID");
    }

    if (!clientSecret) {
      throw new Error("Missing NetSuite Client Secret");
    }

    // NetSuite OAuth 2.0 token refresh endpoint
    const tokenUrl = `https://${accountId}.suitetalk.api.netsuite.com/services/rest/auth/oauth2/v1/token`;

    const tokenData = new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    });

    // Create Basic Auth header with base64 encoded clientId:clientSecret
    const credentials = `${clientId}:${clientSecret}`;
    const base64Credentials = Buffer.from(credentials).toString("base64");
    const authHeader = `Basic ${base64Credentials}`;

    const response = await axios.post(tokenUrl, tokenData, {
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
        Authorization: authHeader,
      },
    });

    return {
      success: true,
      data: response.data,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.response?.data || error.message,
    };
  }
}
