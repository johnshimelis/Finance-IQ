"use client";

import React, { useMemo, useState, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn, formatCurrency } from "@/lib/utils";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import {
  KPIConfig,
  ChartDataPoint,
  RevenueMixItem,
  processKPIData,
  processChartData,
  processRevenueMix,
  DimensionType,
  formatValue,
  formatCurrencyValue,
} from "./utils/revenueAnalysisUtils";

interface RevenueAnalysisSectionProps {
  // Title configuration
  title?: string;

  // KPI configuration (array of up to 3-4 KPIs)
  kpis?: KPIConfig[];

  // Chart configuration
  chartConfig?: {
    title?: string;
    type?: "bar" | "line" | "area";
    data?: ChartDataPoint[];
    xAxisLabel?: string;
    yAxisLabel?: string;
    legend?: boolean;
    grid?: boolean;
    colors?: {
      primary?: string;
      secondary?: string;
    };
  };

  // List configuration
  listConfig?: {
    title?: string;
    items?: RevenueMixItem[];
    maxItems?: number;
    highlightFirst?: boolean;
    sortBy?: "value" | "name";
    formatValue?: (value: number) => string;
  };

  // Raw data processing
  rawData?: {
    financialData?: any[];
    periodData?: Record<string, any[]>;
    accountData?: any[];
    currentPeriod?: string;
    previousPeriod?: string;
  };

  // Styling
  className?: string;

  // Callbacks
  onItemClick?: (item: RevenueMixItem) => void;
  onKpiClick?: (kpi: KPIConfig) => void;

  // Edit support
  canEdit?: boolean;
  loggedIn?: boolean;
  onContentChange?: (field: string, value: string) => void;
}

export default function RevenueAnalysisSection({
  title = "Revenue Analysis",
  kpis: providedKpis,
  chartConfig: providedChartConfig,
  listConfig: providedListConfig,
  rawData,
  className,
  onItemClick,
  onKpiClick,
  canEdit,
  loggedIn,
  onContentChange,
}: RevenueAnalysisSectionProps) {
  // State for switching between revenue and budget view
  const [chartView, setChartView] = useState<"revenue" | "budget" | "both">(
    "both"
  );

  // State for dimension filtering
  const [dimensionType, setDimensionType] = useState<DimensionType | null>(
    "accounts"
  );
  const [selectedDimensionValue, setSelectedDimensionValue] = useState<
    string | "all"
  >("all");

  // Get NetSuite instance
  const { selectedInstance } = useNetSuiteInstance();

  // State for dimension values from tables_data API
  const [availableDimensionValues, setAvailableDimensionValues] = useState<
    string[]
  >([]);
  const [loadingDimensionValues, setLoadingDimensionValues] = useState(false);

  // Configuration for display fields based on dimension type
  const dimensionConfigs = {
    accounts: {
      displayField: "accountsearchdisplaynamecopy",
    },
    classes: {
      displayField: "name",
    },
    departments: {
      displayField: "name",
    },
    locations: {
      displayField: "name",
    },
    subsidiaries: {
      displayField: "name",
    },
  };

  // Fetch dimension values from tables_data API
  useEffect(() => {
    if (!selectedInstance?.id || !dimensionType) {
      setAvailableDimensionValues([]);
      return;
    }

    const fetchDimensionValues = async () => {
      setLoadingDimensionValues(true);
      try {
        // Handle demo instance
        if (selectedInstance.id === "demo-instance") {
          const { getDemoData } = await import("@/app/lib/demoDataRegistry");
          const demoData = getDemoData(dimensionType as any);
          const items = Array.isArray(demoData) ? demoData : [];

          // Process demo data similar to API response
          const config = dimensionConfigs[dimensionType];
          const processedItems = items
            .filter((item: any) => item.isinactive !== "T")
            .map((item: any) => {
              const displayName =
                (config && item[config.displayField as keyof typeof item]) ||
                item.name ||
                "Unnamed";
              return displayName;
            });

          // Add -No [Dimension]- options for eligible dimensions
          let itemsWithNoOption = processedItems;
          if (dimensionType === "classes") {
            itemsWithNoOption = ["-No Class-", ...processedItems];
          } else if (dimensionType === "departments") {
            itemsWithNoOption = ["-No Department-", ...processedItems];
          } else if (dimensionType === "locations") {
            itemsWithNoOption = ["-No Location-", ...processedItems];
          }

          setAvailableDimensionValues(itemsWithNoOption);
          setLoadingDimensionValues(false);
          return;
        }

        // Fetch from tables_data API
        const response = await fetch(
          `/api/tables-data?instanceId=${selectedInstance.id}&dataType=${dimensionType}`
        );

        if (!response.ok) {
          throw new Error("Failed to fetch data");
        }

        const result = await response.json();

        if (result.success && result.data) {
          const config = dimensionConfigs[dimensionType];

          // Process API response: filter inactive items and extract display names
          const processedItems = result.data
            .filter((item: any) => item.isinactive !== "T")
            .map((item: any) => {
              const displayName =
                (config && item[config.displayField as keyof typeof item]) ||
                item.name ||
                "Unnamed";
              return displayName;
            });

          // Add -No [Dimension]- options for eligible dimensions
          let itemsWithNoOption = processedItems;
          if (dimensionType === "classes") {
            itemsWithNoOption = ["-No Class-", ...processedItems];
          } else if (dimensionType === "departments") {
            itemsWithNoOption = ["-No Department-", ...processedItems];
          } else if (dimensionType === "locations") {
            itemsWithNoOption = ["-No Location-", ...processedItems];
          }

          setAvailableDimensionValues(itemsWithNoOption);
        } else {
          setAvailableDimensionValues([]);
        }
      } catch (error) {
        console.error(
          `Error fetching ${dimensionType} dimension values:`,
          error
        );
        setAvailableDimensionValues([]);
      } finally {
        setLoadingDimensionValues(false);
      }
    };

    fetchDimensionValues();
  }, [selectedInstance?.id, dimensionType]);

  // Process KPIs from raw data if not provided
  const processedKpis = useMemo(() => {
    if (providedKpis && providedKpis.length > 0) {
      return providedKpis;
    }

    if (rawData) {
      return processKPIData(rawData);
    }

    return [];
  }, [providedKpis, rawData]);

  // Process chart data from raw data if not provided
  // Chart should also respect dimension filters
  const processedChartData = useMemo(() => {
    if (providedChartConfig?.data && providedChartConfig.data.length > 0) {
      return providedChartConfig.data;
    }

    if (rawData) {
      return processChartData(
        rawData,
        6,
        dimensionType,
        selectedDimensionValue !== "all" ? selectedDimensionValue : null
      );
    }

    return [];
  }, [
    providedChartConfig?.data,
    rawData,
    dimensionType,
    selectedDimensionValue,
  ]);

  // Process revenue mix from raw data if not provided
  const processedRevenueMix = useMemo(() => {
    if (providedListConfig?.items && providedListConfig.items.length > 0) {
      // If items are provided and filtering is active, filter them
      if (dimensionType && selectedDimensionValue !== "all") {
        return providedListConfig.items.filter((item) => {
          // This is a simplified filter - in reality we'd need to check the actual dimension field
          return true; // Keep all for now since we don't have dimension info in pre-processed items
        });
      }
      return providedListConfig.items;
    }

    if (rawData) {
      // When showing "all" for a dimension type, don't limit items so user can see everything
      // Otherwise use the configured maxItems
      const maxItems =
        selectedDimensionValue === "all" && dimensionType
          ? undefined // No limit when showing all
          : providedListConfig?.maxItems || 10;
      return processRevenueMix(
        rawData,
        maxItems,
        dimensionType,
        selectedDimensionValue !== "all" ? selectedDimensionValue : null
      );
    }

    return [];
  }, [
    providedListConfig?.items,
    rawData,
    providedListConfig?.maxItems,
    dimensionType,
    selectedDimensionValue,
  ]);

  // Merge chart config with defaults
  const chartConfig = {
    title: providedChartConfig?.title || "Last 6 months vs Budget",
    type: providedChartConfig?.type || "bar",
    data: processedChartData,
    legend: providedChartConfig?.legend !== false,
    grid: providedChartConfig?.grid !== false,
    colors: {
      primary: providedChartConfig?.colors?.primary || "#10b981", // Green for revenue
      secondary: providedChartConfig?.colors?.secondary || "#e5e7eb", // Light gray for budget
    },
  };

  // Merge list config with defaults
  const listConfig = {
    title: providedListConfig?.title || "Revenue Mix - Top 10 Accounts",
    items: processedRevenueMix,
    maxItems: providedListConfig?.maxItems || 10,
    highlightFirst: providedListConfig?.highlightFirst !== false,
    sortBy: providedListConfig?.sortBy || "value",
    formatValue:
      providedListConfig?.formatValue ||
      ((value: number) => formatCurrency(value)),
  };

  // Format Y-axis currency
  const formatYAxisCurrency = (value: number) => {
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`;
    }
    if (value >= 1000) {
      return `$${(value / 1000).toFixed(0)}K`;
    }
    return `$${value.toFixed(0)}`;
  };

  // Custom tooltip for chart
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-popover border border-border rounded-lg p-3 shadow-lg">
          <div className="font-medium text-foreground mb-2">{label}</div>
          {payload.map((entry: any, index: number) => (
            <div
              key={index}
              className="text-sm flex items-center justify-between gap-4 py-1"
            >
              <span className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-muted-foreground">{entry.name}:</span>
              </span>
              <span className="font-medium">{formatCurrency(entry.value)}</span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className={cn("space-y-6", className)}>
      {/* Title */}
      <h2 className="text-xl md:text-2xl font-semibold text-foreground">
        {title}
      </h2>

      {/* KPI Row */}
      {processedKpis.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
          {processedKpis.map((kpi, index) => (
            <div
              key={index}
              className={cn(
                "flex flex-col",
                onKpiClick &&
                  "cursor-pointer hover:opacity-80 transition-opacity"
              )}
              onClick={() => onKpiClick?.(kpi)}
            >
              <div className="text-sm text-muted-foreground mb-1">
                {kpi.label}
              </div>
              <div className="border-t border-border pt-2">
                <div className="text-xl md:text-2xl font-semibold text-foreground">
                  {formatValue(kpi.value, kpi.format)}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Chart and List Container */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bar Chart */}
        {chartConfig.data && chartConfig.data.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-medium text-foreground">
                {chartConfig.title}
              </h3>

              {/* View Toggle */}
              {chartConfig.data.some((d) => d.budget !== undefined) && (
                <div className="flex items-center gap-2 bg-muted rounded-lg p-1">
                  <button
                    onClick={() => setChartView("revenue")}
                    className={cn(
                      "px-3 py-1.5 text-xs font-medium rounded-md transition-colors",
                      chartView === "revenue"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Revenue
                  </button>
                  <button
                    onClick={() => setChartView("budget")}
                    className={cn(
                      "px-3 py-1.5 text-xs font-medium rounded-md transition-colors",
                      chartView === "budget"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Budget
                  </button>
                  <button
                    onClick={() => setChartView("both")}
                    className={cn(
                      "px-3 py-1.5 text-xs font-medium rounded-md transition-colors",
                      chartView === "both"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Both
                  </button>
                </div>
              )}
            </div>

            {/* Legend */}
            {chartConfig.legend && (
              <div className="flex items-center justify-end gap-6 flex-wrap">
                {chartView !== "budget" && (
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded"
                      style={{ backgroundColor: chartConfig.colors.primary }}
                    />
                    <span className="text-xs text-muted-foreground font-medium">
                      Revenue
                    </span>
                  </div>
                )}
                {chartView !== "revenue" && (
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded"
                      style={{ backgroundColor: chartConfig.colors.secondary }}
                    />
                    <span className="text-xs text-muted-foreground font-medium">
                      Budget
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Chart */}
            <div className="bg-white dark:bg-gray-900 rounded-lg border border-border p-4">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartConfig.data}>
                  {chartConfig.grid && (
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  )}
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 12, fill: "#6b7280" }}
                    stroke="#9ca3af"
                  />
                  <YAxis
                    tickFormatter={formatYAxisCurrency}
                    tick={{ fontSize: 12, fill: "#6b7280" }}
                    stroke="#9ca3af"
                  />
                  <Tooltip content={<CustomTooltip />} />
                  {chartView !== "budget" && (
                    <Bar
                      dataKey="revenue"
                      fill={chartConfig.colors.primary}
                      radius={[4, 4, 0, 0]}
                    />
                  )}
                  {chartView !== "revenue" &&
                    chartConfig.data.some((d) => d.budget !== undefined) && (
                      <Bar
                        dataKey="budget"
                        fill={chartConfig.colors.secondary}
                        radius={[4, 4, 0, 0]}
                      />
                    )}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Revenue Mix List */}
        {processedRevenueMix && processedRevenueMix.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <h3 className="text-base font-medium text-foreground">
                  {selectedDimensionValue !== "all" && dimensionType
                    ? `${listConfig.title} - ${selectedDimensionValue}`
                    : dimensionType
                    ? `${listConfig.title} (by ${
                        dimensionType.charAt(0).toUpperCase() +
                        dimensionType.slice(1)
                      })`
                    : listConfig.title}
                </h3>
              </div>

              {/* Dimension Type and Value Selectors */}
              {rawData && (
                <div className="flex items-center gap-2 flex-wrap">
                  {/* Dimension Type Selector */}
                  <div className="flex items-center gap-2">
                    <label className="text-sm text-muted-foreground whitespace-nowrap">
                      Filter by:
                    </label>
                    <Select
                      value={dimensionType || "accounts"}
                      onValueChange={(value) => {
                        setDimensionType(value as DimensionType);
                        setSelectedDimensionValue("all"); // Reset value when type changes
                      }}
                    >
                      <SelectTrigger className="w-[140px] h-8 text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="accounts">Account</SelectItem>
                        <SelectItem value="classes">Class</SelectItem>
                        <SelectItem value="departments">Department</SelectItem>
                        <SelectItem value="locations">Location</SelectItem>
                        <SelectItem value="subsidiaries">Subsidiary</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Dimension Value Selector */}
                  {dimensionType && (
                    <Select
                      value={selectedDimensionValue}
                      onValueChange={(value) =>
                        setSelectedDimensionValue(value)
                      }
                      disabled={loadingDimensionValues}
                    >
                      <SelectTrigger className="w-full max-w-[200px] h-8 text-sm">
                        <SelectValue
                          placeholder={
                            loadingDimensionValues
                              ? "Loading..."
                              : `All ${dimensionType}`
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {!loadingDimensionValues && (
                          <>
                            <SelectItem value="all">
                              All{" "}
                              {dimensionType.charAt(0).toUpperCase() +
                                dimensionType.slice(1)}
                            </SelectItem>
                            {availableDimensionValues.map((value) => (
                              <SelectItem key={value} value={value}>
                                {value}
                              </SelectItem>
                            ))}
                          </>
                        )}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-gray-900 rounded-lg border border-border divide-y divide-border max-h-[600px] overflow-y-auto">
              {processedRevenueMix.length > 0 ? (
                processedRevenueMix.map((item, index) => {
                  const isHighlighted =
                    listConfig.highlightFirst && index === 0;
                  const isNegative = item.isNegative || item.value < 0;

                  return (
                    <div
                      key={`${item.name}-${index}`}
                      className={cn(
                        "px-4 py-3 flex items-center justify-between transition-colors",
                        isHighlighted
                          ? "bg-[#10b981] text-white"
                          : "hover:bg-muted/50",
                        onItemClick && "cursor-pointer"
                      )}
                      onClick={() => onItemClick?.(item)}
                    >
                      <span
                        className={cn(
                          "text-sm font-medium",
                          isHighlighted ? "text-white" : "text-foreground"
                        )}
                      >
                        {item.name}
                      </span>
                      <span
                        className={cn(
                          "text-sm font-semibold",
                          isHighlighted
                            ? "text-white"
                            : isNegative
                            ? "text-red-600 dark:text-red-400"
                            : "text-foreground"
                        )}
                      >
                        {isNegative
                          ? formatCurrencyValue(item.value, true)
                          : listConfig.formatValue(item.value)}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                  No data available
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
