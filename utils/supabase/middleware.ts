import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Global counter for session refreshes
let sessionRefreshCount = 0;

export async function updateSession(request: NextRequest) {
  sessionRefreshCount++;
  const timestamp = new Date().toISOString();
  const url = request.nextUrl.pathname;

  console.log(
    `🔄 [MIDDLEWARE] Session refresh #${sessionRefreshCount} at ${timestamp} for ${url}`
  );

  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          console.log(
            `🍪 [MIDDLEWARE] Setting ${cookiesToSet.length} cookies during session refresh #${sessionRefreshCount}`
          );
          cookiesToSet.forEach(({ name, value, options }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // refreshing the auth token with retry logic for network errors
  let user = null;
  let error = null;
  const maxRetries = 3;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const result = await supabase.auth.getUser();
      user = result.data.user;
      error = result.error;

      // If successful, break out of retry loop
      if (!error && user) {
        console.log(
          `✅ [MIDDLEWARE] Session refresh #${sessionRefreshCount} successful for user: ${user.id} (attempt ${attempt})`
        );
        break;
      }

      // If error exists, check if it's a network error
      if (error) {
        const isNetworkError = 
          error.message?.toLowerCase().includes('fetch') ||
          error.message?.toLowerCase().includes('network') ||
          error.message?.toLowerCase().includes('connection') ||
          error.message?.toLowerCase().includes('timeout');

        if (isNetworkError && attempt < maxRetries) {
          // Network error - retry with exponential backoff
          const delay = 1000 * attempt; // 1s, 2s, 3s
          console.log(
            `🔄 [MIDDLEWARE] Network error on attempt ${attempt}/${maxRetries}, retrying in ${delay}ms...`
          );
          await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }

        // Non-network error or max retries reached
        if (attempt === maxRetries) {
          console.log(
            `❌ [MIDDLEWARE] Auth error during session refresh #${sessionRefreshCount} after ${maxRetries} attempts:`,
            error.message
          );
        } else {
          // Non-network error - don't retry
          console.log(
            `❌ [MIDDLEWARE] Auth error during session refresh #${sessionRefreshCount} (non-network, not retrying):`,
            error.message
          );
          break;
        }
      } else if (!user && attempt === maxRetries) {
        // No user found after all retries
        console.log(
          `⚠️ [MIDDLEWARE] Session refresh #${sessionRefreshCount} - no user found after ${maxRetries} attempts`
        );
      }
    } catch (err: any) {
      // Handle unexpected errors
      const isNetworkError = 
        err?.message?.toLowerCase().includes('fetch') ||
        err?.message?.toLowerCase().includes('network') ||
        err?.message?.toLowerCase().includes('connection') ||
        err?.message?.toLowerCase().includes('timeout');

      if (isNetworkError && attempt < maxRetries) {
        const delay = 1000 * attempt;
        console.log(
          `🔄 [MIDDLEWARE] Network exception on attempt ${attempt}/${maxRetries}, retrying in ${delay}ms...`
        );
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }

      // Max retries reached or non-network error
      error = err;
      console.log(
        `❌ [MIDDLEWARE] Exception during session refresh #${sessionRefreshCount} after ${attempt} attempt(s):`,
        err?.message || 'Unknown error'
      );
      break;
    }
  }

  return supabaseResponse;
}
