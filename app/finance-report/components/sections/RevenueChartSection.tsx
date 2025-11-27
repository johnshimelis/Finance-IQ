import React, { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import ChartComponent from "@/components/chart-component";
import { type FinancialData } from "../../utils/financialDataService";
import { useFinanceData } from "../../contexts/FinanceDataContext";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { type SelectedPeriod } from "../../utils/financialDataService";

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
  canEdit?: boolean;
  loggedIn?: boolean;
  reportData: any;
  onContentChange: (field: string, value: string) => void;
  selectedPeriod: SelectedPeriod;
  chartConfig?: ChartConfig;
  title?: string;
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
  canEdit,
  loggedIn,
  reportData,
  onContentChange,
  selectedPeriod,
  chartConfig,
  title,
  frequencyOverride,
}: RevenueChartSectionProps) {
  const pathname = usePathname();
  const isNewReportPage = pathname === "/finance-report/new-report" || pathname?.startsWith("/finance-report/new-report");
  const { financialData: contextFinancialData } = useFinanceData();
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
    if (!contextFinancialData) {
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

    // Debug: Log the date range being applied
    if (chartConfig?.dateRange) {
      console.log("Date range filter:", chartConfig.dateRange);
    }

    // Get current period year for filtering
    const currentYear = parseInt(selectedPeriod.year);

    // Get all the data points from context - filter by date range if provided
    let dataPoints = Object.keys(contextFinancialData)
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
          console.log(`Invalid date key format: ${key}`);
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
                console.log(`Filtering out ${key} - before start date`);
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
                console.log(`Filtering out ${key} - after end date`);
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

        const monthData = contextFinancialData[key];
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

        // console.log(`Including data point: ${key} -> ${shortMonthNames[monthIndex]} ${yearNumber} = ${value}`)

        // Format year as 2-digit for new-report page (e.g., "Jan 25" instead of "Jan 2025")
        const yearDisplay = isNewReportPage 
          ? yearNumber.toString().slice(-2) 
          : yearNumber.toString();

        return {
          date: `${yearNumber}-${monthNumber.toString().padStart(2, "0")}-01`,
          value: value,
          month: monthNumber,
          year: yearNumber,
          shortDate: `${shortMonthNames[monthIndex]} ${yearDisplay}`,
          isYearly: false,
        };
      })
      .filter((point) => point !== null) // Remove filtered out points
      .sort(
        (a, b) => new Date(a!.date).getTime() - new Date(b!.date).getTime()
      );

    // Aggregate data based on frequency setting (override takes precedence)
    const frequency =
      frequencyOverride || chartConfig?.frequency || "month";
    let aggregatedDataPoints = dataPoints;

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
        // Sum values for quarterly aggregation (revenue should be summed, not averaged)
        const sumValue = data.values.reduce((sum, val) => sum + val, 0);
        const firstMonth = (quarterNum - 1) * 3 + 1;
        
        const shortMonthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        // For quarterly, always show full year (e.g., "Q4 2021" not "Q4 21")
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
        // Sum values for yearly aggregation (revenue should be summed, not averaged)
        const sumValue = data.values.reduce((sum, val) => sum + val, 0);
        // For yearly, show full year (e.g., "2021" not "21")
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
    }

    // console.log(`Final data points for ${metricId}:`, aggregatedDataPoints.length)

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
      data: aggregatedDataPoints as Array<{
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

  // Get the current period financial data
  const currentPeriodKey = getCurrentPeriodKey(selectedPeriod);
  const currentPeriodData = contextFinancialData?.[currentPeriodKey] || [];

  // Calculate current period values
  const currentRevenue = extractMetricValue(currentPeriodData, "revenue");
  const currentGrossProfit = extractMetricValue(
    currentPeriodData,
    "grossProfit"
  );
  const currentNetProfit = extractMetricValue(currentPeriodData, "netProfit");

  // Toggle metric visibility
  const toggleMetric = (metricId: string) => {
    setSelectedMetrics((prev) =>
      prev.includes(metricId)
        ? prev.filter((id) => id !== metricId)
        : [...prev, metricId]
    );
  };

  return (
    <div className="report-section">
      <Card className="border-none shadow-none bg-card dark:bg-card">
        {!isNewReportPage && (
          <CardHeader className="p-0">
            <CardTitle
              className="text-xl font-semibold text-foreground outline-none"
              contentEditable
              suppressContentEditableWarning
              onBlur={(e) =>
                onContentChange(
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
                onContentChange(
                  "revenueChartDescription",
                  e.currentTarget.textContent || "Revenue growth trends over time"
                )
              }
            >
              Revenue growth trends over time
            </CardDescription>
          </CardHeader>
        )}
        <CardContent className="p-0 relative">
          {isNewReportPage && (
            <div className="absolute top-4 left-4 z-10 pointer-events-none">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {title || "Revenue this financial year"}
              </h3>
            </div>
          )}
          {!contextFinancialData ? (
            <div className="flex items-center justify-center h-64 bg-muted rounded-lg mt-4">
              <div className="text-center">
                <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                <p className="text-muted-foreground">
                  Loading chart data...
                </p>
              </div>
            </div>
          ) : allMetricsData[0]?.data?.length === 0 ? (
            <div className="flex items-center justify-center h-64 bg-muted rounded-lg mt-4">
              <div className="text-center">
                <p className="text-muted-foreground">
                  No data available for the selected period
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="min-h-[300px] h-full flex flex-col">
                <ChartComponent
                  canEdit={canEdit}
                  loggedIn={loggedIn || true}
                  metrics={allMetricsData}
                  yearRange={selectedPeriod.year}
                  showLegend={isNewReportPage ? false : (chartConfig?.showLegend ?? true)}
                  showGrid={chartConfig?.showGrid ?? true}
                  disableInteraction={true}
                />
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
