import React, { useMemo } from "react";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";
import { formatCurrency } from "@/lib/utils";
import ChartComponent from "@/components/chart-component";
import EditableContent from "@/app/components/blocks/EditableContent";

interface DashboardYearlyPerformanceProps {
  block?: any;
  title?: string;
  description?: string;
  onUpdate?: (block: any) => void;
}

interface YearlyData {
  year: number;
  revenue: number;
  expenses: number;
  profit: number;
  profitMargin: number;
  assets: number;
  liabilities: number;
  equity: number;
}

export default function DashboardYearlyPerformance({
  block,
  title = "Yearly Performance",
  description = "Annual financial performance across the selected time period",
  onUpdate,
}: DashboardYearlyPerformanceProps) {
  const { financialData } = useBoardFinanceContext();

  // Calculate yearly aggregated data
  const yearlyData = useMemo(() => {
    if (!financialData) return [];

    // Group data by year
    const yearGroups: { [key: number]: any[] } = {};

    Object.keys(financialData).forEach((periodKey) => {
      const parts = periodKey.split("-");
      if (parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]))) {
        const year = parseInt(parts[1]);
        if (!yearGroups[year]) {
          yearGroups[year] = [];
        }
        yearGroups[year].push(...financialData[periodKey]);
      }
    });

    // Calculate metrics for each year
    const yearlyMetrics: YearlyData[] = Object.keys(yearGroups)
      .map((yearStr) => {
        const year = parseInt(yearStr);
        const yearData = yearGroups[year];

        // Aggregate revenue
        const revenue = yearData
          .filter((item: any) => item.account_type === "Income")
          .reduce(
            (sum: number, item: any) =>
              sum + Math.abs(Number(item.balance) || 0),
            0
          );

        // Aggregate expenses
        const expenses = yearData
          .filter(
            (item: any) =>
              item.account_type === "Expense" || item.account_type === "COGS"
          )
          .reduce(
            (sum: number, item: any) =>
              sum + Math.abs(Number(item.balance) || 0),
            0
          );

        // Calculate profit and margin
        const profit = revenue - expenses;
        const profitMargin = revenue > 0 ? (profit / revenue) * 100 : 0;

        // Aggregate assets
        const assets = yearData
          .filter(
            (item: any) =>
              item.account_type === "Bank" ||
              item.account_type === "AcctRec" ||
              item.account_type === "OthCurrAsset" ||
              item.account_type === "FixedAsset" ||
              item.account_type === "Asset"
          )
          .reduce(
            (sum: number, item: any) =>
              sum + Math.abs(Number(item.balance) || 0),
            0
          );

        // Aggregate liabilities
        const liabilities = yearData
          .filter(
            (item: any) =>
              item.account_type === "AcctPay" ||
              item.account_type === "Long Term Liability"
          )
          .reduce(
            (sum: number, item: any) =>
              sum + Math.abs(Number(item.balance) || 0),
            0
          );

        // Calculate equity
        const equity = assets - liabilities;

        return {
          year,
          revenue,
          expenses,
          profit,
          profitMargin,
          assets,
          liabilities,
          equity,
        };
      })
      .sort((a, b) => a.year - b.year);

    return yearlyMetrics;
  }, [financialData]);

  // Prepare chart data for revenue and profit trends
  const chartData = useMemo(() => {
    if (yearlyData.length === 0) return [];

    return [
      {
        id: "revenue",
        label: "Revenue",
        chartType: "line" as const,
        data: yearlyData.map((year) => ({
          date: `${year.year}-01-01`,
          value: year.revenue,
          month: 1,
          year: year.year,
          shortDate: year.year.toString(),
          isYearly: true,
        })),
        color: "#10b981",
      },
      {
        id: "profit",
        label: "Net Profit",
        chartType: "line" as const,
        data: yearlyData.map((year) => ({
          date: `${year.year}-01-01`,
          value: year.profit,
          month: 1,
          year: year.year,
          shortDate: year.year.toString(),
          isYearly: true,
        })),
        color: "#3b82f6",
      },
    ];
  }, [yearlyData]);

  if (!financialData || yearlyData.length === 0) {
    return (
      <Card className="h-full">
        <CardHeader>
          <div className="space-y-2">
            <EditableContent
              canEdit={true}
              loggedIn={true}
              initialValue={block?.title || title}
              onSave={(value: string) => {
                if (onUpdate && block) {
                  onUpdate({ ...block, title: value });
                }
              }}
              className="text-2xl font-bold text-foreground"
              isTitle={true}
              richText={false}
            />
            <EditableContent
              canEdit={true}
              loggedIn={true}
              initialValue={block?.description || description}
              onSave={(value: string) => {
                if (onUpdate && block) {
                  onUpdate({ ...block, description: value });
                }
              }}
              className="text-sm text-muted-foreground"
              isTitle={false}
              richText={false}
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground py-8">
            No yearly financial data available for the selected time period
          </div>
        </CardContent>
      </Card>
    );
  }

  // Calculate year-over-year growth
  const currentYear = yearlyData[yearlyData.length - 1];
  const previousYear = yearlyData[yearlyData.length - 2];

  const revenueGrowth = previousYear
    ? ((currentYear.revenue - previousYear.revenue) / previousYear.revenue) *
      100
    : 0;
  const profitGrowth = previousYear
    ? ((currentYear.profit - previousYear.profit) /
        Math.abs(previousYear.profit)) *
      100
    : 0;

  return (
    <Card className="h-full">
      <CardHeader>
        <div className="space-y-2">
          <EditableContent
            canEdit={true}
            loggedIn={true}
            initialValue={block?.title || title}
            onSave={(value: string) => {
              if (onUpdate && block) {
                onUpdate({ ...block, title: value });
              }
            }}
            className="text-2xl font-bold text-foreground"
            isTitle={true}
            richText={false}
          />
          <EditableContent
            canEdit={true}
            loggedIn={true}
            initialValue={block?.description || description}
            onSave={(value: string) => {
              if (onUpdate && block) {
                onUpdate({ ...block, description: value });
              }
            }}
            className="text-sm text-muted-foreground"
            isTitle={false}
            richText={false}
          />
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Summary Metrics */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <div className="text-sm font-medium text-blue-600 dark:text-blue-400 mb-1">
                Current Year Revenue
              </div>
              <div className="text-2xl font-bold text-blue-900">
                {formatCurrency(currentYear.revenue)}
              </div>
              {previousYear && (
                <div
                  className={`text-sm ${
                    revenueGrowth >= 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"
                  }`}
                >
                  {revenueGrowth >= 0 ? "+" : ""}
                  {revenueGrowth.toFixed(1)}% vs last year
                </div>
              )}
            </div>
            <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <div className="text-sm font-medium text-green-600 dark:text-green-400 mb-1">
                Current Year Profit
              </div>
              <div className="text-2xl font-bold text-green-900">
                {formatCurrency(currentYear.profit)}
              </div>
              {previousYear && (
                <div
                  className={`text-sm ${
                    profitGrowth >= 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"
                  }`}
                >
                  {profitGrowth >= 0 ? "+" : ""}
                  {profitGrowth.toFixed(1)}% vs last year
                </div>
              )}
            </div>
          </div>

          {/* Chart */}
          <div className="h-64">
            <ChartComponent
              metrics={chartData}
              yearRange={
                yearlyData.length > 0
                  ? `${yearlyData[0].year} - ${yearlyData[yearlyData.length - 1].year}`
                  : ""
              }
              showLegend={true}
              showGrid={true}
              showYearlySummary={true}
            />
          </div>

          {/* Yearly Breakdown Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2">Year</th>
                  <th className="text-right py-2">Revenue</th>
                  <th className="text-right py-2">Expenses</th>
                  <th className="text-right py-2">Profit</th>
                  <th className="text-right py-2">Margin</th>
                  <th className="text-right py-2">Assets</th>
                </tr>
              </thead>
              <tbody>
                {yearlyData.map((year) => (
                  <tr key={year.year} className="border-b hover:bg-muted">
                    <td className="py-2 font-medium">{year.year}</td>
                    <td className="py-2 text-right">
                      {formatCurrency(year.revenue)}
                    </td>
                    <td className="py-2 text-right">
                      {formatCurrency(year.expenses)}
                    </td>
                    <td
                      className={`py-2 text-right font-medium ${
                        year.profit >= 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"
                      }`}
                    >
                      {formatCurrency(year.profit)}
                    </td>
                    <td className="py-2 text-right">
                      {year.profitMargin.toFixed(1)}%
                    </td>
                    <td className="py-2 text-right">
                      {formatCurrency(year.assets)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
