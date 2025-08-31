import React, { useMemo } from "react";
import { TrendingUp, TrendingDown } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";

interface DashboardNetProfitMarginCardProps {
  title?: string;
  showDataIndicator?: boolean;
}

export default function DashboardNetProfitMarginCard({
  title = "NET PROFIT AFTER TAX MARGIN",
  showDataIndicator = true,
}: DashboardNetProfitMarginCardProps) {
  const { financialData } = useBoardFinanceContext();

  // Calculate net profit margin data from financial data
  const marginData = useMemo(() => {
    if (!financialData) return { currentValue: 0, change: 0, sparkline: [] };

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
        const date = new Date(parseInt(year), monthIndex);
        return { key, date, monthIndex, year: parseInt(year) };
      })
      .filter((item) => item !== null)
      .sort((a, b) => a!.date.getTime() - b!.date.getTime());

    if (availablePeriods.length === 0) {
      return { currentValue: 0, change: 0, sparkline: [] };
    }

    // Calculate net profit margin for each period
    const marginValues = availablePeriods.map((period) => {
      if (!period) return 0;

      const periodData = financialData[period.key];
      if (!Array.isArray(periodData)) return 0;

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

      const operatingExpenses = periodData
        .filter((item) => item.account_type === "Expense")
        .reduce(
          (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );

      const otherIncome = periodData
        .filter((item) => item.account_type === "Other Income")
        .reduce(
          (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );

      const otherExpenses = periodData
        .filter((item) => item.account_type === "Other Expense")
        .reduce(
          (sum, item) => sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );

      const grossProfit = revenue - cogs;
      const operatingIncome = grossProfit - operatingExpenses;
      const netIncome = operatingIncome + otherIncome - otherExpenses;

      // Calculate net profit margin as percentage
      return revenue > 0 ? (netIncome / revenue) * 100 : 0;
    });

    const currentValue = marginValues[marginValues.length - 1] || 0;
    const previousValue =
      marginValues.length > 1
        ? marginValues[marginValues.length - 2]
        : currentValue;

    // Calculate percentage change
    const change =
      previousValue > 0
        ? ((currentValue - previousValue) / previousValue) * 100
        : 0;

    return {
      currentValue,
      change,
      sparkline: marginValues,
    };
  }, [financialData]);

  // Render sparkline
  const renderSparkline = (values: number[]) => {
    if (!values || values.length < 2) {
      return (
        <div className="w-full h-full bg-muted/20 rounded opacity-50" />
      );
    }

    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const stepX = 100 / (values.length - 1);
    const points = values.map((v, i) => [
      i * stepX,
      20 - ((v - min) / span) * 16,
    ]);
    const pathD = points
      .map((p, i) => `${i === 0 ? "M" : "L"}${p[0]},${p[1]}`)
      .join(" ");

    return (
      <div className="w-full h-full relative">
        <svg
          className="w-full h-full absolute inset-0"
          preserveAspectRatio="none"
          viewBox="0 0 100 20"
          aria-hidden
        >
          <path
            d={pathD}
            className="stroke-green-600"
            strokeWidth={1.5}
            fill="none"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={`${pathD} L100,20 L0,20 Z`}
            className="fill-green-600"
            fillOpacity={0.1}
          />
        </svg>
      </div>
    );
  };

  const isPositive = marginData.change >= 0;

  return (
    <Card className="h-full">
      <CardContent className="p-4 flex flex-col h-full">
        <div className="flex items-center justify-between mb-2">
          <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {title}
          </div>
        </div>

        <div className="text-2xl font-semibold text-foreground mb-2">
          {marginData.currentValue.toFixed(2)}%
        </div>

        <div className="flex items-center gap-2 text-sm mb-3">
          <span
            className={`inline-flex items-center gap-1 ${
              isPositive ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"
            }`}
          >
            {isPositive ? (
              <TrendingUp className="h-3 w-3" />
            ) : (
              <TrendingDown className="h-3 w-3" />
            )}
            {isPositive ? "↑" : "↓"} {Math.abs(marginData.change).toFixed(2)}%
          </span>
          <span className="text-muted-foreground">
            from last period
          </span>
        </div>

        <div className="mt-auto flex-1 min-h-0">
          {renderSparkline(marginData.sparkline)}
        </div>
      </CardContent>
    </Card>
  );
}
