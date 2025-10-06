import React, { useMemo, useState, useCallback } from "react";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";
import { formatCurrency } from "@/lib/utils";
import EditableContent from "@/app/components/blocks/EditableContent";
import EditableTable from "@/app/components/blocks/EditableTable";

interface DashboardMonthlyPerformanceProps {
  block?: any;
  title?: string;
  description?: string;
  onUpdate?: (block: any) => void;
}

interface MonthlyData {
  period: string;
  revenue: number;
  netIncome: number;
  grossProfitMargin: number;
}

interface TableData {
  period: string;
  revenue: string;
  netIncome: string;
  grossProfitMargin: string;
}

interface TableHeaders {
  period: string;
  revenue: string;
  netIncome: string;
  grossProfitMargin: string;
}

export default function DashboardMonthlyPerformance({
  block,
  title = "Monthly Performance",
  description = "Monthly breakdown of revenue, net income, and profitability metrics",
  onUpdate,
}: DashboardMonthlyPerformanceProps) {
  const { financialData } = useBoardFinanceContext();

  // Helper to format currency
  const formatCurrencyValue = (value: number): string => {
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`;
    } else if (value >= 100000) {
      return `$${Math.round(value / 1000)}K`;
    } else if (value >= 1000) {
      return `$${(value / 1000).toFixed(1)}K`;
    } else if (value > 0) {
      return `$${value.toFixed(0)}`;
    }
    return "-";
  };

  // Helper to format percentage
  const formatPercentage = (value: number): string => {
    return `${value.toFixed(1)}%`;
  };

  // Generate monthly data from all periods
  const monthlyData = useMemo(() => {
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
        return { key, monthNumber, yearNumber, date, monthName };
      })
      .filter((item) => item !== null)
      .sort((a, b) => a!.date.getTime() - b!.date.getTime());

    // Calculate metrics for each month
    const monthlyMetrics: MonthlyData[] = availablePeriods.map((period) => {
      if (!period) return null;

      const periodData = financialData[period.key];
      if (!Array.isArray(periodData)) return null;

      const revenue = periodData
        .filter((item) => item.account_type === "Income")
        .reduce(
          (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );

      const cogs = periodData
        .filter((item) => item.account_type === "COGS")
        .reduce(
          (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );

      const grossProfit = revenue - cogs;

      const expenses = periodData
        .filter((item) => item.account_type === "Expense")
        .reduce(
          (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );

      const netIncome = revenue - cogs - expenses;
      const grossProfitMargin = revenue !== 0 ? (grossProfit / revenue) * 100 : 0;

      // Capitalize month name
      const monthNameCapitalized = period.monthName.charAt(0).toUpperCase() + period.monthName.slice(1);

      return {
        period: `${monthNameCapitalized} ${period.yearNumber}`,
        revenue,
        netIncome,
        grossProfitMargin,
      };
    }).filter((item): item is MonthlyData => item !== null);

    return monthlyMetrics;
  }, [financialData]);

  // Convert to table format for EditableTable
  const tableData: TableData[] = useMemo(() => {
    return monthlyData.map(data => ({
      period: data.period,
      revenue: formatCurrencyValue(data.revenue),
      netIncome: formatCurrencyValue(data.netIncome),
      grossProfitMargin: formatPercentage(data.grossProfitMargin),
    }));
  }, [monthlyData]);

  const [tableHeaders] = useState<TableHeaders>({
    period: "Month",
    revenue: "Revenue",
    netIncome: "Net Income",
    grossProfitMargin: "Gross Profit Margin",
  });

  const handleTableDataChange = useCallback((data: TableData[]) => {
    if (onUpdate && block) {
      onUpdate({ ...block, tableData: data });
    }
  }, [block, onUpdate]);

  const handleTableHeaderChange = useCallback((headers: TableHeaders) => {
    if (onUpdate && block) {
      onUpdate({ ...block, tableHeaders: headers });
    }
  }, [block, onUpdate]);

  if (!financialData) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <p className="text-muted-foreground">No financial data available</p>
      </div>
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
        {tableData.length === 0 ? (
          <div className="flex items-center justify-center py-8 text-muted-foreground">
            No monthly data available
          </div>
        ) : (
          <>
            <EditableTable
              canEdit={true}
              loggedIn={true}
              initialData={tableData}
              headers={tableHeaders}
              onDataChange={handleTableDataChange}
              onHeaderChange={handleTableHeaderChange}
            />
            <div className="mt-4 text-xs text-muted-foreground">
              Showing {tableData.length} months of financial performance
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
