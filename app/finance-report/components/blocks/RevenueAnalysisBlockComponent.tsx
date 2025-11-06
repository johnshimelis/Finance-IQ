import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  X,
  BarChart3,
  TrendingUp,
  AreaChart,
  Plus,
  ChevronDown,
  ChevronRight,
  ArrowLeft,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { format } from "date-fns";
import RevenueAnalysisSection from "@/app/components/blocks/sections/RevenueAnalysisSection";
import { useFinanceData } from "../../contexts/FinanceDataContext";
import {
  getFriendlyComparisonOptions,
  getAggregatedPeriodKeys,
  convertPeriodToAggregatedFormat,
  getCurrentQuarterToDate,
  getCurrentYearToDate,
  formatPeriodDisplay,
  parseComparisonPeriod,
  getAccountClassificationOptions,
  chartColors,
} from "../../utils/topAccountsUtils";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Permissions } from "../../types/permissions";
import { RevenueAnalysisBlock as RevenueAnalysisBlockType } from "@/app/components/blocks/types/blocks";
import {
  sectionMap,
  calculateChartData,
} from "@/app/components/blocks/utils/glAccountCalculations";
import { getParentAccountOptions } from "../../utils/glAccountDataExtraction";

interface RevenueAnalysisBlockComponentProps {
  permissions: Permissions | null;
  block: RevenueAnalysisBlockType;
  onUpdate: (block: RevenueAnalysisBlockType) => void;
  onDelete: (blockId: string) => void;
  isSelected?: boolean;
  onSelect?: () => void;
  onDragStart?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
  isDragging?: boolean;
  reportData: any;
  onContentChange: (field: string, value: string) => void;
  financialData: any;
  selectedPeriod: any;
  isEditSidebarOpen?: boolean;
  onEditSidebarChange?: (isOpen: boolean) => void;
  onDragEnter?: (e: React.DragEvent) => void;
  onDragLeave?: (e: React.DragEvent) => void;
  isDropTarget?: boolean;
  loggedIn?: boolean;
}

// GL Account Group interface
interface GLAccountGroup {
  id: string;
  label: string;
  category: "incomeStatement" | "balanceSheet" | "chartOfAccounts";
  enabled: boolean;
  chartType: "line" | "bar" | "area";
  color: string;
}

// Chart type options with icons
const chartTypeOptions = [
  { value: "line", label: "Line", icon: TrendingUp },
  { value: "bar", label: "Bar", icon: BarChart3 },
  { value: "area", label: "Area", icon: AreaChart },
];

// Available chart colors - Green theme for Revenue Analysis (local override)
const localChartColors = [
  { value: "#10b981", label: "Green 500", color: "#10b981" },
  { value: "#059669", label: "Green 600", color: "#059669" },
  { value: "#047857", label: "Green 700", color: "#047857" },
  { value: "#065f46", label: "Green 800", color: "#065f46" },
  { value: "#34d399", label: "Green 400", color: "#34d399" },
  { value: "#6ee7b7", label: "Green 300", color: "#6ee7b7" },
  { value: "#16a34a", label: "Green 600 Alt", color: "#16a34a" },
  { value: "#15803d", label: "Green 700 Alt", color: "#15803d" },
  { value: "#e5e7eb", label: "Gray 200", color: "#e5e7eb" },
  { value: "#d1d5db", label: "Gray 300", color: "#d1d5db" },
  { value: "#9ca3af", label: "Gray 400", color: "#9ca3af" },
  { value: "#6b7280", label: "Gray 500", color: "#6b7280" },
];

export default function RevenueAnalysisBlockComponent({
  permissions,
  block,
  onUpdate,
  onDelete,
  isSelected = false,
  onSelect,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging = false,
  reportData,
  onContentChange,
  financialData,
  selectedPeriod,
  isEditSidebarOpen = false,
  onEditSidebarChange,
  onDragEnter,
  onDragLeave,
  isDropTarget,
  loggedIn = true,
}: RevenueAnalysisBlockComponentProps) {
  const {
    financialData: contextFinancialData,
    accountsData,
    loadingFinancialData,
  } = useFinanceData();
  const canEdit = permissions?.canEdit;

  // Use external sidebar state if provided, otherwise use local state
  const [localEditSidebarOpen, setLocalEditSidebarOpen] = useState(false);
  const editSidebarOpen = onEditSidebarChange
    ? isEditSidebarOpen
    : localEditSidebarOpen;
  const setEditSidebarOpen = onEditSidebarChange
    ? onEditSidebarChange
    : setLocalEditSidebarOpen;

  // State for metrics selection view
  const [showMetricsView, setShowMetricsView] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedSections, setExpandedSections] = useState({
    incomeStatement: false,
    balanceSheet: false,
    chartOfAccounts: false,
  });

  // Get available months helper
  const getAvailableMonths = () => {
    const dataSource = contextFinancialData || financialData;
    if (!dataSource || typeof dataSource !== "object") return [];

    try {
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

      return Object.keys(dataSource)
        .filter((key) => {
          if (!key || typeof key !== "string") return false;
          const parts = key.split("-");
          return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
        })
        .map((key) => {
          if (!key || typeof key !== "string") return null;
          const [monthName, year] = key.split("-");
          const monthIndex = monthNames.indexOf(monthName.toLowerCase());

          if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
            return null;
          }

          const monthNumber = monthIndex + 1;
          const yearNumber = parseInt(year);
          const date = new Date(yearNumber, monthIndex);

          return {
            key,
            value: key,
            label: format(date, "MMM yyyy"),
            date,
            month: monthNumber,
            year: yearNumber,
          };
        })
        .filter((item) => item !== null)
        .sort((a, b) => a!.date.getTime() - b!.date.getTime());
    } catch (error) {
      console.warn(
        "Error processing financial data keys in getAvailableMonths:",
        error
      );
      return [];
    }
  };

  // Get GL Account Groups helper
  const getGLAccountGroups = () => {
    // Get accounts data if available
    const accountsData = (
      contextFinancialData && typeof contextFinancialData === "object"
        ? Object.values(contextFinancialData).flat()
        : null
    ) as any[];

    return {
      incomeStatement: [
        {
          id: "revenue",
          label: "Revenue",
          description: "Total revenue",
          codes: sectionMap.REVENUE,
        },
        {
          id: "cogs",
          label: "Cost of Goods Sold",
          description: "Direct costs",
          codes: sectionMap.COGS,
        },
        {
          id: "grossProfit",
          label: "Gross Profit",
          description: "Revenue minus COGS",
          isCalculated: true,
        },
        {
          id: "opex",
          label: "Operating Expenses",
          description: "Operating costs",
          codes: sectionMap.OPEX,
        },
        {
          id: "operatingIncome",
          label: "Operating Income",
          description: "Gross profit minus OPEX",
          isCalculated: true,
        },
        {
          id: "otherIncome",
          label: "Other Income",
          description: "Non-operating income",
          codes: sectionMap.OTHER_INCOME,
        },
        {
          id: "otherExpenses",
          label: "Other Expenses",
          description: "Non-operating expenses",
          codes: sectionMap.OTHER_EXPENSES,
        },
        {
          id: "incomeBeforeTax",
          label: "Income Before Tax",
          description: "Operating income plus other items",
          isCalculated: true,
        },
        {
          id: "tax",
          label: "Tax Expenses",
          description: "Income taxes",
          codes: sectionMap.TAX,
        },
        {
          id: "netIncome",
          label: "Net Income",
          description: "Final profit/loss",
          isCalculated: true,
        },
      ],
      balanceSheet: [
        {
          id: "totalAssets",
          label: "Total Assets",
          description: "All company assets",
          isCalculated: true,
        },
        {
          id: "totalLiabilities",
          label: "Total Liabilities",
          description: "All company liabilities",
          isCalculated: true,
        },
        {
          id: "totalEquity",
          label: "Total Equity",
          description: "Owner's equity in the business",
          isCalculated: true,
        },
        {
          id: "currentAssets",
          label: "Current Assets",
          description: "Short-term assets",
          isCalculated: true,
        },
        {
          id: "nonCurrentAssets",
          label: "Non-Current Assets",
          description: "Long-term assets",
          isCalculated: true,
        },
        {
          id: "accountsReceivable",
          label: "Accounts Receivable",
          description: "Money owed by customers",
          accountType: "AcctRec",
        },
        {
          id: "currentLiabilities",
          label: "Current Liabilities",
          description: "Short-term liabilities",
          isCalculated: true,
        },
        {
          id: "nonCurrentLiabilities",
          label: "Non-Current Liabilities",
          description: "Long-term liabilities",
          isCalculated: true,
        },
      ],
      chartOfAccounts: getParentAccountOptions(
        accountsData,
        accountsData,
        "chartOfAccounts"
      ),
    };
  };

  // Get default groups from block or initialize with Revenue and Operating Expenses
  const getDefaultGroups = (): GLAccountGroup[] => {
    if ((block as any).chartConfig?.groupsToShow?.length) {
      const allGroups = Object.values(getGLAccountGroups()).flat();
      return (block as any).chartConfig.groupsToShow
        .map((groupId: string) => {
          const groupConfig = (block as any).chartConfig?.groupsConfig?.[
            groupId
          ];
          const groupDef = allGroups.find((g) => g.id === groupId);

          if (!groupDef) return null;

          return {
            id: groupId,
            label: groupDef.label,
            category: (groupConfig?.category || "incomeStatement") as
              | "incomeStatement"
              | "balanceSheet"
              | "chartOfAccounts",
            enabled: groupConfig?.enabled !== false,
            chartType: (groupConfig?.chartType || "line") as
              | "line"
              | "bar"
              | "area",
            color: groupConfig?.color || chartColors[0]?.value || "#3b82f6",
          };
        })
        .filter(Boolean) as GLAccountGroup[];
    }

    // Default: Revenue and Operating Expenses
    return [
      {
        id: "revenue",
        label: "Revenue",
        category: "incomeStatement",
        enabled: true,
        chartType: "line",
        color: "#10b981",
      },
      {
        id: "opex",
        label: "Operating Expenses",
        category: "incomeStatement",
        enabled: true,
        chartType: "line",
        color: "#ef4444",
      },
    ];
  };

  // Group management functions
  const updateGroup = (groupId: string, updates: Partial<GLAccountGroup>) => {
    setPreviewData((prev) => ({
      ...prev,
      groups: (prev.groups || []).map((g) =>
        g.id === groupId ? { ...g, ...updates } : g
      ),
    }));
  };

  const addGroup = (
    groupId: string,
    category: "incomeStatement" | "balanceSheet" | "chartOfAccounts"
  ) => {
    const allGroups = Object.values(getGLAccountGroups()).flat();
    const groupDef = allGroups.find((g) => g.id === groupId);

    if (!groupDef) return;

    const existingGroups = previewData.groups || [];
    if (existingGroups.some((g) => g.id === groupId)) return;

    const newGroup: GLAccountGroup = {
      id: groupId,
      label: groupDef.label,
      category,
      enabled: true,
      chartType: "line",
      color: chartColors[0]?.value || "#3b82f6",
    };

    setPreviewData((prev) => ({
      ...prev,
      groups: [...(prev.groups || []), newGroup],
    }));
  };

  const removeGroup = (groupId: string) => {
    setPreviewData((prev) => ({
      ...prev,
      groups: (prev.groups || []).filter((g) => g.id !== groupId),
    }));
  };

  // Filter metrics by search query
  const filterMetrics = (groups: any[], query: string): any[] => {
    if (!query.trim()) return groups;
    const lowerQuery = query.toLowerCase();
    return groups.filter(
      (g) =>
        g.label?.toLowerCase().includes(lowerQuery) ||
        g.description?.toLowerCase().includes(lowerQuery)
    );
  };

  // Check if section has search results
  const sectionHasSearchResults = (groups: any[]): boolean => {
    if (!searchQuery.trim()) return true;
    return filterMetrics(groups, searchQuery).length > 0;
  };

  const [previewData, setPreviewData] = useState<
    RevenueAnalysisBlockType & {
      listViewMode?: "revenue" | "expense" | "both";
      chartViewMode?: "revenue" | "expense" | "both";
      chartLegend?: boolean;
      chartGrid?: boolean;
      chartPrimaryColor?: string;
      chartSecondaryColor?: string;
      chartComparisonPeriodKey?: string | null;
      listSortBy?: "value" | "alphabetical";
      listHighlightFirst?: boolean;
      listComparisonPeriodKey?: string | null;
      listAggregationMode?: "month" | "quarter" | "year";
      listPeriodKey?: string;
      listDimensionType?:
        | "accounts"
        | "subsidiaries"
        | "locations"
        | "departments"
        | "classes";
      listBreakdownColor?: string;
      listAccountClassification?: string;
      listClassificationColor?: string;
      listDisplayDirection?: "top" | "bottom" | "all";
      groups?: GLAccountGroup[];
      dateRange?: { startMonth?: string; endMonth?: string };
    }
  >(() => {
    const availableMonths = getAvailableMonths();
    return {
      ...block,
      chartTitle: block.chartTitle || "Last 6 months vs Expense",
      listTitle: block.listTitle || "Revenue Mix - Top 10 Accounts",
      maxListItems: block.maxListItems || 10,
      monthsToShow: block.monthsToShow || 6,
      listViewMode: (block as any).listViewMode || "both",
      chartViewMode: (block as any).chartViewMode || "both",
      layoutOrientation:
        (block as any).layoutOrientation ||
        block.layoutOrientation ||
        "horizontal",
      chartType: (block as any).chartType || block.chartType || "bar",
      comparisonPeriodKey:
        (block as any).comparisonPeriodKey || block.comparisonPeriodKey || null,
      // Chart-specific settings with defaults
      chartLegend: (block as any).chartLegend !== false,
      chartGrid: (block as any).chartGrid !== false,
      chartPrimaryColor: (block as any).chartPrimaryColor || "#10b981",
      chartSecondaryColor: (block as any).chartSecondaryColor || "#e5e7eb",
      chartComparisonPeriodKey:
        (block as any).chartComparisonPeriodKey ||
        (block as any).comparisonPeriodKey ||
        block.comparisonPeriodKey ||
        null,
      // List-specific settings with defaults
      listSortBy:
        (block as any).listSortBy === "alphabetical"
          ? "alphabetical"
          : (block as any).listSortBy === "name"
          ? "alphabetical"
          : "value",
      listHighlightFirst: (block as any).listHighlightFirst !== false,
      listComparisonPeriodKey: (block as any).listComparisonPeriodKey || null,
      listAggregationMode:
        (block as any).listConfig?.aggregationMode || "month",
      listPeriodKey: (block as any).listConfig?.periodKey || undefined,
      listDimensionType: (block as any).listConfig?.dimensionType || "accounts",
      listBreakdownColor:
        (block as any).listConfig?.breakdownColor || chartColors[0].value,
      listAccountClassification:
        (block as any).listConfig?.accountClassification || undefined,
      listClassificationColor:
        (block as any).listConfig?.classificationColor || chartColors[0].value,
      listDisplayDirection:
        (block as any).listConfig?.displayDirection || "top",
      // GL Account Groups
      groups: getDefaultGroups(),
      // Date Range
      dateRange: {
        startMonth:
          (block as any).chartConfig?.dateRange?.startMonth ||
          (availableMonths.length > 0 ? availableMonths[0]?.value : ""),
        endMonth:
          (block as any).chartConfig?.dateRange?.endMonth ||
          (availableMonths.length > 0
            ? availableMonths[availableMonths.length - 1]?.value
            : ""),
      },
    };
  });

  useEffect(() => {
    setPreviewData((prev) => ({
      ...prev,
      ...block,
      chartTitle: block.chartTitle || "Last 6 months vs Expense",
      listTitle: block.listTitle || "Revenue Mix - Top 10 Accounts",
      maxListItems: block.maxListItems || 10,
      monthsToShow: block.monthsToShow || 6,
      listViewMode:
        (block as any).listViewMode || (prev as any).listViewMode || "both",
      chartViewMode:
        (block as any).chartViewMode || (prev as any).chartViewMode || "both",
      layoutOrientation:
        (block as any).layoutOrientation ||
        block.layoutOrientation ||
        prev.layoutOrientation ||
        "horizontal",
      chartType:
        (block as any).chartType || block.chartType || prev.chartType || "bar",
      comparisonPeriodKey:
        (block as any).comparisonPeriodKey ||
        block.comparisonPeriodKey ||
        prev.comparisonPeriodKey ||
        null,
      // Chart-specific settings
      chartLegend:
        (block as any).chartLegend !== false
          ? (block as any).chartLegend !== undefined
            ? (block as any).chartLegend
            : prev.chartLegend !== false
          : false,
      chartGrid:
        (block as any).chartGrid !== false
          ? (block as any).chartGrid !== undefined
            ? (block as any).chartGrid
            : prev.chartGrid !== false
          : false,
      chartPrimaryColor:
        (block as any).chartPrimaryColor || prev.chartPrimaryColor || "#10b981",
      chartSecondaryColor:
        (block as any).chartSecondaryColor ||
        prev.chartSecondaryColor ||
        "#e5e7eb",
      chartComparisonPeriodKey:
        (block as any).chartComparisonPeriodKey !== undefined
          ? (block as any).chartComparisonPeriodKey
          : (block as any).comparisonPeriodKey ||
            block.comparisonPeriodKey ||
            prev.chartComparisonPeriodKey ||
            null,
      // List-specific settings
      listSortBy:
        (block as any).listSortBy === "alphabetical"
          ? "alphabetical"
          : (block as any).listSortBy === "name"
          ? "alphabetical"
          : (block as any).listSortBy || prev.listSortBy || "value",
      listHighlightFirst:
        (block as any).listHighlightFirst !== false
          ? (block as any).listHighlightFirst !== undefined
            ? (block as any).listHighlightFirst
            : prev.listHighlightFirst !== false
          : false,
      listComparisonPeriodKey:
        (block as any).listComparisonPeriodKey !== undefined
          ? (block as any).listComparisonPeriodKey
          : prev.listComparisonPeriodKey || null,
      listAggregationMode:
        (block as any).listConfig?.aggregationMode ||
        prev.listAggregationMode ||
        "month",
      listPeriodKey:
        (block as any).listConfig?.periodKey || prev.listPeriodKey || undefined,
      listDimensionType:
        (block as any).listConfig?.dimensionType ||
        prev.listDimensionType ||
        "accounts",
      listBreakdownColor:
        (block as any).listConfig?.breakdownColor ||
        prev.listBreakdownColor ||
        chartColors[0]?.value ||
        "#3b82f6",
      listAccountClassification:
        (block as any).listConfig?.accountClassification ||
        prev.listAccountClassification ||
        undefined,
      listClassificationColor:
        (block as any).listConfig?.classificationColor ||
        prev.listClassificationColor ||
        chartColors[0]?.value ||
        "#3b82f6",
      listDisplayDirection:
        (block as any).listConfig?.displayDirection ||
        prev.listDisplayDirection ||
        "top",
      // GL Account Groups
      groups: (block as any).chartConfig?.groupsToShow?.length
        ? getDefaultGroups()
        : prev.groups || getDefaultGroups(),
      // Date Range
      dateRange: {
        startMonth:
          (block as any).chartConfig?.dateRange?.startMonth ||
          prev.dateRange?.startMonth ||
          (getAvailableMonths().length > 0
            ? getAvailableMonths()[0]?.value
            : ""),
        endMonth:
          (block as any).chartConfig?.dateRange?.endMonth ||
          prev.dateRange?.endMonth ||
          (getAvailableMonths().length > 0
            ? getAvailableMonths()[getAvailableMonths().length - 1]?.value
            : ""),
      },
    }));
  }, [block, contextFinancialData, financialData]);

  // Process financial data into the format expected by RevenueAnalysisSection
  const processedData = useMemo(() => {
    const dataSource = contextFinancialData || financialData;
    if (!dataSource) return undefined;

    // Get all periods sorted by date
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

    const periods = Object.keys(dataSource)
      .filter((key) => {
        const parts = key.split("-");
        return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
      })
      .map((key) => {
        const [month, year] = key.split("-");
        const monthIndex = monthNames.indexOf(month.toLowerCase());
        return {
          key,
          month: month.toLowerCase(),
          year: parseInt(year),
          monthIndex,
          date: new Date(parseInt(year), monthIndex >= 0 ? monthIndex : 0),
        };
      })
      .filter((item) => item.monthIndex !== -1 && !isNaN(item.year))
      .sort((a, b) => a.date.getTime() - b.date.getTime());

    if (periods.length === 0) return undefined;

    // Get current period from selectedPeriod or use most recent
    let currentPeriod: string;
    if (selectedPeriod) {
      // Convert selectedPeriod to the format used in financialData
      if (typeof selectedPeriod === "string") {
        currentPeriod = selectedPeriod;
      } else if (selectedPeriod.month && selectedPeriod.year) {
        const monthIndex = selectedPeriod.month - 1;
        const monthName = monthNames[monthIndex];
        currentPeriod = `${monthName}-${selectedPeriod.year}`;
      } else {
        currentPeriod = periods[periods.length - 1].key;
      }
    } else {
      currentPeriod = periods[periods.length - 1].key;
    }

    const currentPeriodIndex = periods.findIndex(
      (p) => p.key === currentPeriod
    );
    const previousPeriod =
      currentPeriodIndex > 0 ? periods[currentPeriodIndex - 1].key : undefined;

    return {
      periodData: dataSource,
      currentPeriod,
      previousPeriod,
    };
  }, [contextFinancialData, financialData, selectedPeriod]);

  // Get base monthly period keys
  const basePeriodKeys = useMemo(() => {
    const dataSource = contextFinancialData || financialData;
    if (!dataSource) return [];
    return Object.keys(dataSource)
      .filter((k) => /-\d{4}$/.test(k))
      .sort((a, b) => {
        const months = [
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
        const toDate = (key: string) => {
          const [m, y] = key.split("-");
          return new Date(parseInt(y), months.indexOf(m.toLowerCase()));
        };
        return toDate(a).getTime() - toDate(b).getTime();
      });
  }, [contextFinancialData, financialData]);

  // Get available periods for comparison selector (reversed for display)
  const availablePeriodKeys = useMemo(() => {
    return [...basePeriodKeys].reverse();
  }, [basePeriodKeys]);

  // Get aggregated period keys for list based on aggregation mode
  const listPeriodKeys = useMemo(() => {
    const mode = previewData.listAggregationMode || "month";
    return getAggregatedPeriodKeys(basePeriodKeys, mode);
  }, [basePeriodKeys, previewData.listAggregationMode]);

  // Get comparison options for list with aggregation mode support
  const listComparisonOptions = useMemo(() => {
    if (!previewData.listPeriodKey || listPeriodKeys.length === 0) {
      return [{ value: "none", label: "None", isFriendly: true }];
    }
    return getFriendlyComparisonOptions(
      previewData.listPeriodKey,
      listPeriodKeys,
      previewData.listAggregationMode || "month"
    );
  }, [
    previewData.listPeriodKey,
    listPeriodKeys,
    previewData.listAggregationMode,
  ]);

  // Get comparison options for chart
  const chartComparisonOptions = useMemo(() => {
    if (!processedData?.currentPeriod || availablePeriodKeys.length === 0) {
      return [{ value: "none", label: "None", isFriendly: true }];
    }
    return getFriendlyComparisonOptions(
      processedData.currentPeriod,
      availablePeriodKeys
    );
  }, [processedData?.currentPeriod, availablePeriodKeys]);

  // Build chart data from groups when groups are configured (similar to GLAccountChartBlockComponent)
  const groupsChartData = useMemo(() => {
    const groups = previewData.groups || [];
    const enabledGroups = groups.filter((g) => g.enabled);

    // Only calculate if we have enabled groups
    if (enabledGroups.length === 0) return null;

    const dataSource = contextFinancialData || financialData;
    if (!dataSource || typeof dataSource !== "object") return null;

    // Get date range
    const availableMonths = getAvailableMonths();
    const startMonth =
      previewData.dateRange?.startMonth ||
      (availableMonths.length > 0 ? availableMonths[0]?.value : "");
    const endMonth =
      previewData.dateRange?.endMonth ||
      (availableMonths.length > 0
        ? availableMonths[availableMonths.length - 1]?.value
        : "");

    if (!startMonth || !endMonth) return null;

    // Calculate chart data using calculateChartData
    const calculatedData = calculateChartData(
      dataSource,
      enabledGroups.map((g) => g.id),
      { startMonth, endMonth },
      accountsData || undefined
    );

    // Transform calculated data to format expected by RevenueAnalysisSection
    // The calculated data has structure: [{ period: "january-2024", revenue: 1000, cogs: 500, ... }, ...]
    // We need to transform it to: [{ month: "Jan 24", revenue: 1000, expense: 500, ... }, ...]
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

    return calculatedData.map((item: any) => {
      const [month, year] = item.period.split("-");
      const monthIndex = monthNames.indexOf(month.toLowerCase());
      const monthAbbr =
        monthIndex >= 0
          ? monthNames[monthIndex].charAt(0).toUpperCase() +
            monthNames[monthIndex].slice(1, 3)
          : month.slice(0, 3);
      const yearShort = year.toString().slice(-2);

      // Build result object with all group values
      const result: any = {
        month: `${monthAbbr} ${yearShort}`,
        date: item.period,
      };

      // Add each group's value to the result
      enabledGroups.forEach((group) => {
        result[group.id] = item[group.id] || 0;
      });

      return result;
    });
  }, [
    previewData.groups,
    previewData.dateRange,
    contextFinancialData,
    financialData,
    accountsData,
  ]);

  const handleSave = () => {
    // Only save groups that exist in previewData
    const groupsToSave =
      (previewData.groups || []).length > 0
        ? (previewData.groups || []).map((g) => g.id)
        : [];
    const groupsConfig = (previewData.groups || []).reduce((acc, group) => {
      acc[group.id] = {
        chartType: group.chartType,
        color: group.color,
        category: group.category,
        enabled: group.enabled,
      };
      return acc;
    }, {} as Record<string, { chartType: "line" | "bar" | "area"; color: string; category: string; enabled: boolean }>);

    const updatedBlock = {
      ...previewData,
      chartConfig: {
        ...((previewData as any).chartConfig || {}),
        groupsToShow: groupsToSave,
        groupsConfig: groupsConfig,
        dateRange: previewData.dateRange || {},
      },
      listConfig: {
        ...((previewData as any).listConfig || {}),
        aggregationMode: previewData.listAggregationMode || "month",
        periodKey: previewData.listPeriodKey,
        dimensionType: previewData.listDimensionType || "accounts",
        breakdownColor:
          previewData.listBreakdownColor || chartColors[0]?.value || "#3b82f6",
        accountClassification: previewData.listAccountClassification,
        classificationColor:
          previewData.listClassificationColor ||
          chartColors[0]?.value ||
          "#3b82f6",
        displayDirection: previewData.listDisplayDirection || "top",
        sortBy: previewData.listSortBy || "value",
        maxItems:
          previewData.listDisplayDirection === "all"
            ? undefined
            : previewData.maxListItems || 10,
      },
    };
    onUpdate(updatedBlock);
    setEditSidebarOpen(false);
  };

  const handleCancelEdit = () => {
    const availableMonths = getAvailableMonths();
    setPreviewData({
      ...block,
      chartTitle: block.chartTitle || "Last 6 months vs Expense",
      listTitle: block.listTitle || "Revenue Mix - Top 10 Accounts",
      maxListItems: block.maxListItems || 10,
      monthsToShow: block.monthsToShow || 6,
      listViewMode: (block as any).listViewMode || "both",
      chartViewMode: (block as any).chartViewMode || "both",
      layoutOrientation:
        (block as any).layoutOrientation ||
        block.layoutOrientation ||
        "horizontal",
      chartType: (block as any).chartType || block.chartType || "bar",
      comparisonPeriodKey:
        (block as any).comparisonPeriodKey || block.comparisonPeriodKey || null,
      chartLegend: (block as any).chartLegend !== false,
      chartGrid: (block as any).chartGrid !== false,
      chartPrimaryColor: (block as any).chartPrimaryColor || "#10b981",
      chartSecondaryColor: (block as any).chartSecondaryColor || "#e5e7eb",
      chartComparisonPeriodKey:
        (block as any).chartComparisonPeriodKey ||
        (block as any).comparisonPeriodKey ||
        block.comparisonPeriodKey ||
        null,
      listSortBy:
        (block as any).listSortBy === "alphabetical"
          ? "alphabetical"
          : (block as any).listSortBy === "name"
          ? "alphabetical"
          : "value",
      listHighlightFirst: (block as any).listHighlightFirst !== false,
      listComparisonPeriodKey: (block as any).listComparisonPeriodKey || null,
      listAggregationMode:
        (block as any).listConfig?.aggregationMode || "month",
      listPeriodKey: (block as any).listConfig?.periodKey || undefined,
      listDimensionType: (block as any).listConfig?.dimensionType || "accounts",
      listBreakdownColor:
        (block as any).listConfig?.breakdownColor || chartColors[0].value,
      listAccountClassification:
        (block as any).listConfig?.accountClassification || undefined,
      listClassificationColor:
        (block as any).listConfig?.classificationColor || chartColors[0].value,
      listDisplayDirection:
        (block as any).listConfig?.displayDirection || "top",
      groups: getDefaultGroups(),
      dateRange: {
        startMonth:
          (block as any).chartConfig?.dateRange?.startMonth ||
          (availableMonths.length > 0 ? availableMonths[0]?.value : ""),
        endMonth:
          (block as any).chartConfig?.dateRange?.endMonth ||
          (availableMonths.length > 0
            ? availableMonths[availableMonths.length - 1]?.value
            : ""),
      },
    });
    setShowMetricsView(false);
    setSearchQuery("");
    setExpandedSections({
      incomeStatement: false,
      balanceSheet: false,
      chartOfAccounts: false,
    });
    setEditSidebarOpen(false);
  };

  const handleDelete = () => {
    if (window.confirm("Are you sure you want to delete this block?")) {
      onDelete(block.id);
    }
  };

  // Render the edit sidebar via portal for consistent full-page overlay
  const renderSidebar = () => {
    if (!editSidebarOpen || !canEdit) return null;

    return createPortal(
      <>
        {/* Backdrop overlay */}
        <div
          className="fixed inset-0 bg-black bg-opacity-25 z-40"
          onClick={handleCancelEdit}
        />

        {/* Right Drawer - Full height of the page */}
        <div
          className="fixed top-0 right-0 h-full w-[400px] bg-card shadow-2xl z-50 flex flex-col border-l border-gray-100"
          onMouseDown={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h2 className="text-base font-semibold text-foreground">
              Edit Revenue Analysis
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCancelEdit}
              className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Content with Tabs */}
          <div className="flex-1 overflow-y-auto">
            {showMetricsView ? (
              // Metrics Selection View
              <div className="flex flex-col h-full">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowMetricsView(false)}
                      className="h-8 w-8 p-0 mr-2 text-muted-foreground hover:text-foreground hover:bg-muted"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <h2 className="text-base font-semibold text-foreground">
                      Add Metrics
                    </h2>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleCancelEdit}
                    className="h-8 w-8 p-0 text-muted-foreground hover:text-muted-foreground hover:bg-muted"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                {/* Metrics Content */}
                <div className="flex-1 overflow-y-auto">
                  <div className="p-6 space-y-4">
                    {/* Search Bar */}
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Search className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <Input
                        type="text"
                        placeholder="Search metrics..."
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          // Auto-expand sections with matching results
                          if (e.target.value.trim()) {
                            const newExpandedState = {
                              incomeStatement: sectionHasSearchResults(
                                getGLAccountGroups().incomeStatement
                              ),
                              balanceSheet: sectionHasSearchResults(
                                getGLAccountGroups().balanceSheet
                              ),
                              chartOfAccounts: sectionHasSearchResults(
                                getGLAccountGroups().chartOfAccounts
                              ),
                            };
                            setExpandedSections(newExpandedState);
                          } else {
                            // Collapse all when search is cleared
                            setExpandedSections({
                              incomeStatement: false,
                              balanceSheet: false,
                              chartOfAccounts: false,
                            });
                          }
                        }}
                        className="pl-10 h-9 text-sm border-border focus:border-blue-500 focus:ring-1 focus:ring-blue-500 w-full"
                      />
                    </div>

                    {/* Income Statement Section */}
                    {sectionHasSearchResults(
                      getGLAccountGroups().incomeStatement
                    ) && (
                      <Collapsible
                        open={expandedSections.incomeStatement}
                        onOpenChange={(isOpen) =>
                          setExpandedSections((prev) => ({
                            ...prev,
                            incomeStatement: isOpen,
                          }))
                        }
                        className="space-y-2"
                      >
                        <CollapsibleTrigger className="flex items-center justify-between w-full px-4 py-2 text-sm font-medium text-foreground hover:bg-muted rounded-lg transition-colors">
                          <div className="flex items-center">
                            <span>Income Statement</span>
                            <span className="ml-2 text-xs text-muted-foreground">
                              {
                                filterMetrics(
                                  getGLAccountGroups().incomeStatement.filter(
                                    (g) =>
                                      !(previewData.groups || []).some(
                                        (pg) => pg.id === g.id
                                      )
                                  ),
                                  searchQuery
                                ).length
                              }{" "}
                              available
                            </span>
                          </div>
                          {expandedSections.incomeStatement ? (
                            <ChevronDown className="w-4 h-4 text-muted-foreground" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-muted-foreground" />
                          )}
                        </CollapsibleTrigger>
                        <CollapsibleContent className="pl-4 space-y-1">
                          {filterMetrics(
                            getGLAccountGroups().incomeStatement,
                            searchQuery
                          ).map((groupDef) => {
                            const isAlreadyAdded = (
                              previewData.groups || []
                            ).some((g) => g.id === groupDef.id);
                            return (
                              <button
                                key={groupDef.id}
                                onClick={() => {
                                  if (isAlreadyAdded) {
                                    // Find the group in previewData and remove it
                                    const groupToRemove = (
                                      previewData.groups || []
                                    ).find((g) => g.id === groupDef.id);
                                    if (groupToRemove) {
                                      removeGroup(groupToRemove.id);
                                    }
                                  } else {
                                    addGroup(groupDef.id, "incomeStatement");
                                  }
                                }}
                                className={`text-left w-full px-3 py-2 text-sm rounded-lg transition-colors ${
                                  isAlreadyAdded
                                    ? "text-blue-600 dark:text-blue-400 cursor-pointer bg-blue-50 dark:bg-blue-900/20"
                                    : "text-muted-foreground hover:bg-muted hover:text-blue-600 dark:text-blue-400 cursor-pointer"
                                }`}
                                title={
                                  isAlreadyAdded
                                    ? "Click to remove"
                                    : groupDef.description
                                }
                              >
                                <div className="flex items-center justify-between">
                                  <span>{groupDef.label}</span>
                                  {isAlreadyAdded && (
                                    <X className="h-4 w-4 text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:text-blue-300" />
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </CollapsibleContent>
                      </Collapsible>
                    )}

                    {/* Balance Sheet Section */}
                    {sectionHasSearchResults(
                      getGLAccountGroups().balanceSheet
                    ) && (
                      <Collapsible
                        open={expandedSections.balanceSheet}
                        onOpenChange={(isOpen) =>
                          setExpandedSections((prev) => ({
                            ...prev,
                            balanceSheet: isOpen,
                          }))
                        }
                        className="space-y-2"
                      >
                        <CollapsibleTrigger className="flex items-center justify-between w-full px-4 py-2 text-sm font-medium text-foreground hover:bg-muted rounded-lg transition-colors">
                          <div className="flex items-center">
                            <span>Balance Sheet</span>
                            <span className="ml-2 text-xs text-muted-foreground">
                              {
                                filterMetrics(
                                  getGLAccountGroups().balanceSheet.filter(
                                    (g) =>
                                      !(previewData.groups || []).some(
                                        (pg) => pg.id === g.id
                                      )
                                  ),
                                  searchQuery
                                ).length
                              }{" "}
                              available
                            </span>
                          </div>
                          {expandedSections.balanceSheet ? (
                            <ChevronDown className="w-4 h-4 text-muted-foreground" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-muted-foreground" />
                          )}
                        </CollapsibleTrigger>
                        <CollapsibleContent className="pl-4 space-y-1">
                          {filterMetrics(
                            getGLAccountGroups().balanceSheet,
                            searchQuery
                          ).map((groupDef) => {
                            const isAlreadyAdded = (
                              previewData.groups || []
                            ).some((g) => g.id === groupDef.id);
                            return (
                              <button
                                key={groupDef.id}
                                onClick={() => {
                                  if (isAlreadyAdded) {
                                    // Find the group in previewData and remove it
                                    const groupToRemove = (
                                      previewData.groups || []
                                    ).find((g) => g.id === groupDef.id);
                                    if (groupToRemove) {
                                      removeGroup(groupToRemove.id);
                                    }
                                  } else {
                                    addGroup(groupDef.id, "balanceSheet");
                                  }
                                }}
                                className={`text-left w-full px-3 py-2 text-sm rounded-lg transition-colors ${
                                  isAlreadyAdded
                                    ? "text-blue-600 dark:text-blue-400 cursor-pointer bg-blue-50 dark:bg-blue-900/20"
                                    : "text-muted-foreground hover:bg-muted hover:text-blue-600 dark:text-blue-400 cursor-pointer"
                                }`}
                                title={
                                  isAlreadyAdded
                                    ? "Click to remove"
                                    : groupDef.description
                                }
                              >
                                <div className="flex items-center justify-between">
                                  <span>{groupDef.label}</span>
                                  {isAlreadyAdded && (
                                    <X className="h-4 w-4 text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:text-blue-300" />
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </CollapsibleContent>
                      </Collapsible>
                    )}

                    {/* Chart of Accounts Section */}
                    {sectionHasSearchResults(
                      getGLAccountGroups().chartOfAccounts
                    ) && (
                      <Collapsible
                        open={expandedSections.chartOfAccounts}
                        onOpenChange={(isOpen) =>
                          setExpandedSections((prev) => ({
                            ...prev,
                            chartOfAccounts: isOpen,
                          }))
                        }
                        className="space-y-2"
                      >
                        <CollapsibleTrigger className="flex items-center justify-between w-full px-4 py-2 text-sm font-medium text-foreground hover:bg-muted rounded-lg transition-colors">
                          <div className="flex items-center">
                            <span>Chart of Accounts</span>
                            <span className="ml-2 text-xs text-muted-foreground">
                              {
                                filterMetrics(
                                  getGLAccountGroups().chartOfAccounts.filter(
                                    (g) =>
                                      !(previewData.groups || []).some(
                                        (pg) => pg.id === g.id
                                      )
                                  ),
                                  searchQuery
                                ).length
                              }{" "}
                              available
                            </span>
                          </div>
                          {expandedSections.chartOfAccounts ? (
                            <ChevronDown className="w-4 h-4 text-muted-foreground" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-muted-foreground" />
                          )}
                        </CollapsibleTrigger>
                        <CollapsibleContent className="pl-4 space-y-1">
                          {filterMetrics(
                            getGLAccountGroups().chartOfAccounts,
                            searchQuery
                          ).map((groupDef) => {
                            const isAlreadyAdded = (
                              previewData.groups || []
                            ).some((g) => g.id === groupDef.id);
                            return (
                              <button
                                key={groupDef.id}
                                onClick={() => {
                                  if (isAlreadyAdded) {
                                    // Find the group in previewData and remove it
                                    const groupToRemove = (
                                      previewData.groups || []
                                    ).find((g) => g.id === groupDef.id);
                                    if (groupToRemove) {
                                      removeGroup(groupToRemove.id);
                                    }
                                  } else {
                                    addGroup(groupDef.id, "chartOfAccounts");
                                  }
                                }}
                                className={`text-left w-full px-3 py-2 text-sm rounded-lg transition-colors ${
                                  isAlreadyAdded
                                    ? "text-blue-600 dark:text-blue-400 cursor-pointer bg-blue-50 dark:bg-blue-900/20"
                                    : "text-muted-foreground hover:bg-muted hover:text-blue-600 dark:text-blue-400 cursor-pointer"
                                }`}
                                title={
                                  isAlreadyAdded
                                    ? "Click to remove"
                                    : groupDef.description
                                }
                              >
                                <div className="flex items-center justify-between">
                                  <span>{groupDef.label}</span>
                                  {isAlreadyAdded && (
                                    <X className="h-4 w-4 text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:text-blue-300" />
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </CollapsibleContent>
                      </Collapsible>
                    )}

                    {/* No Results Message */}
                    {searchQuery.trim() &&
                      !sectionHasSearchResults(
                        getGLAccountGroups().incomeStatement
                      ) &&
                      !sectionHasSearchResults(
                        getGLAccountGroups().balanceSheet
                      ) &&
                      !sectionHasSearchResults(
                        getGLAccountGroups().chartOfAccounts
                      ) && (
                        <div className="text-center py-8 text-muted-foreground">
                          <p>No metrics found matching "{searchQuery}"</p>
                        </div>
                      )}
                  </div>
                </div>
              </div>
            ) : (
              // Main Settings View
              <Tabs defaultValue="component" className="w-full">
                <div className="px-6 pt-4 border-b border-gray-100">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="component">Component</TabsTrigger>
                    <TabsTrigger value="chart">Chart</TabsTrigger>
                    <TabsTrigger value="list">List</TabsTrigger>
                  </TabsList>
                </div>

                <div className="p-6">
                  {/* Tab 1: Component Settings */}
                  <TabsContent value="component" className="space-y-6 mt-0">
                    <div className="space-y-2">
                      <Label htmlFor="title">Title</Label>
                      <Input
                        id="title"
                        value={previewData.title}
                        onChange={(e) =>
                          setPreviewData((prev) => ({
                            ...prev,
                            title: e.target.value,
                          }))
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Layout Orientation</Label>
                      <div className="flex gap-2">
                        <Button
                          variant={
                            (previewData as any).layoutOrientation ===
                            "horizontal"
                              ? "default"
                              : "outline"
                          }
                          size="sm"
                          onClick={() =>
                            setPreviewData((prev) => ({
                              ...prev,
                              layoutOrientation: "horizontal",
                            }))
                          }
                        >
                          Horizontal
                        </Button>
                        <Button
                          variant={
                            (previewData as any).layoutOrientation ===
                            "vertical"
                              ? "default"
                              : "outline"
                          }
                          size="sm"
                          onClick={() =>
                            setPreviewData((prev) => ({
                              ...prev,
                              layoutOrientation: "vertical",
                            }))
                          }
                        >
                          Vertical
                        </Button>
                      </div>
                    </div>
                  </TabsContent>

                  {/* Tab 2: Chart Settings */}
                  <TabsContent value="chart" className="space-y-6 mt-0">
                    <div className="space-y-2">
                      <Label htmlFor="chartTitle">Chart Title</Label>
                      <Input
                        id="chartTitle"
                        value={previewData.chartTitle}
                        onChange={(e) =>
                          setPreviewData((prev) => ({
                            ...prev,
                            chartTitle: e.target.value,
                          }))
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Chart Type</Label>
                      <Select
                        value={
                          (previewData as any).chartType ||
                          previewData.chartType ||
                          "bar"
                        }
                        onValueChange={(value) =>
                          setPreviewData((prev) => ({
                            ...prev,
                            chartType: value as "line" | "bar" | "area",
                          }))
                        }
                      >
                        <SelectTrigger className="h-9 text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-popover border border-border shadow-lg">
                          {chartTypeOptions.map((option) => {
                            const IconComponent = option.icon;
                            return (
                              <SelectItem
                                key={option.value}
                                value={option.value}
                              >
                                <div className="flex items-center space-x-2">
                                  <IconComponent className="w-3 h-3" />
                                  <span>{option.label}</span>
                                </div>
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Chart View Mode</Label>
                      <div className="flex gap-2">
                        <Button
                          variant={
                            (previewData as any).chartViewMode === "revenue"
                              ? "default"
                              : "outline"
                          }
                          size="sm"
                          onClick={() =>
                            setPreviewData((prev) => ({
                              ...prev,
                              chartViewMode: "revenue",
                            }))
                          }
                        >
                          Revenue
                        </Button>
                        <Button
                          variant={
                            (previewData as any).chartViewMode === "expense"
                              ? "default"
                              : "outline"
                          }
                          size="sm"
                          onClick={() =>
                            setPreviewData((prev) => ({
                              ...prev,
                              chartViewMode: "expense",
                            }))
                          }
                        >
                          Expense
                        </Button>
                        <Button
                          variant={
                            (previewData as any).chartViewMode === "both"
                              ? "default"
                              : "outline"
                          }
                          size="sm"
                          onClick={() =>
                            setPreviewData((prev) => ({
                              ...prev,
                              chartViewMode: "both",
                            }))
                          }
                        >
                          Both
                        </Button>
                      </div>
                    </div>

                    <div className="h-px bg-secondary" />

                    <div className="flex items-center justify-between">
                      <Label htmlFor="chartLegend" className="cursor-pointer">
                        Legend
                      </Label>
                      <Switch
                        id="chartLegend"
                        checked={previewData.chartLegend !== false}
                        onCheckedChange={(checked) =>
                          setPreviewData((prev) => ({
                            ...prev,
                            chartLegend: checked,
                          }))
                        }
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label htmlFor="chartGrid" className="cursor-pointer">
                        Grid Lines
                      </Label>
                      <Switch
                        id="chartGrid"
                        checked={previewData.chartGrid !== false}
                        onCheckedChange={(checked) =>
                          setPreviewData((prev) => ({
                            ...prev,
                            chartGrid: checked,
                          }))
                        }
                      />
                    </div>

                    <div className="space-y-3">
                      <Label>Primary Color</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <button
                            className="w-full h-9 rounded border border-border hover:border-muted-foreground transition-colors flex items-center justify-between px-3"
                            style={{
                              backgroundColor:
                                previewData.chartPrimaryColor || "#10b981",
                            }}
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                            }}
                          >
                            <span className="text-sm text-foreground">
                              {chartColors.find(
                                (c) =>
                                  c.color ===
                                  (previewData.chartPrimaryColor || "#10b981")
                              )?.label || "Green 500"}
                            </span>
                            <div
                              className="w-4 h-4 rounded border border-border"
                              style={{
                                backgroundColor:
                                  previewData.chartPrimaryColor || "#10b981",
                              }}
                            />
                          </button>
                        </PopoverTrigger>
                        <PopoverContent
                          className="w-48 p-3 bg-popover border border-border shadow-lg"
                          side="right"
                          align="start"
                          sideOffset={10}
                        >
                          <div className="grid grid-cols-4 gap-1.5">
                            {chartColors.map((color) => (
                              <button
                                key={color.value}
                                onClick={() =>
                                  setPreviewData((prev) => ({
                                    ...prev,
                                    chartPrimaryColor: color.value,
                                  }))
                                }
                                onMouseDown={(e) => {
                                  e.stopPropagation();
                                  e.preventDefault();
                                }}
                                className={`w-7 h-7 rounded border transition-all hover:scale-105 ${
                                  (previewData.chartPrimaryColor ||
                                    "#10b981") === color.value
                                    ? "border-gray-900 ring-2 ring-blue-500"
                                    : "border-border"
                                }`}
                                style={{ backgroundColor: color.color }}
                                title={color.label}
                              />
                            ))}
                          </div>
                        </PopoverContent>
                      </Popover>
                    </div>

                    <div className="space-y-3">
                      <Label>Secondary Color</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <button
                            className="w-full h-9 rounded border border-border hover:border-muted-foreground transition-colors flex items-center justify-between px-3"
                            style={{
                              backgroundColor:
                                previewData.chartSecondaryColor || "#e5e7eb",
                            }}
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                            }}
                          >
                            <span className="text-sm text-foreground">
                              {chartColors.find(
                                (c) =>
                                  c.color ===
                                  (previewData.chartSecondaryColor || "#e5e7eb")
                              )?.label || "Gray 200"}
                            </span>
                            <div
                              className="w-4 h-4 rounded border border-border"
                              style={{
                                backgroundColor:
                                  previewData.chartSecondaryColor || "#e5e7eb",
                              }}
                            />
                          </button>
                        </PopoverTrigger>
                        <PopoverContent
                          className="w-48 p-3 bg-popover border border-border shadow-lg"
                          side="right"
                          align="start"
                          sideOffset={10}
                        >
                          <div className="grid grid-cols-4 gap-1.5">
                            {chartColors.map((color) => (
                              <button
                                key={color.value}
                                onClick={() =>
                                  setPreviewData((prev) => ({
                                    ...prev,
                                    chartSecondaryColor: color.value,
                                  }))
                                }
                                onMouseDown={(e) => {
                                  e.stopPropagation();
                                  e.preventDefault();
                                }}
                                className={`w-7 h-7 rounded border transition-all hover:scale-105 ${
                                  (previewData.chartSecondaryColor ||
                                    "#e5e7eb") === color.value
                                    ? "border-gray-900 ring-2 ring-blue-500"
                                    : "border-border"
                                }`}
                                style={{ backgroundColor: color.color }}
                                title={color.label}
                              />
                            ))}
                          </div>
                        </PopoverContent>
                      </Popover>
                    </div>

                    <div className="h-px bg-secondary" />

                    {/* Date Range */}
                    <div className="space-y-4">
                      <Label className="text-sm font-medium text-foreground">
                        Date Range
                      </Label>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <Label className="text-xs text-muted-foreground uppercase tracking-wide">
                            From
                          </Label>
                          <Select
                            value={previewData.dateRange?.startMonth || ""}
                            onValueChange={(value) =>
                              setPreviewData((prev) => ({
                                ...prev,
                                dateRange: {
                                  ...prev.dateRange,
                                  startMonth: value,
                                },
                              }))
                            }
                          >
                            <SelectTrigger className="h-9 text-sm border-border bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                              <SelectValue placeholder="Start month" />
                            </SelectTrigger>
                            <SelectContent className="bg-white border border-border shadow-lg max-h-[200px] overflow-y-auto">
                              {getAvailableMonths().map((month) => (
                                <SelectItem
                                  key={month!.value}
                                  value={month!.value}
                                >
                                  {month!.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs text-muted-foreground uppercase tracking-wide">
                            To
                          </Label>
                          <Select
                            value={previewData.dateRange?.endMonth || ""}
                            onValueChange={(value) =>
                              setPreviewData((prev) => ({
                                ...prev,
                                dateRange: {
                                  ...prev.dateRange,
                                  endMonth: value,
                                },
                              }))
                            }
                          >
                            <SelectTrigger className="h-9 text-sm border-border bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                              <SelectValue placeholder="End month" />
                            </SelectTrigger>
                            <SelectContent className="bg-white border border-border shadow-lg max-h-[200px] overflow-y-auto">
                              {getAvailableMonths().map((month) => (
                                <SelectItem
                                  key={month!.value}
                                  value={month!.value}
                                >
                                  {month!.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>

                    <div className="h-px bg-secondary" />

                    {/* GL Account Groups */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <Label className="text-sm font-medium text-foreground">
                          GL Account Groups
                        </Label>
                        <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded">
                          {
                            (previewData.groups || []).filter((g) => g.enabled)
                              .length
                          }{" "}
                          selected
                        </span>
                      </div>

                      <div className="space-y-4">
                        {(previewData.groups || []).map((group) => (
                          <div
                            key={group.id}
                            className={`p-4 border rounded-lg transition-all ${
                              group.enabled
                                ? "border-blue-200 dark:border-blue-800 bg-card"
                                : "border-muted bg-muted/30"
                            }`}
                          >
                            {/* Group Header */}
                            <div className="flex items-center justify-between mb-4">
                              <div className="flex items-center space-x-3">
                                <Popover>
                                  <PopoverTrigger asChild>
                                    <button
                                      className="w-6 h-6 rounded border border-border hover:border-gray-400 transition-colors"
                                      style={{
                                        backgroundColor: group.enabled
                                          ? group.color
                                          : "#e5e7eb",
                                      }}
                                      disabled={!group.enabled}
                                    />
                                  </PopoverTrigger>
                                  <PopoverContent
                                    className="w-40 p-3 bg-card border border-border shadow-lg"
                                    side="right"
                                    align="start"
                                    sideOffset={10}
                                  >
                                    <div className="grid grid-cols-4 gap-1.5">
                                      {chartColors.map((color) => (
                                        <button
                                          key={color.value}
                                          onClick={() =>
                                            updateGroup(group.id, {
                                              color: color.value,
                                            })
                                          }
                                          className={`w-7 h-7 rounded border transition-all hover:scale-105 ${
                                            group.color === color.value
                                              ? "border-gray-900 ring-2 ring-blue-500"
                                              : "border-border"
                                          }`}
                                          style={{
                                            backgroundColor: color.color,
                                          }}
                                          title={color.label}
                                        />
                                      ))}
                                    </div>
                                  </PopoverContent>
                                </Popover>
                                <div>
                                  <div className="text-sm font-medium text-foreground">
                                    {group.label}
                                  </div>
                                  <div className="text-xs text-muted-foreground capitalize">
                                    {group.category
                                      .replace(/([A-Z])/g, " $1")
                                      .trim()}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center space-x-2">
                                {/* Toggle */}
                                <button
                                  onClick={() =>
                                    updateGroup(group.id, {
                                      enabled: !group.enabled,
                                    })
                                  }
                                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                                    group.enabled
                                      ? "bg-blue-50 dark:bg-blue-900/200"
                                      : "bg-gray-400"
                                  }`}
                                >
                                  <span
                                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                      group.enabled
                                        ? "translate-x-6"
                                        : "translate-x-1"
                                    }`}
                                  />
                                </button>
                                {/* Remove button */}
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => removeGroup(group.id)}
                                  className="h-6 w-6 p-0 text-red-500 hover:text-red-700 hover:bg-red-50 dark:bg-red-900/20"
                                >
                                  <X className="w-3 h-3" />
                                </Button>
                              </div>
                            </div>

                            {/* Chart Type Dropdown */}
                            {group.enabled && (
                              <div className="space-y-3">
                                <div className="flex items-center space-x-3">
                                  <Label className="text-xs text-muted-foreground uppercase tracking-wide w-16">
                                    Chart Type
                                  </Label>
                                  <Select
                                    value={group.chartType}
                                    onValueChange={(value) =>
                                      updateGroup(group.id, {
                                        chartType: value as
                                          | "line"
                                          | "bar"
                                          | "area",
                                      })
                                    }
                                  >
                                    <SelectTrigger className="h-8 w-28 text-sm border-border">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent className="bg-white border border-border shadow-lg">
                                      {chartTypeOptions.map((option) => {
                                        const IconComponent = option.icon;
                                        return (
                                          <SelectItem
                                            key={option.value}
                                            value={option.value}
                                          >
                                            <div className="flex items-center space-x-2">
                                              <IconComponent className="w-3 h-3" />
                                              <span>{option.label}</span>
                                            </div>
                                          </SelectItem>
                                        );
                                      })}
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Add Metrics Button */}
                      <Button
                        variant="outline"
                        className="w-full border-dashed border-border hover:border-blue-500 hover:bg-blue-50 dark:bg-blue-900/20 text-muted-foreground hover:text-blue-600 dark:text-blue-400"
                        onClick={() => setShowMetricsView(true)}
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Add Metrics
                      </Button>
                    </div>

                    <div className="h-px bg-secondary" />

                    <div className="space-y-2">
                      <Label>Compare With</Label>
                      <Select
                        value={previewData.chartComparisonPeriodKey || "none"}
                        onValueChange={(value) =>
                          setPreviewData((prev) => ({
                            ...prev,
                            chartComparisonPeriodKey:
                              value === "none" ? null : value,
                          }))
                        }
                      >
                        <SelectTrigger className="h-9 text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-popover border border-border shadow-lg">
                          {chartComparisonOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </TabsContent>

                  {/* Tab 3: List Settings */}
                  <TabsContent value="list" className="space-y-6 mt-0">
                    <div className="space-y-2">
                      <Label htmlFor="listTitle">List Title</Label>
                      <Input
                        id="listTitle"
                        value={previewData.listTitle}
                        onChange={(e) =>
                          setPreviewData((prev) => ({
                            ...prev,
                            listTitle: e.target.value,
                          }))
                        }
                      />
                    </div>

                    {/* Show (Month/Quarter/Year) */}
                    <div className="space-y-2">
                      <Label>Show</Label>
                      <ToggleGroup
                        type="single"
                        value={previewData.listAggregationMode || "month"}
                        onValueChange={(v) => {
                          if (v) {
                            const newMode = v as "month" | "quarter" | "year";
                            let newPeriod: string;

                            if (newMode === "quarter") {
                              const currentQuarter = getCurrentQuarterToDate();
                              const availablePeriods = getAggregatedPeriodKeys(
                                basePeriodKeys,
                                newMode
                              );
                              newPeriod = availablePeriods.includes(
                                currentQuarter
                              )
                                ? currentQuarter
                                : availablePeriods[0] || currentQuarter;
                            } else if (newMode === "year") {
                              const currentYear = getCurrentYearToDate();
                              const availablePeriods = getAggregatedPeriodKeys(
                                basePeriodKeys,
                                newMode
                              );
                              newPeriod = availablePeriods.includes(currentYear)
                                ? currentYear
                                : availablePeriods[0] || currentYear;
                            } else {
                              const currentPeriod =
                                previewData.listPeriodKey ||
                                basePeriodKeys[basePeriodKeys.length - 1];
                              const convertedPeriod =
                                convertPeriodToAggregatedFormat(
                                  currentPeriod,
                                  newMode
                                );
                              const availablePeriods = getAggregatedPeriodKeys(
                                basePeriodKeys,
                                newMode
                              );
                              newPeriod =
                                convertedPeriod &&
                                availablePeriods.includes(convertedPeriod)
                                  ? convertedPeriod
                                  : availablePeriods[
                                      availablePeriods.length - 1
                                    ] || availablePeriods[0];
                            }

                            setPreviewData((prev) => ({
                              ...prev,
                              listAggregationMode: newMode,
                              listPeriodKey: newPeriod,
                            }));
                          }
                        }}
                        className="grid grid-cols-3 gap-2"
                      >
                        <ToggleGroupItem
                          value="month"
                          aria-label="Month"
                          className="flex-1"
                        >
                          Month
                        </ToggleGroupItem>
                        <ToggleGroupItem
                          value="quarter"
                          aria-label="Quarter"
                          className="flex-1"
                        >
                          Quarter
                        </ToggleGroupItem>
                        <ToggleGroupItem
                          value="year"
                          aria-label="Year"
                          className="flex-1"
                        >
                          Year
                        </ToggleGroupItem>
                      </ToggleGroup>
                      <div>
                        <Label className="mb-1 block text-sm">Period</Label>
                        {previewData.listAggregationMode === "quarter" ||
                        previewData.listAggregationMode === "year" ? (
                          <div className="flex h-9 w-full items-center rounded-md border border-input bg-muted px-3 py-2 text-sm text-muted-foreground">
                            {formatPeriodDisplay(
                              previewData.listPeriodKey || listPeriodKeys[0]
                            ) ||
                              previewData.listPeriodKey ||
                              listPeriodKeys[0] ||
                              "Current period"}
                          </div>
                        ) : (
                          <Select
                            value={
                              previewData.listPeriodKey ||
                              listPeriodKeys[listPeriodKeys.length - 1]
                            }
                            onValueChange={(v) =>
                              setPreviewData((prev) => ({
                                ...prev,
                                listPeriodKey: v,
                              }))
                            }
                          >
                            <SelectTrigger className="h-9 text-sm w-full">
                              <SelectValue placeholder="Select period" />
                            </SelectTrigger>
                            <SelectContent className="bg-popover border border-border shadow-lg">
                              {listPeriodKeys.map((k) => (
                                <SelectItem key={k} value={k}>
                                  {formatPeriodDisplay(k) || k}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      </div>
                    </div>

                    {/* Breakdown by */}
                    <div className="space-y-2">
                      <Label>Breakdown by</Label>
                      <div className="flex items-center gap-2">
                        <Select
                          value={previewData.listDimensionType || "accounts"}
                          onValueChange={(v) =>
                            setPreviewData((prev) => ({
                              ...prev,
                              listDimensionType: v as
                                | "accounts"
                                | "subsidiaries"
                                | "locations"
                                | "departments"
                                | "classes",
                            }))
                          }
                        >
                          <SelectTrigger className="h-9 text-sm flex-1">
                            <SelectValue placeholder="Select dimension" />
                          </SelectTrigger>
                          <SelectContent className="bg-popover border border-border shadow-lg">
                            <SelectItem value="accounts">Accounts</SelectItem>
                            <SelectItem value="subsidiaries">
                              Subsidiary
                            </SelectItem>
                            <SelectItem value="locations">Location</SelectItem>
                            <SelectItem value="departments">
                              Department
                            </SelectItem>
                            <SelectItem value="classes">Class</SelectItem>
                          </SelectContent>
                        </Select>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              className="w-8 h-8 p-0 border-2"
                              style={{
                                backgroundColor:
                                  previewData.listBreakdownColor ||
                                  chartColors[0]?.value ||
                                  "#3b82f6",
                              }}
                            >
                              <span className="sr-only">Pick color</span>
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-64 p-3">
                            <div className="grid grid-cols-4 gap-2">
                              {chartColors.map((colorOption) => (
                                <button
                                  key={colorOption.value}
                                  className="w-12 h-8 rounded border-2 hover:border-gray-400 transition-colors"
                                  style={{ backgroundColor: colorOption.color }}
                                  onClick={() => {
                                    setPreviewData((prev) => ({
                                      ...prev,
                                      listBreakdownColor: colorOption.value,
                                    }));
                                  }}
                                  title={colorOption.label}
                                />
                              ))}
                            </div>
                          </PopoverContent>
                        </Popover>
                      </div>
                    </div>

                    {/* For the account classification */}
                    <div className="space-y-2">
                      <Label>For the account classification</Label>
                      <Select
                        value={
                          previewData.listAccountClassification ||
                          ((previewData as any).listViewMode === "revenue" ||
                          (previewData as any).listViewMode === "both"
                            ? "REVENUE"
                            : "OPEX")
                        }
                        onValueChange={(v) =>
                          setPreviewData((prev) => ({
                            ...prev,
                            listAccountClassification: v,
                          }))
                        }
                        disabled={previewData.listDimensionType !== "accounts"}
                      >
                        <SelectTrigger className="h-9 text-sm w-full">
                          <SelectValue placeholder="Select classification" />
                        </SelectTrigger>
                        <SelectContent className="bg-popover border border-border shadow-lg">
                          {(() => {
                            const blockType =
                              (previewData as any).listViewMode === "revenue" ||
                              (previewData as any).listViewMode === "both"
                                ? "topRevenueAccounts"
                                : "topExpenseAccounts";
                            const classificationOptions =
                              getAccountClassificationOptions(
                                blockType as
                                  | "topRevenueAccounts"
                                  | "topExpenseAccounts"
                              );
                            return classificationOptions.map((opt) => (
                              <SelectItem key={opt.value} value={opt.value}>
                                {opt.label}
                              </SelectItem>
                            ));
                          })()}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* List View Mode */}
                    <div className="space-y-2">
                      <Label>List View Mode</Label>
                      <div className="flex gap-2">
                        <Button
                          variant={
                            (previewData as any).listViewMode === "revenue"
                              ? "default"
                              : "outline"
                          }
                          size="sm"
                          onClick={() =>
                            setPreviewData((prev) => ({
                              ...prev,
                              listViewMode: "revenue",
                            }))
                          }
                        >
                          Revenue
                        </Button>
                        <Button
                          variant={
                            (previewData as any).listViewMode === "expense"
                              ? "default"
                              : "outline"
                          }
                          size="sm"
                          onClick={() =>
                            setPreviewData((prev) => ({
                              ...prev,
                              listViewMode: "expense",
                            }))
                          }
                        >
                          Expense
                        </Button>
                        <Button
                          variant={
                            (previewData as any).listViewMode === "both"
                              ? "default"
                              : "outline"
                          }
                          size="sm"
                          onClick={() =>
                            setPreviewData((prev) => ({
                              ...prev,
                              listViewMode: "both",
                            }))
                          }
                        >
                          Both
                        </Button>
                      </div>
                    </div>

                    {/* Compare With */}
                    <div className="space-y-2">
                      <Label>Compare With</Label>
                      <Select
                        value={previewData.listComparisonPeriodKey || "none"}
                        onValueChange={(value) => {
                          const finalValue =
                            value === "none"
                              ? null
                              : parseComparisonPeriod(
                                  value,
                                  previewData.listPeriodKey || "",
                                  listPeriodKeys,
                                  previewData.listAggregationMode || "month"
                                ) || value;
                          setPreviewData((prev) => ({
                            ...prev,
                            listComparisonPeriodKey: finalValue,
                          }));
                        }}
                      >
                        <SelectTrigger className="h-9 text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-popover border border-border shadow-lg">
                          {listComparisonOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Sort By */}
                    <div className="space-y-2">
                      <Label>Sort by</Label>
                      <ToggleGroup
                        type="single"
                        value={previewData.listSortBy || "value"}
                        onValueChange={(v) => {
                          if (v)
                            setPreviewData((prev) => ({
                              ...prev,
                              listSortBy: v as "value" | "alphabetical",
                            }));
                        }}
                        className="grid grid-cols-2 gap-2"
                      >
                        <ToggleGroupItem
                          value="value"
                          aria-label="Result"
                          className="flex-1"
                        >
                          Result
                        </ToggleGroupItem>
                        <ToggleGroupItem
                          value="alphabetical"
                          aria-label="A to Z"
                          className="flex-1"
                        >
                          A to Z
                        </ToggleGroupItem>
                      </ToggleGroup>
                    </div>

                    {/* Display */}
                    <div className="space-y-2">
                      <Label>Display</Label>
                      <div className="flex items-center gap-2">
                        <Select
                          value={
                            previewData.maxListItems === undefined ||
                            previewData.maxListItems === null
                              ? "all"
                              : previewData.listDisplayDirection || "top"
                          }
                          onValueChange={(v) => {
                            if (v === "all") {
                              setPreviewData((prev) => ({
                                ...prev,
                                maxListItems: undefined,
                                listDisplayDirection:
                                  prev.listDisplayDirection || "top",
                              }));
                            } else {
                              setPreviewData((prev) => ({
                                ...prev,
                                listDisplayDirection: v as "top" | "bottom",
                                maxListItems: prev.maxListItems ?? 10,
                              }));
                            }
                          }}
                        >
                          <SelectTrigger className="h-9 text-sm w-24">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-popover border border-border shadow-lg">
                            <SelectItem value="top">Top</SelectItem>
                            <SelectItem value="bottom">Bottom</SelectItem>
                            <SelectItem value="all">All</SelectItem>
                          </SelectContent>
                        </Select>
                        {previewData.maxListItems !== undefined &&
                          previewData.maxListItems !== null && (
                            <>
                              <Input
                                type="number"
                                value={previewData.maxListItems}
                                onChange={(e) => {
                                  const val = Math.max(
                                    1,
                                    Math.min(
                                      100,
                                      parseInt(e.target.value) || 10
                                    )
                                  );
                                  setPreviewData((prev) => ({
                                    ...prev,
                                    maxListItems: val,
                                  }));
                                }}
                                min={1}
                                max={100}
                                className="w-20 h-9"
                              />
                              <span className="text-sm text-muted-foreground">
                                {previewData.listDimensionType === "accounts"
                                  ? "accounts"
                                  : previewData.listDimensionType ===
                                    "subsidiaries"
                                  ? "subsidiaries"
                                  : previewData.listDimensionType ===
                                    "locations"
                                  ? "locations"
                                  : previewData.listDimensionType ===
                                    "departments"
                                  ? "departments"
                                  : "classes"}
                              </span>
                            </>
                          )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <Label
                        htmlFor="listHighlightFirst"
                        className="cursor-pointer"
                      >
                        Highlight First
                      </Label>
                      <Switch
                        id="listHighlightFirst"
                        checked={previewData.listHighlightFirst !== false}
                        onCheckedChange={(checked) =>
                          setPreviewData((prev) => ({
                            ...prev,
                            listHighlightFirst: checked,
                          }))
                        }
                      />
                    </div>
                  </TabsContent>
                </div>
              </Tabs>
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-gray-100 p-4 flex gap-2">
            <Button
              variant="outline"
              onClick={handleDelete}
              className="flex-1 text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              Delete
            </Button>
            <Button
              variant="outline"
              onClick={handleCancelEdit}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button onClick={handleSave} className="flex-1">
              Save
            </Button>
          </div>
        </div>
      </>,
      document.body
    );
  };

  const isLoading = loadingFinancialData;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4 animate-pulse" />
          <p className="text-muted-foreground">Loading revenue data...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div
        className={`relative bg-card border rounded-lg p-6 ${
          isSelected ? "ring-2 ring-[#0074C7]" : ""
        } ${isDragging ? "opacity-50" : ""} ${
          isDropTarget ? "border-[#0074C7]" : ""
        }`}
        draggable={canEdit}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDrop={onDrop}
        onDragEnter={onDragEnter}
        onDragLeave={onDragLeave}
        onClick={onSelect}
      >
        {canEdit && (
          <div className="absolute top-2 right-2 flex gap-2 z-10">
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                setEditSidebarOpen(true);
              }}
              className="h-8 w-8 p-0"
            >
              <span className="text-xs">✎</span>
            </Button>
          </div>
        )}

        <RevenueAnalysisSection
          title={previewData.title}
          rawData={processedData}
          monthsToShow={previewData.monthsToShow || 6}
          dateRange={previewData.dateRange || null}
          listViewMode={(previewData as any).listViewMode}
          chartViewMode={(previewData as any).chartViewMode}
          layoutOrientation={
            (previewData as any).layoutOrientation ||
            previewData.layoutOrientation ||
            "horizontal"
          }
          comparisonPeriodKey={
            previewData.chartComparisonPeriodKey ||
            (previewData as any).comparisonPeriodKey ||
            previewData.comparisonPeriodKey ||
            null
          }
          listAggregationMode={previewData.listAggregationMode}
          listPeriodKey={previewData.listPeriodKey}
          listDimensionType={previewData.listDimensionType}
          listAccountClassification={previewData.listAccountClassification}
          listDisplayDirection={previewData.listDisplayDirection}
          listSortBy={previewData.listSortBy}
          listComparisonPeriodKey={previewData.listComparisonPeriodKey || null}
          chartConfig={{
            title: previewData.chartTitle,
            type:
              (previewData as any).chartType || previewData.chartType || "bar",
            legend: previewData.chartLegend !== false,
            grid: previewData.chartGrid !== false,
            colors: {
              primary: previewData.chartPrimaryColor || "#10b981",
              secondary: previewData.chartSecondaryColor || "#e5e7eb",
            },
            // Pass groups data when groups are configured
            data: groupsChartData || undefined,
            groups: (previewData.groups || [])
              .filter((g) => g.enabled)
              .map((g) => ({
                id: g.id,
                label: g.label,
                color: g.color,
                chartType: g.chartType,
              })),
          }}
          listConfig={{
            title: previewData.listTitle,
            maxItems: previewData.maxListItems,
            highlightFirst: previewData.listHighlightFirst !== false,
            sortBy: (previewData.listSortBy === "alphabetical" ||
            (previewData.listSortBy as any) === "name"
              ? "alphabetical"
              : "value") as "value" | "alphabetical",
          }}
          canEdit={canEdit}
          loggedIn={loggedIn}
          onContentChange={onContentChange}
        />
      </div>

      {editSidebarOpen && renderSidebar()}
    </>
  );
}
