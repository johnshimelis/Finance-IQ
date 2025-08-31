"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/navbar2";
import { LoadingScreen } from "@/components/ui/loading";
import UpdateSourceData from "./components/updateSourceMedia";
import BlurryFeature from "@/app/components/blurryFeature";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { toast } from "sonner";
import { syncLast3MonthsData } from "@/app/utils/autoSyncUtils";
import { useDataFetchOAuth2 } from "@/app/hooks/useDataFetchOAuth2";
import { createClient } from "@/utils/supabase/client";

export default function SettingsPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState("");
  const [autoSyncProgress, setAutoSyncProgress] = useState(0);
  const [autoSyncCurrentMonth, setAutoSyncCurrentMonth] = useState("");
  const [isAutoSyncing, setIsAutoSyncing] = useState(false);
  const router = useRouter();

  // Get NetSuite instance context
  const { selectedInstance, instances, selectInstance, fetchInstances } =
    useNetSuiteInstance();

  // Check if we're in demo mode
  const isDemoMode = selectedInstance?.id === "demo-instance";

  // Data fetching hook for auto-sync
  const { fetchData } = useDataFetchOAuth2<any>({
    onSuccess: (response: any) => {
      // Success callback for data fetching
    },
    onError: (error: string) => {
      console.error("Error in auto-sync data fetch:", error);
    },
  });

  // Function to get user ID
  const getUser = async () => {
    const supabase = createClient();
    const { data } = await supabase.auth.getSession();

    if (data.session) {
      setUserId(data.session.user.id);
      return data.session.user.id;
    }
    return null;
  };

  // Function to perform auto-sync for new instance
  const performAutoSync = async (instance: any) => {
    if (!instance || instance.id === "demo-instance") {
      return;
    }

    const currentUserId = userId || (await getUser());
    if (!currentUserId) {
      console.error("No user ID available for auto-sync");
      return;
    }

    // Add a small delay to ensure the instance is properly selected
    await new Promise((resolve) => setTimeout(resolve, 500));

    setIsAutoSyncing(true);
    setAutoSyncProgress(0);
    setAutoSyncCurrentMonth("");

    try {
      const result = await syncLast3MonthsData(
        currentUserId,
        instance,
        fetchData,
        (progress, currentMonth) => {
          setAutoSyncProgress(progress);
          setAutoSyncCurrentMonth(currentMonth || "");
        },
        (success, message) => {
          if (success) {
            toast.success(message);
          } else {
            toast.error(message);
          }
        }
      );

      if (result.success) {
        console.log("Auto-sync completed successfully");
      } else {
        console.error("Auto-sync failed:", result.message);
      }
    } catch (error) {
      console.error("Auto-sync error:", error);
      toast.error("Auto-sync failed. Please try manual sync from settings.");
    } finally {
      setIsAutoSyncing(false);
      setAutoSyncProgress(0);
      setAutoSyncCurrentMonth("");
    }
  };

  useEffect(() => {
    const checkProfileStatus = async () => {
      try {
        // Get user ID first
        await getUser();

        // Fetch profile status from API
        const response = await fetch("/api/user-profile/status");

        // If not authenticated, redirect to login
        console.log(response);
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

        // If profile is not complete, redirect to onboarding
        if (!data.profileCompleted) {
          router.push("/onboarding");
          return;
        }

        setIsLoading(false);
      } catch (err) {
        console.error("Error checking profile status:", err);
        setError("Failed to load settings. Please try again.");
        setIsLoading(false);
      }
    };

    checkProfileStatus();
  }, [router]);

  // Handle auto-selection of newly connected instance
  useEffect(() => {
    const handleNewInstanceSelection = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const instanceId = urlParams.get("instanceId");
      const success = urlParams.get("success");

      if (
        success === "netsuite_connected" &&
        instanceId &&
        instances.length > 0
      ) {
        // Find the newly connected instance
        const newInstance = instances.find(
          (instance) => instance.id === instanceId
        );

        if (newInstance) {
          // Auto-select the newly connected instance
          selectInstance(newInstance);
          console.log(
            "Auto-selected newly connected instance:",
            newInstance.netsuite_company
          );

          // Show success message
          toast.success(
            `Successfully connected to ${newInstance.netsuite_company}!`
          );

          // to sync last 3 months of data for the new instance, uncomment this line below
          // await performAutoSync(newInstance);

          // Clean up the URL parameters
          const newUrl = new URL(window.location.href);
          newUrl.searchParams.delete("instanceId");
          newUrl.searchParams.delete("success");
          window.history.replaceState({}, "", newUrl.toString());
        }
      }
    };

    // Only run this after instances have been loaded
    if (instances.length > 0) {
      handleNewInstanceSelection();
    }
  }, [instances, selectInstance]);

  // Monitor selectedInstance changes to update demo mode
  useEffect(() => {
    if (selectedInstance) {
      console.log("Selected instance changed:", selectedInstance.id);
      // The isDemoMode will automatically update since it's derived from selectedInstance
      // You can add any additional logic here if needed when instance changes
    }
  }, [selectedInstance]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white p-4">
        <div className="text-center max-w-md w-full">
          <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="w-full sm:w-auto bg-[#0074C7] hover:bg-[#081D40] text-white font-medium py-2 px-4 rounded-md transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // Auto-sync loading overlay
  if (isAutoSyncing) {
    return (
      <div className="fixed inset-0 bg-white/90 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-white border border-border rounded-lg shadow-lg p-6 sm:p-8 max-w-md w-full mx-4">
          <div className="flex flex-col items-center space-y-4">
            <div className="w-12 h-12 bg-[#0074C7] rounded-lg flex items-center justify-center">
              <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            </div>

            <div className="text-center space-y-2">
              <h3 className="font-semibold text-slate-800 text-lg">
                Syncing Financial Data
              </h3>
              <p className="text-sm text-slate-600">
                Automatically syncing last 3 months of data for{" "}
                {selectedInstance?.netsuite_company}
              </p>
              {autoSyncCurrentMonth && (
                <p className="text-sm text-slate-600">
                  Processing {autoSyncCurrentMonth}
                </p>
              )}
            </div>

            <div className="w-full space-y-2">
              <div className="w-full bg-secondary rounded-full h-2">
                <div
                  className="bg-[#0074C7] h-2 rounded-full transition-all duration-300"
                  style={{ width: `${autoSyncProgress}%` }}
                ></div>
              </div>
              <p className="text-xs text-slate-500 text-center">
                {autoSyncProgress}% complete
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-1 overflow-auto">
        {isLoading ? (
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0074C7] mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading settings...</p>
            </div>
          </div>
        ) : (
          <BlurryFeature
            message="Add netsuite company to use Finance Reports feature"
            subMessage="Connect your NetSuite account to access the full Finance Reports functionality"
            className={isDemoMode ? "hidden" : ""}
          >
            <UpdateSourceData />
          </BlurryFeature>
        )}
      </main>
    </div>
  );
}
