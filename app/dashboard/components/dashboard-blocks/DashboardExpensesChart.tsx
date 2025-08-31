import React, { useState, useEffect, useMemo } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import ChartComponent from "@/components/chart-component";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";
import { formatCurrency } from "@/lib/utils";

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
  metricsConfig?: Record<string, { chartType: string; color: string }>;
}

interface DashboardExpensesChartProps {
  title?: string;
  description?: string;
  chartConfig?: ChartConfig;
}

// Get color based on metric
const getMetricColor = (metricId: string) => {
  switch (metricId) {
    case "totalExpenses":
      return "#7c3aed"; // violet-600
    case "operatingExpenses":
      return "#8b5cf6"; // violet-500
    case "expensesPercentage":
      return "#a855f7"; // purple-500
    case "expensesTrend":
      return "#9333ea"; // purple-600
    default:
      return "#7c3aed"; // violet-600
  }
};

export default function DashboardExpensesChart({
  title = "Operating Expenses Analysis",
  description = "Expenses trends and analysis across the selected time period",
  chartConfig,
}: DashboardExpensesChartProps) {
  const { financialData, selectedPeriod } = useBoardFinanceContext();

  // Use chartConfig.metricsToShow if available, otherwise show all metrics by default
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>(
    chartConfig?.metricsToShow || ["totalExpenses", "expensesPercentage"]
  );

  // Update selectedMetrics when chartConfig changes
  useEffect(() => {
    if (chartConfig?.metricsToShow) {
      setSelectedMetrics(chartConfig.metricsToShow);
    }
  }, [chartConfig?.metricsToShow]);

  // Extract expenses-related metrics from financial data
  const extractMetricValue = (data: any[], metricId: string): number => {
    if (!data || !Array.isArray(data)) return 0;

    switch (metricId) {
      case "totalExpenses":
        // Sum all expense entries (excluding COGS)
        const expenseAccounts = data.filter(
          (item) => item.account_type === "Expense"
        );
        if (expenseAccounts.length > 0) {
          return expenseAccounts.reduce(
            (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
            0
          );
        } else {
          // If no expense accounts found, return 0
          return 0;
        }

      case "operatingExpenses":
        // Sum operating expenses (excluding COGS and non-operating items)
        const operatingExpenseAccounts = data.filter(
          (item) =>
            item.account_type === "Expense" &&
            !item.account_name?.toLowerCase().includes("interest") &&
            !item.account_name?.toLowerCase().includes("tax")
        );
        if (operatingExpenseAccounts.length > 0) {
          return operatingExpenseAccounts.reduce(
            (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
            0
          );
        } else {
          // If no operating expense accounts found, return 0
          return 0;
        }

      case "expensesPercentage":
        // Expenses as percentage of revenue
        const expenses = data
          .filter((item) => item.account_type === "Expense")
          .reduce(
            (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
            0
          );
        const revenue = data
          .filter((item) => item.account_type === "Income")
          .reduce(
            (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
            0
          );

        // If no revenue, expenses percentage is 0
        if (revenue === 0) return 0;

        // If no expenses, expenses percentage is 0%
        if (expenses === 0) return 0;

        return (expenses / revenue) * 100;

      case "expensesTrend":
        // Expenses trend over time
        const trendExpenseAccounts = data.filter(
          (item) => item.account_type === "Expense"
        );
        if (trendExpenseAccounts.length > 0) {
          return trendExpenseAccounts.reduce(
            (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
            0
          );
        } else {
          // If no expense accounts found, return 0
          return 0;
        }

      default:
        return 0;
    }
  };

  // Generate data points for the selected metric across the entire time period
  const generateMetricData = (metricId: string): MetricData => {
    if (!financialData) {
      return {
        id: metricId,
        label:
          metricId === "totalExpenses"
            ? "Total Expenses"
            : metricId === "operatingExpenses"
            ? "Operating Expenses"
            : metricId === "expensesPercentage"
            ? "Expenses % of Revenue"
            : "Expenses Trend",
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
        currencyCode: metricId === "expensesPercentage" ? undefined : "USD",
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
      .filter((point) => point !== null) as Array<{
      date: string;
      value: number;
      month: number;
      year: number;
      shortDate: string;
      isYearly?: boolean;
    }>;

    return {
      id: metricId,
      label:
        metricId === "totalExpenses"
          ? "Total Expenses"
          : metricId === "operatingExpenses"
          ? "Operating Expenses"
          : metricId === "expensesPercentage"
          ? "Expenses % of Revenue"
          : "Expenses Trend",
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
      currencyCode: metricId === "expensesPercentage" ? undefined : "USD",
    };
  };

  // Generate chart data for all selected metrics
  const chartData = useMemo(() => {
    return selectedMetrics.map((metricId) => generateMetricData(metricId));
  }, [selectedMetrics, financialData, chartConfig]);

  // Calculate summary statistics
  const summaryStats = useMemo(() => {
    if (!chartData.length || !chartData[0].data.length) return null;

    const allValues = chartData[0].data.map((point) => point.value);
    const total = allValues.reduce((sum, val) => sum + val, 0);
    const average = total / allValues.length;
    const max = Math.max(...allValues);
    const min = Math.min(...allValues);

    // Calculate trend (first to last period)
    const firstValue = allValues[0];
    const lastValue = allValues[allValues.length - 1];
    const trend =
      firstValue > 0 ? ((lastValue - firstValue) / firstValue) * 100 : 0;

    return {
      total: selectedMetrics.includes("expensesPercentage")
        ? `${total.toFixed(1)}%`
        : formatCurrency(total),
      average: selectedMetrics.includes("expensesPercentage")
        ? `${average.toFixed(1)}%`
        : formatCurrency(average),
      max: selectedMetrics.includes("expensesPercentage")
        ? `${max.toFixed(1)}%`
        : formatCurrency(max),
      min: selectedMetrics.includes("expensesPercentage")
        ? `${min.toFixed(1)}%`
        : formatCurrency(min),
      trend: trend.toFixed(1),
      periods: allValues.length,
    };
  }, [chartData, selectedMetrics]);

  // Handle metric selection changes
  const handleMetricToggle = (metricId: string) => {
    setSelectedMetrics((prev) =>
      prev.includes(metricId)
        ? prev.filter((id) => id !== metricId)
        : [...prev, metricId]
    );
  };

  if (!financialData) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-64">
            <p className="text-muted-foreground">
              No financial data available
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          {title}
          <div className="flex items-center space-x-2">
            {[
              "totalExpenses",
              "operatingExpenses",
              "expensesPercentage",
              "expensesTrend",
            ].map((metricId) => (
              <button
                key={metricId}
                onClick={() => handleMetricToggle(metricId)}
                className={`px-2 py-1 text-xs rounded ${
                  selectedMetrics.includes(metricId)
                    ? "bg-purple-100 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300"
                    : "bg-secondary dark:bg-gray-600 text-muted-foreground"
                }`}
              >
                {metricId === "totalExpenses"
                  ? "Total"
                  : metricId === "operatingExpenses"
                  ? "Operating"
                  : metricId === "expensesPercentage"
                  ? "Expenses %"
                  : "Trend"}
              </button>
            ))}
          </div>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {summaryStats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center">
              <div className="text-1xl font-bold text-purple-600">
                {summaryStats.total}
              </div>
              <div className="text-xs text-muted-foreground">
                Total
              </div>
            </div>
            <div className="text-center">
              <div className="text-1xl font-bold text-violet-600">
                {summaryStats.average}
              </div>
              <div className="text-xs text-muted-foreground">
                Average
              </div>
            </div>
            <div className="text-center">
              <div className="text-1xl font-bold text-purple-700">
                {summaryStats.max}
              </div>
              <div className="text-xs text-muted-foreground">
                Peak
              </div>
            </div>
            <div className="text-center">
              <div className="text-1xl font-bold text-purple-800">
                {summaryStats.trend}%
              </div>
              <div className="text-xs text-muted-foreground">
                Trend
              </div>
            </div>
          </div>
        )}

        <div className="h-64">
          <ChartComponent
            metrics={chartData}
            yearRange="2024"
            height={250}
            showLegend={chartConfig?.showLegend !== false}
            showGrid={chartConfig?.showGrid !== false}
          />
        </div>

        <div className="mt-4 text-xs text-muted-foreground text-center">
          Data from {summaryStats?.periods || 0} periods across the selected
          time range
          {chartData[0]?.data.every((point) => point.value === 0) && (
            <div className="mt-2 text-amber-600">
              Note: No expense accounts found. Chart shows $0 values.
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
