import React, { useEffect } from "react";
import { BalanceSheetBlock } from "../../types/blocks";
import { Button } from "@/components/ui/button";
import { Trash2, GripVertical } from "lucide-react";
import BalanceSheetSection from "../sections/BalanceSheetSection";
import { type SelectedPeriod } from "../../utils/financialDataService";
import { Permissions } from "../../types/permissions";

interface BalanceSheetBlockComponentProps {
  permissions: Permissions | null;
  block: BalanceSheetBlock;
  onUpdate: (block: BalanceSheetBlock) => void;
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

export default function BalanceSheetBlockComponent({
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
}: BalanceSheetBlockComponentProps) {
  const canEdit = permissions?.canEdit;

  // Function to handle data updates from the section
  const handleDataUpdate = React.useCallback(
    (tableData: any[]) => {
      const prev = block.tableData ?? [];
      try {
        if (JSON.stringify(prev) === JSON.stringify(tableData)) return;
      } catch {}
      // Always update the block when table data changes to ensure it is saved
      // IMPORTANT: Preserve comparisonPeriodKey and all other block properties
      const updatedBlock = { ...block, tableData };
      console.log("🔍 BalanceSheetBlockComponent handleDataUpdate: Preserving comparisonPeriodKey:", updatedBlock.comparisonPeriodKey);
      onUpdate(updatedBlock);
    },
    [block, onUpdate]
  );

  // Function to handle financials title changes
  const handleFinancialsTitleChange = React.useCallback(
    (value: string) => {
      onUpdate({ ...block, financialsTitle: value });
    },
    [block, onUpdate]
  );

  // Debug: Log block comparisonPeriodKey
  // CRITICAL FIX: If block is missing comparisonPeriodKey, set it to "last-month" for "This month vs Last month" view
  React.useEffect(() => {
    console.log("🔍🔍🔍 BalanceSheetBlockComponent: Block received", {
      blockId: block.id,
      comparisonPeriodKey: block.comparisonPeriodKey,
      hasComparisonPeriodKey: !!block.comparisonPeriodKey,
      type: typeof block.comparisonPeriodKey,
      fullBlock: block
    });
    
    // SAFEGUARD: If block was created without comparisonPeriodKey but should have it,
    // set it to "last-month" to enable comparison columns
    // This handles the case where metricType wasn't passed correctly from ReportSidebar
    if (!block.comparisonPeriodKey && block.type === "balanceSheet") {
      console.warn("⚠️⚠️⚠️ BalanceSheetBlockComponent: Block missing comparisonPeriodKey! Setting to 'last-month' as safeguard.");
      console.warn("⚠️⚠️⚠️ This should not happen - metricType should be passed from ReportSidebar → FinanceReportView → BlockEditor");
      // Update the block with comparisonPeriodKey set to "last-month"
      onUpdate({ ...block, comparisonPeriodKey: "last-month" });
    }
  }, [block.comparisonPeriodKey, block.id, block.type, onUpdate]);

  return (
    <div
      className={`group rounded-lg border-2 transition-all ${
        isSelected ? "border-blue-500 bg-blue-50" : "border-transparent"
      } ${isDragging ? "opacity-50 transform scale-95" : ""}`}
      onClick={onSelect}
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <div className="flex items-start gap-3">
        <div className="flex-1">
          <BalanceSheetSection
            canEdit={canEdit}
            loggedIn={loggedIn}
            reportData={reportData}
            onContentChange={onContentChange}
            selectedPeriod={selectedPeriod}
            basePeriodKey={block.periodKey || null}
            onDataUpdate={handleDataUpdate}
            savedTableData={block.tableData}
            comparisonPeriodKey={block.comparisonPeriodKey}
            aggregationMode={block.aggregationMode}
            hideDefaultTitles={block.hideDefaultTitles}
            financialsTitle={block.financialsTitle}
            onFinancialsTitleChange={handleFinancialsTitleChange}
            selectedColor={block.selectedColor}
            selectedComparatives={block.selectedComparatives}
          />
        </div>
      </div>
    </div>
  );
}
