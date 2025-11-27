import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { KPIProfitabilityTableBlock } from "../../types/blocks";
import { Button } from "@/components/ui/button";
import { Trash2, GripVertical, X, Calendar, Table } from "lucide-react";
import KPIProfitabilityTableSection from "@/app/components/blocks/sections/KPIProfitabilityTableSection";
import { type SelectedPeriod } from "../../utils/financialDataService";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Permissions } from "../../types/permissions";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFinanceData } from "../../contexts/FinanceDataContext";

interface KPIProfitabilityTableBlockComponentProps {
  permissions: Permissions | null;
  loggedIn?: boolean;
  block: KPIProfitabilityTableBlock;
  onUpdate: (block: KPIProfitabilityTableBlock) => void;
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
  isEditSidebarOpen?: boolean;
  onEditSidebarChange?: (isOpen: boolean) => void;
}

export default function KPIProfitabilityTableBlockComponent({
  permissions,
  loggedIn = true,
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
  isEditSidebarOpen = false,
  onEditSidebarChange,
}: KPIProfitabilityTableBlockComponentProps) {
  const [localEditSidebarOpen, setLocalEditSidebarOpen] = useState(false);
  // Get financial data context at the top level
  const { financialData: contextFinancialData } = useFinanceData();
  const canEdit = permissions?.canEdit;

  const [previewData, setPreviewData] = useState(() => {
    // Get chronologically sorted months for proper date range
    const getChronologicalMonths = () => {
      if (!contextFinancialData) return [];

      return Object.keys(contextFinancialData)
        .filter((key) => {
          const parts = key.split("-");
          return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
        })
        .map((key) => {
          const [monthName, year] = key.split("-");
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
          const monthIndex = monthNames.indexOf(monthName.toLowerCase());

          if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
            return null;
          }
          const date = new Date(parseInt(year), monthIndex);
          return { key, date };
        })
        .filter((item) => item !== null)
        .sort((a, b) => a!.date.getTime() - b!.date.getTime())
        .map((item) => item!.key);
    };

    const availableMonths = getChronologicalMonths();

    return {
      title: block.title || "KPI Profitability Table",
      description: block.description || "Profitability metrics data table",
      showTable: block.tableConfig?.showTable ?? true,
      dateRange: {
        startMonth:
          block.tableConfig?.dateRange?.startMonth ||
          (availableMonths.length > 0 ? availableMonths[0] : ""),
        endMonth:
          block.tableConfig?.dateRange?.endMonth ||
          (availableMonths.length > 0
            ? availableMonths[availableMonths.length - 1]
            : ""),
      },
      frequency: "month",
      metricsToShow: block.tableConfig?.metricsToShow || [
        "revenue",
        "grossProfit",
        "operatingProfit",
        "grossProfitMargin",
        "operatingProfitMargin",
      ],
    };
  });

  // Use external sidebar state if provided, otherwise use local state
  const editSidebarOpen = onEditSidebarChange
    ? isEditSidebarOpen
    : localEditSidebarOpen;
  const setEditSidebarOpen = onEditSidebarChange
    ? onEditSidebarChange
    : setLocalEditSidebarOpen;

  // Update preview data when block changes or when contextFinancialData changes
  useEffect(() => {
    // Get chronologically sorted months for proper date range
    const getChronologicalMonths = () => {
      if (!contextFinancialData) return [];

      return Object.keys(contextFinancialData)
        .filter((key) => {
          const parts = key.split("-");
          return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
        })
        .map((key) => {
          const [monthName, year] = key.split("-");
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
          const monthIndex = monthNames.indexOf(monthName.toLowerCase());

          if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
            return null;
          }

          const date = new Date(parseInt(year), monthIndex);
          return { key, date };
        })
        .filter((item) => item !== null)
        .sort((a, b) => a!.date.getTime() - b!.date.getTime())
        .map((item) => item!.key);
    };

    const availableMonths = getChronologicalMonths();

    setPreviewData((prevData) => ({
      title: block.title || "KPI Profitability Table",
      description: block.description || "Profitability metrics data table",
      showTable: block.tableConfig?.showTable ?? true,
      dateRange: {
        startMonth:
          block.tableConfig?.dateRange?.startMonth ||
          prevData.dateRange?.startMonth ||
          (availableMonths.length > 0 ? availableMonths[0] : ""),
        endMonth:
          block.tableConfig?.dateRange?.endMonth ||
          prevData.dateRange?.endMonth ||
          (availableMonths.length > 0
            ? availableMonths[availableMonths.length - 1]
            : ""),
      },
      frequency: "month",
      metricsToShow: block.tableConfig?.metricsToShow || [
        "revenue",
        "grossProfit",
        "operatingProfit",
        "grossProfitMargin",
        "operatingProfitMargin",
      ],
    }));
  }, [
    block.id,
    block.title,
    block.description,
    block.tableConfig,
    contextFinancialData,
  ]);

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(block.id);
  };

  const handleSaveEdit = () => {
    const updatedBlock: KPIProfitabilityTableBlock = {
      ...block,
      title: previewData.title,
      description: previewData.description,
      tableConfig: {
        ...block.tableConfig,
        showTable: previewData.showTable,
        dateRange: {
          startMonth: previewData.dateRange.startMonth,
          endMonth: previewData.dateRange.endMonth,
        },
        metricsToShow: previewData.metricsToShow,
      },
    };

    onUpdate(updatedBlock);
    setEditSidebarOpen(false);
  };

  const handleCancelEdit = () => {
    // Get chronologically sorted months for proper date range
    const getChronologicalMonths = () => {
      if (!contextFinancialData) return [];

      return Object.keys(contextFinancialData)
        .filter((key) => {
          const parts = key.split("-");
          return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
        })
        .map((key) => {
          const [monthName, year] = key.split("-");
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
          const monthIndex = monthNames.indexOf(monthName.toLowerCase());

          if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
            return null;
          }

          const date = new Date(parseInt(year), monthIndex);
          return { key, date };
        })
        .filter((item) => item !== null)
        .sort((a, b) => a!.date.getTime() - b!.date.getTime())
        .map((item) => item!.key);
    };
    const availableMonths = getChronologicalMonths();
    // Reset to block's saved state
    setPreviewData({
      title: block.title || "KPI Profitability Table",
      description: block.description || "Profitability metrics data table",
      showTable: block.tableConfig?.showTable ?? true,
      dateRange: {
        startMonth:
          block.tableConfig?.dateRange?.startMonth ||
          (availableMonths.length > 0 ? availableMonths[0] : ""),
        endMonth:
          block.tableConfig?.dateRange?.endMonth ||
          (availableMonths.length > 0
            ? availableMonths[availableMonths.length - 1]
            : ""),
      },
      frequency: "month",
      metricsToShow: block.tableConfig?.metricsToShow || [
        "revenue",
        "grossProfit",
        "operatingProfit",
        "grossProfitMargin",
        "operatingProfitMargin",
      ],
    });
    setEditSidebarOpen(false);
  };

  const updatePreviewData = (field: string, value: any) => {
    setPreviewData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const getAvailableMonths = () => {
    if (!contextFinancialData) return [];

    return Object.keys(contextFinancialData)
      .filter((key) => {
        const parts = key.split("-");
        return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
      })
      .map((key) => {
        const [monthName, year] = key.split("-");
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
        const monthIndex = monthNames.indexOf(monthName.toLowerCase());

        if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
          return null;
        }

        const date = new Date(parseInt(year), monthIndex);
        const displayMonth =
          monthName.charAt(0).toUpperCase() + monthName.slice(1);
        return {
          value: key,
          label: `${displayMonth} ${year}`,
          year: parseInt(year),
          month: monthIndex + 1,
        };
      })
      .filter((item) => item !== null)
      .sort((a, b) => {
        const aDate = new Date(a!.year, a!.month - 1);
        const bDate = new Date(b!.year, b!.month - 1);
        return aDate.getTime() - bDate.getTime();
      });
  };

  const getPreviewTableConfig = () => {
    return {
      metricsToShow: previewData.metricsToShow,
      showTable: previewData.showTable,
      dateRange: previewData.dateRange,
    };
  };

  const renderSidebar = () => {
    if (!editSidebarOpen) return null;

    return createPortal(
      <>
        {/* Backdrop overlay */}
        <div
          className="fixed inset-0 bg-black bg-opacity-25 z-40"
          onClick={handleCancelEdit}
        />

        {/* Right Drawer - Full height of the page */}
        <div
          className="fixed top-0 right-0 h-full w-[400px] bg-card shadow-2xl z-50 flex flex-col border-l border-gray-100"
          onMouseDown={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h2 className="text-base font-semibold text-foreground">
              Table Settings
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCancelEdit}
              className="h-8 w-8 p-0 text-muted-foreground hover:text-muted-foreground hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            <div className="p-6 space-y-8">
              {/* Table Title */}
              <div className="space-y-3">
                <Label className="text-sm font-medium text-foreground">
                  Title
                </Label>
                <Input
                  value={previewData.title}
                  onChange={(e) => updatePreviewData("title", e.target.value)}
                  placeholder="Table title"
                  className="h-9 text-sm border-border focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="h-px bg-secondary" />

              {/* Date Range */}
              <div className="space-y-4">
                <Label className="text-sm font-medium text-foreground">
                  Date Range
                </Label>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground uppercase tracking-wide">
                      From
                    </Label>
                    <Select
                      value={previewData.dateRange.startMonth || ""}
                      onValueChange={(value) =>
                        updatePreviewData("dateRange", {
                          ...previewData.dateRange,
                          startMonth: value,
                        })
                      }
                    >
                      <SelectTrigger className="h-9 text-sm border-border bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                        <SelectValue placeholder="Start month" />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-border shadow-lg max-h-[200px] overflow-y-auto">
                        <div className="sticky top-0 p-2 bg-white border-b border-gray-100">
                          <input
                            type="text"
                            placeholder="Search months..."
                            className="w-full px-2 py-1 text-xs border border-border rounded focus:outline-none focus:border-blue-500"
                            onChange={(e) => {
                              // Filter logic will be handled by the search
                              const searchTerm = e.target.value.toLowerCase();
                              const items =
                                document.querySelectorAll("[data-month-item]");
                              items.forEach((item) => {
                                const text =
                                  item.textContent?.toLowerCase() || "";
                                if (text.includes(searchTerm)) {
                                  (item as HTMLElement).style.display = "block";
                                } else {
                                  (item as HTMLElement).style.display = "none";
                                }
                              });
                            }}
                          />
                        </div>
                        {getAvailableMonths().map((month) => (
                          <SelectItem
                            key={month!.value}
                            value={month!.value}
                            className="bg-white hover:bg-blue-50 dark:bg-blue-900/20 focus:bg-blue-50 dark:bg-blue-900/20 cursor-pointer"
                            data-month-item
                          >
                            {month!.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground uppercase tracking-wide">
                      To
                    </Label>
                    <Select
                      value={previewData.dateRange.endMonth || ""}
                      onValueChange={(value) =>
                        updatePreviewData("dateRange", {
                          ...previewData.dateRange,
                          endMonth: value,
                        })
                      }
                    >
                      <SelectTrigger className="h-9 text-sm border-border bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                        <SelectValue placeholder="End month" />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-border shadow-lg max-h-[200px] overflow-y-auto">
                        <div className="sticky top-0 p-2 bg-white border-b border-gray-100">
                          <input
                            type="text"
                            placeholder="Search months..."
                            className="w-full px-2 py-1 text-xs border border-border rounded focus:outline-none focus:border-blue-500"
                            onChange={(e) => {
                              // Filter logic will be handled by the search
                              const searchTerm = e.target.value.toLowerCase();
                              const items = document.querySelectorAll(
                                "[data-month-item-end]"
                              );
                              items.forEach((item) => {
                                const text =
                                  item.textContent?.toLowerCase() || "";
                                if (text.includes(searchTerm)) {
                                  (item as HTMLElement).style.display = "block";
                                } else {
                                  (item as HTMLElement).style.display = "none";
                                }
                              });
                            }}
                          />
                        </div>
                        {getAvailableMonths().map((month) => (
                          <SelectItem
                            key={month!.value}
                            value={month!.value}
                            className="bg-white hover:bg-blue-50 dark:bg-blue-900/20 focus:bg-blue-50 dark:bg-blue-900/20 cursor-pointer"
                            data-month-item-end
                          >
                            {month!.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Data range info and quick actions */}
                {getAvailableMonths().length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs text-muted-foreground bg-muted px-3 py-2 rounded">
                      📊 Data available: {getAvailableMonths()[0]!.label} —{" "}
                      {
                        getAvailableMonths()[getAvailableMonths().length - 1]!
                          .label
                      }
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() =>
                          updatePreviewData("dateRange", {
                            startMonth: getAvailableMonths()[0]!.value,
                            endMonth:
                              getAvailableMonths()[
                                getAvailableMonths().length - 1
                              ]!.value,
                          })
                        }
                        className="text-xs px-2 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded hover:bg-blue-100 transition-colors"
                      >
                        Full Range
                      </button>
                      <button
                        onClick={() => {
                          // Get the last 6 months of data, but ensure we don't include future data
                          const currentDate = new Date();
                          const currentYear = currentDate.getFullYear();
                          const currentMonth = currentDate.getMonth(); // 0-based

                          // Filter available months to only include data up to current month/year or earlier
                          const pastMonths = getAvailableMonths().filter(
                            (month) => {
                              const monthDate = new Date(
                                month!.year,
                                month!.month - 1
                              ); // month is 1-based, convert to 0-based
                              const currentDateObj = new Date(
                                currentYear,
                                currentMonth
                              );
                              return monthDate <= currentDateObj;
                            }
                          );

                          // Take the last 6 months from the filtered past data
                          const lastSixMonths = pastMonths.slice(-6);

                          if (lastSixMonths.length > 0) {
                            updatePreviewData("dateRange", {
                              startMonth: lastSixMonths[0]!.value,
                              endMonth:
                                lastSixMonths[lastSixMonths.length - 1]!.value,
                            });
                          }
                        }}
                        className="text-xs px-2 py-1 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 rounded hover:bg-green-100 transition-colors"
                      >
                        Last 6 Months
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="h-px bg-secondary" />

              {/* Display Options */}
              <div className="space-y-4">
                <Label className="text-sm font-medium text-foreground">
                  Display Options
                </Label>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Show data table
                    </span>
                    <button
                      onClick={() =>
                        updatePreviewData("showTable", !previewData.showTable)
                      }
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                        previewData.showTable
                          ? "bg-green-50 dark:bg-green-900/200"
                          : "bg-gray-400"
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          previewData.showTable
                            ? "translate-x-6"
                            : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="border-t border-gray-100 p-6">
            <div className="flex space-x-3">
              <Button
                onClick={handleSaveEdit}
                className="flex-1 h-9 bg-green-600 hover:bg-green-700 text-white text-sm font-medium"
              >
                Apply
              </Button>
              <Button
                variant="outline"
                onClick={handleCancelEdit}
                className="flex-1 h-9 text-sm font-medium border-border text-foreground hover:bg-muted"
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      </>,
      document.body
    );
  };

  const availableMonths = getAvailableMonths();

  // Function to handle data updates from the section
  const handleDataUpdate = React.useCallback(
    (tableData: any[]) => {
      const prev = block.tableData ?? [];
      try {
        if (JSON.stringify(prev) === JSON.stringify(tableData)) return;
      } catch {}
      // Always update the block when data changes to ensure it is saved
      onUpdate({ ...block, tableData });
    },
    [block, onUpdate]
  );

  // Ensure data is saved to the block when it's first created and has no saved data
  React.useEffect(() => {
    if (block.tableData && block.tableData.length > 0) {
      console.log(
        "KPI Profitability Table: Block already has saved data:",
        block.tableData.length,
        "data points"
      );
      return;
    }

    // If no saved data, trigger a data update to initialize the block
    if (contextFinancialData && Object.keys(contextFinancialData).length > 0) {
      console.log(
        "KPI Profitability Table: Initializing block with calculated data"
      );
      // The section will calculate and send data via handleDataUpdate
    }
  }, [block.tableData, contextFinancialData]);

  // Determine which data to render - prioritize saved data over calculated data
  // This ensures shared reports show the correct saved data
  // For owners: shows new period data when available, falls back to saved data
  // For invited users: always shows saved data
  const rowsToRender = React.useMemo(() => {
    const isOwner = permissions?.canEdit;
    const hasSavedData = block.tableData && block.tableData.length > 0;
    const hasFinancialData = !!contextFinancialData;

    // For owners: use new data if available, otherwise fall back to saved data
    // For invited users: always use saved data since they don't have financial data access
    if (isOwner && hasFinancialData) {
      console.log(
        "KPI Profitability Table: Using calculated data for new period"
      );
      return null; // Let the section calculate new data
    } else if (hasSavedData) {
      console.log("KPI Profitability Table: Using saved data");
      return block.tableData;
    } else {
      console.log("KPI Profitability Table: No data available");
      return null; // Let the section calculate new data
    }
  }, [block.tableData, permissions, contextFinancialData]);

  return (
    <>
      <div
        className={`group relative rounded-lg bg-white transition-all duration-200${
          isSelected ? "ring-2 ring-blue-500" : ""
        } ${isDragging ? "opacity-50" : ""}`}
        onClick={onSelect}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDrop={onDrop}
        draggable
      >
        {/* Content - Section handles title/description */}
        <KPIProfitabilityTableSection
          loggedIn={loggedIn}
          canEdit={canEdit || false}
          title={previewData.title}
          description={previewData.description}
          reportData={reportData}
          onContentChange={onContentChange}
          financialData={financialData}
          chartData={[]}
          selectedPeriod={selectedPeriod}
          tableConfig={getPreviewTableConfig()}
          onDataUpdate={handleDataUpdate}
          savedTableData={rowsToRender || undefined}
        />
      </div>

      {/* Right Sidebar Edit Panel */}
      {renderSidebar()}
    </>
  );
}
