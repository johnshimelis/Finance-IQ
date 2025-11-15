"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import CFOChatbot from "../componenets/cfo-chatbot";
import { LoadingScreen } from "@/components/ui/loading";
import { createClient } from "@/utils/supabase/client";

export default function CFOChatPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const checkProfileStatus = async () => {
      try {
        // Fetch profile status from API
        const response = await fetch("/api/user-profile/status");

        // If not authenticated, redirect to login
        if (response.status === 401) {
          router.push("/log-in");
          return;
        }

        const data = await response.json();

        // If not authenticated, redirect to login
        if (!data.authenticated) {
          router.push("/log-in");
          return;
        }

        // If setup is required, redirect to onboarding
        if (data.setupRequired) {
          router.push("/onboarding?setup=required");
          return;
        }

        // If profile is not complete, redirect to onboarding
        if (!data.profileCompleted) {
          router.push("/onboarding");
          return;
        }

        const supabase = createClient();
        const { data: sessionData } = await supabase.auth.getSession();

        if (!sessionData.session) {
          router.push("/log-in");
          return;
        }

        setIsLoading(false);
      } catch (err) {
        console.error("Error checking profile status:", err);
        setError("Failed to load CFO Chat. Please try again.");
        setIsLoading(false);
      }
    };

    checkProfileStatus();
  }, [router]);

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-muted flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-[#0074C7] hover:bg-[#0074C7]/90 text-white font-medium py-2 px-4 rounded-md transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-muted">
      <Suspense fallback={<LoadingScreen />}>
        <CFOChatbot />
      </Suspense>
    </div>
  );
}

