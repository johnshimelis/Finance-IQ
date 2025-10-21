import React, { useMemo, useState, useEffect } from "react";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";
import IncomeStatementSection from "@/app/components/blocks/sections/IncomeStatementSection";
import {
  AnalysisFilterProvider,
  useAnalysisFilter,
} from "../../board/contexts/AnalysisFilterContext";
import { Button } from "@/components/ui/button";
import { Settings } from "lucide-react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import ColumnConfigDropdown from "../../board/components/ColumnConfigDropdown";

interface DashboardIncomeStatementProps {
  title?: string;
  description?: string;
}

// Inner component that uses the AnalysisFilterProvider context
function DashboardIncomeStatementContent({
  title = "Income Statement",
  description = "Revenue and expense breakdown across the selected time period",
}: DashboardIncomeStatementProps) {
  const { financialData } = useBoardFinanceContext();
  const { columnSelections } = useAnalysisFilter();
  const [openColumnConfigDrawer, setOpenColumnConfigDrawer] = useState(false);

  // Listen for column config events
  useEffect(() => {
    const handleColumnConfigEvent = (event: CustomEvent) => {
      if (event.detail?.elementType === "incomeStatement") {
        setOpenColumnConfigDrawer(true);
      }
    };

    window.addEventListener(
      "open-column-config",
      handleColumnConfigEvent as EventListener
    );
    return () => {
      window.removeEventListener(
        "open-column-config",
        handleColumnConfigEvent as EventListener
      );
    };
  }, []);

  // Aggregate data across all periods
  const aggregatedData = useMemo(() => {
    if (!financialData) return null;

    // Map to store aggregated balances by account_id
    const accountMap: Record<string, any> = {};

    // Loop through all periods and aggregate
    Object.keys(financialData).forEach((period) => {
      const periodData = financialData[period];
      if (!periodData) return;

      periodData.forEach((item: any) => {
        const accountId = item.account_id || item.account_name;

        if (!accountMap[accountId]) {
          // First time seeing this account - initialize with item data
          accountMap[accountId] = {
            ...item,
            balance: parseFloat(item.balance || 0),
          };
        } else {
          // Account exists - add to balance
          accountMap[accountId].balance += parseFloat(item.balance || 0);
        }
      });
    });

    // Convert map to array and format balances back to strings
    const items = Object.values(accountMap).map((account) => ({
      ...account,
      balance: account.balance.toString(),
    }));

    return {
      items,
      // Add filter info with dimension columns for standalone mode
      filterInfo: {
        filters: {},
        columnSelections: columnSelections,
        isFiltered: false,
        dimensionColumns: columnSelections.incomeStatement?.dimensionColumns,
      },
    };
  }, [financialData, columnSelections]);

  // Function to render column config drawer
  const renderColumnConfigDrawer = () => {
    if (!openColumnConfigDrawer) return null;

    return createPortal(
      <>
        {/* Backdrop overlay */}
        <div
          className="fixed inset-0 bg-black bg-opacity-25 z-40"
          onClick={() => setOpenColumnConfigDrawer(false)}
        />

        {/* Right Drawer - Full height of the page */}
        <div
          className="fixed top-0 right-0 h-full w-[400px] bg-card shadow-2xl z-50 flex flex-col border-l border-gray-100"
          onMouseDown={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h2 className="text-base font-semibold text-foreground">
              Column Configuration
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setOpenColumnConfigDrawer(false)}
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            <ColumnConfigDropdown
              tableType="incomeStatement"
              className="w-full"
              forceOpen={true}
            />
          </div>
        </div>
      </>,
      document.body
    );
  };

  if (!financialData || !aggregatedData) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <p className="text-muted-foreground">No financial data available</p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-900 rounded-lg shadow h-full p-5 group relative">
      <IncomeStatementSection
        mode="standalone"
        data={aggregatedData}
        canEdit={true}
        showHeaderButtons={false}
        title={title}
        description={description}
      />

      {/* Column Config Drawer */}
      {renderColumnConfigDrawer()}
    </div>
  );
}

// Main component that provides the AnalysisFilterProvider context
export default function DashboardIncomeStatement(
  props: DashboardIncomeStatementProps
) {
  return (
    <AnalysisFilterProvider>
      <DashboardIncomeStatementContent {...props} />
    </AnalysisFilterProvider>
  );
}
