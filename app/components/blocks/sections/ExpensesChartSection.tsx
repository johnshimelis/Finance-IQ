import React, { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useFinanceData } from "@/app/finance-report/contexts/FinanceDataContext";
import ChartComponent from "@/components/chart-component";
import EditableContent from '../EditableContent';
import { formatCurrency } from "@/lib/utils";
import { type SelectedPeriod } from "@/app/components/blocks/utils/financialDataService";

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

// Remove duplicate interface definition - use the one from utils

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

interface ExpensesChartSectionProps {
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

// Get color based on expenses metric - using yellow/amber theme
const getMetricColor = (metricId: string) => {
  switch (metricId) {
    case "expenses":
      return "#f59e0b"; // amber-500 - main expenses color
    case "operatingExpenses":
      return "#d97706"; // amber-600 - operating expenses
    case "expensesPercentage":
      return "#f97316"; // orange-500 - expenses as % of revenue
    case "expensesGrowth":
      return "#ea580c"; // orange-600 - YoY expenses growth
    case "adminExpenses":
      return "#fb923c"; // orange-400 - administrative expenses
    case "salesExpenses":
      return "#fed7aa"; // orange-200 - sales & marketing expenses
    default:
      return "#f59e0b"; // amber-500
  }
};

export default function ExpensesChartSection({
  mode = 'block',
  data: propsData,
  canEdit,
  loggedIn = true,
  reportData,
  onContentChange,
  selectedPeriod,
  chartConfig,
  title,
  description,
}: ExpensesChartSectionProps) {
  const { financialData: contextFinancialData } = useFinanceData();

  // Use prop data in standalone mode, context data in block mode
  const financialData = mode === 'standalone' ? propsData : contextFinancialData;
  // Use chartConfig.metricsToShow if available, otherwise show expenses metrics by default
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>(
    chartConfig?.metricsToShow || ["expenses", "expensesPercentage"]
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
      const quarterStartMonths: Record<number, number> = {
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

  // Extract expenses-related metrics from financial data
  const extractMetricValue = (data: any[], metricId: string): number => {
    if (!data || !Array.isArray(data)) return 0;
    switch (metricId) {
      case "expenses":
        // Sum all expense entries (Operating Expenses, Other Expenses, etc.)
        return data
          .filter(
            (item) =>
              item.account_type === "Operating Expenses" ||
              item.account_type === "Expense" ||
              item.account_type === "Other Expenses" ||
              item.account_type === "Interest Expenses" ||
              item.account_type === "Tax Expenses"
          )
          .reduce(
            (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
            0
          );

      case "operatingExpenses":
        // Only operating expenses
        return data
          .filter((item) => item.account_type === "Operating Expenses")
          .reduce(
            (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
            0
          );

      case "expensesPercentage":
        // Expenses as percentage of revenue
        const expenses = extractMetricValue(data, "expenses");
        const revenue = data
          .filter((item) => item.account_type === "Income")
          .reduce(
            (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
            0
          );
        return revenue > 0 ? (expenses / revenue) * 100 : 0;

      case "expensesGrowth":
        // For now, return 0 - this would require historical comparison
        return 0;

      case "adminExpenses":
        // Administrative expenses (subset of operating expenses)
        return data
          .filter(
            (item) =>
              item.account_type === "Operating Expenses" &&
              (item.account_name?.toLowerCase().includes("admin") ||
                item.account_name?.toLowerCase().includes("general") ||
                item.account_name?.toLowerCase().includes("office"))
          )
          .reduce(
            (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
            0
          );

      case "salesExpenses":
        // Sales and marketing expenses
        return data
          .filter(
            (item) =>
              item.account_type === "Operating Expenses" &&
              (item.account_name?.toLowerCase().includes("sales") ||
                item.account_name?.toLowerCase().includes("marketing") ||
                item.account_name?.toLowerCase().includes("advertising"))
          )
          .reduce(
            (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
            0
          );

      default:
        return 0;
    }
  };

  // Generate data points for the selected metric
  const generateMetricData = (metricId: string): MetricData => {
    if (!financialData) {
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
        currencyCode:
          metricId === "expensesPercentage" || metricId === "expensesGrowth"
            ? "%"
            : "USD",
      };
    }

    // Get current period year for filtering (use current year if selectedPeriod not provided)
    const currentYear = selectedPeriod ? parseInt(selectedPeriod.year) : new Date().getFullYear();

    // Get all the data points from context - filter by date range if provided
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

        // Apply date range filtering if specified (matching revenue chart logic)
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

        // Get the financial data for this month/year
        const monthData = financialData[key];
        if (!monthData || !Array.isArray(monthData)) {
          return null;
        }

        // Extract metric value for this period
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
      label: getMetricLabel(metricId),
      chartType:
        (chartConfig?.metricsConfig?.[metricId]?.chartType as
          | "line"
          | "bar"
          | "area") ||
        chartConfig?.chartType ||
        "line",
      data: dataPoints,
      color:
        chartConfig?.metricsConfig?.[metricId]?.color ||
        chartConfig?.chartColor ||
        getMetricColor(metricId),
      currencyCode:
        metricId === "expensesPercentage" || metricId === "expensesGrowth"
          ? "%"
          : "USD",
    };
  };

  // Helper function to get metric labels
  const getMetricLabel = (metricId: string): string => {
    switch (metricId) {
      case "expenses":
        return "Total Expenses";
      case "operatingExpenses":
        return "Operating Expenses";
      case "expensesPercentage":
        return "Expenses % of Revenue";
      case "expensesGrowth":
        return "YoY Expenses Growth";
      case "adminExpenses":
        return "Administrative Expenses";
      case "salesExpenses":
        return "Sales & Marketing Expenses";
      default:
        return metricId;
    }
  };

  // Generate all metrics data for chart component
  const chartMetrics = selectedMetrics.map((metricId) =>
    generateMetricData(metricId)
  );

  // Calculate summary statistics
  // For standalone mode, aggregate across all periods; for block mode, use selected period
  const summaryStats = React.useMemo(() => {
    if (!financialData) return { totalExpenses: 0, expensesPercentage: 0 };

    if (mode === 'standalone' && !selectedPeriod) {
      // Aggregate across all periods for standalone mode
      let totalExpenses = 0;
      let totalRevenue = 0;

      Object.keys(financialData).forEach(key => {
        const periodData = financialData[key];
        totalExpenses += extractMetricValue(periodData, "expenses");
        totalRevenue += extractMetricValue(periodData, "revenue");
      });

      const expensesPercentage = totalRevenue > 0 ? (totalExpenses / totalRevenue) * 100 : 0;

      return {
        totalExpenses,
        expensesPercentage,
      };
    } else if (selectedPeriod) {
      // Use selected period for block mode
      const currentPeriodKey = getCurrentPeriodKey(selectedPeriod);
      const currentPeriodData = financialData[currentPeriodKey];

      return {
        totalExpenses: currentPeriodData ? extractMetricValue(currentPeriodData, "expenses") : 0,
        expensesPercentage: currentPeriodData ? extractMetricValue(currentPeriodData, "expensesPercentage") : 0,
      };
    }

    return { totalExpenses: 0, expensesPercentage: 0 };
  }, [financialData, mode, selectedPeriod]);

  // Shared chart content (used by both modes)
  const chartContent = (
    <>
      {/* Summary Statistics - ABOVE chart */}
      {chartConfig?.showSummary !== false && (
        <div className="grid grid-cols-2 gap-4 p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-100">
          <div className="text-center">
            <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
              {formatCurrency(summaryStats.totalExpenses)}
            </div>
            <div className="text-sm text-muted-foreground">
              Total Expenses
            </div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
              {summaryStats.expensesPercentage.toFixed(1)}%
            </div>
            <div className="text-sm text-muted-foreground">
              % of Revenue
            </div>
          </div>
        </div>
      )}

      {/* Chart Component */}
      <div className="min-h-[300px] h-full w-full flex flex-col">
        <ChartComponent
          loggedIn={loggedIn}
          canEdit={canEdit}
          metrics={chartMetrics}
          yearRange={mode === 'standalone' ? (selectedPeriod?.year || new Date().getFullYear().toString()) : "all"}
          isLoading={false}
          showYearlySummary={false}
          showGrid={chartConfig?.showGrid}
          showLegend={chartConfig?.showLegend}
          disableInteraction={true}
        />
      </div>

      {/* Chart Legend - Custom for Expenses */}
      {chartConfig?.showLegend !== false && chartMetrics.length > 0 && (
        <div className="flex flex-wrap gap-4 justify-center pt-4 border-t border-gray-100">
          {chartMetrics.map((metric) => (
            <div key={metric.id} className="flex items-center gap-2">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: metric.color }}
              />
              <span className="text-sm text-foreground">
                {metric.label}
              </span>
            </div>
          ))}
        </div>
      )}
    </>
  );

  // Standalone mode - no Card wrapper
  if (mode === 'standalone') {
    return (
      <div className="w-full space-y-6">
        {/* Header */}
        <div>
          {canEdit ? (
            <EditableContent
              loggedIn={loggedIn || true}
              canEdit={canEdit}
              initialValue={title || "Expenses Chart Analysis"}
              onSave={(value: string) => onContentChange?.('expensesChartTitle', value)}
              className="text-2xl font-bold text-foreground"
              isTitle={true}
              richText={false}
            />
          ) : (
            <div className="text-2xl font-bold text-foreground">{title || "Expenses Chart Analysis"}</div>
          )}
        </div>
        {description && (
          <div>
            {canEdit ? (
              <EditableContent
                canEdit={canEdit}
                loggedIn={loggedIn || true}
                initialValue={description}
                onSave={(value: string) => onContentChange?.('expensesChartDescription', value)}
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
    <Card className="w-full bg-card dark:bg-card border-none shadow-none">
      <CardHeader className="p-0">
        <CardTitle
          className="text-xl font-semibold text-foreground outline-none"
          contentEditable
          suppressContentEditableWarning
          onBlur={(e) =>
            onContentChange?.(
              "expensesChartTitle",
              e.currentTarget.textContent || "Expenses Chart Analysis"
            )
          }
        >
          {title || "Expenses Chart Analysis"}
        </CardTitle>
        <CardDescription
          className="text-muted-foreground outline-none"
          contentEditable
          suppressContentEditableWarning
          onBlur={(e) =>
            onContentChange?.(
              "expensesChartDescription",
              e.currentTarget.textContent || "Operating expenses trends over time"
            )
          }
        >
          Operating expenses trends over time
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6 border-none p-0">
        {/* Shared chart content */}
        {chartContent}
      </CardContent>
    </Card>
  );
}
