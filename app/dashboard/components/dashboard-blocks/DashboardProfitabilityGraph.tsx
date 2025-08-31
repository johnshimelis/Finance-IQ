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

interface DashboardProfitabilityGraphProps {
  title?: string;
  description?: string;
  chartConfig?: ChartConfig;
}

// Get color based on metric type
const getMetricColor = (metricId: string) => {
  switch (metricId) {
    case "grossProfit":
      return "#10b981"; // green
    case "operatingProfit":
      return "#059669"; // emerald
    case "netProfit":
      return "#16a34a"; // green-600
    case "ebitda":
      return "#3b82f6"; // blue
    case "operatingMargin":
      return "#8b5cf6"; // violet
    case "netMargin":
      return "#06b6d4"; // cyan
    default:
      return "#6b7280"; // gray
  }
};

export default function DashboardProfitabilityGraph({
  title = "Profitability Trends",
  description = "Profitability metrics and trends across the selected time period",
  chartConfig,
}: DashboardProfitabilityGraphProps) {
  const { financialData, selectedPeriod } = useBoardFinanceContext();

  // Debug logging to verify data source
  console.log("=== DashboardProfitabilityGraph Debug ===");
  console.log("financialData:", financialData);
  console.log("financialData type:", typeof financialData);
  console.log(
    "financialData keys:",
    financialData ? Object.keys(financialData) : "No data"
  );
  if (financialData) {
    console.log("Number of periods:", Object.keys(financialData).length);
    console.log("Available periods:", Object.keys(financialData));
  }
  console.log("selectedPeriod:", selectedPeriod);
  console.log("=== End Debug ===");

  // Use chartConfig.metricsToShow if available, otherwise show all metrics by default
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>(
    chartConfig?.metricsToShow || [
      "grossProfit",
      "operatingProfit",
      "netProfit",
    ]
  );

  // Update selectedMetrics when chartConfig changes
  useEffect(() => {
    if (chartConfig?.metricsToShow) {
      setSelectedMetrics(chartConfig.metricsToShow);
    }
  }, [chartConfig?.metricsToShow]);

  // Calculate profitability metrics from financial data
  const calculateMetric = (data: any[], metricId: string): number => {
    if (!data || !Array.isArray(data)) return 0;

    const revenue = data
      .filter((item) => item.account_type === "Income")
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    const cogs = data
      .filter((item) => item.account_type === "COGS")
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    const expenses = data
      .filter((item) => item.account_type === "Expense")
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    const depreciation = data
      .filter(
        (item) =>
          item.account_type === "Expense" &&
          (item.account_name || "").toLowerCase().includes("depreciation")
      )
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    const amortization = data
      .filter(
        (item) =>
          item.account_type === "Expense" &&
          (item.account_name || "").toLowerCase().includes("amortization")
      )
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    const interest = data
      .filter(
        (item) =>
          item.account_type === "Expense" &&
          (item.account_name || "").toLowerCase().includes("interest")
      )
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    const taxes = data
      .filter(
        (item) =>
          item.account_type === "Expense" &&
          (item.account_name || "").toLowerCase().includes("tax")
      )
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    switch (metricId) {
      case "grossProfit":
        return revenue - cogs;

      case "operatingProfit":
        return revenue - cogs - expenses;

      case "netProfit":
        return revenue - cogs - expenses - interest - taxes;

      case "ebitda":
        return revenue - cogs - expenses + depreciation + amortization;

      case "operatingMargin":
        return revenue > 0 ? ((revenue - cogs - expenses) / revenue) * 100 : 0;

      case "netMargin":
        return revenue > 0
          ? ((revenue - cogs - expenses - interest - taxes) / revenue) * 100
          : 0;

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
          metricId === "grossProfit"
            ? "Gross Profit"
            : metricId === "operatingProfit"
            ? "Operating Profit"
            : metricId === "netProfit"
            ? "Net Profit"
            : metricId === "ebitda"
            ? "EBITDA"
            : metricId === "operatingMargin"
            ? "Operating Margin"
            : metricId === "netMargin"
            ? "Net Margin"
            : metricId,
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
        currencyCode: metricId.includes("Margin") ? undefined : "USD",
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
        const value = calculateMetric(periodData, metricId);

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
        metricId === "grossProfit"
          ? "Gross Profit"
          : metricId === "operatingProfit"
          ? "Operating Profit"
          : metricId === "netProfit"
          ? "Net Profit"
          : metricId === "ebitda"
          ? "EBITDA"
          : metricId === "operatingMargin"
          ? "Operating Margin"
          : metricId === "netMargin"
          ? "Net Margin"
          : metricId,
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
      currencyCode: metricId.includes("Margin") ? undefined : "USD",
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

    // Calculate growth rate (first to last period)
    const firstValue = allValues[0];
    const lastValue = allValues[allValues.length - 1];
    const growthRate =
      firstValue > 0 ? ((lastValue - firstValue) / firstValue) * 100 : 0;

    const isPercentage = selectedMetrics[0]?.includes("Margin");
    return {
      total: isPercentage ? `${total.toFixed(1)}%` : formatCurrency(total),
      average: isPercentage
        ? `${average.toFixed(1)}%`
        : formatCurrency(average),
      max: isPercentage ? `${max.toFixed(1)}%` : formatCurrency(max),
      min: isPercentage ? `${min.toFixed(1)}%` : formatCurrency(min),
      growthRate: growthRate.toFixed(1),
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
            {/* Data source indicator */}
            <div
              className={`px-2 py-1 text-xs rounded ${
                financialData &&
                Object.keys(financialData).length > 0 &&
                Object.keys(financialData)[0]?.includes("demo")
                  ? "bg-yellow-100 text-yellow-700"
                  : "bg-green-100 text-green-700"
              }`}
            >
              {financialData &&
              Object.keys(financialData).length > 0 &&
              Object.keys(financialData)[0]?.includes("demo")
                ? "Demo Data"
                : "Database Data"}
            </div>
            {[
              "grossProfit",
              "operatingProfit",
              "netProfit",
              "ebitda",
              "operatingMargin",
              "netMargin",
            ].map((metricId) => (
              <button
                key={metricId}
                onClick={() => handleMetricToggle(metricId)}
                className={`px-2 py-1 text-xs rounded ${
                  selectedMetrics.includes(metricId)
                    ? "bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-300"
                    : "bg-secondary dark:bg-gray-600 text-muted-foreground"
                }`}
              >
                {metricId === "grossProfit"
                  ? "GP"
                  : metricId === "operatingProfit"
                  ? "OP"
                  : metricId === "netProfit"
                  ? "NP"
                  : metricId === "ebitda"
                  ? "EBITDA"
                  : metricId === "operatingMargin"
                  ? "OM"
                  : metricId === "netMargin"
                  ? "NM"
                  : metricId}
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
              <div className="text-1xl font-bold text-green-600 dark:text-green-400">
                {summaryStats.average}
              </div>
              <div className="text-xs text-muted-foreground">
                Average
              </div>
            </div>
            <div className="text-center">
              <div className="text-1xl font-bold text-blue-600 dark:text-blue-400">
                {summaryStats.max}
              </div>
              <div className="text-xs text-muted-foreground">
                Peak
              </div>
            </div>
            <div className="text-center">
              <div className="text-1xl font-bold text-red-600 dark:text-red-400">
                {summaryStats.min}
              </div>
              <div className="text-xs text-muted-foreground">
                Low
              </div>
            </div>
            <div className="text-center">
              <div className="text-1xl font-bold text-orange-600">
                {summaryStats.growthRate}%
              </div>
              <div className="text-xs text-muted-foreground">
                Growth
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
        </div>

        {/* Data verification section for debugging */}
        {process.env.NODE_ENV === "development" && (
          <div className="mt-4 p-3 bg-muted rounded text-xs">
            <div className="font-semibold mb-2">
              Data Verification (Dev Mode):
            </div>
            <div>
              Data Source:{" "}
              {financialData &&
              Object.keys(financialData).length > 0 &&
              Object.keys(financialData)[0]?.includes("demo")
                ? "Demo"
                : "Database"}
            </div>
            <div>
              Periods Available:{" "}
              {financialData ? Object.keys(financialData).length : 0}
            </div>
            <div>Selected Metrics: {selectedMetrics.join(", ")}</div>
            <div>
              Period Names:{" "}
              {financialData ? Object.keys(financialData).join(", ") : "None"}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
