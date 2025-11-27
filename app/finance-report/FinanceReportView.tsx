"use client";

import React, { useRef, useState, useEffect, use } from "react";
import { Separator } from "@/components/ui/separator";
import { Permissions } from "./types/permissions";
// Hooks
import { useReportLogic } from "@/app/hooks/useReportLogic";
import { useFinanceData } from "./contexts/FinanceDataContext";
import { AnalysisFilterProvider } from "../dashboard/board/contexts/AnalysisFilterContext";

// Components
import ReportHeader from "./components/ReportHeader";
import EditableContent from "./components/EditableContent";
import BlockEditor, {
  type BlockEditorMethods,
} from "./components/blocks/BlockEditor";
import ReportSidebar from "./components/ReportSidebar";
import MiniSidebar from "./components/MiniSidebar";
import SaveReportDialog from "./components/SaveReportDialog";
import DownloadingIndicator from "./components/DownloadingIndicator";

// Sections - keeping only the title section
import ReportTitleSection from "./components/sections/ReportTitleSection";

// Types and Utils
import { type ViewMode } from "./components/DatePicker";
import {
  type FinancialData,
  type SelectedPeriod,
  handlePeriodChange as handlePeriodChangeUtil,
  standardizeFinancialType,
} from "./utils/financialDataService";
import { getTemplateById, type ReportTemplate } from "./utils/reportTemplates";

// Block options matching BlockSelector exactly (grid units only)
const blockOptions = [
  {
    type: "text",
    label: "Text",
    description: "Add a paragraph or heading",
    icon: "Type",
    category: "content",
    defaultWidth: 3,
    defaultHeight: 2,
    minWidth: 2,
    maxWidth: 12,
    minHeight: 1,
    maxHeight: 10,
  },
  {
    type: "executiveSummary",
    label: "Executive Summary",
    description: "Key highlights and performance overview",
    icon: "Briefcase",
    category: "content",
    defaultWidth: 12,
    defaultHeight: 12,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 18,
  },
  {
    type: "individualMetric",
    label: "Metric Card",
    description: "Single financial metric in a clean card",
    icon: "Calculator",
    category: "financial",
    defaultWidth: 3,
    defaultHeight: 2,
    minWidth: 2,
    maxWidth: 6,
    minHeight: 2,
    maxHeight: 6,
  },
  {
    type: "groupedMetrics",
    label: "Metrics Group",
    description: "Multiple metrics in a simple grid",
    icon: "BarChart3",
    category: "financial",
    defaultWidth: 12,
    defaultHeight: 4,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 12,
  },
  {
    type: "metrics",
    label: "Metrics Cards",
    description: "Display key financial metrics",
    icon: "Calculator",
    category: "financial",
    defaultWidth: 12,
    defaultHeight: 3,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 24,
  },
  {
    type: "financialAnalysis",
    label: "Financial Analysis",
    description: "Revenue and expense analysis",
    icon: "TrendingUp",
    category: "financial",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 15,
  },
  {
    type: "quarterlyTable",
    label: "Yearly Performance",
    description: "Yearly financial data table",
    icon: "Table",
    category: "financial",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 8,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 15,
  },
  {
    type: "incomeStatement",
    label: "Income Statement",
    description: "Revenue and expense breakdown",
    icon: "FileBarChart",
    category: "financial",
    defaultWidth: 12,
    defaultHeight: 4,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 18,
  },
  {
    type: "balanceSheet",
    label: "Balance Sheet",
    description: "Assets, liabilities and equity breakdown",
    icon: "FileBarChart",
    category: "financial",
    defaultWidth: 12,
    defaultHeight: 3,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 18,
  },
  {
    type: "cashFlow",
    label: "Cash Flow Statement",
    description: "Operating, investing, and financing activities",
    icon: "CreditCard",
    category: "financial",
    defaultWidth: 12,
    defaultHeight: 13,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 19,
  },
  {
    type: "revenueChart",
    label: "Revenue Chart",
    description: "Visual revenue growth trends",
    icon: "LineChart",
    category: "analysis",
    defaultWidth: 6,
    defaultHeight: 4,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 12,
  },
  {
    type: "cogsChart",
    label: "COGS Chart",
    description: "Cost of goods sold trends and analysis",
    icon: "Package",
    category: "analysis",
    defaultWidth: 6,
    defaultHeight: 4,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 12,
  },
  {
    type: "expensesChart",
    label: "Expenses Chart",
    description: "Operating expenses trends and analysis",
    icon: "Receipt",
    category: "analysis",
    defaultWidth: 6,
    defaultHeight: 4,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 12,
  },
  {
    type: "topRevenueAccounts",
    label: "Top Revenue Accounts",
    description: "Ranked list of revenue accounts",
    icon: "BarChart3",
    category: "gl-accounts",
    defaultWidth: 6,
    defaultHeight: 6,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 10,
    hasEditCapability: true,
  },
  {
    type: "topExpenseAccounts",
    label: "Top Expense Accounts",
    description: "Ranked list of expense accounts",
    icon: "Receipt",
    category: "gl-accounts",
    defaultWidth: 6,
    defaultHeight: 6,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 10,
    hasEditCapability: true,
  },
  {
    type: "glAccountChart",
    label: "GL Account Chart",
    description:
      "Compare GL account groups from income statement, balance sheet, and chart of accounts",
    icon: "Folder",
    category: "gl-accounts",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 12,
  },
  {
    type: "glAccountComparison",
    label: "GL Account Comparison",
    description:
      "Compare chart of accounts metrics between periods with horizontal bar charts",
    icon: "BarChart3",
    category: "gl-accounts",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 18,
  },
  {
    type: "profitabilityGraph",
    label: "Profitability Graph",
    description: "Revenue vs costs breakeven analysis",
    icon: "TrendingUp",
    category: "analysis",
    defaultWidth: 8,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 12,
  },
  {
    type: "classificationChart",
    label: "Classification Chart",
    description: "Visualize data by classification",
    icon: "PieChart",
    category: "analysis",
    defaultWidth: 6,
    defaultHeight: 4,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 12,
  },
  {
    type: "pieChart",
    label: "Pie Chart",
    description: "Display data as a pie chart",
    icon: "PieChart",
    category: "analysis",
    defaultWidth: 6,
    defaultHeight: 4,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 12,
  },
  {
    type: "graph",
    label: "Graph",
    description: "A generic graph block",
    icon: "LineChart",
    category: "analysis",
    defaultWidth: 8,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 12,
  },
  {
    type: "futureOutlook",
    label: "Future Outlook",
    description: "Projections and strategic outlook",
    icon: "Target",
    category: "analysis",
    defaultWidth: 12,
    defaultHeight: 3,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 15,
  },
  {
    type: "kpiResults",
    label: "KPI Results",
    description: "Comprehensive KPI metrics with sparklines and trends",
    icon: "Target",
    category: "kpi",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 3,
    maxWidth: 12,
    minHeight: 2,
    maxHeight: 15,
  },
  {
    type: "kpiProfitabilityChart",
    label: "KPI Profitability Chart",
    description: "Profitability metrics chart visualization only",
    icon: "BarChart3",
    category: "kpi",
    defaultWidth: 6,
    defaultHeight: 4,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 12,
  },
  {
    type: "kpiProfitabilityTable",
    label: "KPI Profitability Table",
    description: "Profitability KPI cards and data table only",
    icon: "Table",
    category: "kpi",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 12,
  },
  {
    type: "kpiLiquidityChart",
    label: "KPI Liquidity Chart",
    description: "Liquidity metrics chart visualization only",
    icon: "BarChart3",
    category: "kpi",
    defaultWidth: 6,
    defaultHeight: 4,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 12,
  },
  {
    type: "kpiLiquidityTable",
    label: "KPI Liquidity Table",
    description: "Liquidity KPI cards and data table only",
    icon: "Table",
    category: "kpi",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 12,
  },
  {
    type: "kpiEfficiencyChart",
    label: "KPI Efficiency Chart",
    description: "Efficiency metrics chart visualization only",
    icon: "BarChart3",
    category: "kpi",
    defaultWidth: 6,
    defaultHeight: 4,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 12,
  },
  {
    type: "kpiEfficiencyTable",
    label: "KPI Efficiency Table",
    description: "Efficiency KPI cards and data table only",
    icon: "Table",
    category: "kpi",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 12,
  },
  {
    type: "footer",
    label: "Report Footer",
    description: "Company information and copyright",
    icon: "FileSignature",
    category: "content",
    defaultWidth: 12,
    defaultHeight: 2,
    minWidth: 8,
    maxWidth: 12,
    minHeight: 1,
    maxHeight: 3,
  },
  {
    type: "columnWrapper",
    label: "Columns Layout",
    description: "Side-by-side column layout (max 3)",
    icon: "Columns",
    category: "content",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 8,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 12,
  },
  {
    type: "pageBreak",
    label: "Page Break",
    description: "Force content below to start on a new page in PDF",
    icon: "Scissors",
    category: "content",
    defaultWidth: 12,
    defaultHeight: 1,
    minWidth: 12,
    maxWidth: 12,
    minHeight: 1,
    maxHeight: 1,
  },
  {
    type: "banner",
    label: "Banner",
    description: "Colored background with editable text",
    icon: "Palette",
    category: "content",
    defaultWidth: 12,
    defaultHeight: 2,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 1,
    maxHeight: 6,
  },
  {
    type: "media",
    label: "Media",
    description: "Images, videos, or galleries",
    icon: "Image",
    category: "content",
    defaultWidth: 6,
    defaultHeight: 4,
    minWidth: 3,
    maxWidth: 12,
    minHeight: 2,
    maxHeight: 8,
  },
  {
    type: "gridMedia",
    label: "Media Grid",
    description: "Multiple images in a grid layout",
    icon: "Image",
    category: "content",
    defaultWidth: 8,
    defaultHeight: 6,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 10,
  },
  {
    type: "glRevenueVsExpensesChart",
    label: "Revenue vs Expenses",
    description: "Compare revenue and expense trends over time",
    icon: "TrendingUp",
    category: "gl-accounts",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 10,
  },
  {
    type: "glExpensesAnalysis",
    label: "Expenses Analysis",
    description: "Detailed analysis of expense categories",
    icon: "Receipt",
    category: "gl-accounts",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 12,
  },
];

// Styles
import "./styles/styles.css";
import { cn } from "@/lib/utils";
import { SavedReport } from "@/app/api/saved-reports/route";
import { useRouter } from "next/navigation";
import { FeedbackButton } from "@/components/ui/feedback-button";
import { useSavedReports } from "@/app/hooks/useSavedReports";

interface FinanceReportViewProps {
  permissions: Permissions;
  initialPeriod: SelectedPeriod | null;
  financialData?: { [key: string]: any[] } | null;
  dateRange?: {
    startDate: string | null;
    endDate: string | null;
  };
  templateBlocks?: any[];
  templateName?: string;
  templateId?: string;
  savedReportId?: string;
  savedReportDescription?: string;
  userId?: string | null;
  isNewReport?: boolean;
  isPublic?: boolean;
  publicReportData?: SavedReport;
  loggedIn?: boolean;
  onUnsavedChangesChange?: (hasChanges: boolean) => void;
  onSavingChange?: (isSaving: boolean) => void;
}

export default function FinanceReportView({
  permissions,
  initialPeriod,
  financialData: initialFinancialData = null,
  dateRange = { startDate: null, endDate: null },
  templateBlocks = [],
  templateName,
  templateId,
  savedReportId,
  savedReportDescription,
  userId,
  isNewReport = false,
  isPublic = false,
  publicReportData,
  loggedIn = true,
  onUnsavedChangesChange,
  onSavingChange,
}: FinanceReportViewProps) {
  const [isScrolled, setIsScrolled] = React.useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  // Get the context setter to update financial data
  const {
    setFinancialData: setContextFinancialData,
    filters,
    columnSelections,
  } = useFinanceData();

  // Log column selections for debugging
  React.useEffect(() => {
    console.log(
      "[FinanceReportView] columnSelections changed:",
      columnSelections
    );
  }, [columnSelections]);

  console.log(
    "initialPeriod inside FinanceReportView",
    initialPeriod,
    "type:",
    typeof initialPeriod,
    "line",
    78
  );

  // Period state - initialized with prop
  const [selectedPeriod, setSelectedPeriod] = useState<SelectedPeriod | null>(
    initialPeriod
  );

  // Financial data state
  const [financialData, setFinancialData] = useState<FinancialData | null>(
    null
  );
  const [isLoadingFinancialData, setIsLoadingFinancialData] = useState(false);
  const [dateError, setDateError] = useState<string | null>(null);

  // Sidebar expansion state
  const [isSidebarVisible, setIsSidebarVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>("");

  // Cursor position for block insertion
  const [lastClickPosition, setLastClickPosition] = useState<number>(-1);

  // Financial statement filter state
  const [selectedFinancialStatement, setSelectedFinancialStatement] = useState<"both" | "income" | "balance" | "cashflow" | "snippet">("both");

  // Ref for scrolling to new components
  const reportContainerRef = useRef<HTMLDivElement>(null);

  // Save dialog state
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentSavedReport, setCurrentSavedReport] =
    useState<SavedReport | null>(
      !isNewReport && savedReportId
        ? ({ id: savedReportId } as SavedReport)
        : null
    );

  console.log("currentSavedReport", currentSavedReport);

  // Company name state for PDF header
  const [companyName, setCompanyName] = useState<string>("Your Company");

  // Print mode state for browser-native PDF export
  const [isPrintMode, setIsPrintMode] = useState<boolean>(false);

  // Public access handling
  const [isPublicMode, setIsPublicMode] = useState<boolean>(isPublic);

  // If this is a public report, set the saved report data
  useEffect(() => {
    if (isPublic && publicReportData) {
      setCurrentSavedReport(publicReportData);
      // For public reports, we don't need to fetch financial data
      // as it's already provided or we'll use demo data
    }
  }, [isPublic, publicReportData]);

  const router = useRouter();

  // For saved reports, use the saved report name and description
  const initialTitle = !isNewReport && templateName ? templateName : undefined;
  const initialSubtitle =
    !isNewReport && savedReportDescription !== undefined
      ? savedReportDescription
      : undefined;

  console.log("templateBlocks", templateBlocks);

  const {
    reportData,
    handleContentChange,
    handleTableDataChange,
    handleTableHeaderChange,
    handleTextContentChange,
    handleBlockUpdate,
    handleBlockUpdateFn,
    chartData,
  } = useReportLogic(templateBlocks, initialTitle, initialSubtitle);

  // Unsaved changes tracking
  const [lastSavedState, setLastSavedState] = useState<any>(null);
  const isLoadingRef = useRef(true);

  // Saved reports hook for direct saving
  const { updateSavedReport } = useSavedReports(userId || undefined);

  // Direct save function for existing reports (no dialog)
  // Uses the exact same logic as SaveReportDialog.handleSave
  const handleDirectSave = React.useCallback(async (): Promise<boolean> => {
    if (!currentSavedReport?.id || !userId) {
      console.error("Cannot save: missing report ID or user ID");
      return false;
    }

    setIsSaving(true);
    if (onSavingChange) {
      onSavingChange(true);
    }

    try {
      // Ensure all blocks have IDs and are properly structured
      // (Same as SaveReportDialog line 241-249)
      const processedBlocks = (reportData.blocks || []).map((block) => ({
        ...block,
        id: block.id || crypto.randomUUID(),
        // Ensure any nested configurations are included
        ...(block.chartConfig && { chartConfig: block.chartConfig }),
        ...(block.tableConfig && { tableConfig: block.tableConfig }),
        ...(block.gridConfig && { gridConfig: block.gridConfig }),
        ...(block.mediaConfig && { mediaConfig: block.mediaConfig }),
      }));

      // Build report data payload with exact same structure as SaveReportDialog
      // (Same as SaveReportDialog line 251-268)
      const reportPayload = {
        report_name: reportData.title || currentSavedReport.report_name || "",
        description:
          reportData.subtitle || currentSavedReport.description || "",
        category: currentSavedReport.category || "custom",
        report_config: {
          ...(reportData as any),
          title: reportData.title || "",
          subtitle: reportData.subtitle || "", // Always use empty string instead of undefined
          header: (reportData as any).headerSettings || ({} as any),
          // Financial statement titles
          cashFlowTitle: (reportData as any).cashFlowTitle || "",
          balanceSheetTitle: (reportData as any).balanceSheetTitle || "",
          incomeStatementTitle: (reportData as any).incomeStatementTitle || "",
          // Financial statement descriptions
          cashFlowDescription: (reportData as any).cashFlowDescription || "",
          balanceSheetDescription:
            (reportData as any).balanceSheetDescription || "",
          incomeStatementDescription:
            (reportData as any).incomeStatementDescription || "",
        },
        blocks: processedBlocks,
        period_config: selectedPeriod || undefined,
        estimated_time: currentSavedReport.estimated_time || "5-10 minutes",
        tags:
          currentSavedReport.tags && currentSavedReport.tags.length > 0
            ? currentSavedReport.tags
            : [],
        color: currentSavedReport.color || "",
        filters: filters,
        columns: columnSelections,
      };

      // Log the outgoing payload so it is visible in the browser console
      // (Same as SaveReportDialog line 271-277)
      console.log("[DirectSave] Sending save request", {
        mode: "PUT /api/saved-reports",
        reportId: currentSavedReport.id,
        payload: reportPayload,
      });

      const savedReport = await updateSavedReport(
        currentSavedReport.id,
        reportPayload
      );

      console.log("[DirectSave] Save request finished", {
        success: !!savedReport,
        id: savedReport?.id,
      });

      if (savedReport) {
        // Update current saved report
        setCurrentSavedReport({
          ...savedReport,
          blocks: processedBlocks,
        });

        // Update lastSavedState after successful save
        const savedState = {
          blocks: processedBlocks,
          title: reportData.title || "",
          subtitle: reportData.subtitle || "",
          executiveSummary: (reportData as any).executiveSummary || "",
          headerSettings: (reportData as any).headerSettings || {},
        };
        setLastSavedState(savedState);

        // Notify parent that changes are saved
        if (onUnsavedChangesChange) {
          onUnsavedChangesChange(false);
        }

        console.log("[DirectSave] Report saved successfully");
        return true;
      } else {
        console.error("[DirectSave] Failed to save report");
        return false;
      }
    } catch (error) {
      console.error("[DirectSave] Error saving report:", error);
      return false;
    } finally {
      setIsSaving(false);
      if (onSavingChange) {
        onSavingChange(false);
      }
    }
  }, [
    currentSavedReport,
    userId,
    reportData,
    selectedPeriod,
    updateSavedReport,
    onUnsavedChangesChange,
    onSavingChange,
  ]);

  // Handle print mode for browser-native PDF export
  useEffect(() => {
    const handlePDFRequest = async (event: Event) => {
      try {
        const customEvent = event as CustomEvent;
        console.log(
          "PDF generation requested via custom event:",
          customEvent.detail
        );

        // Set generating state
        setIsGenerating(true);

        // Enter print mode
        setIsPrintMode(true);

        // Wait for DOM to update, then trigger print
        setTimeout(() => {
          window.print();
        }, 100);
      } catch (error) {
        console.error("PDF generation failed:", error);
        setIsPrintMode(false);
        setIsGenerating(false);
      }
    };

    // Add event listener
    window.addEventListener("generatePDF", handlePDFRequest);

    return () => {
      // Cleanup
      window.removeEventListener("generatePDF", handlePDFRequest);
    };
  }, []);

  // Listen for print events to restore normal view
  useEffect(() => {
    const handleAfterPrint = () => {
      console.log("Print dialog closed, restoring normal view");
      setIsPrintMode(false);
      setIsGenerating(false);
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

  // Listen for auto-save event triggered after sharing
  useEffect(() => {
    const handleAutoSave = async (event?: Event) => {
      console.log(
        "[AutoSave] Event detail:",
        (event as CustomEvent | undefined)?.detail
      );

      // Debug: Log the current blocks before auto-save
      console.log(
        "🔍 [AutoSave] Current blocks before saving:",
        reportData.blocks
      );
      console.log("🔍 [AutoSave] Blocks length:", reportData.blocks.length);
      console.log("🔍 [AutoSave] First block:", reportData.blocks[0]);

      try {
        const shareDetail = (event as CustomEvent | undefined)?.detail as
          | {
              shareMode?: "restricted" | "public";
              invitedUsers?: Array<{
                email: string;
                role?: "viewer" | "editor" | "owner";
              }>;
            }
          | undefined;

        const payload = {
          report_name: reportData.title || "Financial Report",
          description: reportData.subtitle || "",
          template_id: undefined,
          category: "custom",
          report_config: {
            title: reportData.title,
            subtitle: reportData.subtitle,
            description: reportData.executiveSummary,
            header: (reportData as any).headerSettings || undefined,
            // Financial statement titles
            cashFlowTitle: (reportData as any).cashFlowTitle || "",
            balanceSheetTitle: (reportData as any).balanceSheetTitle || "",
            incomeStatementTitle:
              (reportData as any).incomeStatementTitle || "",
            // Financial statement descriptions
            cashFlowDescription: (reportData as any).cashFlowDescription || "",
            balanceSheetDescription:
              (reportData as any).balanceSheetDescription || "",
            incomeStatementDescription:
              (reportData as any).incomeStatementDescription || "",
          },
          blocks: reportData.blocks,
          period_config: selectedPeriod,
          filters: filters,
          columns: columnSelections,
          is_public: shareDetail?.shareMode === "public",
        };

        // Log auto-save payload and route
        console.log("[AutoSave] Sending save request", {
          mode:
            !isNewReport && savedReportId
              ? "PUT /api/saved-reports"
              : "POST /api/saved-reports",
          payload,
          shareDetail,
        });

        let reportId = savedReportId;

        if (!isNewReport && savedReportId) {
          const res = await fetch("/api/saved-reports", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: savedReportId, ...payload }),
          });
          const json = await res.json().catch(() => ({}));
          reportId = json?.data?.id || savedReportId;
        } else if (userId) {
          const res = await fetch("/api/saved-reports", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          const json = await res.json().catch(() => ({}));
          reportId = json?.data?.id || reportId;
          if (json?.success && json?.data?.id) {
            setCurrentSavedReport(json.data);

            // Update the URL to reflect the new report ID
            if (isNewReport && json?.data?.id) {
              console.log(
                "[AutoSave] New report created, updating URL to:",
                json.data.id
              );
              // Use replace to avoid adding to browser history
              window.history.replaceState(
                null,
                "",
                `/finance-report/${json.data.id}`
              );
            }
          }
        }

        // If sharing metadata exists, persist is_public and upsert permissions
        if (reportId && shareDetail) {
          try {
            if (shareDetail.shareMode === "public") {
              // For public reports, we don't need to call permissions API
              // The report visibility is handled elsewhere
              console.log("[AutoSave] Report set to public mode");
            } else if (Array.isArray(shareDetail.invitedUsers)) {
              // For invited users, we don't need to call permissions API for public toggle
              // The report visibility is handled elsewhere
              console.log(
                "[AutoSave] Report set to private mode with invited users"
              );

              // Upsert each invitee
              await Promise.all(
                shareDetail.invitedUsers.map((u) => {
                  const payload = {
                    report_id: reportId,
                    grantee_email: u.email,
                    role:
                      u.role === "owner"
                        ? "owner"
                        : u.role === "editor"
                        ? "editor"
                        : "viewer",
                    can_share: u.role === "owner" || u.role === "editor",
                    can_download: true,
                    can_manage_settings: u.role === "owner",
                  };
                  console.log(
                    "[AutoSave] POST /api/report-permissions payload",
                    payload
                  );
                  return fetch("/api/report-permissions", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                  });
                })
              );
            }
          } catch (permErr) {
            console.warn("[AutoSave] permission update failed", permErr);
          }
        }

        console.log("[AutoSave] Save request finished");
      } catch (e) {
        console.error("Auto save failed:", e);
      }
    };

    const handleOpenSaveDialog = () => {
      setIsSaveDialogOpen(true);
    };

    const handleDirectSaveRequest = () => {
      handleDirectSave();
    };

    window.addEventListener("autoSaveReport", handleAutoSave as EventListener);
    window.addEventListener("openSaveDialog", handleOpenSaveDialog);
    window.addEventListener("directSaveReport", handleDirectSaveRequest);
    return () => {
      window.removeEventListener(
        "autoSaveReport",
        handleAutoSave as EventListener
      );
      window.removeEventListener("openSaveDialog", handleOpenSaveDialog);
      window.removeEventListener("directSaveReport", handleDirectSaveRequest);
    };
  }, [
    reportData,
    selectedPeriod,
    isNewReport,
    savedReportId,
    userId,
    handleDirectSave,
  ]);

  // Helper: ensure blocks have unique ids
  const ensureUniqueIds = React.useCallback((arr: any[]) => {
    const seen = new Set<string>();
    return arr.map((b) => {
      let id = b.id as string | undefined;
      if (!id || seen.has(id)) {
        id = `block-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      }
      seen.add(id);
      return { ...b, id };
    });
  }, []);

  // Initialize template blocks and title/subtitle into report data on mount (one-time)
  const seededFromTemplateRef = React.useRef(false);
  useEffect(() => {
    if (!seededFromTemplateRef.current && templateBlocks.length > 0) {
      handleBlockUpdate(ensureUniqueIds(templateBlocks));
      seededFromTemplateRef.current = true;
      // Scroll to top when editor opens with template
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    // Initialize title and subtitle from template if provided
    if (templateId) {
      const template = getTemplateById(templateId);
      if (template) {
        handleContentChange("title", template.name);
        if (template.description) {
          handleContentChange("subtitle", template.description);
        }
      }
    }
  }, [templateBlocks, templateId, ensureUniqueIds]);

  // Fetch user profile data to get company name
  useEffect(() => {
    const fetchUserProfile = async () => {
      if (userId) {
        try {
          const response = await fetch("/api/profile");
          const result = await response.json();

          if (result.user && result.user.company_name) {
            setCompanyName(result.user.company_name);
          } else if (
            result.user &&
            result.user.first_name &&
            result.user.last_name
          ) {
            setCompanyName(
              `${result.user.first_name} ${result.user.last_name}'s Company`
            );
          }
        } catch (error) {
          console.error("Error fetching user profile:", error);
        }
      }
    };

    fetchUserProfile();
  }, [userId]);

  // Track if initial report data has been loaded to prevent re-fetching on every change
  const hasLoadedInitialReportRef = useRef(false);
  const lastLoadedReportIdRef = useRef<string | undefined>(undefined);

  // Reset the loaded flag when reportId changes (user navigated to different report)
  useEffect(() => {
    if (savedReportId !== lastLoadedReportIdRef.current) {
      hasLoadedInitialReportRef.current = false;
      lastLoadedReportIdRef.current = savedReportId;
    }
  }, [savedReportId]);

  // Fetch existing saved report data if editing
  useEffect(() => {
    const fetchSavedReport = async () => {
      // Only fetch on initial load, not when reportData changes
      if (hasLoadedInitialReportRef.current) {
        return;
      }

      if (savedReportId && userId && !isNewReport) {
        try {
          const response = await fetch(`/api/saved-reports?userId=${userId}`);
          const result = await response.json();

          if (result.success) {
            const report = result.data?.find(
              (r: SavedReport) => r.id === savedReportId
            );
            if (report) {
              setCurrentSavedReport(report);

              // Update report data with saved report values
              if (report.report_config) {
                const title =
                  report.report_config.title || report.report_name || "";
                const subtitle =
                  report.report_config.subtitle || report.description || "";

                // Only update if different from current values to avoid loops
                if (title !== reportData.title) {
                  handleContentChange("title", title);
                }

                if (subtitle !== reportData.subtitle) {
                  handleContentChange("subtitle", subtitle);
                }

                // Apply saved header settings if present
                if (report.report_config.header) {
                  handleContentChange(
                    "headerSettings" as any,
                    report.report_config.header as any
                  );
                }

                // Restore financial statement titles (check if property exists, not just truthy)
                if ("cashFlowTitle" in report.report_config) {
                  handleContentChange(
                    "cashFlowTitle",
                    report.report_config.cashFlowTitle || ""
                  );
                }
                if ("balanceSheetTitle" in report.report_config) {
                  handleContentChange(
                    "balanceSheetTitle",
                    report.report_config.balanceSheetTitle || ""
                  );
                }
                if ("incomeStatementTitle" in report.report_config) {
                  handleContentChange(
                    "incomeStatementTitle",
                    report.report_config.incomeStatementTitle || ""
                  );
                }

                // Restore financial statement descriptions (check if property exists, not just truthy)
                if ("cashFlowDescription" in report.report_config) {
                  handleContentChange(
                    "cashFlowDescription",
                    report.report_config.cashFlowDescription || ""
                  );
                }
                if ("balanceSheetDescription" in report.report_config) {
                  handleContentChange(
                    "balanceSheetDescription",
                    report.report_config.balanceSheetDescription || ""
                  );
                }
                if ("incomeStatementDescription" in report.report_config) {
                  handleContentChange(
                    "incomeStatementDescription",
                    report.report_config.incomeStatementDescription || ""
                  );
                }
              } else {
                // If no report_config, use the report name and description directly
                const title = report.report_name || "";
                const subtitle = report.description || "";

                // Only update if different from current values to avoid loops
                if (title !== reportData.title) {
                  handleContentChange("title", title);
                }

                if (subtitle !== reportData.subtitle) {
                  handleContentChange("subtitle", subtitle);
                }
              }

              // Initialize lastSavedState after report is loaded
              setTimeout(() => {
                const savedState = {
                  blocks: report.blocks || [],
                  title:
                    report.report_config?.title || report.report_name || "",
                  subtitle:
                    report.report_config?.subtitle || report.description || "",
                  executiveSummary: report.report_config?.description || "",
                  headerSettings: report.report_config?.header || {},
                  // Financial statement titles
                  cashFlowTitle: report.report_config?.cashFlowTitle || "",
                  balanceSheetTitle:
                    report.report_config?.balanceSheetTitle || "",
                  incomeStatementTitle:
                    report.report_config?.incomeStatementTitle || "",
                  // Financial statement descriptions
                  cashFlowDescription:
                    report.report_config?.cashFlowDescription || "",
                  balanceSheetDescription:
                    report.report_config?.balanceSheetDescription || "",
                  incomeStatementDescription:
                    report.report_config?.incomeStatementDescription || "",
                };
                setLastSavedState(savedState);
                isLoadingRef.current = false;
              }, 500);

              // Update blocks if they exist
              if (report.blocks && report.blocks.length > 0) {
                handleBlockUpdate(ensureUniqueIds(report.blocks));
              }

              // Mark as loaded to prevent re-fetching
              hasLoadedInitialReportRef.current = true;
            }
          }
        } catch (error) {
          console.error("Error fetching saved report:", error);
        }
      } else if (isNewReport) {
        // For new reports, initialize lastSavedState after initial load
        setTimeout(() => {
          const initialState = {
            blocks: reportData.blocks || [],
            title: reportData.title || "",
            subtitle: reportData.subtitle || "",
            executiveSummary: (reportData as any).executiveSummary || "",
            headerSettings: (reportData as any).headerSettings || {},
            // Financial statement titles
            cashFlowTitle: (reportData as any).cashFlowTitle || "",
            balanceSheetTitle: (reportData as any).balanceSheetTitle || "",
            incomeStatementTitle:
              (reportData as any).incomeStatementTitle || "",
            // Financial statement descriptions
            cashFlowDescription: (reportData as any).cashFlowDescription || "",
            balanceSheetDescription:
              (reportData as any).balanceSheetDescription || "",
            incomeStatementDescription:
              (reportData as any).incomeStatementDescription || "",
          };
          setLastSavedState(initialState);
          isLoadingRef.current = false;
        }, 1000);
        hasLoadedInitialReportRef.current = true;
      }
    };

    fetchSavedReport();
  }, [
    savedReportId,
    userId,
    isNewReport,
    // REMOVED reportData.title and reportData.subtitle from dependencies
    // This was causing the effect to re-run every time user changed title/subtitle,
    // which would fetch the saved report and overwrite their changes!
  ]);

  // Change detection function
  const detectChanges = React.useCallback(() => {
    if (!lastSavedState || isLoadingRef.current) {
      return false;
    }

    const currentState = {
      blocks: reportData.blocks || [],
      title: reportData.title || "",
      subtitle: reportData.subtitle || "",
      executiveSummary: (reportData as any).executiveSummary || "",
      headerSettings: (reportData as any).headerSettings || {},
      // Financial statement titles
      cashFlowTitle: (reportData as any).cashFlowTitle || "",
      balanceSheetTitle: (reportData as any).balanceSheetTitle || "",
      incomeStatementTitle: (reportData as any).incomeStatementTitle || "",
      // Financial statement descriptions
      cashFlowDescription: (reportData as any).cashFlowDescription || "",
      balanceSheetDescription:
        (reportData as any).balanceSheetDescription || "",
      incomeStatementDescription:
        (reportData as any).incomeStatementDescription || "",
    };

    return JSON.stringify(currentState) !== JSON.stringify(lastSavedState);
  }, [reportData, lastSavedState]);

  // Update unsaved changes state when reportData changes
  useEffect(() => {
    const hasChanges = detectChanges();
    if (onUnsavedChangesChange) {
      onUnsavedChangesChange(hasChanges);
    }
  }, [detectChanges, onUnsavedChangesChange]);

  // Always use reportData.blocks - this ensures updates are reflected
  const blocksToUse = reportData.blocks;

  // No longer needed for print mode
  // const blocksForPDF = React.useMemo(
  //   () => [{ id: "title-section", type: "title" }, ...reportData.blocks],
  //   [reportData.blocks]
  // );

  // Print mode handler - no longer using PDF generation
  const handleCustomPDFGeneration = async () => {
    // This will be handled by the print mode logic above
    console.log("PDF generation requested - will trigger print mode");
  };

  const handleSaveReport = () => {
    setIsSaveDialogOpen(true);
  };

  const handleSaveSuccess = (savedReport: SavedReport) => {
    setCurrentSavedReport({
      ...savedReport,
      blocks: reportData.blocks, // Ensure we keep the latest blocks
    });

    // Update lastSavedState after successful save
    const savedState = {
      blocks: reportData.blocks || [],
      title: reportData.title || "",
      subtitle: reportData.subtitle || "",
      executiveSummary: (reportData as any).executiveSummary || "",
      headerSettings: (reportData as any).headerSettings || {},
    };
    setLastSavedState(savedState);

    // Notify parent that changes are saved
    if (onUnsavedChangesChange) {
      onUnsavedChangesChange(false);
    }

    // Only redirect if this is a new report (first save)
    // For existing reports, save silently like the dashboard does
    if (isNewReport && savedReport.id) {
      // For new reports, redirect to the saved report URL after a brief delay
      setTimeout(() => {
        router.push(`/finance-report/${savedReport.id}`);
      }, 500);
    }
    // For existing reports, just update the state silently - no redirect
  };

  const handleCloseSaveDialog = () => {
    setIsSaveDialogOpen(false);
  };

  const handleSidebarToggle = () => {
    setIsSidebarVisible(!isSidebarVisible);
  };

  const handleCloseSidebar = () => {
    setIsSidebarVisible(false);
  };

  const handleCategorySelect = (category: string) => {
    if (selectedCategory === category && isSidebarVisible) {
      // If clicking the same category and sidebar is open, close it
      setIsSidebarVisible(false);
      setSelectedCategory("");
    } else {
      // Otherwise, set the category and open sidebar
      setSelectedCategory(category);
      setIsSidebarVisible(true);
    }
  };

  const blockEditorRef = useRef<BlockEditorMethods>(null);

  const handleAddBlock = (blockType: string, metricType?: string) => {
    console.log("🚀🚀🚀 FinanceReportView handleAddBlock CALLED:", { blockType, metricType, metricTypeType: typeof metricType, metricTypeValue: String(metricType || "UNDEFINED") });
    // Always use the BlockEditor's method. Do not fall back to manual creation.
    if (blockEditorRef.current?.handleSelectBlock) {
      // When Income Statement is clicked, create all three financial statement tables
      if (blockType === "incomeStatement") {
        console.log("📊 Creating all three financial statement tables...");
        // Set filter to "both" to show all three tables
        setSelectedFinancialStatement("both");
        
        // Create all three blocks in sequence with delays to ensure proper positioning
        blockEditorRef.current.handleSelectBlock("incomeStatement");
        console.log("✅ Created Income Statement block");
        // Use setTimeout to ensure blocks are created in sequence and positioned correctly
        setTimeout(() => {
          if (blockEditorRef.current?.handleSelectBlock) {
            blockEditorRef.current.handleSelectBlock("balanceSheet");
            console.log("✅ Created Balance Sheet block");
          } else {
            console.error("❌ BlockEditor ref not available for Balance Sheet");
          }
        }, 200);
        setTimeout(() => {
          if (blockEditorRef.current?.handleSelectBlock) {
            console.log("🔄 About to create Cash Flow block...");
            blockEditorRef.current.handleSelectBlock("cashFlow");
            console.log("✅ Created Cash Flow block - handleSelectBlock called");
          } else {
            console.error("❌ BlockEditor ref not available for Cash Flow");
          }
        }, 400);
      } else {
        // For other block types, create normally
        // CRITICAL: Ensure metricType is passed correctly
        console.log("🚀🚀🚀 FinanceReportView: Calling handleSelectBlock with blockType:", blockType, "metricType:", metricType, "metricTypeType:", typeof metricType);
        if (blockType === "balanceSheet" && !metricType) {
          console.warn("⚠️⚠️⚠️ FinanceReportView: balanceSheet block created without metricType! This should not happen for 'This month vs Last month' option.");
        }
        blockEditorRef.current.handleSelectBlock(blockType, metricType);
        console.log("🚀🚀🚀 FinanceReportView: handleSelectBlock call completed");
      }
    } else {
      // This can happen if the editor isn't fully mounted. Log an error for debugging.
      console.error("BlockEditor ref not available. Block could not be added.");
    }
    // Reset click position after inserting
    setLastClickPosition(-1);
  };

  // If initial financial data is provided, format it properly for our component
  useEffect(() => {
    if (initialFinancialData) {
      const currentPeriodKey = getCurrentPeriodKey(selectedPeriod);
      const currentData = initialFinancialData[currentPeriodKey];
      console.log("financialdata available:", !!financialData);
      console.log("initialFinancialData available:", !!initialFinancialData);
      console.log("selectedPeriod", selectedPeriod);
      console.log("currentPeriodKey", currentPeriodKey);

      if (currentData) {
        const formattedData: FinancialData = {
          incomeStatement: currentData
            .filter((item) => item.statement === "income")
            .map((item) => ({
              ...item,
              // Ensure amount is a number
              amount:
                typeof item.amount === "string"
                  ? parseFloat(item.amount)
                  : item.amount,
              // Normalize type for consistent filtering
              type: standardizeFinancialType(item.type || ""),
            })),
          balanceSheet: currentData
            .filter((item) => item.statement === "balance")
            .map((item) => ({
              ...item,
              amount:
                typeof item.amount === "string"
                  ? parseFloat(item.amount)
                  : item.amount,
              type: standardizeFinancialType(item.type || ""),
            })),
          cashFlow: currentData
            .filter((item) => item.statement === "cashflow")
            .map((item) => ({
              ...item,
              amount:
                typeof item.amount === "string"
                  ? parseFloat(item.amount)
                  : item.amount,
              type: standardizeFinancialType(item.type || ""),
            })),
          period: {
            startDate: dateRange.startDate || "",
            endDate: dateRange.endDate || "",
            type: selectedPeriod?.viewMode,
          },
        };

        setFinancialData(formattedData);
        updateReportDataWithCalculatedValues(formattedData);

        // Also update the context so all blocks get the data
        if (setContextFinancialData) {
          setContextFinancialData(initialFinancialData);
        }

        console.log("Using pre-loaded financial data for", currentPeriodKey);
      }
    }
  }, [initialFinancialData, selectedPeriod, setContextFinancialData]);

  // Helper to get the current period key in the format stored in the data
  const getCurrentPeriodKey = (period: SelectedPeriod): string => {
    const monthNames = [
      "january",
      "february",
      "march",
      "april",
      "may",
      "june",
      "july",
      "august",
      "september",
      "october",
      "november",
      "december",
    ];

    // For quarterly view, use the first month of the quarter
    let month: string;
    if (period.viewMode === "quarterly") {
      const quarterStartMonths = {
        1: 0, // January (Q1)
        2: 3, // April (Q2)
        3: 6, // July (Q3)
        4: 9, // October (Q4)
      };
      month = monthNames[quarterStartMonths[period.activeQuarter]];
    } else {
      // For monthly view, use the selected month
      month = monthNames[parseInt(period.month) - 1];
    }

    return `${month}-${period.year}`;
  };

  // Function to update reportData with calculated financial values
  const updateReportDataWithCalculatedValues = React.useCallback(
    (data: FinancialData) => {
      if (!data) return;

      // Calculate metrics similar to MetricsSection
      const totalRevenue = data.incomeStatement
        .filter((item) => item.type === "revenue")
        .reduce((sum, item) => sum + item.amount, 0);

      const totalExpenses = data.incomeStatement
        .filter(
          (item) =>
            item.type === "expense" || item.type === "cost_of_goods_sold"
        )
        .reduce((sum, item) => sum + Math.abs(item.amount), 0);

      const netIncome = totalRevenue - totalExpenses;
      const profitMarginPercent =
        totalRevenue > 0
          ? ((netIncome / totalRevenue) * 100).toFixed(1)
          : "0.0";

      const totalAssets = data.balanceSheet
        .filter((item) => item.type === "asset")
        .reduce((sum, item) => sum + item.amount, 0);

      const roiPercent =
        totalAssets > 0 ? ((netIncome / totalAssets) * 100).toFixed(1) : "0.0";

      // Update only metrics blocks with calculated values
      // Executive Summary and KPI Results blocks will get their data from the financial data context
      const updatedBlocks = reportData.blocks.map((block) => {
        // Update metrics blocks
        if (block.type === "metrics") {
          return {
            ...block,
            metrics: {
              ...block.metrics,
              q4Revenue: `$${(totalRevenue / 1000).toFixed(0)}K`,
              profitMargin: `${profitMarginPercent}%`,
              roi: `${roiPercent}%`,
            },
          };
        }

        // For Executive Summary, KPI Results, Income Statement, Balance Sheet, and Cash Flow blocks,
        // we don't override their data. They will get their data from the financial data context
        // when the period changes, ensuring all blocks stay in sync.

        // Return unchanged block for other types
        return block;
      });

      handleBlockUpdate(updatedBlocks);
    },
    [reportData.blocks, handleBlockUpdate]
  );

  // Date period change handler using centralized utility with memoization
  const handlePeriodChange = React.useCallback(
    async (newPeriod: Partial<SelectedPeriod>) => {
      setDateError(null); // Clear any previous error

      // If we have pre-loaded financial data, use it instead of fetching
      if (initialFinancialData) {
        console.log("initialFinancialData 952", initialFinancialData);
        console.log("newPeriod 952", newPeriod);

        const updatedPeriod = {
          ...selectedPeriod,
          ...newPeriod,
        } as SelectedPeriod;
        console.log("updatedPeriod 952", updatedPeriod);
        const currentPeriodKey = getCurrentPeriodKey(updatedPeriod);
        console.log("currentPeriodKey 952", currentPeriodKey);
        const currentData = initialFinancialData[currentPeriodKey];
        console.log("currentData 952", currentData);

        if (currentData) {
          console.log("currentData 952", currentData);
          const formattedData: FinancialData = {
            incomeStatement: currentData
              .filter((item) => item.statement === "income")
              .map((item) => ({
                ...item,
                // Ensure amount is a number
                amount:
                  typeof item.amount === "string"
                    ? parseFloat(item.amount)
                    : item.amount,
                // Normalize type for consistent filtering
                type: standardizeFinancialType(item.type || ""),
              })),
            balanceSheet: currentData
              .filter((item) => item.statement === "balance")
              .map((item) => ({
                ...item,
                amount:
                  typeof item.amount === "string"
                    ? parseFloat(item.amount)
                    : item.amount,
                type: standardizeFinancialType(item.type || ""),
              })),
            cashFlow: currentData
              .filter((item) => item.statement === "cashflow")
              .map((item) => ({
                ...item,
                amount:
                  typeof item.amount === "string"
                    ? parseFloat(item.amount)
                    : item.amount,
                type: standardizeFinancialType(item.type || ""),
              })),
            period: {
              startDate: dateRange.startDate || "",
              endDate: dateRange.endDate || "",
              type: updatedPeriod.viewMode,
            },
          };

          setFinancialData(formattedData);

          // Also update the context so all blocks get the new data
          if (setContextFinancialData) {
            setContextFinancialData(initialFinancialData);
          }

          console.log("formattedData 999", formattedData);
          setSelectedPeriod(updatedPeriod);
          console.log("updatedPeriod", updatedPeriod);
          updateReportDataWithCalculatedValues(formattedData);
          console.log(
            "Using pre-loaded financial data for period change to",
            currentPeriodKey
          );
          return;
        }
      }

      // Fall back to fetching data if not available in pre-loaded data
      await handlePeriodChangeUtil(
        newPeriod,
        selectedPeriod,
        (data: FinancialData, period: SelectedPeriod) => {
          setFinancialData(data);
          setSelectedPeriod(period);
          console.log("period", period);
          updateReportDataWithCalculatedValues(data);
        },
        (error: string) => {
          setDateError(error);
        },
        setIsLoadingFinancialData
      );
    },
    [
      selectedPeriod,
      updateReportDataWithCalculatedValues,
      initialFinancialData,
      dateRange,
    ]
  );

  // Handle scroll to detect when to stick sidebars to top
  React.useEffect(() => {
    const handleScroll = () => {
      const scrollThreshold = 180; // Same as our calculated offset
      setIsScrolled(window.scrollY > scrollThreshold);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    console.log("blocksToUse", blocksToUse);
    console.log("reportData.blocks", reportData.blocks);
  }, [blocksToUse, reportData.blocks]);

  // Skeleton loading component for better UX
  const LoadingSkeleton = React.memo(() => (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 bg-secondary rounded w-3/4"></div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 bg-secondary rounded"></div>
        ))}
      </div>
      <div className="h-64 bg-secondary rounded"></div>
      <div className="h-32 bg-secondary rounded"></div>
    </div>
  ));

  useEffect(() => {
    console.log("daterange", dateRange);
  }, [dateRange]);

  useEffect(() => {
    console.log("reportData before saving", reportData);
  }, [isSaveDialogOpen]);

  return (
    <AnalysisFilterProvider>
      <div
        className={`h-full flex flex-col finance-report-view ${
          isPrintMode ? "print-mode" : ""
        }`}
      >
        {/* Downloading Indicator - hidden in print mode */}
        {!isPrintMode && <DownloadingIndicator isVisible={isGenerating} />}

        {/* Fixed Sidebars - hidden in print mode */}
        {!isPrintMode && loggedIn && (
          <div
            className="fixed  mt-10 left-0 bottom-0 z-30 w-16 bg-card dark:bg-card border-r border-border dark:border-border transition-all duration-200"
            style={{ top: isScrolled ? "0px" : "calc(100px + 80px)" }}
          >
            <MiniSidebar
              onCategorySelect={handleCategorySelect}
              isMainSidebarOpen={isSidebarVisible}
              selectedCategory={selectedCategory}
            />
          </div>
        )}

        {/* Main Sidebar - hidden in print mode */}
        {!isPrintMode && isSidebarVisible && (
          <div
            className="fixed left-16 bottom-0 z-50 w-80 bg-card dark:bg-card border-r border-border dark:border-border shadow-lg transition-all duration-200"
            style={{ top: isScrolled ? "0px" : "calc(100px + 80px)" }}
          >
            <ReportSidebar
              onAddBlock={handleAddBlock}
              isOpen={isSidebarVisible}
              onClose={handleCloseSidebar}
              selectedCategory={selectedCategory}
              selectedPeriod={selectedPeriod}
            />
          </div>
        )}

        {/* Content Area */}
        <div
          className="flex-1 overflow-auto relative"
          style={{ marginLeft: isPrintMode ? "0px" : "64px" }}
        >
          {/* Main Content - Full Width */}
          <div className="flex-1 bg-muted dark:bg-gray-900 relative">
            {!isPrintMode && isSidebarVisible && (
              <div
                className="absolute inset-0 bg-black bg-opacity-15 z-40"
                onClick={handleCloseSidebar}
              />
            )}

            {/* Error State for Invalid Dates */}
            {dateError && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 m-6 mb-0">
                <div className="flex items-center">
                  <div className="w-4 h-4 text-red-500 mr-3">⚠</div>
                  <span className="text-red-700 dark:text-red-400 font-medium">
                    Invalid Date Selection
                  </span>
                </div>
                <p className="text-red-600 dark:text-red-400 mt-2">
                  {dateError}
                </p>
              </div>
            )}

            {/* Loading State for Financial Data */}
            {isLoadingFinancialData && (
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 m-6 mb-0">
                <div className="flex items-center">
                  <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mr-3"></div>
                  <span className="text-blue-700 dark:text-blue-400 font-medium">
                    Loading financial data...
                  </span>
                </div>
              </div>
            )}

            {/* Report Content - Full Width */}
            <div className="p-6">
              <div
                ref={reportRef}
                className={`report-container bg-card dark:bg-card rounded-lg border border-border dark:border-border space-y-8 w-full ${
                  isPrintMode ? "print-report-container" : ""
                }`}
                style={{
                  fontSize: "16px", // Base font size
                  padding: isPrintMode ? "20px" : "40px", // Reduced padding for print
                  minHeight: isPrintMode ? "auto" : "calc(100vh - 200px)", // Auto height for print
                }}
              >
                <div ref={reportContainerRef}>
                  {/* Title Section - keeping this outside the editable canvas */}
                  <ReportTitleSection
                    permissions={permissions}
                    loggedIn={loggedIn}
                    reportData={reportData}
                    onContentChange={handleContentChange}
                    selectedPeriod={selectedPeriod}
                    onPeriodChange={handlePeriodChange}
                    preloadedFinancialData={initialFinancialData}
                    dateRange={dateRange}
                  />

                  <Separator className="my-8" />

                  {/* Freeform Block Editor - replaces all section components */}
                  <BlockEditor
                    ref={blockEditorRef}
                    permissions={permissions}
                    loggedIn={loggedIn}
                    blocks={blocksToUse}
                    onChange={handleBlockUpdate}
                    onChangeFn={handleBlockUpdateFn}
                    reportData={reportData}
                    onContentChange={
                      handleContentChange as (
                        field: string,
                        value: string
                      ) => void
                    }
                    onTableDataChange={handleTableDataChange}
                    onTableHeaderChange={handleTableHeaderChange}
                    financialData={financialData}
                    chartData={chartData}
                    selectedPeriod={selectedPeriod}
                    onSetClickPosition={setLastClickPosition}
                    selectedFinancialStatement={selectedFinancialStatement}
                    onFinancialStatementChange={setSelectedFinancialStatement}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Save Report Dialog */}
        <SaveReportDialog
          isOpen={isSaveDialogOpen}
          onClose={handleCloseSaveDialog}
          onSaveSuccess={handleSaveSuccess}
          blocks={reportData.blocks}
          reportConfig={{
            title: reportData.title,
            subtitle: reportData.subtitle,
            description: reportData.executiveSummary,
            header: (reportData as any).headerSettings,
          }}
          periodConfig={selectedPeriod}
          userId={userId}
          existingReport={currentSavedReport}
          isUpdating={!isNewReport && currentSavedReport !== null}
        />

        {/* Debug: Show what blocks are being passed to save dialog */}
        {isSaveDialogOpen && (
          <div className="fixed top-4 right-4 bg-yellow-100 border border-yellow-400 p-4 rounded-lg z-50 max-w-md">
            <h3 className="font-bold text-yellow-800 dark:text-yellow-300">
              Debug: Blocks being saved
            </h3>
            <p className="text-sm text-yellow-700">
              Total blocks: {reportData.blocks.length}
            </p>
            <p className="text-sm text-yellow-700">
              First block type: {reportData.blocks[0]?.type}
            </p>
            <p className="text-sm text-yellow-700">
              Has executiveSummary items:{" "}
              {reportData.blocks.find((b) => b.type === "executiveSummary")
                ?.items?.length || 0}
            </p>
            <p className="text-sm text-yellow-700">
              Has kpiResults items:{" "}
              {reportData.blocks.find((b) => b.type === "kpiResults")?.items
                ?.length || 0}
            </p>
            <p className="text-sm text-yellow-700">
              Has incomeStatement financialData:{" "}
              {reportData.blocks.find((b) => b.type === "incomeStatement")
                ?.financialData?.length || 0}
            </p>
            <p className="text-sm text-yellow-700">
              Has balanceSheet financialData:{" "}
              {reportData.blocks.find((b) => b.type === "balanceSheet")
                ?.financialData?.length || 0}
            </p>
            <p className="text-sm text-yellow-700">
              Has cashFlow financialData:{" "}
              {reportData.blocks.find((b) => b.type === "cashFlow")
                ?.financialData?.length || 0}
            </p>
          </div>
        )}
      </div>
    </AnalysisFilterProvider>
  );
}
