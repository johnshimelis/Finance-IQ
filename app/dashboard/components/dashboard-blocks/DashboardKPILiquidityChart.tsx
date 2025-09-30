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

interface DashboardKPILiquidityChartProps {
  title?: string;
  description?: string;
  chartConfig?: ChartConfig;
}

// Get color based on KPI type
const getKPIColor = (kpiId: string) => {
  switch (kpiId) {
    case "currentRatio":
      return "#3b82f6"; // blue
    case "quickRatio":
      return "#06b6d4"; // cyan
    case "cashRatio":
      return "#10b981"; // green
    case "workingCapital":
      return "#8b5cf6"; // violet
    case "cashConversionCycle":
      return "#f59e0b"; // amber
    case "daysSalesOutstanding":
      return "#ef4444"; // red
    default:
      return "#6b7280"; // gray
  }
};

export default function DashboardKPILiquidityChart({
  title = "Liquidity KPIs",
  description = "Key liquidity indicators across the selected time period",
  chartConfig,
}: DashboardKPILiquidityChartProps) {
  const { financialData, selectedPeriod } = useBoardFinanceContext();

  // 🔍 DEBUG: Log what data we're receiving
  console.log('📊 DashboardKPILiquidityChart - Financial data available:', !!financialData);
  console.log('📊 DashboardKPILiquidityChart - Data keys:', financialData ? Object.keys(financialData) : 'No data');
  console.log('📊 DashboardKPILiquidityChart - Selected period:', selectedPeriod);

  // Use chartConfig.kpisToShow if available, otherwise show all KPIs by default
  const [selectedKPIs, setSelectedKPIs] = useState<string[]>(
    chartConfig?.kpisToShow || ["currentRatio", "quickRatio", "workingCapital"]
  );

  // Update selectedKPIs when chartConfig changes
  useEffect(() => {
    if (chartConfig?.kpisToShow) {
      setSelectedKPIs(chartConfig.kpisToShow);
    }
  }, [chartConfig?.kpisToShow]);

  // Calculate liquidity KPIs from financial data with proper account type mapping
  const calculateKPI = (data: any[], kpiId: string): number => {
    if (!data || !Array.isArray(data)) return 0;

    // Aggregate all data across periods if it's an object with period keys
    let aggregatedData = data;
    if (typeof data === "object" && !Array.isArray(data)) {
      aggregatedData = Object.values(data).flat();
    }

    // Calculate current assets from Asset accounts (including Bank, AcctRec, etc.)
    const currentAssets = aggregatedData
      .filter(
        (item) =>
          item.account_type === "Asset" ||
          item.account_type === "Bank" ||
          item.account_type === "AcctRec" ||
          item.account_type === "OthCurrAsset" ||
          item.account_type === "INV" ||
          item.account_type === "WIP" ||
          item.account_type === "UBR" ||
          (item.account_type === "Asset" &&
            [
              "Cash",
              "Accounts Receivable",
              "Inventory",
              "Prepaid Expenses",
            ].includes(item.account_name || ""))
      )
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    // Calculate current liabilities from Liability accounts
    const currentLiabilities = aggregatedData
      .filter(
        (item) =>
          item.account_type === "Liability" ||
          item.account_type === "AcctPay" ||
          item.account_type === "OthCurrLiab" ||
          (item.account_type === "Liability" &&
            [
              "Accounts Payable",
              "Short-term Debt",
              "Accrued Expenses",
            ].includes(item.account_name || ""))
      )
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    // Calculate cash from Bank and cash-related accounts
    const cash = aggregatedData
      .filter(
        (item) =>
          item.account_type === "Bank" ||
          (item.account_type === "Asset" &&
            (item.account_name || "").toLowerCase().includes("cash")) ||
          (item.account_type === "Asset" &&
            (item.account_name || "").toLowerCase().includes("checking"))
      )
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    // Calculate accounts receivable
    const accountsReceivable = aggregatedData
      .filter(
        (item) =>
          item.account_type === "AcctRec" ||
          (item.account_type === "Asset" &&
            (item.account_name || "").toLowerCase().includes("receivable"))
      )
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    // Calculate inventory from inventory-related accounts
    const inventory = aggregatedData
      .filter(
        (item) =>
          item.account_type === "INV" ||
          item.account_type === "WIP" ||
          (item.account_type === "OthCurrAsset" &&
            (item.account_name || "").toLowerCase().includes("inventory")) ||
          (item.account_type === "Asset" &&
            (item.account_name || "").toLowerCase().includes("inventory"))
      )
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    // Calculate accounts payable
    const accountsPayable = aggregatedData
      .filter(
        (item) =>
          item.account_type === "AcctPay" ||
          (item.account_type === "Liability" &&
            (item.account_name || "").toLowerCase().includes("payable"))
      )
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    // Calculate revenue from Income accounts
    const revenue = aggregatedData
      .filter((item) => item.account_type === "Income")
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    switch (kpiId) {
      case "currentRatio":
        return currentLiabilities > 0 ? currentAssets / currentLiabilities : 0;

      case "quickRatio":
        const quickAssets = cash + accountsReceivable;
        return currentLiabilities > 0 ? quickAssets / currentLiabilities : 0;

      case "cashRatio":
        return currentLiabilities > 0 ? cash / currentLiabilities : 0;

      case "workingCapital":
        return currentAssets - currentLiabilities;

      case "cashConversionCycle":
        const daysInventory = inventory > 0 ? (inventory / revenue) * 365 : 0;
        const daysReceivable =
          accountsReceivable > 0 ? (accountsReceivable / revenue) * 365 : 0;
        const daysPayable =
          accountsPayable > 0 ? (accountsPayable / revenue) * 365 : 0;
        return daysInventory + daysReceivable - daysPayable;

      case "daysSalesOutstanding":
        return accountsReceivable > 0
          ? (accountsReceivable / revenue) * 365
          : 0;

      default:
        return 0;
    }
  };

  // Generate data points for the selected KPI across the entire time period
  const generateKPIData = (kpiId: string): MetricData => {
    if (!financialData) {
      return {
        id: kpiId,
        label:
          kpiId === "currentRatio"
            ? "Current Ratio"
            : kpiId === "quickRatio"
            ? "Quick Ratio"
            : kpiId === "cashRatio"
            ? "Cash Ratio"
            : kpiId === "workingCapital"
            ? "Working Capital"
            : kpiId === "cashConversionCycle"
            ? "Cash Conversion Cycle"
            : kpiId === "daysSalesOutstanding"
            ? "Days Sales Outstanding"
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
        currencyCode: kpiId === "workingCapital" ? "USD" : undefined,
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
        const value = calculateKPI(periodData, kpiId);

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
        kpiId === "currentRatio"
          ? "Current Ratio"
          : kpiId === "quickRatio"
          ? "Quick Ratio"
          : kpiId === "cashRatio"
          ? "Cash Ratio"
          : kpiId === "workingCapital"
          ? "Working Capital"
          : kpiId === "cashConversionCycle"
          ? "Cash Conversion Cycle"
          : kpiId === "daysSalesOutstanding"
          ? "Days Sales Outstanding"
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
      currencyCode: kpiId === "workingCapital" ? "USD" : undefined,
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
      total:
        selectedKPIs[0] === "workingCapital"
          ? formatCurrency(total)
          : `${total.toFixed(2)}`,
      average:
        selectedKPIs[0] === "workingCapital"
          ? formatCurrency(average)
          : `${average.toFixed(2)}`,
      max:
        selectedKPIs[0] === "workingCapital"
          ? formatCurrency(max)
          : `${max.toFixed(2)}`,
      min:
        selectedKPIs[0] === "workingCapital"
          ? formatCurrency(min)
          : `${min.toFixed(2)}`,
      trend: trend.toFixed(1),
      periods: allValues.length,
    };
  }, [chartData, selectedKPIs]);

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
              "currentRatio",
              "quickRatio",
              "cashRatio",
              "workingCapital",
              "cashConversionCycle",
              "daysSalesOutstanding",
            ].map((kpiId) => (
              <button
                key={kpiId}
                onClick={() => handleKPIToggle(kpiId)}
                className={`px-2 py-1 text-xs rounded ${
                  selectedKPIs.includes(kpiId)
                    ? "bg-blue-100 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300"
                    : "bg-secondary dark:bg-gray-600 text-muted-foreground"
                }`}
              >
                {kpiId === "currentRatio"
                  ? "CR"
                  : kpiId === "quickRatio"
                  ? "QR"
                  : kpiId === "cashRatio"
                  ? "CashR"
                  : kpiId === "workingCapital"
                  ? "WC"
                  : kpiId === "cashConversionCycle"
                  ? "CCC"
                  : kpiId === "daysSalesOutstanding"
                  ? "DSO"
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
              <div className="text-xl font-bold text-blue-600 dark:text-blue-400">
                {summaryStats.average}
              </div>
              <div className="text-xs text-muted-foreground">Average</div>
            </div>
            <div className="text-center">
              <div className="text-xl font-bold text-green-600 dark:text-green-400">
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
              <div className="text-xl font-bold text-orange-600">
                {summaryStats.trend}%
              </div>
              <div className="text-xs text-muted-foreground">Trend</div>
            </div>
          </div>
        )}

        <div className="h-64">
          <ChartComponent
            metrics={chartData}
            yearRange="2024"
            height={250}
            // showLegend={chartConfig?.showLegend !== false}
            showLegend={false}
            showGrid={chartConfig?.showGrid !== false}
            loggedIn={true}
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
