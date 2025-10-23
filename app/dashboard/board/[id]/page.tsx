"use client";

import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { LoadingScreen } from "@/components/ui/loading";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useDateContext } from "@/app/context/DateContext";
import { usePageName } from "@/app/context/PageContext";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { cn } from "@/lib/utils";
import Board from "../../componenets/board";
import { Calendar, Share2, Save, Plus, ArrowLeft, Eye } from "lucide-react";
import { BoardFinanceProvider } from "../../componenets/BoardFinanceContext";
import { useUnsavedChangesGuard } from "../../componenets/hooks/useUnsavedChangesGuard";
import { UnsavedChangesDialog } from "../../componenets/components/UnsavedChangesDialog";
import { FeedbackButton } from "@/components/ui/feedback-button";
import { createClient } from "@/utils/supabase/client";
import { SavedBoard } from "@/app/api/saved-boards/route";
import { blockOptions } from "../../shared/blockOptions";
import { dashboardTemplates } from "../../shared/dashboardTemplates";
import { DashboardFilterProvider } from "../contexts/DashboardFilterContext";
import { AnalysisFilterProvider } from "../contexts/AnalysisFilterContext";
import DashboardMetadataSidebar from "../components/DashboardMetadataSidebar";
import RequestEditAccessModal from "@/components/RequestEditAccessModal";
import OwnerNotificationPanel from "@/components/OwnerNotificationPanel";
import CreateFromTemplateModal from "../components/CreateFromTemplateModal";

export default function IndividualDashboardPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [dashboard, setDashboard] = useState<SavedBoard | null>(null);
  const [timeWindowDisplay, setTimeWindowDisplay] =
    useState<string>("Loading...");
  const [dataStatus, setDataStatus] = useState<string>("checking");
  const [isPublicView, setIsPublicView] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<string | null>(
    null
  );
  const [isTemplate, setIsTemplate] = useState(false);
  const [isTemplatePreview, setIsTemplatePreview] = useState(false);
  const [templateData, setTemplateData] = useState<any>(null);
  const [initialFilter, setInitialFilter] = useState<any>(null);
  const [initialFilters, setInitialFilters] = useState<any>({});
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [originalDashboardState, setOriginalDashboardState] = useState<{
    elements: any[];
    periodConfig: any;
    layoutConfig: any;
  } | null>(null);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);

  // Check if current user is the board owner
  const isOwner = user && dashboard && user.id === dashboard.user_id;

  // Handle opening template modal
  const handleOpenTemplateModal = () => {
    if (templateData) {
      setIsTemplateModalOpen(true);
    }
  };

  // Transform dashboard.columns format for AnalysisFilterProvider
  const transformColumnsForProvider = (columns: any) => {
    if (!columns) return undefined;

    // Helper function to get default base columns for each table type
    const getDefaultBaseColumns = (tableType: string) => {
      if (tableType === "kpiDashboard") {
        return {
          name: true,
          result: true,
          status: true,
          direction: true,
        };
      }
      return {
        account_name: true,
        amount: true,
        previous_amount: true,
        variance: true,
        variance_percent: true,
      };
    };

    return {
      incomeStatement: {
        baseColumns:
          columns.incomeStatement?.baseColumns ||
          getDefaultBaseColumns("incomeStatement"),
        dimensionColumns: columns.incomeStatement?.dimensionColumns || {
          dimensionType: null,
          selectedValues: [],
        },
      },
      balanceSheet: {
        baseColumns:
          columns.balanceSheet?.baseColumns ||
          getDefaultBaseColumns("balanceSheet"),
        dimensionColumns: columns.balanceSheet?.dimensionColumns || {
          dimensionType: null,
          selectedValues: [],
        },
      },
      cashFlow: {
        baseColumns:
          columns.cashFlow?.baseColumns || getDefaultBaseColumns("cashFlow"),
        dimensionColumns: columns.cashFlow?.dimensionColumns || {
          dimensionType: null,
          selectedValues: [],
        },
      },
      kpiDashboard: {
        baseColumns:
          columns.kpiDashboard?.baseColumns ||
          getDefaultBaseColumns("kpiDashboard"),
        dimensionColumns: columns.kpiDashboard?.dimensionColumns || {
          dimensionType: null,
          selectedValues: [],
        },
      },
    };
  };

  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const dashboardId = params.id as string;
  const { setPageName, clearPageName } = usePageName();
  const netSuiteContext = useNetSuiteInstance();
  const {
    selectedInstance,
    selectInstance,
    instances,
    hasCheckedInstances,
    refreshInstances,
  } = netSuiteContext || {
    selectedInstance: null,
    selectInstance: () => {},
    instances: [],
    hasCheckedInstances: false,
    refreshInstances: () => Promise.resolve(),
  };

  // Check if demo instance should be selected
  const shouldUseDemoInstance = searchParams.get("demo") === "true";

  // Check if board instance ID is provided in URL (from shared link redirect)
  const boardInstanceIdFromUrl = searchParams.get("boardInstanceId");

  // Check if user came from a public link (should have view-only access)
  const [isFromPublicLink, setIsFromPublicLink] = useState(() => {
    // Initialize from URL parameter immediately to prevent flash of edit buttons
    return searchParams.get("publicLink") === "true";
  });

  // Create stable demo instance object (outside useEffect to prevent recreation)
  const demoInstance = useMemo(
    () => ({
      id: "demo-instance",
      netsuite_company: "Demo View",
      netsuite_role: "demo-role",
      netsuite_entity: "demo-entity",
      created_at: "2024-01-01T00:00:00.000Z", // Fixed timestamp
      updated_at: "2024-01-01T00:00:00.000Z", // Fixed timestamp
    }),
    []
  );

  // Handle demo instance selection when coming from shared board links
  useEffect(() => {
    if (shouldUseDemoInstance) {
      // Immediate action: Set localStorage for instant effect
      localStorage.setItem("selectedNetSuiteInstanceId", "demo-instance");

      // Use the context's selectInstance function immediately

      selectInstance(demoInstance);

      // Trigger custom event immediately for other components

      window.dispatchEvent(
        new CustomEvent("netsuite-instance-changed", {
          detail: { instanceId: "demo-instance", instance: demoInstance },
        })
      );

      // Quick verification (reduced delay)
      setTimeout(() => {
        const currentSelection = localStorage.getItem(
          "selectedNetSuiteInstanceId"
        );

        if (currentSelection !== "demo-instance") {
          localStorage.setItem("selectedNetSuiteInstanceId", "demo-instance");
          selectInstance(demoInstance);
        } else {
        }
      }, 50);

      // Remove the demo parameter from URL to prevent infinite reload
      const url = new URL(window.location.href);
      url.searchParams.delete("demo");
      window.history.replaceState({}, "", url.toString());
    }
  }, [shouldUseDemoInstance, selectInstance, demoInstance]);

  // Handle board instance ID from URL when coming from shared links
  useEffect(() => {
    if (boardInstanceIdFromUrl && !shouldUseDemoInstance) {
      // Find the instance in the user's available instances
      const targetInstance = instances.find(
        (instance) => instance.id === boardInstanceIdFromUrl
      );

      if (targetInstance) {
        // Set localStorage for instant effect
        localStorage.setItem(
          "selectedNetSuiteInstanceId",
          boardInstanceIdFromUrl
        );

        // Use the context's selectInstance function
        selectInstance(targetInstance);

        // Trigger custom event for other components
        window.dispatchEvent(
          new CustomEvent("netsuite-instance-changed", {
            detail: {
              instanceId: boardInstanceIdFromUrl,
              instance: targetInstance,
            },
          })
        );

        // Clean up URL parameter
        const url = new URL(window.location.href);
        url.searchParams.delete("boardInstanceId");
        window.history.replaceState({}, "", url.toString());
      } else {
      }
    }
  }, [
    boardInstanceIdFromUrl,
    shouldUseDemoInstance,
    instances,
    selectInstance,
  ]);

  // Redirect board owner to dashboard when they change their selected instance
  useEffect(() => {
    // Only apply this logic if:
    // 1. User is authenticated
    // 2. User is the board owner (not viewing someone else's board)
    // 3. We have a selected instance
    // 4. We're not in the middle of setting instance from URL
    // 5. We're not using demo instance
    if (
      user &&
      dashboard &&
      user.id === dashboard.user_id &&
      selectedInstance &&
      !boardInstanceIdFromUrl &&
      !shouldUseDemoInstance
    ) {
      // Check if the selected instance is different from the board's instance
      if (selectedInstance.id !== dashboard.instance_id) {
        // Redirect to dashboard/board
        window.location.href = "/dashboard/board";
        return;
      }
    }
  }, [
    user,
    dashboard,
    selectedInstance,
    boardInstanceIdFromUrl,
    shouldUseDemoInstance,
  ]);

  // Set page name immediately for templates and saved boards
  useEffect(() => {
    if (dashboardId?.startsWith("template-")) {
      const templateId = dashboardId.replace("template-", "");
      for (const templateType of dashboardTemplates) {
        const template = templateType.templates.find(
          (t) => t.id === templateId
        );
        if (template) {
          setPageName(`Dashboard Management - ${template.name}`);
          break;
        }
      }
    } else if (dashboardId) {
      // For saved boards, set generic name immediately, will be updated when data loads
      setPageName("Dashboard Management");
    }
  }, [dashboardId, setPageName]);

  // Navigation guard for unsaved changes
  const {
    navigateWithGuard,
    handleSaveAndContinue,
    handleDiscardAndContinue,
    handleCancelNavigation,
  } = useUnsavedChangesGuard({
    hasUnsavedChanges,
    onSave: async () => {
      // Trigger save board event and continue immediately
      const event = new CustomEvent("save-board");
      window.dispatchEvent(event);
      // Don't wait - let the save happen in the background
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

  useEffect(() => {
    const handleClickOutside = (event: any) => {
      const menu = document.getElementById("mobile-menu");
      const button = event.target.closest("button");

      if (
        menu &&
        !menu.contains(event.target as Node) &&
        !button?.contains(event.target as Node)
      ) {
        menu.classList.add("hidden");
      }
    };

    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  // Function to calculate time window display from filtered data
  const calculateTimeWindow = useCallback((data: { [key: string]: any[] }) => {
    const periods = Object.keys(data);
    if (periods.length === 0)
      return "No data available for selected time range";

    // Sort periods chronologically
    periods.sort((a, b) => {
      const [aMonth, aYear] = a.split("-");
      const [bMonth, bYear] = b.split("-");

      if (aYear !== bYear) {
        return parseInt(aYear) - parseInt(bYear);
      }

      const monthOrder = {
        january: 0,
        february: 1,
        march: 2,
        april: 3,
        may: 4,
        june: 5,
        july: 6,
        august: 7,
        september: 8,
        october: 9,
        november: 10,
        december: 11,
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

  // Process dashboard elements to apply current blockOptions dimensions
  const processDashboardElements = useCallback(
    (dashboard: SavedBoard): SavedBoard => {
      if (!dashboard.elements || !Array.isArray(dashboard.elements)) {
        return dashboard;
      }

      const processedElements = dashboard.elements.map((element: any) => {
        const blockOption = blockOptions.find(
          (opt) => opt.type === element.type
        );
        if (blockOption) {
          // Apply current blockOptions dimensions but keep saved position
          return {
            ...element,
            width: blockOption.defaultWidth,
            height: blockOption.defaultHeight,
            minWidth: blockOption.minWidth,
            maxWidth: blockOption.maxWidth,
            minHeight: blockOption.minHeight,
            maxHeight: blockOption.maxHeight,
          };
        }
        return element;
      });

      return {
        ...dashboard,
        elements: processedElements,
        columns: dashboard.columns, // Explicitly preserve columns field
      };
    },
    []
  );

  // Load dashboard data with smart ID detection
  const loadDashboard = useCallback(
    async (retryCount = 0) => {
      if (!dashboardId) {
        setError("Dashboard ID is required");
        setIsLoading(false);
        return;
      }

      try {
        // First, check if this is a template ID
        let foundTemplate = null;
        let foundTemplateData = null;

        // Check if ID starts with 'template-' prefix
        if (dashboardId.startsWith("template-")) {
          const templateId = dashboardId.replace("template-", "");

          for (const templateType of dashboardTemplates) {
            const template = templateType.templates.find(
              (t) => t.id === templateId
            );
            if (template) {
              foundTemplate = templateType;
              foundTemplateData = template;
              break;
            }
          }
        }

        if (foundTemplate && foundTemplateData) {
          setIsTemplate(true);
          setIsTemplatePreview(true);
          setTemplateData({
            template: foundTemplateData,
            templateType: foundTemplate,
          });
          setPageName(foundTemplateData.name);

          const templateDashboard: SavedBoard = {
            user_id: user?.id || "",
            board_name: foundTemplateData.name,
            description: foundTemplateData.description,
            category: foundTemplate.id,
            elements: foundTemplateData.components.map(
              (component: any, index: number) => ({
                id: `${component.type}_${index}`,
                type: component.type,
                title: `${component.type
                  .replace(/([A-Z])/g, " $1")
                  .replace(/^./, (str: string) => str.toUpperCase())}`,
                description: `${component.type} component`,
                width: component.w,
                height: component.h,
                gridPosition: { x: component.x, y: component.y },
                data: {},
                category: foundTemplate.id,
                isVisible: true,
                layout: "comfortable" as const,
              })
            ),
            board_config: {
              selectedType: foundTemplate.id,
              selectedValue: "",
              selectedValueName: "Template Dashboard",
            },
            period_config: {},
            layout_config: {},
            tags: [foundTemplateData.name, foundTemplate.id, "template"],
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };

          // If user came from a public link, override permissions to view-only
          if (isFromPublicLink) {
            templateDashboard.user_permission = {
              role: "viewer",
              can_edit: false,
              can_duplicate: false,
              can_share: false,
            };
          }

          setDashboard(templateDashboard);

          // Capture original dashboard state for reset functionality (templates)
          setOriginalDashboardState({
            elements: JSON.parse(
              JSON.stringify(templateDashboard.elements || [])
            ),
            periodConfig: JSON.parse(
              JSON.stringify(templateDashboard.period_config || {})
            ),
            layoutConfig: JSON.parse(
              JSON.stringify(templateDashboard.layout_config || {})
            ),
          });

          setIsLoading(false);
          return;
        }

        // Not a template ID, try to fetch from database with instance filter
        const instanceId = selectedInstance?.id;
        console.log(
          "Loading dashboard with boardId:",
          dashboardId,
          "instanceId:",
          instanceId
        );
        const response = await fetch(
          `/api/saved-boards?boardId=${dashboardId}${
            instanceId ? `&instanceId=${instanceId}` : ""
          }`
        );

        // Log debug info from response headers
        const debugHeader = response.headers.get("X-Debug-Permissions");
        if (debugHeader) {
        }

        const data = await response.json();

        if (!data.success) {
          // If we get a 404 and we haven't retried yet, and we don't have an instanceId, wait a bit and retry
          if (
            data.error === "Board not found" &&
            retryCount === 0 &&
            !instanceId &&
            hasCheckedInstances
          ) {
            console.log("Board not found, retrying in 500ms...");
            setTimeout(() => {
              loadDashboard(1);
            }, 500);
            return;
          }
          throw new Error(data.error || "Failed to load dashboard");
        }

        // Process dashboard elements to apply current blockOptions dimensions
        const processedDashboard = processDashboardElements(data.data);

        console.log("🔍 Loaded dashboard columns:", processedDashboard.columns);

        // Log the permissions received from API

        // If user came from a public link, override permissions to view-only
        // UNLESS they have a board share (which gives them proper permissions)
        if (isFromPublicLink && !processedDashboard.is_shared) {
          processedDashboard.user_permission = {
            role: "viewer",
            can_edit: false,
            can_duplicate: false,
            can_share: false,
          };
        } else if (isFromPublicLink && processedDashboard.is_shared) {
        }

        setIsTemplate(false);
        setTemplateData(null);
        setDashboard(processedDashboard);

        // Capture original dashboard state for reset functionality
        setOriginalDashboardState({
          elements: JSON.parse(
            JSON.stringify(processedDashboard.elements || [])
          ),
          periodConfig: JSON.parse(
            JSON.stringify(processedDashboard.period_config || {})
          ),
          layoutConfig: JSON.parse(
            JSON.stringify(processedDashboard.layout_config || {})
          ),
        });

        // Set initial filters - prioritize new filters format, fallback to legacy
        if (
          processedDashboard.filters &&
          Object.keys(processedDashboard.filters).length > 0
        ) {
          // New multiple filters format
          setInitialFilters(processedDashboard.filters);
          setInitialFilter(null); // Clear legacy filter
        } else if (processedDashboard.board_config?.selectedValues) {
          // Legacy format - convert to new format
          const legacyFilter = {
            type: processedDashboard.category,
            selectedValues: processedDashboard.board_config.selectedValues,
          };
          const convertedFilters = {
            [`${processedDashboard.category}-filter`]: {
              id: `${processedDashboard.category}-filter`,
              type: processedDashboard.category,
              selectedValues: processedDashboard.board_config.selectedValues,
            },
          };
          setInitialFilters(convertedFilters);
          setInitialFilter(legacyFilter); // Keep for backward compatibility
        } else if (processedDashboard.board_config?.selectedValue) {
          // Legacy single value format - convert to new format
          const legacyFilter = {
            type: processedDashboard.category,
            selectedValues: [
              {
                id: processedDashboard.board_config.selectedValue,
                name:
                  processedDashboard.board_config.selectedValueName ||
                  "Unknown",
              },
            ],
          };
          const convertedFilters = {
            [`${processedDashboard.category}-filter`]: {
              id: `${processedDashboard.category}-filter`,
              type: processedDashboard.category,
              selectedValues: [
                {
                  id: processedDashboard.board_config.selectedValue,
                  name:
                    processedDashboard.board_config.selectedValueName ||
                    "Unknown",
                },
              ],
            },
          };
          setInitialFilters(convertedFilters);
          setInitialFilter(legacyFilter); // Keep for backward compatibility
        } else {
          // No filters
          setInitialFilters({});
          setInitialFilter(null);
        }

        setPageName(processedDashboard.board_name || "Untitled Board");
        setIsLoading(false);
      } catch (err: any) {
        console.error("Error loading dashboard:", err);
        setError(err.message || "Failed to load dashboard");
        setIsLoading(false);
      }
    },
    [
      dashboardId,
      processDashboardElements,
      selectedInstance?.id,
      hasCheckedInstances,
    ]
  );

  // Listen for public view toggle events
  useEffect(() => {
    const handlePublicViewToggle = () => {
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

  // Listen for dashboard filters updated events
  useEffect(() => {
    const handleDashboardFiltersUpdated = (event: CustomEvent) => {
      // Reload the dashboard to get the updated data
      loadDashboard();
    };

    window.addEventListener(
      "dashboard-filters-updated",
      handleDashboardFiltersUpdated as EventListener
    );
    return () => {
      window.removeEventListener(
        "dashboard-filters-updated",
        handleDashboardFiltersUpdated as EventListener
      );
    };
  }, [loadDashboard]);

  // Listen for dashboard permission updated events
  useEffect(() => {
    const handleDashboardPermissionUpdated = (event: CustomEvent) => {
      // Reload the dashboard to get the updated permissions
      loadDashboard();
    };

    window.addEventListener(
      "dashboard-permission-updated",
      handleDashboardPermissionUpdated as EventListener
    );
    return () => {
      window.removeEventListener(
        "dashboard-permission-updated",
        handleDashboardPermissionUpdated as EventListener
      );
    };
  }, [loadDashboard]);

  // Add a more robust time window update mechanism
  // Note: This now works with filtered data from BoardFinanceContext
  const updateTimeWindowFromBoardData = useCallback(() => {
    const boardDataStatus = document.getElementById("board-data-status");
    if (boardDataStatus && boardDataStatus.dataset.financialData) {
      try {
        const financialData = JSON.parse(boardDataStatus.dataset.financialData);
        if (Object.keys(financialData).length > 0) {
          const timeWindow = calculateTimeWindow(financialData);

          setTimeWindowDisplay(timeWindow);
          setDataStatus("loaded");
          return true; // Successfully updated
        }
      } catch (error) {
        console.error("Error in robust time window update:", error);
        setDataStatus("error");
      }
    }
    return false; // Failed to update
  }, [calculateTimeWindow]);

  // Setup global time window update function
  useEffect(() => {
    (window as any).updateBoardTimeWindow = (data: any) => {
      if (data && Object.keys(data).length > 0) {
        try {
          const timeWindow = calculateTimeWindow(data);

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

  // Update page name when dashboard data changes
  useEffect(() => {
    if (dashboard?.board_name) {
      setPageName(dashboard.board_name);
    }
  }, [dashboard?.board_name, setPageName]);

  // Clear page name on unmount or error
  useEffect(() => {
    return () => {
      clearPageName();
    };
  }, [clearPageName]);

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

        // Wait for instances to be loaded before loading dashboard
        if (hasCheckedInstances) {
          await loadDashboard();
        }
      } catch (err) {
        console.error("Error checking profile status:", err);
        setError("Failed to load dashboard. Please try again.");
        setIsLoading(false);
      }
    };

    checkProfileStatusAndLoadDashboard();
  }, [router, loadDashboard, hasCheckedInstances]);

  // Load dashboard when instances become available
  useEffect(() => {
    if (hasCheckedInstances && user && !dashboard && !isLoading) {
      console.log("Instances loaded, loading dashboard now");
      loadDashboard();
    }
  }, [hasCheckedInstances, user, dashboard, isLoading, loadDashboard]);

  // Listen for save status updates from the board
  useEffect(() => {
    const updateSaveStatus = () => {
      const saveStatusElement = document.getElementById("save-status-display");
      const saveButton = document.getElementById("save-board-button");
      const saveIcon = document.getElementById("save-icon");
      const saveText = document.getElementById("save-text");

      if (saveStatusElement && saveButton && saveIcon && saveText) {
        // Check if board save status is available
        const boardSaveStatus = document.getElementById("board-save-status");
        if (boardSaveStatus) {
          const isSaving = boardSaveStatus.dataset.saving === "true";
          const saveStatus = boardSaveStatus.dataset.status;
          const hasError = boardSaveStatus.dataset.error;

          if (isSaving) {
            saveStatusElement.innerHTML = `
              <div class="flex items-center space-x-2 text-sm text-blue-600 dark:text-blue-400">
                <svg class="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Saving board...</span>
              </div>
            `;
            (saveButton as HTMLButtonElement).disabled = true;
            saveButton.className =
              "inline-flex items-center px-3 py-2 border shadow-sm text-sm leading-4 font-medium rounded-md cursor-not-allowed";
            saveText.textContent = "Saving...";
          } else if (hasError) {
            saveStatusElement.innerHTML = `
              <div class="flex items-center space-x-2 text-sm text-red-600 dark:text-red-400">
                <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
                <span>Save failed</span>
              </div>
            `;
            (saveButton as HTMLButtonElement).disabled = false;
            saveButton.className =
              "inline-flex items-center px-3 py-2 border border-border shadow-sm text-sm leading-4 font-medium rounded-md text-foreground bg-white dark:bg-gray-700 hover:bg-muted dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500";
            saveText.textContent = "Save Board";
          } else if (saveStatus === "saved") {
            saveStatusElement.innerHTML = `
              <div class="flex items-center space-x-2 text-sm text-green-600 dark:text-green-400">
                <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                </svg>
                <span>Board saved!</span>
              </div>
            `;
            (saveButton as HTMLButtonElement).disabled = false;
            saveButton.className =
              "inline-flex items-center px-3 py-2 border border-border shadow-sm text-sm leading-4 font-medium rounded-md text-foreground bg-white dark:bg-gray-700 hover:bg-muted dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500";
            saveText.textContent = "Save Board";
          } else {
            // Show unsaved changes indicator
            if (hasUnsavedChanges) {
              saveStatusElement.innerHTML = `
                <div class="flex items-center space-x-2 text-sm text-amber-600 dark:text-amber-400">
                  <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
                  </svg>
                  <span>Unsaved changes</span>
                </div>
              `;
              saveButton.className =
                "inline-flex items-center px-3 py-2 border border-amber-300 shadow-sm text-sm leading-4 font-medium rounded-md text-amber-700 bg-amber-50 dark:bg-amber-900/20 hover:bg-amber-100 dark:hover:bg-amber-900/30 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500";
              saveText.textContent = "Save Board *";
            } else {
              saveStatusElement.innerHTML = `
                <div class="text-sm text-muted-foreground">
                </div>
              `;
              saveButton.className =
                "inline-flex items-center px-3 py-2 border border-border shadow-sm text-sm leading-4 font-medium rounded-md text-foreground bg-white dark:bg-gray-700 hover:bg-muted dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500";
              saveText.textContent = "Save Board";
            }
            (saveButton as HTMLButtonElement).disabled = false;
          }
        }
      }
    };

    // Update save status immediately and then set up an interval
    updateSaveStatus();
    const interval = setInterval(updateSaveStatus, 500);

    return () => clearInterval(interval);
  }, [hasUnsavedChanges]);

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
    <DashboardFilterProvider
      initialFilter={initialFilter}
      initialFilters={initialFilters}
    >
      <div className="flex h-screen flex-col">
        <div className="flex flex-1 overflow-hidden">
          <main className="flex-1 overflow-auto bg-muted dark:bg-gray-900">
            <div className="flex h-full">
              {/* Main Content Area */}
              <div className="flex-1 flex flex-col min-h-0">
                <div className="max-w-full relative">
                  {/* Unified Sticky Header */}

                  <div className="sticky top-0 z-40 bg-white dark:bg-gray-800 border-b border-border dark:border-gray-700 shadow-sm ">
                    <div className="px-4 sm:px-6 py-4 ">
                      <div className="flex items-center justify-between mb-4 lg:space-y-0 ">
                        <div className="flex items-center gap-10 flex-1">
                          <div className="flex items-center gap-4">
                            <button
                              onClick={() =>
                                navigateWithGuard("/dashboard/board")
                              }
                              className="inline-flex items-center px-3 py-2 border border-border shadow-sm text-sm leading-4 font-medium rounded-md text-foreground bg-white dark:bg-gray-700 hover:bg-muted dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                              title="Back to Dashboard"
                            >
                              <ArrowLeft className="h-4 w-4 mr-2" />
                              <span className="max-sm:hidden">Back</span>
                            </button>
                            {isTemplatePreview && (
                              <button
                                onClick={handleOpenTemplateModal}
                                className="inline-flex items-center px-3 py-2 border border-transparent shadow-sm text-sm leading-4 font-medium rounded-md text-white bg-[#0074C7] hover:bg-[#0056a3] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                                title="Use this template to create a dashboard"
                              >
                                <Plus className="h-4 w-4 mr-2" />
                                <span className="max-sm:hidden">
                                  Use Template
                                </span>
                              </button>
                            )}
                            <div className="flex items-center gap-2">
                              <h1 className="text-md sm:text-3xl font-bold text-foreground">
                                {dashboard?.board_name || "Untitled Board"}
                              </h1>
                              <FeedbackButton
                                feedbackType="page"
                                targetId="visual-board-page"
                                targetName="Visual Board page"
                                variant="outline"
                                size="sm"
                                iconOnly
                              />
                            </div>
                          </div>
                        </div>

                        {/* Desktop and Tablet Layout */}
                        <div className="flex items-center justify-end lg:space-x-3 lg:space-y-0 flex-[2]">
                          {/* Dashboard Controls */}
                          <div className="flex items-center space-x-3 ml-4 mr-20">
                            {/* Data Range */}
                            {/* <div className="flex items-center text-xs sm:text-sm text-muted-foreground">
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
                                  ) : timeWindowDisplay ===
                                    "Data unavailable" ? (
                                    <span className="text-red-600 dark:text-red-400">
                                      Data unavailable
                                    </span>
                                  ) : timeWindowDisplay ===
                                    "No data available" ? (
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
                            </div> */}

                            {/* Mobile: Primary button + overflow menu */}
                            <div className="flex items-center gap-2 md:hidden">
                              <div className="relative">
                                <button
                                  className="inline-flex items-center px-2 py-2 border border-border shadow-sm text-sm font-medium rounded-md text-foreground bg-white dark:bg-gray-700 hover:bg-muted dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                                  onClick={() => {
                                    const menu =
                                      document.getElementById("mobile-menu");
                                    menu?.classList.toggle("hidden");
                                  }}
                                >
                                  <svg
                                    className="h-4 w-4"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      stroke="currentColor"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M12 6h.01M12 12h.01M12 18h.01"
                                    ></path>
                                  </svg>
                                </button>

                                <div
                                  id="mobile-menu"
                                  className="hidden absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 border border-border rounded-md shadow-lg z-50"
                                >
                                  <div className="py-1">
                                    {/* Save Status Display - hide on mobile */}
                                    <div
                                      id="save-status-display"
                                      className="text-sm text-muted-foreground hidden sm:block"
                                    ></div>

                                    {dashboard.user_permission?.can_edit && (
                                      <button
                                        className="flex items-center w-full px-4 py-2 text-sm text-left text-[#0074C7] dark:text-blue-400 hover:bg-muted dark:hover:bg-gray-700 "
                                        onClick={() => {
                                          const event = new CustomEvent(
                                            "add-element"
                                          );
                                          window.dispatchEvent(event);
                                          document
                                            .getElementById("mobile-menu")
                                            ?.classList.add("hidden");
                                        }}
                                      >
                                        <svg
                                          className="h-4 w-4 mr-3"
                                          fill="none"
                                          viewBox="0 0 24 24"
                                        >
                                          <path
                                            stroke="currentColor"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M12 4v16m8-8H4"
                                          ></path>
                                        </svg>
                                        Add Element
                                      </button>
                                    )}
                                    {dashboard.user_permission?.can_edit && (
                                      <button
                                        className={cn(
                                          "flex items-center w-full px-4 py-2 text-sm text-left hover:bg-muted dark:hover:bg-gray-700",
                                          isPublicView
                                            ? "text-red-700"
                                            : "text-green-700"
                                        )}
                                        onClick={() => {
                                          const event = new CustomEvent(
                                            "toggle-public-view"
                                          );
                                          window.dispatchEvent(event);
                                          document
                                            .getElementById("mobile-menu")
                                            ?.classList.add("hidden");
                                        }}
                                      >
                                        {isPublicView ? (
                                          <svg
                                            className="h-4 w-4 mr-3"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                          >
                                            <path
                                              stroke="currentColor"
                                              strokeLinecap="round"
                                              strokeLinejoin="round"
                                              strokeWidth={2}
                                              d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21"
                                            ></path>
                                          </svg>
                                        ) : (
                                          <svg
                                            className="h-4 w-4 mr-3"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                          >
                                            <path
                                              stroke="currentColor"
                                              strokeLinecap="round"
                                              strokeLinejoin="round"
                                              strokeWidth={2}
                                              d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                                            ></path>
                                            <path
                                              stroke="currentColor"
                                              strokeLinecap="round"
                                              strokeLinejoin="round"
                                              strokeWidth={2}
                                              d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                                            ></path>
                                          </svg>
                                        )}
                                        {isPublicView
                                          ? "Exit Public View"
                                          : "Public View"}
                                      </button>
                                    )}

                                    {dashboard.user_permission?.can_edit && (
                                      <>
                                        <button
                                          className={`flex items-center w-full px-4 py-2 text-sm text-left hover:bg-muted dark:hover:bg-gray-700 ${
                                            hasUnsavedChanges
                                              ? "text-amber-700 dark:text-amber-400"
                                              : "text-foreground"
                                          }`}
                                          onClick={() => {
                                            const event = new CustomEvent(
                                              "save-board"
                                            );
                                            window.dispatchEvent(event);
                                            document
                                              .getElementById("mobile-menu")
                                              ?.classList.add("hidden");
                                          }}
                                        >
                                          <svg
                                            className="h-4 w-4 mr-3"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                          >
                                            <path
                                              stroke="currentColor"
                                              strokeLinecap="round"
                                              strokeLinejoin="round"
                                              strokeWidth={2}
                                              d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"
                                            ></path>
                                          </svg>
                                          Save Board
                                          {hasUnsavedChanges ? " *" : ""}
                                        </button>

                                        <button
                                          className="flex items-center w-full px-4 py-2 text-sm text-left text-foreground hover:bg-muted dark:hover:bg-gray-700"
                                          onClick={() => {
                                            const event = new CustomEvent(
                                              "reset-board"
                                            );
                                            window.dispatchEvent(event);
                                            document
                                              .getElementById("mobile-menu")
                                              ?.classList.add("hidden");
                                          }}
                                        >
                                          <svg
                                            className="h-4 w-4 mr-3"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                          >
                                            <path
                                              stroke="currentColor"
                                              strokeLinecap="round"
                                              strokeLinejoin="round"
                                              strokeWidth={2}
                                              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                                            ></path>
                                          </svg>
                                          Reset Layout
                                        </button>

                                        <button
                                          className="flex items-center w-full px-4 py-2 text-sm text-left text-gray-700 hover:bg-gray-50"
                                          onClick={() => {
                                            const event = new CustomEvent(
                                              "share-board"
                                            );
                                            window.dispatchEvent(event);
                                            document
                                              .getElementById("mobile-menu")
                                              ?.classList.add("hidden");
                                          }}
                                        >
                                          <svg
                                            className="h-4 w-4 mr-3"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                          >
                                            <path
                                              stroke="currentColor"
                                              strokeLinecap="round"
                                              strokeLinejoin="round"
                                              strokeWidth={2}
                                              d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z"
                                            ></path>
                                          </svg>
                                          Share Board
                                        </button>
                                      </>
                                    )}

                                    {/* Request Edit Access button for view-only users */}
                                    {!dashboard.user_permission?.can_edit &&
                                      !isTemplatePreview && (
                                        <button
                                          className="flex items-center w-full px-4 py-2 text-sm text-left text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20"
                                          onClick={() => {
                                            setShowRequestModal(true);
                                            document
                                              .getElementById("mobile-menu")
                                              ?.classList.add("hidden");
                                          }}
                                        >
                                          <svg
                                            className="h-4 w-4 mr-3"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                          >
                                            <path
                                              stroke="currentColor"
                                              strokeLinecap="round"
                                              strokeLinejoin="round"
                                              strokeWidth={2}
                                              d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                                            />
                                          </svg>
                                          Request Edit Access
                                        </button>
                                      )}

                                    {/* Dashboard Details Button */}
                                    <button
                                      className="flex items-center w-full px-4 py-2 text-sm text-left text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                                      onClick={() => {
                                        // Open the sidebar by triggering the mobile open state
                                        const sidebarComponent =
                                          document.querySelector(
                                            '[data-sidebar="dashboard-metadata"]'
                                          );
                                        if (sidebarComponent) {
                                          // Dispatch a custom event to open the sidebar
                                          const event = new CustomEvent(
                                            "open-dashboard-sidebar"
                                          );
                                          window.dispatchEvent(event);
                                        }
                                        document
                                          .getElementById("mobile-menu")
                                          ?.classList.add("hidden");
                                      }}
                                    >
                                      <svg
                                        className="h-4 w-4 mr-3"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                      >
                                        <path
                                          stroke="currentColor"
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                          strokeWidth={2}
                                          d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                        ></path>
                                      </svg>
                                      Dashboard Details
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Desktop: All buttons visible */}
                            <div className="hidden md:flex items-center space-x-3">
                              {dashboard.user_permission?.can_edit && (
                                <button
                                  id="public-view-toggle"
                                  className={cn(
                                    "inline-flex items-center px-3 py-2 border shadow-sm text-sm leading-4 font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2",
                                    isPublicView
                                      ? "border-red-300 text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/30 focus:ring-red-500"
                                      : "border-green-300 text-green-700 dark:text-green-300 bg-green-50 dark:bg-green-900/20 hover:bg-green-100 dark:hover:bg-green-900/30 focus:ring-green-500"
                                  )}
                                  onClick={() => {
                                    const event = new CustomEvent(
                                      "toggle-public-view"
                                    );
                                    window.dispatchEvent(event);
                                  }}
                                >
                                  {/* Your existing public view button content */}
                                  {isPublicView ? (
                                    <svg
                                      className="h-4 w-4 mr-2"
                                      fill="none"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        stroke="currentColor"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21"
                                      ></path>
                                    </svg>
                                  ) : (
                                    <svg
                                      className="h-4 w-4 mr-2"
                                      fill="none"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        stroke="currentColor"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                                      ></path>
                                      <path
                                        stroke="currentColor"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                                      ></path>
                                    </svg>
                                  )}
                                  <span id="public-view-text">
                                    {isPublicView ? (
                                      <>
                                        Exit
                                        <span className="max-lg:hidden">
                                          {" "}
                                          Public View
                                        </span>
                                      </>
                                    ) : (
                                      <>
                                        Public
                                        <span className="max-lg:hidden">
                                          {" "}
                                          View
                                        </span>
                                      </>
                                    )}
                                  </span>
                                </button>
                              )}

                              {/* Keep your existing Add Element, Save, and Share buttons exactly as they are */}
                              {dashboard.user_permission?.can_edit && (
                                <>
                                  <button
                                    className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-[#0074C7] hover:bg-[#0056a3] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                                    onClick={() => {
                                      const event = new CustomEvent(
                                        "add-element"
                                      );
                                      window.dispatchEvent(event);
                                    }}
                                  >
                                    <svg
                                      className="h-4 w-4 mr-2"
                                      fill="none"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        stroke="currentColor"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M12 4v16m8-8H4"
                                      ></path>
                                    </svg>
                                    <span>
                                      Add{" "}
                                      <span className="max-lg:hidden">
                                        Element
                                      </span>
                                    </span>
                                  </button>

                                  <button
                                    id="save-board-button"
                                    className="inline-flex items-center px-3 py-2 border border-border shadow-sm text-sm leading-4 font-medium rounded-md text-foreground bg-white dark:bg-gray-700 hover:bg-muted dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                                    onClick={() => {
                                      const event = new CustomEvent(
                                        "save-board"
                                      );
                                      window.dispatchEvent(event);
                                    }}
                                  >
                                    <svg
                                      id="save-icon"
                                      className="h-4 w-4 mr-2"
                                      fill="none"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        stroke="currentColor"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"
                                      ></path>
                                    </svg>
                                    <span id="save-text">
                                      Save
                                      <span className="max-lg:hidden">
                                        {" "}
                                        Board
                                      </span>
                                    </span>
                                  </button>

                                  <button
                                    className="inline-flex items-center px-3 py-2 border border-border shadow-sm text-sm leading-4 font-medium rounded-md text-foreground bg-white dark:bg-gray-700 hover:bg-muted dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                                    onClick={() => {
                                      const event = new CustomEvent(
                                        "reset-board"
                                      );
                                      window.dispatchEvent(event);
                                    }}
                                    title="Reset all elements to their default positions"
                                  >
                                    <svg
                                      className="h-4 w-4 mr-2"
                                      fill="none"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        stroke="currentColor"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                                      ></path>
                                    </svg>
                                    Reset
                                    <span className="max-lg:hidden">
                                      {" "}
                                      Layout
                                    </span>
                                  </button>

                                  <button
                                    className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                                    onClick={() => {
                                      const event = new CustomEvent(
                                        "share-board"
                                      );
                                      window.dispatchEvent(event);
                                    }}
                                  >
                                    <svg
                                      className="h-4 w-4 mr-2"
                                      fill="none"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        stroke="currentColor"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z"
                                      ></path>
                                    </svg>
                                    Share
                                    <span className="max-lg:hidden">
                                      {" "}
                                      Board
                                    </span>
                                  </button>
                                </>
                              )}

                              {/* Request Edit Access button for view-only users */}
                              {!dashboard.user_permission?.can_edit &&
                                !isTemplatePreview && (
                                  <button
                                    className="inline-flex items-center px-3 py-2 border border-amber-300 shadow-sm text-sm leading-4 font-medium rounded-md text-amber-700 bg-amber-50 dark:bg-amber-900/20 hover:bg-amber-100 dark:hover:bg-amber-900/30 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500"
                                    onClick={() => setShowRequestModal(true)}
                                  >
                                    <svg
                                      className="h-4 w-4 mr-2"
                                      fill="none"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        stroke="currentColor"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                                      />
                                    </svg>
                                    <span>
                                      Request
                                      <span className="max-lg:hidden">
                                        {" "}
                                        Edit{" "}
                                      </span>
                                      Access
                                    </span>
                                  </button>
                                )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Visual Board Dashboard */}
                  <div className="flex-1 overflow-auto min-h-0">
                    <div className="relative h-full">
                      {/* Board Content - Full Width */}
                      <div className="w-full h-full">
                        {/* Owner Notification Panel */}
                        {/* {dashboard.id && (
                          <OwnerNotificationPanel
                            boardId={dashboard.id}
                            isOwner={isOwner}
                          />
                        )} */}

                        <BoardFinanceProvider
                          boardOwnerId={dashboard.user_id}
                          boardInstanceId={dashboard.instance_id}
                          boardId={dashboard.id}
                        >
                          {(() => {
                            const initialColumnsData =
                              transformColumnsForProvider(dashboard?.columns);
                            console.log(
                              "🔍 Transformed columns for provider:",
                              initialColumnsData
                            );
                            return (
                              <AnalysisFilterProvider
                                initialColumns={initialColumnsData}
                              >
                                <Board
                                  elements={dashboard.elements}
                                  periodConfig={dashboard.period_config}
                                  layoutConfig={dashboard.layout_config}
                                  isPublicView={isPublicView}
                                  onUnsavedChangesChange={setHasUnsavedChanges}
                                  isTemplate={isTemplate}
                                  templateData={templateData}
                                  dashboardData={dashboard}
                                  originalDashboardState={
                                    originalDashboardState
                                  }
                                  userPermissions={
                                    dashboard.user_permission
                                      ? {
                                          can_edit:
                                            dashboard.user_permission.can_edit,
                                          can_view: true, // All users can view if they have access
                                          can_duplicate:
                                            dashboard.user_permission
                                              .can_duplicate,
                                          can_share:
                                            dashboard.user_permission.can_share,
                                        }
                                      : {
                                          can_edit: true, // Default to true if no permissions set
                                          can_view: true,
                                          can_duplicate: true,
                                          can_share: true,
                                        }
                                  }
                                  isTemplatePreview={isTemplatePreview}
                                />
                              </AnalysisFilterProvider>
                            );
                          })()}
                        </BoardFinanceProvider>
                      </div>

                      {/* Dashboard Metadata Sidebar - Overlay */}
                      <DashboardMetadataSidebar
                        dashboard={dashboard}
                        currentUser={user}
                        isCollapsed={isSidebarCollapsed}
                        onToggleCollapse={() =>
                          setIsSidebarCollapsed(!isSidebarCollapsed)
                        }
                        onDashboardUpdate={loadDashboard}
                      />
                    </div>
                  </div>
                </div>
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

        {/* Request Edit Access Modal */}
        {dashboard.id && (
          <RequestEditAccessModal
            isOpen={showRequestModal}
            onClose={() => setShowRequestModal(false)}
            boardId={dashboard.id}
            boardTitle={dashboard.board_name}
            userEmail={user?.email}
            userName={
              user?.user_metadata?.full_name || user?.user_metadata?.name
            }
          />
        )}

        {/* Create From Template Modal */}
        {isTemplatePreview && templateData && (
          <CreateFromTemplateModal
            isOpen={isTemplateModalOpen}
            onClose={() => setIsTemplateModalOpen(false)}
            templateData={{
              id: templateData.template.id,
              name: templateData.template.name,
              description: templateData.template.description,
              categoryId: templateData.templateType.id,
              categoryName: templateData.templateType.name,
              components: templateData.template.components,
            }}
          />
        )}
      </div>
    </DashboardFilterProvider>
  );
}
