import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { RevenueChartBlock } from "@/app/components/blocks/types/blocks";
import { Button } from "@/components/ui/button";
import {
  Trash2,
  GripVertical,
  X,
  Calendar,
  TrendingUp,
  BarChart3,
  AreaChart,
  LineChart,
  MoreVertical,
  HelpCircle,
  ChevronRight,
  ChevronLeft,
  Search,
  Check,
  ChevronDown,
} from "lucide-react";
import RevenueChartSection from "@/app/components/blocks/sections/RevenueChartSection";
import { type SelectedPeriod } from "@/app/components/blocks/utils/financialDataService";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { format } from "date-fns";
import { useFinanceData } from "@/app/finance-report/contexts/FinanceDataContext";
import { Permissions } from "@/app/components/blocks/types/permissions";
import ChartComponent from "@/components/chart-component";
import { formatCurrency } from "@/lib/utils";
import AddMetricsModal from "@/app/finance-report/components/AddMetricsModal";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

// Chart configuration interface for standalone mode
interface ChartConfig {
  chartType?: "line" | "bar" | "area";
  chartColor?: string;
  showLegend?: boolean;
  showGrid?: boolean;
  showSummary?: boolean;
  metricsToShow?: string[];
  metricsConfig?: Record<string, { chartType: string; color: string }>;
}

interface RevenueChartBlockComponentProps {
  // Mode selection
  mode?: "block" | "standalone";

  // Block-specific props (optional in standalone mode)
  permissions?: Permissions | null;
  block?: RevenueChartBlock;
  onUpdate?: (block: RevenueChartBlock) => void;
  onDelete?: (blockId: string) => void;
  isSelected?: boolean;
  onSelect?: () => void;
  onDragStart?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
  isDragging?: boolean;
  reportData?: any;
  onContentChange?: (field: string, value: string) => void;
  financialData?: any;
  selectedPeriod?: SelectedPeriod;
  isEditSidebarOpen?: boolean;
  onEditSidebarChange?: (isOpen: boolean) => void;
  loggedIn?: boolean;

  // Standalone-specific props
  title?: string;
  description?: string;
  chartConfig?: ChartConfig;
}

// Enhanced metrics with individual settings
interface MetricConfig {
  id: string;
  label: string;
  enabled: boolean;
  chartType: "line" | "bar" | "area";
  color: string;
}

// Available chart colors - Yellowish theme for Revenue
const chartColors = [
  { value: "#eab308", label: "Yellow 500", color: "#eab308" },
  { value: "#ca8a04", label: "Yellow 600", color: "#ca8a04" },
  { value: "#a16207", label: "Yellow 700", color: "#a16207" },
  { value: "#854d0e", label: "Yellow 800", color: "#854d0e" },
  { value: "#facc15", label: "Yellow 400", color: "#facc15" },
  { value: "#fde047", label: "Yellow 300", color: "#fde047" },
  { value: "#f59e0b", label: "Amber 500", color: "#f59e0b" },
  { value: "#d97706", label: "Amber 600", color: "#d97706" },
  { value: "#b45309", label: "Amber 700", color: "#b45309" },
  { value: "#92400e", label: "Amber 800", color: "#92400e" },
  { value: "#f97316", label: "Orange 500", color: "#f97316" },
  { value: "#ea580c", label: "Orange 600", color: "#ea580c" },
];

const accentPalette = [
  "#F15BB5",
  "#9B5DE5",
  "#845EF7",
  "#3A86FF",
  "#00A5E0",
  "#00BB72",
  "#FFBE0B",
  "#FF8500",
  "#E07A5F",
  "#ADB5BD",
];

const verdantPalette = [
  "#7EAB51",
  "#6C9E45",
  "#5C903A",
  "#4B8230",
  "#3D7430",
  "#2F6620",
];

// Chart type options with icons
const chartTypeOptions = [
  { value: "line", label: "Line", icon: TrendingUp },
  { value: "bar", label: "Bar", icon: BarChart3 },
  { value: "area", label: "Area", icon: AreaChart },
];

const MIN_SELECTED_METRICS = 1;

// Available metrics for Add Metrics Modal
const defaultMetrics = [
  { id: "totalRevenue", label: "Total Revenue", category: "KPIs", subCategory: "PROFITABILITY" },
  { id: "grossProfitMargin", label: "Gross Profit Margin", category: "KPIs", subCategory: "PROFITABILITY" },
  { id: "operatingProfitMargin", label: "Operating Profit Margin", category: "KPIs", subCategory: "PROFITABILITY" },
  { id: "profitabilityRatio", label: "Profitability Ratio", category: "KPIs", subCategory: "PROFITABILITY" },
  { id: "expenseToRevenueRatio", label: "Expense-to-Revenue Ratio", category: "KPIs", subCategory: "PROFITABILITY" },
  { id: "netProfitAfterTaxMargin", label: "Net Profit After Tax Margin", category: "KPIs", subCategory: "PROFITABILITY" },
  { id: "revenue", label: "Revenue", category: "Income Statement" },
  { id: "fixedCOGS", label: "Fixed COGS", category: "Income Statement" },
  { id: "variableCOGS", label: "Variable COGS", category: "Income Statement" },
  { id: "depreciation", label: "Depreciation", category: "Income Statement" },
  { id: "costOfGoodsSold", label: "Cost of Goods Sold", category: "Income Statement" },
  { id: "grossProfit", label: "Gross Profit", category: "Income Statement" },
  { id: "fixedExpenses", label: "Fixed Expenses", category: "Income Statement" },
  { id: "cashAndEquivalents", label: "Cash & Equivalents", category: "Balance Sheet", subCategory: "ASSETS" },
  { id: "accountsReceivable", label: "Accounts Receivable", category: "Balance Sheet", subCategory: "ASSETS" },
  { id: "inventory", label: "Inventory", category: "Balance Sheet", subCategory: "ASSETS" },
  { id: "workInProgress", label: "Work In Progress", category: "Balance Sheet", subCategory: "ASSETS" },
  { id: "otherCurrentAssets", label: "Other Current Assets", category: "Balance Sheet", subCategory: "ASSETS" },
  { id: "totalCurrentAssets", label: "Total Current Assets", category: "Balance Sheet", subCategory: "ASSETS" },
  { id: "athleticShoes", label: "ATHLETIC SHOES", category: "Chart of Accounts", subCategory: "REVENUE" },
  { id: "dressCasualShoes", label: "DRESS/CASUAL SHOES", category: "Chart of Accounts", subCategory: "REVENUE" },
  { id: "insertsOthers", label: "Inserts & Others", category: "Chart of Accounts", subCategory: "REVENUE" },
  { id: "generalWasRetail", label: "General was Retail", category: "Chart of Accounts", subCategory: "REVENUE" },
];

type DefaultMetric = (typeof defaultMetrics)[number];
type GroupedMetricsMap = Record<string, Record<string, DefaultMetric[]>>;

const getDefaultMetricLabel = (metricId: string) => {
  const metric = defaultMetrics.find((metric) => metric.id === metricId);
  if (metric) {
    return metric.label;
  }
  return (
    metricId.charAt(0).toUpperCase() +
    metricId
      .slice(1)
      .replace(/([A-Z])/g, " $1")
      .replace(/_/g, " ")
      .trim()
  );
};

export default function RevenueChartBlockComponent({
  mode = "block",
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
  financialData: propFinancialData,
  selectedPeriod,
  isEditSidebarOpen = false,
  onEditSidebarChange,
  loggedIn = true,
  title: standaloneTitle,
  description: standaloneDescription,
  chartConfig: standaloneChartConfig,
}: RevenueChartBlockComponentProps) {
  const canEdit = permissions?.canEdit;
  const [localEditSidebarOpen, setLocalEditSidebarOpen] = useState(false);
  const [selectedMetricIds, setSelectedMetricIds] = useState<string[]>(() => {
    return block?.chartConfig?.metricsToShow || ["revenue"];
  });
  const [showAddMetricsModal, setShowAddMetricsModal] = useState(false);
  const colorPickerRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const sidebarPortalRef = useRef<HTMLDivElement | null>(null);
  const { toast } = useToast();

  // Add Metrics Modal state
  const [addMetricsSearchQuery, setAddMetricsSearchQuery] = useState("");
  const [addMetricsLocalSelected, setAddMetricsLocalSelected] = useState<string[]>([]);
  const [addMetricsValidationError, setAddMetricsValidationError] = useState<string | null>(null);
  const [addMetricsActiveCategory, setAddMetricsActiveCategory] = useState<string>("");

  // Get financial data context at the top level
  const { financialData: contextFinancialData } = useFinanceData();

  // Use prop data in standalone mode, context data in block mode
  const financialData =
    mode === "standalone" ? propFinancialData : contextFinancialData;
  // Use the same financialData for date range initialization in both modes
  const dataForDateRange = financialData || contextFinancialData;

  // Track previous sidebar state to detect opening
  const prevSidebarOpen = useRef(false);

  // Initialize with default values - only return metrics that are in metricsToShow
  const getDefaultMetrics = () => {
    // Get metrics that should be shown (from saved config or default to just revenue)
    const metricsToShow = block?.chartConfig?.metricsToShow || ["revenue"];
    const metricsConfig = block?.chartConfig?.metricsConfig || {};
    
    // Create a map of all available metrics with their default values
    const allMetricsMap: Record<string, MetricConfig> = {
      revenue: {
        id: "revenue",
        label: "Revenue",
        enabled: metricsToShow.includes("revenue"),
        chartType: (metricsConfig.revenue?.chartType || block?.chartConfig?.chartType || "line") as "line" | "bar" | "area",
        color: metricsConfig.revenue?.color || block?.chartConfig?.chartColor || "#7EAB51",
      },
      grossProfit: {
        id: "grossProfit",
        label: "Gross Profit",
        enabled: metricsToShow.includes("grossProfit"),
        chartType: (metricsConfig.grossProfit?.chartType || block?.chartConfig?.chartType || "line") as "line" | "bar" | "area",
        color: metricsConfig.grossProfit?.color || "#10b981",
      },
      netProfit: {
        id: "netProfit",
        label: "Net Profit",
        enabled: metricsToShow.includes("netProfit"),
        chartType: (metricsConfig.netProfit?.chartType || block?.chartConfig?.chartType || "line") as "line" | "bar" | "area",
        color: metricsConfig.netProfit?.color || "#16a34a",
      },
    };
    
    // Add any additional metrics from metricsToShow that aren't in the default list
    metricsToShow.forEach((metricId) => {
      if (!allMetricsMap[metricId]) {
        // Check if this metric exists in defaultMetrics (from Add Metrics Modal)
        const defaultMetric = defaultMetrics.find((m) => m.id === metricId);
        if (defaultMetric) {
          allMetricsMap[metricId] = {
            id: metricId,
            label: defaultMetric.label, // Use label from defaultMetrics
            enabled: true,
            chartType: (metricsConfig[metricId]?.chartType || "line") as "line" | "bar" | "area",
            color: metricsConfig[metricId]?.color || "#7EAB51",
          };
        } else {
          // Fallback for unknown metrics
          allMetricsMap[metricId] = {
            id: metricId,
            label: metricId.charAt(0).toUpperCase() + metricId.slice(1).replace(/([A-Z])/g, " $1").trim(),
            enabled: true,
            chartType: (metricsConfig[metricId]?.chartType || "line") as "line" | "bar" | "area",
            color: metricsConfig[metricId]?.color || "#7EAB51",
          };
        }
      }
    });
    
    // Return only metrics that are in metricsToShow, in the order they appear
    return metricsToShow.map((metricId) => allMetricsMap[metricId]).filter(Boolean);
  };

  const [previewData, setPreviewData] = useState(() => {
    // Get chronologically sorted months for proper date range
    const getChronologicalMonths = () => {
      if (!dataForDateRange) return [];

      return Object.keys(dataForDateRange)
        .filter((key) => {
          const parts = key.split("-");
          return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
        })
        .map((key) => {
          const [monthName, year] = key.split("-");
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
          const monthIndex = monthNames.indexOf(monthName.toLowerCase());

          if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
            return null;
          }

          const date = new Date(parseInt(year), monthIndex);
          return { key, date };
        })
        .filter((item) => item !== null)
        .sort((a, b) => a!.date.getTime() - b!.date.getTime())
        .map((item) => item!.key);
    };

    const availableMonths = getChronologicalMonths();

    return {
      title: block?.title || "Cumulative Revenue",
      description: block?.description || "Revenue growth trends over time",
      showLegend: block?.chartConfig?.showLegend !== false,
      showGrid: block?.chartConfig?.showGrid !== false,
      showSummary: block?.chartConfig?.showSummary !== false,
      dateRange: {
        startMonth:
          block?.chartConfig?.dateRange?.startMonth ||
          (availableMonths.length > 0 ? availableMonths[0] : ""),
        endMonth:
          block?.chartConfig?.dateRange?.endMonth ||
          (availableMonths.length > 0
            ? availableMonths[availableMonths.length - 1]
            : ""),
      },
      dateRangeType: (block?.chartConfig as any)?.dateRangeType || "currentFinancialYear",
      financialYear: (block?.chartConfig as any)?.financialYear || new Date().getFullYear().toString(),
      frequency: (block?.chartConfig as any)?.frequency || "month",
      highlightCurrentPeriod: (block?.chartConfig as any)?.highlightCurrentPeriod ?? true,
      trimPeriodsWithoutResults: (block?.chartConfig as any)?.trimPeriodsWithoutResults ?? false,
      stackResults: (block?.chartConfig as any)?.stackResults ?? false,
      alwaysShowZero: (block?.chartConfig as any)?.alwaysShowZero ?? false,
      metrics: getDefaultMetrics(),
    };
  });

  // Use external sidebar state if provided, otherwise use local state
  const editSidebarOpen = onEditSidebarChange
    ? isEditSidebarOpen ?? false
    : localEditSidebarOpen;
  const setEditSidebarOpen = onEditSidebarChange
    ? onEditSidebarChange
    : setLocalEditSidebarOpen;

  // Debug: log sidebar state changes
  useEffect(() => {
    if (mode === "standalone") {
      console.log("[RevenueChart] Sidebar state:", {
        isEditSidebarOpen,
        hasOnEditSidebarChange: !!onEditSidebarChange,
        editSidebarOpen,
        blockId: block?.id,
        renderSidebarCalled: editSidebarOpen,
      });
    }
  }, [
    isEditSidebarOpen,
    onEditSidebarChange,
    editSidebarOpen,
    mode,
    block?.id,
  ]);

  // Update preview data when sidebar opens (sync with block)
  useEffect(() => {
    // Only sync when sidebar transitions from closed to open
    if (editSidebarOpen && !prevSidebarOpen.current) {
      // Get chronologically sorted months for proper date range
      const getChronologicalMonths = () => {
        // Use the correct data source based on mode
        const dataSource =
          mode === "standalone" ? financialData : contextFinancialData;
        if (!dataSource) return [];

        return Object.keys(dataSource)
          .filter((key) => {
            const parts = key.split("-");
            return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
          })
          .map((key) => {
            const [monthName, year] = key.split("-");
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
            const monthIndex = monthNames.indexOf(monthName.toLowerCase());

            if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
              return null;
            }

            const date = new Date(parseInt(year), monthIndex);
            return { key, date };
          })
          .filter((item) => item !== null)
          .sort((a, b) => a!.date.getTime() - b!.date.getTime())
          .map((item) => item!.key);
      };

      const availableMonths = getChronologicalMonths();

      setPreviewData({
        title: block?.title || "Cumulative Revenue",
        description: block?.description || "Revenue growth trends over time",
        showLegend: block?.chartConfig?.showLegend !== false,
        showGrid: block?.chartConfig?.showGrid !== false,
        showSummary: block?.chartConfig?.showSummary !== false,
        dateRange: {
          startMonth:
            block?.chartConfig?.dateRange?.startMonth ||
            (availableMonths.length > 0 ? availableMonths[0] : ""),
          endMonth:
            block?.chartConfig?.dateRange?.endMonth ||
            (availableMonths.length > 0
              ? availableMonths[availableMonths.length - 1]
              : ""),
        },
        dateRangeType: (block?.chartConfig as any)?.dateRangeType || "currentFinancialYear",
        financialYear: (block?.chartConfig as any)?.financialYear || new Date().getFullYear().toString(),
        frequency: (block?.chartConfig as any)?.frequency || "month",
        highlightCurrentPeriod: (block?.chartConfig as any)?.highlightCurrentPeriod ?? true,
        trimPeriodsWithoutResults: (block?.chartConfig as any)?.trimPeriodsWithoutResults ?? false,
        stackResults: (block?.chartConfig as any)?.stackResults ?? false,
        alwaysShowZero: (block?.chartConfig as any)?.alwaysShowZero ?? false,
        metrics: getDefaultMetrics(),
      });
    }
    prevSidebarOpen.current = editSidebarOpen;
  }, [
    editSidebarOpen,
    block,
    dataForDateRange,
    mode,
    financialData,
    contextFinancialData,
  ]);

  const handleSaveEdit = () => {
    if (!block || !onUpdate) return;

    // Use selectedMetricIds instead of enabled metrics
    const metricsConfig = previewData.metrics
      .filter((m) => selectedMetricIds.includes(m.id))
      .reduce((acc, metric) => {
        acc[metric.id] = {
          chartType: metric.chartType,
          color: metric.color,
          label: metric.label, // Include label in metricsConfig
        };
        return acc;
      }, {} as Record<string, { chartType: "line" | "bar" | "area"; color: string; label?: string }>);

    const updatedBlock: RevenueChartBlock = {
      ...block,
      title: previewData.title,
      description: previewData.description,
      chartConfig: {
        ...block.chartConfig,
        chartType: previewData.metrics.find((m) => selectedMetricIds.includes(m.id))?.chartType || "line",
        showLegend: previewData.showLegend,
        showGrid: previewData.showGrid,
        showSummary: previewData.showSummary,
        metricsToShow: selectedMetricIds,
        dateRange: previewData.dateRange,
        metricsConfig: metricsConfig,
        // Additional properties that may not be in the type definition
        dateRangeType: previewData.dateRangeType,
        financialYear: previewData.financialYear,
        frequency: previewData.frequency,
        highlightCurrentPeriod: previewData.highlightCurrentPeriod,
        trimPeriodsWithoutResults: previewData.trimPeriodsWithoutResults,
        stackResults: previewData.stackResults,
        alwaysShowZero: previewData.alwaysShowZero,
      } as any,
    };
    onUpdate(updatedBlock);
    setEditSidebarOpen(false);
  };

  const handleCancelEdit = () => {
    // Reset preview data to current block values
      const getChronologicalMonths = () => {
        if (!dataForDateRange) return [];
        return Object.keys(dataForDateRange)
          .filter((key) => {
            const parts = key.split("-");
            return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
          })
          .map((key) => {
            const [monthName, year] = key.split("-");
            const monthNames = [
              "january", "february", "march", "april", "may", "june",
              "july", "august", "september", "october", "november", "december",
            ];
            const monthIndex = monthNames.indexOf(monthName.toLowerCase());
            if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
              return null;
            }
            const date = new Date(parseInt(year), monthIndex);
            return { key, date };
          })
          .filter((item) => item !== null)
          .sort((a, b) => a!.date.getTime() - b!.date.getTime())
          .map((item) => item!.key);
      };
      const availableMonths = getChronologicalMonths();
      
      setPreviewData({
        title: block?.title || "Cumulative Revenue",
        description: block?.description || "Revenue growth trends over time",
        showLegend: block?.chartConfig?.showLegend !== false,
        showGrid: block?.chartConfig?.showGrid !== false,
        showSummary: block?.chartConfig?.showSummary !== false,
        dateRange: {
          startMonth: block?.chartConfig?.dateRange?.startMonth || (availableMonths.length > 0 ? availableMonths[0] : ""),
          endMonth: block?.chartConfig?.dateRange?.endMonth || (availableMonths.length > 0 ? availableMonths[availableMonths.length - 1] : ""),
        },
        dateRangeType: (block?.chartConfig as any)?.dateRangeType || "currentFinancialYear",
        financialYear: (block?.chartConfig as any)?.financialYear || new Date().getFullYear().toString(),
        frequency: (block?.chartConfig as any)?.frequency || "month",
        highlightCurrentPeriod: (block?.chartConfig as any)?.highlightCurrentPeriod ?? true,
        trimPeriodsWithoutResults: (block?.chartConfig as any)?.trimPeriodsWithoutResults ?? false,
        stackResults: (block?.chartConfig as any)?.stackResults ?? false,
        alwaysShowZero: (block?.chartConfig as any)?.alwaysShowZero ?? false,
        metrics: getDefaultMetrics(),
      });
    setEditSidebarOpen(false);
  };

  const updatePreviewData = (field: string, value: any) => {
    setPreviewData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const updateMetric = (metricId: string, updates: Partial<MetricConfig>) => {
    setPreviewData((prev) => {
      const existingMetric = prev.metrics.find((m) => m.id === metricId);
      if (existingMetric) {
        // Update existing metric
        return {
          ...prev,
          metrics: prev.metrics.map((metric) =>
            metric.id === metricId ? { ...metric, ...updates } : metric
          ),
        };
      } else {
        // Add new metric if it doesn't exist - use label from defaultMetrics
        const defaultMetric = defaultMetrics.find((m) => m.id === metricId);
        const newMetric: MetricConfig = {
          id: metricId,
          label: defaultMetric?.label || metricId.charAt(0).toUpperCase() + metricId.slice(1).replace(/([A-Z])/g, " $1").trim(),
          enabled: true,
          chartType: (updates.chartType || "line") as "line" | "bar" | "area",
          color: updates.color || "#7EAB51",
        };
        return {
          ...prev,
          metrics: [...prev.metrics, { ...newMetric, ...updates }],
        };
      }
    });
  };

  const handleHexInputChange = (metricId: string, rawValue: string) => {
    const sanitized = rawValue.replace(/[^0-9a-f]/gi, "").slice(0, 6);
    if (!sanitized) return;
    updateMetric(metricId, { color: `#${sanitized.toUpperCase()}` });
  };

  // Ensure all selected metrics exist in previewData.metrics
  // Only add missing metrics, never overwrite existing ones
  useEffect(() => {
    setPreviewData((prev) => {
      const existingMetricIds = prev.metrics.map((m) => m.id);
      const missingMetricIds = selectedMetricIds.filter((id) => !existingMetricIds.includes(id));
      
      if (missingMetricIds.length === 0) {
        return prev; // No changes needed
      }
      
      // Add missing metrics with default values (only add, never modify existing)
      // Use labels from defaultMetrics to ensure correct labels
      const newMetrics = missingMetricIds.map((id) => {
        // Find the metric in defaultMetrics to get the correct label
        const defaultMetric = defaultMetrics.find((m) => m.id === id);
        return {
          id,
          label: defaultMetric?.label || id.charAt(0).toUpperCase() + id.slice(1).replace(/([A-Z])/g, " $1").trim(),
          enabled: true,
          chartType: "line" as const,
          color: "#7EAB51",
        };
      });
      
      return {
        ...prev,
        metrics: [...prev.metrics, ...newMetrics],
      };
    });
  }, [selectedMetricIds]); // Only run when selectedMetricIds changes, not when metrics change

  // Group metrics by category and subcategory
  const groupedMetrics = useMemo(() => {
    const grouped: GroupedMetricsMap = {};
    defaultMetrics.forEach((metric) => {
      if (!grouped[metric.category]) {
        grouped[metric.category] = {};
      }
      const subCat = metric.subCategory || "default";
      if (!grouped[metric.category][subCat]) {
        grouped[metric.category][subCat] = [];
      }
      grouped[metric.category][subCat].push(metric);
    });
    return grouped;
  }, []);

  // Filter metrics based on search
  const filteredGroupedMetrics = useMemo(() => {
    if (!addMetricsSearchQuery.trim()) return groupedMetrics;
    const filtered: GroupedMetricsMap = {};
    Object.entries(groupedMetrics).forEach(([category, subCategories]) => {
      const filteredSubCategories: Record<string, DefaultMetric[]> = {};
      Object.entries(subCategories).forEach(([subCat, metrics]) => {
        const filteredMetrics = metrics.filter(
          (metric) =>
            metric.label.toLowerCase().includes(addMetricsSearchQuery.toLowerCase()) ||
            metric.category.toLowerCase().includes(addMetricsSearchQuery.toLowerCase())
        );
        if (filteredMetrics.length > 0) {
          filteredSubCategories[subCat] = filteredMetrics;
        }
      });
      if (Object.keys(filteredSubCategories).length > 0) {
        filtered[category] = filteredSubCategories;
      }
    });
    return filtered;
  }, [groupedMetrics, addMetricsSearchQuery]);

  const metricCategories = useMemo(
    () => Object.keys(filteredGroupedMetrics),
    [filteredGroupedMetrics]
  );

  // Get available months from financial data
  const getAvailableMonths = useCallback(() => {
    if (!contextFinancialData) return [];

    return Object.keys(contextFinancialData)
      .filter((key) => {
        // Ensure the key has the correct format (monthName-year)
        const parts = key.split("-");
        return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
      })
      .map((key) => {
        const [monthName, year] = key.split("-");

        // Convert month name to month number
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
  }, [contextFinancialData]);

  const availableMonths = useMemo(() => getAvailableMonths(), [getAvailableMonths]);
  const monthIndexLookup = useMemo(() => {
    return availableMonths.reduce((acc, month, index) => {
      acc[month.value] = index;
      return acc;
    }, {} as Record<string, number>);
  }, [availableMonths]);

  const handleCustomDateRangeChange = (
    field: "startMonth" | "endMonth",
    value: string
  ) => {
    const currentRange = previewData.dateRange || {};
    const updatedRange = {
      ...currentRange,
      [field]: value,
    };
    const startIdx =
      updatedRange.startMonth !== undefined
        ? monthIndexLookup[updatedRange.startMonth]
        : undefined;
    const endIdx =
      updatedRange.endMonth !== undefined
        ? monthIndexLookup[updatedRange.endMonth]
        : undefined;

    if (
      startIdx !== undefined &&
      endIdx !== undefined &&
      startIdx > endIdx
    ) {
      if (field === "startMonth") {
        updatedRange.endMonth = value;
      } else {
        updatedRange.startMonth = value;
      }
    }

    updatePreviewData("dateRange", updatedRange);
  };

  // Get available months from financial data
  // Initialize Add Metrics Modal state when it opens
  useEffect(() => {
    if (showAddMetricsModal) {
      setAddMetricsLocalSelected(selectedMetricIds);
      setAddMetricsSearchQuery("");
      setAddMetricsValidationError(null);
      const initialCategories = Object.keys(groupedMetrics);
      setAddMetricsActiveCategory(initialCategories[0] || "");
    }
  }, [showAddMetricsModal, selectedMetricIds, groupedMetrics]);

  useEffect(() => {
    if (!showAddMetricsModal) return;
    if (metricCategories.length === 0) {
      if (addMetricsActiveCategory !== "") {
        setAddMetricsActiveCategory("");
      }
      return;
    }
    if (
      !addMetricsActiveCategory ||
      !metricCategories.includes(addMetricsActiveCategory)
    ) {
      setAddMetricsActiveCategory(metricCategories[0]);
    }
  }, [
    showAddMetricsModal,
    metricCategories,
    addMetricsActiveCategory,
  ]);

  // Add Metrics Modal functions
  const toggleAddMetricsMetric = (metricId: string) => {
    setAddMetricsLocalSelected((prev) =>
      prev.includes(metricId)
        ? prev.filter((id) => id !== metricId)
        : [...prev, metricId]
    );
  };

  const handleAddMetricsDeselectAll = () => {
    setAddMetricsLocalSelected([]);
  };

  const handleAddMetricsDone = () => {
    if (addMetricsLocalSelected.length < MIN_SELECTED_METRICS) {
      setAddMetricsValidationError(
        `Select at least ${MIN_SELECTED_METRICS} metric${MIN_SELECTED_METRICS > 1 ? "s" : ""}.`
      );
      return;
    }
    setSelectedMetricIds(addMetricsLocalSelected);
    // Add new metrics to previewData if they don't exist
    setPreviewData((prev) => {
      const existingMetricIds = prev.metrics.map((m) => m.id);
      const newMetricIds = addMetricsLocalSelected.filter((id) => !existingMetricIds.includes(id));
      
      // Create default config for new metrics - use labels from defaultMetrics
      const newMetrics = newMetricIds.map((id) => {
        // Find the metric in defaultMetrics to get the correct label
        const defaultMetric = defaultMetrics.find((m) => m.id === id);
        return {
          id,
          label: defaultMetric?.label || id.charAt(0).toUpperCase() + id.slice(1).replace(/([A-Z])/g, " $1").trim(),
          enabled: true,
          chartType: "line" as const,
          color: "#7EAB51",
        };
      });
      
      return {
        ...prev,
        metrics: [
          ...prev.metrics.filter((m) => addMetricsLocalSelected.includes(m.id)),
          ...newMetrics,
        ],
      };
    });
    setShowAddMetricsModal(false);
  };

  const renderSidebar = () => {
    if (!editSidebarOpen) return null;

    const renderMetricButton = (metric: DefaultMetric) => {
      const isSelected = addMetricsLocalSelected.includes(metric.id);
      return (
        <button
          type="button"
          key={metric.id}
          onClick={() => toggleAddMetricsMetric(metric.id)}
          className={cn(
            "w-full flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition-colors",
            isSelected
              ? "border-green-200 bg-emerald-50 dark:bg-green-900/30"
              : "border-transparent hover:border-gray-200 dark:hover:border-gray-600"
          )}
        >
          <div>
            <p
              className={cn(
                "text-sm font-medium",
                isSelected
                  ? "text-green-700 dark:text-green-300"
                  : "text-gray-800 dark:text-gray-200"
              )}
            >
              {metric.label}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {metric.subCategory && metric.subCategory !== "default"
                ? metric.subCategory
                : metric.category}
            </p>
          </div>
          {isSelected ? (
            <Check className="h-4 w-4 text-green-600 dark:text-green-400" />
          ) : (
            <span className="text-xs text-gray-500">Add</span>
          )}
        </button>
      );
    };

    const renderMetricGroups = (
      subCategories: Record<string, DefaultMetric[]>
    ) => (
      <div className="space-y-4">
        {Object.entries(subCategories).map(([subCat, metrics]) => (
          <div key={subCat} className="space-y-2">
            {subCat !== "default" && (
              <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                {subCat}
              </div>
            )}
            <div className="space-y-2">
              {metrics.map((metric) => renderMetricButton(metric))}
            </div>
          </div>
        ))}
      </div>
    );

    const sidebarContent = (
      <>
        {/* Backdrop overlay */}
        <div
          className="fixed inset-0 bg-black bg-opacity-25 z-[90]"
          onClick={handleCancelEdit}
          style={{ zIndex: 90 }}
        />

        {/* Right Sidebar */}
        <div
          className="fixed top-0 right-0 h-screen w-full md:w-80 lg:w-96 bg-background shadow-2xl z-[100] flex flex-col border-l border-border"
          onMouseDown={(e) => e.stopPropagation()}
          ref={sidebarPortalRef}
          style={{ zIndex: 100 }}
        >
          {showAddMetricsModal ? (
            <>
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddMetricsModal(false)}
                    className="w-9 h-9 rounded-lg border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-200 flex items-center justify-center hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Add metrics
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddMetricsModal(false)}
                  className="w-8 h-8 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center justify-center transition-colors"
                  aria-label="Close"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="px-6 py-3 border-b border-gray-200 dark:border-gray-700">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    type="text"
                    placeholder="Search for a metric"
                    value={addMetricsSearchQuery}
                    onChange={(e) => setAddMetricsSearchQuery(e.target.value)}
                    className="pl-10 h-11 bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 rounded-lg"
                  />
                </div>
              </div>

              <div className="px-6 py-3 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between text-sm">
                <div className="flex items-center gap-2 text-gray-700 dark:text-gray-200">
                  <div className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-green-900/40 flex items-center justify-center text-xs font-semibold text-green-700 dark:text-green-300">
                    {addMetricsLocalSelected.length}
                  </div>
                  <span>{addMetricsLocalSelected.length} of 6 selected.</span>
                </div>
                <button
                  type="button"
                  onClick={handleAddMetricsDeselectAll}
                  className="text-sm text-green-700 dark:text-green-300 underline underline-offset-2"
                >
                  Deselect all
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-4 space-y-2">
                {metricCategories.length === 0 ? (
                  <div className="text-sm text-gray-500 dark:text-gray-400 text-center py-6">
                    No metrics match your search.
                  </div>
                ) : (
                  metricCategories.map((category) => {
                    const subCategories = filteredGroupedMetrics[category];
                    const isExpanded =
                      addMetricsActiveCategory === category ||
                      (!addMetricsActiveCategory && metricCategories[0] === category);
                    const expanded = isExpanded && subCategories;
                    return (
                      <div
                        key={category}
                        className="border border-transparent hover:border-gray-200 dark:hover:border-gray-700 rounded-xl"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setAddMetricsActiveCategory(
                              addMetricsActiveCategory === category ? "" : category
                            )
                          }
                          className={cn(
                            "w-full flex items-center justify-between px-3 py-3 text-left text-base font-medium transition-colors rounded-xl",
                            isExpanded
                              ? "bg-emerald-50/70 dark:bg-green-900/20 text-green-800 dark:text-green-200"
                              : "text-gray-900 dark:text-white"
                          )}
                        >
                          <span>{category}</span>
                          {isExpanded ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </button>
                        {expanded && (
                          <div className="px-3 pb-4 space-y-4">
                        {renderMetricGroups(subCategories)}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              <div className="border-t border-gray-200 dark:border-gray-700 px-6 py-4 space-y-2">
                {addMetricsValidationError && (
                  <p className="text-sm text-red-600 dark:text-red-400">
                    {addMetricsValidationError}
                  </p>
                )}
                <Button
                  onClick={handleAddMetricsDone}
                  disabled={addMetricsLocalSelected.length < MIN_SELECTED_METRICS}
                  className="w-full h-12 rounded-lg bg-[#4CAF50] hover:bg-[#439947] text-white font-semibold disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  Done
                </Button>
              </div>
            </>
          ) : (
            <>
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Edit component
                </h2>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="w-8 h-8 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center justify-center transition-colors"
                  aria-label="Close"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto px-6 py-4">
            <div className="space-y-6">
              {/* Chart title */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-900 dark:text-white">
                  Chart title
                </Label>
                <Input
                  value={previewData.title}
                  onChange={(e) => updatePreviewData("title", e.target.value)}
                  placeholder="Revenue this financial year"
                  className="h-10 bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600"
                />
              </div>

              {/* Series */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium text-gray-900 dark:text-white">
                    Series
                  </Label>
                  <span className="text-xs text-gray-600 dark:text-gray-400">
                    {selectedMetricIds.length} of 6 selected
                  </span>
                </div>

                {/* Series items - show selected metrics */}
                {selectedMetricIds.map((metricId) => {
                  // Find the metric in defaultMetrics to get the correct label
                  const defaultMetric = defaultMetrics.find((m) => m.id === metricId);
                  const metric = previewData.metrics.find((m) => m.id === metricId) || {
                    id: metricId,
                    label: defaultMetric?.label || metricId.charAt(0).toUpperCase() + metricId.slice(1).replace(/([A-Z])/g, " $1").trim(),
                    color: "#7EAB51",
                    chartType: "line" as const,
                  };
                  
                  // Get the icon for the chart type
                  const ChartTypeIcon = chartTypeOptions.find(opt => opt.value === metric.chartType)?.icon || LineChart;
                  
                  return (
                    <div
                      key={metricId}
                      className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800"
                    >
                      <div className="flex items-center gap-3 flex-1">
                        {/* Color picker */}
                        <Popover>
                          <PopoverTrigger asChild>
                            <button
                              type="button"
                              className="w-4 h-4 rounded border border-gray-200 dark:border-gray-600 flex items-center justify-center"
                              style={{
                                backgroundColor: metric.color || "#7EAB51",
                              }}
                              aria-label="Choose series color"
                            />
                          </PopoverTrigger>
                          <PopoverContent className="w-64 p-4 space-y-4 z-[110]" align="start">
                            <div className="grid grid-cols-5 gap-2">
                              {accentPalette.map((color) => (
                                <button
                                  type="button"
                                  key={color}
                                  onClick={() => updateMetric(metric.id, { color })}
                                  className={cn(
                                    "h-7 w-7 rounded-md border transition-transform hover:scale-105",
                                    metric.color === color
                                      ? "border-gray-900 ring-2 ring-green-500"
                                      : "border-gray-200"
                                  )}
                                  style={{ backgroundColor: color }}
                                />
                              ))}
                            </div>
                            <div className="grid grid-cols-5 gap-2">
                              {verdantPalette.map((color) => (
                                <button
                                  type="button"
                                  key={color}
                                  onClick={() => updateMetric(metric.id, { color })}
                                  className={cn(
                                    "h-7 w-7 rounded-md border transition-transform hover:scale-105",
                                    metric.color === color
                                      ? "border-gray-900 ring-2 ring-green-500"
                                      : "border-gray-200"
                                  )}
                                  style={{ backgroundColor: color }}
                                />
                              ))}
                            </div>
                            <div className="space-y-2">
                              <Label className="text-xs font-semibold text-gray-500 uppercase">
                                Hex
                              </Label>
                              <div className="flex items-center gap-2">
                                <span className="text-sm text-gray-500">#</span>
                                <Input
                                  value={(metric.color || "#7EAB51").replace("#", "").toUpperCase()}
                                  onChange={(e) => handleHexInputChange(metric.id, e.target.value)}
                                  className="h-10 bg-white border-gray-300"
                                />
                              </div>
                            </div>
                            <div className="flex items-center justify-between">
                              <button
                                type="button"
                                className="text-sm text-green-600 hover:text-green-700 underline underline-offset-2"
                                onClick={() => colorPickerRefs.current[metric.id]?.click()}
                              >
                                More colors
                              </button>
                              <input
                                type="color"
                                ref={(node) => {
                                  colorPickerRefs.current[metric.id] = node;
                                }}
                                className="hidden"
                                value={metric.color || "#7EAB51"}
                                onChange={(e) => updateMetric(metric.id, { color: e.target.value })}
                              />
                            </div>
                          </PopoverContent>
                        </Popover>
                        
                        {/* Chart type icon */}
                        <ChartTypeIcon className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                        
                        {/* Metric label */}
                        <span className="text-sm font-medium text-gray-900 dark:text-white flex-1">
                          {metric.label}
                        </span>
                        
                        {/* Chart type selector */}
                        <Select
                          value={metric.chartType}
                          onValueChange={(value) =>
                            updateMetric(metric.id, {
                              chartType: value as "line" | "bar" | "area",
                            })
                          }
                        >
                          <SelectTrigger className="h-8 w-24 text-xs border-gray-300 dark:border-gray-600">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="z-[110]">
                            {chartTypeOptions.map((option) => {
                              const IconComponent = option.icon;
                              return (
                                <SelectItem key={option.value} value={option.value}>
                                  <div className="flex items-center gap-2">
                                    <IconComponent className="w-3 h-3" />
                                    <span>{option.label}</span>
                                  </div>
                                </SelectItem>
                              );
                            })}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      {/* Three dots menu */}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            className="h-8 w-8 flex items-center justify-center rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                            aria-label="More options"
                          >
                            <MoreVertical className="h-4 w-4 text-gray-400" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="z-[110]">
                          <DropdownMenuItem
                            onClick={() => {
                                if (selectedMetricIds.length <= MIN_SELECTED_METRICS) {
                                  toast({
                                    variant: "destructive",
                                    title: "At least one series is required",
                                    description: "Add another series before removing this one.",
                                  });
                                  return;
                                }
                                setSelectedMetricIds((prev) =>
                                  prev.filter((id) => id !== metricId)
                                );
                                // Also update previewData to remove the metric
                                setPreviewData((prev) => ({
                                  ...prev,
                                  metrics: prev.metrics.filter((m) => m.id !== metricId),
                                }));
                            }}
                            className="text-red-600 focus:text-red-600"
                          >
                            Remove
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  );
                })}

                {/* Add or remove variables link */}
                <button
                  type="button"
                  onClick={() => setShowAddMetricsModal(true)}
                  className="text-sm font-medium text-green-600 dark:text-green-500 underline underline-offset-2 border border-dashed border-green-300 dark:border-green-700 rounded-md px-3 py-2 w-full text-left hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors"
                >
                  Add or remove variables
                </button>
              </div>

              {/* Frequency of results */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-900 dark:text-white">
                  Frequency of results
                </Label>
                <Select
                  value={previewData.frequency}
                  onValueChange={(value) => updatePreviewData("frequency", value)}
                >
                  <SelectTrigger className="h-10 bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600">
                    <SelectValue>
                      {previewData.frequency === "month" ? "Month" : 
                       previewData.frequency === "quarter" ? "Quarter" : 
                       previewData.frequency === "year" ? "Year" : "Month"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="z-[110]">
                    <SelectItem value="month">Month</SelectItem>
                    <SelectItem value="quarter">Quarter</SelectItem>
                    <SelectItem value="year">Year</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Date range */}
              <div className="space-y-2">
                <div className="flex items-center gap-1">
                  <Label className="text-sm font-medium text-gray-900 dark:text-white">
                    Date range
                  </Label>
                  <HelpCircle className="h-4 w-4 text-gray-400" />
                </div>
                <Select
                  value={previewData.dateRangeType || "currentFinancialYear"}
                  onValueChange={(value) => updatePreviewData("dateRangeType", value)}
                >
                  <SelectTrigger className="h-10 bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600">
                    <SelectValue>
                      {previewData.dateRangeType === "currentFinancialYear"
                        ? `Current financial year • ${previewData.financialYear}`
                        : previewData.dateRangeType === "calendarYear"
                        ? `Calendar Year • ${previewData.financialYear}`
                        : previewData.dateRangeType === "allTime"
                        ? "All time"
                        : "Custom"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="z-[110]">
                    <SelectItem value="currentFinancialYear">
                      <div className="flex items-center justify-between w-full">
                        <span>Financial Year</span>
                        <ChevronRight className="h-4 w-4" />
                      </div>
                    </SelectItem>
                    <SelectItem value="calendarYear">
                      <div className="flex items-center justify-between w-full">
                        <span>Calendar Year</span>
                        <ChevronRight className="h-4 w-4" />
                      </div>
                    </SelectItem>
                    <SelectItem value="allTime">All time</SelectItem>
                    <SelectItem value="custom">Custom</SelectItem>
                  </SelectContent>
                </Select>
                {previewData.dateRangeType === "custom" && (
                  <div className="mt-4 space-y-3 rounded-lg border border-dashed border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-900/20 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                      Custom date range
                    </p>
                    <div className="grid grid-cols-1 gap-3">
                      <div>
                        <Label className="text-xs text-gray-500 dark:text-gray-400">
                          Start month
                        </Label>
                        <Select
                          disabled={availableMonths.length === 0}
                          value={
                            previewData.dateRange?.startMonth ||
                            availableMonths[0]?.value ||
                            ""
                          }
                          onValueChange={(value) =>
                            handleCustomDateRangeChange("startMonth", value)
                          }
                        >
                          <SelectTrigger className="mt-1 h-10 bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600">
                            <SelectValue placeholder="Select start month" />
                          </SelectTrigger>
                          <SelectContent className="z-[110] max-h-64">
                            {availableMonths.length === 0 ? (
                              <SelectItem value="" disabled>
                                No data available
                              </SelectItem>
                            ) : (
                              availableMonths.map((month) => (
                                <SelectItem key={month.value} value={month.value}>
                                  {month.label}
                                </SelectItem>
                              ))
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-xs text-gray-500 dark:text-gray-400">
                          End month
                        </Label>
                        <Select
                          disabled={availableMonths.length === 0}
                          value={
                            previewData.dateRange?.endMonth ||
                            availableMonths[availableMonths.length - 1]?.value ||
                            ""
                          }
                          onValueChange={(value) =>
                            handleCustomDateRangeChange("endMonth", value)
                          }
                        >
                          <SelectTrigger className="mt-1 h-10 bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600">
                            <SelectValue placeholder="Select end month" />
                          </SelectTrigger>
                          <SelectContent className="z-[110] max-h-64">
                            {availableMonths.length === 0 ? (
                              <SelectItem value="" disabled>
                                No data available
                              </SelectItem>
                            ) : (
                              availableMonths.map((month) => (
                                <SelectItem key={month.value} value={month.value}>
                                  {month.label}
                                </SelectItem>
                              ))
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      The chart will include results only between these months.
                    </p>
                  </div>
                )}
              </div>

              {/* Options */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-900 dark:text-white">
                  Options
                </Label>
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={previewData.highlightCurrentPeriod ?? true}
                      onChange={(e) => updatePreviewData("highlightCurrentPeriod", e.target.checked)}
                      className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                    />
                    <Label className="text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
                      Highlight the current period
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={previewData.trimPeriodsWithoutResults ?? false}
                      onChange={(e) => updatePreviewData("trimPeriodsWithoutResults", e.target.checked)}
                      className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                    />
                    <Label className="text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
                      Trim periods without results
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={previewData.stackResults ?? false}
                      onChange={(e) => updatePreviewData("stackResults", e.target.checked)}
                      className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                    />
                    <Label className="text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
                      Stack results
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={previewData.alwaysShowZero ?? false}
                      onChange={(e) => updatePreviewData("alwaysShowZero", e.target.checked)}
                      className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                    />
                    <Label className="text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
                      Always show zero on the vertical axes
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={previewData.showGrid ?? true}
                      onChange={(e) => updatePreviewData("showGrid", e.target.checked)}
                      className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                    />
                    <Label className="text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
                      Show grid
                    </Label>
                  </div>
                </div>
              </div>
            </div>
          </div>

              {/* Footer */}
              <div className="border-t border-gray-200 dark:border-gray-700 px-6 py-4 flex gap-3">
                <Button
                  onClick={handleSaveEdit}
                  className="flex-1 h-10 bg-green-600 hover:bg-green-700 text-white font-medium"
                >
                  Save changes
                </Button>
                <Button
                  variant="outline"
                  onClick={handleCancelEdit}
                  className="flex-1 h-10 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  Cancel
                </Button>
              </div>
            </>
          )}
        </div>
      </>
    );

    return createPortal(sidebarContent, document.body);
  };

  // Convert current chart config for preview with individual metric settings
  // Include frequency explicitly in dependencies to ensure it updates
  const getPreviewChartConfig = useMemo(() => {
    const enabledMetrics = previewData.metrics.filter((m) => selectedMetricIds.includes(m.id));
    return {
      metricsToShow: selectedMetricIds,
      showLegend: previewData.showLegend,
      showGrid: previewData.showGrid,
      showSummary: previewData.showSummary,
      dateRange: previewData.dateRange,
      dateRangeType: previewData.dateRangeType,
      financialYear: previewData.financialYear,
      frequency: previewData.frequency, // This is the key - must update when frequency changes
      highlightCurrentPeriod: previewData.highlightCurrentPeriod,
      trimPeriodsWithoutResults: previewData.trimPeriodsWithoutResults,
      stackResults: previewData.stackResults,
      alwaysShowZero: previewData.alwaysShowZero,
      // Pass individual metric configurations
      metricsConfig: enabledMetrics.reduce((acc, metric) => {
        acc[metric.id] = {
          chartType: metric.chartType,
          color: metric.color,
          label: metric.label, // Include label in metricsConfig
        };
        return acc;
      }, {} as Record<string, { chartType: string; color: string; label?: string }>),
      // For compatibility, use the first enabled metric's settings as default
      chartType: enabledMetrics[0]?.chartType || "line",
      chartColor: enabledMetrics[0]?.color || "#3b82f6",
    };
  }, [previewData, selectedMetricIds]);

  // ===== STANDALONE MODE LOGIC =====
  // Get color based on metric for standalone mode
  const getMetricColor = (metricId: string) => {
    switch (metricId) {
      case "revenue":
        return "#3b82f6"; // blue
      case "grossProfit":
        return "#10b981"; // green
      case "operatingProfit":
        return "#059669"; // emerald
      case "netProfit":
        return "#16a34a"; // green-600
      case "expenses":
        return "#ef4444"; // red
      default:
        return "#3b82f6"; // blue
    }
  };

  // Extract metric value from financial data for standalone mode
  const extractMetricValue = (data: any[], metricId: string): number => {
    if (!data || !Array.isArray(data)) return 0;

    switch (metricId) {
      case "revenue":
        return data
          .filter((item) => item.account_type === "Income")
          .reduce(
            (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
            0
          );

      case "grossProfit":
        const revenue = extractMetricValue(data, "revenue");
        const cogs = data
          .filter((item) => item.account_type === "COGS")
          .reduce(
            (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
            0
          );
        return revenue - cogs;

      case "netProfit":
        const totalRevenue = extractMetricValue(data, "revenue");
        const totalCogs = data
          .filter((item) => item.account_type === "COGS")
          .reduce(
            (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
            0
          );
        const expenses = data
          .filter((item) => item.account_type === "Expense")
          .reduce(
            (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
            0
          );
        return totalRevenue - totalCogs - expenses;

      default:
        return 0;
    }
  };

  // Generate metric data for standalone mode
  const generateStandaloneMetricData = (metricId: string) => {
    if (!financialData) {
      return {
        id: metricId,
        label:
          metricId === "revenue"
            ? "Revenue"
            : metricId === "grossProfit"
            ? "Gross Profit"
            : "Net Profit",
        chartType: (standaloneChartConfig?.metricsConfig?.[metricId]
          ?.chartType ||
          standaloneChartConfig?.chartType ||
          "line") as "line" | "bar" | "area",
        data: [],
        color:
          standaloneChartConfig?.metricsConfig?.[metricId]?.color ||
          standaloneChartConfig?.chartColor ||
          getMetricColor(metricId),
        currencyCode: "USD",
      };
    }

    // Get all available periods and sort them chronologically
    const availablePeriods = Object.keys(financialData)
      .filter((key) => {
        const parts = key.split("-");
        return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
      })
      .map((key) => {
        const [monthName, year] = key.split("-");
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
        const monthIndex = monthNames.indexOf(monthName.toLowerCase());

        if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
          return null;
        }

        const monthNumber = monthIndex + 1;
        const yearNumber = parseInt(year);
        const date = new Date(yearNumber, monthIndex);

        return { key, monthNumber, yearNumber, date };
      })
      .filter((item) => item !== null)
      .sort((a, b) => a!.date.getTime() - b!.date.getTime());

    // Generate data points for each period
    const dataPoints = availablePeriods
      .map((period) => {
        if (!period) return null;

        const periodData = financialData[period.key];
        const value = extractMetricValue(periodData, metricId);

        return {
          date: period.date.toISOString(),
          value: value,
          month: period.monthNumber,
          year: period.yearNumber,
          shortDate: `${period.date.toLocaleDateString("en-US", {
            month: "short",
            year: "numeric",
          })}`,
          isYearly: false,
        };
      })
      .filter((point) => point !== null);

    return {
      id: metricId,
      label:
        metricId === "revenue"
          ? "Revenue"
          : metricId === "grossProfit"
          ? "Gross Profit"
          : "Net Profit",
      chartType: (standaloneChartConfig?.metricsConfig?.[metricId]?.chartType ||
        standaloneChartConfig?.chartType ||
        "line") as "line" | "bar" | "area",
      data: dataPoints,
      color:
        standaloneChartConfig?.metricsConfig?.[metricId]?.color ||
        standaloneChartConfig?.chartColor ||
        getMetricColor(metricId),
      currencyCode: "USD",
    };
  };

  // Standalone chart data
  const standaloneChartData = useMemo(() => {
    if (mode !== "standalone") return [];
    const metricsToShow = standaloneChartConfig?.metricsToShow || [
      "revenue",
      "grossProfit",
      "netProfit",
    ];
    return metricsToShow.map((metricId) =>
      generateStandaloneMetricData(metricId)
    );
  }, [mode, financialData, standaloneChartConfig]);

  // Calculate summary statistics for standalone mode
  const standaloneSummaryStats = useMemo(() => {
    if (
      mode !== "standalone" ||
      !standaloneChartData.length ||
      !standaloneChartData[0].data.length
    )
      return null;

    const allValues = standaloneChartData[0].data.map(
      (point: any) => point.value
    );
    const total = allValues.reduce((sum: number, val: number) => sum + val, 0);
    const average = total / allValues.length;
    const max = Math.max(...allValues);
    const min = Math.min(...allValues);

    const firstValue = allValues[0];
    const lastValue = allValues[allValues.length - 1];
    const growthRate =
      firstValue > 0 ? ((lastValue - firstValue) / firstValue) * 100 : 0;

    return {
      total: formatCurrency(total),
      average: formatCurrency(average),
      max: formatCurrency(max),
      min: formatCurrency(min),
      growthRate: growthRate.toFixed(1),
      periods: allValues.length,
    };
  }, [mode, standaloneChartData]);

  // Render standalone mode - use RevenueChartSection for consistent UI
  if (mode === "standalone") {
    if (!financialData) {
      return (
        <>
          <div className="h-full flex items-center justify-center p-6">
            <p className="text-muted-foreground">No financial data available</p>
          </div>
          {renderSidebar()}
        </>
      );
    }

    return (
      <>
        <div className="bg-white dark:bg-gray-900 rounded-lg shadow h-full p-5">
          <RevenueChartSection
            key={`revenue-chart-standalone-${editSidebarOpen && block ? previewData.frequency : (standaloneChartConfig as any)?.frequency || 'month'}`}
            mode="standalone"
            data={financialData}
            frequencyOverride={
              editSidebarOpen && block
                ? (previewData.frequency as "month" | "quarter" | "year")
                : ((standaloneChartConfig as any)?.frequency as
                    | "month"
                    | "quarter"
                    | "year"
                    | undefined)
            }
            title={
              editSidebarOpen && block
                ? previewData.title
                : standaloneTitle || "Revenue Trends"
            }
            description={
              standaloneDescription ||
              "Revenue performance across the selected time period"
            }
            chartConfig={
              editSidebarOpen && block
                ? getPreviewChartConfig
                : standaloneChartConfig
            }
          />
        </div>
        {renderSidebar()}
      </>
    );
  }

  // Block mode rendering
  return (
    <>
      <div
        className={`@container group relative rounded-lg transition-all border-none ${
          isSelected ? "bg-primary/10" : "border-transparent "
        } ${isDragging ? "opacity-50 transform scale-95" : ""}`}
        onClick={onSelect}
      >
        <div className="flex-1">
          {/* Use preview data when editing, otherwise use block data */}
          <RevenueChartSection
            key={`revenue-chart-${editSidebarOpen ? previewData.frequency : (block?.chartConfig as any)?.frequency || 'month'}`}
            canEdit={canEdit}
            loggedIn={loggedIn}
            reportData={reportData}
            onContentChange={onContentChange}
            selectedPeriod={selectedPeriod}
            frequencyOverride={
              editSidebarOpen
                ? (previewData.frequency as "month" | "quarter" | "year")
                : ((block?.chartConfig as any)?.frequency as
                    | "month"
                    | "quarter"
                    | "year"
                    | undefined)
            }
            chartConfig={
              editSidebarOpen
                ? getPreviewChartConfig
                : {
                    chartType: block?.chartConfig?.chartType,
                    chartColor: block?.chartConfig?.chartColor,
                    showLegend: block?.chartConfig?.showLegend,
                    showGrid: block?.chartConfig?.showGrid,
                    showSummary: block?.chartConfig?.showSummary,
                    metricsToShow: block?.chartConfig?.metricsToShow || [
                      "revenue",
                    ],
                    dateRange: block?.chartConfig?.dateRange,
                    metricsConfig: block?.chartConfig?.metricsConfig, // Include saved individual metric configurations
                    // Include frequency and dateRangeType for chart updates
                    frequency: (block?.chartConfig as any)?.frequency || "month",
                    dateRangeType: (block?.chartConfig as any)?.dateRangeType || "currentFinancialYear",
                    financialYear: (block?.chartConfig as any)?.financialYear || new Date().getFullYear().toString(),
                    highlightCurrentPeriod: (block?.chartConfig as any)?.highlightCurrentPeriod ?? true,
                    trimPeriodsWithoutResults: (block?.chartConfig as any)?.trimPeriodsWithoutResults ?? false,
                    stackResults: (block?.chartConfig as any)?.stackResults ?? false,
                    alwaysShowZero: (block?.chartConfig as any)?.alwaysShowZero ?? false,
                  } as any
            }
            title={editSidebarOpen ? previewData.title : block?.title}
          />
        </div>
      </div>

      {/* Right Sidebar Edit Panel */}
      {renderSidebar()}

    </>
  );
}
