import React, { useMemo } from "react";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";
import GLAccountChartSection from "@/app/components/blocks/sections/GLAccountChartSection";
import { calculateChartData, sectionMap } from "@/app/components/blocks/utils/glAccountCalculations";

interface DashboardGLAccountChartProps {
  block?: any; // Block data with title/description (for editing support)
  title?: string;
  description?: string;
  chartConfig?: {
    showLegend?: boolean;
    showGrid?: boolean;
    groupsToShow?: string[];
  };
  // Future edit support props (will be used when edit button is added)
  isEditSidebarOpen?: boolean;
  onEditSidebarChange?: (isOpen: boolean) => void;
  onUpdate?: (block: any) => void;
}

// Default groups - matching report page defaults (Revenue and COGS)
const DEFAULT_GROUPS = ["revenue", "cogs"];

// Default colors for groups
const DEFAULT_COLORS: Record<string, string> = {
  revenue: "#3b82f6",      // Blue
  cogs: "#ef4444",         // Red
  grossProfit: "#10b981",  // Green
  opex: "#f59e0b",         // Amber
  operatingIncome: "#8b5cf6", // Purple
  otherIncome: "#06b6d4",  // Cyan
  otherExpenses: "#f97316", // Orange
  incomeBeforeTax: "#84cc16", // Lime
  tax: "#6366f1",          // Indigo
  netIncome: "#10b981",    // Green
};

// Default labels for groups
const DEFAULT_LABELS: Record<string, string> = {
  revenue: "Revenue",
  cogs: "Cost of Goods Sold",
  grossProfit: "Gross Profit",
  opex: "Operating Expenses",
  operatingIncome: "Operating Income",
  otherIncome: "Other Income",
  otherExpenses: "Other Expenses",
  incomeBeforeTax: "Income Before Tax",
  tax: "Tax Expenses",
  netIncome: "Net Income",
};

export default function DashboardGLAccountChart({
  block,
  title = "GL Account Chart",
  description,
  chartConfig,
  isEditSidebarOpen,
  onEditSidebarChange,
  onUpdate,
}: DashboardGLAccountChartProps) {
  const { financialData } = useBoardFinanceContext();

  // Calculate chart data using shared utility
  const { chartData, groups } = useMemo(() => {
    if (!financialData) return { chartData: [], groups: [] };

    // Get all periods (no date range filter for dashboard - show all)
    const periods = Object.keys(financialData)
      .filter((key) => {
        const parts = key.split("-");
        return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
      })
      .sort((a, b) => {
        const monthNames = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
        const [monthA, yearA] = a.split("-");
        const [monthB, yearB] = b.split("-");
        const dateA = new Date(parseInt(yearA), monthNames.indexOf(monthA.toLowerCase()));
        const dateB = new Date(parseInt(yearB), monthNames.indexOf(monthB.toLowerCase()));
        return dateA.getTime() - dateB.getTime();
      });

    if (periods.length === 0) return { chartData: [], groups: [] };

    // Use configured groups or defaults (revenue, cogs)
    const groupsToShow = chartConfig?.groupsToShow || DEFAULT_GROUPS;

    // Calculate chart data across all periods
    const data = calculateChartData(
      financialData,
      groupsToShow,
      { startMonth: periods[0], endMonth: periods[periods.length - 1] },
      undefined
    );

    // Build groups config matching report page format
    const groupsConfig = groupsToShow.map((groupId) => ({
      id: groupId,
      chartType: "line" as const,
      color: DEFAULT_COLORS[groupId] || "#3b82f6",
      label: DEFAULT_LABELS[groupId] || groupId,
    }));

    return { chartData: data, groups: groupsConfig };
  }, [financialData, chartConfig?.groupsToShow]);

  // Calculate description showing group count
  const calculatedDescription = description || `Showing ${groups.length} account group${groups.length !== 1 ? 's' : ''}`;

  // Note: Edit sidebar support ready for when edit button is added in board.tsx
  // Will use: isEditSidebarOpen, onEditSidebarChange, onUpdate props
  // Same editing pattern as report page (GLAccountChartBlockComponent)

  if (!financialData) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <p className="text-muted-foreground">No financial data available</p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-900 rounded-lg shadow h-full p-5">
      <GLAccountChartSection
        data={chartData}
        groups={groups}
        showLegend={chartConfig?.showLegend ?? true}
        showGrid={chartConfig?.showGrid ?? true}
        title={title}
        description={calculatedDescription}
        canEdit={true}
        loggedIn={true}
        onContentChange={() => {}}
      />
    </div>
  );
}
