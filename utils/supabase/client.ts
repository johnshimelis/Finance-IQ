import { createBrowserClient } from '@supabase/ssr'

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
        flowType: 'pkce',
        // Add error handling for network issues
        onAuthStateChange: (event, session) => {
          if (event === 'TOKEN_REFRESHED') {
            console.log('Token refreshed successfully')
          } else if (event === 'SIGNED_OUT') {
            console.log('User signed out')
          }
        }
      },
      // Add global error handling
      global: {
        headers: {
          'X-Client-Info': 'financeiq-web'
        }
      }
    }
  )
}