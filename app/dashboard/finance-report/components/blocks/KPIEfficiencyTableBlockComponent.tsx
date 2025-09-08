import React, { useState, useEffect, useMemo } from "react";
import { KPIEfficiencyTableBlock } from "../../types/blocks";
import { Button } from "@/components/ui/button";
import {
  Trash2,
  GripVertical,
  Edit,
  X,
  Calendar,
  TrendingUp,
  BarChart3,
  AreaChart,
  LineChart,
  Table,
} from "lucide-react";
import {
  type SelectedPeriod,
  getChronologicalMonths,
} from "../../utils/financialDataService";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { format } from "date-fns";
import { useFinanceData } from "../../contexts/FinanceDataContext";
import { calculateEfficiencyMetrics } from "@/app/dashboard/utils/efficiencyUtils";
import { createPortal } from "react-dom";
import { Permissions } from "../../types/permissions";

interface KPIEfficiencyTableBlockComponentProps {
  loggedIn?: boolean;
  permissions: Permissions | null;
  block: KPIEfficiencyTableBlock;
  onUpdate: (block: KPIEfficiencyTableBlock) => void;
  onDelete: (blockId: string) => void;
  isSelected?: boolean;
  onSelect?: () => void;
  onDragStart?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDragEnter?: (e: React.DragEvent) => void;
  onDragLeave?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
  isDragging?: boolean;
  isDropTarget?: boolean;
  isInColumn?: boolean;
  reportData?: any;
  onContentChange?: (field: string, value: string) => void;
  financialData?: any;
  selectedPeriod?: any;
  isEditSidebarOpen?: boolean;
  onEditSidebarChange?: (isOpen: boolean) => void;
}

interface MetricConfig {
  id: string;
  label: string;
  enabled: boolean;
  format: (value: number) => string;
  suffix: string;
  useFormatted?: boolean; // Whether to use pre-formatted value from utility
}

export default function KPIEfficiencyTableBlockComponent({
  permissions,
  loggedIn = true,
  block,
  onUpdate,
  onDelete,
  isSelected = false,
  onSelect,
  onDragStart,
  onDragOver,
  onDragEnter,
  onDragLeave,
  onDrop,
  isDragging = false,
  isDropTarget,
  isInColumn,
  reportData,
  onContentChange,
  financialData,
  selectedPeriod,
  isEditSidebarOpen = false,
  onEditSidebarChange,
}: KPIEfficiencyTableBlockComponentProps) {
  const [localEditSidebarOpen, setLocalEditSidebarOpen] = useState(false);

  // Get financial data context at the top level
  const { financialData: contextFinancialData } = useFinanceData();
  const canEdit = permissions?.canEdit;

  // Get chronologically sorted months using the utility function
  const availableMonths = useMemo(
    () => getChronologicalMonths(contextFinancialData),
    [contextFinancialData]
  );

  // Initialize with default values - efficiency metrics - MOVED TO TOP
  const getDefaultMetrics = () => [
    {
      id: "assetTurnover",
      label: "Asset Turnover",
      enabled: true, // Always enabled by default
      format: (value: number) => value.toFixed(2),
      suffix: "",
      useFormatted: false, // Use raw value with custom formatting
    },
    {
      id: "returnOnEquity",
      label: "Return on Equity",
      enabled: true, // Always enabled by default
      format: (value: number) => value.toFixed(2), // Not used when useFormatted is true
      suffix: "", // Not used when useFormatted is true
      useFormatted: true, // Use pre-formatted value from utility function
    },
  ];

  const [previewData, setPreviewData] = useState(() => ({
    title: block.title || "KPI Efficiency Table",
    description: block.description || "Efficiency metrics and data table",
    dateRange: {
      startMonth:
        block.tableConfig?.dateRange?.startMonth ||
        (availableMonths.length > 0 ? availableMonths[0].key : ""),
      endMonth:
        block.tableConfig?.dateRange?.endMonth ||
        (availableMonths.length > 0
          ? availableMonths[availableMonths.length - 1].key
          : ""),
    },
    frequency: "month",
    metrics: getDefaultMetrics(),
  }));

  // Helper to parse month-year key format
  const parseMonthYearKey = (key: string) => {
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

    return {
      monthName: monthName.charAt(0).toUpperCase() + monthName.slice(1),
      year: parseInt(year),
      date: new Date(parseInt(year), monthIndex),
    };
  };

  // Get data for the selected date range
  const getFilteredData = () => {
    if (!contextFinancialData) return [];

    const startMonth = previewData.dateRange.startMonth;
    const endMonth = previewData.dateRange.endMonth;

    if (!startMonth || !endMonth) return [];

    // Get all month keys and sort them chronologically
    const allMonths = Object.keys(contextFinancialData)
      .filter((key) => {
        const parts = key.split("-");
        return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
      })
      .map((key) => {
        const parsed = parseMonthYearKey(key);
        return parsed ? { key, ...parsed } : null;
      })
      .filter((item) => item !== null)
      .sort((a, b) => a!.date.getTime() - b!.date.getTime());

    // Find start and end indices
    const startIndex = allMonths.findIndex((item) => item!.key === startMonth);
    const endIndex = allMonths.findIndex((item) => item!.key === endMonth);

    if (startIndex === -1 || endIndex === -1) return [];

    // Return the filtered range
    return allMonths.slice(startIndex, endIndex + 1).map((item) => item!);
  };

  // Calculate efficiency metrics for each month in the range
  const tableDataPoints = useMemo(() => {
    const filteredData = getFilteredData();

    return filteredData.map((monthInfo, index) => {
      // Pass raw data directly like KPI dashboard does (no filtering/transformation)
      const currentPeriodData = contextFinancialData?.[monthInfo.key] || [];

      // Get previous month data for comparison (like in KPI dashboard)
      let previousPeriodData: any[] = [];
      if (index > 0) {
        const prevMonthInfo = filteredData[index - 1];
        previousPeriodData = contextFinancialData?.[prevMonthInfo.key] || [];
      }

      // Call with both current and previous data exactly like KPI dashboard
      const metrics = calculateEfficiencyMetrics(
        currentPeriodData,
        previousPeriodData
      );

      return {
        month: monthInfo.monthName,
        year: monthInfo.year,
        period: `${monthInfo.monthName} ${monthInfo.year}`,
        assetTurnover: metrics.assetTurnover || 0,
        returnOnEquity: metrics.returnOnEquity || 0,
        // Store formatted values for display (like KPI dashboard)
        assetTurnoverFormatted: metrics.assetTurnoverFormatted,
        returnOnEquityFormatted: metrics.returnOnEquityFormatted,
      };
    });
  }, [contextFinancialData, previewData.dateRange]);

  // Debug logging for data source decisions
  console.log("KPI Efficiency Table: Data source decision:", {
    isOwner: canEdit,
    hasFinancialData: !!contextFinancialData,
    hasSelectedPeriod: !!selectedPeriod,
    hasSavedTableData: !!block.tableData?.length,
    tableDataPointsLength: tableDataPoints?.length || 0,
  });

  // Data persistence logic - capture table data for persistence
  React.useEffect(() => {
    if (tableDataPoints && tableDataPoints.length > 0) {
      console.log(
        "KPI Efficiency Table: Capturing data for persistence:",
        tableDataPoints.length,
        "data points"
      );

      // Always save the current calculated data
      const updatedBlock = {
        ...block,
        tableData: tableDataPoints,
      };

      // Only update if the data has actually changed
      if (JSON.stringify(block.tableData) !== JSON.stringify(tableDataPoints)) {
        onUpdate(updatedBlock);
      }
    }
  }, [tableDataPoints, block, onUpdate]);

  // Ensure data is saved to the block when it's first created and has no saved data
  React.useEffect(() => {
    if (
      tableDataPoints &&
      tableDataPoints.length > 0 &&
      (!block.tableData || block.tableData.length === 0)
    ) {
      console.log(
        "KPI Efficiency Table: Initializing block with calculated data:",
        tableDataPoints.length,
        "data points"
      );

      const updatedBlock = {
        ...block,
        tableData: tableDataPoints,
      };

      onUpdate(updatedBlock);
    }
  }, [tableDataPoints, block.tableData, block, onUpdate]);

  // Determine which data to render - prioritize saved data over calculated data
  // This ensures shared reports show the correct saved data
  // For owners: shows new period data when available, falls back to saved data
  // For invited users: always shows saved data
  const rowsToRender =
    React.useMemo(() => {
      const isOwner = permissions?.canEdit;
      const hasSavedData = block.tableData && block.tableData.length > 0;
      const hasFinancialData = !!contextFinancialData;

      // For owners: use new data if available, otherwise fall back to saved data
      // For invited users: always use saved data since they don't have financial data access
      if (isOwner && hasFinancialData && tableDataPoints.length > 0) {
        console.log(
          "KPI Efficiency Table: Using calculated data for new period"
        );
        return tableDataPoints;
      } else if (hasSavedData) {
        console.log("KPI Efficiency Table: Using saved data");
        return block.tableData;
      } else {
        console.log("KPI Efficiency Table: No data available");
        return [];
      }
    }, [block.tableData, tableDataPoints, permissions, contextFinancialData]) ||
    [];

  // Use external sidebar state if provided, otherwise use local state
  const editSidebarOpen = onEditSidebarChange
    ? isEditSidebarOpen
    : localEditSidebarOpen;
  const setEditSidebarOpen = onEditSidebarChange
    ? onEditSidebarChange
    : setLocalEditSidebarOpen;

  // Update preview data when block changes
  useEffect(() => {
    if (!block.id) return;

    setPreviewData((prev) => ({
      ...prev,
      title: block.title || "KPI Efficiency Table",
      description: block.description || "Efficiency metrics and data table",
      dateRange: {
        startMonth:
          block.tableConfig?.dateRange?.startMonth ||
          (availableMonths.length > 0 ? availableMonths[0].key : ""),
        endMonth:
          block.tableConfig?.dateRange?.endMonth ||
          (availableMonths.length > 0
            ? availableMonths[availableMonths.length - 1].key
            : ""),
      },
      metrics: getDefaultMetrics(),
    }));
  }, [
    block.id,
    block.title,
    block.description,
    block.tableConfig,
    availableMonths,
  ]);

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditSidebarOpen(true);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(block.id);
  };

  const handleSaveEdit = () => {
    const enabledMetrics = previewData.metrics.filter((m) => m.enabled);

    const updatedBlock: KPIEfficiencyTableBlock = {
      ...block,
      title: previewData.title,
      description: previewData.description,
      tableConfig: {
        metricsToShow: enabledMetrics.map((m) => m.id),
        dateRange: {
          ...previewData.dateRange,
        },
        metricsConfig: {},
      },
    };

    onUpdate(updatedBlock);
    setEditSidebarOpen(false);
  };

  const handleCancelEdit = () => {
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

  const getPreviewTableConfig = () => {
    const enabledMetrics = previewData.metrics.filter((m) => m.enabled);
    return {
      metricsToShow: enabledMetrics.map((m) => m.id),
      dateRange: previewData.dateRange,
      metricsConfig: {},
    };
  };

  // Function to render sidebar outside of any wrapper elements
  const renderSidebar = () => {
    if (!editSidebarOpen) return null;

    return createPortal(
      <>
        {/* Backdrop overlay */}
        <div
          className="fixed inset-0 bg-black bg-opacity-25 z-40"
          onClick={handleCancelEdit}
        />

        {/* Right Sidebar */}
        <div className="fixed top-0 right-0 h-full w-80 bg-card shadow-2xl z-50 flex flex-col border-l border-gray-100">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h2 className="text-base font-semibold text-foreground">
              Table Settings
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCancelEdit}
              className="h-8 w-8 p-0 text-muted-foreground hover:text-muted-foreground hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            <div className="p-6 space-y-8">
              {/* Table Title */}
              <div className="space-y-3">
                <Label className="text-sm font-medium text-foreground">
                  Title
                </Label>
                <Input
                  value={previewData.title}
                  onChange={(e) => updatePreviewData("title", e.target.value)}
                  placeholder="Table title"
                  className="h-9 text-sm border-border focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Metrics */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium text-foreground">
                    Metrics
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
                          ? "border-border bg-white"
                          : "border-gray-100 bg-muted/50"
                      }`}
                    >
                      {/* Metric Header */}
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <div>
                            <div className="text-sm font-medium text-foreground">
                              {metric.label}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Efficiency metric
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
                      <SelectTrigger className="h-9 text-sm border-border bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                        <SelectValue placeholder="Start month" />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-border shadow-lg">
                        {availableMonths.map((month) => (
                          <SelectItem key={month.key} value={month.key}>
                            {month.label}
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
                      <SelectTrigger className="h-9 text-sm border-border bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                        <SelectValue placeholder="End month" />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-border shadow-lg">
                        {availableMonths.map((month) => (
                          <SelectItem key={month.key} value={month.key}>
                            {month.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="border-t border-gray-100 p-6">
            <div className="flex space-x-3">
              <Button
                onClick={handleSaveEdit}
                className="flex-1 h-9 bg-green-600 hover:bg-green-700 text-white text-sm font-medium"
              >
                Apply
              </Button>
              <Button
                variant="outline"
                onClick={handleCancelEdit}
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

  return (
    <>
      <div
        className={`group relative rounded-lg border bg-white transition-all duration-200 ${
          isSelected
            ? "ring-2 ring-blue-500 border-blue-200 dark:border-blue-800"
            : "border-border hover:border-border"
        } ${isDragging ? "opacity-50" : ""}`}
        onClick={onSelect}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnter={onDragEnter}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        draggable
      >
        {/* Header with controls - Matching Profitability style */}
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
              <Table className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-foreground">
                {previewData.title}
              </h3>
              <p className="text-xs text-muted-foreground">
                Efficiency metrics table
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
            {loggedIn && canEdit && (
              <div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleEdit}
                  className="h-8 w-8 p-0 text-blue-500 hover:text-blue-700 hover:bg-blue-50 dark:bg-blue-900/20"
                  title="Edit table settings"
                >
                  <Edit className="w-4 h-4" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleDelete}
                  className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50 dark:bg-red-900/20"
                  title="Delete table"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Table content - directly implemented instead of using KPIEfficiencyTableSection */}
          <div className="space-y-4">
            {/* <div>
              <h3 className="text-lg font-semibold text-foreground">{previewData.title}</h3>
              <p className="text-sm text-muted-foreground">{previewData.description}</p>
            </div> */}

            {/* Table */}
            <div className="overflow-x-auto">
              {rowsToRender.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <Table className="h-12 w-12 mb-2 text-muted-foreground" />
                  <p>No efficiency data available for the selected period</p>
                </div>
              ) : (
                <table className="min-w-full border border-border rounded-lg dark:border-white">
                  <thead className="bg-muted">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider border-b dark:border-white">
                        Period
                      </th>
                      {previewData.metrics
                        .filter((m) => m.enabled)
                        .map((metric) => (
                          <th
                            key={metric.id}
                            className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider border-b dark:border-white"
                          >
                            {metric.label}
                          </th>
                        ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {rowsToRender.map((dataPoint, index) => (
                      <tr key={index} className="hover:bg-muted">
                        <td className="px-4 py-3 text-sm font-medium text-foreground border-b dark:border-white dark:text-white ">
                          {dataPoint.period}
                        </td>
                        {previewData.metrics
                          .filter((m) => m.enabled)
                          .map((metric) => {
                            // Use pre-formatted value if available (like KPI dashboard)
                            let displayValue: string;
                            if (
                              metric.useFormatted &&
                              metric.id === "returnOnEquity"
                            ) {
                              // Use the pre-formatted value from utility function
                              displayValue =
                                (dataPoint as any).returnOnEquityFormatted ||
                                "0.00%";
                            } else if (
                              metric.useFormatted &&
                              metric.id === "assetTurnover"
                            ) {
                              // Use the pre-formatted value from utility function
                              displayValue =
                                (dataPoint as any).assetTurnoverFormatted ||
                                "0.00";
                            } else {
                              // Use custom formatting
                              const value = dataPoint[
                                metric.id as keyof typeof dataPoint
                              ] as number;
                              displayValue =
                                metric.format(value) + metric.suffix;
                            }

                            return (
                              <td
                                key={metric.id}
                                className="px-4 py-3 text-sm text-right border-b dark:border-white"
                              >
                                <span className="font-medium">
                                  {displayValue}
                                </span>
                              </td>
                            );
                          })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Render sidebar using portal */}
      {renderSidebar()}
    </>
  );
}
