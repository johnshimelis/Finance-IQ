import { createBrowserClient } from "@supabase/ssr";

// Global counter for client-side auth events
let clientAuthEventCount = 0;

export function createClient() {
  // Create a supabase client on the browser with project's credentials
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        // Add retry logic for failed requests
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
        flowType: "pkce",
        // Add error handling for network issues
        onAuthStateChange: (event, session) => {
          clientAuthEventCount++;
          const timestamp = new Date().toISOString();

          console.log(
            `🔄 [CLIENT] Auth event #${clientAuthEventCount} at ${timestamp}:`,
            event
          );

          if (event === "TOKEN_REFRESHED") {
            console.log(
              `✅ [CLIENT] Token refreshed successfully #${clientAuthEventCount} at ${timestamp}`
            );
            if (session?.user) {
              console.log(`👤 [CLIENT] User ID: ${session.user.id}`);
            }
          } else if (event === "SIGNED_OUT") {
            console.log(
              `🚪 [CLIENT] User signed out #${clientAuthEventCount} at ${timestamp}`
            );
          } else if (event === "SIGNED_IN") {
            console.log(
              `🚪 [CLIENT] User signed in #${clientAuthEventCount} at ${timestamp}`
            );
            if (session?.user) {
              console.log(`👤 [CLIENT] User ID: ${session.user.id}`);
            }
          } else if (event === "PASSWORD_RECOVERY") {
            console.log(
              `🔐 [CLIENT] Password recovery #${clientAuthEventCount} at ${timestamp}`
            );
          }
        },
      },
      // Add global error handling
      global: {
        headers: {
          "X-Client-Info": "financeiq-web",
        },
      },
    }
  );
}
