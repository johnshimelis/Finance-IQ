import React, { useState, useEffect, useMemo } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";
import { formatCurrency } from "@/lib/utils";

interface DashboardKPILiquidityTableProps {
  title?: string;
  description?: string;
  tableConfig?: {
    showSummary?: boolean;
    showGrowth?: boolean;
    showTrends?: boolean;
    kpisToShow?: string[];
  };
}

interface LiquidityData {
  period: string;
  currentRatio: number;
  quickRatio: number;
  cashRatio: number;
  workingCapital: number;
  cashConversionCycle: number;
  daysSalesOutstanding: number;
}

export default function DashboardKPILiquidityTable({
  title = "Liquidity KPIs Table",
  description = "Liquidity indicators across the selected time period",
  tableConfig,
}: DashboardKPILiquidityTableProps) {
  const { financialData, selectedPeriod } = useBoardFinanceContext();

  // Use tableConfig.kpisToShow if available, otherwise show all KPIs by default
  const [selectedKPIs, setSelectedKPIs] = useState<string[]>(
    tableConfig?.kpisToShow || ["currentRatio", "quickRatio", "workingCapital"]
  );

  // Update selectedKPIs when tableConfig changes
  useEffect(() => {
    if (tableConfig?.kpisToShow) {
      setSelectedKPIs(tableConfig.kpisToShow);
    }
  }, [tableConfig?.kpisToShow]);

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

  // Generate table data from financial data
  const tableData = useMemo(() => {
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

    // Generate data for each period
    return availablePeriods
      .map((period) => {
        if (!period) return null;

        const periodData = financialData[period.key];
        const periodLabel = period.date.toLocaleDateString("en-US", {
          month: "short",
          year: "numeric",
        });

        return {
          period: periodLabel,
          currentRatio: calculateKPI(periodData, "currentRatio"),
          quickRatio: calculateKPI(periodData, "quickRatio"),
          cashRatio: calculateKPI(periodData, "cashRatio"),
          workingCapital: calculateKPI(periodData, "workingCapital"),
          cashConversionCycle: calculateKPI(periodData, "cashConversionCycle"),
          daysSalesOutstanding: calculateKPI(
            periodData,
            "daysSalesOutstanding"
          ),
        };
      })
      .filter((item) => item !== null) as LiquidityData[];
  }, [financialData]);

  // Calculate summary statistics
  const summaryStats = useMemo(() => {
    if (tableData.length === 0) return null;

    const kpiNames = {
      currentRatio: "Current Ratio",
      quickRatio: "Quick Ratio",
      cashRatio: "Cash Ratio",
      workingCapital: "Working Capital",
      cashConversionCycle: "Cash Conversion Cycle",
      daysSalesOutstanding: "Days Sales Outstanding",
    };

    const stats: Record<string, any> = {};

    Object.keys(kpiNames).forEach((kpiId) => {
      const values = tableData.map(
        (row) => row[kpiId as keyof LiquidityData] as number
      );
      const total = values.reduce((sum, val) => sum + val, 0);
      const average = total / values.length;
      const max = Math.max(...values);
      const min = Math.min(...values);

      // Calculate growth rate (first to last period)
      const firstValue = values[0];
      const lastValue = values[values.length - 1];
      const growthRate =
        firstValue > 0 ? ((lastValue - firstValue) / firstValue) * 100 : 0;

      stats[kpiId] = {
        average:
          kpiId === "workingCapital"
            ? formatCurrency(average)
            : average.toFixed(2),
        max: kpiId === "workingCapital" ? formatCurrency(max) : max.toFixed(2),
        min: kpiId === "workingCapital" ? formatCurrency(min) : min.toFixed(1),
        growthRate: growthRate.toFixed(1),
      };
    });

    return stats;
  }, [tableData]);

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
          </div>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {summaryStats && tableConfig?.showSummary !== false && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
            {selectedKPIs.map((kpiId) => (
              <div key={kpiId} className="text-center">
                <div className="text-lg font-bold text-blue-600 dark:text-blue-400">
                  {summaryStats[kpiId]?.average}
                </div>
                <div className="text-xs text-muted-foreground">
                  {kpiId === "currentRatio"
                    ? "Current Ratio"
                    : kpiId === "quickRatio"
                    ? "Quick Ratio"
                    : kpiId === "cashRatio"
                    ? "Cash Ratio"
                    : kpiId === "workingCapital"
                    ? "Working Capital"
                    : kpiId === "cashConversionCycle"
                    ? "Cash Conv. Cycle"
                    : kpiId === "daysSalesOutstanding"
                    ? "Days Sales Out."
                    : kpiId}
                </div>
              </div>
            ))}
          </div>
        )}

        {tableData.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2">Period</th>
                  {selectedKPIs.includes("currentRatio") && (
                    <th className="text-right py-2">Current Ratio</th>
                  )}
                  {selectedKPIs.includes("quickRatio") && (
                    <th className="text-right py-2">Quick Ratio</th>
                  )}
                  {selectedKPIs.includes("cashRatio") && (
                    <th className="text-right py-2">Cash Ratio</th>
                  )}
                  {selectedKPIs.includes("workingCapital") && (
                    <th className="text-right py-2">Working Capital</th>
                  )}
                  {selectedKPIs.includes("cashConversionCycle") && (
                    <th className="text-right py-2">Cash Conv. Cycle</th>
                  )}
                  {selectedKPIs.includes("daysSalesOutstanding") && (
                    <th className="text-right py-2">Days Sales Out.</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {tableData.map((row, index) => (
                  <tr
                    key={row.period}
                    className="border-b hover:bg-muted"
                  >
                    <td className="py-2 font-medium">{row.period}</td>
                    {selectedKPIs.includes("currentRatio") && (
                      <td className="text-right py-2">
                        {row.currentRatio.toFixed(2)}
                      </td>
                    )}
                    {selectedKPIs.includes("quickRatio") && (
                      <td className="text-right py-2">
                        {row.quickRatio.toFixed(2)}
                      </td>
                    )}
                    {selectedKPIs.includes("cashRatio") && (
                      <td className="text-right py-2">
                        {row.cashRatio.toFixed(2)}
                      </td>
                    )}
                    {selectedKPIs.includes("workingCapital") && (
                      <td className="text-right py-2 text-green-600 dark:text-green-400 font-medium">
                        {formatCurrency(row.workingCapital)}
                      </td>
                    )}
                    {selectedKPIs.includes("cashConversionCycle") && (
                      <td className="text-right py-2">
                        {row.cashConversionCycle.toFixed(1)}
                      </td>
                    )}
                    {selectedKPIs.includes("daysSalesOutstanding") && (
                      <td className="text-right py-2">
                        {row.daysSalesOutstanding.toFixed(1)}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-4 text-xs text-muted-foreground text-center">
          Data from {tableData.length} periods across the selected time range
        </div>
      </CardContent>
    </Card>
  );
}
