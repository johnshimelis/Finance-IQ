import React, { useMemo } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";
import { formatCurrency } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus, BarChart3 } from "lucide-react";

interface DashboardMetricsGroupProps {
  title?: string;
  description?: string;
}

interface MetricData {
  label: string;
  value: number;
  totalValue: number;
  averageValue: number;
  change: number;
  changePercent: number;
  trend: "up" | "down" | "stable";
  format: "currency" | "percentage" | "number";
  periodCount: number;
}

interface AggregatedMetrics {
  totalRevenue: number;
  totalExpenses: number;
  totalProfit: number;
  averageProfitMargin: number;
  totalAssets: number;
  periodCount: number;
  startDate: Date;
  endDate: Date;
  revenueTrend: "up" | "down" | "stable";
  expensesTrend: "up" | "down" | "stable";
  profitTrend: "up" | "down" | "stable";
  profitMarginTrend: "up" | "down" | "stable";
  assetsTrend: "up" | "down" | "stable";
}

export default function DashboardMetricsGroup({
  title = "Key Financial Metrics",
  description = "Aggregated financial performance across the selected time period",
}: DashboardMetricsGroupProps) {
  const { financialData } = useBoardFinanceContext();

  // Calculate aggregated metrics across all periods
  const aggregatedMetrics = useMemo(() => {
    if (!financialData) return null;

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
        if (monthIndex === -1 || !year || isNaN(parseInt(year))) return null;

        const monthNumber = monthIndex + 1;
        const yearNumber = parseInt(year);
        const date = new Date(yearNumber, monthIndex);
        return { key, monthNumber, yearNumber, date };
      })
      .filter((item) => item !== null)
      .sort((a, b) => a!.date.getTime() - b!.date.getTime());

    if (availablePeriods.length === 0) return null;

    // Aggregate financial data across all periods
    let totalRevenue = 0;
    let totalExpenses = 0;
    let totalProfit = 0;
    let totalProfitMargin = 0;
    let totalAssets = 0;
    let validPeriods = 0;

    // Arrays to store period-by-period data for trend analysis
    const revenueByPeriod: number[] = [];
    const expensesByPeriod: number[] = [];
    const profitByPeriod: number[] = [];
    const profitMarginByPeriod: number[] = [];
    const assetsByPeriod: number[] = [];

    availablePeriods.forEach((period) => {
      if (!period) return;

      const periodData = financialData[period.key];

      // Get revenue for this period
      const periodRevenue = periodData
        .filter((item: any) => item.account_type === "Income")
        .reduce(
          (sum: number, item: any) => sum + Math.abs(Number(item.balance) || 0),
          0
        );

      // Get expenses for this period
      const periodExpenses = periodData
        .filter(
          (item: any) =>
            item.account_type === "Expense" || item.account_type === "COGS"
        )
        .reduce(
          (sum: number, item: any) => sum + Math.abs(Number(item.balance) || 0),
          0
        );

      // Calculate profit for this period
      const periodProfit = periodRevenue - periodExpenses;
      const periodProfitMargin =
        periodRevenue > 0 ? (periodProfit / periodRevenue) * 100 : 0;

      // Get assets for this period
      const periodAssets = periodData
        .filter(
          (item: any) =>
            item.account_type === "Bank" ||
            item.account_type === "AcctRec" ||
            item.account_type === "OthCurrAsset" ||
            item.account_type === "FixedAsset" ||
            item.account_type === "Asset"
        )
        .reduce(
          (sum: number, item: any) => sum + Math.abs(Number(item.balance) || 0),
          0
        );

      // Add to totals
      totalRevenue += periodRevenue;
      totalExpenses += periodExpenses;
      totalProfit += periodProfit;
      totalProfitMargin += periodProfitMargin;
      totalAssets += periodAssets;
      validPeriods++;

      // Store period data for trend analysis
      revenueByPeriod.push(periodRevenue);
      expensesByPeriod.push(periodExpenses);
      profitByPeriod.push(periodProfit);
      profitMarginByPeriod.push(periodProfitMargin);
      assetsByPeriod.push(periodAssets);
    });

    // Calculate averages
    const averageProfitMargin =
      validPeriods > 0 ? totalProfitMargin / validPeriods : 0;

    // Calculate trends (first half vs second half)
    const calculateTrend = (values: number[]): "up" | "down" | "stable" => {
      if (values.length < 2) return "stable";

      const midPoint = Math.floor(values.length / 2);
      const firstHalf = values.slice(0, midPoint);
      const secondHalf = values.slice(midPoint);

      const firstHalfAvg =
        firstHalf.reduce((sum, val) => sum + val, 0) / firstHalf.length;
      const secondHalfAvg =
        secondHalf.reduce((sum, val) => sum + val, 0) / secondHalf.length;

      if (secondHalfAvg > firstHalfAvg * 1.05) return "up";
      if (secondHalfAvg < firstHalfAvg * 0.95) return "down";
      return "stable";
    };

    const revenueTrend = calculateTrend(revenueByPeriod);
    const expensesTrend = calculateTrend(expensesByPeriod);
    const profitTrend = calculateTrend(profitByPeriod);
    const profitMarginTrend = calculateTrend(profitMarginByPeriod);
    const assetsTrend = calculateTrend(assetsByPeriod);

    return {
      totalRevenue,
      totalExpenses,
      totalProfit,
      averageProfitMargin,
      totalAssets,
      periodCount: availablePeriods.length,
      startDate: availablePeriods[0]!.date,
      endDate: availablePeriods[availablePeriods.length - 1]!.date,
      revenueTrend,
      expensesTrend,
      profitTrend,
      profitMarginTrend,
      assetsTrend,
    };
  }, [financialData]);

  // Calculate metrics for display
  const metrics = useMemo(() => {
    if (!aggregatedMetrics) return [];

    const metrics: MetricData[] = [
      {
        label: "Total Revenue",
        value: aggregatedMetrics.totalRevenue,
        totalValue: aggregatedMetrics.totalRevenue,
        averageValue:
          aggregatedMetrics.totalRevenue / aggregatedMetrics.periodCount,
        change: aggregatedMetrics.totalRevenue,
        changePercent: 100,
        trend: aggregatedMetrics.revenueTrend,
        format: "currency",
        periodCount: aggregatedMetrics.periodCount,
      },
      {
        label: "Total Expenses",
        value: aggregatedMetrics.totalExpenses,
        totalValue: aggregatedMetrics.totalExpenses,
        averageValue:
          aggregatedMetrics.totalExpenses / aggregatedMetrics.periodCount,
        change: aggregatedMetrics.totalExpenses,
        changePercent: 100,
        trend: aggregatedMetrics.expensesTrend,
        format: "currency",
        periodCount: aggregatedMetrics.periodCount,
      },
      {
        label: "Total Net Profit",
        value: aggregatedMetrics.totalProfit,
        totalValue: aggregatedMetrics.totalProfit,
        averageValue:
          aggregatedMetrics.totalProfit / aggregatedMetrics.periodCount,
        change: aggregatedMetrics.totalProfit,
        changePercent:
          aggregatedMetrics.totalRevenue > 0
            ? (aggregatedMetrics.totalProfit / aggregatedMetrics.totalRevenue) *
              100
            : 0,
        trend: aggregatedMetrics.profitTrend,
        format: "currency",
        periodCount: aggregatedMetrics.periodCount,
      },
      {
        label: "Average Profit Margin",
        value: aggregatedMetrics.averageProfitMargin,
        totalValue: aggregatedMetrics.averageProfitMargin,
        averageValue: aggregatedMetrics.averageProfitMargin,
        change: aggregatedMetrics.averageProfitMargin,
        changePercent: 100,
        trend: aggregatedMetrics.profitMarginTrend,
        format: "percentage",
        periodCount: aggregatedMetrics.periodCount,
      },
      {
        label: "Total Assets",
        value: aggregatedMetrics.totalAssets,
        totalValue: aggregatedMetrics.totalAssets,
        averageValue:
          aggregatedMetrics.totalAssets / aggregatedMetrics.periodCount,
        change: aggregatedMetrics.totalAssets,
        changePercent: 100,
        trend: aggregatedMetrics.assetsTrend,
        format: "currency",
        periodCount: aggregatedMetrics.periodCount,
      },
    ];

    return metrics;
  }, [aggregatedMetrics]);

  const formatValue = (value: number, format: string) => {
    switch (format) {
      case "currency":
        return formatCurrency(value);
      case "percentage":
        return `${value.toFixed(1)}%`;
      default:
        return value.toLocaleString();
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case "up":
        return <TrendingUp className="h-4 w-4 text-green-600 dark:text-green-400" />;
      case "down":
        return <TrendingDown className="h-4 w-4 text-red-600 dark:text-red-400" />;
      default:
        return <Minus className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case "up":
        return "text-green-600 dark:text-green-400";
      case "down":
        return "text-red-600 dark:text-red-400";
      default:
        return "text-muted-foreground";
    }
  };

  if (!financialData || !aggregatedMetrics || metrics.length === 0) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground py-8">
            No financial data available for the selected time period
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Period Summary */}
          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-center">
            <div className="text-sm font-medium text-blue-600 dark:text-blue-400 mb-1">
              Analysis Period
            </div>
            <div className="text-sm text-blue-900 dark:text-blue-100">
              {aggregatedMetrics.startDate.toLocaleDateString("en-US", {
                month: "short",
                year: "numeric",
              })}{" "}
              -{" "}
              {aggregatedMetrics.endDate.toLocaleDateString("en-US", {
                month: "short",
                year: "numeric",
              })}
            </div>
            <div className="text-xs text-blue-600 dark:text-blue-400 mt-1">
              {aggregatedMetrics.periodCount} periods analyzed
            </div>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-2 gap-4">
            {metrics.map((metric, index) => (
              <div key={index} className="p-4 bg-secondary/50 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-muted-foreground">
                    {metric.label}
                  </span>
                  {getTrendIcon(metric.trend)}
                </div>
                <div className="text-1xl font-bold text-foreground mb-1">
                  {formatValue(metric.value, metric.format)}
                </div>
                <div className="text-sm text-muted-foreground mb-2">
                  Total across {metric.periodCount} periods
                </div>
                <div className="text-xs text-muted-foreground">
                  Avg: {formatValue(metric.averageValue, metric.format)} per
                  period
                </div>
                {metric.trend !== "stable" && (
                  <div
                    className={`text-xs mt-1 ${getTrendColor(metric.trend)}`}
                  >
                    Trend:{" "}
                    {metric.trend === "up" ? "↗ Increasing" : "↘ Decreasing"}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Summary Insights */}
          <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <h3 className="text-sm font-medium text-green-800 dark:text-green-300 mb-2">
              Period Summary
            </h3>
            <div className="text-sm text-green-700 space-y-1">
              <p>
                • Total Revenue:{" "}
                {formatCurrency(aggregatedMetrics.totalRevenue)}
              </p>
              <p>
                • Total Expenses:{" "}
                {formatCurrency(aggregatedMetrics.totalExpenses)}
              </p>
              <p>
                • Net Profit: {formatCurrency(aggregatedMetrics.totalProfit)}
              </p>
              <p>
                • Average Profit Margin:{" "}
                {aggregatedMetrics.averageProfitMargin.toFixed(1)}%
              </p>
              <p>
                • Total Assets: {formatCurrency(aggregatedMetrics.totalAssets)}
              </p>
            </div>
          </div>

          {/* Performance Insights */}
          <div className="p-3 bg-purple-50 rounded-lg">
            <h3 className="text-sm font-medium text-purple-800 mb-2">
              Performance Insights
            </h3>
            <div className="text-sm text-purple-700 space-y-1">
              {aggregatedMetrics.totalProfit > 0 && (
                <p>• Profitable performance across the entire period</p>
              )}
              {aggregatedMetrics.totalProfit <= 0 && (
                <p>• Overall loss during the analyzed period</p>
              )}
              {aggregatedMetrics.averageProfitMargin > 20 && (
                <p>• Strong profit margins indicating good cost control</p>
              )}
              {aggregatedMetrics.averageProfitMargin <= 20 &&
                aggregatedMetrics.averageProfitMargin > 10 && (
                  <p>• Moderate profit margins - consider cost optimization</p>
                )}
              {aggregatedMetrics.averageProfitMargin <= 10 && (
                <p>• Low profit margins - review pricing and cost structure</p>
              )}
              {aggregatedMetrics.revenueTrend === "up" && (
                <p>• Revenue showing positive growth trend</p>
              )}
              {aggregatedMetrics.expensesTrend === "down" && (
                <p>• Expenses showing improvement trend</p>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
