"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LoadingScreen } from "@/components/ui/loading";
import FinanceReportView from "../FinanceReportView";
import {
  getLatestFeasiblePeriod,
  getLatestAvailablePeriod,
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
import Navbar from "@/components/navbar2";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { getDemoFinancialData } from "@/app/lib/demoData";
import {
  ReportPermissions,
  fullAccessPermissions,
} from "../types/permissions";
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
import ReportHeader from "../components/ReportHeader";

interface FinancialData {
  [key: string]: any[];
}

export default function NewReportPage() {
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
  const [templateBlocks, setTemplateBlocks] = useState<any[]>([]);
  const [templateName, setTemplateName] = useState<string | null>(null);
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();

  // State for dropdown and report switching
  const [savedReports, setSavedReports] = useState<SavedReport[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<any>(null);
  const [savedReport, setSavedReport] = useState<SavedReport | null>(null);
  
  // State for ReportHeader functionality
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [initialFilters, setInitialFilters] = useState<FilterGroup>({});
  const [initialColumns, setInitialColumns] = useState({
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

  // Get NetSuite instance context
  const { selectedInstance } = useNetSuiteInstance();

  // Check if we're in demo mode
  const isDemoMode = selectedInstance?.id === "demo-instance";

  // Check for template ID in query params
  useEffect(() => {
    const templateIdParam = searchParams.get("templateId");
    if (templateIdParam) {
      const template = getTemplateById(templateIdParam);
      if (template) {
        setTemplateId(templateIdParam);
        setTemplateName(template.name);
        setSelectedTemplate(template);
        const blocks = generateBlocksFromTemplate(templateIdParam);
        setTemplateBlocks(blocks);
      }
    } else {
      setTemplateName("New Financial Report");
    }
  }, [searchParams]);

  // Fetch saved reports
  useEffect(() => {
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

    if (userId) {
      fetchSavedReports();
    }
  }, [userId]);

  // Handle back to dashboard
  const handleBackToDashboard = () => {
    router.push("/dashboard/finance-report");
  };

  // Handle template/saved report switching
  const handleSwitchToTemplate = (template: any) => {
    setSelectedTemplate(template);
    setSavedReport(null);
    const blocks = generateBlocksFromTemplate(template.id);
    setTemplateBlocks(blocks);
    setIsDropdownOpen(false);
    router.push(`/finance-report/new-report?templateId=${template.id}`);
  };

  // Handle template/saved report switching
  const handleSwitchToSavedReport = (report: SavedReport) => {
    setSavedReport(report);
    setSelectedTemplate(null);
    setTemplateBlocks(report.blocks || []);
    setIsDropdownOpen(false);
    router.push(`/finance-report/${report.id}`);
  };

  // Get current report name for display
  const getCurrentReportName = () => {
    if (selectedTemplate) {
      return selectedTemplate.name;
    } else if (savedReport) {
      return savedReport.report_name;
    } else if (templateName) {
      return templateName;
    } else {
      return "New Financial Report";
    }
  };

  // PDF Generation function
  const handleCustomPDFGeneration = async () => {
    console.log("PDF generation requested from new report page");
    try {
      setIsGenerating(true);
      setIsPrintMode(true);
      setTimeout(() => {
        window.print();
      }, 100);
    } catch (error) {
      console.error("Error generating PDF:", error);
      setIsPrintMode(false);
    } finally {
      setTimeout(() => {
        setIsGenerating(false);
        setIsPrintMode(false);
      }, 2000);
    }
  };

  const [isPrintMode, setIsPrintMode] = useState(false);

  // Handle save report - triggers the save dialog in FinanceReportView
  const handleSaveReport = () => {
    // Dispatch event to open save dialog in FinanceReportView
    const saveEvent = new CustomEvent("openSaveDialog");
    window.dispatchEvent(saveEvent);
  };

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

        // Fetch user details
        const userResponse = await fetch("/api/user");
        if (!userResponse.ok) {
          throw new Error("Failed to fetch user details");
        }
        const userData = await userResponse.json();
        setUser(userData.user);

        // Wait for selectedInstance to be loaded before fetching financial data
        if (!selectedInstance || !selectedInstance.id) {
          console.log(
            "Waiting for selectedInstance to load...",
            selectedInstance
          );
          setIsLoading(false);
          return;
        }

        // Now fetch financial data
        try {
          let financeData: any;

          if (selectedInstance.id === "demo-instance") {
            // Use demo data for demo instance
            const demoData = getDemoFinancialData();
            financeData = {
              success: true,
              data: demoData,
            };
          } else {
            // Get user data from Supabase
            const supabase = createClient();
            const { data: sessionData } = await supabase.auth.getSession();

            if (sessionData.session) {
              const currentUserId = sessionData.session.user.id;
              setUserId(currentUserId);

              // Fetch financial data for this user with the selected instance
              console.log(
                "Fetching financial data for instance:",
                selectedInstance.id
              );
              const response = await fetch(
                `/api/financial-data?userId=${currentUserId}&instanceId=${selectedInstance.id}`
              );
              const responseData = await response.json();
              console.log("response", responseData);
              financeData = responseData;
            } else {
              // Handle case where no session exists
              financeData = {
                success: false,
                error: "No active session",
              };
            }
          }

          if (financeData.success && financeData.data) {
            // Update date settings based on user data
            if (financeData.data.start_date && financeData.data.end_date) {
              // Set date range from user preferences
              setDateRange({
                startDate: financeData.data.start_date,
                endDate: financeData.data.end_date,
              });
            }

            // Store all financial data
            if (financeData.data.financial_data) {
              setFinancialData(financeData.data.financial_data);

              // Find last month with data instead of using current month
              const monthsWithData = Object.keys(
                financeData.data.financial_data
              );
              if (monthsWithData.length > 0) {
                // Sort months chronologically
                monthsWithData.sort((a, b) => {
                  // Parse month-year format (e.g., "january-2023")
                  const [aMonth, aYear] = a.split("-");
                  const [bMonth, bYear] = b.split("-");

                  // Compare years first
                  if (aYear !== bYear) {
                    return parseInt(aYear) - parseInt(bYear);
                  }
                  // If same year, compare months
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
                    monthOrder[
                      aMonth.toLowerCase() as keyof typeof monthOrder
                    ] -
                    monthOrder[bMonth.toLowerCase() as keyof typeof monthOrder]
                  );
                });

                // Use the last available month
                const lastAvailableMonth =
                  monthsWithData[monthsWithData.length - 1];
                const [monthName, year] = lastAvailableMonth.split("-");

                // Convert month name to number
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
                  monthToNumber[
                    monthName.toLowerCase() as keyof typeof monthToNumber
                  ];

                // Determine quarter if it's a quarterly view
                let quarter: 1 | 2 | 3 | 4 = 1;
                if (parseInt(monthNumber) <= 3) quarter = 1;
                else if (parseInt(monthNumber) <= 6) quarter = 2;
                else if (parseInt(monthNumber) <= 9) quarter = 3;
                else quarter = 4;

                // Override the latest period with the last available data period
                const lastDataPeriod = {
                  viewMode: "monthly" as const,
                  month: monthNumber,
                  startMonth: monthNumber,
                  year: year,
                  endMonth: monthNumber,
                  activeQuarter: quarter,
                };

                setInitialPeriod(lastDataPeriod);
                console.log(
                  "Setting initial period to last available data:",
                  lastDataPeriod
                );
              } else {
                // Use latest available period if financial data exists
                const latestPeriod = getLatestAvailablePeriod(financeData);
                setInitialPeriod(latestPeriod);
              }
            } else {
              // Use latest available period if financial data exists
              const latestPeriod = getLatestAvailablePeriod(financeData);
              setInitialPeriod(latestPeriod);
            }
          } else {
            console.warn("No financial data available");
            // Fallback to latest feasible period
            const latestPeriod = getLatestFeasiblePeriod();
            setInitialPeriod(latestPeriod);
          }
        } catch (err) {
          console.error("Error fetching financial data:", err);
          // Fallback to latest feasible period
          const latestPeriod = getLatestFeasiblePeriod();
          setInitialPeriod(latestPeriod);
        }

        setIsLoading(false);
      } catch (err) {
        console.error("Error checking profile status:", err);
        setError("Failed to load finance report. Please try again.");
        setIsLoading(false);
      }
    };

    checkProfileStatus();
  }, [router, selectedInstance]);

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

  if (!initialPeriod) {
    return (
      <div className="min-h-screen bg-muted flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Preparing finance report...</p>
        </div>
      </div>
    );
  }

  // Build permissions for new report (full access)
  // For new reports, we use a temporary reportId and userId
  const tempReportId = "new-report";
  const permissions: ReportPermissions = userId
    ? fullAccessPermissions(tempReportId, userId, "owner")
    : {
        reportId: tempReportId,
        userId: "",
        role: "owner",
        reportType: "personal",
        isOwner: true,
        permissions: {
          canView: true,
          canEdit: true,
          canDelete: true,
          canShare: true,
          canDownload: true,
          canManageSettings: true,
        },
      };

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
                  <div className="flex items-center justify-between">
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
                                      router.push("/finance-report/new-report");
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
                                        templateId === template.id;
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
                                        templateId === template.id;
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
                                        templateId === template.id;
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
                                        templateId === template.id;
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
                                      savedReport?.id === report.id;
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
                        reportId={undefined}
                        onDownload={handleCustomPDFGeneration}
                        isGenerating={isGenerating}
                        onSave={handleSaveReport}
                        isSaving={isSaving}
                        showSaveButton={userId !== null}
                        title={templateName || "New Financial Report"}
                        canSave={true}
                        canShare={true}
                        canDownload={true}
                        isPublic={false}
                        publicKey={undefined}
                        onRefreshData={() => {}}
                        hasUnsavedChanges={hasUnsavedChanges}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Report Editor */}
            <div className="min-h-screen">
              <FinanceReportView
                permissions={permissions.permissions}
                initialPeriod={initialPeriod}
                financialData={financialData}
                dateRange={dateRange}
                templateBlocks={templateBlocks}
                templateName={templateName || undefined}
                templateId={templateId || undefined}
                userId={userId || undefined}
                isNewReport={true}
                loggedIn={true}
                onUnsavedChangesChange={setHasUnsavedChanges}
                onSavingChange={setIsSaving}
              />
            </div>
          </div>
        </FinanceDataProvider>
      </main>
    </div>
  );
}

