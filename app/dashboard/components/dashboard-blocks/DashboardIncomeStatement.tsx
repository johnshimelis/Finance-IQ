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

interface DashboardIncomeStatementProps {
  title?: string;
  description?: string;
}

interface IncomeStatementData {
  revenue: number;
  cogs: number;
  grossProfit: number;
  operatingExpenses: number;
  operatingIncome: number;
  otherIncome: number;
  otherExpenses: number;
  netIncome: number;
}

export default function DashboardIncomeStatement({
  title = "Income Statement",
  description = "Revenue and expense breakdown across the selected time period",
}: DashboardIncomeStatementProps) {
  const { financialData, selectedPeriod } = useBoardFinanceContext();

  // Calculate income statement data across all periods
  const incomeStatementData = useMemo(() => {
    if (!financialData) return null;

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

    // Aggregate data across all periods
    const aggregatedData: IncomeStatementData = {
      revenue: 0,
      cogs: 0,
      grossProfit: 0,
      operatingExpenses: 0,
      operatingIncome: 0,
      otherIncome: 0,
      otherExpenses: 0,
      netIncome: 0,
    };

    availablePeriods.forEach((period) => {
      if (!period) return;

      const periodData = financialData[period.key];

      // Revenue
      const periodRevenue = periodData
        .filter((item: any) => item.account_type === "Income")
        .reduce(
          (sum: number, item: any) =>
            sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );
      aggregatedData.revenue += periodRevenue;

      // COGS - with fallback to relevant expense accounts if no COGS accounts exist
      let periodCOGS = periodData
        .filter((item: any) => item.account_type === "COGS")
        .reduce(
          (sum: number, item: any) =>
            sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );

      // If no COGS accounts, look for relevant expense accounts
      if (periodCOGS === 0) {
        const relevantExpenses = periodData
          .filter(
            (item: any) =>
              item.account_type === "Expense" &&
              (item.account_name?.toLowerCase().includes("cost") ||
                item.account_name?.toLowerCase().includes("goods") ||
                item.account_name?.toLowerCase().includes("material") ||
                item.account_name?.toLowerCase().includes("production") ||
                item.account_name?.toLowerCase().includes("inventory") ||
                item.account_name?.toLowerCase().includes("purchase"))
          )
          .reduce(
            (sum: number, item: any) =>
              sum + Math.abs(parseFloat(item.balance || 0)),
            0
          );
        periodCOGS = relevantExpenses;
      }

      aggregatedData.cogs += periodCOGS;

      // Operating Expenses
      const periodOperatingExpenses = periodData
        .filter(
          (item: any) =>
            item.account_type === "Expense" &&
            !item.account_name?.toLowerCase().includes("interest") &&
            !item.account_name?.toLowerCase().includes("tax")
        )
        .reduce(
          (sum: number, item: any) =>
            sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );
      aggregatedData.operatingExpenses += periodOperatingExpenses;

      // Other Income
      const periodOtherIncome = periodData
        .filter(
          (item: any) =>
            item.account_type === "Income" &&
            !item.account_name?.toLowerCase().includes("revenue") &&
            !item.account_name?.toLowerCase().includes("sales")
        )
        .reduce(
          (sum: number, item: any) =>
            sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );
      aggregatedData.otherIncome += periodOtherIncome;

      // Other Expenses
      const periodOtherExpenses = periodData
        .filter(
          (item: any) =>
            item.account_type === "Expense" &&
            (item.account_name?.toLowerCase().includes("interest") ||
              item.account_name?.toLowerCase().includes("tax"))
        )
        .reduce(
          (sum: number, item: any) =>
            sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );
      aggregatedData.otherExpenses += periodOtherExpenses;
    });

    // Calculate derived values
    aggregatedData.grossProfit = aggregatedData.revenue - aggregatedData.cogs;
    aggregatedData.operatingIncome =
      aggregatedData.grossProfit - aggregatedData.operatingExpenses;
    aggregatedData.netIncome =
      aggregatedData.operatingIncome +
      aggregatedData.otherIncome -
      aggregatedData.otherExpenses;

    return aggregatedData;
  }, [financialData]);

  // Calculate period count and date range
  const periodInfo = useMemo(() => {
    if (!financialData) return null;

    const periods = Object.keys(financialData)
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

        const date = new Date(parseInt(year), monthIndex);
        return { key, date };
      })
      .filter((item) => item !== null)
      .sort((a, b) => a!.date.getTime() - b!.date.getTime());

    if (periods.length === 0) return null;

    const firstPeriod = periods[0]!;
    const lastPeriod = periods[periods.length - 1]!;

    return {
      count: periods.length,
      startDate: firstPeriod.date.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      }),
      endDate: lastPeriod.date.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      }),
    };
  }, [financialData]);

  if (!financialData || !incomeStatementData) {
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
        <CardTitle>{title}</CardTitle>
        <CardDescription>
          {description}
          {periodInfo && (
            <span className="block text-sm text-muted-foreground mt-1">
              {periodInfo.count} periods from {periodInfo.startDate} to{" "}
              {periodInfo.endDate}
            </span>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Revenue Section */}
          <div className="border-b border-border pb-3">
            <div className="flex justify-between items-center">
              <span className="font-medium text-foreground">
                Revenue
              </span>
              <span className="text-lg font-semibold text-green-600 dark:text-green-400">
                {formatCurrency(incomeStatementData.revenue)}
              </span>
            </div>
          </div>

          {/* COGS Section */}
          <div className="border-b border-border pb-3">
            <div className="flex justify-between items-center">
              <span className="font-medium text-foreground">
                Cost of Goods Sold
              </span>
              <span className="text-lg font-semibold text-red-600 dark:text-red-400">
                ({formatCurrency(incomeStatementData.cogs)})
              </span>
            </div>
          </div>

          {/* Gross Profit Section */}
          <div className="border-b-2 border-border pb-3">
            <div className="flex justify-between items-center">
              <span className="font-semibold text-foreground">
                Gross Profit
              </span>
              <span className="text-xl font-bold text-blue-600 dark:text-blue-400">
                {formatCurrency(incomeStatementData.grossProfit)}
              </span>
            </div>
            <div className="text-sm text-muted-foreground mt-1">
              Gross Margin:{" "}
              {incomeStatementData.revenue > 0
                ? (
                    (incomeStatementData.grossProfit /
                      incomeStatementData.revenue) *
                    100
                  ).toFixed(1)
                : 0}
              %
            </div>
          </div>

          {/* Operating Expenses Section */}
          <div className="border-b border-border pb-3">
            <div className="flex justify-between items-center">
              <span className="font-medium text-foreground">
                Operating Expenses
              </span>
              <span className="text-lg font-semibold text-red-600 dark:text-red-400">
                ({formatCurrency(incomeStatementData.operatingExpenses)})
              </span>
            </div>
            <div className="text-sm text-muted-foreground mt-1">
              {incomeStatementData.revenue > 0
                ? (
                    (incomeStatementData.operatingExpenses /
                      incomeStatementData.revenue) *
                    100
                  ).toFixed(1)
                : 0}
              % of Revenue
            </div>
          </div>

          {/* Operating Income Section */}
          <div className="border-b-2 border-border pb-3">
            <div className="flex justify-between items-center">
              <span className="font-semibold text-foreground">
                Operating Income
              </span>
              <span className="text-xl font-bold text-blue-600 dark:text-blue-400">
                {formatCurrency(incomeStatementData.operatingIncome)}
              </span>
            </div>
            <div className="text-sm text-muted-foreground mt-1">
              Operating Margin:{" "}
              {incomeStatementData.revenue > 0
                ? (
                    (incomeStatementData.operatingIncome /
                      incomeStatementData.revenue) *
                    100
                  ).toFixed(1)
                : 0}
              %
            </div>
          </div>

          {/* Other Income/Expenses Section */}
          {(incomeStatementData.otherIncome > 0 ||
            incomeStatementData.otherExpenses > 0) && (
            <>
              {incomeStatementData.otherIncome > 0 && (
                <div className="border-b border-border pb-2">
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-foreground">
                      Other Income
                    </span>
                    <span className="text-lg font-semibold text-green-600 dark:text-green-400">
                      {formatCurrency(incomeStatementData.otherIncome)}
                    </span>
                  </div>
                </div>
              )}

              {incomeStatementData.otherExpenses > 0 && (
                <div className="border-b border-border pb-2">
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-foreground">
                      Other Expenses
                    </span>
                    <span className="text-lg font-semibold text-red-600 dark:text-red-400">
                      ({formatCurrency(incomeStatementData.otherExpenses)})
                    </span>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Net Income Section */}
          <div className="border-t-2 border-border pt-3">
            <div className="flex justify-between items-center">
              <span className="text-xl font-bold text-foreground">
                Net Income
              </span>
              <span
                className={`text-2xl font-bold ${
                  incomeStatementData.netIncome >= 0
                    ? "text-green-600 dark:text-green-400"
                    : "text-red-600 dark:text-red-400"
                }`}
              >
                {incomeStatementData.netIncome >= 0 ? "" : "("}
                {formatCurrency(Math.abs(incomeStatementData.netIncome))}
                {incomeStatementData.netIncome >= 0 ? "" : ")"}
              </span>
            </div>
            <div className="text-sm text-muted-foreground mt-1">
              Net Margin:{" "}
              {incomeStatementData.revenue > 0
                ? (
                    (incomeStatementData.netIncome /
                      incomeStatementData.revenue) *
                    100
                  ).toFixed(1)
                : 0}
              %
            </div>
          </div>
        </div>

        {/* Summary Statistics */}
        <div className="mt-6 p-4 bg-muted dark:bg-gray-800 rounded-lg">
          <h4 className="font-medium text-foreground mb-3">
            Period Summary
          </h4>
          {/* Data availability note */}
          {(incomeStatementData.revenue === 0 ||
            incomeStatementData.cogs === 0) && (
            <div className="mb-3 p-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded text-amber-700 dark:text-amber-300 text-xs">
              Note: Some account types may not be available in the current data.
              {incomeStatementData.revenue === 0 &&
                " No revenue accounts found. "}
              {incomeStatementData.cogs === 0 && " No COGS accounts found. "}
              Chart shows $0 values for missing data.
            </div>
          )}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">
                Total Revenue:
              </span>
              <span className="ml-2 font-medium text-foreground">
                {formatCurrency(incomeStatementData.revenue)}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">
                Total COGS:
              </span>
              <span className="ml-2 font-medium text-foreground">
                {formatCurrency(incomeStatementData.cogs)}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">
                Total Expenses:
              </span>
              <span className="ml-2 font-medium text-foreground">
                {formatCurrency(incomeStatementData.operatingExpenses)}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">
                Net Income:
              </span>
              <span
                className={`ml-2 font-medium ${
                  incomeStatementData.netIncome >= 0
                    ? "text-green-600 dark:text-green-400"
                    : "text-red-600 dark:text-red-400"
                }`}
              >
                {formatCurrency(incomeStatementData.netIncome)}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
