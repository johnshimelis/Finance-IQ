"use client";

import React, { useMemo, useState, useEffect } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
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
  processRevenueMixAcrossPeriods,
  processRevenueMixAcrossPeriodsWithExpense,
  DimensionType,
  formatValue,
  formatCurrencyValue,
  computeYTDTotals,
} from "./utils/revenueAnalysisUtils";
import {
  getFriendlyComparisonOptions,
  parsePeriodKey,
  formatPeriodKey,
} from "@/app/finance-report/utils/topAccountsUtils";
import {
  getAllIncomeEntries,
  getExpenseEntries,
  calculateTotalExpenseBalance,
} from "@/app/dashboard/utils/cashFlowUtils";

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

  // Period window configuration
  monthsToShow?: number;
  // Date range configuration (overrides monthsToShow if provided)
  dateRange?: { startMonth?: string; endMonth?: string } | null;

  // Optional override for list view mode
  listViewMode?: "revenue" | "expense" | "both";
  // Optional override for chart view mode
  chartViewMode?: "revenue" | "expense" | "both";
  // Layout orientation
  layoutOrientation?: "horizontal" | "vertical";
  // Comparison period key
  comparisonPeriodKey?: string | null;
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
  monthsToShow = 6,
  dateRange,
  listViewMode,
  chartViewMode,
  layoutOrientation = "horizontal",
  comparisonPeriodKey,
}: RevenueAnalysisSectionProps) {
  // Normalize monthsToShow to a safe window size (3–12)
  const windowSize = useMemo(() => {
    const n = Number(monthsToShow);
    if (!Number.isFinite(n)) return 6;
    return Math.min(12, Math.max(3, n));
  }, [monthsToShow]);
  // State for switching between revenue and expense view
  const [chartView, setChartView] = useState<"revenue" | "expense" | "both">(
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

  // Process chart data from raw data if not provided
  // Chart should also respect dimension filters
  const processedChartData = useMemo(() => {
    if (providedChartConfig?.data && providedChartConfig.data.length > 0) {
      return providedChartConfig.data;
    }

    if (rawData) {
      return processChartData(
        rawData,
        windowSize,
        dimensionType,
        selectedDimensionValue !== "all" ? selectedDimensionValue : null,
        dateRange
      );
    }

    return [];
  }, [
    providedChartConfig?.data,
    rawData,
    dimensionType,
    selectedDimensionValue,
    windowSize,
    dateRange,
  ]);

  // Process KPIs for top row based on current view and months shown in chart
  const processedKpis = useMemo(() => {
    if (providedKpis && providedKpis.length > 0) return providedKpis;

    const view: "revenue" | "expense" | "both" = (listViewMode ||
      chartView) as any;
    const data = processedChartData || [];
    if (!data || data.length === 0) return [];

    const sum = (arr: number[]) =>
      arr.reduce((s, v) => s + (Number.isFinite(v) ? v : 0), 0);
    const totalRevenue = sum(data.map((d) => d.revenue || 0));
    const totalExpense = sum(data.map((d) => d.expense || 0));
    const last = data[data.length - 1];
    const lastMonthLabel = last?.month || "";
    const lastRevenue = last?.revenue || 0;
    const lastExpense = last?.expense || 0;

    if (view === "revenue") {
      return [
        {
          label: "TOTAL REVENUE",
          value: formatCurrency(totalRevenue),
          format: "currency" as const,
        },
        {
          label: "TOTAL EXPENSE",
          value: formatCurrency(totalExpense),
          format: "currency" as const,
        },
        {
          label: `LAST MONTH (${lastMonthLabel})`,
          value: formatCurrency(lastRevenue),
          format: "currency" as const,
        },
      ];
    }

    if (view === "expense") {
      return [
        {
          label: "TOTAL EXPENSE",
          value: formatCurrency(totalExpense),
          format: "currency" as const,
        },
        {
          label: "TOTAL REVENUE",
          value: formatCurrency(totalRevenue),
          format: "currency" as const,
        },
        {
          label: `LAST MONTH (${lastMonthLabel})`,
          value: formatCurrency(lastExpense),
          format: "currency" as const,
        },
      ];
    }

    return [
      {
        label: "TOTAL",
        value: `${formatCurrency(totalRevenue)} • ${formatCurrency(
          totalExpense
        )}`,
        format: "currency" as const,
      },
      {
        label: "NET",
        value: formatCurrency(totalRevenue - totalExpense),
        format: "currency" as const,
      },
      {
        label: `LAST MONTH (${lastMonthLabel})`,
        value: `${formatCurrency(lastRevenue)} • ${formatCurrency(
          lastExpense
        )}`,
        format: "currency" as const,
      },
    ];
  }, [providedKpis, listViewMode, chartView, processedChartData]);

  // Parse comparison period key to actual period key
  const resolvedComparisonPeriod = useMemo(() => {
    if (
      !comparisonPeriodKey ||
      !rawData?.periodData ||
      comparisonPeriodKey === "none"
    ) {
      return null;
    }

    // Get available periods
    const periodKeys = Object.keys(rawData.periodData || {})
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

    const currentPeriod =
      rawData.currentPeriod || periodKeys[periodKeys.length - 1];
    if (!currentPeriod) return null;

    // Parse friendly options
    if (comparisonPeriodKey === "last-month") {
      const current = parsePeriodKey(currentPeriod);
      if (!current) return null;
      let prevMonth = current.month - 1;
      let prevYear = current.year;
      if (prevMonth < 0) {
        prevMonth = 11;
        prevYear -= 1;
      }
      return formatPeriodKey(prevMonth, prevYear);
    }

    if (comparisonPeriodKey === "previous-quarter") {
      const current = parsePeriodKey(currentPeriod);
      if (!current) return null;
      let prevQuarterMonth = current.month - 3;
      let prevQuarterYear = current.year;
      if (prevQuarterMonth < 0) {
        prevQuarterMonth += 12;
        prevQuarterYear -= 1;
      }
      return formatPeriodKey(prevQuarterMonth, prevQuarterYear);
    }

    if (comparisonPeriodKey === "same-period-last-year") {
      const current = parsePeriodKey(currentPeriod);
      if (!current) return null;
      return formatPeriodKey(current.month, current.year - 1);
    }

    // Direct period key
    return comparisonPeriodKey;
  }, [comparisonPeriodKey, rawData?.periodData, rawData?.currentPeriod]);

  // Build delta map for comparison
  const deltaMap = useMemo(() => {
    if (!resolvedComparisonPeriod || !rawData?.periodData) {
      return new Map<string, number>();
    }

    // Get periods ending at comparison period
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

    const allPeriods = Object.keys(rawData.periodData)
      .filter((k) => /-\d{4}$/.test(k))
      .map((key) => {
        const [month, year] = key.split("-");
        const monthIndex = monthNames.indexOf(month.toLowerCase());
        return {
          key,
          monthIndex,
          date: new Date(parseInt(year), monthIndex >= 0 ? monthIndex : 0),
        };
      })
      .filter((p) => p.monthIndex !== -1)
      .sort((a, b) => a.date.getTime() - b.date.getTime());

    // Find comparison period in the sorted list
    const comparisonPeriodIndex = allPeriods.findIndex(
      (p) => p.key === resolvedComparisonPeriod
    );
    if (comparisonPeriodIndex === -1) {
      return new Map<string, number>();
    }

    // Get last N periods ending at comparison period (same window logic as main mix)
    const comparisonPeriodKeys = allPeriods
      .slice(
        Math.max(0, comparisonPeriodIndex - windowSize + 1),
        comparisonPeriodIndex + 1
      )
      .map((p) => p.key);

    if (comparisonPeriodKeys.length === 0) {
      return new Map<string, number>();
    }

    // Manually aggregate comparison data using same logic as processRevenueMixAcrossPeriodsWithExpense
    // but for the comparison window
    const groupingByDimension =
      Boolean(dimensionType) && selectedDimensionValue === "all";
    const groupByField =
      groupingByDimension && dimensionType
        ? dimensionType === "accounts"
          ? "account_name"
          : dimensionType === "classes"
          ? "class_name"
          : dimensionType === "departments"
          ? "department_name"
          : dimensionType === "locations"
          ? "location_name"
          : dimensionType === "subsidiaries"
          ? "subsidiary_name"
          : "account_name"
        : "account_name";

    const comparisonTotals = new Map<string, number>();

    comparisonPeriodKeys.forEach((key) => {
      let entries = (rawData.periodData?.[key] || []) as any[];

      // Apply dimension filter if specified
      if (dimensionType && selectedDimensionValue !== "all") {
        const filterField =
          dimensionType === "accounts"
            ? "account_name"
            : dimensionType === "classes"
            ? "class_name"
            : dimensionType === "departments"
            ? "department_name"
            : dimensionType === "locations"
            ? "location_name"
            : dimensionType === "subsidiaries"
            ? "subsidiary_name"
            : "account_name";

        entries = entries.filter((entry: any) => {
          const entryValue = entry[filterField] as string | undefined;
          if (
            selectedDimensionValue === "-No Class-" ||
            selectedDimensionValue === "-No Department-" ||
            selectedDimensionValue === "-No Location-"
          ) {
            return (
              entryValue === null ||
              entryValue === undefined ||
              entryValue === "" ||
              !(filterField in entry)
            );
          }
          return entryValue === selectedDimensionValue;
        });
      }

      // Aggregate by groupByField
      const incomeEntries = getAllIncomeEntries(entries);
      incomeEntries.forEach((entry: any) => {
        let keyName =
          (entry[groupByField] as string | undefined) ||
          entry.account_name ||
          entry.name ||
          "Unknown";

        if (groupingByDimension && !entry[groupByField]) {
          if (
            dimensionType === "classes" &&
            availableDimensionValues.includes("-No Class-")
          ) {
            keyName = "-No Class-";
          } else if (
            dimensionType === "departments" &&
            availableDimensionValues.includes("-No Department-")
          ) {
            keyName = "-No Department-";
          } else if (
            dimensionType === "locations" &&
            availableDimensionValues.includes("-No Location-")
          ) {
            keyName = "-No Location-";
          }
        }

        const amount = Math.abs(parseFloat(entry.balance?.toString() || "0"));
        comparisonTotals.set(
          keyName,
          (comparisonTotals.get(keyName) || 0) + amount
        );
      });
    });

    return comparisonTotals;
  }, [
    resolvedComparisonPeriod,
    rawData,
    windowSize,
    dimensionType,
    selectedDimensionValue,
    availableDimensionValues,
    listViewMode,
    chartView,
  ]);

  // Process revenue mix across last N months with percentages (Top 10)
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
      const topN = 10;
      // Decide rankingMode based on chart/list view
      const effectiveView: "revenue" | "expense" | "both" =
        listViewMode || chartView;

      const items = processRevenueMixAcrossPeriodsWithExpense(
        rawData as any,
        windowSize,
        dimensionType || undefined,
        selectedDimensionValue !== "all" ? selectedDimensionValue : null,
        dimensionType && selectedDimensionValue === "all"
          ? availableDimensionValues
          : [],
        topN,
        effectiveView
      );

      // Map to display shape based on view
      if (effectiveView === "revenue") {
        return items.map((it) => ({
          name: it.name,
          value: it.actual,
          percent: it.actualPercent,
          isNegative: false,
          accountName: it.name,
        }));
      }
      if (effectiveView === "expense") {
        return items.map((it) => ({
          name: it.name,
          value: it.expense,
          percent: it.expensePercent,
          isNegative: false,
          accountName: it.name,
        }));
      }
      // both: attach combined metadata for rendering (we'll use value as actual for formatting and include expense alongside)
      return items.map((it) => ({
        name: it.name,
        value: it.actual,
        percent: it.actualPercent,
        isNegative: false,
        accountName: it.name,
        // @ts-ignore enrich for render
        _expense: it.expense,
        // @ts-ignore
        _expensePercent: it.expensePercent,
      }));
    }

    return [];
  }, [
    providedListConfig?.items,
    rawData,
    dimensionType,
    selectedDimensionValue,
    availableDimensionValues,
    windowSize,
    listViewMode,
    chartView,
  ]);

  // Merge chart config with defaults
  const chartConfig = {
    title: providedChartConfig?.title || "Last 6 months vs Expense",
    type: providedChartConfig?.type || "bar",
    data: processedChartData,
    legend: providedChartConfig?.legend !== false,
    grid: providedChartConfig?.grid !== false,
    colors: {
      primary: providedChartConfig?.colors?.primary || "#10b981", // Green for revenue
      secondary: providedChartConfig?.colors?.secondary || "#e5e7eb", // Light gray for expense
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
      <div
        className={cn(
          "grid gap-6",
          layoutOrientation === "vertical"
            ? "grid-cols-1"
            : "grid-cols-1 lg:grid-cols-2"
        )}
      >
        {/* Bar Chart */}
        {chartConfig.data && chartConfig.data.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-medium text-foreground">
                {chartConfig.title}
              </h3>

              {/* View Toggle */}
              {chartConfig.data.some((d) => d.expense !== undefined) && (
                <div className="flex items-center gap-2 bg-muted rounded-lg p-1">
                  <button
                    onClick={() => setChartView("revenue")}
                    className={cn(
                      "px-3 py-1.5 text-xs font-medium rounded-md transition-colors",
                      (chartViewMode || chartView) === "revenue"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Revenue
                  </button>
                  <button
                    onClick={() => setChartView("expense")}
                    className={cn(
                      "px-3 py-1.5 text-xs font-medium rounded-md transition-colors",
                      (chartViewMode || chartView) === "expense"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Expense
                  </button>
                  <button
                    onClick={() => setChartView("both")}
                    className={cn(
                      "px-3 py-1.5 text-xs font-medium rounded-md transition-colors",
                      (chartViewMode || chartView) === "both"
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
                {(chartViewMode || chartView) !== "expense" && (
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
                {(chartViewMode || chartView) !== "revenue" && (
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded"
                      style={{ backgroundColor: chartConfig.colors.secondary }}
                    />
                    <span className="text-xs text-muted-foreground font-medium">
                      Expense
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Chart */}
            <div className="bg-white dark:bg-gray-900 rounded-lg border border-border p-4">
              <ResponsiveContainer width="100%" height={300}>
                {chartConfig.type === "line" ? (
                  <LineChart data={chartConfig.data}>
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
                    {(chartViewMode || chartView) !== "expense" && (
                      <Line
                        type="monotone"
                        dataKey="revenue"
                        stroke={chartConfig.colors.primary}
                        strokeWidth={2}
                        dot={{ fill: chartConfig.colors.primary, r: 4 }}
                        activeDot={{ r: 6 }}
                      />
                    )}
                    {(chartViewMode || chartView) !== "revenue" &&
                      chartConfig.data.some((d) => d.expense !== undefined) && (
                        <Line
                          type="monotone"
                          dataKey="expense"
                          stroke={chartConfig.colors.secondary}
                          strokeWidth={2}
                          dot={{ fill: chartConfig.colors.secondary, r: 4 }}
                          activeDot={{ r: 6 }}
                          strokeDasharray="5 5"
                        />
                      )}
                  </LineChart>
                ) : chartConfig.type === "area" ? (
                  <AreaChart data={chartConfig.data}>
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
                    {(chartViewMode || chartView) !== "expense" && (
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        fill={chartConfig.colors.primary}
                        stroke={chartConfig.colors.primary}
                        fillOpacity={0.6}
                      />
                    )}
                    {(chartViewMode || chartView) !== "revenue" &&
                      chartConfig.data.some((d) => d.expense !== undefined) && (
                        <Area
                          type="monotone"
                          dataKey="expense"
                          fill={chartConfig.colors.secondary}
                          stroke={chartConfig.colors.secondary}
                          fillOpacity={0.6}
                        />
                      )}
                  </AreaChart>
                ) : (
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
                    {(chartViewMode || chartView) !== "expense" && (
                      <Bar
                        dataKey="revenue"
                        fill={chartConfig.colors.primary}
                        radius={[4, 4, 0, 0]}
                      />
                    )}
                    {(chartViewMode || chartView) !== "revenue" &&
                      chartConfig.data.some((d) => d.expense !== undefined) && (
                        <Bar
                          dataKey="expense"
                          fill={chartConfig.colors.secondary}
                          radius={[4, 4, 0, 0]}
                        />
                      )}
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Revenue Mix List */}
        {processedRevenueMix !== null && processedRevenueMix !== undefined && (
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
                        {(() => {
                          const effectiveView: "revenue" | "expense" | "both" =
                            (listViewMode || chartView) as any;

                          // Format main value
                          let mainValue: string;
                          if (
                            effectiveView === "both" &&
                            (item as any)._expense !== undefined
                          ) {
                            const actualMon = isNegative
                              ? formatCurrencyValue(item.value, true)
                              : listConfig.formatValue(item.value);
                            const actualPct =
                              typeof item.percent === "number"
                                ? ` (${item.percent.toFixed(1)}%)`
                                : "";
                            const expenseVal = (item as any)._expense as number;
                            const expensePctVal = (item as any)
                              ._expensePercent as number | undefined;
                            const expenseMon =
                              listConfig.formatValue(expenseVal);
                            const expensePct =
                              typeof expensePctVal === "number"
                                ? ` (${expensePctVal.toFixed(1)}%)`
                                : "";
                            mainValue = `${actualMon}${actualPct} • ${expenseMon}${expensePct}`;
                          } else {
                            const monetary = isNegative
                              ? formatCurrencyValue(item.value, true)
                              : listConfig.formatValue(item.value);
                            const pct =
                              typeof item.percent === "number"
                                ? ` (${item.percent.toFixed(1)}%)`
                                : "";
                            mainValue = `${monetary}${pct}`;
                          }

                          // Add delta if comparison is enabled
                          if (resolvedComparisonPeriod && deltaMap.size > 0) {
                            const prev = deltaMap.get(item.name) || 0;
                            const delta = item.value - prev;
                            if (isFinite(delta)) {
                              const sign =
                                delta === 0 ? "" : delta > 0 ? "+" : "";
                              const deltaFormatted = formatCurrency(
                                Math.abs(delta)
                              );
                              const deltaColor =
                                delta > 0
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : delta < 0
                                  ? "text-rose-600 dark:text-rose-400"
                                  : "text-gray-500 dark:text-gray-400";
                              return (
                                <span className="flex items-center gap-1">
                                  <span>{mainValue}</span>
                                  <span className={cn("text-xs", deltaColor)}>
                                    {sign}
                                    {deltaFormatted}
                                  </span>
                                </span>
                              );
                            }
                          }

                          return mainValue;
                        })()}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                  No revenue data for selected filter (value is zero)
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* YTD Row */}
      {rawData?.periodData && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
          {(() => {
            const { ytdActual, ytdExpense, ytdLastYear, currentYear } =
              computeYTDTotals(
                { periodData: rawData.periodData },
                dimensionType || undefined,
                selectedDimensionValue !== "all" ? selectedDimensionValue : null
              );
            const lastYear = currentYear - 1;
            return (
              <>
                <div>
                  <div className="text-sm text-muted-foreground mb-1">
                    {`YTD REVENUE (${currentYear} YTD)`}
                  </div>
                  <div className="border-t border-border pt-2">
                    <div className="text-xl md:text-2xl font-semibold text-foreground">
                      {formatCurrency(ytdActual)}
                    </div>
                  </div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground mb-1">
                    {`YTD EXPENSE (${currentYear} YTD)`}
                  </div>
                  <div className="border-t border-border pt-2">
                    <div className="text-xl md:text-2xl font-semibold text-foreground">
                      {formatCurrency(ytdExpense)}
                    </div>
                  </div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground mb-1">
                    {`YTD LAST YEAR (${lastYear} YTD)`}
                  </div>
                  <div className="border-t border-border pt-2">
                    <div className="text-xl md:text-2xl font-semibold text-foreground">
                      {formatCurrency(ytdLastYear)}
                    </div>
                  </div>
                </div>
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
}
