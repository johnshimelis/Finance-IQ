"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { LoadingScreen } from "@/components/ui/loading";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useDateContext } from "@/app/context/DateContext";
import { cn } from "@/lib/utils";
import Board from "../../componenets/board";
import { Calendar } from "lucide-react";
import { BoardFinanceProvider } from "../../componenets/BoardFinanceContext";
import { useUnsavedChangesGuard } from "../../componenets/hooks/useUnsavedChangesGuard";
import { UnsavedChangesDialog } from "../../componenets/components/UnsavedChangesDialog";
import { FeedbackButton } from "@/components/ui/feedback-button";
import { createClient } from "@/utils/supabase/client";
import { SavedBoard } from "@/app/api/saved-boards/route";

export default function IndividualDashboardPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [dashboard, setDashboard] = useState<SavedBoard | null>(null);
  const [timeWindowDisplay, setTimeWindowDisplay] = useState<string>("Loading...");
  const [dataStatus, setDataStatus] = useState<string>("checking");
  const [isPublicView, setIsPublicView] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<string | null>(null);

  const router = useRouter();
  const params = useParams();
  const dashboardId = params.id as string;

  // Navigation guard for unsaved changes
  const {
    navigateWithGuard,
    handleSaveAndContinue,
    handleDiscardAndContinue,
    handleCancelNavigation,
  } = useUnsavedChangesGuard({
    hasUnsavedChanges,
    onSave: async () => {
      // Trigger save board event
      const event = new CustomEvent("save-board");
      window.dispatchEvent(event);
      // Wait a bit for the save to complete
      await new Promise((resolve) => setTimeout(resolve, 1000));
    },
    onDiscard: () => {
      // Reset unsaved changes state
      setHasUnsavedChanges(false);
    },
  });

  // Get time range settings from global DateContext
  const {
    year,
    month,
    viewMode,
    activeQuarter,
    startDate,
    endDate,
    isInitialized,
  } = useDateContext();

  // Function to calculate time window display from filtered data
  const calculateTimeWindow = useCallback((data: { [key: string]: any[] }) => {
    const periods = Object.keys(data);
    if (periods.length === 0) return "No data available for selected time range";

    // Sort periods chronologically
    periods.sort((a, b) => {
      const [aMonth, aYear] = a.split("-");
      const [bMonth, bYear] = b.split("-");

      if (aYear !== bYear) {
        return parseInt(aYear) - parseInt(bYear);
      }

      const monthOrder = {
        january: 0, february: 1, march: 2, april: 3, may: 4, june: 5,
        july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
      };

      return (
        monthOrder[aMonth.toLowerCase() as keyof typeof monthOrder] -
        monthOrder[bMonth.toLowerCase() as keyof typeof monthOrder]
      );
    });

    const firstPeriod = periods[0];
    const lastPeriod = periods[periods.length - 1];

    // Format the display
    const formatPeriod = (period: string) => {
      const [month, year] = period.split("-");
      const monthName = month.charAt(0).toUpperCase() + month.slice(1);
      return `${monthName} ${year}`;
    };

    if (firstPeriod === lastPeriod) {
      return formatPeriod(firstPeriod);
    } else {
      return `${formatPeriod(firstPeriod)} - ${formatPeriod(lastPeriod)}`;
    }
  }, []);

  // Load dashboard data
  const loadDashboard = useCallback(async () => {
    if (!dashboardId) {
      setError("Dashboard ID is required");
      setIsLoading(false);
      return;
    }

    try {
      // Fetch dashboard data
      const response = await fetch(`/api/saved-boards?boardId=${dashboardId}`);
      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || "Failed to load dashboard");
      }

      setDashboard(data.data);
      setIsLoading(false);
    } catch (err: any) {
      console.error("Error loading dashboard:", err);
      setError(err.message || "Failed to load dashboard");
      setIsLoading(false);
    }
  }, [dashboardId]);

  // Listen for public view toggle events
  useEffect(() => {
    const handlePublicViewToggle = () => {
      console.log("📢 Dashboard page received toggle-public-view event");
      setIsPublicView((prev) => !prev);
    };

    window.addEventListener("toggle-public-view", handlePublicViewToggle);
    return () => {
      window.removeEventListener("toggle-public-view", handlePublicViewToggle);
    };
  }, []);

  // Listen for unsaved changes dialog events
  useEffect(() => {
    const handleShowUnsavedDialog = (event: CustomEvent) => {
      setPendingNavigation(event.detail.pendingPath);
      setShowUnsavedDialog(true);
    };

    window.addEventListener(
      "show-unsaved-changes-dialog",
      handleShowUnsavedDialog as EventListener
    );
    return () => {
      window.removeEventListener(
        "show-unsaved-changes-dialog",
        handleShowUnsavedDialog as EventListener
      );
    };
  }, []);

  // Listen for navigation events from navbar
  useEffect(() => {
    const handleNavigateToTab = (event: CustomEvent) => {
      // Only intercept navigation if there are unsaved changes
      if (hasUnsavedChanges) {
        event.preventDefault();
        const targetPath = event.detail.path;
        navigateWithGuard(targetPath);
      } else {
        // If no unsaved changes, proceed with navigation
        const targetPath = event.detail.path;
        router.push(targetPath);
      }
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
  }, [navigateWithGuard, hasUnsavedChanges]);

  // Setup global time window update function
  useEffect(() => {
    (window as any).updateBoardTimeWindow = (data: any) => {
      if (data && Object.keys(data).length > 0) {
        try {
          const timeWindow = calculateTimeWindow(data);
          console.log("Global update - Calculated time window from filtered data:", timeWindow);
          setTimeWindowDisplay(timeWindow);
          setDataStatus("loaded");
        } catch (error) {
          console.error("Error in global time window update:", error);
          setDataStatus("error");
        }
      }
    };

    return () => {
      delete (window as any).updateBoardTimeWindow;
    };
  }, [calculateTimeWindow]);

  useEffect(() => {
    const checkProfileStatusAndLoadDashboard = async () => {
      try {
        // Check profile status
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

        // Fetch user details
        const userResponse = await fetch("/api/user");
        if (!userResponse.ok) {
          throw new Error("Failed to fetch user details");
        }

        const userData = await userResponse.json();
        setUser(userData.user);

        // Load dashboard
        await loadDashboard();
      } catch (err) {
        console.error("Error checking profile status:", err);
        setError("Failed to load dashboard. Please try again.");
        setIsLoading(false);
      }
    };

    checkProfileStatusAndLoadDashboard();
  }, [router, loadDashboard]);

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 bg-[#3788d8] hover:bg-[#3265b8] text-white font-medium py-2 px-4 rounded-md transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <p className="text-muted-foreground">Dashboard not found</p>
        </div>
      </div>
    );
  }

  // Get dashboard context information
  const dashboardContext = {
    type: dashboard.category,
    selectedValue: dashboard.board_config?.selectedValue,
    selectedValueName: dashboard.board_config?.selectedValueName,
  };

  return (
    <div className="flex h-screen flex-col">
      <div className="flex flex-1 overflow-hidden">
        <main className="flex-1 overflow-auto bg-muted dark:bg-gray-900">
          <div className="max-w-full relative">
            {/* Unified Sticky Header */}
            <div className="sticky top-0 z-40 bg-white dark:bg-gray-800 border-b border-border dark:border-gray-700 shadow-sm">
              <div className="px-4 sm:px-6 py-3">
                <div className="flex items-center justify-between">
                  {/* Left side - Title and Context */}
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <h1 className="text-md sm:text-3xl font-bold text-foreground">
                        {dashboard.board_name}
                      </h1>
                      <FeedbackButton
                        feedbackType="page"
                        targetId="individual-dashboard-page"
                        targetName="Individual Dashboard page"
                        variant="outline"
                        size="sm"
                        iconOnly
                      />
                    </div>
                    {dashboard.description && (
                      <p className="text-sm text-muted-foreground">
                        {dashboard.description}
                      </p>
                    )}
                  </div>

                  {/* Desktop and Tablet Layout */}
                  <div className="flex items-center justify-end lg:space-x-3 lg:space-y-0 flex-[2]">
                    {/* Dashboard Context Info */}
                    <div className="flex items-center space-x-3 mr-4">
                      <div className="text-xs text-muted-foreground">
                        <span className="font-medium">
                          {dashboardContext.type?.charAt(0).toUpperCase() + dashboardContext.type?.slice(1)} Dashboard
                        </span>
                        {dashboardContext.selectedValueName && (
                          <>
                            <br />
                            <span>for {dashboardContext.selectedValueName}</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Dashboard Controls */}
                    <div className="flex items-center space-x-3 ml-4">
                      {/* Data Range */}
                      <div className="flex items-center text-xs sm:text-sm text-muted-foreground">
                        <Calendar className="h-4 w-4 mr-2" />
                        <span>
                          Data Range: <br className="sm:hidden" />
                          {dataStatus === "checking" ? (
                            <span className="text-blue-600 dark:text-blue-400">
                              Checking for data...
                            </span>
                          ) : dataStatus === "loading" ? (
                            <span className="text-blue-600 dark:text-blue-400">
                              Loading...
                            </span>
                          ) : dataStatus === "error" ? (
                            <span className="text-red-600 dark:text-red-400">
                              Data unavailable
                            </span>
                          ) : dataStatus === "loaded" ? (
                            timeWindowDisplay === "Loading..." ? (
                              <span className="text-blue-600 dark:text-blue-400">
                                Processing data...
                              </span>
                            ) : timeWindowDisplay === "Data unavailable" ? (
                              <span className="text-red-600 dark:text-red-400">
                                Data unavailable
                              </span>
                            ) : timeWindowDisplay === "No data available" ? (
                              <span className="text-muted-foreground">
                                No data available
                              </span>
                            ) : (
                              timeWindowDisplay
                            )
                          ) : (
                            <span className="text-muted-foreground">
                              Checking...
                            </span>
                          )}
                        </span>
                      </div>

                      {/* Action Buttons */}
                      <div className="hidden md:flex items-center space-x-3">
                        <button
                          id="public-view-toggle"
                          className={cn(
                            "inline-flex items-center px-3 py-2 border shadow-sm text-sm leading-4 font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2",
                            isPublicView
                              ? "border-red-300 text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/30 focus:ring-red-500"
                              : "border-green-300 text-green-700 dark:text-green-300 bg-green-50 dark:bg-green-900/20 hover:bg-green-100 dark:hover:bg-green-900/30 focus:ring-green-500"
                          )}
                          onClick={() => {
                            console.log("🔘 Public view button clicked");
                            const event = new CustomEvent("toggle-public-view");
                            window.dispatchEvent(event);
                          }}
                        >
                          <span id="public-view-text">
                            {isPublicView ? (
                              <>
                                Exit
                                <span className="max-lg:hidden"> Public View</span>
                              </>
                            ) : (
                              <>
                                Public
                                <span className="max-lg:hidden"> View</span>
                              </>
                            )}
                          </span>
                        </button>

                        <button
                          className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-[#0074C7] hover:bg-[#0056a3] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                          onClick={() => {
                            const event = new CustomEvent("add-element");
                            window.dispatchEvent(event);
                          }}
                        >
                          <span>
                            Add <span className="max-lg:hidden">Element</span>
                          </span>
                        </button>

                        <button
                          id="save-board-button"
                          className="inline-flex items-center px-3 py-2 border border-border shadow-sm text-sm leading-4 font-medium rounded-md text-foreground bg-white dark:bg-gray-700 hover:bg-muted dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                          onClick={() => {
                            const event = new CustomEvent("save-board");
                            window.dispatchEvent(event);
                          }}
                        >
                          <span id="save-text">
                            Save
                            <span className="max-lg:hidden"> Board</span>
                          </span>
                        </button>

                        <button
                          className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                          onClick={() => {
                            const event = new CustomEvent("share-board");
                            window.dispatchEvent(event);
                          }}
                        >
                          Share
                          <span className="max-lg:hidden"> Board</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Visual Board Dashboard */}
            <div>
              <BoardFinanceProvider>
                <Board
                  isPublicView={isPublicView}
                  onUnsavedChangesChange={setHasUnsavedChanges}
                  dashboardId={dashboardId}
                  dashboardContext={dashboardContext}
                  initialElements={dashboard.elements}
                  layoutConfig={dashboard.layout_config}
                />
              </BoardFinanceProvider>
            </div>
          </div>
        </main>
      </div>

      {/* Unsaved Changes Dialog */}
      <UnsavedChangesDialog
        isOpen={showUnsavedDialog}
        onClose={() => {
          setShowUnsavedDialog(false);
          setPendingNavigation(null);
          handleCancelNavigation();
        }}
        onSave={() => {
          handleSaveAndContinue();
        }}
        onDiscard={() => {
          handleDiscardAndContinue();
        }}
        pendingPath={pendingNavigation || undefined}
      />
    </div>
  );
}