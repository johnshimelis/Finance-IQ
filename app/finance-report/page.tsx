"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LoadingScreen } from "@/components/ui/loading";
import FinanceReportView from "./FinanceReportView";
import FinanceReportDashboard from "./components/FinanceReportDashboard";
import {
  getLatestFeasiblePeriod,
  getLatestAvailablePeriod,
  type SelectedPeriod,
} from "./utils/financialDataService";
import {
  generateBlocksFromTemplate,
  getTemplateById,
} from "./utils/reportTemplates";
import { createClient } from "@/utils/supabase/client";
import { FinanceDataProvider } from "./contexts/FinanceDataContext";
import { Button } from "@/components/ui/button";
import { ArrowLeft, FileText } from "lucide-react";
import { SavedReport } from "@/app/api/saved-reports/route";
import BlurryFeature from "@/app/components/blurryFeature";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { getDemoFinancialData } from "../lib/demoData";

interface FinancialData {
  [key: string]: any[];
}

interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  category: "standard" | "executive" | "analysis" | "custom";
  estimatedTime: string;
  features: string[];
  color: string;
  blocks: string[];
}

export default function FinanceReportPage() {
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
  const [currentView, setCurrentView] = useState<"dashboard" | "editor">(
    "dashboard"
  );
  const [selectedTemplate, setSelectedTemplate] =
    useState<ReportTemplate | null>(null);
  const [templateBlocks, setTemplateBlocks] = useState<any[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const router = useRouter();

  // Get NetSuite instance context
  const { selectedInstance } = useNetSuiteInstance();

  // Check if we're in demo mode
  const isDemoMode = selectedInstance?.id === "demo-instance";

  // Handle template selection
  const handleSelectTemplate = (template: ReportTemplate) => {
    // For templates, we can navigate to new route with template info in query params
    // Use a simpler approach by just passing the template ID
    router.push(`/finance-report/new?templateId=${template.id}`);
  };

  // Handle back to dashboard
  const handleBackToDashboard = () => {
    router.push("/dashboard/finance-report");
  };

  // Handle create from scratch
  const handleCreateFromScratch = () => {
    // Navigate to the new report creation route
    router.push("/finance-report/new");
  };
  useEffect(() => {
    console.log("currentView", currentView);
  }, [currentView]);

  // Handle period change
  const handlePeriodChange = (newPeriod: Partial<SelectedPeriod>) => {
    if (initialPeriod) {
      setInitialPeriod({ ...initialPeriod, ...newPeriod });
    }
  };

  // Handle loading saved report
  const handleLoadSavedReport = (savedReport: SavedReport) => {
    // Convert saved report to template for loading
    const reportAsTemplate: ReportTemplate = {
      id: `saved-${savedReport.id}`,
      name: savedReport.report_name,
      description: savedReport.description || "Loaded from saved reports",
      icon: <FileText className="w-6 h-6" />,
      category: (savedReport.category as any) || "custom",
      estimatedTime: savedReport.estimated_time || "5 min",
      features: ["Saved Report", "Pre-configured"],
      color:
        "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800",
      blocks: savedReport.blocks?.map((block) => block.type) || [],
    };

    setSelectedTemplate(reportAsTemplate);
    setTemplateBlocks(savedReport.blocks || []);
    console.log(
      "savedReport",
      savedReport,
      "line",
      106,
      "initialPeriod",
      savedReport.period_config
    );

    // Set period from saved report if available
    if (savedReport.period_config) {
      setInitialPeriod(savedReport.period_config);
    }

    setCurrentView("editor");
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

        console.log("userData", userData);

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
              if ("[monthsWithData]".length > 0) {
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
                  lastDataPeriod,
                  "line",
                  260
                );
              } else {
                // Use latest available period from actual data
                const latestPeriod = getLatestAvailablePeriod(financialData);
                setInitialPeriod(latestPeriod);
              }
            } else {
              // Use latest available period if financial data exists
              const latestPeriod = getLatestAvailablePeriod(financialData);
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

  // Monitor selectedInstance changes to update demo mode
  useEffect(() => {
    if (selectedInstance) {
      console.log("Selected instance changed:", selectedInstance.id);
      // The isDemoMode will automatically update since it's derived from selectedInstance
      // You can add any additional logic here if needed when instance changes
    }
  }, [selectedInstance]);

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

  return (
    <div className="min-h-screen bg-muted">
      <main className="pt-0">
        <FinanceDataProvider initialFinancialData={financialData}>
          <BlurryFeature
            message="Add netsuite company to use Finance Reports feature"
            subMessage="Connect your NetSuite account to access the full Finance Reports functionality"
            className={isDemoMode ? "hidden" : ""}
          >
            {currentView === "dashboard" ? (
              <FinanceReportDashboard
                onSelectTemplate={handleSelectTemplate}
                onCreateFromScratch={handleCreateFromScratch}
                onLoadSavedReport={handleLoadSavedReport}
                selectedPeriod={initialPeriod}
                onPeriodChange={handlePeriodChange}
                preloadedFinancialData={financialData}
                dateRange={dateRange}
                userId={userId || undefined}
              />
            ) : (
              <div className="min-h-screen">
                {/* Back to Dashboard Button */}
                <div className="bg-card border-b border-border px-6 py-3">
                  <div className="flex items-center gap-4">
                    <Button
                      variant="ghost"
                      onClick={handleBackToDashboard}
                      className="flex items-center gap-2 text-card-foreground hover:bg-accent hover:text-accent-foreground"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Back to Dashboard
                    </Button>
                    <div className="h-6 w-px bg-border" />
                    <div>
                      <h2 className="font-semibold text-foreground">
                        {selectedTemplate?.name || "Financial Report"}
                      </h2>
                      <p className="text-sm text-muted-foreground">
                        {selectedTemplate?.description ||
                          "Custom financial report"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Report Editor */}
                <div className="min-h-screen">
                  <FinanceReportView
                    initialPeriod={initialPeriod}
                    financialData={financialData}
                    dateRange={dateRange}
                    templateBlocks={templateBlocks}
                    templateName={selectedTemplate?.name}
                    permissions={{
                      canView: true,
                      canEdit: false,
                      canDelete: false,
                      canShare: true,
                      canDownload: true,
                      canManageSettings: true,
                    }}
                  />
                </div>
              </div>
            )}
          </BlurryFeature>
        </FinanceDataProvider>
      </main>
    </div>
  );
}
