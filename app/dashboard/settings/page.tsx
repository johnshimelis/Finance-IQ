"use client";

import TokenRefreshDebug from "@/app/components/TokenRefreshDebug";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import UpdateSourceData from "./components/updateSourceMedia";
import BlurryFeature from "@/app/components/blurryFeature";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { toast } from "sonner";
import { syncLast3MonthsData } from "@/app/utils/autoSyncUtils";
import { useDataFetchOAuth2 } from "@/app/hooks/useDataFetchOAuth2";
import { createClient } from "@/utils/supabase/client";
import { Result } from "postcss";
import NetSuiteExpirationBar from "@/components/netsuite-expiration-bar";
import TokenRefreshDebugger from "@/app/components/TokenRefreshDebugger";
import NetSuiteErrorModal from "@/app/components/DuplicateInstanceModal";
import NetSuiteSetupModal from "@/components/NetSuiteSetupModal";

export default function SettingsPage() {
  const [userId, setUserId] = useState("");
  const [autoSyncProgress, setAutoSyncProgress] = useState(0);
  const [autoSyncCurrentMonth, setAutoSyncCurrentMonth] = useState("");
  const [isAutoSyncing, setIsAutoSyncing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorType, setErrorType] = useState<string>("");
  const [showSetupModal, setShowSetupModal] = useState(false);

  const searchParams = useSearchParams();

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
      // Check if error is a 403 error (REST Web Services not enabled)
      if (error && error.includes("REST Web Services not enabled")) {
        setShowSetupModal(true);
      }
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
    // Get user ID when component mounts
    getUser();
  }, []);

  // Handle URL parameters for NetSuite errors
  useEffect(() => {
    const error = searchParams.get("error");

    if (error) {
      // List of critical errors that should show the modal
      const criticalErrors = [
        "duplicate_instance",
        "netsuite_auth_failed",
        "session_expired",
        "invalid_session",
        "token_exchange_failed",
        "token_storage_failed",
      ];

      if (criticalErrors.includes(error)) {
        setErrorType(error);
        setShowErrorModal(true);
        // Clean up URL immediately to prevent showing the modal again on refresh
        const newUrl = new URL(window.location.href);
        newUrl.searchParams.delete("error");
        newUrl.searchParams.delete("error_description");
        newUrl.searchParams.delete("details");
        window.history.replaceState({}, "", newUrl.toString());
      }
    }
  }, [searchParams]);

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
              <p className="text-sm text-slate-200 dark:text-slate-400">
                Automatically syncing last 3 months of data for{" "}
                {selectedInstance?.netsuite_company}
              </p>
              {autoSyncCurrentMonth && (
                <p className="text-sm text-slate-200 dark:text-slate-400">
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
    <div className="flex flex-col min-h-screen dark:text-foreground">
      {/* <NetSuiteExpirationBar /> */}
      <NetSuiteErrorModal
        isOpen={showErrorModal}
        onClose={() => setShowErrorModal(false)}
        errorType={errorType}
      />
      <NetSuiteSetupModal
        isOpen={showSetupModal}
        onClose={() => setShowSetupModal(false)}
        mode="error"
      />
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
            message="Not available for Demo Mode"
            subMessage="Settings are not accessible in demo mode. Please connect a real NetSuite account to access settings."
            className={isDemoMode ? "hidden" : ""}
          >
            <UpdateSourceData />
            {/* <TokenRefreshDebugger /> */}
          </BlurryFeature>
        )}
      </main>
    </div>
  );
}
