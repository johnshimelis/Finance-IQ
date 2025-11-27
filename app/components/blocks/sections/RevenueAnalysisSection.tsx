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
  ComposedChart,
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
  processExpenseMix,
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
  aggregateFinancialData,
  classifyAccountEntry,
  getAccountClassificationOptions,
  convertPeriodToAggregatedFormat,
  parseComparisonPeriod,
  getAggregatedPeriodKeys,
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
    groups?: Array<{
      id: string;
      label: string;
      color: string;
      chartType?: "line" | "bar" | "area";
    }>;
  };

  // List configuration
  listConfig?: {
    title?: string;
    items?: RevenueMixItem[];
    maxItems?: number;
    highlightFirst?: boolean;
    sortBy?: "value" | "name" | "alphabetical";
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
  // List configuration
  listAggregationMode?: "month" | "quarter" | "year";
  listPeriodKey?: string;
  listDimensionType?:
    | "accounts"
    | "subsidiaries"
    | "locations"
    | "departments"
    | "classes";
  listAccountClassification?: string;
  listDisplayDirection?: "top" | "bottom" | "all";
  // Update sortBy type
  listSortBy?: "value" | "alphabetical";
  // List comparison period key
  listComparisonPeriodKey?: string | null;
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
  listAggregationMode,
  listPeriodKey,
  listDimensionType,
  listAccountClassification,
  listDisplayDirection,
  listSortBy,
  listComparisonPeriodKey,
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
    // Check if new list configuration is active
    const isNewListConfigActive =
      rawData &&
      (listAggregationMode ||
        listPeriodKey ||
        listDimensionType ||
        listAccountClassification);

    // Determine which comparison period to use
    let comparisonPeriodToUse: string | null = null;

    if (isNewListConfigActive && listComparisonPeriodKey) {
      // Use list comparison period when new config is active
      if (listComparisonPeriodKey === "none" || !listComparisonPeriodKey) {
        return new Map<string, number>();
      }
      comparisonPeriodToUse = listComparisonPeriodKey;
    } else if (resolvedComparisonPeriod) {
      // Fall back to chart comparison period for backward compatibility
      comparisonPeriodToUse = resolvedComparisonPeriod;
    } else {
      return new Map<string, number>();
    }

    if (!rawData?.periodData || !comparisonPeriodToUse) {
      return new Map<string, number>();
    }

    // If using new list config, use single-period comparison (like TopAccounts)
    if (isNewListConfigActive) {
      // Get period data and aggregate/filter same as main list
      const periodData = rawData.periodData || {};

      // Aggregate financial data if aggregation mode is provided and not "month"
      let aggregatedData = periodData;
      if (listAggregationMode && listAggregationMode !== "month") {
        aggregatedData = aggregateFinancialData(
          periodData,
          listAggregationMode
        );
      }

      // Filter by account classification if provided (same as main list)
      let filteredData = aggregatedData;
      if (listAccountClassification && aggregatedData) {
        const effectiveView: "revenue" | "expense" =
          listViewMode === "revenue"
            ? "revenue"
            : listViewMode === "expense"
            ? "expense"
            : "revenue";

        const blockType =
          effectiveView === "revenue"
            ? "topRevenueAccounts"
            : "topExpenseAccounts";

        const classificationOptions =
          getAccountClassificationOptions(blockType);
        const selectedOption = classificationOptions.find(
          (opt) => opt.value === listAccountClassification
        );

        if (selectedOption) {
          const filtered: Record<string, any[]> = {};
          Object.keys(aggregatedData).forEach((periodKey) => {
            const periodEntries = aggregatedData[periodKey];
            // Ensure periodEntries is an array before filtering
            if (!Array.isArray(periodEntries)) {
              return; // Skip if not an array
            }
            const filteredEntries = periodEntries.filter((entry) => {
              const classCode = classifyAccountEntry(entry);
              return classCode && selectedOption.codes.includes(classCode);
            });
            if (filteredEntries.length > 0) {
              filtered[periodKey] = filteredEntries;
            }
          });
          filteredData = filtered;
        }
      }

      // Convert comparison period to aggregated format (matching TopAccounts logic)
      // listComparisonPeriodKey is already parsed (month format like "january-2024") when saved
      // We need to convert it to aggregated format if needed, just like TopAccounts does
      let comparisonPeriod: string | null = null;

      if (comparisonPeriodToUse) {
        // Check if it's a friendly option (shouldn't happen since it's parsed before saving, but handle it)
        const isFriendlyOption =
          comparisonPeriodToUse === "last-month" ||
          comparisonPeriodToUse === "same-month-last-year" ||
          comparisonPeriodToUse === "last-quarter" ||
          comparisonPeriodToUse === "same-quarter-last-year" ||
          comparisonPeriodToUse === "ytd-vs-last-year-ytd";

        if (isFriendlyOption) {
          // Parse friendly option (shouldn't normally happen, but handle it)
          const currentPeriod = listPeriodKey || rawData.currentPeriod;
          if (currentPeriod) {
            const basePeriodKeys = Object.keys(periodData)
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

            const aggregatedPeriodKeys = getAggregatedPeriodKeys(
              basePeriodKeys,
              listAggregationMode || "month"
            );

            // Convert current period to aggregated format for parsing
            let currentPeriodForParsing = currentPeriod;
            if (listAggregationMode && listAggregationMode !== "month") {
              const converted = convertPeriodToAggregatedFormat(
                currentPeriod,
                listAggregationMode
              );
              if (converted) {
                currentPeriodForParsing = converted;
              }
            }

            const parsed = parseComparisonPeriod(
              comparisonPeriodToUse,
              currentPeriodForParsing,
              aggregatedPeriodKeys,
              listAggregationMode || "month"
            );

            if (parsed) {
              comparisonPeriod = parsed;
            } else {
              return new Map<string, number>();
            }
          } else {
            return new Map<string, number>();
          }
        } else {
          // It's already a period key (month format like "january-2024")
          // Convert to aggregated format like TopAccounts does (line 146-149)
          const converted = convertPeriodToAggregatedFormat(
            comparisonPeriodToUse,
            listAggregationMode || "month"
          );
          comparisonPeriod = converted || comparisonPeriodToUse;
        }
      }

      if (!comparisonPeriod) {
        return new Map<string, number>();
      }

      // Determine which processing function to use based on view mode
      const effectiveView: "revenue" | "expense" | "both" =
        listViewMode || chartView || "both";

      const useRevenue =
        effectiveView === "revenue" || effectiveView === "both";
      const useExpense =
        effectiveView === "expense" || effectiveView === "both";

      // Get dimension type for processing
      const dimensionTypeForProcessing = (listDimensionType ||
        "accounts") as DimensionType;

      // Process comparison data for single period (like TopAccounts)
      const map = new Map<string, number>();

      if (effectiveView === "both") {
        // For "both" view, use revenue values for comparison (matches main list primary value)
        if (filteredData) {
          const revenueItems = processRevenueMix(
            { periodData: filteredData, currentPeriod: comparisonPeriod },
            undefined,
            dimensionTypeForProcessing,
            null
          );
          revenueItems.forEach((i) => {
            const name = i.accountName || i.name;
            if (name) {
              map.set(name, i.value || 0);
            }
          });
        }
      } else if (useRevenue && filteredData) {
        const revenueItems = processRevenueMix(
          { periodData: filteredData, currentPeriod: comparisonPeriod },
          undefined,
          dimensionTypeForProcessing,
          null
        );
        revenueItems.forEach((i) => {
          const name = i.accountName || i.name;
          if (name) {
            map.set(name, i.value || 0);
          }
        });
      } else if (useExpense && filteredData) {
        const expenseItems = processExpenseMix(
          { periodData: filteredData, currentPeriod: comparisonPeriod },
          undefined,
          dimensionTypeForProcessing,
          null
        );
        expenseItems.forEach((i) => {
          const name = i.accountName || i.name;
          if (name) {
            map.set(name, i.value || 0);
          }
        });
      }

      return map;
    }

    // Fallback to old logic for backward compatibility (chart comparison)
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
      (p) => p.key === comparisonPeriodToUse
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
    // New list config props
    listAggregationMode,
    listPeriodKey,
    listDimensionType,
    listAccountClassification,
    listComparisonPeriodKey,
  ]);

  // Process revenue mix using new list configuration props
  const processedRevenueMix = useMemo(() => {
    // If pre-processed items are provided, use them (backward compatibility)
    if (providedListConfig?.items && providedListConfig.items.length > 0) {
      return providedListConfig.items;
    }

    // If new list configuration is provided, use it
    if (
      rawData &&
      (listAggregationMode ||
        listPeriodKey ||
        listDimensionType ||
        listAccountClassification)
    ) {
      // Get period data from rawData
      const periodData = rawData.periodData || {};

      // Aggregate financial data if aggregation mode is provided and not "month"
      let aggregatedData = periodData;
      if (listAggregationMode && listAggregationMode !== "month") {
        aggregatedData = aggregateFinancialData(
          periodData,
          listAggregationMode
        );
      }

      // Filter by account classification if provided
      let filteredData = aggregatedData;
      if (listAccountClassification && aggregatedData) {
        const effectiveView: "revenue" | "expense" =
          listViewMode === "revenue"
            ? "revenue"
            : listViewMode === "expense"
            ? "expense"
            : "revenue"; // Default to revenue

        const blockType =
          effectiveView === "revenue"
            ? "topRevenueAccounts"
            : "topExpenseAccounts";

        const classificationOptions =
          getAccountClassificationOptions(blockType);
        const selectedOption = classificationOptions.find(
          (opt) => opt.value === listAccountClassification
        );

        if (selectedOption) {
          const filtered: Record<string, any[]> = {};
          Object.keys(aggregatedData).forEach((periodKey) => {
            const periodEntries = aggregatedData[periodKey];
            // Ensure periodEntries is an array before filtering
            if (!Array.isArray(periodEntries)) {
              return; // Skip if not an array
            }
            const filteredEntries = periodEntries.filter((entry) => {
              const classCode = classifyAccountEntry(entry);
              return classCode && selectedOption.codes.includes(classCode);
            });
            if (filteredEntries.length > 0) {
              filtered[periodKey] = filteredEntries;
            }
          });
          filteredData = filtered;
        }
      }

      // Determine current period to use
      const currentPeriod = listPeriodKey || rawData.currentPeriod;
      if (!currentPeriod) {
        return [];
      }

      // Determine which processing function to use based on view mode
      const effectiveView: "revenue" | "expense" | "both" =
        listViewMode || chartView || "both";

      const useRevenue =
        effectiveView === "revenue" || effectiveView === "both";
      const useExpense =
        effectiveView === "expense" || effectiveView === "both";

      // Get dimension type for processing
      const dimensionTypeForProcessing = (listDimensionType ||
        "accounts") as DimensionType;

      // Process revenue items if needed
      let revenueItems: any[] = [];
      if (useRevenue && filteredData) {
        revenueItems = processRevenueMix(
          { periodData: filteredData, currentPeriod },
          undefined, // Don't limit here, we'll handle sorting and limiting later
          dimensionTypeForProcessing,
          null // Always show all dimension values
        );
      }

      // Process expense items if needed
      let expenseItems: any[] = [];
      if (useExpense && filteredData) {
        expenseItems = processExpenseMix(
          { periodData: filteredData, currentPeriod },
          undefined, // Don't limit here
          dimensionTypeForProcessing,
          null // Always show all dimension values
        );
      }

      // Build complete list for selected dimension, including zero-valued groups
      const fieldMap: Record<string, string[]> = {
        accounts: ["account_name", "name"],
        subsidiaries: ["subsidiary_name"],
        locations: ["location_name"],
        departments: ["department_name"],
        classes: ["class_name"],
      };
      const fields = fieldMap[dimensionTypeForProcessing] || fieldMap.accounts;
      const pickName = (entry: any) => {
        for (const f of fields) {
          const v = entry?.[f];
          if (typeof v === "string" && v.trim().length > 0) return v;
        }
        return undefined;
      };

      // Get all unique dimension values from ALL periods
      const allDimensionValues = new Set<string>();
      Object.values(aggregatedData || {}).forEach((periodData: any[]) => {
        if (Array.isArray(periodData)) {
          periodData.forEach((entry: any) => {
            const name = pickName(entry);
            if (name) allDimensionValues.add(name);
          });
        }
      });
      const allNames = Array.from(allDimensionValues);

      // Build mix map from revenue items
      const revenueMap = new Map<string, number>();
      revenueItems.forEach((i) => {
        const name = i.accountName || i.name;
        if (name) revenueMap.set(name, i.value || 0);
      });

      // Build mix map from expense items
      const expenseMap = new Map<string, number>();
      expenseItems.forEach((i) => {
        const name = i.accountName || i.name;
        if (name) expenseMap.set(name, i.value || 0);
      });

      // Merge with zeros for missing groups
      let merged: any[] = [];

      if (effectiveView === "both") {
        // For "both" view, combine revenue and expense
        merged = allNames.map((name) => {
          const revenue = revenueMap.get(name) || 0;
          const expense = expenseMap.get(name) || 0;
          const total = revenue + expense;
          return {
            id: name,
            name,
            value: revenue, // Primary value for display
            percent: 0, // Will be calculated if needed
            isNegative: false,
            accountName: name,
            _expense: expense,
            _expensePercent: 0,
          };
        });
      } else if (effectiveView === "revenue") {
        merged = allNames.map((name) => {
          const value = revenueMap.get(name) || 0;
          return {
            id: name,
            name,
            value,
            percent: 0,
            isNegative: false,
            accountName: name,
          };
        });
      } else if (effectiveView === "expense") {
        merged = allNames.map((name) => {
          const value = expenseMap.get(name) || 0;
          return {
            id: name,
            name,
            value,
            percent: 0,
            isNegative: false,
            accountName: name,
          };
        });
      }

      // Sort based on sortBy setting
      const sortBy = listSortBy || providedListConfig?.sortBy || "value";
      if (sortBy === "value") {
        merged = merged.sort((a, b) => b.value - a.value); // Descending by value
      } else if (sortBy === "alphabetical") {
        merged = merged.sort((a, b) => a.name.localeCompare(b.name)); // Alphabetical
      }

      // Apply direction (top or bottom) and limit
      const displayDirection = listDisplayDirection || "top";
      if (displayDirection === "bottom") {
        merged = merged.reverse(); // Reverse to get bottom items
      }

      // Apply maxItems limit (only if not showing all)
      const maxItems = providedListConfig?.maxItems;
      const rawMaxItems = maxItems;
      if (displayDirection !== "all" && rawMaxItems != null) {
        merged = merged.slice(0, rawMaxItems);
      }

      return merged;
    }

    // Fallback to old behavior if new config not provided
    if (rawData) {
      const topN = 10;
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
      // both: attach combined metadata for rendering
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
    providedListConfig?.sortBy,
    providedListConfig?.maxItems,
    rawData,
    listAggregationMode,
    listPeriodKey,
    listDimensionType,
    listAccountClassification,
    listDisplayDirection,
    listSortBy,
    listViewMode,
    chartView,
    // Keep these for backward compatibility fallback
    dimensionType,
    selectedDimensionValue,
    availableDimensionValues,
    windowSize,
  ]);

  // Check if groups are provided (GL Account Groups mode)
  const hasGroups =
    providedChartConfig?.groups && providedChartConfig.groups.length > 0;

  // Merge chart config with defaults
  // Use provided data if available (for groups), otherwise use processedChartData
  const chartData = providedChartConfig?.data || processedChartData;

  const chartConfig = {
    title: providedChartConfig?.title || "Last 6 months vs Expense",
    type: providedChartConfig?.type || "bar",
    data: chartData,
    legend: providedChartConfig?.legend !== false,
    grid: providedChartConfig?.grid !== false,
    colors: {
      primary: providedChartConfig?.colors?.primary || "#10b981", // Green for revenue
      secondary: providedChartConfig?.colors?.secondary || "#e5e7eb", // Light gray for expense
    },
    groups: providedChartConfig?.groups || [],
  };

  // Merge list config with defaults
  const listConfig = {
    title: providedListConfig?.title || "Revenue Mix - Top 10 Accounts",
    items: processedRevenueMix,
    maxItems: providedListConfig?.maxItems || 10,
    highlightFirst: providedListConfig?.highlightFirst !== false,
    sortBy: (providedListConfig?.sortBy === "alphabetical"
      ? "alphabetical"
      : providedListConfig?.sortBy === "name"
      ? "alphabetical"
      : "value") as "value" | "alphabetical",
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

              {/* View Toggle - Only show for default revenue/expense view, not for groups */}
              {!hasGroups &&
                chartConfig.data.some((d) => d.expense !== undefined) && (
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
                {hasGroups ? (
                  // Render legend for groups
                  chartConfig.groups.map((group) => (
                    <div key={group.id} className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded"
                        style={{ backgroundColor: group.color }}
                      />
                      <span className="text-xs text-muted-foreground font-medium">
                        {group.label}
                      </span>
                    </div>
                  ))
                ) : (
                  // Render legend for revenue/expense (default)
                  <>
                    {(chartViewMode || chartView) !== "expense" && (
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded"
                          style={{
                            backgroundColor: chartConfig.colors.primary,
                          }}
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
                          style={{
                            backgroundColor: chartConfig.colors.secondary,
                          }}
                        />
                        <span className="text-xs text-muted-foreground font-medium">
                          Expense
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Chart */}
            <div className="bg-white dark:bg-gray-900 rounded-lg border border-border p-4">
              <ResponsiveContainer width="100%" height={300}>
                {hasGroups ? (
                  // Render chart with groups (similar to GLAccountChartSection)
                  (() => {
                    // Determine chart type - use first group's chartType or fallback to config type
                    const primaryChartType =
                      chartConfig.groups[0]?.chartType ||
                      chartConfig.type ||
                      "line";
                    const useComposedChart = chartConfig.groups.some(
                      (g) => g.chartType !== primaryChartType
                    );

                    if (useComposedChart) {
                      // Use ComposedChart when groups have mixed chart types
                      return (
                        <ComposedChart data={chartConfig.data}>
                          {chartConfig.grid && (
                            <CartesianGrid
                              strokeDasharray="3 3"
                              stroke="#e5e7eb"
                            />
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
                          {chartConfig.groups.map((group) => {
                            const groupType = group.chartType || "line";
                            if (groupType === "line") {
                              return (
                                <Line
                                  key={group.id}
                                  type="monotone"
                                  dataKey={group.id}
                                  name={group.label}
                                  stroke={group.color}
                                  strokeWidth={2}
                                  dot={{ fill: group.color, r: 4 }}
                                  activeDot={{ r: 6 }}
                                />
                              );
                            } else if (groupType === "area") {
                              return (
                                <Area
                                  key={group.id}
                                  type="monotone"
                                  dataKey={group.id}
                                  name={group.label}
                                  fill={group.color}
                                  stroke={group.color}
                                  fillOpacity={0.6}
                                />
                              );
                            } else {
                              return (
                                <Bar
                                  key={group.id}
                                  dataKey={group.id}
                                  name={group.label}
                                  fill={group.color}
                                  radius={[4, 4, 0, 0]}
                                />
                              );
                            }
                          })}
                        </ComposedChart>
                      );
                    } else if (primaryChartType === "line") {
                      return (
                        <LineChart data={chartConfig.data}>
                          {chartConfig.grid && (
                            <CartesianGrid
                              strokeDasharray="3 3"
                              stroke="#e5e7eb"
                            />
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
                          {chartConfig.groups.map((group) => (
                            <Line
                              key={group.id}
                              type="monotone"
                              dataKey={group.id}
                              name={group.label}
                              stroke={group.color}
                              strokeWidth={2}
                              dot={{ fill: group.color, r: 4 }}
                              activeDot={{ r: 6 }}
                            />
                          ))}
                        </LineChart>
                      );
                    } else if (primaryChartType === "area") {
                      return (
                        <AreaChart data={chartConfig.data}>
                          {chartConfig.grid && (
                            <CartesianGrid
                              strokeDasharray="3 3"
                              stroke="#e5e7eb"
                            />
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
                          {chartConfig.groups.map((group) => (
                            <Area
                              key={group.id}
                              type="monotone"
                              dataKey={group.id}
                              name={group.label}
                              fill={group.color}
                              stroke={group.color}
                              fillOpacity={0.6}
                            />
                          ))}
                        </AreaChart>
                      );
                    } else {
                      return (
                        <BarChart data={chartConfig.data}>
                          {chartConfig.grid && (
                            <CartesianGrid
                              strokeDasharray="3 3"
                              stroke="#e5e7eb"
                            />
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
                          {chartConfig.groups.map((group) => (
                            <Bar
                              key={group.id}
                              dataKey={group.id}
                              name={group.label}
                              fill={group.color}
                              radius={[4, 4, 0, 0]}
                            />
                          ))}
                        </BarChart>
                      );
                    }
                  })()
                ) : // Render default revenue/expense chart
                chartConfig.type === "line" ? (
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
                          // Check if new list config is active and use listComparisonPeriodKey, otherwise use chart comparison
                          const isNewListConfigActive =
                            rawData &&
                            (listAggregationMode ||
                              listPeriodKey ||
                              listDimensionType ||
                              listAccountClassification);
                          const shouldShowComparison = isNewListConfigActive
                            ? listComparisonPeriodKey &&
                              listComparisonPeriodKey !== "none" &&
                              deltaMap.size > 0
                            : resolvedComparisonPeriod && deltaMap.size > 0;

                          if (shouldShowComparison) {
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
