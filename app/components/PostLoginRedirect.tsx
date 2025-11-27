"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { createClient } from "@/utils/supabase/client";

interface PostLoginRedirectProps {
  children: React.ReactNode;
}

export default function PostLoginRedirect({
  children,
}: PostLoginRedirectProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const supabase = createClient();

    // Check initial auth state
    const checkAuthState = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      setIsAuthenticated(!!session);
    };

    checkAuthState();

    // Listen to auth state changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log(
        "PostLoginRedirect: Auth state change:",
        event,
        session?.user?.email
      );

      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        setIsAuthenticated(true);

        // Don't redirect immediately after login - let the onboarding flow complete first
        // The redirect will be handled by the onboarding and post-onboarding pages
        console.log(
          "PostLoginRedirect: User signed in, onboarding flow will handle redirect"
        );
      } else if (event === "SIGNED_OUT") {
        setIsAuthenticated(false);
      }
    });

    return () => subscription.unsubscribe();
  }, [router, pathname]);

  return <>{children}</>;
}
