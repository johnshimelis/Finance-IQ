import React from "react";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";
import FutureOutlookSection from "@/app/components/blocks/sections/FutureOutlookSection";

interface DashboardFutureOutlookProps {
  block?: any;
  title?: string;
  description?: string;
  onUpdate?: (block: any) => void;
}

export default function DashboardFutureOutlook({
  block,
  title = "Future Outlook",
  description = "Strategic projections and business outlook",
  onUpdate,
}: DashboardFutureOutlookProps) {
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
      <FutureOutlookSection
        canEdit={true}
        loggedIn={true}
        financialData={null}
        title={block?.title || title}
        description={block?.description || description}
      />
    </div>
  );
}
