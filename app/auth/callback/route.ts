import { createClient } from "@/utils/supabase/server";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = requestUrl.searchParams.get("next") || "/post-onboarding";

  // If there's no code in the URL, redirect to the home page
  if (!code) {
    return NextResponse.redirect(new URL("/", requestUrl.origin));
  }

  // Exchange the auth code for the session
  const supabase = await createClient();

  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    console.error("Error exchanging code for session:", error);
    return NextResponse.redirect(new URL("/error", requestUrl.origin));
  }

  // Verify the session was properly established by getting the user
  // This ensures cookies are set and session is valid before redirecting
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    console.error("Error verifying session after code exchange:", userError);
    return NextResponse.redirect(new URL("/error", requestUrl.origin));
  }

  // URL to redirect to after sign in
  // Note: For client-side redirects from localStorage, the client will handle the redirect
  // This is just a fallback for direct auth callback URLs
  // The PostLoginRedirect component will handle the actual redirect based on localStorage
  // The Supabase SSR client automatically handles cookie setting via setAll callback
  return NextResponse.redirect(new URL(next, requestUrl.origin));
}
