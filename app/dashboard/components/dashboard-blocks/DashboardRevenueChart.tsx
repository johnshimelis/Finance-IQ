import React from "react";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";
import RevenueChartSection from "@/app/components/blocks/sections/RevenueChartSection";

interface DashboardRevenueChartProps {
  title?: string;
  description?: string;
  chartConfig?: {
    chartType?: "line" | "bar" | "area";
    chartColor?: string;
    showLegend?: boolean;
    showGrid?: boolean;
    showSummary?: boolean;
    metricsToShow?: string[];
    metricsConfig?: Record<string, { chartType: string; color: string }>;
  };
}

export default function DashboardRevenueChart({
  title = "Revenue Trends",
  description = "Revenue performance across the selected time period",
  chartConfig,
}: DashboardRevenueChartProps) {
  const { financialData } = useBoardFinanceContext();

  if (!financialData) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <p className="text-muted-foreground">No financial data available</p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-900 rounded-lg shadow h-full p-5">
      <RevenueChartSection
        mode="standalone"
        data={financialData}
        title={title}
        description={description}
        chartConfig={chartConfig}
        canEdit={true}
        loggedIn={true}
        onContentChange={() => {}}
      />
    </div>
  );
}
