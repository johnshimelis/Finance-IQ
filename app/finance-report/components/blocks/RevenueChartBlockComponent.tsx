import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { RevenueChartBlock } from "../../types/blocks";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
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
  Check,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import RevenueChartSection from "../sections/RevenueChartSection";
import { type SelectedPeriod } from "../../utils/financialDataService";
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
import { format } from "date-fns";
import { useFinanceData } from "../../contexts/FinanceDataContext";
import { Permissions } from "../../types/permissions";
import AddMetricsModal from "../AddMetricsModal";

interface RevenueChartBlockComponentProps {
  permissions: Permissions | null;
  block: RevenueChartBlock;
  onUpdate: (block: RevenueChartBlock) => void;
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
  selectedPeriod: SelectedPeriod;
  isEditSidebarOpen?: boolean;
  onEditSidebarChange?: (isOpen: boolean) => void;
  loggedIn?: boolean;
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
  "#3B7426",
  "#94C35E",
  "#A5CF79",
  "#B8D995",
  "#CBE3B2",
  "#DEEDD0",
];

// Chart type options with icons
const chartTypeOptions = [
  { value: "line", label: "Line", icon: TrendingUp },
  { value: "bar", label: "Bar", icon: BarChart3 },
  { value: "area", label: "Area", icon: AreaChart },
];

export default function RevenueChartBlockComponent({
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
  loggedIn = true,
}: RevenueChartBlockComponentProps) {
  const pathname = usePathname();
  const isNewReportPage = pathname === "/finance-report/new-report" || pathname?.startsWith("/finance-report/new-report");
  
  const canEdit = permissions?.canEdit;
  const [localEditSidebarOpen, setLocalEditSidebarOpen] = useState(false);
  const [showAddMetricsModal, setShowAddMetricsModal] = useState(false);
  const [selectedMetricIds, setSelectedMetricIds] = useState<string[]>(["revenue"]);
  const colorPickerRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Get financial data context at the top level
  const { financialData: contextFinancialData } = useFinanceData();

  // Initialize with default values - all 3 metrics enabled with different yellowish colors and line charts
  const getDefaultMetrics = () => {
    const metricsToShow = block.chartConfig?.metricsToShow || (isNewReportPage ? ["revenue"] : ["revenue", "grossProfit", "netProfit"]);
    return [
      {
        id: "revenue",
        label: isNewReportPage ? "Revenue" : "Revenue + Rolling average",
        enabled: metricsToShow.includes("revenue"),
        chartType: (block.chartConfig?.metricsConfig?.revenue?.chartType ||
          "line") as "line" | "bar" | "area",
        color:
          block.chartConfig?.metricsConfig?.revenue?.color ||
          (isNewReportPage ? "#7EAB51" : "#3b82f6"),
      },
      {
        id: "grossProfit",
        label: "Gross Profit",
        enabled: metricsToShow.includes("grossProfit"),
        chartType: (block.chartConfig?.metricsConfig?.grossProfit?.chartType ||
          "line") as "line" | "bar" | "area",
        color: block.chartConfig?.metricsConfig?.grossProfit?.color || "#10b981",
      },
      {
        id: "netProfit",
        label: "Net Profit",
        enabled: metricsToShow.includes("netProfit"),
        chartType: (block.chartConfig?.metricsConfig?.netProfit?.chartType ||
          "line") as "line" | "bar" | "area",
        color: block.chartConfig?.metricsConfig?.netProfit?.color || "#16a34a",
      },
    ];
  };

  const [previewData, setPreviewData] = useState(() => {
    // Get chronologically sorted months for proper date range
    const getChronologicalMonths = () => {
      if (!contextFinancialData) return [];

      return Object.keys(contextFinancialData)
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
      title: block.title || (isNewReportPage ? "Revenue this financial year" : "Cumulative Revenue"),
      description: block.description || "Revenue growth trends over time",
      showLegend: block.chartConfig?.showLegend !== false,
      showGrid: block.chartConfig?.showGrid !== false,
      showSummary: block.chartConfig?.showSummary !== false,
      highlightCurrentPeriod: block.chartConfig?.highlightCurrentPeriod ?? true,
      trimPeriodsWithoutResults: block.chartConfig?.trimPeriodsWithoutResults ?? false,
      stackResults: block.chartConfig?.stackResults ?? false,
      alwaysShowZero: block.chartConfig?.alwaysShowZero ?? false,
      showDataLabels: block.chartConfig?.showDataLabels ?? false,
      dateRange: {
        startMonth:
          block.chartConfig?.dateRange?.startMonth ||
          (availableMonths.length > 0 ? availableMonths[0] : ""),
        endMonth:
          block.chartConfig?.dateRange?.endMonth ||
          (availableMonths.length > 0
            ? availableMonths[availableMonths.length - 1]
            : ""),
      },
      dateRangeType: block.chartConfig?.dateRangeType || "currentFinancialYear",
      financialYear: block.chartConfig?.financialYear || new Date().getFullYear().toString(),
      frequency: block.chartConfig?.frequency || "month",
      metrics: getDefaultMetrics(),
    };
  });

  // Use external sidebar state if provided, otherwise use local state
  const editSidebarOpen = onEditSidebarChange
    ? isEditSidebarOpen
    : localEditSidebarOpen;
  const setEditSidebarOpen = onEditSidebarChange
    ? onEditSidebarChange
    : setLocalEditSidebarOpen;

  // Update preview data when block changes or when contextFinancialData changes
  useEffect(() => {
    if (editSidebarOpen) return;
    // Get chronologically sorted months for proper date range
    const getChronologicalMonths = () => {
      if (!contextFinancialData) return [];

      return Object.keys(contextFinancialData)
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
      title: block.title || (isNewReportPage ? "Revenue this financial year" : "Cumulative Revenue"),
      description: block.description || "Revenue growth trends over time",
      showLegend: block.chartConfig?.showLegend !== false,
      showGrid: block.chartConfig?.showGrid !== false,
      showSummary: block.chartConfig?.showSummary !== false,
      highlightCurrentPeriod: block.chartConfig?.highlightCurrentPeriod ?? true,
      trimPeriodsWithoutResults: block.chartConfig?.trimPeriodsWithoutResults ?? false,
      stackResults: block.chartConfig?.stackResults ?? false,
      alwaysShowZero: block.chartConfig?.alwaysShowZero ?? false,
      showDataLabels: block.chartConfig?.showDataLabels ?? false,
      dateRange: {
        startMonth:
          block.chartConfig?.dateRange?.startMonth ||
          (availableMonths.length > 0 ? availableMonths[0] : ""),
        endMonth:
          block.chartConfig?.dateRange?.endMonth ||
          (availableMonths.length > 0
            ? availableMonths[availableMonths.length - 1]
            : ""),
      },
      dateRangeType: block.chartConfig?.dateRangeType || "currentFinancialYear",
      financialYear: block.chartConfig?.financialYear || new Date().getFullYear().toString(),
      frequency: block.chartConfig?.frequency || "month",
      metrics: getDefaultMetrics(),
    });
  }, [block, contextFinancialData, editSidebarOpen, isNewReportPage]);
  
  // Sync selectedMetricIds with block config when it changes
  useEffect(() => {
    if (block.chartConfig?.metricsToShow && block.chartConfig.metricsToShow.length > 0) {
      setSelectedMetricIds(block.chartConfig.metricsToShow);
    }
  }, [block.chartConfig?.metricsToShow]);

  const handleSaveEdit = () => {
    // For new-report page, use selectedMetricIds; otherwise use enabled metrics
    const enabledMetrics = isNewReportPage
      ? selectedMetricIds
      : previewData.metrics
          .filter((m) => m.enabled)
          .map((m) => m.id);
    
    // Build metricsConfig from previewData metrics that are enabled/selected
    const metricsConfig = previewData.metrics
      .filter((m) => enabledMetrics.includes(m.id))
      .reduce((acc, metric) => {
        acc[metric.id] = {
          chartType: metric.chartType,
          color: metric.color,
        };
        return acc;
      }, {} as Record<string, { chartType: "line" | "bar" | "area"; color: string }>);

    const updatedBlock: RevenueChartBlock = {
      ...block,
      title: previewData.title,
      description: previewData.description,
      chartConfig: {
        ...block.chartConfig,
        chartType: previewData.metrics[0]?.chartType || "line",
        showLegend: previewData.showLegend,
        showGrid: previewData.showGrid,
        showSummary: previewData.showSummary,
        highlightCurrentPeriod: previewData.highlightCurrentPeriod,
        trimPeriodsWithoutResults: previewData.trimPeriodsWithoutResults,
        stackResults: previewData.stackResults,
        alwaysShowZero: previewData.alwaysShowZero,
        showDataLabels: previewData.showDataLabels,
        metricsToShow: enabledMetrics,
        dateRange: previewData.dateRange,
        dateRangeType: previewData.dateRangeType,
        financialYear: previewData.financialYear,
        frequency: previewData.frequency,
        metricsConfig: metricsConfig,
      },
    };
    onUpdate(updatedBlock);
    setEditSidebarOpen(false);
  };

  const handleCancelEdit = () => {
    // Reset preview data to current block values
    const getChronologicalMonths = () => {
      if (!contextFinancialData) return [];
      return Object.keys(contextFinancialData)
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
          if (monthIndex === -1 || !year || isNaN(parseInt(year))) return null;
          const date = new Date(parseInt(year), monthIndex);
          return { key, date };
        })
        .filter((item) => item !== null)
        .sort((a, b) => a!.date.getTime() - b!.date.getTime())
        .map((item) => item!.key);
    };
    const availableMonths = getChronologicalMonths();
    
    setPreviewData({
      title: block.title || (isNewReportPage ? "Revenue this financial year" : "Cumulative Revenue"),
      description: block.description || "Revenue growth trends over time",
      showLegend: block.chartConfig?.showLegend !== false,
      showGrid: block.chartConfig?.showGrid !== false,
      showSummary: block.chartConfig?.showSummary !== false,
      highlightCurrentPeriod: block.chartConfig?.highlightCurrentPeriod ?? true,
      trimPeriodsWithoutResults: block.chartConfig?.trimPeriodsWithoutResults ?? false,
      stackResults: block.chartConfig?.stackResults ?? false,
      alwaysShowZero: block.chartConfig?.alwaysShowZero ?? false,
      showDataLabels: block.chartConfig?.showDataLabels ?? false,
      dateRange: {
        startMonth: block.chartConfig?.dateRange?.startMonth || (availableMonths.length > 0 ? availableMonths[0] : ""),
        endMonth: block.chartConfig?.dateRange?.endMonth || (availableMonths.length > 0 ? availableMonths[availableMonths.length - 1] : ""),
      },
      dateRangeType: block.chartConfig?.dateRangeType || "currentFinancialYear",
      financialYear: block.chartConfig?.financialYear || new Date().getFullYear().toString(),
      frequency: block.chartConfig?.frequency || "month",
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
    setPreviewData((prev) => ({
      ...prev,
      metrics: prev.metrics.map((metric) =>
        metric.id === metricId ? { ...metric, ...updates } : metric
      ),
    }));
  };

  const handleHexInputChange = (metricId: string, rawValue: string) => {
    const sanitized = rawValue.replace(/[^0-9a-f]/gi, "").slice(0, 6);
    if (!sanitized) return;
    updateMetric(metricId, { color: `#${sanitized.toUpperCase()}` });
  };

  // Get available months from financial data
  const getAvailableMonths = () => {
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
  };

  const renderSidebar = () => {
    if (!editSidebarOpen) return null;

    // New design for new-report page
    if (isNewReportPage) {
      return createPortal(
        <>
          {/* Backdrop overlay */}
          <div
            className="fixed inset-0 bg-black/50 z-40"
            onClick={handleCancelEdit}
          />

          {/* Modal/Drawer */}
          <div
            className="fixed top-0 right-0 h-full w-[420px] bg-white dark:bg-gray-800 shadow-2xl z-50 flex flex-col"
            onMouseDown={(e) => e.stopPropagation()}
          >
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
                    const metric = previewData.metrics.find((m) => m.id === metricId) || {
                      id: metricId,
                      label: metricId === "revenue" ? "Revenue" : metricId.charAt(0).toUpperCase() + metricId.slice(1),
                      color: "#7EAB51",
                      chartType: "line" as const,
                    };
                    return (
                      <div
                        key={metricId}
                        className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800"
                      >
                        <div className="flex items-center gap-3 flex-1">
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
                            <PopoverContent className="w-64 p-4 space-y-4" align="start">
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
                                  className="text-sm text-green-600 hover:text-green-700 underline-offset-2"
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
                          <LineChart className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                          <span className="text-sm font-medium text-gray-900 dark:text-white">
                            {metric.label}
                          </span>
                        </div>
                        <MoreVertical className="h-4 w-4 text-gray-400" />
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
                    <SelectContent>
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
                    <SelectContent>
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
          </div>

          {/* Add Metrics Modal */}
          <AddMetricsModal
            isOpen={showAddMetricsModal}
            onClose={() => setShowAddMetricsModal(false)}
            selectedMetrics={selectedMetricIds}
            onMetricsChange={(newMetrics) => {
              setSelectedMetricIds(newMetrics);
              // Update previewData metrics to match selected metrics
              const updatedMetrics = previewData.metrics.map((m) => ({
                ...m,
                enabled: newMetrics.includes(m.id),
              }));
              // Add new metrics that aren't in previewData yet
              newMetrics.forEach((metricId) => {
                if (!previewData.metrics.find((m) => m.id === metricId)) {
                  updatedMetrics.push({
                    id: metricId,
                    label: metricId === "revenue" ? "Revenue" : metricId.charAt(0).toUpperCase() + metricId.slice(1),
                    enabled: true,
                    chartType: "line" as const,
                    color: "#7EAB51",
                  });
                }
              });
              setPreviewData((prev) => ({
                ...prev,
                metrics: updatedMetrics,
              }));
            }}
          />
        </>,
        document.body
      );
    }

    // Original design for other pages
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
          <div className="flex items-center justify-between px-6 py-4 border-b border-border">
            <h2 className="text-base font-semibold text-foreground">
              Chart Settings
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCancelEdit}
              onMouseDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
              }}
              className="h-8 w-8 p-0 text-muted-foreground hover:text-muted-foreground hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            <div className="p-6 space-y-8">
              {/* Chart Title */}
              <div className="space-y-3">
                <Label className="text-sm font-medium text-foreground">
                  Title
                </Label>
                <Input
                  value={previewData.title}
                  onChange={(e) => updatePreviewData("title", e.target.value)}
                  placeholder="Chart title"
                  className="h-9 text-sm border-border focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Series */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium text-foreground">
                    Series
                  </Label>
                  <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded">
                    {previewData.metrics.filter((m) => m.enabled).length} of{" "}
                    {previewData.metrics.length} selected
                  </span>
                </div>

                <div className="space-y-4">
                  {previewData.metrics.map((metric) => (
                    <div
                      key={metric.id}
                      className={`p-4 border rounded-lg transition-all ${
                        metric.enabled
                          ? "border-border bg-card"
                          : "border-muted bg-muted/30"
                      }`}
                    >
                      {/* Metric Header */}
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <Popover>
                            <PopoverTrigger asChild>
                              <button
                                className="w-6 h-6 rounded border border-border hover:border-muted-foreground transition-colors"
                                style={{
                                  backgroundColor: metric.enabled
                                    ? metric.color
                                    : "#e5e7eb",
                                }}
                                disabled={!metric.enabled}
                                onMouseDown={(e) => {
                                  e.stopPropagation();
                                  e.preventDefault();
                                }}
                              />
                            </PopoverTrigger>
                            <PopoverContent
                              className="w-40 p-3 bg-popover border border-border shadow-lg"
                              side="right"
                              align="start"
                              sideOffset={10}
                            >
                              <div className="grid grid-cols-4 gap-1.5">
                                {chartColors.map((color) => (
                                  <button
                                    key={color.value}
                                    onClick={() =>
                                      updateMetric(metric.id, {
                                        color: color.value,
                                      })
                                    }
                                    onMouseDown={(e) => {
                                      e.stopPropagation();
                                      e.preventDefault();
                                    }}
                                    className={`w-7 h-7 rounded border transition-all hover:scale-105 ${
                                      metric.color === color.value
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
                          <div>
                            <div className="text-sm font-medium text-foreground">
                              {metric.id === "revenue"
                                ? "Revenue"
                                : metric.id === "grossProfit"
                                ? "Gross Profit"
                                : "Net Profit"}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Revenue metric
                            </div>
                          </div>
                        </div>
                        {/* Custom iOS-style Toggle */}
                        <button
                          onClick={() =>
                            updateMetric(metric.id, {
                              enabled: !metric.enabled,
                            })
                          }
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                          }}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                            metric.enabled
                              ? "bg-green-50 dark:bg-green-900/200"
                              : "bg-gray-400"
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                              metric.enabled ? "translate-x-6" : "translate-x-1"
                            }`}
                          />
                        </button>
                      </div>

                      {/* Chart Type Dropdown - Only show when enabled */}
                      {metric.enabled && (
                        <div className="space-y-3">
                          <div className="flex items-center space-x-3">
                            <Label className="text-xs text-muted-foreground uppercase tracking-wide w-16">
                              Chart Type
                            </Label>
                            <Select
                              value={metric.chartType}
                              onValueChange={(value) =>
                                updateMetric(metric.id, {
                                  chartType: value as "line" | "bar" | "area",
                                })
                              }
                            >
                              <SelectTrigger className="h-8 w-28 text-sm border-border">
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
                        </div>
                      )}
                    </div>
                  ))}
                </div>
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
                      value={previewData.dateRange.startMonth || ""}
                      onValueChange={(value) =>
                        updatePreviewData("dateRange", {
                          ...previewData.dateRange,
                          startMonth: value,
                        })
                      }
                    >
                      <SelectTrigger className="h-9 text-sm border-border bg-background focus:border-primary focus:ring-1 focus:ring-primary">
                        <SelectValue placeholder="Start month" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover border border-border shadow-lg max-h-[200px] overflow-y-auto">
                        <div className="sticky top-0 p-2 bg-popover border-b border-border">
                          <input
                            type="text"
                            placeholder="Search months..."
                            className="w-full px-2 py-1 text-xs border border-input bg-background rounded focus:outline-none focus:border-primary"
                            onChange={(e) => {
                              // Filter logic will be handled by the search
                              const searchTerm = e.target.value.toLowerCase();
                              const items =
                                document.querySelectorAll("[data-month-item]");
                              items.forEach((item) => {
                                const text =
                                  item.textContent?.toLowerCase() || "";
                                if (text.includes(searchTerm)) {
                                  (item as HTMLElement).style.display = "block";
                                } else {
                                  (item as HTMLElement).style.display = "none";
                                }
                              });
                            }}
                          />
                        </div>
                        {getAvailableMonths().map((month) => (
                          <SelectItem
                            key={month!.value}
                            value={month!.value}
                            className="bg-popover hover:bg-accent focus:bg-accent cursor-pointer"
                            data-month-item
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
                      value={previewData.dateRange.endMonth || ""}
                      onValueChange={(value) =>
                        updatePreviewData("dateRange", {
                          ...previewData.dateRange,
                          endMonth: value,
                        })
                      }
                    >
                      <SelectTrigger className="h-9 text-sm border-border bg-background focus:border-primary focus:ring-1 focus:ring-primary">
                        <SelectValue placeholder="End month" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover border border-border shadow-lg max-h-[200px] overflow-y-auto">
                        <div className="sticky top-0 p-2 bg-popover border-b border-border">
                          <input
                            type="text"
                            placeholder="Search months..."
                            className="w-full px-2 py-1 text-xs border border-input bg-background rounded focus:outline-none focus:border-primary"
                            onChange={(e) => {
                              // Filter logic will be handled by the search
                              const searchTerm = e.target.value.toLowerCase();
                              const items = document.querySelectorAll(
                                "[data-month-item-end]"
                              );
                              items.forEach((item) => {
                                const text =
                                  item.textContent?.toLowerCase() || "";
                                if (text.includes(searchTerm)) {
                                  (item as HTMLElement).style.display = "block";
                                } else {
                                  (item as HTMLElement).style.display = "none";
                                }
                              });
                            }}
                          />
                        </div>
                        {getAvailableMonths().map((month) => (
                          <SelectItem
                            key={month!.value}
                            value={month!.value}
                            className="bg-popover hover:bg-accent focus:bg-accent cursor-pointer"
                            data-month-item-end
                          >
                            {month!.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Data range info and quick actions */}
                {getAvailableMonths().length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs text-muted-foreground bg-muted px-3 py-2 rounded">
                      📊 Data available: {getAvailableMonths()[0]!.label} —{" "}
                      {
                        getAvailableMonths()[getAvailableMonths().length - 1]!
                          .label
                      }
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() =>
                          updatePreviewData("dateRange", {
                            startMonth: getAvailableMonths()[0]!.value,
                            endMonth:
                              getAvailableMonths()[
                                getAvailableMonths().length - 1
                              ]!.value,
                          })
                        }
                        onMouseDown={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                        }}
                        className="text-xs px-2 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded hover:bg-blue-100 transition-colors"
                      >
                        Full Range
                      </button>
                      <button
                        onClick={() => {
                          // Get the last 6 months of data, but ensure we don't include future data
                          const currentDate = new Date();
                          const currentYear = currentDate.getFullYear();
                          const currentMonth = currentDate.getMonth(); // 0-based

                          // Filter available months to only include data up to current month/year or earlier
                          const pastMonths = getAvailableMonths().filter(
                            (month) => {
                              const monthDate = new Date(
                                month!.year,
                                month!.month - 1
                              ); // month is 1-based, convert to 0-based
                              const currentDateObj = new Date(
                                currentYear,
                                currentMonth
                              );
                              return monthDate <= currentDateObj;
                            }
                          );

                          // Take the last 6 months from the filtered past data
                          const lastSixMonths = pastMonths.slice(-6);

                          if (lastSixMonths.length > 0) {
                            updatePreviewData("dateRange", {
                              startMonth: lastSixMonths[0]!.value,
                              endMonth:
                                lastSixMonths[lastSixMonths.length - 1]!.value,
                            });
                          }
                        }}
                        onMouseDown={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                        }}
                        className="text-xs px-2 py-1 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 rounded hover:bg-green-100 transition-colors"
                      >
                        Last 6 Months
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="h-px bg-secondary" />

              {/* Chart Options */}
              <div className="space-y-4">
                <Label className="text-sm font-medium text-foreground">
                  Display Options
                </Label>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Legend
                    </span>
                    <button
                      onClick={() =>
                        updatePreviewData("showLegend", !previewData.showLegend)
                      }
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                      }}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                        previewData.showLegend
                          ? "bg-green-50 dark:bg-green-900/200"
                          : "bg-gray-400"
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          previewData.showLegend
                            ? "translate-x-6"
                            : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Grid lines
                    </span>
                    <button
                      onClick={() =>
                        updatePreviewData("showGrid", !previewData.showGrid)
                      }
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                      }}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                        previewData.showGrid
                          ? "bg-green-50 dark:bg-green-900/200"
                          : "bg-gray-400"
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          previewData.showGrid
                            ? "translate-x-6"
                            : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Summary cards
                    </span>
                    <button
                      onClick={() =>
                        updatePreviewData(
                          "showSummary",
                          !previewData.showSummary
                        )
                      }
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                      }}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                        previewData.showSummary
                          ? "bg-green-50 dark:bg-green-900/200"
                          : "bg-gray-400"
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          previewData.showSummary
                            ? "translate-x-6"
                            : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="border-t border-border p-6">
            <div className="flex space-x-3">
              <Button
                onClick={handleSaveEdit}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                }}
                className="flex-1 h-9 bg-green-600 hover:bg-green-700 text-white text-sm font-medium"
              >
                Apply
              </Button>
              <Button
                variant="outline"
                onClick={handleCancelEdit}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                }}
                className="flex-1 h-9 text-sm font-medium border-border text-foreground hover:bg-muted"
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      </>,
      document.body
    );
  };

  const availableMonths = getAvailableMonths();

  // Convert current chart config for preview with individual metric settings
  const getPreviewChartConfig = () => {
    const enabledMetrics = previewData.metrics.filter((m) => m.enabled);
    return {
      metricsToShow: enabledMetrics.map((m) => m.id),
      showLegend: previewData.showLegend,
      showGrid: previewData.showGrid,
      showSummary: previewData.showSummary,
      dateRange: previewData.dateRange,
      frequency: previewData.frequency,
      // Pass individual metric configurations
      metricsConfig: enabledMetrics.reduce((acc, metric) => {
        acc[metric.id] = {
          chartType: metric.chartType,
          color: metric.color,
        };
        return acc;
      }, {} as Record<string, { chartType: string; color: string }>),
      // For compatibility, use the first enabled metric's settings as default
      chartType: enabledMetrics[0]?.chartType || "line",
      chartColor: enabledMetrics[0]?.color || "#3b82f6",
    };
  };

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
            canEdit={canEdit}
            loggedIn={loggedIn}
            reportData={reportData}
            onContentChange={onContentChange}
            selectedPeriod={selectedPeriod}
            frequencyOverride={
              editSidebarOpen
                ? (previewData.frequency as "month" | "quarter" | "year")
                : ((block.chartConfig?.frequency as
                    | "month"
                    | "quarter"
                    | "year"
                    | undefined) ?? undefined)
            }
            chartConfig={
              editSidebarOpen
                ? getPreviewChartConfig()
                : {
                    chartType: block.chartConfig?.chartType,
                    chartColor: block.chartConfig?.chartColor,
                    showLegend: block.chartConfig?.showLegend,
                    showGrid: block.chartConfig?.showGrid,
                    showSummary: block.chartConfig?.showSummary,
                    metricsToShow: block.chartConfig?.metricsToShow || [
                      "revenue",
                      "grossProfit",
                      "netProfit",
                    ],
                    dateRange: block.chartConfig?.dateRange,
                    frequency: block.chartConfig?.frequency || "month",
                    metricsConfig: block.chartConfig?.metricsConfig, // Include saved individual metric configurations
                  }
            }
            title={editSidebarOpen ? previewData.title : block.title}
          />
        </div>
      </div>

      {/* Right Sidebar Edit Panel */}
      {renderSidebar()}
    </>
  );
}
