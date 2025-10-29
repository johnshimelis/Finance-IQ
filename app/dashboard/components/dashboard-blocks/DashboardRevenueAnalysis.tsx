import React, { useMemo } from "react";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";
import RevenueAnalysisSection from "@/app/components/blocks/sections/RevenueAnalysisSection";

interface DashboardRevenueAnalysisProps {
  block?: any; // Block data with title/description (for editing support)
  title?: string;
  description?: string;
  config?: {
    chartTitle?: string;
    listTitle?: string;
    maxListItems?: number;
    monthsToShow?: number;
  };
  // Future edit support props
  isEditSidebarOpen?: boolean;
  onEditSidebarChange?: (isOpen: boolean) => void;
  onUpdate?: (block: any) => void;
}

export default function DashboardRevenueAnalysis({
  block,
  title = "Revenue Analysis",
  description,
  config,
  isEditSidebarOpen,
  onEditSidebarChange,
  onUpdate,
}: DashboardRevenueAnalysisProps) {
  const { financialData } = useBoardFinanceContext();

  // Process financial data into the format expected by RevenueAnalysisSection
  const processedData = useMemo(() => {
    if (!financialData) return undefined;

    // Get all periods sorted by date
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

    const periods = Object.keys(financialData)
      .filter((key) => {
        const parts = key.split("-");
        return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
      })
      .map((key) => {
        const [month, year] = key.split("-");
        const monthIndex = monthNames.indexOf(month.toLowerCase());
        return {
          key,
          month: month.toLowerCase(),
          year: parseInt(year),
          monthIndex,
          date: new Date(parseInt(year), monthIndex >= 0 ? monthIndex : 0),
        };
      })
      .filter((item) => item.monthIndex !== -1 && !isNaN(item.year))
      .sort((a, b) => a.date.getTime() - b.date.getTime());

    if (periods.length === 0) return undefined;

    // Get current period (most recent)
    const currentPeriod = periods[periods.length - 1].key;
    const previousPeriod =
      periods.length > 1 ? periods[periods.length - 2].key : undefined;

    return {
      periodData: financialData,
      currentPeriod,
      previousPeriod,
    };
  }, [financialData]);

  if (!financialData) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <p className="text-muted-foreground">No financial data available</p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-900 rounded-lg shadow h-full p-5">
      <RevenueAnalysisSection
        title={title}
        rawData={processedData}
        chartConfig={{
          title: config?.chartTitle || "Last 6 months vs Budget",
          legend: true,
          grid: true,
        }}
        listConfig={{
          title: config?.listTitle || "Revenue Mix - Top 10 Accounts",
          maxItems: config?.maxListItems || 10,
          highlightFirst: true,
        }}
        canEdit={true}
        loggedIn={true}
      />
    </div>
  );
}
