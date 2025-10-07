import { type NextRequest } from "next/server";
import { updateSession } from "./utils/supabase/middleware";

export async function middleware(request: NextRequest) {
  // update user's auth session
  return await updateSession(request);
}

export const config = {
  matcher: [
    // Dashboard routes (protected)
    "/dashboard/:path*",

    // API routes (protected)
    "/api/:path*",

    // User profile routes (protected)
    "/profile/:path*",

    // Onboarding routes (protected)
    "/onboarding/:path*",
    "/post-onboarding/:path*",

    // Board routes (protected - both public and private boards need auth)
    "/board/:path*",

    // Finance report routes (protected - both public and private reports need auth)
    "/finance-report/:path*",

    // Auth callback routes (protected)
    "/auth/:path*",
  ],
};
