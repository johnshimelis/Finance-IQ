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

  // refreshing the auth token
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    console.log(
      `❌ [MIDDLEWARE] Auth error during session refresh #${sessionRefreshCount}:`,
      error.message
    );
  } else if (user) {
    console.log(
      `✅ [MIDDLEWARE] Session refresh #${sessionRefreshCount} successful for user: ${user.id}`
    );
  } else {
    console.log(
      `⚠️ [MIDDLEWARE] Session refresh #${sessionRefreshCount} - no user found`
    );
  }

  return supabaseResponse;
}
