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

interface DashboardKPIEfficiencyChartProps {
  title?: string;
  description?: string;
  chartConfig?: ChartConfig;
}

// Get color based on KPI type
const getKPIColor = (kpiId: string) => {
  switch (kpiId) {
    case "assetTurnover":
      return "#3b82f6"; // blue
    case "inventoryTurnover":
      return "#06b6d4"; // cyan
    case "receivablesTurnover":
      return "#10b981"; // green
    case "payablesTurnover":
      return "#8b5cf6"; // violet
    case "fixedAssetTurnover":
      return "#f59e0b"; // amber
    case "totalAssetTurnover":
      return "#ef4444"; // red
    case "returnOnEquity":
      return "#ec4899"; // pink
    case "grossMargin":
      return "#84cc16"; // lime
    default:
      return "#6b7280"; // gray
  }
};

export default function DashboardKPIEfficiencyChart({
  title = "Efficiency KPIs",
  description = "Key efficiency indicators across the selected time period",
  chartConfig,
}: DashboardKPIEfficiencyChartProps) {
  const { financialData, selectedPeriod } = useBoardFinanceContext();

  // Use chartConfig.kpisToShow if available, otherwise show all KPIs by default
  const [selectedKPIs, setSelectedKPIs] = useState<string[]>(
    chartConfig?.kpisToShow || [
      "assetTurnover",
      "inventoryTurnover",
      "receivablesTurnover",
      "returnOnEquity",
      "grossMargin",
    ]
  );

  // Update selectedKPIs when chartConfig changes
  useEffect(() => {
    if (chartConfig?.kpisToShow) {
      setSelectedKPIs(chartConfig.kpisToShow);
    }
  }, [chartConfig?.kpisToShow]);

  // Calculate efficiency KPIs from financial data with proper account type mapping
  const calculateKPI = (data: any[], kpiId: string): number => {
    if (!data || !Array.isArray(data)) return 0;

    // Aggregate all data across periods if it's an object with period keys
    let aggregatedData = data;
    if (typeof data === "object" && !Array.isArray(data)) {
      aggregatedData = Object.values(data).flat();
    }

    // Calculate revenue from Income accounts
    const revenue = aggregatedData
      .filter((item) => item.account_type === "Income")
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    // Calculate COGS from COGS accounts
    const cogs = aggregatedData
      .filter((item) => item.account_type === "COGS")
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    // Calculate total assets from Asset accounts (including Bank, AcctRec, etc.)
    const totalAssets = aggregatedData
      .filter(
        (item) =>
          item.account_type === "Asset" ||
          item.account_type === "Bank" ||
          item.account_type === "AcctRec" ||
          item.account_type === "OthCurrAsset" ||
          item.account_type === "FixedAsset" ||
          item.account_type === "INV" ||
          item.account_type === "WIP" ||
          item.account_type === "IA" ||
          item.account_type === "ONCA" ||
          item.account_type === "UBR"
      )
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    // Calculate inventory from inventory-related accounts
    const inventory = aggregatedData
      .filter(
        (item) =>
          item.account_type === "INV" ||
          item.account_type === "WIP" ||
          (item.account_type === "OthCurrAsset" &&
            (item.account_name || "").toLowerCase().includes("inventory"))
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

    // Calculate accounts payable
    const accountsPayable = aggregatedData
      .filter(
        (item) =>
          item.account_type === "AcctPay" ||
          (item.account_type === "Liability" &&
            (item.account_name || "").toLowerCase().includes("payable"))
      )
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    // Calculate fixed assets
    const fixedAssets = aggregatedData
      .filter(
        (item) =>
          item.account_type === "FixedAsset" ||
          (item.account_type === "Asset" &&
            ["Property", "Plant", "Equipment", "Buildings", "Machinery"].some(
              (term) =>
                (item.account_name || "")
                  .toLowerCase()
                  .includes(term.toLowerCase())
            ))
      )
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    // Calculate total equity
    const totalEquity = aggregatedData
      .filter(
        (item) =>
          item.account_type === "Equity" ||
          (item.account_number &&
            item.account_number.toString().startsWith("3"))
      )
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    // Calculate net income (revenue - cogs - expenses)
    const expenses = aggregatedData
      .filter((item) => item.account_type === "Expense")
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    const netIncome = revenue - cogs - expenses;

    switch (kpiId) {
      case "assetTurnover":
        return totalAssets > 0 ? revenue / totalAssets : 0;

      case "inventoryTurnover":
        return inventory > 0 ? cogs / inventory : 0;

      case "receivablesTurnover":
        return accountsReceivable > 0 ? revenue / accountsReceivable : 0;

      case "payablesTurnover":
        return accountsPayable > 0 ? cogs / accountsPayable : 0;

      case "fixedAssetTurnover":
        return fixedAssets > 0 ? revenue / fixedAssets : 0;

      case "totalAssetTurnover":
        return totalAssets > 0 ? revenue / totalAssets : 0;

      case "returnOnEquity":
        return totalEquity > 0 ? (netIncome / totalEquity) * 100 : 0;

      case "grossMargin":
        return revenue > 0 ? ((revenue - cogs) / revenue) * 100 : 0;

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
          kpiId === "assetTurnover"
            ? "Asset Turnover"
            : kpiId === "inventoryTurnover"
            ? "Inventory Turnover"
            : kpiId === "receivablesTurnover"
            ? "Receivables Turnover"
            : kpiId === "payablesTurnover"
            ? "Payables Turnover"
            : kpiId === "fixedAssetTurnover"
            ? "Fixed Asset Turnover"
            : kpiId === "totalAssetTurnover"
            ? "Total Asset Turnover"
            : kpiId === "returnOnEquity"
            ? "Return on Equity"
            : kpiId === "grossMargin"
            ? "Gross Margin"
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
        currencyCode: undefined, // KPIs are ratios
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
        kpiId === "assetTurnover"
          ? "Asset Turnover"
          : kpiId === "inventoryTurnover"
          ? "Inventory Turnover"
          : kpiId === "receivablesTurnover"
          ? "Receivables Turnover"
          : kpiId === "payablesTurnover"
          ? "Payables Turnover"
          : kpiId === "fixedAssetTurnover"
          ? "Fixed Asset Turnover"
          : kpiId === "totalAssetTurnover"
          ? "Total Asset Turnover"
          : kpiId === "returnOnEquity"
          ? "Return on Equity"
          : kpiId === "grossMargin"
          ? "Gross Margin"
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
      currencyCode: undefined, // KPIs are ratios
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
      total: `${total.toFixed(2)}`,
      average: `${average.toFixed(2)}`,
      max: `${max.toFixed(2)}`,
      min: `${min.toFixed(2)}`,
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
              "assetTurnover",
              "inventoryTurnover",
              "receivablesTurnover",
              "payablesTurnover",
              "fixedAssetTurnover",
              "totalAssetTurnover",
              "returnOnEquity",
              "grossMargin",
            ].map((kpiId) => (
              <button
                key={kpiId}
                onClick={() => handleKPIToggle(kpiId)}
                className={`px-2 py-1 text-xs rounded ${
                  selectedKPIs.includes(kpiId)
                    ? "bg-cyan-100 dark:bg-cyan-900/20 text-cyan-700 dark:text-cyan-300"
                    : "bg-secondary dark:bg-gray-600 text-muted-foreground"
                }`}
              >
                {kpiId === "assetTurnover"
                  ? "AT"
                  : kpiId === "inventoryTurnover"
                  ? "IT"
                  : kpiId === "receivablesTurnover"
                  ? "RT"
                  : kpiId === "payablesTurnover"
                  ? "PT"
                  : kpiId === "fixedAssetTurnover"
                  ? "FAT"
                  : kpiId === "totalAssetTurnover"
                  ? "TAT"
                  : kpiId === "returnOnEquity"
                  ? "ROE"
                  : kpiId === "grossMargin"
                  ? "GM"
                  : kpiId}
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
              <div className="text-2xl font-bold text-cyan-600">
                {summaryStats.average}
              </div>
              <div className="text-xs text-muted-foreground">
                Average
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                {summaryStats.max}
              </div>
              <div className="text-xs text-muted-foreground">
                Peak
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                {summaryStats.min}
              </div>
              <div className="text-xs text-muted-foreground">
                Low
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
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
