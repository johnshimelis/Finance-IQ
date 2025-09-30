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

interface DashboardBalanceSheetProps {
  title?: string;
  description?: string;
}

interface BalanceSheetData {
  assets: {
    current: number;
    nonCurrent: number;
    total: number;
  };
  liabilities: {
    current: number;
    nonCurrent: number;
    total: number;
  };
  equity: {
    total: number;
  };
}

export default function DashboardBalanceSheet({
  title = "Balance Sheet",
  description = "Assets, liabilities and equity breakdown across the selected time period",
}: DashboardBalanceSheetProps) {
  const { financialData, selectedPeriod } = useBoardFinanceContext();

  // 🔍 DEBUG: Check what data we're receiving
  console.log('📊 DashboardBalanceSheet - Financial data received:', !!financialData);
  console.log('📊 DashboardBalanceSheet - Data periods:', financialData ? Object.keys(financialData) : 'No data');
  console.log('📊 DashboardBalanceSheet - Selected period:', selectedPeriod);
  if (financialData) {
    Object.keys(financialData).forEach(period => {
      console.log(`📊 Period ${period}: ${financialData[period]?.length || 0} items`);
      if (financialData[period] && financialData[period].length > 0) {
        console.log(`📊 Sample account types in ${period}:`, [...new Set(financialData[period].map((item: any) => item.account_type))]);
        console.log(`📊 Sample accounts in ${period}:`, financialData[period].slice(0, 3));
      }
    });
  }

  // Calculate balance sheet data across all periods
  const balanceSheetData = useMemo(() => {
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
    const aggregatedData: BalanceSheetData = {
      assets: { current: 0, nonCurrent: 0, total: 0 },
      liabilities: { current: 0, nonCurrent: 0, total: 0 },
      equity: { total: 0 },
    };

    availablePeriods.forEach((period) => {
      if (!period) return;

      const periodData = financialData[period.key];
      console.log(`🔍 DashboardBalanceSheet - Processing period: ${period.key}`);
      console.log(`🔍 DashboardBalanceSheet - Period data items: ${periodData?.length || 0}`);

      // Current Assets (Cash, Accounts Receivable, Inventory, etc.)
      const currentAssets = periodData
        .filter(
          (item: any) =>
            // Use proper account type mappings
            item.account_type === "Bank" ||
            item.account_type === "AcctRec" ||
            item.account_type === "OthCurrAsset" ||
            item.account_type === "INV" ||
            item.account_type === "WIP" ||
            item.account_type === "UBR" ||
            // Fallback to traditional Asset accounts with specific names
            (item.account_type === "Asset" &&
              (item.account_name?.toLowerCase().includes("cash") ||
                item.account_name?.toLowerCase().includes("receivable") ||
                item.account_name?.toLowerCase().includes("inventory") ||
                item.account_name?.toLowerCase().includes("prepaid")))
        )
        .reduce(
          (sum: number, item: any) =>
            sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );
      console.log(`🔍 DashboardBalanceSheet - Current assets for ${period.key}: ${currentAssets}`);
      aggregatedData.assets.current += currentAssets;

      // Non-Current Assets (Fixed Assets, Long-term investments, etc.)
      const nonCurrentAssets = periodData
        .filter(
          (item: any) =>
            // Use proper account type mappings
            item.account_type === "FixedAsset" ||
            item.account_type === "IA" ||
            item.account_type === "ONCA" ||
            // Fallback to traditional Asset accounts that are not current
            (item.account_type === "Asset" &&
              !item.account_name?.toLowerCase().includes("cash") &&
              !item.account_name?.toLowerCase().includes("receivable") &&
              !item.account_name?.toLowerCase().includes("inventory") &&
              !item.account_name?.toLowerCase().includes("prepaid"))
        )
        .reduce(
          (sum: number, item: any) =>
            sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );
      console.log(`🔍 DashboardBalanceSheet - Non-current assets for ${period.key}: ${nonCurrentAssets}`);
      aggregatedData.assets.nonCurrent += nonCurrentAssets;

      // Current Liabilities (Accounts Payable, Short-term debt, etc.)
      const currentLiabilities = periodData
        .filter(
          (item: any) =>
            // Use proper account type mappings
            item.account_type === "AcctPay" ||
            item.account_type === "OthCurrLiab" ||
            item.account_type === "CC" ||
            item.account_type === "DeferRevenue" ||
            // Fallback to traditional Liability accounts with specific names
            (item.account_type === "Liability" &&
              (item.account_name?.toLowerCase().includes("payable") ||
                item.account_name?.toLowerCase().includes("accrued") ||
                item.account_name?.toLowerCase().includes("short-term")))
        )
        .reduce(
          (sum: number, item: any) =>
            sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );
      console.log(`🔍 DashboardBalanceSheet - Current liabilities for ${period.key}: ${currentLiabilities}`);
      aggregatedData.liabilities.current += currentLiabilities;

      // Non-Current Liabilities (Long-term debt, etc.)
      const nonCurrentLiabilities = periodData
        .filter(
          (item: any) =>
            // Use proper account type mappings for long-term liabilities
            item.account_type === "LongTermLiab" ||
            // Fallback to traditional Liability accounts that are not current
            (item.account_type === "Liability" &&
              !item.account_name?.toLowerCase().includes("payable") &&
              !item.account_name?.toLowerCase().includes("accrued") &&
              !item.account_name?.toLowerCase().includes("short-term"))
        )
        .reduce(
          (sum: number, item: any) =>
            sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );
      console.log(`🔍 DashboardBalanceSheet - Non-current liabilities for ${period.key}: ${nonCurrentLiabilities}`);
      aggregatedData.liabilities.nonCurrent += nonCurrentLiabilities;
    });

    // Calculate totals
    aggregatedData.assets.total =
      aggregatedData.assets.current + aggregatedData.assets.nonCurrent;
    aggregatedData.liabilities.total =
      aggregatedData.liabilities.current +
      aggregatedData.liabilities.nonCurrent;

    // Equity = Assets - Liabilities
    aggregatedData.equity.total =
      aggregatedData.assets.total - aggregatedData.liabilities.total;

    console.log('🔍 DashboardBalanceSheet - Final calculated totals:', {
      currentAssets: aggregatedData.assets.current,
      nonCurrentAssets: aggregatedData.assets.nonCurrent,
      totalAssets: aggregatedData.assets.total,
      currentLiabilities: aggregatedData.liabilities.current,
      nonCurrentLiabilities: aggregatedData.liabilities.nonCurrent,
      totalLiabilities: aggregatedData.liabilities.total,
      totalEquity: aggregatedData.equity.total
    });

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

  if (!financialData || !balanceSheetData) {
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
        <div className="space-y-6">
          {/* Assets Section */}
          <div>
            <h3 className="text-lg font-semibold text-foreground mb-3">
              Assets
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="font-medium text-foreground">
                  Current Assets
                </span>
                <span className="text-lg font-semibold text-blue-600 dark:text-blue-400">
                  {formatCurrency(balanceSheetData.assets.current)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-medium text-foreground">
                  Non-Current Assets
                </span>
                <span className="text-lg font-semibold text-blue-600 dark:text-blue-400">
                  {formatCurrency(balanceSheetData.assets.nonCurrent)}
                </span>
              </div>
              <div className="border-t-2 border-blue-300 pt-3">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-bold text-foreground">
                    Total Assets
                  </span>
                  <span className="text-xl font-bold text-blue-600 dark:text-blue-400">
                    {formatCurrency(balanceSheetData.assets.total)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Liabilities Section */}
          <div>
            <h3 className="text-lg font-semibold text-foreground mb-3">
              Liabilities
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="font-medium text-foreground">
                  Current Liabilities
                </span>
                <span className="text-lg font-semibold text-red-600 dark:text-red-400">
                  {formatCurrency(balanceSheetData.liabilities.current)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-medium text-foreground">
                  Non-Current Liabilities
                </span>
                <span className="text-lg font-semibold text-red-600 dark:text-red-400">
                  {formatCurrency(balanceSheetData.liabilities.nonCurrent)}
                </span>
              </div>
              <div className="border-t-2 border-red-300 pt-3">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-bold text-foreground">
                    Total Liabilities
                  </span>
                  <span className="text-xl font-bold text-red-600 dark:text-red-400">
                    {formatCurrency(balanceSheetData.liabilities.total)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Equity Section */}
          <div>
            <h3 className="text-lg font-semibold text-foreground mb-3">
              Equity
            </h3>
            <div className="border-t-2 border-green-300 pt-3">
              <div className="flex justify-between items-center">
                <span className="text-lg font-bold text-foreground">
                  Total Equity
                </span>
                <span
                  className={`text-xl font-bold ${
                    balanceSheetData.equity.total >= 0
                      ? "text-green-600 dark:text-green-400"
                      : "text-red-600 dark:text-red-400"
                  }`}
                >
                  {balanceSheetData.equity.total >= 0 ? "" : "("}
                  {formatCurrency(Math.abs(balanceSheetData.equity.total))}
                  {balanceSheetData.equity.total >= 0 ? "" : ")"}
                </span>
              </div>
            </div>
          </div>

          {/* Financial Ratios */}
          <div className="mt-6 p-4 bg-muted dark:bg-gray-800 rounded-lg">
            <h4 className="font-medium text-foreground mb-3">
              Financial Ratios
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Current Ratio:</span>
                <span className="ml-2 font-medium text-foreground">
                  {balanceSheetData.liabilities.current > 0
                    ? (
                        balanceSheetData.assets.current /
                        balanceSheetData.liabilities.current
                      ).toFixed(2)
                    : "N/A"}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">Debt-to-Equity:</span>
                <span className="ml-2 font-medium text-foreground">
                  {balanceSheetData.equity.total > 0
                    ? (
                        balanceSheetData.liabilities.total /
                        balanceSheetData.equity.total
                      ).toFixed(2)
                    : "N/A"}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">Asset Turnover:</span>
                <span className="ml-2 font-medium text-foreground">
                  {balanceSheetData.assets.total > 0
                    ? (
                        balanceSheetData.assets.total /
                        balanceSheetData.assets.total
                      ).toFixed(2)
                    : "N/A"}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">Working Capital:</span>
                <span className="ml-2 font-medium text-foreground">
                  {formatCurrency(
                    balanceSheetData.assets.current -
                      balanceSheetData.liabilities.current
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* Summary Statistics */}
          <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-3">
              Period Summary
            </h4>
            {/* Data availability note */}
            {(balanceSheetData.assets.total === 0 ||
              balanceSheetData.liabilities.total === 0) && (
              <div className="mb-3 p-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded text-amber-700 dark:text-amber-300 text-xs">
                Note: Some account types may not be available in the current
                data.
                {balanceSheetData.assets.total === 0 &&
                  " No asset accounts found. "}
                {balanceSheetData.liabilities.total === 0 &&
                  " No liability accounts found. "}
                Chart shows $0 values for missing data.
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-blue-700 dark:text-blue-300">
                  Total Assets:
                </span>
                <span className="ml-2 font-medium text-blue-900 dark:text-blue-100">
                  {formatCurrency(balanceSheetData.assets.total)}
                </span>
              </div>
              <div>
                <span className="text-blue-700 dark:text-blue-300">
                  Total Liabilities:
                </span>
                <span className="ml-2 font-medium text-blue-900 dark:text-blue-100">
                  {formatCurrency(balanceSheetData.liabilities.total)}
                </span>
              </div>
              <div>
                <span className="text-blue-700 dark:text-blue-300">
                  Total Equity:
                </span>
                <span
                  className={`ml-2 font-medium ${
                    balanceSheetData.equity.total >= 0
                      ? "text-green-700 dark:text-green-400"
                      : "text-red-700 dark:text-red-400"
                  }`}
                >
                  {formatCurrency(balanceSheetData.equity.total)}
                </span>
              </div>
              <div>
                <span className="text-blue-700 dark:text-blue-300">
                  Net Worth:
                </span>
                <span
                  className={`ml-2 font-medium ${
                    balanceSheetData.equity.total >= 0
                      ? "text-green-700 dark:text-green-400"
                      : "text-red-700 dark:text-red-400"
                  }`}
                >
                  {formatCurrency(balanceSheetData.equity.total)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
