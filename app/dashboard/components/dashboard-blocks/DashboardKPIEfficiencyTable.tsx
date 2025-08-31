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

interface DashboardKPIEfficiencyTableProps {
  title?: string;
  description?: string;
  tableConfig?: {
    showSummary?: boolean;
    showGrowth?: boolean;
    showTrends?: boolean;
    kpisToShow?: string[];
  };
}

interface EfficiencyData {
  period: string;
  assetTurnover: number;
  inventoryTurnover: number;
  receivablesTurnover: number;
  payablesTurnover: number;
  fixedAssetTurnover: number;
  totalAssetTurnover: number;
  returnOnEquity: number;
  grossMargin: number;
}

export default function DashboardKPIEfficiencyTable({
  title = "Efficiency KPIs Table",
  description = "Efficiency indicators across the selected time period",
  tableConfig,
}: DashboardKPIEfficiencyTableProps) {
  const { financialData, selectedPeriod } = useBoardFinanceContext();

  // Use tableConfig.kpisToShow if available, otherwise show all KPIs by default
  const [selectedKPIs, setSelectedKPIs] = useState<string[]>(
    tableConfig?.kpisToShow || [
      "assetTurnover",
      "inventoryTurnover",
      "receivablesTurnover",
      "returnOnEquity",
      "grossMargin",
    ]
  );

  // Update selectedKPIs when tableConfig changes
  useEffect(() => {
    if (tableConfig?.kpisToShow) {
      setSelectedKPIs(tableConfig.kpisToShow);
    }
  }, [tableConfig?.kpisToShow]);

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
          assetTurnover: calculateKPI(periodData, "assetTurnover"),
          inventoryTurnover: calculateKPI(periodData, "inventoryTurnover"),
          receivablesTurnover: calculateKPI(periodData, "receivablesTurnover"),
          payablesTurnover: calculateKPI(periodData, "payablesTurnover"),
          fixedAssetTurnover: calculateKPI(periodData, "fixedAssetTurnover"),
          totalAssetTurnover: calculateKPI(periodData, "totalAssetTurnover"),
          returnOnEquity: calculateKPI(periodData, "returnOnEquity"),
          grossMargin: calculateKPI(periodData, "grossMargin"),
        };
      })
      .filter((item) => item !== null) as EfficiencyData[];
  }, [financialData]);

  // Calculate summary statistics
  const summaryStats = useMemo(() => {
    if (tableData.length === 0) return null;

    const kpiNames = {
      assetTurnover: "Asset Turnover",
      inventoryTurnover: "Inventory Turnover",
      receivablesTurnover: "Receivables Turnover",
      payablesTurnover: "Payables Turnover",
      fixedAssetTurnover: "Fixed Asset Turnover",
      totalAssetTurnover: "Total Asset Turnover",
      returnOnEquity: "Return on Equity",
      grossMargin: "Gross Margin",
    };

    const stats: Record<string, any> = {};

    Object.keys(kpiNames).forEach((kpiId) => {
      const values = tableData.map(
        (row) => row[kpiId as keyof EfficiencyData] as number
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
        average: average.toFixed(2),
        max: max.toFixed(2),
        min: min.toFixed(2),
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
        {summaryStats && tableConfig?.showSummary !== false && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
            {selectedKPIs.map((kpiId) => (
              <div key={kpiId} className="text-center">
                <div className="text-lg font-bold text-cyan-600">
                  {summaryStats[kpiId]?.average}
                </div>
                <div className="text-xs text-muted-foreground">
                  {kpiId === "assetTurnover"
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
                  {selectedKPIs.includes("assetTurnover") && (
                    <th className="text-right py-2">Asset Turnover</th>
                  )}
                  {selectedKPIs.includes("inventoryTurnover") && (
                    <th className="text-right py-2">Inventory Turnover</th>
                  )}
                  {selectedKPIs.includes("receivablesTurnover") && (
                    <th className="text-right py-2">Receivables Turnover</th>
                  )}
                  {selectedKPIs.includes("payablesTurnover") && (
                    <th className="text-right py-2">Payables Turnover</th>
                  )}
                  {selectedKPIs.includes("fixedAssetTurnover") && (
                    <th className="text-right py-2">Fixed Asset Turnover</th>
                  )}
                  {selectedKPIs.includes("totalAssetTurnover") && (
                    <th className="text-right py-2">Total Asset Turnover</th>
                  )}
                  {selectedKPIs.includes("returnOnEquity") && (
                    <th className="text-right py-2">Return on Equity (%)</th>
                  )}
                  {selectedKPIs.includes("grossMargin") && (
                    <th className="text-right py-2">Gross Margin (%)</th>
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
                    {selectedKPIs.includes("assetTurnover") && (
                      <td className="text-right py-2">
                        {row.assetTurnover.toFixed(2)}
                      </td>
                    )}
                    {selectedKPIs.includes("inventoryTurnover") && (
                      <td className="text-right py-2">
                        {row.inventoryTurnover.toFixed(2)}
                      </td>
                    )}
                    {selectedKPIs.includes("receivablesTurnover") && (
                      <td className="text-right py-2">
                        {row.receivablesTurnover.toFixed(2)}
                      </td>
                    )}
                    {selectedKPIs.includes("payablesTurnover") && (
                      <td className="text-right py-2">
                        {row.payablesTurnover.toFixed(2)}
                      </td>
                    )}
                    {selectedKPIs.includes("fixedAssetTurnover") && (
                      <td className="text-right py-2">
                        {row.fixedAssetTurnover.toFixed(2)}
                      </td>
                    )}
                    {selectedKPIs.includes("totalAssetTurnover") && (
                      <td className="text-right py-2">
                        {row.totalAssetTurnover.toFixed(2)}
                      </td>
                    )}
                    {selectedKPIs.includes("returnOnEquity") && (
                      <td className="text-right py-2">
                        {row.returnOnEquity.toFixed(2)}%
                      </td>
                    )}
                    {selectedKPIs.includes("grossMargin") && (
                      <td className="text-right py-2">
                        {row.grossMargin.toFixed(2)}%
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
