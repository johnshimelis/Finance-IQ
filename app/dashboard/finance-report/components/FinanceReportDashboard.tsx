import React, { useState, useCallback, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  FileText,
  TrendingUp,
  BarChart3,
  PieChart,
  Target,
  Calendar,
  Building,
  DollarSign,
  Clock,
  Users,
  BookOpen,
  Trash2,
  Edit,
  Copy,
  FolderOpen,
  AlertCircle,
  AlertTriangle,
} from "lucide-react";
import { type SelectedPeriod } from "../utils/financialDataService";
import { type ViewMode } from "./DatePicker";
import { cn } from "@/lib/utils";
import { useSavedReports } from "@/app/hooks/useSavedReports";
import { SavedReport } from "@/app/api/saved-reports/route";
import { FeedbackButton } from "@/components/ui/feedback-button";

interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  category: "standard" | "executive" | "analysis" | "custom";
  estimatedTime: string;
  features: string[];
  color: string;
  blocks: string[]; // Block types this template includes
}

interface FinanceReportDashboardProps {
  onSelectTemplate: (template: ReportTemplate) => void;
  onCreateFromScratch: () => void;
  onLoadSavedReport?: (savedReport: SavedReport) => void;
  selectedPeriod: SelectedPeriod;
  onPeriodChange: (period: Partial<SelectedPeriod>) => void;
  preloadedFinancialData?: { [key: string]: any[] } | null;
  dateRange?: {
    startDate: string | null;
    endDate: string | null;
  };
  userId?: string; // User ID for fetching saved reports
}

const reportTemplates: ReportTemplate[] = [
  {
    id: "monthly-standard",
    name: "Monthly Financial Report",
    description:
      "Comprehensive monthly financial overview with income statement, balance sheet, and key metrics",
    icon: <Calendar className="w-6 h-6" />,
    category: "standard",
    estimatedTime: "5 min",
    features: [
      "Income Statement",
      "Balance Sheet",
      "Cash Flow",
      "Key Metrics",
      "Executive Summary",
    ],
    color:
      "bg-blue-50/50 dark:bg-blue-950/50 border-blue-200/50 dark:border-blue-800/50",
    blocks: [
      "executiveSummary",
      "metrics",
      "incomeStatement",
      "balanceSheet",
      "cashFlow",
      "futureOutlook",
    ],
  },
  {
    id: "quarterly-executive",
    name: "Quarterly Executive Summary",
    description:
      "High-level quarterly performance summary designed for executives and board presentations",
    icon: <Target className="w-6 h-6" />,
    category: "executive",
    estimatedTime: "3 min",
    features: [
      "Executive Summary",
      "Key Metrics",
      "Performance Charts",
      "Future Outlook",
    ],
    color:
      "bg-purple-50/50 dark:bg-purple-950/50 border-purple-200/50 dark:border-purple-800/50",
    blocks: [
      "executiveSummary",
      "metrics",
      "revenueChart",
      "quarterlyTable",
      "futureOutlook",
    ],
  },
  {
    id: "investor-presentation",
    name: "Investor Presentation",
    description:
      "Professional report tailored for investor meetings and funding presentations",
    icon: <Building className="w-6 h-6" />,
    category: "executive",
    estimatedTime: "6 min",
    features: [
      "Executive Summary",
      "Financial Highlights",
      "Growth Metrics",
      "Market Analysis",
    ],
    color:
      "bg-indigo-50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-800",
    blocks: [
      "banner",
      "executiveSummary",
      "metrics",
      "revenueChart",
      "quarterlyTable",
      "futureOutlook",
    ],
  },
  {
    id: "revenue-analysis",
    name: "Revenue Analysis Report",
    description:
      "Deep dive into revenue streams, growth trends, and performance analytics",
    icon: <TrendingUp className="w-6 h-6" />,
    category: "analysis",
    estimatedTime: "4 min",
    features: [
      "Revenue Charts",
      "Growth Analysis",
      "Revenue Breakdown",
      "Trend Analysis",
    ],
    color:
      "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800",
    blocks: [
      "executiveSummary",
      "financialAnalysis",
      "revenueChart",
      "customTable",
      "graph",
    ],
  },
  {
    id: "cash-flow-focus",
    name: "Cash Flow Analysis",
    description:
      "Detailed cash flow analysis with operating, investing, and financing activities breakdown",
    icon: <DollarSign className="w-6 h-6" />,
    category: "analysis",
    estimatedTime: "4 min",
    features: [
      "Cash Flow Statement",
      "Activity Breakdown",
      "Liquidity Analysis",
      "Working Capital",
    ],
    color:
      "bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800",
    blocks: [
      "executiveSummary",
      "cashFlow",
      "metrics",
      "customTable",
      "futureOutlook",
    ],
  },
  {
    id: "performance-dashboard",
    name: "Performance Dashboard",
    description:
      "Visual dashboard with charts, metrics, and KPIs for quick performance overview",
    icon: <BarChart3 className="w-6 h-6" />,
    category: "analysis",
    estimatedTime: "3 min",
    features: [
      "Visual Charts",
      "KPI Metrics",
      "Performance Indicators",
      "Trend Analysis",
    ],
    color:
      "bg-orange-50/50 dark:bg-orange-950/50 border-orange-200/50 dark:border-orange-800/50",
    blocks: ["metrics", "revenueChart", "graph", "chart", "quarterlyTable"],
  },
  {
    id: "board-presentation",
    name: "Board Meeting Report",
    description:
      "Executive-level report designed specifically for board meetings and governance",
    icon: <Users className="w-6 h-6" />,
    category: "custom",
    estimatedTime: "7 min",
    features: [
      "Executive Summary",
      "Financial Highlights",
      "Strategic Initiatives",
      "Risk Analysis",
      "Outlook",
    ],
    color:
      "bg-slate-50 dark:bg-slate-900/20 border-slate-200 dark:border-slate-800",
    blocks: [
      "banner",
      "executiveSummary",
      "metrics",
      "quarterlyTable",
      "revenueChart",
      "futureOutlook",
    ],
  },
  {
    id: "budget-variance",
    name: "Budget vs Actual Report",
    description:
      "Compare actual performance against budget with variance analysis and explanations",
    icon: <PieChart className="w-6 h-6" />,
    category: "custom",
    estimatedTime: "5 min",
    features: [
      "Budget Comparison",
      "Variance Analysis",
      "Performance Metrics",
      "Explanatory Notes",
    ],
    color:
      "bg-rose-50/50 dark:bg-rose-950/50 border-rose-200/50 dark:border-rose-800/50",
    blocks: ["executiveSummary", "customTable", "chart", "graph", "metrics"],
  },
  {
    id: "tax-preparation",
    name: "Tax Preparation Summary",
    description:
      "Financial summary optimized for tax preparation and compliance reporting",
    icon: <FileText className="w-6 h-6" />,
    category: "custom",
    estimatedTime: "4 min",
    features: [
      "Income Summary",
      "Deduction Analysis",
      "Tax Metrics",
      "Compliance Data",
    ],
    color:
      "bg-emerald-50/50 dark:bg-emerald-950/50 border-emerald-200/50 dark:border-emerald-800/50",
    blocks: ["incomeStatement", "balanceSheet", "customTable", "metrics"],
  },
  {
    id: "loan-application",
    name: "Loan Application Package",
    description:
      "Comprehensive financial package designed for loan applications and credit analysis",
    icon: <Building className="w-6 h-6" />,
    category: "custom",
    estimatedTime: "6 min",
    features: [
      "Financial Statements",
      "Cash Flow Analysis",
      "Debt Coverage",
      "Business Overview",
    ],
    color:
      "bg-cyan-50/50 dark:bg-cyan-950/50 border-cyan-200/50 dark:border-cyan-800/50",
    blocks: [
      "executiveSummary",
      "incomeStatement",
      "balanceSheet",
      "cashFlow",
      "metrics",
      "futureOutlook",
    ],
  },
  {
    id: "monthly-kpi",
    name: "Monthly KPI Dashboard",
    description:
      "Focus on key performance indicators with visual charts and trend analysis",
    icon: <BarChart3 className="w-6 h-6" />,
    category: "custom",
    estimatedTime: "3 min",
    features: [
      "KPI Metrics",
      "Trend Charts",
      "Performance Indicators",
      "Goal Tracking",
    ],
    color:
      "bg-violet-50 dark:bg-violet-900/20 border-violet-200 dark:border-violet-800",
    blocks: ["metrics", "revenueChart", "graph", "chart", "customTable"],
  },
];

const categoryLabels = {
  standard: "Standard Reports",
  executive: "Executive Reports",
  analysis: "Analysis Reports",
  custom: "Custom Reports",
};

const categoryIcons = {
  standard: <FileText className="w-4 h-4" />,
  executive: <Users className="w-4 h-4" />,
  analysis: <BarChart3 className="w-4 h-4" />,
  custom: <PieChart className="w-4 h-4" />,
};

// Custom Confirmation Dialog Component
interface ConfirmationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "default" | "destructive";
  isLoading?: boolean;
}

const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = "Confirm",
  cancelText = "Cancel",
  variant = "default",
  isLoading = false,
}) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {variant === "destructive" ? (
              <AlertTriangle className="w-5 h-5 text-red-600" />
            ) : (
              <AlertCircle className="w-5 h-5 text-[#0074C7]" />
            )}
            {title}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            {description}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isLoading}
            className="bg-card"
          >
            {cancelText}
          </Button>
          <Button
            variant={variant === "destructive" ? "destructive" : "default"}
            onClick={onConfirm}
            disabled={isLoading}
            className={
              variant === "destructive" ? "bg-red-600 hover:bg-red-700" : ""
            }
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                Loading...
              </>
            ) : (
              confirmText
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default function FinanceReportDashboard({
  onSelectTemplate,
  onCreateFromScratch,
  onLoadSavedReport,
  selectedPeriod,
  onPeriodChange,
  preloadedFinancialData = null,
  dateRange = { startDate: null, endDate: null },
  userId,
}: FinanceReportDashboardProps) {
  // Local state for date picker visibility
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

  // Local state to track pending changes (before save)
  const [pendingPeriod, setPendingPeriod] =
    useState<SelectedPeriod>(selectedPeriod);

  // State for dashboard tabs
  const [activeTab, setActiveTab] = useState<"templates" | "saved">(
    "templates"
  );

  // State for confirmation dialog
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
    isLoading: boolean;
  }>({
    isOpen: false,
    title: "",
    description: "",
    onConfirm: () => {},
    isLoading: false,
  });

  // Use saved reports hook
  const {
    savedReports,
    loading: savedReportsLoading,
    error: savedReportsError,
    deleteSavedReport,
  } = useSavedReports(userId);

  // Update pending period when selected period changes from parent
  useEffect(() => {
    setPendingPeriod(selectedPeriod);
  }, [selectedPeriod]);

  // Calculate available years based on the provided date range
  const [availableYears, setAvailableYears] = useState<number[]>([]);

  // Get month name from month number
  const getMonthName = (monthNum: string) => {
    const months = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];
    return months[parseInt(monthNum) - 1];
  };

  // Get quarter name from quarter number
  const getQuarterName = (quarter: number) => {
    const quarters = {
      1: "Q1 (Jan-Mar)",
      2: "Q2 (Apr-Jun)",
      3: "Q3 (Jul-Sep)",
      4: "Q4 (Oct-Dec)",
    };
    return quarters[quarter as 1 | 2 | 3 | 4];
  };

  // Get display text for the selected period
  const getSelectedPeriodText = () => {
    switch (selectedPeriod.viewMode) {
      case "monthly":
        return `${getMonthName(selectedPeriod.month)} ${selectedPeriod.year}`;
      case "quarterly":
        return `${getQuarterName(selectedPeriod.activeQuarter)} ${
          selectedPeriod.year
        }`;
      default:
        return `${getMonthName(selectedPeriod.month)} ${selectedPeriod.year}`;
    }
  };

  // Helper to parse the date format from updateSourceMedia
  const parseDateString = useCallback((dateString: string) => {
    if (!dateString) return null;

    const [month, year] = dateString.split("-");
    const monthMap: Record<string, string> = {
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

    return {
      month: monthMap[month.toLowerCase()],
      year: year,
    };
  }, []);

  // Generate available years based on date range
  const generateAvailableYears = useCallback(() => {
    if (!dateRange.startDate || !dateRange.endDate)
      return [new Date().getFullYear()];

    const start = parseDateString(dateRange.startDate);
    const end = parseDateString(dateRange.endDate);

    if (!start || !end) return [new Date().getFullYear()];

    const startYear = parseInt(start.year);
    const endYear = parseInt(end.year);

    const years = [];
    for (let year = startYear; year <= endYear; year++) {
      years.push(year);
    }

    return years;
  }, [dateRange.startDate, dateRange.endDate, parseDateString]);

  // Check if a month is in range for a specific year
  const isMonthInRange = useCallback(
    (monthNum: string, yearVal: string) => {
      if (!dateRange.startDate || !dateRange.endDate) return true;

      const start = parseDateString(dateRange.startDate);
      const end = parseDateString(dateRange.endDate);

      if (!start || !end) return true;

      const startYear = parseInt(start.year);
      const endYear = parseInt(end.year);
      const monthYear = parseInt(yearVal);

      // If year is outside range, all months are out of range
      if (monthYear < startYear || monthYear > endYear) return false;

      // If it's the start year, check if month is >= start month
      if (monthYear === startYear) {
        return monthNum >= start.month;
      }

      // If it's the end year, check if month is <= end month
      if (monthYear === endYear) {
        return monthNum <= end.month;
      }

      // For years in between, all months are in range
      return true;
    },
    [dateRange.startDate, dateRange.endDate, parseDateString]
  );

  // Check if a quarter is in range for a specific year
  const isQuarterInRange = useCallback(
    (quarter: number, yearVal: string) => {
      if (!dateRange.startDate || !dateRange.endDate) return true;

      const start = parseDateString(dateRange.startDate);
      const end = parseDateString(dateRange.endDate);

      if (!start || !end) return true;

      const startYear = parseInt(start.year);
      const endYear = parseInt(end.year);
      const currentYear = parseInt(yearVal);

      // If year is outside range, all quarters are out of range
      if (currentYear < startYear || currentYear > endYear) return false;

      // Determine start and end quarters based on months
      const getQuarterFromMonth = (month: string) => {
        const monthNum = parseInt(month);
        if (monthNum <= 3) return 1;
        if (monthNum <= 6) return 2;
        if (monthNum <= 9) return 3;
        return 4;
      };

      const startQuarter = getQuarterFromMonth(start.month);
      const endQuarter = getQuarterFromMonth(end.month);

      // For start year, check if quarter >= start quarter
      if (currentYear === startYear && quarter < startQuarter) {
        return false;
      }

      // For end year, check if quarter <= end quarter
      if (currentYear === endYear && quarter > endQuarter) {
        return false;
      }

      return true;
    },
    [dateRange.startDate, dateRange.endDate, parseDateString]
  );

  // Update available years when date range changes
  useEffect(() => {
    setAvailableYears(generateAvailableYears());
  }, [dateRange.startDate, dateRange.endDate, generateAvailableYears]);

  // Get the month-year key in the format stored in Supabase (e.g., "january-2023")
  const getMonthYearKey = useCallback((numMonth: string, numYear: string) => {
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

    const monthIndex = parseInt(numMonth) - 1;
    const monthName = monthNames[monthIndex];

    return `${monthName}-${numYear}`;
  }, []);

  // Handler functions for date changes (update pending state only)
  const handleMonthChange = (value: string) => {
    setPendingPeriod((prev) => ({ ...prev, month: value }));
    setIsDatePickerOpen(false);
  };

  const handleYearChange = (value: string) => {
    setPendingPeriod((prev) => ({ ...prev, year: value }));
  };

  const handleQuarterChange = (quarter: 1 | 2 | 3 | 4) => {
    setPendingPeriod((prev) => ({
      ...prev,
      activeQuarter: quarter,
      // Set the first month of the quarter
      month:
        quarter === 1
          ? "01"
          : quarter === 2
          ? "04"
          : quarter === 3
          ? "07"
          : "10",
    }));
    setIsDatePickerOpen(false);
  };

  const handleViewModeChange = (mode: ViewMode) => {
    setPendingPeriod((prev) => ({ ...prev, viewMode: mode }));
  };

  // Handler for loading saved reports
  const handleLoadSavedReport = (savedReport: SavedReport) => {
    // Navigate to the edit route for this specific report
    window.location.href = `/finance-report/${savedReport.id}`;
  };

  // Handler for deleting saved reports
  const handleDeleteSavedReport = (reportId: string, reportName: string) => {
    setConfirmDialog({
      isOpen: true,
      title: "Delete Report",
      description: `Are you sure you want to delete "${reportName}"? This action cannot be undone.`,
      onConfirm: async () => {
        setConfirmDialog((prev) => ({ ...prev, isLoading: true }));

        try {
          const success = await deleteSavedReport(reportId);
          if (success) {
            // Close dialog on success
            setConfirmDialog((prev) => ({
              ...prev,
              isOpen: false,
              isLoading: false,
            }));
          } else {
            // Show error dialog
            setConfirmDialog({
              isOpen: true,
              title: "Delete Failed",
              description: "Failed to delete the report. Please try again.",
              onConfirm: () =>
                setConfirmDialog((prev) => ({ ...prev, isOpen: false })),
              isLoading: false,
            });
          }
        } catch (error) {
          // Show error dialog
          setConfirmDialog({
            isOpen: true,
            title: "Delete Failed",
            description:
              "An error occurred while deleting the report. Please try again.",
            onConfirm: () =>
              setConfirmDialog((prev) => ({ ...prev, isOpen: false })),
            isLoading: false,
          });
        }
      },
      isLoading: false,
    });
  };

  // Handler for duplicating saved reports (create template from saved report)
  const handleDuplicateSavedReport = (savedReport: SavedReport) => {
    // Convert saved report to template format for onSelectTemplate
    const templateFromSaved: ReportTemplate = {
      id: `saved-${savedReport.id}`,
      name: `Copy of ${savedReport.report_name}`,
      description: savedReport.description || "Duplicated from saved report",
      icon: <FileText className="w-6 h-6" />,
      category: (savedReport.category as any) || "custom",
      estimatedTime: savedReport.estimated_time || "5-10 minutes",
      features: ["Custom Layout", "Pre-configured", "Saved Settings"],
      color:
        savedReport.color ||
        "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800",
      blocks: savedReport.blocks.map((block) => block.type) || [],
    };
    onSelectTemplate(templateFromSaved);
  };

  // Render month options
  const renderMonthOptions = () => {
    const months = [
      { num: "01", name: "Jan" },
      { num: "02", name: "Feb" },
      { num: "03", name: "Mar" },
      { num: "04", name: "Apr" },
      { num: "05", name: "May" },
      { num: "06", name: "Jun" },
      { num: "07", name: "Jul" },
      { num: "08", name: "Aug" },
      { num: "09", name: "Sep" },
      { num: "10", name: "Oct" },
      { num: "11", name: "Nov" },
      { num: "12", name: "Dec" },
    ];

    return months.map((m) => {
      // Check if the month is within the date range
      const inRange = isMonthInRange(m.num, pendingPeriod.year);

      // Check if data is available for this month
      const hasData = preloadedFinancialData
        ? !!preloadedFinancialData[getMonthYearKey(m.num, pendingPeriod.year)]
        : true;

      return (
        <div
          key={m.num}
          onClick={() => {
            if (inRange) {
              handleMonthChange(m.num);
            }
          }}
          className={cn(
            "py-1.5 text-center text-xs",
            inRange ? "cursor-pointer" : "cursor-not-allowed opacity-40",
            pendingPeriod.month === m.num
              ? "bg-[#0074C7]/10"
              : inRange
              ? "hover:bg-muted"
              : "",
            !hasData && inRange ? "text-gray-400" : ""
          )}
        >
          {m.name}
          {!hasData && inRange && (
            <span className="block text-[8px] text-gray-400">no data</span>
          )}
        </div>
      );
    });
  };

  // Apply the pending changes and update financial data
  useEffect(() => {
    if (!isDatePickerOpen) {
      // When date picker closes, apply changes
      const changes: Partial<SelectedPeriod> = {};

      if (pendingPeriod.viewMode !== selectedPeriod.viewMode) {
        changes.viewMode = pendingPeriod.viewMode;
      }
      if (pendingPeriod.month !== selectedPeriod.month) {
        changes.month = pendingPeriod.month;
      }
      if (pendingPeriod.year !== selectedPeriod.year) {
        changes.year = pendingPeriod.year;
      }
      if (pendingPeriod.endMonth !== selectedPeriod.endMonth) {
        changes.endMonth = pendingPeriod.endMonth;
      }
      if (pendingPeriod.activeQuarter !== selectedPeriod.activeQuarter) {
        changes.activeQuarter = pendingPeriod.activeQuarter;
      }

      // Apply all changes at once if there are any
      if (Object.keys(changes).length > 0) {
        onPeriodChange(changes);
      }
    }
  }, [isDatePickerOpen, pendingPeriod, selectedPeriod, onPeriodChange]);

  // Close date picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (isDatePickerOpen && !target.closest(".date-picker-container")) {
        setIsDatePickerOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isDatePickerOpen]);

  // Group templates by category
  const templatesByCategory = reportTemplates.reduce((acc, template) => {
    if (!acc[template.category]) {
      acc[template.category] = [];
    }
    acc[template.category].push(template);
    return acc;
  }, {} as Record<string, ReportTemplate[]>);

  // Log templatesByCategory for debugging
  useEffect(() => {
    console.log("templatesByCategory", templatesByCategory);
  }, [templatesByCategory]);

  return (
    <div className="min-h-screen bg-muted">
      {/* Header */}
      <div className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex justify-between items-start">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-3xl font-bold text-foreground mb-2">
                  Financial Reports
                </h1>
                <FeedbackButton
                  feedbackType="component"
                  targetId="finance-report-builder"
                  targetName="Finance Report Builder"
                  variant="outline"
                  size="sm"
                  iconOnly
                />
              </div>
              <p className="text-muted-foreground text-lg">
                Choose a report template to get started with your financial
                analysis
              </p>
            </div>
            <div className="text-right">
              <div className="flex items-center justify-end gap-2 mb-1">
                <FeedbackButton
                  feedbackType="component"
                  targetId="current-period-header"
                  targetName="Current Period header section"
                  variant="ghost"
                  size="sm"
                  iconOnly
                  className="h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors"
                />
                <div className="text-sm text-muted-foreground">
                  Current Period
                </div>
              </div>
              <div className="relative date-picker-container">
                <div
                  className="text-lg font-semibold text-foreground border-b-2 border-dashed border-border hover:border-[#0074C7] cursor-pointer transition-colors duration-200 inline-block"
                  onClick={() => setIsDatePickerOpen(!isDatePickerOpen)}
                >
                  {getSelectedPeriodText()}
                </div>

                {/* Date Picker dropdown */}
                {isDatePickerOpen && (
                  <div className="absolute top-full right-0 mt-1 bg-card border border-border rounded-md shadow-lg z-10 flex flex-col w-[320px]">
                    {/* View toggle */}
                    <div className="flex border-b border-border">
                      <button
                        className={cn(
                          "flex-1 py-1.5 text-xs",
                          pendingPeriod.viewMode === "monthly"
                            ? "bg-[#0074C7]/10 text-[#0074C7] font-medium"
                            : "hover:bg-muted"
                        )}
                        onClick={() => handleViewModeChange("monthly")}
                      >
                        Monthly View
                      </button>
                      <button
                        className={cn(
                          "flex-1 py-1.5 text-xs",
                          pendingPeriod.viewMode === "quarterly"
                            ? "bg-[#0074C7]/10 text-[#0074C7] font-medium"
                            : "hover:bg-muted"
                        )}
                        onClick={() => handleViewModeChange("quarterly")}
                      >
                        Quarterly View
                      </button>
                    </div>

                    {/* Selection area */}
                    <div className="flex">
                      {/* Year selection (left column) */}
                      <div className="w-[35%] border-r border-border max-h-64 overflow-y-auto py-1">
                        {availableYears.map((yearVal) => (
                          <div
                            key={yearVal}
                            onClick={() => handleYearChange(yearVal.toString())}
                            className={cn(
                              "py-1.5 px-3 cursor-pointer hover:bg-muted flex items-center text-xs",
                              parseInt(pendingPeriod.year) === yearVal &&
                                "bg-[#0074C7]/10 relative"
                            )}
                          >
                            {parseInt(pendingPeriod.year) === yearVal && (
                              <div className="absolute left-0 top-0 w-1 h-full bg-[#0074C7]"></div>
                            )}
                            <span>{yearVal}</span>
                          </div>
                        ))}
                      </div>

                      {/* Month/Quarter selection (right column) */}
                      <div className="w-[65%] py-1">
                        {pendingPeriod.viewMode === "monthly" ? (
                          <div className="grid grid-cols-3 gap-0.5">
                            {renderMonthOptions()}
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-1 p-1">
                            {[1, 2, 3, 4].map((q) => {
                              // Check if quarter is in range
                              const inRange = isQuarterInRange(
                                q,
                                pendingPeriod.year
                              );

                              return (
                                <div
                                  key={q}
                                  onClick={() => {
                                    if (inRange) {
                                      handleQuarterChange(q as 1 | 2 | 3 | 4);
                                    }
                                  }}
                                  className={cn(
                                    "py-2 px-2 text-center text-xs rounded",
                                    inRange
                                      ? "cursor-pointer"
                                      : "cursor-not-allowed opacity-40",
                                    pendingPeriod.activeQuarter === q
                                      ? "bg-[#0074C7]/10"
                                      : inRange
                                      ? "hover:bg-muted"
                                      : ""
                                  )}
                                >
                                  {getQuarterName(q)}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Dashboard Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-8">
        {/* Navigation Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 sm:mb-8">
          <div className="flex w-full sm:w-auto space-x-1 bg-muted p-1 rounded-lg">
            <button
              onClick={() => setActiveTab("templates")}
              className={cn(
                "flex-1 sm:flex-none px-3 sm:px-6 py-2 rounded-md text-sm font-medium transition-colors",
                activeTab === "templates"
                  ? "bg-card text-[#0074C7] shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <FileText className="w-4 h-4" />
                <span className="truncate">Templates</span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab("saved")}
              className={cn(
                "flex-1 sm:flex-none px-3 sm:px-6 py-2 rounded-md text-sm font-medium transition-colors",
                activeTab === "templates"
                  ? "text-muted-foreground hover:text-foreground"
                  : "bg-card text-[#0074C7] shadow-sm"
              )}
            >
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <BookOpen className="w-4 h-4" />
                <span className="truncate">Saved Reports</span>
                {savedReports.length > 0 && (
                  <Badge variant="secondary" className="ml-1">
                    {savedReports.length}
                  </Badge>
                )}
              </div>
            </button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
          <Card className="relative">
            <FeedbackButton
              feedbackType="component"
              targetId={activeTab === "templates" ? "templates-available-stat" : "saved-reports-stat"}
              targetName={activeTab === "templates" ? "Templates Available stat" : "Saved Reports stat"}
              variant="ghost"
              size="sm"
              iconOnly
              className="absolute top-2 right-2 z-10 h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors"
            />
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">
                    {activeTab === "templates"
                      ? "Templates Available"
                      : "Saved Reports"}
                  </p>
                  <p className="text-xl sm:text-2xl font-bold text-foreground">
                    {activeTab === "templates"
                      ? reportTemplates.length
                      : savedReports.length}
                  </p>
                </div>
                {activeTab === "templates" ? (
                  <FileText className="w-6 h-6 sm:w-8 sm:h-8 text-[#0074C7]" />
                ) : (
                  <BookOpen className="w-6 h-6 sm:w-8 sm:h-8 text-[#0074C7]" />
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="relative">
            <FeedbackButton
              feedbackType="component"
              targetId="avg-creation-time-stat"
              targetName="Average Creation Time stat"
              variant="ghost"
              size="sm"
              iconOnly
              className="absolute top-2 right-2 z-10 h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors"
            />
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">
                    Avg. Creation Time
                  </p>
                  <p className="text-xl sm:text-2xl font-bold text-foreground">
                    4 min
                  </p>
                </div>
                <Clock className="w-6 h-6 sm:w-8 sm:h-8 text-[#0074C7]" />
              </div>
            </CardContent>
          </Card>

          <Card className="relative">
            <FeedbackButton
              feedbackType="component"
              targetId={activeTab === "templates" ? "report-categories-stat" : "recent-activity-stat"}
              targetName={activeTab === "templates" ? "Report Categories stat" : "Recent Activity stat"}
              variant="ghost"
              size="sm"
              iconOnly
              className="absolute top-2 right-2 z-10 h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors"
            />
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">
                    {activeTab === "templates"
                      ? "Report Categories"
                      : "Recent Activity"}
                  </p>
                  <p className="text-xl sm:text-2xl font-bold text-foreground">
                    {activeTab === "templates" ? "4" : "Active"}
                  </p>
                </div>
                {activeTab === "templates" ? (
                  <BarChart3 className="w-6 h-6 sm:w-8 sm:h-8 text-[#0074C7]" />
                ) : (
                  <TrendingUp className="w-6 h-6 sm:w-8 sm:h-8 text-[#0074C7]" />
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="relative">
            <FeedbackButton
              feedbackType="component"
              targetId="current-period-stat"
              targetName="Current Period stat"
              variant="ghost"
              size="sm"
              iconOnly
              className="absolute top-2 right-2 z-10 h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors"
            />
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">
                    Current Period
                  </p>
                  <p className="text-base sm:text-lg font-bold text-foreground">
                    {selectedPeriod.viewMode}
                  </p>
                </div>
                <Calendar className="w-6 h-6 sm:w-8 sm:h-8 text-[#0074C7]" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Conditional Content Based on Active Tab */}
        {activeTab === "templates" && (
          <>
            {/* Report Templates by Category */}
            {Object.entries(templatesByCategory).map(
              ([category, templates], index) => (
                <div key={category} className="mb-8 sm:mb-12">
                  <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6">
                    {categoryIcons[category as keyof typeof categoryIcons]}
                    <h2 className="text-xl sm:text-2xl font-bold text-foreground">
                      {categoryLabels[category as keyof typeof categoryLabels]}
                      {category === "standard" && " & Custom"}
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
                    {/* Add Create from Scratch card to the Standard Reports section */}
                    {category === "standard" && (
                      <Card
                        className="relative cursor-pointer transition-all hover:shadow-lg hover:scale-105 bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800"
                        onClick={onCreateFromScratch}
                      >
                        <div
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            e.nativeEvent.stopImmediatePropagation();
                          }}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                          }}
                        >
                          <FeedbackButton
                            feedbackType="component"
                            targetId="blank-financial-report-template"
                            targetName="Blank Financial Report template"
                            variant="ghost"
                            size="sm"
                            iconOnly
                            className="absolute top-2 right-2 z-10 h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors"
                          />
                        </div>
                        <CardHeader className="pb-3 sm:pb-4">
                          <div className="space-y-2 sm:space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2 sm:gap-3">
                                <div className="p-2 bg-card rounded-lg shadow-sm">
                                  <FileText className="w-5 h-5 sm:w-6 sm:h-6" />
                                </div>
                                <CardTitle className="text-base sm:text-lg font-semibold text-foreground truncate">
                                  Blank Financial Report
                                </CardTitle>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Badge
                                variant="outline"
                                className="text-xs flex-1 justify-center"
                              >
                                Unlimited time
                              </Badge>
                              <Badge
                                variant="secondary"
                                className="text-xs flex-1 justify-center bg-blue-50 dark:bg-blue-900/20"
                              >
                                custom
                              </Badge>
                            </div>
                          </div>
                        </CardHeader>

                        <CardContent className="p-6 pt-0">
                          {/* Display description */}
                          <p className="text-muted-foreground text-sm mb-3 sm:mb-4 line-clamp-2">
                            Start with a blank canvas and build your financial
                            report exactly how you want it. Add any blocks you
                            need - charts, tables, text, metrics, and more.
                          </p>

                          <div className="space-y-3 sm:space-y-4">
                            {/* Features */}
                            <div className="flex flex-wrap gap-1 sm:gap-2">
                              <Badge variant="outline" className="text-xs">
                                Custom Builder
                              </Badge>
                              <Badge variant="outline" className="text-xs">
                                All Block Types
                              </Badge>
                              <Badge variant="outline" className="text-xs">
                                Full Control
                              </Badge>
                              <Badge variant="outline" className="text-xs">
                                +15 more
                              </Badge>
                            </div>

                            {/* Stats */}
                            <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <BookOpen className="w-3 h-3 sm:w-4 sm:h-4" />
                                <span>Unlimited blocks</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Clock className="w-3 h-3 sm:w-4 sm:h-4" />
                                <span>Unlimited time</span>
                              </div>
                            </div>

                            {/* Button */}
                            <Button
                              className="w-full bg-card hover:bg-accent border-border text-card-foreground hover:text-accent-foreground text-sm transition-colors"
                              variant="outline"
                            >
                              <FolderOpen className="w-4 h-4 mr-2" />
                              Create Report
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {/* Regular template cards */}
                    {templates.map((template) => (
                      <Card
                        key={template.id}
                        className={`relative group cursor-pointer transition-all hover:shadow-lg hover:scale-[1.02] ${template.color}`}
                        onClick={() => onSelectTemplate(template)}
                      >
                        <div
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            e.nativeEvent.stopImmediatePropagation();
                          }}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                          }}
                        >
                          <FeedbackButton
                            feedbackType="component"
                            targetId={`${template.id}-template`}
                            targetName={`${template.name} template`}
                            variant="ghost"
                            size="sm"
                            iconOnly
                            className="absolute top-2 right-2 z-10 h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors"
                          />
                        </div>
                        <CardHeader className="pb-3 sm:pb-4">
                          <div className="space-y-2 sm:space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2 sm:gap-3">
                                <div
                                  className={`p-2 rounded-lg ${template.color}`}
                                >
                                  {template.icon}
                                </div>
                                <CardTitle className="text-base sm:text-lg font-semibold text-foreground truncate">
                                  {template.name}
                                </CardTitle>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Badge
                                variant="outline"
                                className="text-xs flex-1 justify-center"
                              >
                                {template.estimatedTime}
                              </Badge>
                              <Badge
                                variant="secondary"
                                className={`text-xs flex-1 justify-center ${template.color}`}
                              >
                                {categoryLabels[template.category]}
                              </Badge>
                            </div>
                          </div>
                        </CardHeader>

                        <CardContent className="p-6 pt-0">
                          {/* Display template description */}
                          {template.description ? (
                            <p className="text-muted-foreground text-sm mb-3 sm:mb-4 line-clamp-2">
                              {template.description}
                            </p>
                          ) : (
                            <div className="mb-2"></div> /* Add some spacing when no description */
                          )}

                          <div
                            className={`space-y-3 sm:space-y-4 ${
                              !template.description ? "mt-2" : ""
                            }`}
                          >
                            {/* Features */}
                            <div className="flex flex-wrap gap-1 sm:gap-2">
                              {template.features.map((feature, index) => (
                                <Badge
                                  key={index}
                                  variant="secondary"
                                  className={`text-xs ${template.color}`}
                                >
                                  {feature}
                                </Badge>
                              ))}
                            </div>

                            {/* Stats */}
                            <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <BookOpen className="w-3 h-3 sm:w-4 sm:h-4" />
                                <span>{template.blocks.length} blocks</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Clock className="w-3 h-3 sm:w-4 sm:h-4" />
                                <span>{template.estimatedTime}</span>
                              </div>
                            </div>

                            {/* Use Template Button */}
                            <Button
                              className="w-full bg-card hover:bg-accent border-border text-card-foreground hover:text-accent-foreground text-sm transition-colors"
                              variant="outline"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectTemplate(template);
                              }}
                            >
                              <FolderOpen className="w-4 h-4 mr-2" />
                              Use Template
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )
            )}
          </>
        )}

        {/* Saved Reports Section */}
        {activeTab === "saved" && (
          <div className="mb-8 sm:mb-12">
            <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6">
              <BookOpen className="w-4 h-4 sm:w-5 sm:h-5" />
              <h2 className="text-xl sm:text-2xl font-bold text-foreground">
                Your Saved Reports
              </h2>
            </div>

            {savedReportsLoading ? (
              <div className="flex items-center justify-center py-12 sm:py-16">
                <div className="flex flex-col items-center gap-4">
                  <div className="w-8 h-8 border-2 border-[#0074C7] border-t-transparent rounded-full animate-spin"></div>
                  <p className="text-muted-foreground text-sm sm:text-base">
                    Loading your saved reports...
                  </p>
                </div>
              </div>
            ) : savedReportsError ? (
              <div className="flex items-center justify-center py-12 sm:py-16">
                <div className="flex flex-col items-center gap-4 text-center">
                  <AlertCircle className="w-10 h-10 sm:w-12 sm:h-12 text-red-500" />
                  <div>
                    <h3 className="text-base sm:text-lg font-semibold text-foreground mb-2">
                      Error Loading Reports
                    </h3>
                    <p className="text-muted-foreground text-sm sm:text-base">
                      {savedReportsError}
                    </p>
                  </div>
                </div>
              </div>
            ) : savedReports.length === 0 ? (
              <div className="text-center py-8 sm:py-12">
                <div className="inline-flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-muted mb-4">
                  <FileText className="w-5 h-5 sm:w-6 sm:h-6 text-muted-foreground" />
                </div>
                <h3 className="text-base sm:text-lg font-medium text-foreground mb-2">
                  No saved reports yet
                </h3>
                <p className="text-muted-foreground mb-4 text-sm sm:text-base">
                  Create and save your first report to see it here
                </p>
                <Button onClick={onCreateFromScratch} className="text-sm">
                  Create New Report
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
                {savedReports.map((report) => (
                  <Card
                    key={report.id}
                    className={`relative group cursor-pointer transition-all dark:bg-blue-900/20 hover:shadow-lg hover:scale-[1.02] ${
                      report.color ||
                      "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800"
                    }`}
                  >
                    <div
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        e.nativeEvent.stopImmediatePropagation();
                      }}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                      }}
                    >
                      <FeedbackButton
                        feedbackType="component"
                        targetId={`saved-report-${report.id}`}
                        targetName={`${report.report_name} saved report`}
                        variant="ghost"
                        size="sm"
                        iconOnly
                        className="absolute top-2 right-2 z-10 h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors"
                      />
                    </div>
                    <CardHeader className="pb-3 sm:pb-4">
                      <div className="space-y-2 sm:space-y-3">
                        <div className="flex items-center justify-between truncate">
                          <div className="flex items-center gap-2 sm:gap-3">
                            <div
                              className={`p-2 rounded-lg dark:bg-blue-900/20 ${
                                report.color || "bg-blue-50 dark:bg-blue-900/20"
                              }`}
                            >
                              {categoryIcons[
                                report.category as keyof typeof categoryIcons
                              ] || (
                                <FileText className="w-5 h-5 sm:w-6 sm:h-6 text-[#0074C7]" />
                              )}
                            </div>
                            <CardTitle className="flex text-base sm:text-lg font-semibold text-foreground truncate">
                              {report.report_name}
                            </CardTitle>
                          </div>
                          <div className="flex items-center gap-1 sm:gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="opacity-0 group-hover:opacity-100 transition-opacity bg-transparent hover:bg-transparent h-8 w-8 sm:h-9 sm:w-9"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDuplicateSavedReport(report);
                              }}
                              title="Duplicate Report"
                            >
                              <Copy className="w-3 h-3 sm:w-4 sm:h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="opacity-0 group-hover:opacity-100 transition-opacity text-red-600 hover:text-red-700 bg-transparent hover:bg-transparent h-8 w-8 sm:h-9 sm:w-9"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteSavedReport(
                                  report.id!,
                                  report.report_name
                                );
                              }}
                              title="Delete Report"
                            >
                              <Trash2 className="w-3 h-3 sm:w-4 sm:h-4" />
                            </Button>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Badge
                            variant="outline"
                            className="text-xs flex-1 justify-center"
                          >
                            {report.estimated_time}
                          </Badge>
                          <Badge
                            variant="secondary"
                            className={`text-xs flex-1 justify-center dark:text-black ${
                              report.color || "bg-blue-50 dark:bg-blue-900/20"
                            }`}
                          >
                            {categoryLabels[
                              report.category as keyof typeof categoryLabels
                            ] || "Custom Report"}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent
                      className="pt-0"
                      onClick={() => handleLoadSavedReport(report)}
                    >
                      {/* Display description if available */}
                      {report.description ? (
                        <p className="text-muted-foreground text-sm mb-3 sm:mb-4 line-clamp-2">
                          {report.description}
                        </p>
                      ) : (
                        <div className="mb-2"></div> /* Add some spacing when no description */
                      )}

                      <div
                        className={`space-y-3 sm:space-y-4 ${
                          !report.description ? "mt-2" : ""
                        }`}
                      >
                        {/* Features/Tags */}
                        {report.tags && report.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 sm:gap-2">
                            {report.tags.map((tag) => (
                              <Badge
                                key={tag}
                                variant="secondary"
                                className={`text-xs ${
                                  report.color ||
                                  "bg-blue-50 dark:bg-blue-900/20"
                                }`}
                              >
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        )}

                        {/* Stats */}
                        <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <BookOpen className="w-3 h-3 sm:w-4 sm:h-4" />
                            <span>{report.blocks?.length || 0} blocks</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="w-3 h-3 sm:w-4 sm:h-4" />
                            <span>{report.estimated_time}</span>
                          </div>
                        </div>

                        {/* Open Button */}
                        <Button
                          className="w-full bg-gray-500 hover:bg-muted border border-border text-sm "
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLoadSavedReport(report);
                          }}
                        >
                          <FolderOpen className="w-4 h-4 mr-2" />
                          Open Report
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={confirmDialog.onConfirm}
        title={confirmDialog.title}
        description={confirmDialog.description}
        confirmText="Delete"
        cancelText="Cancel"
        variant="destructive"
        isLoading={confirmDialog.isLoading}
      />
    </div>
  );
}
