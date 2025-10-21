import React, { useMemo } from "react";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";
import CashFlowSection from "@/app/components/blocks/sections/CashFlowSection";
import { AnalysisFilterProvider } from "../../board/contexts/AnalysisFilterContext";

interface DashboardCashFlowProps {
  title?: string;
  description?: string;
}

export default function DashboardCashFlow({
  title = "Cash Flow Statement",
  description = "Operating, investing, and financing activities across the selected time period",
}: DashboardCashFlowProps) {
  const { financialData } = useBoardFinanceContext();

  // Get first and last period data for cash flow calculation
  const cashFlowData = useMemo(() => {
    if (!financialData) return null;

    // Get all available periods and sort chronologically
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

    const sortedPeriods = Object.keys(financialData)
      .filter((key) => {
        const parts = key.split("-");
        return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
      })
      .map((key) => {
        const [monthName, year] = key.split("-");
        const monthIndex = monthNames.indexOf(monthName.toLowerCase());

        if (monthIndex === -1 || !year || isNaN(parseInt(year))) return null;

        const date = new Date(parseInt(year), monthIndex);
        return { key, date };
      })
      .filter((item) => item !== null)
      .sort((a, b) => a!.date.getTime() - b!.date.getTime());

    if (sortedPeriods.length === 0) return null;

    // Get first period (beginning) and last period (ending) data
    const firstPeriod = sortedPeriods[0]!;
    const lastPeriod = sortedPeriods[sortedPeriods.length - 1]!;

    const previousMonthItems = financialData[firstPeriod.key] || [];
    const items = financialData[lastPeriod.key] || [];

    return {
      items,
      previousMonthItems,
    };
  }, [financialData]);

  if (!financialData || !cashFlowData) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <p className="text-muted-foreground">No financial data available</p>
      </div>
    );
  }

  return (
    <AnalysisFilterProvider>
      <div className="bg-white dark:bg-gray-900 rounded-lg shadow h-full p-5 group relative">
        <CashFlowSection
          mode="standalone"
          data={cashFlowData}
          showExportButtons={false}
          title={title}
          description={description}
          canEdit={true}
        />
      </div>
    </AnalysisFilterProvider>
  );
}
