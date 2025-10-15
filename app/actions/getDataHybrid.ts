"use server";

import { revalidatePath } from "next/cache";
import axios, { AxiosError } from "axios";
import { createClient } from "@/utils/supabase/server";

interface GetDataOptions {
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

async function refreshAccessToken(
  refreshToken: string,
  realm: string
): Promise<{
  success: boolean;
  data?: any;
  error?: string;
}> {
  try {
    const response = await axios.post(
      `https://${realm}.suitetalk.api.netsuite.com/services/rest/auth/oauth2/v1/token`,
      new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: refreshToken,
        client_id: process.env.NETSUITE_CLIENT_ID || "",
        client_secret: process.env.NETSUITE_CLIENT_SECRET || "",
      }),
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
        },
      }
    );

    return {
      success: true,
      data: response.data,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Token refresh failed",
    };
  }
}

/**
 * OAuth 2.0 only server action for NetSuite API calls
 */
export async function getDataHybrid<T>({
  url,
  method = "GET",
  body,
  revalidatePath: path,
  headers = {},
  instanceId,
}: GetDataOptions): Promise<{
  data: T | null;
  error: string | null;
  authMethod?: "oauth2";
}> {
  console.log("🚀 getDataHybrid called with URL:", url);
  console.log("🚀 Method:", method);
  console.log("🚀 Instance ID:", instanceId);
  try {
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
      validateStatus: (status: number) => true, // accept all responses
    };
    const response = await axios(config);

    // Enhanced logging for debugging field names
    console.log("=== NETSUITE QUERY RESPONSE DEBUG ===");
    console.log("Status:", response.status);
    console.log("Has data:", !!response.data);
    console.log("Data type:", typeof response.data);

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
    console.log("=== END NETSUITE QUERY RESPONSE DEBUG ===");

    // Handle authorization errors
    if (response.status === 401) {
      return {
        data: null,
        error: "NetSuite authorization expired. Please re-authenticate.",
      };
    }

    // Optionally revalidate cache
    if (path) {
      revalidatePath(path);
    }

    return {
      data: response.data,
      error: null,
      authMethod: "oauth2",
    };
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      if (error.response.status === 401) {
        return {
          data: null,
          error: "NetSuite authorization expired. Please re-authenticate.",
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
