import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import axios from "axios";

// Global counter for API token refresh calls
let apiRefreshCount = 0;

// NetSuite automatic token refresh endpoint
export async function POST(request: NextRequest) {
  apiRefreshCount++;

  try {
    // Get current user
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: "User authentication required" },
        { status: 401 }
      );
    }

    // Get instance ID and force flag from request body
    const body = await request.json();
    const { instanceId, force = false } = body;

    if (!instanceId) {
      return NextResponse.json(
        { success: false, error: "Instance ID required" },
        { status: 400 }
      );
    }

    // Fetch user's NetSuite tokens
    const { data: tokenData, error: tokenError } = await supabase
      .from("user_netsuite_tokens")
      .select("*")
      .eq("id", instanceId)
      .eq("user_id", user.id)
      .single();

    if (tokenError || !tokenData) {
      return NextResponse.json(
        { success: false, error: "NetSuite tokens not found" },
        { status: 404 }
      );
    }

    // Check if refresh token exists
    if (!tokenData.refresh_token) {
      return NextResponse.json(
        { success: false, error: "No refresh token available" },
        { status: 400 }
      );
    }

    // Check if token needs refresh (if expires_in is available) or if force refresh is requested
    const tokenAge = Date.now() - new Date(tokenData.updated_at).getTime();
    const timeUntilExpiry = (tokenData.expires_in || 0) * 1000 - tokenAge;
    const shouldRefreshToken =
      force ||
      (tokenData.expires_in &&
        tokenData.updated_at &&
        tokenAge > (tokenData.expires_in || 0) * 1000 - 300000); // Refresh 5 minutes before expiry

    // If token doesn't need refresh yet and not forced, return current token
    if (!shouldRefreshToken) {
      return NextResponse.json({
        success: true,
        data: {
          access_token: tokenData.access_token,
          expires_in: tokenData.expires_in,
          token_type: tokenData.token_type,
          refreshed: false,
        },
      });
    }

    // Refresh the access token
    console.log("🔄 [REFRESH] Attempting to refresh access token...");
    const refreshResult = await refreshAccessToken(
      tokenData.refresh_token,
      tokenData.netsuite_company
    );

    if (!refreshResult.success) {
      console.error("❌ [REFRESH] Token refresh failed:", refreshResult.error);
      return NextResponse.json(
        { success: false, error: "Token refresh failed" },
        { status: 500 }
      );
    }

    console.log("✅ [REFRESH] Token refresh successful:", {
      hasAccessToken: !!refreshResult.data.access_token,
      expiresIn: refreshResult.data.expires_in,
    });

    // Update tokens in database
    // Note: NetSuite does not provide new refresh tokens during access token refresh
    // The refresh token remains valid for 7 days and is only renewed during full OAuth flow
    const updateData = {
      access_token: refreshResult.data.access_token,
      expires_in: refreshResult.data.expires_in,
      updated_at: new Date().toISOString(),
    };

    console.log(
      "ℹ️ [REFRESH] Updating access token only - refresh token remains unchanged"
    );

    const { error: updateError } = await supabase
      .from("user_netsuite_tokens")
      .update(updateData)
      .eq("id", tokenData.id);

    if (updateError) {
      console.error("❌ [REFRESH] Database update failed:", updateError);
      return NextResponse.json(
        { success: false, error: "Failed to update tokens" },
        { status: 500 }
      );
    }

    console.log("✅ [REFRESH] Database updated successfully:", {
      updatedFields: Object.keys(updateData),
    });

    return NextResponse.json({
      success: true,
      data: {
        access_token: refreshResult.data.access_token,
        expires_in: refreshResult.data.expires_in,
        token_type: refreshResult.data.token_type,
        refreshed: true,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        details:
          process.env.NODE_ENV === "development" ? error.message : undefined,
      },
      { status: 500 }
    );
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
