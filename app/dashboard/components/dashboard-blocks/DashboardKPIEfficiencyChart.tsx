import React, { useMemo } from "react";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";
import KPIEfficiencyChartSection from "@/app/components/blocks/sections/KPIEfficiencyChartSection";

interface DashboardKPIEfficiencyChartProps {
  block?: any; // Block data with title/description (for editing support)
  title?: string;
  description?: string;
  chartConfig?: {
    showLegend?: boolean;
    showGrid?: boolean;
    metricsToShow?: string[];
    metricsConfig?: Record<string, { chartType: 'line' | 'bar' | 'area'; color: string }>;
    dateRange?: {
      startMonth?: string;
      endMonth?: string;
    };
  };
  // Future edit support props (will be used when edit button is added)
  isEditSidebarOpen?: boolean;
  onEditSidebarChange?: (isOpen: boolean) => void;
  onUpdate?: (block: any) => void;
}

// Default metrics - matching report page defaults
const DEFAULT_METRICS = ['assetTurnover', 'returnOnEquity'];

export default function DashboardKPIEfficiencyChart({
  block,
  title = "Efficiency KPIs",
  description = "Key efficiency indicators",
  chartConfig,
  isEditSidebarOpen,
  onEditSidebarChange,
  onUpdate,
}: DashboardKPIEfficiencyChartProps) {
  const { financialData, selectedInstance } = useBoardFinanceContext();

  // Get date range for chart
  const dateRange = useMemo(() => {
    if (!financialData) return { startMonth: '', endMonth: '' };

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

    if (periods.length === 0) return { startMonth: '', endMonth: '' };

    return {
      startMonth: chartConfig?.dateRange?.startMonth || periods[0],
      endMonth: chartConfig?.dateRange?.endMonth || periods[periods.length - 1],
    };
  }, [financialData, chartConfig?.dateRange]);

  // Build block for section component
  const efficiencyBlock = useMemo(() => ({
    id: block?.id || 'efficiency-chart',
    type: 'kpiEfficiencyChart' as const,
    position: 0,
    title: title,
    description: description,
    chartConfig: {
      showLegend: chartConfig?.showLegend ?? true,
      showGrid: chartConfig?.showGrid ?? true,
      metricsToShow: chartConfig?.metricsToShow || DEFAULT_METRICS,
      metricsConfig: chartConfig?.metricsConfig,
      dateRange,
    }
  }), [block?.id, title, description, chartConfig, dateRange]);

  // Note: Edit sidebar support ready for when edit button is added in board.tsx
  // Will use: isEditSidebarOpen, onEditSidebarChange, onUpdate props

  if (!financialData) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <p className="text-muted-foreground">No financial data available</p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-900 rounded-lg shadow h-full p-5">
      <KPIEfficiencyChartSection
        block={efficiencyBlock}
        onUpdate={onUpdate || (() => {})}
        onDelete={() => {}}
        reportData={{}}
        onContentChange={() => {}}
        financialData={financialData}
        selectedPeriod={{ month: '', year: 0 }}
      />
    </div>
  );
}
