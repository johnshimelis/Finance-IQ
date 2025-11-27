  import React from "react";
  import { BalanceSheetBlock } from "../../types/blocks";
  import { Button } from "@/components/ui/button";
  import { Trash2, Settings, X } from "lucide-react";
  import FinanceReportColumnConfigDropdown from "@/app/dashboard/board/components/FinanceReportColumnConfigDropdown";
  import { createPortal } from "react-dom";
  import BalanceSheetSection from "../sections/BalanceSheetSection";
  import { type SelectedPeriod } from "../../utils/financialDataService";
  import { Permissions } from "../../types/permissions";
  import { useEffect } from "react";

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
    const [openColumnConfigDrawer, setOpenColumnConfigDrawer] =
      React.useState(false);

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
              <FinanceReportColumnConfigDropdown
                tableType="balanceSheet"
                className="w-full"
                forceOpen={true}
                onApply={() => setOpenColumnConfigDrawer(false)}
              />
            </div>
          </div>
        </>,
        document.body
      );
    };

    // Function to handle data updates from the section
    const handleDataUpdate = React.useCallback(
      (tableData: any[]) => {
        const prev = block.tableData ?? [];
        try {
          if (JSON.stringify(prev) === JSON.stringify(tableData)) return;
        } catch {}
        // Always update the block when table data changes to ensure it is saved
        console.log(
          "Balance Sheet Block: Updating block with table data:",
          tableData.length,
          "rows"
        );
        onUpdate({ ...block, tableData });
      },
      [block, onUpdate]
    );

    useEffect(() => {
      console.log("Balance Sheet Block Debug:", {
        blockId: block.id,
        hasTableData: !!block.tableData,
        tableDataLength: block.tableData?.length || 0,
        tableDataSample: block.tableData?.slice(0, 2), // Show first 2 items
      });
      console.log("financialData in balancesheert line 48", financialData);
      console.log("block incomestatement line 49", block);
      console.log("reportData in balancesheert line 50", reportData);
      console.log("selectedPeriod in balancesheert line 51", selectedPeriod);
    }, [block, financialData, reportData, selectedPeriod]);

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
          <div className="flex-1">
            <BalanceSheetSection
              canEdit={canEdit}
              loggedIn={loggedIn}
              reportData={reportData}
              onContentChange={onContentChange}
              selectedPeriod={selectedPeriod}
              onDataUpdate={handleDataUpdate}
              savedTableData={block.tableData}
              aggregationMode={block.aggregationMode || "month"}
              hideDefaultTitles={block.hideDefaultTitles}
              financialsTitle={block.financialsTitle}
              onFinancialsTitleChange={(value) => onUpdate({ ...block, financialsTitle: value })}
              selectedColor={block.selectedColor}
            />
          </div>

          <div className="flex-shrink-0 flex flex-col items-end gap-2">
            <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenColumnConfigDrawer(true);
                }}
                className="h-8 w-8 p-0 text-blue-500 hover:text-blue-700 hover:bg-blue-50 dark:bg-blue-900/20"
                title="Column Configuration"
              >
                <Settings className="w-4 h-4" />
              </Button>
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
            {(() => {
              if (!selectedPeriod) {
                console.log("BalanceSheetBlock: No selectedPeriod for date display");
                return null;
              }
              const aggregationMode = block.aggregationMode || "month";
              const monthNames = [
                "Jan", "Feb", "Mar", "Apr", "May", "Jun",
                "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
              ];
              const quarterNames: Record<number, string> = {
                1: "Q1", 2: "Q2", 3: "Q3", 4: "Q4",
              };
              const year = selectedPeriod.year || "";
              let dateText = "";
              try {
                switch (aggregationMode) {
                  case "month":
                    const monthIndex = parseInt(selectedPeriod.month) - 1;
                    if (monthIndex >= 0 && monthIndex < monthNames.length) {
                      dateText = `${monthNames[monthIndex]} ${year}`;
                    } else {
                      dateText = year || "";
                    }
                    break;
                  case "quarter":
                    dateText = `${quarterNames[selectedPeriod.activeQuarter]} ${year}`;
                    break;
                  case "year":
                    // For year mode, show "2025 (YTD)" or "2025 (YTD to Oct 2025)"
                    const currentMonthIndex = parseInt(selectedPeriod.month) - 1;
                    if (currentMonthIndex >= 0 && currentMonthIndex < monthNames.length) {
                      dateText = `${year} (YTD to ${monthNames[currentMonthIndex]} ${year})`;
                    } else {
                      dateText = `${year} (YTD)`;
                    }
                    break;
                  default:
                    const defaultMonthIndex = parseInt(selectedPeriod.month) - 1;
                    if (defaultMonthIndex >= 0 && defaultMonthIndex < monthNames.length) {
                      dateText = `${monthNames[defaultMonthIndex]} ${year}`;
                    } else {
                      dateText = year || "";
                    }
                }
              } catch (error) {
                console.error("Error formatting date in block:", error, selectedPeriod);
                dateText = year || "";
              }
              console.log("BalanceSheetBlock: Date formatted:", dateText, "from period:", selectedPeriod);
              if (!dateText) {
                console.warn("BalanceSheetBlock: Date text is empty!");
                return null;
              }
              return (
                <div 
                  className="text-xs font-semibold whitespace-nowrap" 
                  style={{ 
                    minHeight: '20px', 
                    height: '20px',
                    display: 'block', 
                    visibility: 'visible',
                    opacity: 1,
                    color: 'rgb(55, 65, 81)',
                    fontSize: '12px',
                    fontWeight: 600,
                    lineHeight: '20px'
                  }}
                >
                  {dateText}
                </div>
              );
            })()}
          </div>
        </div>

        {/* Column Config Drawer */}
        {renderColumnConfigDrawer()}
      </div>
    );
  }
