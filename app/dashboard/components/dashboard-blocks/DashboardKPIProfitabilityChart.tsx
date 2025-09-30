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
  kpisToShow?: string[];
  kpiConfig?: Record<string, { chartType: string; color: string }>;
}

interface DashboardKPIProfitabilityChartProps {
  title?: string;
  description?: string;
  chartConfig?: ChartConfig;
}

// Get color based on KPI type
const getKPIColor = (kpiId: string) => {
  switch (kpiId) {
    case "grossProfitMargin":
      return "#10b981"; // green
    case "netProfitMargin":
      return "#059669"; // emerald
    case "operatingMargin":
      return "#16a34a"; // green-600
    case "roi":
      return "#3b82f6"; // blue
    case "roe":
      return "#8b5cf6"; // violet
    case "roa":
      return "#06b6d4"; // cyan
    default:
      return "#6b7280"; // gray
  }
};

export default function DashboardKPIProfitabilityChart({
  title = "Profitability KPIs",
  description = "Key profitability indicators across the selected time period",
  chartConfig,
}: DashboardKPIProfitabilityChartProps) {
  const { financialData, selectedPeriod } = useBoardFinanceContext();

  // 🔍 DEBUG: Log what data we're receiving
  console.log('📊 DashboardKPIProfitabilityChart - Financial data available:', !!financialData);
  console.log('📊 DashboardKPIProfitabilityChart - Data keys:', financialData ? Object.keys(financialData) : 'No data');
  console.log('📊 DashboardKPIProfitabilityChart - Selected period:', selectedPeriod);

  // Use chartConfig.kpisToShow if available, otherwise show all KPIs by default
  const [selectedKPIs, setSelectedKPIs] = useState<string[]>(
    chartConfig?.kpisToShow || [
      "grossProfitMargin",
      "netProfitMargin",
      "operatingMargin",
    ]
  );

  // Update selectedKPIs when chartConfig changes
  useEffect(() => {
    if (chartConfig?.kpisToShow) {
      setSelectedKPIs(chartConfig.kpisToShow);
    }
  }, [chartConfig?.kpisToShow]);

  // Calculate profitability KPIs from financial data
  const calculateKPI = (data: any[], kpiId: string): number => {
    console.log(`📊 DashboardKPIProfitabilityChart - calculateKPI called for ${kpiId} with data:`, data ? data.length : 0, 'items');
    
    if (!data || !Array.isArray(data)) {
      console.log('📊 DashboardKPIProfitabilityChart - No valid data array, returning 0');
      return 0;
    }

    const revenue = data
      .filter((item) => item.account_type === "Income")
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    const cogs = data
      .filter((item) => item.account_type === "COGS")
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    const expenses = data
      .filter((item) => item.account_type === "Expense")
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    console.log(`📊 DashboardKPIProfitabilityChart - Revenue: ${revenue}, COGS: ${cogs}, Expenses: ${expenses}`);

    const totalAssets = data
      .filter((item) => item.account_type === "Asset")
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    const totalLiabilities = data
      .filter((item) => item.account_type === "Liability")
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    const totalEquity = data
      .filter((item) => item.account_type === "Equity")
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    switch (kpiId) {
      case "grossProfitMargin":
        const grossProfit = revenue - cogs;
        return revenue > 0 ? (grossProfit / revenue) * 100 : 0;

      case "netProfitMargin":
        const netProfit = revenue - cogs - expenses;
        return revenue > 0 ? (netProfit / revenue) * 100 : 0;

      case "operatingMargin":
        const operatingProfit = revenue - cogs - expenses;
        return revenue > 0 ? (operatingProfit / revenue) * 100 : 0;

      case "roi":
        const totalInvestment = totalAssets;
        const netIncome = revenue - cogs - expenses;
        return totalInvestment > 0 ? (netIncome / totalInvestment) * 100 : 0;

      case "roe":
        const netIncomeForROE = revenue - cogs - expenses;
        return totalEquity > 0 ? (netIncomeForROE / totalEquity) * 100 : 0;

      case "roa":
        const netIncomeForROA = revenue - cogs - expenses;
        return totalAssets > 0 ? (netIncomeForROA / totalAssets) * 100 : 0;

      default:
        return 0;
    }
  };

  // Generate data points for the selected KPI across the entire time period
  const generateKPIData = (kpiId: string): MetricData => {
    console.log(`📊 DashboardKPIProfitabilityChart - generateKPIData called for ${kpiId}, financialData:`, !!financialData);
    
    if (!financialData) {
      console.log('📊 DashboardKPIProfitabilityChart - No financial data available, returning empty data');
      return {
        id: kpiId,
        label:
          kpiId === "grossProfitMargin"
            ? "Gross Profit Margin"
            : kpiId === "netProfitMargin"
            ? "Net Profit Margin"
            : kpiId === "operatingMargin"
            ? "Operating Margin"
            : kpiId === "roi"
            ? "ROI"
            : kpiId === "roe"
            ? "ROE"
            : kpiId === "roa"
            ? "ROA"
            : kpiId,
        chartType:
          (chartConfig?.kpiConfig?.[kpiId]?.chartType as
            | "line"
            | "bar"
            | "area") ||
          chartConfig?.chartType ||
          "line",
        data: [],
        color:
          chartConfig?.kpiConfig?.[kpiId]?.color ||
          chartConfig?.chartColor ||
          getKPIColor(kpiId),
        currencyCode: undefined, // KPIs are percentages
      };
    }

    // Get all available periods and sort them chronologically
    const allKeys = Object.keys(financialData);
    console.log('📊 DashboardKPIProfitabilityChart - All data keys:', allKeys);
    
    const availablePeriods = allKeys
      .filter((key) => {
        const parts = key.split("-");
        const isValid = parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
        console.log(`📊 DashboardKPIProfitabilityChart - Key "${key}" valid:`, isValid);
        return isValid;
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
        console.log(`📊 DashboardKPIProfitabilityChart - Processing period ${period.key}:`, periodData ? periodData.length : 0, 'items');
        const value = calculateKPI(periodData, kpiId);
        console.log(`📊 DashboardKPIProfitabilityChart - Calculated ${kpiId} value:`, value);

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
      id: kpiId,
      label:
        kpiId === "grossProfitMargin"
          ? "Gross Profit Margin"
          : kpiId === "netProfitMargin"
          ? "Net Profit Margin"
          : kpiId === "operatingMargin"
          ? "Operating Margin"
          : kpiId === "roi"
          ? "ROI"
          : kpiId === "roe"
          ? "ROE"
          : kpiId === "roa"
          ? "ROA"
          : kpiId,
      chartType:
        (chartConfig?.kpiConfig?.[kpiId]?.chartType as
          | "line"
          | "bar"
          | "area") ||
        chartConfig?.chartType ||
        "line",
      data: dataPoints,
      color:
        chartConfig?.kpiConfig?.[kpiId]?.color ||
        chartConfig?.chartColor ||
        getKPIColor(kpiId),
      currencyCode: undefined, // KPIs are percentages
    };
  };

  // Generate chart data for all selected KPIs
  const chartData = useMemo(() => {
    return selectedKPIs.map((kpiId) => generateKPIData(kpiId));
  }, [selectedKPIs, financialData, chartConfig]);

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
      total: `${total.toFixed(1)}%`,
      average: `${average.toFixed(1)}%`,
      max: `${max.toFixed(1)}%`,
      min: `${min.toFixed(1)}%`,
      trend: trend.toFixed(1),
      periods: allValues.length,
    };
  }, [chartData]);

  // Handle KPI selection changes
  const handleKPIToggle = (kpiId: string) => {
    setSelectedKPIs((prev) =>
      prev.includes(kpiId)
        ? prev.filter((id) => id !== kpiId)
        : [...prev, kpiId]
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
            <p className="text-muted-foreground">No financial data available</p>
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
          {/* <div className="flex items-center space-x-2">
            {[
              "grossProfitMargin",
              "netProfitMargin",
              "operatingMargin",
              "roi",
              "roe",
              "roa",
            ].map((kpiId) => (
              <button
                key={kpiId}
                onClick={() => handleKPIToggle(kpiId)}
                className={`px-2 py-1 text-xs rounded ${
                  selectedKPIs.includes(kpiId)
                    ? "bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-300"
                    : "bg-secondary dark:bg-gray-600 text-muted-foreground"
                }`}
              >
                {kpiId === "grossProfitMargin"
                  ? "GPM"
                  : kpiId === "netProfitMargin"
                  ? "NPM"
                  : kpiId === "operatingMargin"
                  ? "OM"
                  : kpiId === "roi"
                  ? "ROI"
                  : kpiId === "roe"
                  ? "ROE"
                  : kpiId === "roa"
                  ? "ROA"
                  : kpiId}
              </button>
            ))}
          </div> */}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {summaryStats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center">
              <div className="text-xl font-bold text-green-600 dark:text-green-400">
                {summaryStats.average}
              </div>
              <div className="text-xs text-muted-foreground">Average</div>
            </div>
            <div className="text-center">
              <div className="text-xl font-bold text-blue-600 dark:text-blue-400">
                {summaryStats.max}
              </div>
              <div className="text-xs text-muted-foreground">Peak</div>
            </div>
            <div className="text-center">
              <div className="text-xl font-bold text-red-600 dark:text-red-400">
                {summaryStats.min}
              </div>
              <div className="text-xs text-muted-foreground">Low</div>
            </div>
            <div className="text-center">
              <div className="text-xl font-bold text-orange-600 dark:text-orange-400">
                {summaryStats.trend}%
              </div>
              <div className="text-xs text-muted-foreground">Trend</div>
            </div>
          </div>
        )}

        <div className="h-64">
          <ChartComponent
            loggedIn={true}
            metrics={chartData}
            yearRange="2024"
            height={250}
            // showLegend={chartConfig?.showLegend !== false}
            showLegend={false}
            showGrid={chartConfig?.showGrid !== false}
          />
        </div>

        <div className="mt-4 text-xs text-muted-foreground text-center">
          Data from {summaryStats?.periods || 0} periods across the selected
          time range
        </div>
      </CardContent>
    </Card>
  );
}
