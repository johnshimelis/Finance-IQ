import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import axios from "axios";

// NetSuite OAuth 2.0 callback handler
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    // Extract parameters from the callback
    const code = searchParams.get("code");
    const state = searchParams.get("state");
    const error = searchParams.get("error");
    const error_description = searchParams.get("error_description");

    // Extract NetSuite-specific parameters from callback URL
    const role = searchParams.get("role");
    const entity = searchParams.get("entity");
    const company = searchParams.get("company"); // This is the account ID from NetSuite

    // Handle authorization errors
    if (error) {
      console.error("NetSuite authorization error:", error, error_description);
      return NextResponse.redirect(
        new URL(
          `/dashboard/settings?error=netsuite_auth_failed&error_description=${encodeURIComponent(
            error_description || error
          )}`,
          request.url
        )
      );
    }

    // Validate required parameters
    if (!code || !state) {
      console.error("Missing required parameters: code or state");
      return NextResponse.redirect(
        new URL("/dashboard/settings?error=invalid_callback", request.url)
      );
    }

    // Validate state parameter and retrieve code verifier
    const supabaseClient = await createClient();
    const {
      data: { user: currentUser },
      error: userError,
    } = await supabaseClient.auth.getUser();

    if (userError || !currentUser) {
      console.error("User authentication failed:", userError);
      return NextResponse.redirect(
        new URL("/log-in?error=auth_required", request.url)
      );
    }

    // Retrieve the OAuth session using state
    const { data: oauthSession, error: sessionError } = await supabaseClient
      .from("netsuite_oauth_sessions")
      .select("*")
      .eq("state", state)
      .eq("user_id", currentUser.id)
      .single();

    if (sessionError || !oauthSession) {
      console.error("Invalid or expired OAuth session:", sessionError);
      return NextResponse.redirect(
        new URL("/dashboard/settings?error=invalid_session", request.url)
      );
    }

    // Validate instance information if this was an instance-specific reconnection
    if (oauthSession.instance_id && oauthSession.return_to) {
      console.log("Validating instance-specific reconnection:", {
        expectedInstanceId: oauthSession.instance_id,
        callbackCompany: company,
        callbackEntity: entity,
        callbackRole: role,
      });

      // Note: We can't directly validate the instance_id against the callback parameters
      // because the instance_id is our internal ID, while company/entity/role come from NetSuite
      // The validation will happen when we try to find the matching instance in the database
    }

    // Check if session has expired
    if (new Date() > new Date(oauthSession.expires_at)) {
      console.error("OAuth session expired");
      // Clean up expired session
      await supabaseClient
        .from("netsuite_oauth_sessions")
        .delete()
        .eq("id", oauthSession.id);
      return NextResponse.redirect(
        new URL("/dashboard/settings?error=session_expired", request.url)
      );
    }

    // Validate that company parameter is provided (this is the account ID)
    if (!company) {
      console.error("Missing company parameter from NetSuite callback");
      return NextResponse.redirect(
        new URL(
          "/dashboard/settings?error=missing_company_parameter",
          request.url
        )
      );
    }

    // Validate that entity parameter is provided (required for unique constraint)
    if (!entity) {
      console.error("Missing entity parameter from NetSuite callback");
      return NextResponse.redirect(
        new URL(
          "/dashboard/settings?error=missing_entity_parameter",
          request.url
        )
      );
    }

    console.log("NetSuite callback parameters:", {
      role: role || "Not provided",
      entity: entity, // Required parameter
      company: company,
      accountId: company,
    });

    // Exchange authorization code for access token using NetSuite OAuth 2.0
    const tokenResponse = await exchangeCodeForTokens(
      code,
      oauthSession.code_verifier,
      company
    );

    if (!tokenResponse.success) {
      console.error("Token exchange failed:", tokenResponse.error);
      return NextResponse.redirect(
        new URL(
          `/dashboard/settings?error=token_exchange_failed&details=${encodeURIComponent(
            JSON.stringify(tokenResponse.error)
          )}`,
          request.url
        )
      );
    }

    // Clean up the OAuth session after successful token exchange
    await supabaseClient
      .from("netsuite_oauth_sessions")
      .delete()
      .eq("id", oauthSession.id);

    // Store NetSuite tokens in the user_netsuite_tokens table
    // First, try to find existing record for this user and instance
    const { data: existingToken, error: queryError } = await supabaseClient
      .from("user_netsuite_tokens")
      .select("id")
      .eq("user_id", currentUser.id)
      .eq("netsuite_entity", entity)
      .eq("netsuite_company", company)
      .eq("netsuite_role", role)
      .single();

    // If query error is not "not found", log it but continue
    if (queryError && queryError.code !== "PGRST116") {
      console.warn("Error querying existing tokens:", queryError);
    }

    let dbError;
    if (existingToken) {
      // Update existing record
      const { error } = await supabaseClient
        .from("user_netsuite_tokens")
        .update({
          access_token: tokenResponse.data.access_token,
          refresh_token: tokenResponse.data.refresh_token,
          token_type: tokenResponse.data.token_type || "Bearer",
          expires_in: tokenResponse.data.expires_in,
          scope: tokenResponse.data.scope,
          refresh_token_issued_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingToken.id);
      dbError = error;
    } else {
      // Insert new record
      const { error } = await supabaseClient
        .from("user_netsuite_tokens")
        .insert({
          user_id: currentUser.id,
          access_token: tokenResponse.data.access_token,
          refresh_token: tokenResponse.data.refresh_token,
          token_type: tokenResponse.data.token_type || "Bearer",
          expires_in: tokenResponse.data.expires_in,
          scope: tokenResponse.data.scope,
          netsuite_company: company, // Store the account ID from callback URL
          netsuite_role: role, // Store the role from callback URL
          netsuite_entity: entity, // Store the entity from callback URL
          refresh_token_issued_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
      dbError = error;
    }

    if (dbError) {
      console.error("Failed to store tokens:", dbError);

      // Check if it's a unique constraint violation
      if (
        dbError.code === "23505" &&
        dbError.message?.includes("user_netsuite_tokens_unique_instance")
      ) {
        console.error("NetSuite instance already registered:", {
          entity,
          company,
          role,
        });
        return NextResponse.redirect(
          new URL(
            "/dashboard/settings?error=instance_already_registered",
            request.url
          )
        );
      }

      return NextResponse.redirect(
        new URL("/dashboard/settings?error=token_storage_failed", request.url)
      );
    }

    console.log(
      "NetSuite tokens stored successfully for user:",
      currentUser.id
    );

    // Get the newly created instance ID for auto-selection
    const { data: newInstance } = await supabaseClient
      .from("user_netsuite_tokens")
      .select("id")
      .eq("user_id", currentUser.id)
      .eq("netsuite_company", company)
      .eq("netsuite_entity", entity)
      .eq("netsuite_role", role)
      .single();

    // Redirect to dashboard/settings page with success message and instance ID
    // Use the stored return URL or default to settings
    const returnTo = oauthSession?.return_to || "/dashboard/settings";

    // If this was an instance-specific reconnection, include the original instance ID
    const redirectParams = new URLSearchParams({
      success: "netsuite_connected",
      instanceId: newInstance?.id || "",
    });

    // Add the original instance ID if this was a reconnection
    if (oauthSession?.instance_id) {
      redirectParams.set("reconnectedInstanceId", oauthSession.instance_id);
    }

    return NextResponse.redirect(
      new URL(`${returnTo}?${redirectParams.toString()}`, request.url)
    );
  } catch (error) {
    console.error("NetSuite callback error:", error);
    return NextResponse.redirect(
      new URL("/dashboard/settings?error=callback_failed", request.url)
    );
  }
}

// Function to exchange authorization code for access tokens using NetSuite OAuth 2.0
async function exchangeCodeForTokens(
  code: string,
  codeVerifier: string,
  accountId: string
) {
  try {
    // Get environment variables
    const clientId = process.env.NETSUITE_CLIENT_ID;
    const redirectUri =
      process.env.NETSUITE_REDIRECT_URI ||
      `${process.env.NEXT_PUBLIC_SITE_URL}/api/auth/netsuite/callback`;

    if (!clientId) {
      throw new Error("Missing NetSuite Client ID");
    }

    // NetSuite OAuth 2.0 token endpoint
    const tokenUrl = `https://${accountId}.suitetalk.api.netsuite.com/services/rest/auth/oauth2/v1/token`;

    console.log("Token exchange URL:", tokenUrl);
    console.log("Client ID:", clientId);
    console.log("Client ID length:", clientId.length);
    console.log("Account ID:", accountId);
    console.log("Redirect URI:", redirectUri);

    // Get client secret for confidential client
    const clientSecret = process.env.NETSUITE_CLIENT_SECRET;

    if (!clientSecret) {
      throw new Error("Missing NetSuite Client Secret");
    }

    // Prepare the request body for confidential client with Basic auth
    const tokenData = new URLSearchParams({
      grant_type: "authorization_code",
      code: code,
      redirect_uri: redirectUri,
      code_verifier: codeVerifier,
    });

    // Create Basic Auth header with base64 encoded clientId:clientSecret
    const credentials = `${clientId}:${clientSecret}`;
    const base64Credentials = Buffer.from(credentials).toString("base64");
    const authHeader = `Basic ${base64Credentials}`;

    console.log("Token request data:", {
      grant_type: "authorization_code",
      code: code ? "[PRESENT]" : "MISSING",
      redirect_uri: redirectUri,
      code_verifier: codeVerifier ? "[PRESENT]" : "MISSING",
    });

    console.log("Request headers:", {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
      Authorization: "Basic [REDACTED]",
    });

    const response = await axios.post(tokenUrl, tokenData, {
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
        Authorization: authHeader,
      },
      timeout: 30000, // 30 second timeout
      validateStatus: (status: number) => status < 500, // Don't throw on 4xx errors
    });

    // Check if the token request was successful
    if (response.status !== 200) {
      console.error(
        "Token exchange failed with status:",
        response.status,
        response.data
      );
      return {
        success: false,
        error: {
          status: response.status,
          message: "Token exchange failed",
          data: response.data,
        },
      };
    }

    // Validate that we received the required tokens
    if (!response.data.access_token) {
      console.error(
        "Token exchange response missing access token:",
        response.data
      );
      return {
        success: false,
        error: {
          status: response.status,
          message: "Access token missing from response",
          data: response.data,
        },
      };
    }

    console.log("Token exchange successful:", {
      status: response.status,
      data: {
        access_token: response.data.access_token ? "[PRESENT]" : "MISSING",
        refresh_token: response.data.refresh_token ? "[PRESENT]" : "MISSING",
        token_type: response.data.token_type,
        expires_in: response.data.expires_in,
        scope: response.data.scope,
      },
    });

    return {
      success: true,
      data: response.data,
    };
  } catch (error: any) {
    console.error("Token exchange error details:", {
      message: error.message,
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      headers: error.response?.headers?.["www-authenticate"] || "Not present",
    });

    return {
      success: false,
      error: {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data,
      },
    };
  }
}
