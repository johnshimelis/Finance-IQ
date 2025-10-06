import React from "react";
import ChartComponent from "@/components/chart-component";
import { useFinanceData } from "@/app/finance-report/contexts/FinanceDataContext";
import { formatCurrency } from "@/lib/utils";
import { type SelectedPeriod } from "@/app/components/blocks/utils/financialDataService";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import EditableContent from '../EditableContent';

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

interface COGSChartSectionProps {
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

// Get color based on COGS metric
const getMetricColor = (metricId: string) => {
  switch (metricId) {
    case "cogs":
      return "#ef4444"; // red - main COGS color
    case "cogsPercentage":
      return "#f97316"; // orange - COGS as % of revenue
    case "cogsGrowth":
      return "#dc2626"; // red-600 - YoY COGS growth
    case "materialCosts":
      return "#b91c1c"; // red-700 - material costs
    case "laborCosts":
      return "#991b1b"; // red-800 - labor costs
    default:
      return "#ef4444"; // red
  }
};

export default function COGSChartSection({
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
}: COGSChartSectionProps) {
  const { financialData: contextFinancialData } = useFinanceData();

  // Use prop data in standalone mode, context data in block mode
  const financialData = mode === 'standalone' ? propsData : contextFinancialData;
  // Use chartConfig.metricsToShow if available, otherwise show COGS metrics by default
  const selectedMetrics = chartConfig?.metricsToShow || [
    "cogs",
    "cogsPercentage",
  ];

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

  // Extract COGS-related metrics from financial data
  const extractMetricValue = (data: any[], metricId: string): number => {
    if (!data || !Array.isArray(data)) return 0;

    switch (metricId) {
      case "cogs":
        // Sum all COGS entries
        return data
          .filter(
            (item) =>
              item.account_type === "COGS" ||
              item.account_type === "Cost of Goods Sold"
          )
          .reduce(
            (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
            0
          );

      case "cogsPercentage":
        // COGS as percentage of revenue
        const cogs = extractMetricValue(data, "cogs");
        const revenue = data
          .filter((item) => item.account_type === "Income")
          .reduce(
            (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
            0
          );
        return revenue > 0 ? (cogs / revenue) * 100 : 0;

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
          metricId === "cogsPercentage" || metricId === "cogsGrowth"
            ? "%"
            : "USD",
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
        metricId === "cogsPercentage" || metricId === "cogsGrowth"
          ? "%"
          : "USD",
    };
  };

  // Helper function to get metric labels
  const getMetricLabel = (metricId: string): string => {
    switch (metricId) {
      case "cogs":
        return "Cost of Goods Sold";
      case "cogsPercentage":
        return "COGS % of Revenue";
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
    if (!financialData) return { totalCOGS: 0, cogsPercentage: 0 };

    if (mode === 'standalone' && !selectedPeriod) {
      // Aggregate across all periods for standalone mode
      let totalCOGS = 0;
      let totalRevenue = 0;

      Object.keys(financialData).forEach(key => {
        const periodData = financialData[key];
        totalCOGS += extractMetricValue(periodData, "cogs");
        totalRevenue += extractMetricValue(periodData, "revenue");
      });

      const cogsPercentage = totalRevenue > 0 ? (totalCOGS / totalRevenue) * 100 : 0;

      return {
        totalCOGS,
        cogsPercentage,
      };
    } else if (selectedPeriod) {
      // Use selected period for block mode
      const currentPeriodKey = getCurrentPeriodKey(selectedPeriod);
      const currentPeriodData = financialData[currentPeriodKey];

      return {
        totalCOGS: currentPeriodData ? extractMetricValue(currentPeriodData, "cogs") : 0,
        cogsPercentage: currentPeriodData ? extractMetricValue(currentPeriodData, "cogsPercentage") : 0,
      };
    }

    return { totalCOGS: 0, cogsPercentage: 0 };
  }, [financialData, mode, selectedPeriod]);

  // Shared chart content (used by both modes)
  const chartContent = (
    <>
      {/* Summary Statistics - ABOVE chart */}
      {chartConfig?.showSummary !== false && (
        <div className="grid grid-cols-2 gap-4 p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-100">
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600 dark:text-red-400">
              {formatCurrency(summaryStats.totalCOGS)}
            </div>
            <div className="text-sm text-muted-foreground">Total COGS</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-orange-600">
              {summaryStats.cogsPercentage.toFixed(1)}%
            </div>
            <div className="text-sm text-muted-foreground">% of Revenue</div>
          </div>
        </div>
      )}

      {/* Chart Component */}
      <div className="min-h-[300px] h-full w-full flex flex-col">
        <ChartComponent
          metrics={chartMetrics}
          yearRange={mode === 'standalone' ? (selectedPeriod?.year || new Date().getFullYear().toString()) : "all"}
          isLoading={false}
          showYearlySummary={false}
          showGrid={chartConfig?.showGrid}
          showLegend={chartConfig?.showLegend}
          disableInteraction={true}
        />
      </div>

      {/* Chart Legend - Custom for COGS */}
      {chartConfig?.showLegend !== false && chartMetrics.length > 0 && (
        <div className="flex flex-wrap gap-4 justify-center pt-4 border-t border-gray-100">
          {chartMetrics.map((metric) => (
            <div key={metric.id} className="flex items-center gap-2">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: metric.color }}
              />
              <span className="text-sm text-foreground">{metric.label}</span>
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
              initialValue={title || "COGS Chart Analysis"}
              onSave={(value: string) => onContentChange?.('cogsChartTitle', value)}
              className="text-2xl font-bold text-foreground"
              isTitle={true}
              richText={false}
            />
          ) : (
            <div className="text-2xl font-bold text-foreground">{title || "COGS Chart Analysis"}</div>
          )}
        </div>
        {description && (
          <div>
            {canEdit ? (
              <EditableContent
                canEdit={canEdit}
                loggedIn={loggedIn || true}
                initialValue={description}
                onSave={(value: string) => onContentChange?.('cogsChartDescription', value)}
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
                "cogsChartTitle",
                e.currentTarget.textContent || "COGS Chart Analysis"
              )
            }
          >
            {title || "COGS Chart Analysis"}
          </CardTitle>
          <CardDescription
            className="text-muted-foreground outline-none"
            contentEditable
            suppressContentEditableWarning
            onBlur={(e) =>
              onContentChange?.(
                "cogsChartDescription",
                e.currentTarget.textContent || "Cost of Goods Sold trends over time"
              )
            }
          >
            Cost of Goods Sold trends over time
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Shared chart content */}
      {chartContent}
    </div>
  );
}
