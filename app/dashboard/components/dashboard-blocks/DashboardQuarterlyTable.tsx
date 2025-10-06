import React, { useState, useEffect, useMemo } from "react";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";
import { formatCurrency } from "@/lib/utils";
import EditableContent from "@/app/components/blocks/EditableContent";

interface DashboardQuarterlyTableProps {
  block?: any;
  title?: string;
  description?: string;
  onUpdate?: (block: any) => void;
  tableConfig?: {
    showSummary?: boolean;
    showGrowth?: boolean;
    showTrends?: boolean;
    metricsToShow?: string[];
  };
}

interface QuarterlyData {
  quarter: string;
  revenue: number;
  cogs: number;
  grossProfit: number;
  expenses: number;
  netIncome: number;
  assets: number;
  liabilities: number;
  equity: number;
}

export default function DashboardQuarterlyTable({
  block,
  title = "Quarterly Financial Summary",
  description = "Quarterly performance metrics across the selected time period",
  onUpdate,
  tableConfig,
}: DashboardQuarterlyTableProps) {
  const { financialData, selectedPeriod } = useBoardFinanceContext();

  // Generate quarterly data from monthly data
  const quarterlyData = useMemo(() => {
    if (!financialData) return [];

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

    // Group months by quarters
    const quarterlyGroups: { [key: string]: any[][] } = {};

    availablePeriods.forEach((period) => {
      if (!period) return;

      const year = period.yearNumber;
      const month = period.monthNumber;
      let quarter: number;

      if (month <= 3) quarter = 1;
      else if (month <= 6) quarter = 2;
      else if (month <= 9) quarter = 3;
      else quarter = 4;

      const quarterKey = `Q${quarter} ${year}`;

      if (!quarterlyGroups[quarterKey]) {
        quarterlyGroups[quarterKey] = [];
      }

      const periodData = financialData[period.key];
      if (Array.isArray(periodData)) {
        quarterlyGroups[quarterKey].push(...periodData);
      }
    });

    // Calculate quarterly metrics
    const quarterlyMetrics: QuarterlyData[] = Object.entries(
      quarterlyGroups
    ).map(([quarter, monthData]) => {
      const revenue = monthData
        .filter((item) => item.account_type === "Income")
        .reduce(
          (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );

      const cogs = monthData
        .filter((item) => item.account_type === "COGS")
        .reduce(
          (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );

      const grossProfit = revenue - cogs;

      const expenses = monthData
        .filter((item) => item.account_type === "Expense")
        .reduce(
          (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );

      const netIncome = revenue - cogs - expenses;

      const assets = monthData
        .filter((item) => item.account_type === "Asset")
        .reduce(
          (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );

      const liabilities = monthData
        .filter((item) => item.account_type === "Liability")
        .reduce(
          (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );

      const equity = monthData
        .filter((item) => item.account_type === "Equity")
        .reduce(
          (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );

      return {
        quarter,
        revenue,
        cogs,
        grossProfit,
        expenses,
        netIncome,
        assets,
        liabilities,
        equity,
      };
    });

    return quarterlyMetrics;
  }, [financialData]);

  // Calculate summary statistics
  const summaryStats = useMemo(() => {
    if (quarterlyData.length === 0) return null;

    const totalRevenue = quarterlyData.reduce((sum, q) => sum + q.revenue, 0);
    const totalNetIncome = quarterlyData.reduce(
      (sum, q) => sum + q.netIncome,
      0
    );
    const avgRevenue = totalRevenue / quarterlyData.length;
    const avgNetIncome = totalNetIncome / quarterlyData.length;

    // Calculate growth rates
    const firstQuarter = quarterlyData[0];
    const lastQuarter = quarterlyData[quarterlyData.length - 1];
    const revenueGrowth =
      firstQuarter.revenue > 0
        ? ((lastQuarter.revenue - firstQuarter.revenue) /
            firstQuarter.revenue) *
          100
        : 0;
    const netIncomeGrowth =
      firstQuarter.netIncome > 0
        ? ((lastQuarter.netIncome - firstQuarter.netIncome) /
            firstQuarter.netIncome) *
          100
        : 0;

    return {
      totalRevenue: formatCurrency(totalRevenue),
      totalNetIncome: formatCurrency(totalNetIncome),
      avgRevenue: formatCurrency(avgRevenue),
      avgNetIncome: formatCurrency(avgNetIncome),
      revenueGrowth: revenueGrowth.toFixed(1),
      netIncomeGrowth: netIncomeGrowth.toFixed(1),
      quarters: quarterlyData.length,
    };
  }, [quarterlyData]);

  if (!financialData) {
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
        {summaryStats && tableConfig?.showSummary !== false && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {summaryStats.totalRevenue}
              </div>
              <div className="text-xs text-muted-foreground">
                Total Revenue
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                {summaryStats.totalNetIncome}
              </div>
              <div className="text-xs text-muted-foreground">
                Total Net Income
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                {summaryStats.avgRevenue}
              </div>
              <div className="text-xs text-muted-foreground">
                Avg Revenue
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                {summaryStats.revenueGrowth}%
              </div>
              <div className="text-xs text-muted-foreground">
                Revenue Growth
              </div>
            </div>
          </div>
        )}

        {quarterlyData.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2">Quarter</th>
                  <th className="text-right py-2">Revenue</th>
                  <th className="text-right py-2">COGS</th>
                  <th className="text-right py-2">Gross Profit</th>
                  <th className="text-right py-2">Expenses</th>
                  <th className="text-right py-2">Net Income</th>
                  <th className="text-right py-2">Assets</th>
                  <th className="text-right py-2">Liabilities</th>
                  <th className="text-right py-2">Equity</th>
                </tr>
              </thead>
              <tbody>
                {quarterlyData.map((quarter, index) => (
                  <tr
                    key={quarter.quarter}
                    className="border-b hover:bg-muted"
                  >
                    <td className="py-2 font-medium">{quarter.quarter}</td>
                    <td className="text-right py-2">
                      {formatCurrency(quarter.revenue)}
                    </td>
                    <td className="text-right py-2">
                      {formatCurrency(quarter.cogs)}
                    </td>
                    <td className="text-right py-2 text-green-600 dark:text-green-400 font-medium">
                      {formatCurrency(quarter.grossProfit)}
                    </td>
                    <td className="text-right py-2">
                      {formatCurrency(quarter.expenses)}
                    </td>
                    <td
                      className={`text-right py-2 font-medium ${
                        quarter.netIncome >= 0
                          ? "text-green-600 dark:text-green-400"
                          : "text-red-600 dark:text-red-400"
                      }`}
                    >
                      {formatCurrency(quarter.netIncome)}
                    </td>
                    <td className="text-right py-2">
                      {formatCurrency(quarter.assets)}
                    </td>
                    <td className="text-right py-2">
                      {formatCurrency(quarter.liabilities)}
                    </td>
                    <td className="text-right py-2">
                      {formatCurrency(quarter.equity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-4 text-xs text-muted-foreground text-center">
          Data from {quarterlyData.length} quarters across the selected time
          range
        </div>
      </CardContent>
    </Card>
  );
}
