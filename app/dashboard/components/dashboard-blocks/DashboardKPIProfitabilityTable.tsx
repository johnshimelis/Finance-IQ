import React, { useMemo } from "react";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";
import KPIProfitabilityTableSection from "@/app/components/blocks/sections/KPIProfitabilityTableSection";

interface DashboardKPIProfitabilityTableProps {
  block?: any; // Block data with title/description (for editing support)
  title?: string;
  description?: string;
  tableConfig?: {
    showSummary?: boolean;
    showTable?: boolean;
    metricsToShow?: string[];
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
const DEFAULT_METRICS = ['revenue', 'grossProfit', 'operatingProfit', 'grossProfitMargin', 'operatingProfitMargin'];

export default function DashboardKPIProfitabilityTable({
  block,
  title = "Profitability KPIs Table",
  description = "Profitability indicators across the selected time period",
  tableConfig,
  isEditSidebarOpen,
  onEditSidebarChange,
  onUpdate,
}: DashboardKPIProfitabilityTableProps) {
  const { financialData, selectedInstance } = useBoardFinanceContext();

  // Get date range for table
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
      startMonth: tableConfig?.dateRange?.startMonth || periods[0],
      endMonth: tableConfig?.dateRange?.endMonth || periods[periods.length - 1],
    };
  }, [financialData, tableConfig?.dateRange]);

  // Note: Edit sidebar support ready for when edit button is added in board.tsx
  // Will use: isEditSidebarOpen, onEditSidebarChange, onUpdate props
  // Same editing pattern as report page (KPIProfitabilityTableBlockComponent)

  if (!financialData) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <p className="text-muted-foreground">No financial data available</p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-900 rounded-lg shadow h-full p-5">
      <KPIProfitabilityTableSection
        canEdit={true}
        loggedIn={true}
        title={title}
        description={description}
        reportData={{}}
        onContentChange={() => {}}
        financialData={financialData}
        chartData={[]}
        selectedPeriod={{ month: '', year: 0 }}
        tableConfig={{
          metricsToShow: tableConfig?.metricsToShow || DEFAULT_METRICS,
          showSummary: tableConfig?.showSummary,
          showTable: tableConfig?.showTable ?? true,
          dateRange,
        }}
      />
    </div>
  );
}
