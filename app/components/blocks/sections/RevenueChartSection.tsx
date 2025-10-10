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
  metricsConfig?: Record<string, { chartType: string; color: string }>;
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

  // Generate data points for the selected metric
  const generateMetricData = (metricId: string): MetricData => {
    if (!financialData) {
      return {
        id: metricId,
        label:
          metricId === "revenue"
            ? "Revenue"
            : metricId === "grossProfit"
              ? "Gross Profit"
              : "Net Profit",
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
        if (chartConfig?.dateRange) {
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


    return {
      id: metricId,
      label:
        metricId === "revenue"
          ? "Revenue"
          : metricId === "grossProfit"
            ? "Gross Profit"
            : "Net Profit",
      chartType:
        (chartConfig?.metricsConfig?.[metricId]?.chartType as
          | "line"
          | "bar"
          | "area") ||
        chartConfig?.chartType ||
        "line",
      data: dataPoints as Array<{
        date: string;
        value: number;
        month: number;
        year: number;
        shortDate: string;
        isYearly?: boolean;
      }>,
      color:
        chartConfig?.metricsConfig?.[metricId]?.color ||
        chartConfig?.chartColor ||
        getMetricColor(metricId),
      currencyCode: "USD",
    };
  };

  // Generate all metric data points
  const allMetricsData = selectedMetrics.map((metricId) =>
    generateMetricData(metricId)
  );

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
          <div className="min-h-[300px] h-full flex flex-col">
            <ChartComponent
              canEdit={canEdit}
              loggedIn={loggedIn || true}
              metrics={allMetricsData}
              yearRange={selectedPeriod?.year || new Date().getFullYear().toString()}
              showLegend={chartConfig?.showLegend ?? true}
              showGrid={chartConfig?.showGrid ?? true}
              disableInteraction={true}
            />
          </div>

          {/* Summary Cards - Conditional based on showSummary */}
          {(chartConfig?.showSummary ?? true) && (
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="p-3 bg-muted/50 dark:bg-muted/50 rounded-lg">
                <div className="text-sm text-muted-foreground dark:text-muted-foreground">Revenue</div>
                <div className="mt-1 text-lg font-semibold" style={{ color: getMetricColor('revenue') }}>
                  {formatCurrency(summaryValues.revenue, 'USD')}
                </div>
              </div>
              <div className="p-3 bg-muted/50 dark:bg-muted/50 rounded-lg">
                <div className="text-sm text-muted-foreground dark:text-muted-foreground">
                  Gross Profit
                </div>
                <div
                  className="mt-1 text-lg font-semibold"
                  style={{ color: getMetricColor("grossProfit") }}
                >
                  {formatCurrency(summaryValues.grossProfit, "USD")}
                </div>
              </div>
              <div className="p-3 bg-muted/50 dark:bg-muted/50 rounded-lg">
                <div className="text-sm text-muted-foreground dark:text-muted-foreground">
                  Net Profit
                </div>
                <div
                  className="mt-1 text-lg font-semibold"
                  style={{ color: getMetricColor("netProfit") }}
                >
                  {formatCurrency(summaryValues.netProfit, "USD")}
                </div>
              </div>
            </div>
          )}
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
    <div className="report-section">
      <Card className="border-none shadow-none bg-card dark:bg-card">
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
        <CardContent className="p-0">
          {/* Shared chart content */}
          {chartContent}
        </CardContent>
      </Card>
    </div>
  );
}
