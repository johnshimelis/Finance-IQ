import React, { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import ChartComponent from "@/components/chart-component";
import { type FinancialData } from "@/app/components/blocks/utils/financialDataService";
import { useFinanceData } from "@/app/finance-report/contexts/FinanceDataContext";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { type SelectedPeriod } from "@/app/components/blocks/utils/financialDataService";
import EditableContent from '@/app/components/blocks/EditableContent'

// Interface to match ChartComponent's expected structure
interface MetricData {
  id: string;
  label: string;
  chartType: "line" | "bar" | "area";
  data: Array<{
    date: string;
    value: number;
    month: number;
    year: number;
    shortDate: string;
    isYearly?: boolean;
  }>;
  color: string;
  currencyCode?: string;
}

// Chart configuration interface
interface ChartConfig {
  chartType?: "line" | "bar" | "area";
  chartColor?: string;
  showLegend?: boolean;
  showGrid?: boolean;
  showSummary?: boolean;
  metricsToShow?: string[];
  dateRange?: {
    startDate?: string;
    endDate?: string;
    startMonth?: string;
    endMonth?: string;
  };
  frequency?: string;
  metricsConfig?: Record<string, { chartType: string; color: string; label?: string }>;
}

interface RevenueChartSectionProps {
  // Mode prop to switch between block and standalone
  mode?: 'block' | 'standalone';

  // Standalone mode props
  data?: Record<string, any[]>; // Financial data passed from parent

  // Block mode props (optional when mode='standalone')
  canEdit?: boolean;
  loggedIn?: boolean;
  reportData?: any;
  onContentChange?: (field: string, value: string) => void;
  selectedPeriod?: SelectedPeriod;
  chartConfig?: ChartConfig;
  title?: string;
  description?: string;
  frequencyOverride?: "month" | "quarter" | "year";
}


// Get color based on metric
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

export default function RevenueChartSection({
  mode = 'block',
  data: propsData,
  canEdit,
  loggedIn,
  reportData,
  onContentChange,
  selectedPeriod,
  chartConfig,
  title,
  description,
  frequencyOverride,
}: RevenueChartSectionProps) {
  const { financialData: contextFinancialData } = useFinanceData();

  // Use prop data in standalone mode, context data in block mode
  const financialData = mode === 'standalone' ? propsData : contextFinancialData;
  // Use chartConfig.metricsToShow if available, otherwise show all metrics by default
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>(
    chartConfig?.metricsToShow || ["revenue", "grossProfit", "netProfit"]
  );

  // Update selectedMetrics when chartConfig changes
  useEffect(() => {
    if (chartConfig?.metricsToShow) {
      setSelectedMetrics(chartConfig.metricsToShow);
    }
  }, [chartConfig?.metricsToShow]);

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
      const monthIndex = parseInt(period.month) - 1;
      if (monthIndex >= 0 && monthIndex < monthNames.length) {
        month = monthNames[monthIndex];
      } else {
        console.warn(
          `Invalid month index: ${monthIndex}, using january as fallback`
        );
        month = "january";
      }
    }

    return `${month}-${period.year}`;
  };

  // Extract total revenue, gross profit, and net profit from financial data
  const extractMetricValue = (data: any[], metricId: string): number => {
    if (!data || !Array.isArray(data)) return 0;

    switch (metricId) {
      case "revenue":
        // Sum all income entries
        return data
          .filter((item) => item.account_type === "Income")
          .reduce(
            (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
            0
          );

      case "grossProfit":
        // Revenue - COGS
        const revenue = extractMetricValue(data, "revenue");
        const cogs = data
          .filter((item) => item.account_type === "COGS")
          .reduce(
            (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
            0
          );
        return revenue - cogs;

      case "netProfit":
        // Revenue - COGS - Expenses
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

  // Determine frequency from override or saved config
  const appliedFrequency =
    frequencyOverride || (chartConfig as any)?.frequency || "month";
  
  // Generate data points for the selected metric
  // Pass frequency as parameter to ensure it's always current
  const generateMetricData = React.useCallback((metricId: string, frequencyOverride?: string): MetricData => {
    // Use frequencyOverride if provided, otherwise use currentFrequency from closure
    // But prefer the override since it's passed explicitly
    const frequencyToUse = frequencyOverride !== undefined ? frequencyOverride : appliedFrequency;
    if (!financialData) {
      // Helper function to get metric label
      const getMetricLabel = (id: string): string => {
        // Comprehensive label map - this is the source of truth for correct labels
        const labelMap: Record<string, string> = {
          revenue: "Revenue",
          grossProfit: "Gross Profit",
          netProfit: "Net Profit",
          fixedCOGS: "Fixed COGS",
          variableCOGS: "Variable COGS",
          depreciation: "Depreciation",
          costOfGoodsSold: "Cost of Goods Sold",
          fixedExpenses: "Fixed Expenses",
          totalRevenue: "Total Revenue",
          grossProfitMargin: "Gross Profit Margin",
          operatingProfitMargin: "Operating Profit Margin",
          profitabilityRatio: "Profitability Ratio",
          expenseToRevenueRatio: "Expense-to-Revenue Ratio",
          netProfitAfterTaxMargin: "Net Profit After Tax Margin",
          cashAndEquivalents: "Cash & Equivalents",
          accountsReceivable: "Accounts Receivable",
          inventory: "Inventory",
          workInProgress: "Work In Progress",
          otherCurrentAssets: "Other Current Assets",
          totalCurrentAssets: "Total Current Assets",
          athleticShoes: "ATHLETIC SHOES",
          dressCasualShoes: "DRESS/CASUAL SHOES",
          insertsOthers: "Inserts & Others",
          generalWasRetail: "General was Retail",
        };
        
        // Always use the labelMap as the source of truth to ensure correct labels
        // This ensures "Variable COGS" and "Fixed COGS" show correctly, not "Net Profit"
        if (labelMap[id]) {
          return labelMap[id];
        }
        
        // If not in labelMap, try metricsConfig (but only if it matches expected format)
        const metricConfig = chartConfig?.metricsConfig?.[id] as any;
        if (metricConfig?.label && metricConfig.label.trim() !== "") {
          // Validate that the saved label is reasonable (not a duplicate of another metric)
          // For now, we'll trust the labelMap over saved labels to ensure correctness
          return metricConfig.label;
        }
        
        // Fallback: format the ID
        return id.charAt(0).toUpperCase() + id.slice(1).replace(/([A-Z])/g, " $1").trim();
      };

      return {
        id: metricId,
        label: getMetricLabel(metricId),
        chartType:
          (chartConfig?.metricsConfig?.[metricId]?.chartType as
            | "line"
            | "bar"
            | "area") ||
          chartConfig?.chartType ||
          "line",
        data: [],
        color:
          chartConfig?.metricsConfig?.[metricId]?.color ||
          chartConfig?.chartColor ||
          getMetricColor(metricId),
        currencyCode: "USD",
      };
    }

    // Get all the data points from financial data - filter by date range if provided
    let dataPoints = Object.keys(financialData)
      .filter((key) => {
        // Ensure the key has the correct format (month-year)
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
        const date = new Date(yearNumber, monthIndex); // monthIndex is 0-based for Date constructor

        // Apply date range filtering if specified
        // First check dateRangeType to determine the range, then apply dateRange if provided
        const dateRangeType = (chartConfig as any)?.dateRangeType || "currentFinancialYear";
        const financialYear = (chartConfig as any)?.financialYear ? parseInt((chartConfig as any).financialYear) : new Date().getFullYear();
        
        // Calculate date range based on dateRangeType if dateRange is not explicitly provided
        let effectiveStartMonth: string | null = null;
        let effectiveEndMonth: string | null = null;
        
        if (chartConfig?.dateRange?.startMonth && chartConfig?.dateRange?.endMonth) {
          // Use explicit dateRange if provided
          effectiveStartMonth = chartConfig.dateRange.startMonth;
          effectiveEndMonth = chartConfig.dateRange.endMonth;
        } else if (dateRangeType === "currentFinancialYear") {
          // Financial year typically runs from July to June (adjust if your system uses different months)
          // For now, assume calendar year (Jan-Dec) - adjust based on your financial year start
          const startMonthName = "january";
          const endMonthName = "december";
          effectiveStartMonth = `${startMonthName}-${financialYear}`;
          effectiveEndMonth = `${endMonthName}-${financialYear}`;
        } else if (dateRangeType === "calendarYear") {
          const startMonthName = "january";
          const endMonthName = "december";
          effectiveStartMonth = `${startMonthName}-${financialYear}`;
          effectiveEndMonth = `${endMonthName}-${financialYear}`;
        } else if (dateRangeType === "allTime") {
          // No filtering for all time
          effectiveStartMonth = null;
          effectiveEndMonth = null;
        }
        
        // Apply filtering
        if (effectiveStartMonth || effectiveEndMonth) {
          const currentKeyDate = new Date(yearNumber, monthIndex);

          if (effectiveStartMonth) {
            const [startMonthName, startYear] = effectiveStartMonth.split("-");
            const startMonthIndex = monthNames.indexOf(
              startMonthName.toLowerCase()
            );
            const startKeyDate = new Date(
              parseInt(startYear),
              startMonthIndex
            );
            if (currentKeyDate < startKeyDate) {
              return null;
            }
          }

          if (effectiveEndMonth) {
            const [endMonthName, endYear] = effectiveEndMonth.split("-");
            const endMonthIndex = monthNames.indexOf(
              endMonthName.toLowerCase()
            );
            const endKeyDate = new Date(parseInt(endYear), endMonthIndex);
            if (currentKeyDate > endKeyDate) {
              return null;
            }
          }
        } else if (chartConfig?.dateRange) {
          // Fallback to explicit dateRange if dateRangeType doesn't provide one
          const { startDate, endDate, startMonth, endMonth } =
            chartConfig.dateRange;

          // Handle month-based filtering (preferred)
          if (startMonth || endMonth) {
            // Convert current key to comparable format for proper date comparison
            const currentKeyDate = new Date(yearNumber, monthIndex);

            if (startMonth) {
              const [startMonthName, startYear] = startMonth.split("-");
              const startMonthIndex = monthNames.indexOf(
                startMonthName.toLowerCase()
              );
              const startKeyDate = new Date(
                parseInt(startYear),
                startMonthIndex
              );
              if (currentKeyDate < startKeyDate) {
                return null;
              }
            }

            if (endMonth) {
              const [endMonthName, endYear] = endMonth.split("-");
              const endMonthIndex = monthNames.indexOf(
                endMonthName.toLowerCase()
              );
              const endKeyDate = new Date(parseInt(endYear), endMonthIndex);
              if (currentKeyDate > endKeyDate) {
                return null;
              }
            }
          }
          // Handle date-based filtering (fallback)
          else if (startDate || endDate) {
            const startDateObj = startDate ? new Date(startDate) : null;
            const endDateObj = endDate ? new Date(endDate) : null;

            if (startDateObj && date < startDateObj) return null;
            if (endDateObj && date > endDateObj) return null;
          }
        }

        const monthData = financialData[key];
        const value = extractMetricValue(monthData, metricId);

        const shortMonthNames = [
          "Jan",
          "Feb",
          "Mar",
          "Apr",
          "May",
          "Jun",
          "Jul",
          "Aug",
          "Sep",
          "Oct",
          "Nov",
          "Dec",
        ];

        return {
          date: `${yearNumber}-${monthNumber.toString().padStart(2, "0")}-01`,
          value: value,
          month: monthNumber,
          year: yearNumber,
          shortDate: `${shortMonthNames[monthIndex]} ${yearNumber}`,
          isYearly: false,
        };
      })
      .filter((point) => point !== null) // Remove filtered out points
      .sort(
        (a, b) => new Date(a!.date).getTime() - new Date(b!.date).getTime()
      );

    // Aggregate data based on frequency setting - use frequencyToUse parameter
    const frequency = frequencyToUse;
    let aggregatedDataPoints = dataPoints as Array<{
      date: string;
      value: number;
      month: number;
      year: number;
      shortDate: string;
      isYearly?: boolean;
    }>;

    if (frequency === "quarter") {
      // Group by quarter
      const quarterMap = new Map<string, { values: number[]; dates: string[]; shortDates: string[]; months: number[]; years: number[] }>();
      
      dataPoints.forEach((point) => {
        if (!point) return;
        const quarter = Math.floor((point.month - 1) / 3) + 1;
        const quarterKey = `${point.year}-Q${quarter}`;
        
        if (!quarterMap.has(quarterKey)) {
          quarterMap.set(quarterKey, {
            values: [],
            dates: [],
            shortDates: [],
            months: [],
            years: [],
          });
        }
        
        const quarterData = quarterMap.get(quarterKey)!;
        quarterData.values.push(point.value);
        quarterData.dates.push(point.date);
        quarterData.shortDates.push(point.shortDate);
        quarterData.months.push(point.month);
        quarterData.years.push(point.year);
      });

      aggregatedDataPoints = Array.from(quarterMap.entries()).map(([quarterKey, data]) => {
        const [year, quarter] = quarterKey.split("-Q");
        const yearNum = parseInt(year);
        const quarterNum = parseInt(quarter);
        // Sum values for quarterly aggregation
        const sumValue = data.values.reduce((sum, val) => sum + val, 0);
        const firstMonth = (quarterNum - 1) * 3 + 1;
        
        // For quarterly, show full year (e.g., "Q4 2021")
        const quarterLabel = `Q${quarterNum} ${yearNum}`;

        return {
          date: `${yearNum}-${firstMonth.toString().padStart(2, "0")}-01`,
          value: sumValue,
          month: firstMonth,
          year: yearNum,
          shortDate: quarterLabel,
          isYearly: false,
        };
      }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    } else if (frequency === "year") {
      // Group by year
      const yearMap = new Map<number, { values: number[]; dates: string[]; shortDates: string[]; months: number[] }>();
      
      dataPoints.forEach((point) => {
        if (!point) return;
        if (!yearMap.has(point.year)) {
          yearMap.set(point.year, {
            values: [],
            dates: [],
            shortDates: [],
            months: [],
          });
        }
        
        const yearData = yearMap.get(point.year)!;
        yearData.values.push(point.value);
        yearData.dates.push(point.date);
        yearData.shortDates.push(point.shortDate);
        yearData.months.push(point.month);
      });

      aggregatedDataPoints = Array.from(yearMap.entries()).map(([year, data]) => {
        // Sum values for yearly aggregation
        const sumValue = data.values.reduce((sum, val) => sum + val, 0);
        // For yearly, show full year (e.g., "2021")
        const yearDisplay = year.toString();

        return {
          date: `${year}-01-01`,
          value: sumValue,
          month: 1,
          year: year,
          shortDate: yearDisplay,
          isYearly: false,
        };
      }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    } else {
      // For monthly, format shortDate with 2-digit year (e.g., "Jan 25")
      aggregatedDataPoints = dataPoints.map((point) => {
        if (!point) return null;
        const yearShort = point.year.toString().slice(-2);
        const shortMonthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        return {
          ...point,
          shortDate: `${shortMonthNames[point.month - 1]} ${yearShort}`,
        };
      }).filter((point) => point !== null) as Array<{
        date: string;
        value: number;
        month: number;
        year: number;
        shortDate: string;
        isYearly?: boolean;
      }>;
    }

    // Helper function to get metric label
    const getMetricLabel = (id: string): string => {
      // Comprehensive label map - this is the source of truth for correct labels
      const labelMap: Record<string, string> = {
        revenue: "Revenue",
        grossProfit: "Gross Profit",
        netProfit: "Net Profit",
        fixedCOGS: "Fixed COGS",
        variableCOGS: "Variable COGS",
        depreciation: "Depreciation",
        costOfGoodsSold: "Cost of Goods Sold",
        fixedExpenses: "Fixed Expenses",
        totalRevenue: "Total Revenue",
        grossProfitMargin: "Gross Profit Margin",
        operatingProfitMargin: "Operating Profit Margin",
        profitabilityRatio: "Profitability Ratio",
        expenseToRevenueRatio: "Expense-to-Revenue Ratio",
        netProfitAfterTaxMargin: "Net Profit After Tax Margin",
        cashAndEquivalents: "Cash & Equivalents",
        accountsReceivable: "Accounts Receivable",
        inventory: "Inventory",
        workInProgress: "Work In Progress",
        otherCurrentAssets: "Other Current Assets",
        totalCurrentAssets: "Total Current Assets",
        athleticShoes: "ATHLETIC SHOES",
        dressCasualShoes: "DRESS/CASUAL SHOES",
        insertsOthers: "Inserts & Others",
        generalWasRetail: "General was Retail",
      };
      
      // Always use the labelMap as the source of truth to ensure correct labels
      // This ensures "Variable COGS" and "Fixed COGS" show correctly, not "Net Profit"
      if (labelMap[id]) {
        return labelMap[id];
      }
      
      // If not in labelMap, try metricsConfig (but only if it matches expected format)
      const metricConfig = chartConfig?.metricsConfig?.[id] as any;
      if (metricConfig?.label && metricConfig.label.trim() !== "") {
        // Validate that the saved label is reasonable (not a duplicate of another metric)
        // For now, we'll trust the labelMap over saved labels to ensure correctness
        return metricConfig.label;
      }
      
      // Fallback: format the ID
      return id.charAt(0).toUpperCase() + id.slice(1).replace(/([A-Z])/g, " $1").trim();
    };

    return {
      id: metricId,
      label: getMetricLabel(metricId),
      chartType:
        (chartConfig?.metricsConfig?.[metricId]?.chartType as
          | "line"
          | "bar"
          | "area") ||
        chartConfig?.chartType ||
        "line",
      data: aggregatedDataPoints,
      color:
        chartConfig?.metricsConfig?.[metricId]?.color ||
        chartConfig?.chartColor ||
        getMetricColor(metricId),
      currencyCode: "USD",
    };
  }, [chartConfig, financialData, appliedFrequency]);

  // Generate all metric data points - ensure it updates when frequency changes
  // Use currentFrequency which is extracted at component level
  const allMetricsData = React.useMemo(() => {
    // Force recalculation by including frequency in the computation
    // Pass frequency explicitly to generateMetricData to ensure it uses the latest value
    return selectedMetrics.map((metricId) => {
      return generateMetricData(metricId, appliedFrequency);
    });
  }, [selectedMetrics, appliedFrequency, financialData, generateMetricData]);

  // Calculate summary values for display
  // For standalone mode, aggregate across all periods; for block mode, use selected period
  const summaryValues = React.useMemo(() => {
    if (!financialData) return { revenue: 0, grossProfit: 0, netProfit: 0 };

    if (mode === 'standalone' && !selectedPeriod) {
      // Aggregate across all periods for standalone mode
      let totalRevenue = 0;
      let totalGrossProfit = 0;
      let totalNetProfit = 0;

      Object.keys(financialData).forEach(key => {
        const periodData = financialData[key];
        totalRevenue += extractMetricValue(periodData, "revenue");
        totalGrossProfit += extractMetricValue(periodData, "grossProfit");
        totalNetProfit += extractMetricValue(periodData, "netProfit");
      });

      return {
        revenue: totalRevenue,
        grossProfit: totalGrossProfit,
        netProfit: totalNetProfit,
      };
    } else if (selectedPeriod) {
      // Use selected period for block mode
      const currentPeriodKey = getCurrentPeriodKey(selectedPeriod);
      const currentPeriodData = financialData[currentPeriodKey] || [];

      return {
        revenue: extractMetricValue(currentPeriodData, "revenue"),
        grossProfit: extractMetricValue(currentPeriodData, "grossProfit"),
        netProfit: extractMetricValue(currentPeriodData, "netProfit"),
      };
    }

    return { revenue: 0, grossProfit: 0, netProfit: 0 };
  }, [financialData, mode, selectedPeriod]);

  // Toggle metric visibility
  const toggleMetric = (metricId: string) => {
    setSelectedMetrics((prev) =>
      prev.includes(metricId)
        ? prev.filter((id) => id !== metricId)
        : [...prev, metricId]
    );
  };

  // Shared chart content (used by both modes)
  const chartContent = (
    <>
      {!financialData ? (
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading chart data...</p>
        </div>
      ) : allMetricsData[0]?.data?.length === 0 ? (
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">
            No data available for the selected period
          </p>
        </div>
      ) : (
        <>
          <div className="min-h-[300px] h-full w-full flex flex-col" style={{ overflow: 'visible', padding: '10px', minWidth: '0' }}>
            <ChartComponent
              key={`chart-freq-${appliedFrequency}-metrics-${allMetricsData.length}-data-${allMetricsData[0]?.data?.length || 0}-first-${allMetricsData[0]?.data?.[0]?.shortDate || 'none'}-last-${allMetricsData[0]?.data?.[allMetricsData[0]?.data?.length - 1]?.shortDate || 'none'}`}
              canEdit={canEdit}
              loggedIn={loggedIn || true}
              metrics={allMetricsData}
              yearRange={selectedPeriod?.year || new Date().getFullYear().toString()}
              showLegend={chartConfig?.showLegend ?? true}
              showGrid={chartConfig?.showGrid ?? true}
              disableInteraction={true}
            />
          </div>
        </>
      )}
    </>
  );

  // Standalone mode - no Card wrapper
  if (mode === 'standalone') {
    return (
      <div className="w-full">
        {/* Header */}
        <div className="pb-4">
          {canEdit ? (
            <EditableContent
              loggedIn={loggedIn || true}
              canEdit={canEdit}
              initialValue={title || "Revenue Analysis"}
              onSave={(value: string) => onContentChange?.('revenueChartTitle', value)}
              className="text-2xl font-bold text-foreground"
              isTitle={true}
              richText={false}
            />
          ) : (
            <div className="text-2xl font-bold text-foreground">{title || "Revenue Analysis"}</div>
          )}
        </div>
        {description && (
          <div className="pb-4">
            {canEdit ? (
              <EditableContent
                canEdit={canEdit}
                loggedIn={loggedIn || true}
                initialValue={description}
                onSave={(value: string) => onContentChange?.('revenueChartDescription', value)}
                className="text-sm text-muted-foreground"
                isTitle={false}
                richText={false}
              />
            ) : (
              <div className="text-sm text-muted-foreground">{description}</div>
            )}
          </div>
        )}

        {/* Shared chart content */}
        {chartContent}
      </div>
    );
  }

  // Block mode - with Card wrapper
  return (
    <div className="w-full space-y-6">
      <Card className="border-none shadow-none">
        <CardHeader className="p-0">
          <CardTitle
            className="text-xl font-semibold text-foreground outline-none"
            contentEditable
            suppressContentEditableWarning
            onBlur={(e) =>
              onContentChange?.(
                "revenueChartTitle",
                e.currentTarget.textContent || "Revenue Analysis"
              )
            }
          >
            {title || "Revenue Analysis"}
          </CardTitle>
          <CardDescription
            className="text-muted-foreground outline-none"
            contentEditable
            suppressContentEditableWarning
            onBlur={(e) =>
              onContentChange?.(
                "revenueChartDescription",
                e.currentTarget.textContent || "Revenue growth trends over time"
              )
            }
          >
            Revenue growth trends over time
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Shared chart content */}
      {chartContent}
    </div>
  );
}
