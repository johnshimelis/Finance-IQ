import React, { useMemo, useState, useEffect, useCallback } from "react";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";
import IncomeStatementSection from "@/app/finance-report/components/sections/IncomeStatementSection";
import {
  AnalysisFilterProvider,
  useAnalysisFilter,
} from "../../board/contexts/AnalysisFilterContext";
import { Button } from "@/components/ui/button";
import { Settings } from "lucide-react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { DashboardFinanceDataProvider } from "./DashboardFinanceDataProvider";
import { defaultReportData } from "@/app/finance-report/constants/reportTemplate";
import { type SelectedPeriod } from "@/app/finance-report/utils/financialDataService";
import ReportColumnConfigDrawer from "@/app/finance-report/components/ReportColumnConfigDrawer";
import { type IncomeStatementBlock } from "@/app/finance-report/types/blocks";
import {
  getAggregatedPeriodKeys,
  convertPeriodToAggregatedFormat,
  parseComparisonPeriod,
} from "@/app/finance-report/utils/topAccountsUtils";

interface DashboardIncomeStatementProps {
  title?: string;
  description?: string;
  userPermissions?: {
    can_edit: boolean;
    can_view: boolean;
    can_duplicate: boolean;
    can_share: boolean;
  };
}

// Helper function to get the last month period from financialData
function getLastMonthFromFinancialData(
  financialData: { [key: string]: any[] } | null
): SelectedPeriod | null {
  if (!financialData) return null;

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

  // Get all available periods and sort chronologically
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
      return { key, date, monthIndex, year: parseInt(year) };
    })
    .filter((item) => item !== null)
    .sort((a, b) => a!.date.getTime() - b!.date.getTime());

  if (sortedPeriods.length === 0) return null;

  // Get the last period
  const lastPeriod = sortedPeriods[sortedPeriods.length - 1]!;
  const monthNum = (lastPeriod.monthIndex + 1).toString().padStart(2, "0");
  const quarter = Math.ceil((lastPeriod.monthIndex + 1) / 3) as 1 | 2 | 3 | 4;

  return {
    viewMode: "monthly" as const,
    month: monthNum,
    year: lastPeriod.year.toString(),
    endMonth: "12",
    activeQuarter: quarter,
    startMonth: monthNum,
  };
}

// Inner component that uses the AnalysisFilterProvider context
function DashboardIncomeStatementContent({
  title = "Income Statement",
  description = "Revenue and expense breakdown across the selected time period",
  userPermissions = {
    can_edit: true,
    can_view: true,
    can_duplicate: true,
    can_share: true,
  },
}: DashboardIncomeStatementProps) {
  const { financialData, accountsData } = useBoardFinanceContext();
  const { columnSelections } = useAnalysisFilter();
  const [openColumnConfigDrawer, setOpenColumnConfigDrawer] = useState(false);

  // Get last month as default period
  const defaultPeriod = useMemo(() => {
    return getLastMonthFromFinancialData(financialData);
  }, [financialData]);

  // Period selection state
  const [selectedPeriod, setSelectedPeriod] = useState<SelectedPeriod | null>(
    defaultPeriod
  );

  // Update selectedPeriod when defaultPeriod changes (e.g., when data loads)
  useEffect(() => {
    if (defaultPeriod && !selectedPeriod) {
      setSelectedPeriod(defaultPeriod);
    }
  }, [defaultPeriod, selectedPeriod]);

  // Block-like state for ReportColumnConfigDrawer
  const [blockState, setBlockState] = useState<Partial<IncomeStatementBlock>>({
    periodKey: null,
    comparisonPeriodKey: null,
    aggregationMode: "month",
  });

  // Report data state for editing
  const [reportData, setReportData] = useState(defaultReportData);

  // Side drawer state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Handle content changes
  const handleContentChange = useCallback(
    (field: keyof typeof defaultReportData, value: string) => {
      setReportData((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  // Get available period keys
  const periodKeys = useMemo(() => {
    if (!financialData) return [];
    return Object.keys(financialData)
      .filter((key) => {
        const parts = key.split("-");
        return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
      })
      .sort((a, b) => {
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
        const toDate = (key: string) => {
          const [m, y] = key.split("-");
          return new Date(parseInt(y), monthNames.indexOf(m.toLowerCase()));
        };
        return toDate(a).getTime() - toDate(b).getTime();
      });
  }, [financialData]);

  // Get aggregation mode and period key from block state or defaults
  const aggregationMode = blockState.aggregationMode || "month";
  const blockPeriodKey = blockState.periodKey;
  const comparisonPeriodKey = blockState.comparisonPeriodKey || null;

  // Get aggregated period keys for current aggregation mode
  const aggregatedPeriodKeys = useMemo(() => {
    if (aggregationMode === "month") return periodKeys;
    return getAggregatedPeriodKeys(periodKeys, aggregationMode);
  }, [periodKeys, aggregationMode]);

  // Get current period key - use block's periodKey if set, otherwise derive from selectedPeriod
  const currentPeriodKey = useMemo(() => {
    if (blockPeriodKey) {
      // If block has a periodKey, use it (might be in aggregated format)
      return blockPeriodKey;
    }

    if (!selectedPeriod || !financialData) return null;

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

    let month: string;
    if (selectedPeriod.viewMode === "quarterly") {
      const quarterStartMonths = { 1: 0, 2: 3, 3: 6, 4: 9 };
      month = monthNames[quarterStartMonths[selectedPeriod.activeQuarter]];
    } else {
      month = monthNames[parseInt(selectedPeriod.month) - 1];
    }

    const basePeriodKey = `${month}-${selectedPeriod.year}`;

    if (aggregationMode === "month") {
      return basePeriodKey;
    }

    // Convert to aggregated format
    const converted = convertPeriodToAggregatedFormat(
      basePeriodKey,
      aggregationMode
    );

    return converted && aggregatedPeriodKeys.includes(converted)
      ? converted
      : aggregatedPeriodKeys[aggregatedPeriodKeys.length - 1] || null;
  }, [selectedPeriod, aggregationMode, aggregatedPeriodKeys, blockPeriodKey, financialData]);

  // Update selectedPeriod when blockPeriodKey changes (if it's a monthly period)
  useEffect(() => {
    if (blockPeriodKey && aggregationMode === "month") {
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

      const [monthName, year] = blockPeriodKey.split("-");
      const monthIndex = monthNames.indexOf(monthName.toLowerCase());
      if (monthIndex !== -1) {
        const monthNum = (monthIndex + 1).toString().padStart(2, "0");
        const quarter = Math.ceil((monthIndex + 1) / 3) as 1 | 2 | 3 | 4;

        setSelectedPeriod({
          viewMode: "monthly",
          month: monthNum,
          year,
          endMonth: "12",
          activeQuarter: quarter,
          startMonth: monthNum,
        });
      }
    }
  }, [blockPeriodKey, aggregationMode]);

  // Handle block update from ReportColumnConfigDrawer
  const handleBlockUpdate = useCallback((updatedBlock: IncomeStatementBlock) => {
    setBlockState({
      periodKey: updatedBlock.periodKey || null,
      comparisonPeriodKey: updatedBlock.comparisonPeriodKey || null,
      aggregationMode: updatedBlock.aggregationMode || "month",
    });
  }, []);

  // Listen for column config events
  useEffect(() => {
    const handleColumnConfigEvent = (event: CustomEvent) => {
      if (event.detail?.elementType === "incomeStatement") {
        setIsDrawerOpen(true);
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

  // Function to render side drawer
  const renderSideDrawer = () => {
    if (!isDrawerOpen) return null;

    const block: IncomeStatementBlock = {
      id: "dashboard-income-statement",
      type: "incomeStatement",
      position: 0,
      title: title,
      description: description,
      periodKey: blockPeriodKey || null,
      comparisonPeriodKey: comparisonPeriodKey,
      aggregationMode: aggregationMode,
    };

    return createPortal(
      <>
        {/* Backdrop overlay */}
        <div
          className="fixed inset-0 bg-black bg-opacity-25 z-40"
          onClick={() => setIsDrawerOpen(false)}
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
              onClick={() => setIsDrawerOpen(false)}
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            <ReportColumnConfigDrawer
              tableType="incomeStatement"
              className="w-full"
              forceOpen={true}
              onApply={() => setIsDrawerOpen(false)}
              block={block}
              onBlockUpdate={handleBlockUpdate}
              selectedPeriod={selectedPeriod}
            />
          </div>
        </div>
      </>,
      document.body
    );
  };

  if (!financialData || !selectedPeriod) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <p className="text-muted-foreground">No financial data available</p>
      </div>
    );
  }

  const canEdit = userPermissions?.can_edit ?? true;

  return (
    <DashboardFinanceDataProvider>
      <div className="bg-white dark:bg-gray-900 rounded-lg shadow h-full p-5 group relative flex flex-col">
        {/* Header with Settings Button */}
        <div className="mb-4 flex items-center justify-end border-b border-border pb-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsDrawerOpen(true)}
            className="h-8 px-3 text-xs"
          >
            <Settings className="h-4 w-4 mr-1" />
            Settings
          </Button>
        </div>

        {/* Income Statement Section */}
        <div className="flex-1 overflow-auto">
          <IncomeStatementSection
            canEdit={canEdit}
            loggedIn={true}
            reportData={reportData}
            onContentChange={handleContentChange}
            selectedPeriod={selectedPeriod}
            basePeriodKey={blockPeriodKey || null}
            onDataUpdate={undefined} // Always calculate fresh
            savedTableData={undefined} // Always calculate fresh
            comparisonPeriodKey={comparisonPeriodKey}
            aggregationMode={aggregationMode}
          />
        </div>

        {/* Side Drawer */}
        {renderSideDrawer()}
      </div>
    </DashboardFinanceDataProvider>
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
