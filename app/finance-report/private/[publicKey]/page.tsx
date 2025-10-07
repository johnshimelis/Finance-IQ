"use client";
import { useEffect, useState } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import {
  getLatestFeasiblePeriod,
  type SelectedPeriod,
} from "../../utils/financialDataService";
import { SavedReport } from "@/app/api/saved-reports/route";
import { LoadingSpinner } from "@/app/components/LoadingSpinner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, Eye, Lock } from "lucide-react";
import FinanceReportView from "@/app/finance-report/FinanceReportView";

export default function PublicReportPage() {
  const params = useParams();
  const publicKey = params.publicKey as string;
  const router = useRouter();

  const [userId, setUserId] = useState<string | null>(null);

  const [reportData, setReportData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [initialPeriod, setInitialPeriod] = useState<SelectedPeriod | null>(
    null
  );
  const [financialData, setFinancialData] = useState<any>(null);
  const [dateRange, setDateRange] = useState<{
    startDate: string | null;
    endDate: string | null;
  }>({
    startDate: null,
    endDate: null,
  });
  const [templateBlocks, setTemplateBlocks] = useState<any[]>([]);
  const searchParams = useSearchParams();
  const reportId = publicKey;

  // Handle navigation to ensure proper provider context
  const handleLoginClick = (e: React.MouseEvent) => {
    e.preventDefault();

    // Store the transformed URL for post-login redirect
    // Transform from /finance-report/private/[key] to /finance-report/[key]
    const currentPath = window.location.pathname;
    const transformedPath = currentPath.replace(
      "/finance-report/private/",
      "/finance-report/"
    );
    localStorage.setItem("redirectAfterLogin", transformedPath);
    console.log("Stored redirect path for login:", transformedPath);

    // Option 1: Force a full page navigation to ensure providers are properly initialized
    // This prevents the "useNotification must be used within a NotificationProvider" error
    // when navigating from public pages (which don't have NotificationProvider) to authenticated pages
    window.location.href = "/log-in";

    // Option 2: Use router.push (but this may still cause provider context issues)
    // router.push('/log-in')
  };

  const handleSignUpClick = (e: React.MouseEvent) => {
    e.preventDefault();

    // Store the transformed URL for post-login redirect
    // Transform from /finance-report/private/[key] to /finance-report/[key]
    const currentPath = window.location.pathname;
    const transformedPath = currentPath.replace(
      "/finance-report/private/",
      "/finance-report/"
    );
    localStorage.setItem("redirectAfterLogin", transformedPath);
    console.log("Stored redirect path for signup:", transformedPath);

    // Option 1: Force a full page navigation to ensure providers are properly initialized
    // This prevents the "useNotification must be used within a NotificationProvider" error
    // when navigating from public pages (which don't have NotificationProvider) to authenticated pages
    window.location.href = "/sign-up";

    // Option 2: Use router.push (but this may still cause provider context issues)
    // router.push('/sign-up')
  };

  const handleHomeClick = (e: React.MouseEvent) => {
    e.preventDefault();
    // Option 1: Force a full page navigation to ensure providers are properly initialized
    // This prevents the "useNotification must be used within a NotificationProvider" error
    // when navigating from public pages (which don't have NotificationProvider) to authenticated pages
    window.location.href = "/";

    // Option 2: Use router.push (but this may still cause provider context issues)
    // router.push('/')
  };

  useEffect(() => {
    async function loadPublicReport() {
      try {
        setIsLoading(true);
        setError(null);

        // const response = await fetch(`/api/finance-report/public/${publicKey}'?isPublic=false'}`)
        // const result = await response.json()

        const url = new URL(
          `/api/finance-report/public/${encodeURIComponent(reportId)}`,
          window.location.origin
        );
        url.searchParams.set("isPublic", "false");
        const response = await fetch(url.toString());
        const result = await response.json();

        console.log("result", result);

        if (!response.ok) {
          throw new Error(result.error || "Failed to load report");
        }

        if (!result.success) {
          throw new Error(
            result.error || "Report not found or not publicly accessible"
          );
        }

        setReportData(result.data);

        // Set initial period from report config
        if (result.data.report.period_config) {
          setInitialPeriod(result.data.report.period_config);
        }

        // For public reports, we'll use demo data or create a simplified view
        // You can modify this based on your needs
        const demoData = {
          financial_data: {},
          start_date:
            result.data.report.period_config?.startDate || "2024-01-01",
          end_date: result.data.report.period_config?.endDate || "2024-12-31",
        };
        setFinancialData(result.data.report.financial_data);
        setTemplateBlocks(result.data.report.blocks);
      } catch (error) {
        console.error("Error loading public report:", error);
        setError(
          error instanceof Error ? error.message : "Failed to load report"
        );
      } finally {
        setIsLoading(false);
      }
    }

    loadPublicReport();
  }, [publicKey]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-muted flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner />
          <p className="mt-4 text-muted-foreground">Loading report...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-muted flex items-center justify-center">
        <div className="max-w-md mx-auto text-center">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h1 className="text-xl font-semibold text-foreground mb-2">
            Report Not Found
          </h1>
          <p className="text-muted-foreground mb-4">{error}</p>
          <p className="text-sm text-muted-foreground">
            This link may be invalid or the report is no longer publicly
            accessible.
          </p>
        </div>
      </div>
    );
  }

  if (!reportData) {
    return (
      <div className="min-h-screen bg-muted flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <AlertDescription>No report data available</AlertDescription>
        </div>
      </div>
    );
  }

  const { report } = reportData;

  return (
    <div className="min-h-screen bg-muted">
      {/* Public Navigation Bar - Matching existing navbar theme */}
      <nav className="w-full bg-[#081D40] py-4 px-4">
        <div className="container mx-auto flex items-center">
          <button onClick={handleHomeClick} className="mr-auto">
            <div className="flex items-center">
              <div className="text-2xl font-bold text-white">
                Finance<span className="text-[#FFC615]">IQ</span>
              </div>
            </div>
          </button>

          <div className="flex items-center space-x-2 md:space-x-4 ml-12 md:ml-24">
            <button
              onClick={handleLoginClick}
              className="px-4 py-2 border-2 border-white/30 rounded-lg text-white hover:border-[#3788d8] hover:text-[#3788d8] transition-all duration-300"
            >
              Login
            </button>
            <button
              onClick={handleSignUpClick}
              className="bg-[#FFC615] hover:bg-[#FFC615]/90 text-[#081D40] border-none font-semibold px-4 py-2 rounded-lg"
            >
              <span className="hidden sm:inline">Start Free Trial</span>
              <span className="sm:hidden">Start Trial</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Simplified Report Content */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <FinanceReportView
          loggedIn={false}
          initialPeriod={initialPeriod ?? null}
          financialData={financialData}
          dateRange={dateRange}
          templateBlocks={templateBlocks}
          templateName={
            reportId === "new"
              ? searchParams.get("templateId")
                ? undefined
                : "New Report"
              : report?.report_name
          }
          templateId={searchParams.get("templateId") || undefined}
          savedReportId={reportId !== "new" ? reportId : undefined}
          savedReportDescription={report?.description}
          userId={userId}
          isNewReport={reportId === "new"}
          isPublic={report?.is_public || false}
          publicReportData={report?.is_public ? report : undefined}
        />
      </div>
    </div>
  );
}
