import React, { useState, useEffect } from "react";
import EditableCard from "../EditableCard";
import { defaultReportData } from "../../constants/reportTemplate";
import { type SelectedPeriod } from "../../utils/financialDataService";
import { useFinanceData } from "../../contexts/FinanceDataContext";
import { formatCurrency } from "@/lib/utils";
import { ChevronRightIcon, ChevronDownIcon } from "@heroicons/react/24/outline";
import EditableContent from "../EditableContent";
import {
  calculateDimensionAmounts,
  hasDimensionColumns,
  type DimensionColumnConfig,
} from "@/app/utils/financialColumnAggregator";

interface BalanceSheetSectionProps {
  canEdit?: boolean;
  reportData: typeof defaultReportData;
  onContentChange: (
    field: keyof typeof defaultReportData,
    value: string
  ) => void;
  selectedPeriod: SelectedPeriod;
  loggedIn?: boolean;
  onDataUpdate?: (tableData: any[]) => void;
  savedTableData?: any[];
}

interface Row {
  id: string;
  label: string;
  level: number;
  accountType?: string;
  amount?: string;
  isSubheader?: boolean;
  isTotal?: boolean;
  isNetTotal?: boolean;
  section?: string;
  parentId?: string | null;
  // Add dimension amounts for dynamic columns
  dimensionAmounts?: Record<string, number>; // dimensionValueId -> amount
}

// MAP, EXCLUDE_TYPES, and buildRows function are copied from the balance-sheet-table.tsx component
type Bucket = {
  section: "Assets" | "Liabilities" | "Equity";
  sub: string;
  abbrev: string;
  notation: "+" | "-";
};

const MAP: Record<string, Bucket> = {
  Bank: {
    section: "Assets",
    sub: "Current Assets",
    abbrev: "CASH",
    notation: "+",
  },
  AcctRec: {
    section: "Assets",
    sub: "Current Assets",
    abbrev: "AR",
    notation: "-",
  },
  OthCurrAsset: {
    section: "Assets",
    sub: "Current Assets",
    abbrev: "OCA",
    notation: "+",
  },
  UBR: {
    section: "Assets",
    sub: "Current Assets",
    abbrev: "UBR",
    notation: "+",
  },
  INV: {
    section: "Assets",
    sub: "Current Assets",
    abbrev: "INV",
    notation: "+",
  },
  WIP: {
    section: "Assets",
    sub: "Current Assets",
    abbrev: "WIP",
    notation: "+",
  },
  FixedAsset: {
    section: "Assets",
    sub: "Non-current Assets",
    abbrev: "FA",
    notation: "+",
  },
  IA: {
    section: "Assets",
    sub: "Non-current Assets",
    abbrev: "IA",
    notation: "+",
  },
  ONCA: {
    section: "Assets",
    sub: "Non-current Assets",
    abbrev: "ONCA",
    notation: "+",
  },

  AcctPay: {
    section: "Liabilities",
    sub: "Current Liabilities",
    abbrev: "AP",
    notation: "-",
  },
  CC: {
    section: "Liabilities",
    sub: "Current Liabilities",
    abbrev: "CC",
    notation: "-",
  },
  STD: {
    section: "Liabilities",
    sub: "Current Liabilities",
    abbrev: "STD",
    notation: "-",
  },
  TL: {
    section: "Liabilities",
    sub: "Current Liabilities",
    abbrev: "TL",
    notation: "-",
  },
  DeferRevenue: {
    section: "Liabilities",
    sub: "Current Liabilities",
    abbrev: "DR",
    notation: "-",
  },
  OthCurrLiab: {
    section: "Liabilities",
    sub: "Current Liabilities",
    abbrev: "OCL",
    notation: "-",
  },

  LTD: {
    section: "Liabilities",
    sub: "Non-current Liabilities",
    abbrev: "LTD",
    notation: "-",
  },
  DTAX: {
    section: "Liabilities",
    sub: "Non-current Liabilities",
    abbrev: "DTAX",
    notation: "-",
  },
  ONCL: {
    section: "Liabilities",
    sub: "Non-current Liabilities",
    abbrev: "ONCL",
    notation: "-",
  },

  Equity: { section: "Equity", sub: "Equity", abbrev: "OEQ", notation: "-" },
};
const fallback = (t: string): Bucket => ({
  section: "Equity",
  sub: "Equity",
  abbrev: t,
  notation: "-",
});

// types to exclude entirely
const EXCLUDE_TYPES = ["COGS"];

// Helper function to get indentation based on level
const getIndentationClass = (level: number) => {
  const indentMap = {
    0: "pl-4",
    1: "pl-16",
    2: "pl-28",
    3: "pl-40",
    4: "pl-52",
    5: "pl-64",
  };
  return indentMap[level as keyof typeof indentMap] || "pl-76";
};

// Helper function to get font weight and styling based on row type
const getRowStyling = (row: Row) => {
  if (row.isNetTotal) {
    return "font-bold text-black dark:text-white border-t-2 border-b-2 border-black dark:border-white";
  }
  if (row.isTotal) {
    return "font-semibold text-black dark:text-white border-t border-b border-black dark:border-white";
  }
  if (row.isSubheader) {
    return "font-medium text-black dark:text-white";
  }
  return "text-black dark:text-white";
};

export default function BalanceSheetSection({
  canEdit,
  loggedIn = true,
  reportData,
  onContentChange,
  selectedPeriod,
  onDataUpdate,
  savedTableData,
}: BalanceSheetSectionProps) {
  // Get financial data and column configuration from context
  const {
    financialData: contextFinancialData,
    isPeriodPending,
    getDimensionColumns,
  } = useFinanceData();

  // Get column configuration
  const dimensionConfig = getDimensionColumns("balanceSheet");
  console.log("BalanceSheetSection dimensionConfig:", dimensionConfig);
  console.log(
    "BalanceSheetSection hasDimensionColumns:",
    hasDimensionColumns(dimensionConfig)
  );

  // Helper to get the current period key in the format stored in the data
  const getCurrentPeriodKey = (period: SelectedPeriod): string => {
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

    // For quarterly view, use the first month of the quarter
    let month: string;
    if (period.viewMode === "quarterly") {
      const quarterStartMonths = {
        1: 0, // January (Q1)
        2: 3, // April (Q2)
        3: 6, // July (Q3)
        4: 9, // October (Q4)
      };
      month = monthNames[quarterStartMonths[period.activeQuarter]];
    } else {
      // For monthly view, use the selected month
      month = monthNames[parseInt(period.month) - 1];
    }

    return `${month}-${period.year}`;
  };

  // Get current period data from context based on selectedPeriod
  const getCurrentPeriodData = React.useMemo(() => {
    if (!contextFinancialData) return null;

    // Get the data for the currently selected period
    const currentPeriodKey = getCurrentPeriodKey(selectedPeriod);
    const currentPeriodData = contextFinancialData[currentPeriodKey];

    if (!currentPeriodData || currentPeriodData.length === 0) {
      const pending = isPeriodPending?.(currentPeriodKey);
      return null;
    }

    return currentPeriodData;
  }, [contextFinancialData, selectedPeriod]);

  // Build rows for the balance sheet
  const rows = React.useMemo(() => {
    if (!getCurrentPeriodData) return [];
    const baseRows = buildRows(getCurrentPeriodData, [], dimensionConfig);

    // Calculate dimension amounts for each row if dimension columns are configured
    if (hasDimensionColumns(dimensionConfig)) {
      // First, calculate dimension amounts for detail rows
      const rowsWithDimensions = baseRows.map((row) => {
        if (
          row.accountType &&
          !row.isSubheader &&
          !row.isTotal &&
          !row.isNetTotal
        ) {
          const dimensionAmounts = calculateDimensionAmounts(
            getCurrentPeriodData,
            dimensionConfig,
            row.label
          );

          return { ...row, dimensionAmounts };
        }
        return row;
      });

      // Then, aggregate dimension amounts for section headers and totals
      const sectionGroups: Record<string, Row[]> = {};
      rowsWithDimensions.forEach((row) => {
        if (row.section) {
          if (!sectionGroups[row.section]) {
            sectionGroups[row.section] = [];
          }
          sectionGroups[row.section].push(row);
        }
      });

      // Calculate aggregated dimension amounts for each section
      const sectionDimensionTotals: Record<string, Record<string, number>> = {};
      const sectionConsolidatedTotals: Record<string, number> = {};

      Object.entries(sectionGroups).forEach(([sectionId, sectionRows]) => {
        const sectionTotals: Record<string, number> = {};
        let consolidatedTotal = 0;

        // Sum dimension amounts from all detail rows in this section
        sectionRows.forEach((row) => {
          if (
            row.dimensionAmounts &&
            !row.isSubheader &&
            !row.isTotal &&
            !row.isNetTotal
          ) {
            Object.entries(row.dimensionAmounts).forEach(([dimId, amount]) => {
              sectionTotals[dimId] =
                (sectionTotals[dimId] || 0) + (amount || 0);
            });
          }

          // Sum consolidated amounts
          if (row.consolidatedAmount !== undefined) {
            consolidatedTotal += row.consolidatedAmount;
          }
        });

        sectionDimensionTotals[sectionId] = sectionTotals;
        sectionConsolidatedTotals[sectionId] = consolidatedTotal;
      });

      // Update section headers and totals with aggregated dimension amounts
      return rowsWithDimensions.map((row) => {
        if (row.section && (row.isSubheader || row.isTotal)) {
          const aggregatedAmounts = sectionDimensionTotals[row.section] || {};
          return {
            ...row,
            dimensionAmounts: aggregatedAmounts,
          };
        }
        return row;
      });
    }

    return baseRows;
  }, [getCurrentPeriodData, dimensionConfig]);

  // Capture the calculated rows and save them to the block
  // This ensures the data is persisted when the report is saved
  React.useEffect(() => {
    if (rows && rows.length > 0 && onDataUpdate) {
      console.log(
        "Balance Sheet: Capturing table data for persistence:",
        rows.length,
        "rows"
      );
      onDataUpdate(rows);
    }
  }, [rows, onDataUpdate]);

  // Ensure data is saved to the block when it's first created and has no saved data
  React.useEffect(() => {
    if (
      rows &&
      rows.length > 0 &&
      (!savedTableData || savedTableData.length === 0) &&
      onDataUpdate
    ) {
      console.log(
        "Balance Sheet: Initializing block with calculated data:",
        rows.length,
        "rows"
      );
      onDataUpdate(rows);
    }
  }, [rows, savedTableData, onDataUpdate]);

  // Determine which data to render - prioritize saved data over calculated data
  // This ensures shared reports show the correct saved data
  const rowsToRender: Row[] = React.useMemo(() => {
    console.log("Balance Sheet Debug:", {
      hasSavedData: !!savedTableData,
      savedDataLength: savedTableData?.length || 0,
      hasCalculatedData: !!rows,
      calculatedDataLength: rows?.length || 0,
      hasContextData: !!contextFinancialData,
      savedTableData: savedTableData?.slice(0, 3), // Show first 3 items for debugging
    });

    // If we have saved data, use it (this is the case for shared reports)
    if (savedTableData && savedTableData.length > 0) {
      console.log(
        "Balance Sheet: Using saved table data:",
        savedTableData.length,
        "rows"
      );
      return savedTableData;
    }

    // Otherwise, use calculated data (this is the case for report creators)
    if (rows && rows.length > 0) {
      console.log(
        "Balance Sheet: Using calculated table data:",
        rows.length,
        "rows"
      );
      return rows;
    }

    // No data available
    console.log("Balance Sheet: No table data available");
    return [];
  }, [savedTableData, rows, contextFinancialData]);

  // Add state for edited rows
  const [editedRows, setEditedRows] = useState<Row[]>([]);

  // Update edited rows when rowsToRender changes
  useEffect(() => {
    console.log(
      "Balance Sheet: Updating editedRows with rowsToRender:",
      rowsToRender.length,
      "rows"
    );
    setEditedRows(rowsToRender);
  }, [rowsToRender]);

  // Helper function to update a row
  const updateRow = (
    rowId: string,
    field: "label" | "accountType",
    value: string
  ) => {
    setEditedRows((prev) =>
      prev.map((row) => (row.id === rowId ? { ...row, [field]: value } : row))
    );
  };

  // By default, collapse all sections except main headers
  const initialExpandedSections = React.useMemo(() => {
    return rowsToRender.reduce((acc, row) => {
      // Only main section headers should be expanded by default
      if (row.id.startsWith("sec-") || row.isTotal || row.isNetTotal) {
        acc[row.id] = true;
      } else {
        acc[row.id] = false;
      }
      return acc;
    }, {} as Record<string, boolean>);
  }, [rowsToRender]);

  const [expandedSections, setExpandedSections] = useState<
    Record<string, boolean>
  >({});

  // Update expandedSections when initialExpandedSections changes
  useEffect(() => {
    setExpandedSections(initialExpandedSections);
  }, [initialExpandedSections]);

  const toggleSection = (sectionId: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  };

  const isRowVisible = (row: Row) => {
    // Always show main section headers (ASSETS, LIABILITIES, EQUITY) - they are collapsible
    if (row.isSubheader && row.level === 0) return true;

    // Always show net totals (like TOTAL LIABILITIES AND EQUITY)
    if (row.isNetTotal) return true;

    // Always show spacing lines
    if (row.id === "spacing-line") return true;

    // For rows with parentId (nested items), check if their immediate parent is expanded
    if (row.parentId) {
      return !!expandedSections[row.parentId];
    }

    // For section totals at level 1 (like TOTAL CURRENT ASSETS), only show when their parent section is expanded
    if (row.isTotal && row.section && row.level === 1) {
      return !!expandedSections[row.section];
    }

    // For section totals at level 0 (like TOTAL ASSETS inside the assets section), only show when their section is expanded
    if (row.isTotal && row.section && row.level === 0) {
      return !!expandedSections[row.section];
    }

    // For standalone totals that appear after sections (like the standalone TOTAL ASSETS), always show them
    if (row.isTotal && !row.section && !row.parentId) {
      return true;
    }

    // For main section content (subsections like Current Assets, Current Liabilities)
    if (row.section && !row.parentId && row.level === 1) {
      // Check if the main section is expanded
      return !!expandedSections[row.section];
    }

    // For items directly under main sections that don't have parentId
    if (row.section && !row.parentId) {
      return !!expandedSections[row.section];
    }

    // Default to visible for items without sections or parentId
    return true;
  };

  return (
    <div className="report-section h-full relative group">
      <div className="flex items-center gap-3 pb-4">
        <div className="text-2xl font-bold">Balance Sheet</div>
      </div>

      <EditableCard
        canEdit={canEdit}
        loggedIn={loggedIn}
        title={reportData.balanceSheetTitle || "Balance Sheet"}
        description={
          reportData.balanceSheetDescription ||
          "This balance sheet presents the company's financial position at the end of the reporting period."
        }
        onTitleChange={(value) => onContentChange("balanceSheetTitle", value)}
        onDescriptionChange={(value) =>
          onContentChange("balanceSheetDescription", value)
        }
      >
        {!contextFinancialData &&
        (!savedTableData || savedTableData.length === 0) ? (
          <div className="py-4 text-center text-black dark:text-white">
            No financial data available. Please select a different period.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm min-w-full">
              <thead>
                <tr className="border-t-2 border-b-2 border-black dark:border-white">
                  <th className="px-2 sm:px-4 py-2 text-left font-semibold text-black dark:text-white text-xs sm:text-sm uppercase tracking-wide">
                    Account
                  </th>
                  <th className="px-2 sm:px-4 py-2 text-right font-semibold text-black dark:text-white text-xs sm:text-sm uppercase tracking-wide">
                    Type
                  </th>
                  <th className="px-2 sm:px-4 py-2 text-right font-semibold text-black dark:text-white text-xs sm:text-sm uppercase tracking-wide">
                    Amount
                  </th>
                  {/* Dynamic dimension columns */}
                  {hasDimensionColumns(dimensionConfig) &&
                    dimensionConfig.selectedValues
                      .filter((dimValue) => dimValue.id !== "__consolidated__")
                      .map((dimValue) => (
                        <th
                          key={dimValue.id}
                          className="px-2 sm:px-4 py-2 text-right font-semibold text-black dark:text-white text-xs sm:text-sm uppercase tracking-wide"
                        >
                          {dimValue.name}
                        </th>
                      ))}
                  {/* Show consolidated column when enabled */}
                  {hasDimensionColumns(dimensionConfig) &&
                    dimensionConfig.selectedValues.some(
                      (v) => v.id === "__consolidated__"
                    ) && (
                      <th className="px-2 sm:px-4 py-2 text-right font-semibold text-black dark:text-white text-xs sm:text-sm uppercase tracking-wide">
                        Consolidated
                      </th>
                    )}
                </tr>
              </thead>
              <tbody>
                {rowsToRender.length === 0 ? (
                  <tr>
                    <td
                      colSpan={
                        3 +
                        (hasDimensionColumns(dimensionConfig)
                          ? dimensionConfig.selectedValues.length
                          : 0)
                      }
                      className="py-12 text-center text-black dark:text-white"
                    >
                      No data available for the selected period
                    </td>
                  </tr>
                ) : (
                  editedRows.filter(isRowVisible).map((r, index) => (
                    <tr
                      key={r.id}
                      className={`
                        ${getRowStyling(r)}
                        ${index % 2 === 0 ? "" : ""}
                        hover:bg-muted transition-colors
                      `}
                    >
                      <td
                        className={`${getIndentationClass(r.level)} py-1 pr-4`}
                      >
                        <div className="flex items-center">
                          {r.isSubheader && (
                            <button
                              onClick={() => {
                                const sectionToToggle =
                                  r.level === 0 ? r.section! : r.id;
                                toggleSection(sectionToToggle);
                              }}
                              onMouseDown={(e) => {
                                e.stopPropagation();
                                e.preventDefault();
                              }}
                              className="mr-3 inline-flex items-center text-black dark:text-white hover:text-foreground focus:outline-none transition-colors"
                            >
                              {expandedSections[
                                r.level === 0 ? r.section! : r.id
                              ] ? (
                                <ChevronDownIcon className="h-3 w-3" />
                              ) : (
                                <ChevronRightIcon className="h-3 w-3" />
                              )}
                            </button>
                          )}
                          <span
                            className={`text-sm ${
                              r.isTotal || r.isNetTotal
                                ? "uppercase tracking-wide font-medium"
                                : ""
                            }`}
                          >
                            {/* Editable section headers */}
                            {r.isSubheader && r.level === 0 ? (
                              <EditableContent
                                canEdit={canEdit}
                                loggedIn={loggedIn}
                                initialValue={
                                  (reportData as any)[
                                    `${r.id
                                      .replace("sec-", "")
                                      .toLowerCase()}SectionTitle`
                                  ] || r.label
                                }
                                onSave={(val) =>
                                  onContentChange(
                                    `${r.id
                                      .replace("sec-", "")
                                      .toLowerCase()}SectionTitle` as keyof typeof reportData,
                                    val
                                  )
                                }
                                className="text-black dark:text-white"
                                isTitle={true}
                              />
                            ) : r.isSubheader && r.level === 1 ? (
                              <EditableContent
                                canEdit={canEdit}
                                loggedIn={loggedIn}
                                initialValue={
                                  (reportData as any)[
                                    `${r.id.replace(/-/g, "")}Title`
                                  ] || r.label
                                }
                                onSave={(val) =>
                                  onContentChange(
                                    `${r.id.replace(
                                      /-/g,
                                      ""
                                    )}Title` as keyof typeof reportData,
                                    val
                                  )
                                }
                                className="text-black dark:text-white"
                                isTitle={true}
                              />
                            ) : r.isSubheader && r.level === 2 ? (
                              <EditableContent
                                canEdit={canEdit}
                                loggedIn={loggedIn}
                                initialValue={
                                  (reportData as any)[
                                    `${r.id.replace(/-/g, "")}Title`
                                  ] || r.label
                                }
                                onSave={(val) =>
                                  onContentChange(
                                    `${r.id.replace(
                                      /-/g,
                                      ""
                                    )}Title` as keyof typeof reportData,
                                    val
                                  )
                                }
                                className="text-black dark:text-white"
                                isTitle={true}
                              />
                            ) : r.isTotal || r.isNetTotal ? (
                              <EditableContent
                                canEdit={canEdit}
                                loggedIn={loggedIn}
                                initialValue={
                                  (reportData as any)[
                                    `${r.id.replace(/-/g, "")}Title`
                                  ] || r.label
                                }
                                onSave={(val) =>
                                  onContentChange(
                                    `${r.id.replace(
                                      /-/g,
                                      ""
                                    )}Title` as keyof typeof reportData,
                                    val
                                  )
                                }
                                className="text-black dark:text-white"
                                isTitle={true}
                              />
                            ) : (
                              <EditableContent
                                canEdit={canEdit}
                                loggedIn={loggedIn}
                                initialValue={r.label}
                                onSave={(val) => updateRow(r.id, "label", val)}
                                className="text-black dark:text-white"
                                isTitle={true}
                              />
                            )}
                          </span>
                        </div>
                      </td>
                      <td className="px-2 sm:px-4 py-1 text-right text-xs sm:text-sm text-black dark:text-white min-w-0">
                        {/* Hide account type for section headers when expanded, just like amounts */}
                        {r.isSubheader ? (
                          !expandedSections[
                            r.level === 0 ? r.section! : r.id
                          ] ? (
                            r.accountType ? (
                              <EditableContent
                                canEdit={canEdit}
                                loggedIn={loggedIn}
                                initialValue={r.accountType}
                                onSave={(val) =>
                                  updateRow(r.id, "accountType", val)
                                }
                                className="text-xs"
                                isTitle={true}
                              />
                            ) : (
                              ""
                            )
                          ) : (
                            ""
                          )
                        ) : r.accountType ? (
                          <EditableContent
                            canEdit={canEdit}
                            loggedIn={loggedIn}
                            initialValue={r.accountType}
                            onSave={(val) =>
                              updateRow(r.id, "accountType", val)
                            }
                            className="text-xs"
                            isTitle={true}
                          />
                        ) : (
                          ""
                        )}
                      </td>
                      <td className="px-2 sm:px-4 py-1 text-right font-mono text-xs sm:text-sm min-w-0">
                        <span
                          className={
                            r.isTotal || r.isNetTotal ? "font-semibold" : ""
                          }
                        >
                          {/* Show amount for section headers only when collapsed, or always for other rows */}
                          {r.isSubheader
                            ? !expandedSections[
                                r.level === 0 ? r.section! : r.id
                              ]
                              ? r.amount
                              : ""
                            : r.amount || ""}
                        </span>
                      </td>
                      {/* Dynamic dimension columns */}
                      {hasDimensionColumns(dimensionConfig) &&
                        dimensionConfig.selectedValues
                          .filter(
                            (dimValue) => dimValue.id !== "__consolidated__"
                          )
                          .map((dimValue) => (
                            <td
                              key={dimValue.id}
                              className="px-2 sm:px-4 py-1 text-right font-mono text-xs sm:text-sm min-w-0"
                            >
                              <span
                                className={
                                  r.isTotal || r.isNetTotal
                                    ? "font-semibold"
                                    : ""
                                }
                              >
                                {r.dimensionAmounts &&
                                r.dimensionAmounts[dimValue.id] !== undefined
                                  ? formatCurrency(
                                      r.dimensionAmounts[dimValue.id] || 0
                                    )
                                  : ""}
                              </span>
                            </td>
                          ))}
                      {/* Show consolidated column when enabled */}
                      {hasDimensionColumns(dimensionConfig) &&
                        dimensionConfig.selectedValues.some(
                          (v) => v.id === "__consolidated__"
                        ) && (
                          <td className="px-2 sm:px-4 py-1 text-right font-mono text-xs sm:text-sm min-w-0">
                            <span
                              className={
                                r.isTotal || r.isNetTotal ? "font-semibold" : ""
                              }
                            >
                              {r.consolidatedAmount !== undefined
                                ? formatCurrency(r.consolidatedAmount, "USD")
                                : "$0"}
                            </span>
                          </td>
                        )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </EditableCard>
    </div>
  );
}

function buildRows(
  items: any[],
  accounts?: any[],
  dimensionConfig?: DimensionColumnConfig
): Row[] {
  // Filter to just balance sheet items
  const balanceSheetItems = items.filter(
    (i) =>
      i.statement === "Balance Sheet" && !EXCLUDE_TYPES.includes(i.account_type)
  );

  // include Net Income and Retained Earnings as equity
  const ni = items.find((x) => x.statement === "Net Income");
  if (ni) {
    balanceSheetItems.push({
      ...ni,
      account_type: "NI_SUM",
      account_name: "Net Income",
      account_number: ni.account_number,
    });
    // Add Net Income a second time with a different account type
    balanceSheetItems.push({
      ...ni,
      account_type: "NI_SUM2",
      account_name: "Net Income (Income Statement)",
      account_number: ni.account_number,
    });
  }

  const re = items.find((x) => x.statement === "Retained Earnings");
  if (re) {
    balanceSheetItems.push({
      ...re,
      account_type: "RE_SUM",
      account_name: "Retained Earnings",
      account_number: re.account_number,
    });
  }

  // Group accounts by type and organize by section
  const assets = balanceSheetItems.filter((item) => {
    const type = item.account_type;
    return (
      MAP[type]?.section === "Assets" ||
      (item.account_number && item.account_number.toString().startsWith("1"))
    );
  });

  const liabilities = balanceSheetItems.filter((item) => {
    const type = item.account_type;
    return (
      MAP[type]?.section === "Liabilities" ||
      (item.account_number && item.account_number.toString().startsWith("2"))
    );
  });

  const equity = balanceSheetItems.filter((item) => {
    const type = item.account_type;
    return (
      MAP[type]?.section === "Equity" ||
      type === "NI_SUM" ||
      type === "NI_SUM2" ||
      type === "RE_SUM" ||
      (item.account_number && item.account_number.toString().startsWith("3"))
    );
  });

  // Helper to get a friendly name for account types
  const getTypeName = (type: string): string => {
    switch (type) {
      case "Bank":
        return "Cash";
      case "AcctRec":
        return "Accounts Receivable";
      case "OthCurrAsset":
        return "Other Current Assets";
      case "FixedAsset":
        return "Fixed Assets";
      case "INV":
        return "Inventory";
      case "WIP":
        return "Work In Progress";
      case "AcctPay":
        return "Accounts Payable";
      case "CC":
        return "Credit Cards";
      case "OthCurrLiab":
        return "Other Current Liabilities";
      case "LTD":
        return "Long Term Debt";
      case "ONCL":
        return "Other Non-Current Liabilities";
      case "NI_SUM":
        return "Net Income";
      case "NI_SUM2":
        return "Net Income (Income Statement)";
      case "RE_SUM":
        return "Retained Earnings";
      default:
        return MAP[type]?.abbrev || type;
    }
  };

  // Helper to group accounts by type
  const groupByType = (items: any[]): Record<string, any[]> => {
    const result: Record<string, any[]> = {};

    items.forEach((item) => {
      const type = item.account_type;
      if (!result[type]) {
        result[type] = [];
      }
      result[type].push(item);
    });

    return result;
  };

  // Start building rows
  const rows: Row[] = [];

  // Assets section
  const assetsTotalForHeader = assets.reduce(
    (sum, item) => sum + parseFloat(item.balance),
    0
  );
  const assetsUniqueTypes = new Set(assets.map((i) => i.account_type)).size;
  rows.push({
    id: "sec-assets",
    label: "ASSETS",
    isSubheader: true,
    level: 0,
    section: "sec-assets",
    amount: formatCurrency(assetsTotalForHeader, "USD"),
    accountType: `{${assetsUniqueTypes} types}`,
  });

  // Current Assets
  const currentAssets = assets.filter((item) => {
    const type = item.account_type;
    return (
      MAP[type]?.sub === "Current Assets" ||
      (item.account_number &&
        item.account_number >= 1000 &&
        item.account_number < 2000)
    );
  });

  const currentAssetsId = "current-assets-section";
  const currentAssetsTotalForHeader = currentAssets.reduce(
    (sum, item) => sum + parseFloat(item.balance),
    0
  );
  const currentAssetsUniqueTypes = new Set(
    currentAssets.map((i) => i.account_type)
  ).size;
  rows.push({
    id: currentAssetsId,
    label: "Current Assets",
    isSubheader: true,
    level: 1,
    section: "sec-assets",
    amount: formatCurrency(currentAssetsTotalForHeader, "USD"),
    accountType: `{${currentAssetsUniqueTypes} types}`,
  });

  // Group current assets by type and add each group
  const currentAssetsByType = groupByType(currentAssets);

  Object.entries(currentAssetsByType).forEach(([type, accounts]) => {
    const typeName = getTypeName(type);
    const typeTotal = accounts.reduce(
      (sum, account) => sum + parseFloat(account.balance),
      0
    );
    const typeId = `current-assets-${type}`;

    // Add type header (Cash, Inventory, etc.)
    rows.push({
      id: typeId,
      label: typeName,
      accountType: type,
      amount: formatCurrency(typeTotal, "USD"),
      isSubheader: true,
      level: 2,
      parentId: currentAssetsId,
      section: "sec-assets",
    });

    // Add all individual accounts of this type
    accounts.forEach((account, idx) => {
      rows.push({
        id: `${typeId}-account-${idx}`,
        label: account.account_name,
        accountType: account.account_type,
        amount: formatCurrency(parseFloat(account.balance), "USD"),
        level: 3,
        parentId: typeId,
        section: "sec-assets",
      });
    });

    // Add total for this account type when expanded
    rows.push({
      id: `${typeId}-total`,
      label: `Total ${typeName}`,
      amount: formatCurrency(typeTotal, "USD"),
      isTotal: true,
      level: 2,
      parentId: typeId,
      section: "sec-assets",
    });
  });

  // Current Assets Total - should be nested inside Current Assets section
  const currentAssetsTotal = currentAssets.reduce(
    (sum, item) => sum + parseFloat(item.balance),
    0
  );
  rows.push({
    id: "current-assets-total",
    label: "TOTAL CURRENT ASSETS",
    amount: formatCurrency(currentAssetsTotal, "USD"),
    isTotal: true,
    level: 1,
    parentId: currentAssetsId,
    section: "sec-assets",
  });

  // Non-Current Assets
  const nonCurrentAssets = assets.filter((item) => {
    const type = item.account_type;
    return (
      MAP[type]?.sub === "Non-current Assets" ||
      (item.account_number &&
        item.account_number >= 2000 &&
        item.account_number < 3000)
    );
  });

  if (nonCurrentAssets.length > 0) {
    const nonCurrentAssetsId = "non-current-assets-section";
    const nonCurrentAssetsTotalForHeader = nonCurrentAssets.reduce(
      (sum, item) => sum + parseFloat(item.balance),
      0
    );
    const nonCurrentAssetsUniqueTypes = new Set(
      nonCurrentAssets.map((i) => i.account_type)
    ).size;
    rows.push({
      id: nonCurrentAssetsId,
      label: "Non-Current Assets",
      isSubheader: true,
      level: 1,
      section: "sec-assets",
      amount: formatCurrency(nonCurrentAssetsTotalForHeader, "USD"),
      accountType: `{${nonCurrentAssetsUniqueTypes} types}`,
    });

    // Group non-current assets by type and add each group
    const nonCurrentAssetsByType = groupByType(nonCurrentAssets);

    Object.entries(nonCurrentAssetsByType).forEach(([type, accounts]) => {
      const typeName = getTypeName(type);
      const typeTotal = accounts.reduce(
        (sum, account) => sum + parseFloat(account.balance),
        0
      );
      const typeId = `non-current-assets-${type}`;

      // Add type header
      rows.push({
        id: typeId,
        label: typeName,
        accountType: type,
        amount: formatCurrency(typeTotal, "USD"),
        isSubheader: true,
        level: 2,
        parentId: nonCurrentAssetsId,
        section: "sec-assets",
      });

      // Add all individual accounts of this type
      accounts.forEach((account, idx) => {
        rows.push({
          id: `${typeId}-account-${idx}`,
          label: account.account_name,
          accountType: account.account_type,
          amount: formatCurrency(parseFloat(account.balance), "USD"),
          level: 3,
          parentId: typeId,
          section: "sec-assets",
        });
      });

      // Add total for this account type when expanded
      rows.push({
        id: `${typeId}-total`,
        label: `Total ${typeName}`,
        amount: formatCurrency(typeTotal, "USD"),
        isTotal: true,
        level: 2,
        parentId: typeId,
        section: "sec-assets",
      });
    });

    // Non-Current Assets Total - should be nested inside Non-Current Assets section
    const nonCurrentAssetsTotal = nonCurrentAssets.reduce(
      (sum, item) => sum + parseFloat(item.balance),
      0
    );
    rows.push({
      id: "non-current-assets-total",
      label: "TOTAL NON-CURRENT ASSETS",
      amount: formatCurrency(nonCurrentAssetsTotal, "USD"),
      isTotal: true,
      level: 1,
      parentId: nonCurrentAssetsId,
      section: "sec-assets",
    });
  }

  // Total Assets (inside the assets section)
  const assetsTotal = assets.reduce(
    (sum, item) => sum + parseFloat(item.balance),
    0
  );
  rows.push({
    id: "assets-total",
    label: "TOTAL ASSETS",
    amount: formatCurrency(assetsTotal, "USD"),
    isTotal: true,
    level: 0,
    section: "sec-assets",
  });

  // Total Assets (standalone section right after assets dropdown)
  rows.push({
    id: "standalone-total-assets",
    label: "TOTAL ASSETS",
    amount: formatCurrency(assetsTotal, "USD"),
    isNetTotal: true,
    level: 0,
  });

  // Liabilities section
  const liabilitiesTotalForHeader = liabilities.reduce(
    (sum, item) => sum + parseFloat(item.balance),
    0
  );
  const liabilitiesUniqueTypes = new Set(liabilities.map((i) => i.account_type))
    .size;
  rows.push({
    id: "sec-liabilities",
    label: "LIABILITIES",
    isSubheader: true,
    level: 0,
    section: "sec-liabilities",
    amount: formatCurrency(liabilitiesTotalForHeader, "USD"),
    accountType: `{${liabilitiesUniqueTypes} types}`,
  });

  // Current Liabilities
  const currentLiabilities = liabilities.filter((item) => {
    const type = item.account_type;
    return (
      MAP[type]?.sub === "Current Liabilities" ||
      (item.account_number &&
        item.account_number >= 3000 &&
        item.account_number < 4000)
    );
  });

  if (currentLiabilities.length > 0) {
    const currentLiabilitiesId = "current-liabilities-section";
    const currentLiabilitiesTotalForHeader = currentLiabilities.reduce(
      (sum, item) => sum + parseFloat(item.balance),
      0
    );
    const currentLiabilitiesUniqueTypes = new Set(
      currentLiabilities.map((i) => i.account_type)
    ).size;
    rows.push({
      id: currentLiabilitiesId,
      label: "Current Liabilities",
      isSubheader: true,
      level: 1,
      section: "sec-liabilities",
      amount: formatCurrency(currentLiabilitiesTotalForHeader, "USD"),
      accountType: `{${currentLiabilitiesUniqueTypes} types}`,
    });

    // Group current liabilities by type and add each group
    const currentLiabilitiesByType = groupByType(currentLiabilities);

    Object.entries(currentLiabilitiesByType).forEach(([type, accounts]) => {
      const typeName = getTypeName(type);
      const typeTotal = accounts.reduce(
        (sum, account) => sum + parseFloat(account.balance),
        0
      );
      const typeId = `current-liabilities-${type}`;

      // Add type header
      rows.push({
        id: typeId,
        label: typeName,
        accountType: type,
        amount: formatCurrency(typeTotal, "USD"),
        isSubheader: true,
        level: 2,
        parentId: currentLiabilitiesId,
        section: "sec-liabilities",
      });

      // Add all individual accounts of this type
      accounts.forEach((account, idx) => {
        rows.push({
          id: `${typeId}-account-${idx}`,
          label: account.account_name,
          accountType: account.account_type,
          amount: formatCurrency(parseFloat(account.balance), "USD"),
          level: 3,
          parentId: typeId,
          section: "sec-liabilities",
        });
      });

      // Add total for this account type when expanded
      rows.push({
        id: `${typeId}-total`,
        label: `Total ${typeName}`,
        amount: formatCurrency(typeTotal, "USD"),
        isTotal: true,
        level: 2,
        parentId: typeId,
        section: "sec-liabilities",
      });
    });

    // Current Liabilities Total - should be nested inside Current Liabilities section
    const currentLiabilitiesTotal = currentLiabilities.reduce(
      (sum, item) => sum + parseFloat(item.balance),
      0
    );
    rows.push({
      id: "current-liabilities-total",
      label: "TOTAL CURRENT LIABILITIES",
      amount: formatCurrency(currentLiabilitiesTotal, "USD"),
      isTotal: true,
      level: 1,
      parentId: currentLiabilitiesId,
      section: "sec-liabilities",
    });
  }

  // Non-Current Liabilities
  const nonCurrentLiabilities = liabilities.filter((item) => {
    const type = item.account_type;
    return (
      MAP[type]?.sub === "Non-current Liabilities" ||
      (item.account_number &&
        item.account_number >= 4000 &&
        item.account_number < 5000)
    );
  });

  if (nonCurrentLiabilities.length > 0) {
    const nonCurrentLiabilitiesId = "non-current-liabilities-section";
    const nonCurrentLiabilitiesTotalForHeader = nonCurrentLiabilities.reduce(
      (sum, item) => sum + parseFloat(item.balance),
      0
    );
    rows.push({
      id: nonCurrentLiabilitiesId,
      label: "Non-Current Liabilities",
      isSubheader: true,
      level: 1,
      section: "sec-liabilities",
      amount: formatCurrency(nonCurrentLiabilitiesTotalForHeader, "USD"),
    });

    // Group non-current liabilities by type and add each group
    const nonCurrentLiabilitiesByType = groupByType(nonCurrentLiabilities);

    Object.entries(nonCurrentLiabilitiesByType).forEach(([type, accounts]) => {
      const typeName = getTypeName(type);
      const typeTotal = accounts.reduce(
        (sum, account) => sum + parseFloat(account.balance),
        0
      );
      const typeId = `non-current-liabilities-${type}`;

      // Add type header
      rows.push({
        id: typeId,
        label: typeName,
        accountType: type,
        amount: formatCurrency(typeTotal, "USD"),
        isSubheader: true,
        level: 2,
        parentId: nonCurrentLiabilitiesId,
        section: "sec-liabilities",
      });

      // Add all individual accounts of this type
      accounts.forEach((account, idx) => {
        rows.push({
          id: `${typeId}-account-${idx}`,
          label: account.account_name,
          accountType: account.account_type,
          amount: formatCurrency(parseFloat(account.balance), "USD"),
          level: 3,
          parentId: typeId,
          section: "sec-liabilities",
        });
      });

      // Add total for this account type when expanded
      rows.push({
        id: `${typeId}-total`,
        label: `Total ${typeName}`,
        amount: formatCurrency(typeTotal, "USD"),
        isTotal: true,
        level: 2,
        parentId: typeId,
        section: "sec-liabilities",
      });
    });

    // Non-Current Liabilities Total - should be nested inside Non-Current Liabilities section
    const nonCurrentLiabilitiesTotal = nonCurrentLiabilities.reduce(
      (sum, item) => sum + parseFloat(item.balance),
      0
    );
    rows.push({
      id: "non-current-liabilities-total",
      label: "TOTAL NON-CURRENT LIABILITIES",
      amount: formatCurrency(nonCurrentLiabilitiesTotal, "USD"),
      isTotal: true,
      level: 1,
      parentId: nonCurrentLiabilitiesId,
      section: "sec-liabilities",
    });
  }

  // Total Liabilities
  const liabilitiesTotal = liabilities.reduce(
    (sum, item) => sum + parseFloat(item.balance),
    0
  );
  rows.push({
    id: "liabilities-total",
    label: "TOTAL LIABILITIES",
    amount: formatCurrency(liabilitiesTotal, "USD"),
    isTotal: true,
    level: 0,
    section: "sec-liabilities",
  });

  // Equity section
  const equityTotalForHeader = equity.reduce(
    (sum, item) => sum + parseFloat(item.balance),
    0
  );
  const equityUniqueTypes = new Set(equity.map((i) => i.account_type)).size;
  rows.push({
    id: "sec-equity",
    label: "EQUITY",
    isSubheader: true,
    level: 0,
    section: "sec-equity",
    amount: formatCurrency(equityTotalForHeader, "USD"),
    accountType: `{${equityUniqueTypes} types}`,
  });

  if (equity.length > 0) {
    const equityId = "equity-section";
    const equitySubTotalForHeader = equity.reduce(
      (sum, item) => sum + parseFloat(item.balance),
      0
    );
    const equitySubUniqueTypes = new Set(equity.map((i) => i.account_type))
      .size;
    rows.push({
      id: equityId,
      label: "Equity",
      isSubheader: true,
      level: 1,
      section: "sec-equity",
      amount: formatCurrency(equitySubTotalForHeader, "USD"),
      accountType: `{${equitySubUniqueTypes} types}`,
    });

    // Group equity by type and add each group
    const equityByType = groupByType(equity);

    // Sort equity types in proper order
    const sortedEquityTypes = Object.keys(equityByType).sort((a, b) => {
      // First Retained Earnings
      if (a === "RE_SUM") return -1;
      if (b === "RE_SUM") return 1;
      // Then Net Income
      if (a === "NI_SUM") return -1;
      if (b === "NI_SUM") return 1;
      // Then Net Income (Duplicate)
      if (a === "NI_SUM2") return -1;
      if (b === "NI_SUM2") return 1;
      // Rest alphabetical
      return a.localeCompare(b);
    });

    // Add each equity type in sorted order
    sortedEquityTypes.forEach((type) => {
      const accounts = equityByType[type];
      const typeName = getTypeName(type);
      const typeTotal = accounts.reduce(
        (sum, account) => sum + parseFloat(account.balance),
        0
      );
      const typeId = `equity-${type}`;

      // Add type header
      rows.push({
        id: typeId,
        label: typeName,
        accountType: type,
        amount: formatCurrency(typeTotal, "USD"),
        isSubheader: true,
        level: 2,
        parentId: equityId,
        section: "sec-equity",
      });

      // Add all individual accounts of this type
      accounts.forEach((account, idx) => {
        rows.push({
          id: `${typeId}-account-${idx}`,
          label: account.account_name,
          accountType: account.account_type,
          amount: formatCurrency(parseFloat(account.balance), "USD"),
          level: 3,
          parentId: typeId,
          section: "sec-equity",
        });
      });

      // Add total for this account type when expanded
      rows.push({
        id: `${typeId}-total`,
        label: `Total ${typeName}`,
        amount: formatCurrency(typeTotal, "USD"),
        isTotal: true,
        level: 2,
        parentId: typeId,
        section: "sec-equity",
      });
    });
  }

  // Total Equity
  const equityTotal = equity.reduce(
    (sum, item) => sum + parseFloat(item.balance),
    0
  );
  rows.push({
    id: "equity-total",
    label: "TOTAL EQUITY",
    amount: formatCurrency(equityTotal, "USD"),
    isTotal: true,
    level: 0,
    section: "sec-equity",
  });

  // Total Liabilities and Equity - This should always be visible
  const liabilitiesAndEquityTotal = liabilitiesTotal + equityTotal;
  rows.push({
    id: "liabilities-and-equity-total",
    label: "TOTAL LIABILITIES AND EQUITY",
    amount: formatCurrency(liabilitiesAndEquityTotal, "USD"),
    isNetTotal: true,
    level: 0,
  });

  // After all rows are built, calculate consolidated amounts
  if (
    dimensionConfig?.selectedValues?.some((v) => v.id === "__consolidated__")
  ) {
    const actualDimensionValues = dimensionConfig.selectedValues.filter(
      (v) => v.id !== "__consolidated__"
    );

    rows = rows.map((row) => {
      if (row.dimensionAmounts) {
        // Sum all actual dimension column values for this row
        const consolidatedAmount = actualDimensionValues.reduce((sum, dim) => {
          const value = row.dimensionAmounts[dim.name] || 0;
          return sum + value;
        }, 0);

        return {
          ...row,
          consolidatedAmount,
        };
      }
      return row;
    });
  }

  return rows;
}
