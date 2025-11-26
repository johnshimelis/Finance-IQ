import React from "react";
import { IncomeStatementBlock } from "../../types/blocks";
import IncomeStatementSection from "../sections/IncomeStatementSection";
import { type SelectedPeriod } from "../../utils/financialDataService";
import { Permissions } from "../../types/permissions";

interface IncomeStatementBlockComponentProps {
  permissions: Permissions | null;
  block: IncomeStatementBlock;
  onUpdate: (block: IncomeStatementBlock) => void;
  onDelete: (blockId: string) => void;
  isSelected?: boolean;
  onSelect?: () => void;
  onDragStart?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
  isDragging?: boolean;
  reportData: any;
  onContentChange: (field: string, value: string) => void;
  financialData: any;
  selectedPeriod: SelectedPeriod;
  loggedIn?: boolean;
}

export default function IncomeStatementBlockComponent({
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
  financialData,
  selectedPeriod,
  loggedIn = true,
}: IncomeStatementBlockComponentProps) {
  const canEdit = permissions?.canEdit;

  // Function to handle data updates from the section
  const handleDataUpdate = React.useCallback(
    (tableData: any[]) => {
      const prev = block.tableData ?? [];
      try {
        if (JSON.stringify(prev) === JSON.stringify(tableData)) return;
      } catch {}
      // Always update the block when table data changes to ensure it is saved
      onUpdate({ ...block, tableData });
    },
    [block, onUpdate]
  );

  // Function to handle financials title changes
  const handleFinancialsTitleChange = React.useCallback(
    (value: string) => {
      console.log("[IncomeStatementBlockComponent] handleFinancialsTitleChange:", value);
      onUpdate({ ...block, financialsTitle: value });
    },
    [block, onUpdate]
  );

  return (
    <IncomeStatementSection
      reportData={reportData}
      onContentChange={onContentChange}
      selectedPeriod={selectedPeriod}
      basePeriodKey={block.periodKey || null}
      onDataUpdate={handleDataUpdate}
      savedTableData={block.tableData}
      canEdit={canEdit}
      loggedIn={loggedIn}
      comparisonPeriodKey={block.comparisonPeriodKey}
      aggregationMode={block.aggregationMode}
      hideDefaultTitles={block.hideDefaultTitles}
      financialsTitle={block.financialsTitle}
      onFinancialsTitleChange={handleFinancialsTitleChange}
      selectedColor={block.selectedColor}
      selectedComparatives={block.selectedComparatives}
    />
  );
}
