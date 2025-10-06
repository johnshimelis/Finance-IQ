import React from "react";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";
import ExecutiveSummarySection from "@/app/components/blocks/sections/ExecutiveSummarySection";
import { defaultReportData } from "@/app/components/blocks/constants/reportTemplate";

interface DashboardExecutiveSummaryProps {
  block?: any;
  title?: string;
  description?: string;
  onUpdate?: (block: any) => void;
}

export default function DashboardExecutiveSummary({
  block,
  title = "Executive Summary",
  description = "Key highlights and performance overview",
  onUpdate,
}: DashboardExecutiveSummaryProps) {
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
      <ExecutiveSummarySection
        canEdit={true}
        loggedIn={true}
        reportData={defaultReportData}
        onContentChange={() => {}}
        isInColumn={false}
        selectedPeriod={null}
        initialItems={block?.items}
        onItemsChange={(items) => {
          if (onUpdate && block) {
            onUpdate({ ...block, items });
          }
        }}
        permissions={{ canEdit: true }}
      />
    </div>
  );
}
