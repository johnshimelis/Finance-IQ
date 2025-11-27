"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { usePageName } from "@/app/context/PageContext";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import Navbar from "@/components/navbar2";
import FinanceReportView from "../FinanceReportView";
import {
  getLatestFeasiblePeriod,
  type SelectedPeriod,
} from "../utils/financialDataService";
import {
  generateBlocksFromTemplate,
  getTemplateById,
  reportTemplates,
} from "../utils/reportTemplates";
import { createClient } from "@/utils/supabase/client";
import {
  FinanceDataProvider,
  type FilterGroup,
} from "../contexts/FinanceDataContext";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  ChevronDown,
  FileText,
  Users,
  BarChart3,
  PieChart,
  Plus,
} from "lucide-react";
import { SavedReport } from "@/app/api/saved-reports/route";
import { FeedbackButton } from "@/components/ui/feedback-button";
import ReportHeader from "@/app/finance-report/components/ReportHeader";
import { useUnsavedChangesGuard } from "@/app/dashboard/componenets/hooks/useUnsavedChangesGuard";
import { UnsavedChangesDialog } from "@/app/dashboard/componenets/components/UnsavedChangesDialog";

import {
  ReportPermissions,
  fullAccessPermissions,
  readOnlyPermissions,
} from "../types/permissions";
import {
  determineReportType,
  buildPermissionsForContext,
} from "../utils/permissionUtils";

interface FinancialData {
  [key: string]: any[];
}

interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  category: "standard" | "executive" | "analysis" | "custom";
  estimatedTime: string;
  features: string[];
  blocks: string[];
}

export default function EditReportPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [initialPeriod, setInitialPeriod] = useState<SelectedPeriod | null>(
    null
  );
  const [financialData, setFinancialData] = useState<FinancialData | null>(
    null
  );
  const [dateRange, setDateRange] = useState<{
    startDate: string | null;
    endDate: string | null;
  }>({
    startDate: null,
    endDate: null,
  });
  const [savedReport, setSavedReport] = useState<SavedReport | null>(null);
  const [templateBlocks, setTemplateBlocks] = useState<any[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [permissions, setPermissions] = useState<ReportPermissions | null>(
    null
  );
  const [initialFilters, setInitialFilters] = useState<FilterGroup>({});
  const [initialColumns, setInitialColumns] = useState<{
    balanceSheet: any;
    incomeStatement: any;
  }>({
    balanceSheet: {
      dimensionColumns: {
        dimensionType: null,
        selectedValues: [],
      },
    },
    incomeStatement: {
      dimensionColumns: {
        dimensionType: null,
        selectedValues: [],
      },
    },
  });

  // New state for dropdown functionality
  const [savedReports, setSavedReports] = useState<SavedReport[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] =
    useState<ReportTemplate | null>(null);

  // State for ReportHeader functionality
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Print mode state for browser-native PDF export
  const [isPrintMode, setIsPrintMode] = useState(false);

  // Unsaved changes tracking
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<string | null>(
    null
  );

  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const reportId = params.reportId as string;
  const { setPageName, clearPageName } = usePageName();
  const { selectedInstance } = useNetSuiteInstance();

  // Helper function to set initial period from financial data
  const setInitialPeriodFromFinancialData = (financialData: any) => {
    console.log(
      "🟡 [FUNCTION CALL] setInitialPeriodFromFinancialData called with data available:",
      !!financialData
    );
    console.log(
      "🟡 [FUNCTION CALL] Current initialPeriod before function:",
      initialPeriod
    );
    const monthsWithData = Object.keys(financialData);
    if (monthsWithData.length > 0) {
      // Sort months chronologically and use last available
      monthsWithData.sort((a, b) => {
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

      const lastAvailableMonth = monthsWithData[monthsWithData.length - 1];
      const [monthName, year] = lastAvailableMonth.split("-");

      const monthToNumber = {
        january: "01",
        february: "02",
        march: "03",
        april: "04",
        may: "05",
        june: "06",
        july: "07",
        august: "08",
        september: "09",
        october: "10",
        november: "11",
        december: "12",
      };

      const monthNumber =
        monthToNumber[monthName.toLowerCase() as keyof typeof monthToNumber];
      let quarter: 1 | 2 | 3 | 4 = 1;
      if (parseInt(monthNumber) <= 3) quarter = 1;
      else if (parseInt(monthNumber) <= 6) quarter = 2;
      else if (parseInt(monthNumber) <= 9) quarter = 3;
      else quarter = 4;

      const lastDataPeriod = {
        viewMode: "monthly" as const,
        month: monthNumber,
        startMonth: monthNumber,
        year: year,
        endMonth: monthNumber,
        activeQuarter: quarter,
      };
      console.log("lastDataPeriod", lastDataPeriod, "line", 554);

      console.log(
        "🟢 [BEFORE] About to call setInitialPeriod with:",
        lastDataPeriod
      );
      console.log("🟢 [BEFORE] Current initialPeriod:", initialPeriod);

      // Test: Try setting a simple value first
      setInitialPeriod({
        viewMode: "monthly",
        month: "11",
        year: "2024",
        startMonth: "11",
        endMonth: "11",
        activeQuarter: 4,
      });
      console.log("🟢 [TEST] Called setInitialPeriod with hardcoded value");
      setInitialPeriod(lastDataPeriod);
      console.log("🟢 [AFTER] setInitialPeriod called with calculated value");
    } else {
      const latestPeriod = getLatestFeasiblePeriod();
      console.log(
        "🔴 [NO MONTHS WITH DATA] getLatestFeasiblePeriod() returned:",
        latestPeriod
      );
      console.log(
        "🔴 [NO MONTHS WITH DATA] Setting initial period from latest period (no months with data)"
      );
      setInitialPeriod(latestPeriod);
    }
  };

  // Refresh saved report data from database
  const refreshSavedReportData = async () => {
    if (!reportId || reportId === "new" || !userId) return;

    try {
      console.log("[Page] Refreshing saved report data from database...");

      // Fetch the latest data from the database
      const response = await fetch(`/api/saved-reports?userId=${userId}`);
      const result = await response.json();

      if (result.success) {
        const reports = result.data || [];
        const currentReport = reports.find((r: any) => r.id === reportId);

        if (currentReport) {
          console.log("[Page] Found updated report data:", currentReport);
          console.log("[Page] New public_key:", currentReport.public_key);
          console.log("[Page] Updated columns:", currentReport.columns);

          // Only update savedReport if it's actually different (e.g., public_key changed)
          setSavedReport((prev) => {
            if (!prev || prev.public_key !== currentReport.public_key) {
              return currentReport;
            }
            return prev;
          });

          // Only update filters if they're actually different
          const newFilters = currentReport.filters || {};
          setInitialFilters((prev) => {
            const prevStr = JSON.stringify(prev);
            const newStr = JSON.stringify(newFilters);
            if (prevStr !== newStr) {
              console.log("[Page] Filters changed, updating from database");
              return newFilters;
            }
            return prev;
          });

          // Only update columns if they're actually different
          const newColumns = currentReport.columns || {
            balanceSheet: {
              dimensionColumns: {
                dimensionType: null,
                selectedValues: [],
              },
            },
            incomeStatement: {
              dimensionColumns: {
                dimensionType: null,
                selectedValues: [],
              },
            },
          };
          setInitialColumns((prev) => {
            const prevStr = JSON.stringify(prev);
            const newStr = JSON.stringify(newColumns);
            if (prevStr !== newStr) {
              console.log("[Page] Columns changed, updating from database");
              return newColumns;
            }
            return prev;
          });
        } else {
          console.log("[Page] Current report not found in updated data");
        }
      }
    } catch (error) {
      console.error("[Page] Error refreshing saved report data:", error);
    }
  };

  // Handle back to dashboard
  const handleBackToDashboard = () => {
    router.push("/dashboard/finance-report");
  };

  // Fetch saved reports
  const fetchSavedReports = async () => {
    if (!userId) return;

    try {
      const response = await fetch(`/api/saved-reports?userId=${userId}`);
      const result = await response.json();

      if (result.success) {
        setSavedReports(result.data || []);
      }
    } catch (error) {
      console.error("Error fetching saved reports:", error);
    }
  };

  // Handle template/saved report switching
  const handleSwitchToTemplate = (template: ReportTemplate) => {
    setSelectedTemplate(template);
    setSavedReport(null);
    const blocks = generateBlocksFromTemplate(template.id);
    setTemplateBlocks(blocks);
    setIsDropdownOpen(false);

    // Update URL to reflect the new template
    router.push(`/finance-report/new?templateId=${template.id}`);
  };

  // Handle template/saved report switching
  const handleSwitchToSavedReport = (savedReport: SavedReport) => {
    setSavedReport(savedReport);
    setSelectedTemplate(null);
    setTemplateBlocks(savedReport.blocks || []);
    setIsDropdownOpen(false);

    // Check if this is a shared report and log permission info
    if (savedReport.is_shared) {
      const role = savedReport.user_permission?.role || "viewer";
      console.log(
        `[SwitchReport] Switching to shared report with role: ${role}`
      );
      console.log(`[SwitchReport] Permissions:`, savedReport.user_permission);
    }

    // Update URL to reflect the saved report
    router.push(`/finance-report/${savedReport.id}`);
  };

  // Get current report name for display
  const getCurrentReportName = () => {
    if (selectedTemplate) {
      return selectedTemplate.name;
    } else if (savedReport) {
      return savedReport.report_name;
    } else if (reportId === "new" && searchParams.get("templateId")) {
      const template = getTemplateById(searchParams.get("templateId") || "");
      return template?.name || "New Financial Report";
    } else if (reportId === "new") {
      return "New Financial Report";
    } else {
      return "Financial Report";
    }
  };

  // PDF Generation function - now triggers print mode
  const handleCustomPDFGeneration = async () => {
    console.log(
      "PDF generation requested from main page - triggering print mode"
    );

    try {
      setIsGenerating(true);
      setIsPrintMode(true);

      // Wait for DOM to update, then trigger print
      setTimeout(() => {
        window.print();
      }, 100);
    } catch (error) {
      console.error("Error generating PDF:", error);
      setIsPrintMode(false);
    } finally {
      setIsGenerating(false);
    }
  };

  // Listen for print events to restore normal view
  useEffect(() => {
    const handleAfterPrint = () => {
      console.log("Print dialog closed, restoring normal view");
      setIsPrintMode(false);
    };

    const handleBeforePrint = () => {
      console.log("Print dialog opened");
    };

    window.addEventListener("afterprint", handleAfterPrint);
    window.addEventListener("beforeprint", handleBeforePrint);

    return () => {
      window.removeEventListener("afterprint", handleAfterPrint);
      window.removeEventListener("beforeprint", handleBeforePrint);
    };
  }, []);

  // Save Report function
  const handleSaveReport = () => {
    try {
      // Check if this is a new report or existing report
      const isNew = reportId === "new" || !savedReport;

      if (isNew) {
        // For new reports, open the save dialog (needs name/description)
        const evt = new CustomEvent("openSaveDialog");
        window.dispatchEvent(evt);
      } else {
        // For existing reports, save directly without dialog
        const evt = new CustomEvent("directSaveReport");
        window.dispatchEvent(evt);
      }
    } catch (error) {
      console.error("Error requesting save:", error);
    }
  };

  // Navigation guard for unsaved changes
  const {
    navigateWithGuard,
    handleSaveAndContinue,
    handleDiscardAndContinue,
    handleCancelNavigation,
  } = useUnsavedChangesGuard({
    hasUnsavedChanges,
    onSave: async () => {
      // Check if this is a new report or existing report
      const isNew = reportId === "new" || !savedReport;

      if (isNew) {
        // For new reports, open save dialog (needs name/description)
        const event = new CustomEvent("openSaveDialog");
        window.dispatchEvent(event);
        // Don't wait - let the save happen in the background
      } else {
        // For existing reports, save directly
        const event = new CustomEvent("directSaveReport");
        window.dispatchEvent(event);
        // Wait a bit for the save to complete before navigating
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    },
    onDiscard: () => {
      // Reset unsaved changes state
      setHasUnsavedChanges(false);
    },
  });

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
  }, [navigateWithGuard, hasUnsavedChanges, router]);

  // Create reportData object for title
  const reportData = {
    title: getCurrentReportName(),
  };

  useEffect(() => {
    const loadReportData = async () => {
      try {
        // Check authentication and get user data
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

        // Get user details
        const userResponse = await fetch("/api/user");
        if (!userResponse.ok) {
          throw new Error("Failed to fetch user details");
        }

        const userData = await userResponse.json();
        setUser(userData.user);

        // Get current user ID
        const supabase = createClient();
        const { data: sessionData } = await supabase.auth.getSession();

        if (!sessionData.session) {
          router.push("/log-in");
          return;
        }

        const currentUserId = sessionData.session.user.id;
        const email = sessionData.session.user.email;
        const userFound = sessionData.session.user;

        setUserId(currentUserId);

        // Wait for selectedInstance to be loaded before fetching financial data
        if (!selectedInstance || !selectedInstance.id) {
          console.log(
            "Waiting for selectedInstance to load...",
            selectedInstance
          );
          setIsLoading(false);
          return;
        }

        const templateId = searchParams.get("templateId");
        const reportType = determineReportType(reportId, templateId);

        // Smart detection: Check if user is coming from post-login redirect
        const storedRedirect = localStorage.getItem("redirectAfterLogin");
        const isComingFromPublicPrivatePage =
          storedRedirect &&
          (storedRedirect.includes("/finance-report/") ||
            storedRedirect.includes("/finance-report/"));

        let ownerUserId: string | undefined = undefined;
        let isInvitedReport = false;

        // Only fetch saved report if it's not a new report
        let responseofsavedreports = null;
        if (reportId !== "new") {
          responseofsavedreports = await fetch(
            `/api/saved-reports/${reportId}`
          );
        }

        // Clear the redirect path after we've detected it (to prevent future interference)
        if (storedRedirect) {
          localStorage.removeItem("redirectAfterLogin");
        }

        // Build permissions based on the scenario
        let finalPermissions = null;

        if (reportId === "new") {
          // Scenario 1: New/Template Report - Full permissions (owner)
          finalPermissions = buildPermissionsForContext({
            reportId,
            currentUserId,
            ownerUserId: currentUserId, // User owns the new report
            reportType,
          });
        } else {
          // Existing report - need to determine user's role
          try {
            // First, let's check if the current user owns this report by fetching it directly
            console.log("Checking if user owns this report:", reportId);
            const directReportResponse = await fetch(
              `/api/saved-reports/${reportId}`
            );

            if (directReportResponse.ok) {
              const directReport = await directReportResponse.json();

              if (directReport.success && directReport.data) {
                const reportData = directReport.data;
                ownerUserId = reportData.user_id;
                console.log("reportData", reportData, "line", 362);
                setSavedReport(reportData);
                setTemplateBlocks(reportData.blocks || []);
                setInitialFilters(reportData.filters || {});
                const loadedColumns = reportData.columns || {
                  balanceSheet: {
                    dimensionColumns: {
                      dimensionType: null,
                      selectedValues: [],
                    },
                    detailLevel: "detailed",
                  },
                  incomeStatement: {
                    dimensionColumns: {
                      dimensionType: null,
                      selectedValues: [],
                    },
                    detailLevel: "detailed",
                  },
                };

                console.log(
                  "[EditReportPage] Loading columns from saved report:",
                  loadedColumns
                );
                console.log(
                  "[EditReportPage] Income Statement columns:",
                  loadedColumns.incomeStatement.dimensionColumns.selectedValues
                    .length,
                  "values"
                );
                console.log(
                  "[EditReportPage] Balance Sheet columns:",
                  loadedColumns.balanceSheet.dimensionColumns.selectedValues
                    .length,
                  "values"
                );

                setInitialColumns(loadedColumns);

                // Set period from saved report
                if (reportData.period_config) {
                  console.log(
                    "🔵 [SAVED REPORT] Setting initial period from saved report:",
                    reportData.period_config
                  );
                  setInitialPeriod(reportData.period_config);
                  console.log(
                    "🟢 [SAVED REPORT] initialPeriod set from saved report:",
                    initialPeriod
                  );
                }

                // Check if current user owns this report
                if (reportData.user_id === currentUserId) {
                  console.log(
                    "User owns this report - granting full permissions"
                  );
                  // User owns this report - Full permissions (owner)
                  finalPermissions = buildPermissionsForContext({
                    reportId,
                    currentUserId,
                    ownerUserId: currentUserId,
                    reportType: "personal",
                  });
                  isInvitedReport = false;
                } else {
                  console.log(
                    "User does not own this report - checking for explicit permissions"
                  );
                  // User doesn't own this report - check for explicit permissions
                  isInvitedReport = true;
                  // Ensure user data is available before checking permissions
                  if (!userFound || !email) {
                    console.log(
                      "User data not available yet, using limited permissions"
                    );
                    finalPermissions = {
                      reportId,
                      userId: currentUserId || "",
                      role: "viewer" as const,
                      reportType: "shared" as const,
                      isOwner: false,
                      permissions: {
                        canView: true,
                        canEdit: false,
                        canDelete: false,
                        canShare: false,
                        canDownload: true,
                        canManageSettings: false,
                      },
                    };
                  } else {
                    // Check if user has explicit permissions in report_permissions table
                    const permissionsResponse = await fetch(
                      `/api/report-permissions/${reportId}${email}/permissions`
                    );
                    if (permissionsResponse.ok) {
                      // User has explicit permissions
                      const permissionsData = await permissionsResponse.json();
                      finalPermissions = permissionsData;
                      console.log(
                        "User has explicit permissions:",
                        permissionsData
                      );
                    } else {
                      // No explicit permissions - limited access
                      finalPermissions = {
                        reportId,
                        userId: currentUserId,
                        role: "viewer" as const,
                        reportType: "shared" as const,
                        isOwner: false,
                        permissions: {
                          canView: true,
                          canEdit: false,
                          canDelete: false,
                          canShare: false,
                          canDownload: true,
                          canManageSettings: false,
                        },
                      };
                    }
                  }
                }
              } else {
                console.error("Report response not successful:", directReport);
                setError("access denied");
                setIsLoading(false);
                return;
              }
            } else {
              // Report not found - check if user is coming from public/private page
              if (isComingFromPublicPrivatePage) {
                console.log(
                  "Report not found, but user coming from public/private page"
                );
                // This might be a public link scenario
                finalPermissions = {
                  reportId,
                  userId: currentUserId,
                  role: "viewer" as const,
                  reportType: "shared" as const,
                  isOwner: false,
                  permissions: {
                    canView: true,
                    canEdit: false,
                    canDelete: false,
                    canShare: false,
                    canDownload: true,
                    canManageSettings: false,
                  },
                };
              } else {
                setError("Report not found or access denied");
                setIsLoading(false);
                return;
              }
            }
          } catch (error) {
            console.error("Error checking permissions:", error);
            // Fallback to limited permissions for safety
            finalPermissions = {
              reportId,
              userId: currentUserId,
              role: "viewer" as const,
              reportType: "shared" as const,
              isOwner: false,
              permissions: {
                canView: true,
                canEdit: false,
                canDelete: false,
                canShare: false,
                canDownload: true,
                canManageSettings: false,
              },
            };
          }
        }

        // Set the final permissions
        if (finalPermissions) {
          console.log("Final permissions:", finalPermissions);
          setPermissions(finalPermissions);
        }

        // Build permissions

        // Conditional financial data fetching based on detection
        if (isInvitedReport && ownerUserId) {
          // For invited reports, fetch financial data using the report owner's userId
          console.log(
            "Fetching financial data for invited report using owner userId:",
            ownerUserId
          );
          console.log(
            "Fetching financial data for instance:",
            selectedInstance.id
          );
          const financeResponse = await fetch(
            `/api/financial-data?userId=${ownerUserId}&instanceId=${selectedInstance.id}`
          );
          const financeData = await financeResponse.json();

          if (financeData.success && financeData.data) {
            // Use the owner's financial data for the report
            if (financeData.data.financial_data) {
              setFinancialData(financeData.data.financial_data);
            }
          }
        } else {
          // For user's own reports, fetch using current user's ID
          console.log(
            "Fetching financial data for user's own report using current userId:",
            currentUserId
          );
          console.log(
            "Fetching financial data for instance:",
            selectedInstance.id
          );
          const financeResponse = await fetch(
            `/api/financial-data?userId=${currentUserId}&instanceId=${selectedInstance.id}`
          );
          const financeData = await financeResponse.json();
          console.log("reportId", reportId, "line", 451);

          if (financeData.success && financeData.data) {
            // Update date settings based on user data
            if (financeData.data.start_date && financeData.data.end_date) {
              setDateRange({
                startDate: financeData.data.start_date,
                endDate: financeData.data.end_date,
              });
            }
            console.log(
              "financeData.data.financial_data",
              financeData.data.financial_data,
              "line",
              460
            );

            // Store all financial data
            if (financeData.data.financial_data) {
              setFinancialData(financeData.data.financial_data);

              // Set initial period if not set from saved report
              console.log("initialPeriod", initialPeriod, "line", 468);
              if (!initialPeriod && reportId === "new") {
                setInitialPeriodFromFinancialData(
                  financeData.data.financial_data
                );
              }
            } else {
              const latestPeriod = getLatestFeasiblePeriod();
              console.log(
                "🔴 [NO FINANCIAL DATA] getLatestFeasiblePeriod() returned:",
                latestPeriod
              );
              console.log(
                "🔴 [NO FINANCIAL DATA] Setting initial period from latest period (no financial data)"
              );
              setInitialPeriod(latestPeriod);
            }
          } else {
            const latestPeriod = getLatestFeasiblePeriod();
            console.log(
              "🔴 [NO FINANCE RESPONSE] getLatestFeasiblePeriod() returned:",
              latestPeriod
            );
            console.log(
              "🔴 [NO FINANCE RESPONSE] Setting initial period from latest period (no finance response)"
            );
            setInitialPeriod(latestPeriod);
          }
        }

        // For new reports, set up blocks from template or default
        if (reportId === "new" && templateBlocks.length === 0) {
          const templateId = searchParams.get("templateId");
          if (templateId) {
            const blocks = generateBlocksFromTemplate(templateId);
            setTemplateBlocks(blocks);
          }
        }

        setIsLoading(false);
      } catch (err) {
        console.error("Error loading report data:", err);
        setError("Failed to load report data");
        setIsLoading(false);
      }
    };

    loadReportData();
    // Note: selectedInstance is intentionally included to reload financial data when instance changes
    // This is necessary because financial data is instance-specific
  }, [reportId, router, searchParams, selectedInstance?.id]);

  // Fetch saved reports when userId is available
  useEffect(() => {
    if (userId) {
      fetchSavedReports();
    }
  }, [userId]);

  // Listen for save success events to refresh data
  useEffect(() => {
    const handleSaveSuccess = () => {
      console.log("[Page] Save success event received, refreshing data...");
      refreshSavedReportData();
    };

    window.addEventListener("saveDialogClosed", (event: any) => {
      if (event.detail?.success) {
        handleSaveSuccess();
      }
    });

    return () => {
      window.removeEventListener("saveDialogClosed", handleSaveSuccess);
    };
  }, []);

  // Handle outside click to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (isDropdownOpen && !target.closest(".template-dropdown")) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isDropdownOpen]);

  // 🔍 DEBUG: Log values before passing to FinanceReportView
  useEffect(() => {
    console.log("🔍 [DEBUG] Values being passed to FinanceReportView:");
    console.log("🔍 [DEBUG] initialPeriod:", initialPeriod);
    console.log("🔍 [DEBUG] financialData available:", !!financialData);
    console.log("🔍 [DEBUG] dateRange:", dateRange);
    console.log(
      "🔍 [DEBUG] savedReport?.period_config:",
      savedReport?.period_config
    );
    console.log("🔍 [DEBUG] savedReport?.id:", savedReport?.id);
    console.log("🔍 [DEBUG] reportId:", reportId);
    console.log("🔍 [DEBUG] initialColumns:", initialColumns);
    console.log("🔍 [DEBUG] initialFilters:", initialFilters);
  }, [
    initialPeriod,
    financialData,
    dateRange,
    savedReport?.period_config,
    savedReport?.id,
    reportId,
    initialColumns,
    initialFilters,
  ]);

  // 🔍 DEBUG: Monitor initialPeriod state changes specifically
  useEffect(() => {
    console.log("🔄 [STATE CHANGE] initialPeriod changed to:", initialPeriod);
  }, [initialPeriod]);

  // Set page name based on current report
  useEffect(() => {
    const reportName = getCurrentReportName();
    setPageName(`Finance Report - ${reportName}`);
  }, [savedReport, selectedTemplate, reportId, searchParams]);

  // Clear page name on unmount
  useEffect(() => {
    return () => {
      clearPageName();
    };
  }, [clearPageName]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-muted">
        <Navbar />
        <div className="pt-14 flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="w-8 h-8 border-4 border-[#0074C7] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading Report...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    console.log("Error loading report:", error);

    return (
      <div className="min-h-screen bg-muted">
        <Navbar />
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
            <div className="space-x-4">
              <Button onClick={handleBackToDashboard} variant="outline">
                Back to Dashboard
              </Button>
              <Button
                onClick={() => window.location.reload()}
                className="bg-[#0074C7] hover:bg-[#0074C7]/90 text-white"
              >
                Try Again
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!initialPeriod) {
    return (
      <div className="min-h-screen bg-muted">
        <Navbar />
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <p className="text-muted-foreground">Preparing report...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-muted ${isPrintMode ? "print-mode" : ""}`}>
      {!isPrintMode && <Navbar />}
      <main className="">
        <FinanceDataProvider
          initialFinancialData={financialData}
          initialFilters={initialFilters}
          initialColumns={initialColumns}
        >
          <div className="min-h-screen">
            {/* Header with ReportHeader integration - hidden in print mode */}
            {!isPrintMode && (
              <div className="bg-card border-b border-border px-6 py-3">
                <div className="flex flex-col gap-2">
                  {/* Top row: Back button, Dropdown, Feedback button, and ReportHeader */}
                  <div className="flex items-center justify-start">
                    {/* Left side: Back button, Dropdown, and Feedback button */}
                    <div className="flex items-center gap-4">
                      <Button
                        variant="ghost"
                        onClick={handleBackToDashboard}
                        className="flex items-center gap-2"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        Back to Dashboard
                      </Button>
                      <div className="h-6 w-px bg-border" />
                      <div className="template-dropdown relative">
                        <button
                          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                          className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-foreground bg-white dark:bg-gray-700 border border-border rounded-md hover:bg-muted dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <span className="w-48 truncate text-left">
                            {getCurrentReportName()}
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 transition-transform ${
                              isDropdownOpen ? "rotate-180" : ""
                            }`}
                          />
                        </button>

                        {isDropdownOpen && (
                          <div className="absolute top-full left-0 mt-1 w-80 bg-card border border-border rounded-md shadow-lg z-50 max-h-96 overflow-y-auto">
                            {/* Templates Section */}
                            <div className="p-3 border-b border-border">
                              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                                Templates
                              </h3>
                              {/* Create from Scratch Option */}
                              <div className="mb-3">
                                <h4 className="text-sm font-bold text-foreground mb-1 px-1 flex items-center gap-2">
                                  <Plus className="w-4 h-4" />
                                  Create New
                                </h4>
                                <div className="space-y-1">
                                  <button
                                    onClick={() => {
                                      setSelectedTemplate(null);
                                      setSavedReport(null);
                                      setTemplateBlocks([]);
                                      setIsDropdownOpen(false);
                                      router.push("/finance-report/new");
                                    }}
                                    className="w-full text-left px-3 py-2 text-sm rounded-md flex items-center justify-between hover:bg-muted"
                                  >
                                    <div>
                                      <div className="font-medium text-foreground">
                                        Blank Financial Report
                                      </div>
                                      <div className="text-xs text-muted-foreground">
                                        Start with a blank canvas and build your
                                        report
                                      </div>
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                      Unlimited time
                                    </div>
                                  </button>
                                </div>
                              </div>

                              {/* Standard Templates */}
                              <div className="mb-3">
                                <h4 className="text-sm font-bold text-foreground mb-1 px-1 flex items-center gap-2">
                                  <FileText className="w-4 h-4" />
                                  Standard
                                </h4>
                                <div className="space-y-1">
                                  {reportTemplates
                                    .filter(
                                      (template) =>
                                        template.category === "standard"
                                    )
                                    .map((template) => {
                                      const isSelected =
                                        selectedTemplate?.id === template.id ||
                                        (reportId === "new" &&
                                          searchParams.get("templateId") ===
                                            template.id);
                                      return (
                                        <button
                                          key={template.id}
                                          onClick={() =>
                                            handleSwitchToTemplate(template)
                                          }
                                          className={`w-full text-left px-3 py-2 text-sm rounded-md flex items-center justify-between ${
                                            isSelected
                                              ? "bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-100"
                                              : "hover:bg-muted"
                                          }`}
                                        >
                                          <div>
                                            <div
                                              className={`font-medium ${
                                                isSelected
                                                  ? "text-blue-900 dark:text-blue-100"
                                                  : "text-foreground"
                                              }`}
                                            >
                                              {template.name}
                                            </div>
                                            <div
                                              className={`text-xs ${
                                                isSelected
                                                  ? "text-blue-600 dark:text-blue-400"
                                                  : "text-muted-foreground"
                                              }`}
                                            >
                                              {template.description}
                                            </div>
                                          </div>
                                          <div className="flex items-center gap-2">
                                            <div
                                              className={`text-xs ${
                                                isSelected
                                                  ? "text-blue-600 dark:text-blue-400"
                                                  : "text-muted-foreground"
                                              }`}
                                            >
                                              {template.estimatedTime}
                                            </div>
                                            {isSelected && (
                                              <div className="w-4 h-4 bg-blue-600 dark:bg-blue-400 rounded-full flex items-center justify-center">
                                                <svg
                                                  className="w-2.5 h-2.5 text-white"
                                                  fill="currentColor"
                                                  viewBox="0 0 20 20"
                                                >
                                                  <path
                                                    fillRule="evenodd"
                                                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                                    clipRule="evenodd"
                                                  />
                                                </svg>
                                              </div>
                                            )}
                                          </div>
                                        </button>
                                      );
                                    })}
                                </div>
                              </div>

                              {/* Executive Templates */}
                              <div className="mb-3">
                                <h4 className="text-sm font-bold text-foreground mb-1 px-1 flex items-center gap-2">
                                  <Users className="w-4 h-4" />
                                  Executive
                                </h4>
                                <div className="space-y-1">
                                  {reportTemplates
                                    .filter(
                                      (template) =>
                                        template.category === "executive"
                                    )
                                    .map((template) => {
                                      const isSelected =
                                        selectedTemplate?.id === template.id ||
                                        (reportId === "new" &&
                                          searchParams.get("templateId") ===
                                            template.id);
                                      return (
                                        <button
                                          key={template.id}
                                          onClick={() =>
                                            handleSwitchToTemplate(template)
                                          }
                                          className={`w-full text-left px-3 py-2 text-sm rounded-md flex items-center justify-between ${
                                            isSelected
                                              ? "bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-100"
                                              : "hover:bg-muted"
                                          }`}
                                        >
                                          <div>
                                            <div
                                              className={`font-medium ${
                                                isSelected
                                                  ? "text-blue-900 dark:text-blue-100"
                                                  : "text-foreground"
                                              }`}
                                            >
                                              {template.name}
                                            </div>
                                            <div
                                              className={`text-xs ${
                                                isSelected
                                                  ? "text-blue-600 dark:text-blue-400"
                                                  : "text-muted-foreground"
                                              }`}
                                            >
                                              {template.description}
                                            </div>
                                          </div>
                                          <div className="flex items-center gap-2">
                                            <div
                                              className={`text-xs ${
                                                isSelected
                                                  ? "text-blue-600 dark:text-blue-400"
                                                  : "text-muted-foreground"
                                              }`}
                                            >
                                              {template.estimatedTime}
                                            </div>
                                            {isSelected && (
                                              <div className="w-4 h-4 bg-blue-600 dark:bg-blue-400 rounded-full flex items-center justify-center">
                                                <svg
                                                  className="w-2.5 h-2.5 text-white"
                                                  fill="currentColor"
                                                  viewBox="0 0 20 20"
                                                >
                                                  <path
                                                    fillRule="evenodd"
                                                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                                    clipRule="evenodd"
                                                  />
                                                </svg>
                                              </div>
                                            )}
                                          </div>
                                        </button>
                                      );
                                    })}
                                </div>
                              </div>

                              {/* Analysis Templates */}
                              <div className="mb-3">
                                <h4 className="text-sm font-bold text-foreground mb-1 px-1 flex items-center gap-2">
                                  <BarChart3 className="w-4 h-4" />
                                  Analysis
                                </h4>
                                <div className="space-y-1">
                                  {reportTemplates
                                    .filter(
                                      (template) =>
                                        template.category === "analysis"
                                    )
                                    .map((template) => {
                                      const isSelected =
                                        selectedTemplate?.id === template.id ||
                                        (reportId === "new" &&
                                          searchParams.get("templateId") ===
                                            template.id);
                                      return (
                                        <button
                                          key={template.id}
                                          onClick={() =>
                                            handleSwitchToTemplate(template)
                                          }
                                          className={`w-full text-left px-3 py-2 text-sm rounded-md flex items-center justify-between ${
                                            isSelected
                                              ? "bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-100"
                                              : "hover:bg-muted"
                                          }`}
                                        >
                                          <div>
                                            <div
                                              className={`font-medium ${
                                                isSelected
                                                  ? "text-blue-900 dark:text-blue-100"
                                                  : "text-foreground"
                                              }`}
                                            >
                                              {template.name}
                                            </div>
                                            <div
                                              className={`text-xs ${
                                                isSelected
                                                  ? "text-blue-600 dark:text-blue-400"
                                                  : "text-muted-foreground"
                                              }`}
                                            >
                                              {template.description}
                                            </div>
                                          </div>
                                          <div className="flex items-center gap-2">
                                            <div
                                              className={`text-xs ${
                                                isSelected
                                                  ? "text-blue-600 dark:text-blue-400"
                                                  : "text-muted-foreground"
                                              }`}
                                            >
                                              {template.estimatedTime}
                                            </div>
                                            {isSelected && (
                                              <div className="w-4 h-4 bg-blue-600 dark:bg-blue-400 rounded-full flex items-center justify-center">
                                                <svg
                                                  className="w-2.5 h-2.5 text-white"
                                                  fill="currentColor"
                                                  viewBox="0 0 20 20"
                                                >
                                                  <path
                                                    fillRule="evenodd"
                                                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                                    clipRule="evenodd"
                                                  />
                                                </svg>
                                              </div>
                                            )}
                                          </div>
                                        </button>
                                      );
                                    })}
                                </div>
                              </div>

                              {/* Custom Templates */}
                              <div className="mb-3">
                                <h4 className="text-sm font-bold text-foreground mb-1 px-1 flex items-center gap-2">
                                  <PieChart className="w-4 h-4" />
                                  Custom
                                </h4>
                                <div className="space-y-1">
                                  {reportTemplates
                                    .filter(
                                      (template) =>
                                        template.category === "custom"
                                    )
                                    .map((template) => {
                                      const isSelected =
                                        selectedTemplate?.id === template.id ||
                                        (reportId === "new" &&
                                          searchParams.get("templateId") ===
                                            template.id);
                                      return (
                                        <button
                                          key={template.id}
                                          onClick={() =>
                                            handleSwitchToTemplate(template)
                                          }
                                          className={`w-full text-left px-3 py-2 text-sm rounded-md flex items-center justify-between ${
                                            isSelected
                                              ? "bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-100"
                                              : "hover:bg-muted"
                                          }`}
                                        >
                                          <div>
                                            <div
                                              className={`font-medium ${
                                                isSelected
                                                  ? "text-blue-900 dark:text-blue-100"
                                                  : "text-foreground"
                                              }`}
                                            >
                                              {template.name}
                                            </div>
                                            <div
                                              className={`text-xs ${
                                                isSelected
                                                  ? "text-blue-600 dark:text-blue-400"
                                                  : "text-muted-foreground"
                                              }`}
                                            >
                                              {template.description}
                                            </div>
                                          </div>
                                          <div className="flex items-center gap-2">
                                            <div
                                              className={`text-xs ${
                                                isSelected
                                                  ? "text-blue-600 dark:text-blue-400"
                                                  : "text-muted-foreground"
                                              }`}
                                            >
                                              {template.estimatedTime}
                                            </div>
                                            {isSelected && (
                                              <div className="w-4 h-4 bg-blue-600 dark:bg-blue-400 rounded-full flex items-center justify-center">
                                                <svg
                                                  className="w-2.5 h-2.5 text-white"
                                                  fill="currentColor"
                                                  viewBox="0 0 20 20"
                                                >
                                                  <path
                                                    fillRule="evenodd"
                                                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                                    clipRule="evenodd"
                                                  />
                                                </svg>
                                              </div>
                                            )}
                                          </div>
                                        </button>
                                      );
                                    })}
                                </div>
                              </div>
                            </div>

                            {/* Saved Reports Section */}
                            {savedReports.length > 0 && (
                              <div className="p-3">
                                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                                  Saved Reports
                                </h3>
                                <div className="space-y-1">
                                  {savedReports.map((report) => {
                                    const isSelected =
                                      savedReport?.id === report.id ||
                                      reportId === report.id;
                                    const isShared = report.is_shared;
                                    const role =
                                      report.user_permission?.role || "owner";

                                    return (
                                      <button
                                        key={report.id}
                                        onClick={() =>
                                          handleSwitchToSavedReport(report)
                                        }
                                        className={`w-full text-left px-3 py-2 text-sm rounded-md flex items-center justify-between ${
                                          isSelected
                                            ? "bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800"
                                            : "hover:bg-muted"
                                        }`}
                                      >
                                        <div className="flex-1">
                                          <div className="flex items-center gap-2">
                                            <div
                                              className={`font-medium ${
                                                isSelected
                                                  ? "text-green-900 dark:text-green-100"
                                                  : "text-foreground"
                                              }`}
                                            >
                                              {report.report_name}
                                            </div>
                                            {isShared && (
                                              <span
                                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                                                  role === "owner"
                                                    ? "bg-purple-100 dark:bg-purple-900/20 text-purple-800 dark:text-purple-300"
                                                    : role === "editor"
                                                    ? "bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-300"
                                                    : "bg-secondary text-foreground"
                                                }`}
                                              >
                                                {role === "owner"
                                                  ? "Owner"
                                                  : role === "editor"
                                                  ? "Editor"
                                                  : "Viewer"}
                                              </span>
                                            )}
                                          </div>
                                          <div
                                            className={`text-xs ${
                                              isSelected
                                                ? "text-green-600 dark:text-green-400"
                                                : "text-muted-foreground"
                                            }`}
                                          >
                                            {report.description ||
                                              "No description"}
                                            {isShared && (
                                              <span className="ml-2 text-muted-foreground">
                                                • Shared by{" "}
                                                {report.user_id === userId
                                                  ? "you"
                                                  : "another user"}
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                          <div
                                            className={`text-xs ${
                                              isSelected
                                                ? "text-green-600 dark:text-green-400"
                                                : "text-muted-foreground"
                                            }`}
                                          >
                                            {report.estimated_time}
                                          </div>
                                          {isSelected && (
                                            <div className="w-4 h-4 bg-green-600 dark:bg-green-400 rounded-full flex items-center justify-center">
                                              <svg
                                                className="w-2.5 h-2.5 text-white"
                                                fill="currentColor"
                                                viewBox="0 0 20 20"
                                              >
                                                <path
                                                  fillRule="evenodd"
                                                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                                  clipRule="evenodd"
                                                />
                                              </svg>
                                            </div>
                                          )}
                                        </div>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      <FeedbackButton
                        feedbackType="component"
                        targetId="finance-report-builder"
                        targetName={getCurrentReportName()}
                        variant="outline"
                        size="sm"
                        iconOnly
                        className="bg-white dark:bg-gray-700 hover:bg-muted dark:hover:bg-gray-600 border-border dark:border-gray-600"
                      />
                    </div>

                    {/* Right side: ReportHeader - pushed to far right */}
                    <div className="ml-auto">
                      <ReportHeader
                        reportId={
                          savedReport?.id ?? // ✅ preferred (once loaded)
                          (reportId !== "new" ? reportId : undefined) // fallback to URL param if not 'new'
                        } // <-- for React remount; keep this
                        onDownload={handleCustomPDFGeneration}
                        isGenerating={isGenerating}
                        onSave={handleSaveReport}
                        isSaving={isSaving}
                        showSaveButton={userId !== null}
                        title={reportData.title}
                        canSave={permissions?.permissions.canEdit}
                        canShare={permissions?.permissions.canShare}
                        canDownload={permissions?.permissions.canDownload}
                        isPublic={savedReport?.is_public || false}
                        publicKey={savedReport?.public_key}
                        onRefreshData={refreshSavedReportData}
                        hasUnsavedChanges={hasUnsavedChanges}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Report Editor */}
            <div className=" min-h-screen">
              <FinanceReportView
                permissions={{
                  canShare: permissions?.permissions.canShare ?? false,
                  canDownload: permissions?.permissions.canDownload ?? false,
                  canEdit: permissions?.permissions.canEdit ?? false,
                  canView: permissions?.permissions.canView ?? false,
                  canDelete: permissions?.permissions.canDelete ?? false,
                  canManageSettings:
                    permissions?.permissions.canManageSettings ?? false,
                }}
                initialPeriod={initialPeriod}
                financialData={financialData}
                dateRange={dateRange}
                templateBlocks={templateBlocks}
                templateName={
                  reportId === "new"
                    ? searchParams.get("templateId")
                      ? undefined
                      : "New Report"
                    : savedReport?.report_name
                }
                templateId={searchParams.get("templateId") || undefined}
                savedReportId={reportId !== "new" ? reportId : undefined}
                savedReportDescription={savedReport?.description}
                userId={userId}
                isNewReport={reportId === "new"}
                isPublic={savedReport?.is_public || false}
                publicReportData={
                  savedReport?.is_public ? savedReport : undefined
                }
                onUnsavedChangesChange={setHasUnsavedChanges}
                onSavingChange={setIsSaving}
              />
            </div>
          </div>
        </FinanceDataProvider>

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
      </main>
    </div>
  );
}
