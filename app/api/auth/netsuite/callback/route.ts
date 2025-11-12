import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import axios from "axios";

// NetSuite OAuth 2.0 callback handler
export async function GET(request: NextRequest) {
  const timestamp = new Date().toISOString();
  console.log(`\n${"=".repeat(80)}`);
  console.log(`🔐 [NETSUITE CALLBACK] Started at ${timestamp}`);
  console.log(`${"=".repeat(80)}\n`);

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

    console.log("📥 [CALLBACK] Received parameters:", {
      hasCode: !!code,
      codeLength: code?.length,
      state: state,
      error: error,
      company: company,
      entity: entity,
      role: role,
    });

    // Handle authorization errors
    if (error) {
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
      console.error("❌ [CALLBACK] User authentication failed:", userError);
      return NextResponse.redirect(
        new URL("/log-in?error=auth_required", request.url)
      );
    }

    console.log("✅ [CALLBACK] User authenticated:", {
      userId: currentUser.id,
      email: currentUser.email,
    });

    // Retrieve the OAuth session using state
    const { data: oauthSession, error: sessionError } = await supabaseClient
      .from("netsuite_oauth_sessions")
      .select("*")
      .eq("state", state)
      .eq("user_id", currentUser.id)
      .single();

    if (sessionError || !oauthSession) {
      console.error("❌ [CALLBACK] OAuth session not found:", {
        state: state,
        userId: currentUser.id,
        error: sessionError,
      });
      return NextResponse.redirect(
        new URL("/dashboard/settings?error=invalid_session", request.url)
      );
    }

    console.log("✅ [CALLBACK] OAuth session found:", {
      sessionId: oauthSession.id,
      instanceId: oauthSession.instance_id,
      returnTo: oauthSession.return_to,
      expiresAt: oauthSession.expires_at,
    });

    // Validate instance information if this was an instance-specific reconnection
    if (oauthSession.instance_id && oauthSession.return_to) {
      // Note: We can't directly validate the instance_id against the callback parameters
      // because the instance_id is our internal ID, while company/entity/role come from NetSuite
      // The validation will happen when we try to find the matching instance in the database
    }

    // Check if session has expired
    if (new Date() > new Date(oauthSession.expires_at)) {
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
      return NextResponse.redirect(
        new URL(
          "/dashboard/settings?error=missing_company_parameter",
          request.url
        )
      );
    }

    // Validate that entity parameter is provided (required for unique constraint)
    if (!entity) {
      return NextResponse.redirect(
        new URL(
          "/dashboard/settings?error=missing_entity_parameter",
          request.url
        )
      );
    }

    // Exchange authorization code for access token using NetSuite OAuth 2.0
    console.log("🔄 [CALLBACK] Exchanging authorization code for tokens...");
    const tokenResponse = await exchangeCodeForTokens(
      code,
      oauthSession.code_verifier,
      company
    );

    if (!tokenResponse.success) {
      console.error(
        "❌ [CALLBACK] Token exchange failed:",
        tokenResponse.error
      );
      return NextResponse.redirect(
        new URL(
          `/dashboard/settings?error=token_exchange_failed&details=${encodeURIComponent(
            JSON.stringify(tokenResponse.error)
          )}`,
          request.url
        )
      );
    }

    console.log("✅ [CALLBACK] Token exchange successful:", {
      hasAccessToken: !!tokenResponse.data.access_token,
      hasRefreshToken: !!tokenResponse.data.refresh_token,
      expiresIn: tokenResponse.data.expires_in,
      tokenType: tokenResponse.data.token_type,
    });

    // Clean up the OAuth session after successful token exchange
    await supabaseClient
      .from("netsuite_oauth_sessions")
      .delete()
      .eq("id", oauthSession.id);

    // Store NetSuite tokens in the user_netsuite_tokens table
    console.log("\n" + "=".repeat(80));
    console.log("💾 [CALLBACK] Starting token storage process...");
    console.log("=".repeat(80) + "\n");

    // Pre-validation: Check RLS context and required fields
    console.log("🔍 [CALLBACK] Pre-validation checks:");
    let { data: { user: authUser }, error: authUserError } = await supabaseClient.auth.getUser();
    console.log("  - auth.uid() value:", authUser?.id || "NULL");
    console.log("  - currentUser.id:", currentUser.id);
    console.log("  - auth.uid() === currentUser.id:", authUser?.id === currentUser.id);
    console.log("  - company (required):", company || "❌ MISSING");
    console.log("  - entity (required):", entity || "❌ MISSING");
    console.log("  - role:", role || "⚠️ NULL (may be allowed)");
    console.log("  - access_token present:", !!tokenResponse.data.access_token);
    console.log("  - refresh_token present:", !!tokenResponse.data.refresh_token);
    console.log("  - token_type:", tokenResponse.data.token_type || "Bearer (default)");
    console.log("  - expires_in:", tokenResponse.data.expires_in || "⚠️ NULL");

    // Critical: Verify auth.uid() is available for RLS
    // If authUser is NULL, RLS will block the database operation
    if (!authUser || authUserError) {
      console.error("❌ [CALLBACK] auth.uid() is NULL or error occurred - attempting session refresh...");
      console.error("  - authUserError:", authUserError);
      
      // Attempt to refresh the session
      const { data: { session }, error: refreshError } = await supabaseClient.auth.getSession();
      
      if (refreshError || !session) {
        console.error("❌ [CALLBACK] Session refresh failed:", refreshError);
        return NextResponse.redirect(
          new URL(
            `/dashboard/settings?error=session_expired&details=${encodeURIComponent(
              "Your session expired during NetSuite connection. Please try again."
            )}`,
            request.url
          )
        );
      }

      // Re-fetch user after session refresh
      const refreshedUserResult = await supabaseClient.auth.getUser();
      authUser = refreshedUserResult.data.user;
      authUserError = refreshedUserResult.error;

      if (!authUser || authUserError) {
        console.error("❌ [CALLBACK] User still not available after session refresh");
        return NextResponse.redirect(
          new URL(
            `/dashboard/settings?error=authentication_required&details=${encodeURIComponent(
              "Authentication failed. Please sign in again and try connecting NetSuite."
            )}`,
            request.url
          )
        );
      }

      console.log("✅ [CALLBACK] Session refreshed successfully, auth.uid() =", authUser.id);
    }

    // Verify auth.uid() matches currentUser.id (critical for RLS)
    if (authUser.id !== currentUser.id) {
      console.error("❌ [CALLBACK] auth.uid() mismatch - RLS will block operation");
      console.error("  - auth.uid():", authUser.id);
      console.error("  - currentUser.id:", currentUser.id);
      return NextResponse.redirect(
        new URL(
          `/dashboard/settings?error=authentication_mismatch&details=${encodeURIComponent(
            "Authentication mismatch detected. Please sign in again."
          )}`,
          request.url
        )
      );
    }

    let existingToken = null;
    let queryError = null;

    // If this is a reconnection (has instance_id in OAuth session), use direct lookup
    if (oauthSession?.instance_id) {
      console.log(
        "🔄 [CALLBACK] Reconnection detected, using instance_id lookup..."
      );
      console.log("Instance ID:", oauthSession.instance_id);

      const { data, error } = await supabaseClient
        .from("user_netsuite_tokens")
        .select("id, netsuite_entity, netsuite_company, netsuite_role")
        .eq("id", oauthSession.instance_id)
        .eq("user_id", currentUser.id)
        .single();

      existingToken = data;
      queryError = error;

      if (error) {
        console.warn("⚠️ [CALLBACK] Instance ID lookup failed:", {
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint,
        });
      } else {
        console.log("✅ [CALLBACK] Found existing record by instance_id:", {
          id: existingToken?.id,
          entity: existingToken?.netsuite_entity,
          company: existingToken?.netsuite_company,
          role: existingToken?.netsuite_role,
        });
      }
    } else {
      // New connection - try to find existing record by entity/company/role
      console.log(
        "🔍 [CALLBACK] New connection, checking for existing token record..."
      );
      console.log("Query parameters:", {
        user_id: currentUser.id,
        netsuite_entity: entity,
        netsuite_company: company,
        netsuite_role: role,
      });

      const { data, error } = await supabaseClient
        .from("user_netsuite_tokens")
        .select("id")
        .eq("user_id", currentUser.id)
        .eq("netsuite_entity", entity)
        .eq("netsuite_company", company)
        .eq("netsuite_role", role)
        .single();

      existingToken = data;
      queryError = error;

      // If query error is not "not found", continue
      if (queryError && queryError.code !== "PGRST116") {
        console.warn("⚠️ [CALLBACK] Query error (not 'not found'):", {
          code: queryError.code,
          message: queryError.message,
          details: queryError.details,
          hint: queryError.hint,
        });
      } else if (queryError?.code === "PGRST116") {
        console.log("✅ [CALLBACK] No existing record found (expected for new connection)");
      }
    }

    let dbError;
    if (existingToken) {
      // Update existing record
      console.log("\n" + "=".repeat(80));
      console.log("🔄 [CALLBACK] UPDATE OPERATION");
      console.log("=".repeat(80));
      console.log("Existing token ID:", existingToken.id);

      const updateData = {
        access_token: tokenResponse.data.access_token,
        refresh_token: tokenResponse.data.refresh_token,
        token_type: tokenResponse.data.token_type || "Bearer",
        expires_in: tokenResponse.data.expires_in,
        scope: tokenResponse.data.scope,
        refresh_token_issued_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      console.log("📋 Update data validation:");
      console.log("  - access_token:", updateData.access_token ? `✅ Present (${updateData.access_token.length} chars)` : "❌ MISSING");
      console.log("  - refresh_token:", updateData.refresh_token ? `✅ Present (${updateData.refresh_token.length} chars)` : "⚠️ NULL");
      console.log("  - token_type:", updateData.token_type);
      console.log("  - expires_in:", updateData.expires_in || "⚠️ NULL");
      console.log("  - scope:", updateData.scope || "⚠️ NULL");
      console.log("  - refresh_token_issued_at:", updateData.refresh_token_issued_at);
      console.log("  - updated_at:", updateData.updated_at);
      console.log("  - WHERE clause: id =", existingToken.id);
      console.log("  - RLS check: user_id =", currentUser.id, "must match auth.uid() =", authUser?.id);

      console.log("\n🚀 Executing UPDATE query...");
      const { error, data: updateResult } = await supabaseClient
        .from("user_netsuite_tokens")
        .update(updateData)
        .eq("id", existingToken.id)
        .select();
      
      dbError = error;

      if (error) {
        console.error("\n❌ [CALLBACK] UPDATE FAILED");
        console.error("Error code:", error.code);
        console.error("Error message:", error.message);
        console.error("Error details:", error.details);
        console.error("Error hint:", error.hint);
        console.error("Full error object:", JSON.stringify(error, null, 2));
        
        // Check for specific error types
        if (error.code === "23505") {
          console.error("🔴 CONSTRAINT VIOLATION: Unique constraint violation");
          console.error("  - This means a unique constraint was violated");
          console.error("  - Check constraint name in error.details or error.message");
        } else if (error.code === "23502") {
          console.error("🔴 CONSTRAINT VIOLATION: NOT NULL constraint violation");
          console.error("  - A required field is NULL");
        } else if (error.code === "23503") {
          console.error("🔴 CONSTRAINT VIOLATION: Foreign key constraint violation");
          console.error("  - user_id doesn't exist in auth.users");
        } else if (error.code === "42501") {
          console.error("🔴 RLS POLICY VIOLATION: Row Level Security blocked the operation");
          console.error("  - auth.uid() may not match user_id");
          console.error("  - RLS policy may be misconfigured");
        } else if (error.code === "PGRST301") {
          console.error("🔴 RLS POLICY VIOLATION: PostgREST RLS error");
          console.error("  - Operation blocked by RLS policy");
        }
      } else {
        console.log("✅ [CALLBACK] UPDATE successful");
        console.log("Updated record:", updateResult);
      }
    } else {
      // Insert new record
      console.log("\n" + "=".repeat(80));
      console.log("➕ [CALLBACK] INSERT OPERATION");
      console.log("=".repeat(80));

      const insertData = {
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
      };

      console.log("📋 Insert data validation:");
      console.log("  - user_id (NOT NULL, FK):", insertData.user_id ? `✅ ${insertData.user_id}` : "❌ MISSING");
      console.log("  - access_token (NOT NULL):", insertData.access_token ? `✅ Present (${insertData.access_token.length} chars)` : "❌ MISSING");
      console.log("  - refresh_token:", insertData.refresh_token ? `✅ Present (${insertData.refresh_token.length} chars)` : "⚠️ NULL");
      console.log("  - token_type:", insertData.token_type);
      console.log("  - expires_in:", insertData.expires_in || "⚠️ NULL");
      console.log("  - scope:", insertData.scope || "⚠️ NULL");
      console.log("  - netsuite_company (NOT NULL):", insertData.netsuite_company ? `✅ "${insertData.netsuite_company}"` : "❌ MISSING");
      console.log("  - netsuite_entity (NOT NULL):", insertData.netsuite_entity ? `✅ "${insertData.netsuite_entity}"` : "❌ MISSING");
      console.log("  - netsuite_role:", insertData.netsuite_role ? `✅ "${insertData.netsuite_role}"` : "⚠️ NULL");
      console.log("  - refresh_token_issued_at:", insertData.refresh_token_issued_at);
      console.log("  - created_at:", insertData.created_at);
      console.log("  - updated_at:", insertData.updated_at);
      console.log("\n🔍 Constraint checks:");
      console.log("  - Unique constraint (entity, company, role):", `(${insertData.netsuite_entity}, ${insertData.netsuite_company}, ${insertData.netsuite_role})`);
      console.log("  - Unique constraint (user_id, entity, company, role):", `(${insertData.user_id}, ${insertData.netsuite_entity}, ${insertData.netsuite_company}, ${insertData.netsuite_role})`);
      console.log("  - RLS check: user_id =", insertData.user_id, "must match auth.uid() =", authUser?.id);
      console.log("  - Foreign key: user_id must exist in auth.users");

      console.log("\n🚀 Executing INSERT query...");
      const { error, data: insertResult } = await supabaseClient
        .from("user_netsuite_tokens")
        .insert(insertData)
        .select();
      
      dbError = error;

      if (error) {
        console.error("\n❌ [CALLBACK] INSERT FAILED");
        console.error("Error code:", error.code);
        console.error("Error message:", error.message);
        console.error("Error details:", error.details);
        console.error("Error hint:", error.hint);
        console.error("Full error object:", JSON.stringify(error, null, 2));
        
        // Check for specific error types
        if (error.code === "23505") {
          console.error("🔴 CONSTRAINT VIOLATION: Unique constraint violation");
          console.error("  - Attempted to insert duplicate (entity, company, role) combination");
          console.error("  - Check for existing record with same values");
          console.error("  - Constraint name should be in error.details or error.message");
          console.error("  - Possible constraints:");
          console.error("    * user_netsuite_tokens_unique_instance");
          console.error("    * user_netsuite_tokens_user_instance_unique");
          console.error("    * user_netsuite_tokens_global_instance_unique");
          console.error("    * user_netsuite_tokens_user_company_unique");
          console.error("    * user_netsuite_tokens_user_entity_unique");
        } else if (error.code === "23502") {
          console.error("🔴 CONSTRAINT VIOLATION: NOT NULL constraint violation");
          console.error("  - A required field is NULL");
          console.error("  - Check: user_id, access_token, netsuite_entity, netsuite_company");
        } else if (error.code === "23503") {
          console.error("🔴 CONSTRAINT VIOLATION: Foreign key constraint violation");
          console.error("  - user_id doesn't exist in auth.users table");
          console.error("  - User may have been deleted or ID is invalid");
        } else if (error.code === "42501") {
          console.error("🔴 RLS POLICY VIOLATION: Row Level Security blocked the operation");
          console.error("  - auth.uid() may be NULL or doesn't match user_id");
          console.error("  - RLS policy may be misconfigured");
          console.error("  - Current auth.uid():", authUser?.id || "NULL");
          console.error("  - Insert user_id:", insertData.user_id);
        } else if (error.code === "PGRST301") {
          console.error("🔴 RLS POLICY VIOLATION: PostgREST RLS error");
          console.error("  - Operation blocked by RLS policy");
          console.error("  - Check RLS policies on user_netsuite_tokens table");
        } else if (error.code === "PGRST116") {
          console.error("⚠️ No rows returned (this shouldn't happen on INSERT)");
        } else {
          console.error("🔴 UNKNOWN ERROR CODE:", error.code);
          console.error("  - This is an unexpected error type");
        }
      } else {
        console.log("✅ [CALLBACK] INSERT successful");
        console.log("Inserted record:", insertResult);
      }
    }

    if (dbError) {
      console.error("\n" + "=".repeat(80));
      console.error("❌ [CALLBACK] DATABASE ERROR SUMMARY");
      console.error("=".repeat(80));
      console.error("Operation:", existingToken ? "UPDATE" : "INSERT");
      console.error("Error code:", dbError.code);
      console.error("Error message:", dbError.message);
      console.error("Error details:", dbError.details);
      console.error("Error hint:", dbError.hint);
      console.error("Full error:", JSON.stringify(dbError, null, 2));
      console.error("=".repeat(80) + "\n");

      // Check if it's a unique constraint violation
      if (dbError.code === "23505") {
        console.error("🚫 [CALLBACK] Unique constraint violation detected");
        console.error("Constraint message:", dbError.message);
        console.error("Constraint details:", dbError.details);
        
        // Check which specific constraint was violated
        const constraintName = dbError.message?.match(/constraint "([^"]+)"/)?.[1] || 
                              dbError.details?.match(/constraint "([^"]+)"/)?.[1] ||
                              "unknown";
        console.error("Violated constraint name:", constraintName);
        console.error("Is user_netsuite_tokens_unique_instance?", 
          dbError.message?.includes("user_netsuite_tokens_unique_instance") ||
          constraintName.includes("user_netsuite_tokens_unique_instance"));

        if (dbError.message?.includes("user_netsuite_tokens_unique_instance") ||
            constraintName.includes("user_netsuite_tokens_unique_instance")) {
          console.log("→ Redirecting to duplicate_instance error");
          return NextResponse.redirect(
            new URL(
              "/dashboard/settings?error=duplicate_instance",
              request.url
            )
          );
        } else {
          console.error("⚠️ Unique constraint violation but NOT user_netsuite_tokens_unique_instance");
          console.error("  - This may be a different unique constraint");
          console.error("  - Will redirect to token_storage_failed");
        }
      }

      // Build error details for development mode
      const errorDetails =
        process.env.NODE_ENV === "development"
          ? `&error_code=${dbError.code}&error_message=${encodeURIComponent(
              dbError.message || ""
            )}&operation=${existingToken ? "update" : "insert"}`
          : "";

      return NextResponse.redirect(
        new URL(
          `/dashboard/settings?error=token_storage_failed${errorDetails}`,
          request.url
        )
      );
    }

    console.log("✅ [CALLBACK] Token storage successful");

    // Get the final instance ID for auto-selection
    console.log("🔍 [CALLBACK] Fetching final instance ID...");
    let newInstance = null;

    if (oauthSession?.instance_id && existingToken) {
      // For reconnections, use the existing instance ID
      newInstance = { id: oauthSession.instance_id };
      console.log(
        "✅ [CALLBACK] Using existing instance ID for reconnection:",
        oauthSession.instance_id
      );
    } else {
      // For new connections, fetch the newly created instance
      const { data } = await supabaseClient
        .from("user_netsuite_tokens")
        .select("id")
        .eq("user_id", currentUser.id)
        .eq("netsuite_company", company)
        .eq("netsuite_entity", entity)
        .eq("netsuite_role", role)
        .single();

      newInstance = data;
      console.log("✅ [CALLBACK] Fetched new instance ID:", data?.id);
    }

    console.log("Final instance:", {
      instanceId: newInstance?.id,
      wasReconnection: !!oauthSession?.instance_id,
      originalInstanceId: oauthSession?.instance_id,
    });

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

    console.log(`✅ [CALLBACK] Success! Redirecting to: ${returnTo}`);
    console.log(`${"=".repeat(80)}\n`);

    return NextResponse.redirect(
      new URL(`${returnTo}?${redirectParams.toString()}`, request.url)
    );
  } catch (error: any) {
    console.error("❌ [CALLBACK] Unexpected error:", {
      message: error?.message,
      stack: error?.stack,
      full_error: JSON.stringify(error, null, 2),
    });
    console.log(`${"=".repeat(80)}\n`);

    const errorDetails =
      process.env.NODE_ENV === "development"
        ? `&error_message=${encodeURIComponent(
            error?.message || "Unknown error"
          )}`
        : "";

    return NextResponse.redirect(
      new URL(
        `/dashboard/settings?error=callback_failed${errorDetails}`,
        request.url
      )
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
      return {
        success: false,
        error: {
          status: response.status,
          message: "Access token missing from response",
          data: response.data,
        },
      };
    }

    return {
      success: true,
      data: response.data,
    };
  } catch (error: any) {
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
