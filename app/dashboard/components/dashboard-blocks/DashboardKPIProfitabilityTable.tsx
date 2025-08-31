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

interface DashboardKPIProfitabilityTableProps {
  title?: string;
  description?: string;
  tableConfig?: {
    showSummary?: boolean;
    showGrowth?: boolean;
    showTrends?: boolean;
    kpisToShow?: string[];
  };
}

interface ProfitabilityData {
  period: string;
  grossProfitMargin: number;
  netProfitMargin: number;
  operatingMargin: number;
  ebitdaMargin: number;
  returnOnEquity: number;
  returnOnAssets: number;
}

export default function DashboardKPIProfitabilityTable({
  title = "Profitability KPIs Table",
  description = "Profitability indicators across the selected time period",
  tableConfig,
}: DashboardKPIProfitabilityTableProps) {
  const { financialData, selectedPeriod } = useBoardFinanceContext();

  // Use tableConfig.kpisToShow if available, otherwise show all KPIs by default
  const [selectedKPIs, setSelectedKPIs] = useState<string[]>(
    tableConfig?.kpisToShow || [
      "grossProfitMargin",
      "netProfitMargin",
      "operatingMargin",
    ]
  );

  // Update selectedKPIs when tableConfig changes
  useEffect(() => {
    if (tableConfig?.kpisToShow) {
      setSelectedKPIs(tableConfig.kpisToShow);
    }
  }, [tableConfig?.kpisToShow]);

  // Calculate profitability KPIs from financial data
  const calculateKPI = (data: any[], kpiId: string): number => {
    if (!data || !Array.isArray(data)) return 0;

    const revenue = data
      .filter((item) => item.account_type === "Income")
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    const cogs = data
      .filter((item) => item.account_type === "COGS")
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    const operatingExpenses = data
      .filter((item) => item.account_type === "Expense")
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    const otherIncome = data
      .filter((item) => item.account_type === "Other Income")
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    const otherExpenses = data
      .filter((item) => item.account_type === "Other Expense")
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    const totalAssets = data
      .filter((item) => item.account_type === "Asset")
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    const totalEquity = data
      .filter((item) => item.account_type === "Equity")
      .reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    const grossProfit = revenue - cogs;
    const operatingIncome = grossProfit - operatingExpenses;
    const netIncome = operatingIncome + otherIncome - otherExpenses;
    const ebitda = operatingIncome; // Simplified EBITDA calculation

    switch (kpiId) {
      case "grossProfitMargin":
        return revenue > 0 ? (grossProfit / revenue) * 100 : 0;

      case "netProfitMargin":
        return revenue > 0 ? (netIncome / revenue) * 100 : 0;

      case "operatingMargin":
        return revenue > 0 ? (operatingIncome / revenue) * 100 : 0;

      case "ebitdaMargin":
        return revenue > 0 ? (ebitda / revenue) * 100 : 0;

      case "returnOnEquity":
        return totalEquity > 0 ? (netIncome / totalEquity) * 100 : 0;

      case "returnOnAssets":
        return totalAssets > 0 ? (netIncome / totalAssets) * 100 : 0;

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
          grossProfitMargin: calculateKPI(periodData, "grossProfitMargin"),
          netProfitMargin: calculateKPI(periodData, "netProfitMargin"),
          operatingMargin: calculateKPI(periodData, "operatingMargin"),
          ebitdaMargin: calculateKPI(periodData, "ebitdaMargin"),
          returnOnEquity: calculateKPI(periodData, "returnOnEquity"),
          returnOnAssets: calculateKPI(periodData, "returnOnAssets"),
        };
      })
      .filter((item) => item !== null) as ProfitabilityData[];
  }, [financialData]);

  // Calculate summary statistics
  const summaryStats = useMemo(() => {
    if (tableData.length === 0) return null;

    const kpiNames = {
      grossProfitMargin: "Gross Profit Margin",
      netProfitMargin: "Net Profit Margin",
      operatingMargin: "Operating Margin",
      ebitdaMargin: "EBITDA Margin",
      returnOnEquity: "Return on Equity",
      returnOnAssets: "Return on Assets",
    };

    const stats: Record<string, any> = {};

    Object.keys(kpiNames).forEach((kpiId) => {
      const values = tableData.map(
        (row) => row[kpiId as keyof ProfitabilityData] as number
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
              "grossProfitMargin",
              "netProfitMargin",
              "operatingMargin",
              "ebitdaMargin",
              "returnOnEquity",
              "returnOnAssets",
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
                {kpiId === "grossProfitMargin"
                  ? "GPM"
                  : kpiId === "netProfitMargin"
                  ? "NPM"
                  : kpiId === "operatingMargin"
                  ? "OM"
                  : kpiId === "ebitdaMargin"
                  ? "EBITDA"
                  : kpiId === "returnOnEquity"
                  ? "ROE"
                  : kpiId === "returnOnAssets"
                  ? "ROA"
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
                  {summaryStats[kpiId]?.average}%
                </div>
                <div className="text-xs text-muted-foreground">
                  {kpiId === "grossProfitMargin"
                    ? "Gross Profit Margin"
                    : kpiId === "netProfitMargin"
                    ? "Net Profit Margin"
                    : kpiId === "operatingMargin"
                    ? "Operating Margin"
                    : kpiId === "ebitdaMargin"
                    ? "EBITDA Margin"
                    : kpiId === "returnOnEquity"
                    ? "Return on Equity"
                    : kpiId === "returnOnAssets"
                    ? "Return on Assets"
                    : kpiId}
                </div>
              </div>
            ))}
          </div>
        )}

        {tableData.length > 0 && (
          <div className="overflow-auto max-h-96">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2">Period</th>
                  {selectedKPIs.includes("grossProfitMargin") && (
                    <th className="text-right py-2">Gross Profit Margin</th>
                  )}
                  {selectedKPIs.includes("netProfitMargin") && (
                    <th className="text-right py-2">Net Profit Margin</th>
                  )}
                  {selectedKPIs.includes("operatingMargin") && (
                    <th className="text-right py-2">Operating Margin</th>
                  )}
                  {selectedKPIs.includes("ebitdaMargin") && (
                    <th className="text-right py-2">EBITDA Margin</th>
                  )}
                  {selectedKPIs.includes("returnOnEquity") && (
                    <th className="text-right py-2">Return on Equity</th>
                  )}
                  {selectedKPIs.includes("returnOnAssets") && (
                    <th className="text-right py-2">Return on Assets</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {tableData.map((row) => (
                  <tr
                    key={row.period}
                    className="border-b hover:bg-muted"
                  >
                    <td className="py-2 font-medium">{row.period}</td>
                    {selectedKPIs.includes("grossProfitMargin") && (
                      <td className="text-right py-2">
                        {row.grossProfitMargin.toFixed(2)}%
                      </td>
                    )}
                    {selectedKPIs.includes("netProfitMargin") && (
                      <td className="text-right py-2">
                        {row.netProfitMargin.toFixed(2)}%
                      </td>
                    )}
                    {selectedKPIs.includes("operatingMargin") && (
                      <td className="text-right py-2">
                        {row.operatingMargin.toFixed(2)}%
                      </td>
                    )}
                    {selectedKPIs.includes("ebitdaMargin") && (
                      <td className="text-right py-2">
                        {row.ebitdaMargin.toFixed(2)}%
                      </td>
                    )}
                    {selectedKPIs.includes("returnOnEquity") && (
                      <td className="text-right py-2">
                        {row.returnOnEquity.toFixed(2)}%
                      </td>
                    )}
                    {selectedKPIs.includes("returnOnAssets") && (
                      <td className="text-right py-2">
                        {row.returnOnAssets.toFixed(2)}%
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
