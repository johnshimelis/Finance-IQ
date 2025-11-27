import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import crypto from "crypto";

// PKCE helper functions
function base64URLEncode(str: Buffer): string {
  return str
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
}

function sha256(buffer: string): Buffer {
  return crypto.createHash("sha256").update(buffer).digest();
}

function generateCodeVerifier(): string {
  const possible =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";
  let codeVerifier = "";
  for (let i = 0; i < 128; i++) {
    codeVerifier += possible.charAt(
      Math.floor(Math.random() * possible.length)
    );
  }
  return codeVerifier;
}

function generateCodeChallenge(codeVerifier: string): string {
  return base64URLEncode(sha256(codeVerifier));
}

// NetSuite OAuth 2.0 authorization initiation
export async function GET(request: NextRequest) {
  try {
    // Verify user is authenticated
    const supabase = await createClient();
    let {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    // If session is invalid or missing, attempt to refresh it
    if (authError || !user) {
      console.log("⚠️ [AUTHORIZE] Session invalid, attempting refresh...");
      const { data: { session }, error: refreshError } = await supabase.auth.getSession();
      
      if (refreshError || !session) {
        console.error("❌ [AUTHORIZE] Session refresh failed:", refreshError);
        return NextResponse.redirect(
          new URL("/log-in?error=session_expired&message=Please sign in again to connect NetSuite", request.nextUrl.origin)
        );
      }

      // Re-fetch user after session refresh
      const userResult = await supabase.auth.getUser();
      user = userResult.data.user;
      authError = userResult.error;

      if (authError || !user) {
        console.error("❌ [AUTHORIZE] User still not available after refresh");
        return NextResponse.redirect(
          new URL("/log-in?error=authentication_required&message=Please sign in again to connect NetSuite", request.nextUrl.origin)
        );
      }

      console.log("✅ [AUTHORIZE] Session refreshed successfully");
    }

    // Extract query parameters for instance-specific reconnection
    const { searchParams } = new URL(request.url);
    const returnTo = searchParams.get("returnTo");
    const instanceId = searchParams.get("instanceId");
    const instanceCompany = searchParams.get("instanceCompany");
    const instanceEntity = searchParams.get("instanceEntity");
    const instanceRole = searchParams.get("instanceRole");

    // Get environment variables
    const clientId = process.env.NETSUITE_CLIENT_ID;
    const redirectUri =
      process.env.NETSUITE_REDIRECT_URI ||
      `${process.env.NEXT_PUBLIC_SITE_URL}/api/auth/netsuite/callback`;

    if (!clientId) {
      return NextResponse.json(
        { error: "NetSuite client ID not configured" },
        { status: 500 }
      );
    }

    // Generate PKCE parameters
    const codeVerifier = generateCodeVerifier();
    const codeChallenge = generateCodeChallenge(codeVerifier);

    // Generate state parameter for CSRF protection
    const state = crypto.randomBytes(32).toString("hex");

    // Clean up any old OAuth sessions for this user before creating a new one
    await supabase
      .from("netsuite_oauth_sessions")
      .delete()
      .eq("user_id", user.id);

    // Store code verifier and state in session for later use in callback
    const { error: storeError } = await supabase
      .from("netsuite_oauth_sessions")
      .insert({
        state: state,
        code_verifier: codeVerifier,
        user_id: user.id,
        return_to: returnTo,
        instance_id: instanceId,
        created_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(), // 10 minutes
      });

    if (storeError) {
      return NextResponse.json(
        { error: "Failed to store OAuth session" },
        { status: 500 }
      );
    }

    // Construct NetSuite OAuth 2.0 authorization URL
    // Use instance-specific URL if instance information is provided, otherwise use system URL
    let authUrl: URL;
    if (instanceCompany && instanceEntity && instanceRole) {
      // Use instance-specific URL for targeted reconnection
      authUrl = new URL(
        `https://${instanceCompany}.app.netsuite.com/app/login/oauth2/authorize.nl`
      );
    } else {
      authUrl = new URL(
        "https://system.netsuite.com/app/login/oauth2/authorize.nl"
      );
      // Use system URL for general authorization
    }

    authUrl.searchParams.append("response_type", "code");
    authUrl.searchParams.append("client_id", clientId);
    authUrl.searchParams.append("redirect_uri", redirectUri);
    authUrl.searchParams.append("scope", "restlets,rest_webservices");
    authUrl.searchParams.append("state", state);
    authUrl.searchParams.append("code_challenge", codeChallenge);
    authUrl.searchParams.append("code_challenge_method", "S256");
    authUrl.searchParams.append("prompt", "login consent");
    authUrl.searchParams.append(
      "nonce",
      crypto.randomBytes(16).toString("hex")
    );

    return NextResponse.redirect(authUrl.toString());
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to initiate authorization" },
      { status: 500 }
    );
  }
}
