import React from "react";
import { CashFlowBlock } from "../../types/blocks";
import { Button } from "@/components/ui/button";
import { Trash2, GripVertical } from "lucide-react";
import CashFlowSection from "../sections/CashFlowSection";
import { type SelectedPeriod } from "../../utils/financialDataService";
import { Permissions } from "../../types/permissions";

interface CashFlowBlockComponentProps {
  permissions: Permissions | null;
  block: CashFlowBlock;
  onUpdate: (block: CashFlowBlock) => void;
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

export default function CashFlowBlockComponent({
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
}: CashFlowBlockComponentProps) {
  const canEdit = permissions?.canEdit;

  // Function to handle data updates from the section
  const handleDataUpdate = React.useCallback(
    (tableData: any[], cashFlowData?: any) => {
      const prevTableData = block.tableData ?? [];
      const prevCashFlowData = block.cashFlowData;
      try {
        if (
          JSON.stringify(prevTableData) === JSON.stringify(tableData) &&
          JSON.stringify(prevCashFlowData) === JSON.stringify(cashFlowData)
        )
          return;
      } catch {}
      // Always update the block when data changes to ensure it is saved
      onUpdate({ ...block, tableData, cashFlowData });
    },
    [block, onUpdate]
  );

  return (
    <div
      className={`group relative p-4 rounded-lg border-2 transition-all ${
        isSelected
          ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
          : "border-transparent hover:border-border hover:bg-muted"
      } ${isDragging ? "opacity-50 transform scale-95" : ""}`}
      onClick={onSelect}
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <div className="flex items-start gap-3">
        {loggedIn && canEdit && (
          <div
            className="flex-shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <GripVertical className="w-4 h-4 text-muted-foreground" />
          </div>
        )}

        <div className="flex-1">
          {/* Pass the selectedPeriod and data update handler to the CashFlowSection */}
          <CashFlowSection
            canEdit={canEdit}
            loggedIn={loggedIn}
            reportData={reportData}
            onContentChange={onContentChange}
            selectedPeriod={selectedPeriod}
            onDataUpdate={handleDataUpdate}
            savedTableData={block.tableData}
            savedCashFlowData={block.cashFlowData}
            permissions={permissions}
          />
        </div>

        <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          {loggedIn && canEdit && (
            <Button
              size="sm"
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(block.id);
              }}
              className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50 dark:bg-red-900/20"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
