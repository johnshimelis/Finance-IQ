import React, { useState, useEffect, useMemo, useRef } from "react";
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
import { format } from "date-fns";
import { useFinanceData } from "@/app/finance-report/contexts/FinanceDataContext";
import { Permissions } from "@/app/components/blocks/types/permissions";
import ChartComponent from "@/components/chart-component";
import { formatCurrency } from "@/lib/utils";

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

// Chart type options with icons
const chartTypeOptions = [
  { value: "line", label: "Line", icon: TrendingUp },
  { value: "bar", label: "Bar", icon: BarChart3 },
  { value: "area", label: "Area", icon: AreaChart },
];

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

  // Get financial data context at the top level
  const { financialData: contextFinancialData } = useFinanceData();

  // Use prop data in standalone mode, context data in block mode
  const financialData =
    mode === "standalone" ? propFinancialData : contextFinancialData;
  // Use the same financialData for date range initialization in both modes
  const dataForDateRange = financialData || contextFinancialData;

  // Track previous sidebar state to detect opening
  const prevSidebarOpen = useRef(false);

  // Initialize with default values - all 3 metrics enabled with section's default colors
  const getDefaultMetrics = () => [
    {
      id: "revenue",
      label: "Revenue + Rolling average",
      enabled: block?.chartConfig?.metricsToShow?.includes("revenue") !== false,
      chartType: (block?.chartConfig?.metricsConfig?.revenue?.chartType ||
        block?.chartConfig?.chartType ||
        "line") as "line" | "bar" | "area",
      color: block?.chartConfig?.metricsConfig?.revenue?.color || "#3b82f6",
    },
    {
      id: "grossProfit",
      label: "Target Projection",
      enabled:
        block?.chartConfig?.metricsToShow?.includes("grossProfit") !== false,
      chartType: (block?.chartConfig?.metricsConfig?.grossProfit?.chartType ||
        block?.chartConfig?.chartType ||
        "line") as "line" | "bar" | "area",
      color: block?.chartConfig?.metricsConfig?.grossProfit?.color || "#10b981",
    },
    {
      id: "netProfit",
      label: "Last Year",
      enabled:
        block?.chartConfig?.metricsToShow?.includes("netProfit") !== false,
      chartType: (block?.chartConfig?.metricsConfig?.netProfit?.chartType ||
        block?.chartConfig?.chartType ||
        "line") as "line" | "bar" | "area",
      color: block?.chartConfig?.metricsConfig?.netProfit?.color || "#16a34a",
    },
  ];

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
      frequency: "month",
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
        frequency: "month",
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

    const enabledMetrics = previewData.metrics
      .filter((m) => m.enabled)
      .map((m) => m.id);
    const metricsConfig = previewData.metrics.reduce((acc, metric) => {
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
        metricsToShow: enabledMetrics,
        dateRange: previewData.dateRange,
        metricsConfig: metricsConfig,
      },
    };
    onUpdate(updatedBlock);
    setEditSidebarOpen(false);
  };

  const handleCancelEdit = () => {
    // Reset preview data to current block values
    setPreviewData({
      title: block?.title || "Cumulative Revenue",
      description: block?.description || "Revenue growth trends over time",
      showLegend: block?.chartConfig?.showLegend !== false,
      showGrid: block?.chartConfig?.showGrid !== false,
      showSummary: block?.chartConfig?.showSummary !== false,
      dateRange: {
        startMonth: block?.chartConfig?.dateRange?.startMonth || "",
        endMonth: block?.chartConfig?.dateRange?.endMonth || "",
      },
      frequency: "month",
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

    const sidebarContent = (
      <>
        {/* Backdrop overlay */}
        <div
          className="fixed inset-0 bg-black bg-opacity-25 z-40"
          onClick={handleCancelEdit}
        />

        {/* Right Sidebar */}
        <div
          className="fixed top-0 right-0 h-full w-full md:w-80 lg:w-96 bg-background shadow-2xl z-50 flex flex-col border-l border-border"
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
      </>
    );

    return createPortal(sidebarContent, document.body);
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
            mode="standalone"
            data={financialData}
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
                ? getPreviewChartConfig()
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
            canEdit={canEdit}
            loggedIn={loggedIn}
            reportData={reportData}
            onContentChange={onContentChange}
            selectedPeriod={selectedPeriod}
            chartConfig={
              editSidebarOpen
                ? getPreviewChartConfig()
                : {
                    chartType: block?.chartConfig?.chartType,
                    chartColor: block?.chartConfig?.chartColor,
                    showLegend: block?.chartConfig?.showLegend,
                    showGrid: block?.chartConfig?.showGrid,
                    showSummary: block?.chartConfig?.showSummary,
                    metricsToShow: block?.chartConfig?.metricsToShow || [
                      "revenue",
                      "grossProfit",
                      "netProfit",
                    ],
                    dateRange: block?.chartConfig?.dateRange,
                    metricsConfig: block?.chartConfig?.metricsConfig, // Include saved individual metric configurations
                  }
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
