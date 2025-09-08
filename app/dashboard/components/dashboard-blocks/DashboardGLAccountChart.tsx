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
  accountsToShow?: string[];
  accountTypes?: string[];
}

interface DashboardGLAccountChartProps {
  title?: string;
  description?: string;
  chartConfig?: ChartConfig;
}

// Get color based on account type
const getAccountTypeColor = (accountType: string) => {
  switch (accountType.toLowerCase()) {
    case "income":
      return "#10b981"; // green
    case "expense":
      return "#ef4444"; // red
    case "asset":
      return "#3b82f6"; // blue
    case "liability":
      return "#f59e0b"; // amber
    case "equity":
      return "#8b5cf6"; // violet
    case "cogs":
      return "#dc2626"; // red-600
    default:
      return "#6b7280"; // gray
  }
};

export default function DashboardGLAccountChart({
  title = "General Ledger Account Analysis",
  description = "Account balances and trends across the selected time period",
  chartConfig,
}: DashboardGLAccountChartProps) {
  const { financialData, selectedPeriod } = useBoardFinanceContext();

  // Get unique account types and names from the data
  const accountTypes = useMemo(() => {
    if (!financialData) return [];

    const types = new Set<string>();
    Object.values(financialData).forEach((periodData) => {
      if (Array.isArray(periodData)) {
        periodData.forEach((item) => {
          if (item.account_type) {
            types.add(item.account_type);
          }
        });
      }
    });
    return Array.from(types);
  }, [financialData]);

  const accountNames = useMemo(() => {
    if (!financialData) return [];

    const names = new Set<string>();
    Object.values(financialData).forEach((periodData) => {
      if (Array.isArray(periodData)) {
        periodData.forEach((item) => {
          if (item.account_name) {
            names.add(item.account_name);
          }
        });
      }
    });
    return Array.from(names);
  }, [financialData]);

  // Filter accounts based on chartConfig
  const filteredAccountTypes = useMemo(() => {
    if (chartConfig?.accountTypes && chartConfig.accountTypes.length > 0) {
      return accountTypes.filter((type) =>
        chartConfig.accountTypes!.includes(type)
      );
    }
    return accountTypes;
  }, [accountTypes, chartConfig?.accountTypes]);

  const filteredAccountNames = useMemo(() => {
    if (chartConfig?.accountsToShow && chartConfig.accountsToShow.length > 0) {
      return accountNames.filter((name) =>
        chartConfig.accountsToShow!.includes(name)
      );
    }
    return accountNames.slice(0, 10); // Limit to first 10 accounts by default
  }, [accountNames, chartConfig?.accountsToShow]);

  // Generate chart data for account types
  const generateAccountTypeData = (accountType: string): MetricData => {
    if (!financialData) {
      return {
        id: accountType,
        label: accountType,
        chartType: chartConfig?.chartType || "bar",
        data: [],
        color: getAccountTypeColor(accountType),
        currencyCode: "USD",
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
        if (!Array.isArray(periodData)) return null;

        // Sum all accounts of this type for this period
        const value = periodData
          .filter((item) => item.account_type === accountType)
          .reduce(
            (sum, item) => sum + Math.abs(parseFloat(item.balance || "0")),
            0
          );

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
      id: accountType,
      label: accountType,
      chartType: chartConfig?.chartType || "bar",
      data: dataPoints,
      color: getAccountTypeColor(accountType),
      currencyCode: "USD",
    };
  };

  // Generate chart data for specific account names
  const generateAccountNameData = (accountName: string): MetricData => {
    if (!financialData) {
      return {
        id: accountName,
        label: accountName,
        chartType: chartConfig?.chartType || "line",
        data: [],
        color: "#3b82f6", // blue
        currencyCode: "USD",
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
        if (!Array.isArray(periodData)) return null;

        // Find the specific account for this period
        const account = periodData.find(
          (item) => item.account_name === accountName
        );
        const value = account
          ? Math.abs(parseFloat(account.balance || "0"))
          : 0;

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
      id: accountName,
      label: accountName,
      chartType: chartConfig?.chartType || "line",
      data: dataPoints,
      color: "#3b82f6", // blue
      currencyCode: "USD",
    };
  };

  // Generate chart data based on what we want to show
  const chartData = useMemo(() => {
    if (filteredAccountTypes.length > 0) {
      return filteredAccountTypes.map((type) => generateAccountTypeData(type));
    } else if (filteredAccountNames.length > 0) {
      return filteredAccountNames.map((name) => generateAccountNameData(name));
    }
    return [];
  }, [filteredAccountTypes, filteredAccountNames, financialData, chartConfig]);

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

    return {
      total: formatCurrency(total),
      average: formatCurrency(average),
      max: formatCurrency(max),
      min: formatCurrency(min),
      growthRate: growthRate.toFixed(1),
      periods: allValues.length,
    };
  }, [chartData]);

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
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {/* {summaryStats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center">
              <div className="text-1xl font-bold text-blue-600 dark:text-blue-400">
                {summaryStats.total}
              </div>
              <div className="text-xs text-muted-foreground">Total</div>
            </div>
            <div className="text-center">
              <div className="text-1xl font-bold text-green-600 dark:text-green-400">
                {summaryStats.average}
              </div>
              <div className="text-xs text-muted-foreground">Average</div>
            </div>
            <div className="text-center">
              <div className="text-1xl font-bold text-purple-600">
                {summaryStats.max}
              </div>
              <div className="text-xs text-muted-foreground">Peak</div>
            </div>
            <div className="text-center">
              <div className="text-1xl font-bold text-orange-600">
                {summaryStats.growthRate}%
              </div>
              <div className="text-xs text-muted-foreground">Growth</div>
            </div>
          </div>
        )} */}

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
