"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LoadingScreen } from "@/components/ui/loading";
import DashboardManagementView from "./components/DashboardManagementView";
import { createClient } from "@/utils/supabase/client";
import { BoardManagementProvider, useBoardManagement } from "./contexts/BoardManagementContext";
import { BoardFinanceProvider } from "../componenets/BoardFinanceContext";

export default function DashboardBoardPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const router = useRouter();

  // Listen for navigation events from navbar
  useEffect(() => {
    const handleNavigateToTab = (event: CustomEvent) => {
      // Navigate to the target path
      const targetPath = event.detail.path;
      router.push(targetPath);
    };

    window.addEventListener(
      "navigate-to-tab",
      handleNavigateToTab as EventListener
    );
    return () => {
      window.removeEventListener(
        "navigate-to-tab",
        handleNavigateToTab as EventListener
      );
    };
  }, [router]);

  useEffect(() => {
    const checkProfileStatus = async () => {
      try {
        const response = await fetch("/api/user-profile/status");
        if (response.status === 401) {
          router.push("/log-in");
          return;
        }
        const data = await response.json();

        if (!data.authenticated) {
          router.push("/log-in");
          return;
        }

        if (data.setupRequired) {
          router.push("/onboarding?setup=required");
          return;
        }

        if (!data.profileCompleted) {
          router.push("/onboarding");
          return;
        }

        const supabase = createClient();
        const { data: sessionData } = await supabase.auth.getSession();

        if (sessionData.session) {
          const currentUserId = sessionData.session.user.id;
          setUserId(currentUserId);
        }

        setIsLoading(false);
      } catch (err) {
        console.error("Error checking profile status:", err);
        setError("Failed to load dashboard management. Please try again.");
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
    <BoardManagementProvider>
      <BoardFinanceProvider>
        <div className="min-h-screen bg-muted">
          <main className="pt-0">
            <DashboardManagementView />
          </main>
        </div>
      </BoardFinanceProvider>
    </BoardManagementProvider>
  );
}