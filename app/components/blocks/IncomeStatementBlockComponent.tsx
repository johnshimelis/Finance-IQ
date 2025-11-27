import React from "react";
import { IncomeStatementBlock } from "@/app/components/blocks/types/blocks";
import IncomeStatementSection from "@/app/components/blocks/sections/IncomeStatementSection";
import { type SelectedPeriod } from "@/app/components/blocks/utils/financialDataService";
import { Permissions } from '@/app/components/blocks/types/permissions';
import { useFinanceData, FinanceDataProvider } from '@/app/finance-report/contexts/FinanceDataContext';
import { useDateContext } from '@/app/context/DateContext';

interface IncomeStatementBlockComponentProps {
  // Mode selection
  mode?: 'block' | 'standalone';

  // Block-specific props (optional in standalone mode)
  permissions?: Permissions | null;
  block?: IncomeStatementBlock;
  onUpdate?: (block: IncomeStatementBlock) => void;
  onDelete?: (blockId: string) => void;
  isSelected?: boolean;
  onSelect?: () => void;
  onDragStart?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
  isDragging?: boolean;
  reportData?: any;
  onContentChange?: (field: string, value: string) => void;
  selectedPeriod?: SelectedPeriod;
  loggedIn?: boolean;

  // Standalone-specific props
  financialData?: any;
  loading?: boolean;
  error?: string | null;
}

export default function IncomeStatementBlockComponent({
  mode = 'block',
  permissions,
  block,
  onUpdate,
  onDelete,
  isSelected = false,
  onSelect,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging = false,
  reportData,
  onContentChange,
  selectedPeriod,
  loggedIn = true,
  financialData: propFinancialData,
  loading = false,
  error = null,
}: IncomeStatementBlockComponentProps) {
  const canEdit = permissions?.canEdit;

  // Get date context for standalone mode
  const { year, month, viewMode, activeQuarter } = useDateContext();

  // Get financial data context (for block mode)
  const { financialData: contextFinancialData } = useFinanceData();

  // Use prop data in standalone mode, context data in block mode
  const financialData = mode === 'standalone' ? propFinancialData : contextFinancialData;

  // Function to handle data updates from the section (block mode only)
  const handleDataUpdate = React.useCallback((tableData: any[]) => {
    if (mode !== 'block' || !block || !onUpdate) return;

    const prev = block.tableData ?? []
    try {
      if (JSON.stringify(prev) === JSON.stringify(tableData)) return
    } catch { }
    // Always update the block when table data changes to ensure it is saved
    onUpdate({ ...block, tableData })
  }, [mode, block, onUpdate])

  // Helper to format month name
  const getMonthName = (monthNum: string) => {
    const monthNames = [
      'january', 'february', 'march', 'april', 'may', 'june',
      'july', 'august', 'september', 'october', 'november', 'december'
    ];
    return monthNames[parseInt(monthNum) - 1];
  };

  // Convert dashboard format to finance-report format for standalone mode
  const convertedFinancialData = React.useMemo(() => {
    if (mode !== 'standalone' || !financialData?.items) {
      return null;
    }

    // Create the period key (e.g., "january-2024")
    const monthName = getMonthName(month);
    const periodKey = `${monthName}-${year}`;

    // Return data in the format expected by FinanceDataContext
    return {
      [periodKey]: financialData.items
    };
  }, [mode, financialData, month, year]);

  // Create selectedPeriod for standalone mode
  const standaloneSelectedPeriod = React.useMemo((): SelectedPeriod => {
    if (viewMode === 'quarterly') {
      const quarterStartMonths = { 1: '01', 2: '04', 3: '07', 4: '10' };
      const quarterEndMonths = { 1: '03', 2: '06', 3: '09', 4: '12' };
      return {
        viewMode: 'quarterly',
        year: year,
        month: quarterStartMonths[activeQuarter],
        startMonth: quarterStartMonths[activeQuarter],
        endMonth: quarterEndMonths[activeQuarter],
        activeQuarter: activeQuarter
      };
    }
    return {
      viewMode: 'monthly',
      year: year,
      month: month,
      startMonth: month,
      endMonth: month,
      activeQuarter: 1
    };
  }, [viewMode, year, month, activeQuarter]);

  // Standalone mode rendering with FinanceDataProvider wrapper
  if (mode === 'standalone') {

    return (
      <FinanceDataProvider
        initialFinancialData={convertedFinancialData}
        initialAccountsData={financialData?.accounts || null}
        skipAccountsFetch={true}
      >
        <IncomeStatementSection
          canEdit={false}
          loggedIn={loggedIn}
          reportData={reportData || {}}
          onContentChange={() => { }}
          selectedPeriod={selectedPeriod || standaloneSelectedPeriod}
          onDataUpdate={undefined}
          savedTableData={undefined}
        />
      </FinanceDataProvider>
    );
  }

  // Block mode rendering
  return (
    <IncomeStatementSection
      canEdit={canEdit}
      loggedIn={loggedIn}
      reportData={reportData || {}}
      onContentChange={(field: any, value: string) => {
        if (onContentChange) onContentChange(field, value);
      }}
      selectedPeriod={selectedPeriod || standaloneSelectedPeriod}
      onDataUpdate={handleDataUpdate}
      savedTableData={block?.tableData}
    />
  );
}
