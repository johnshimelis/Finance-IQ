import React, { useState, useEffect } from "react";
import { defaultReportData } from "@/app/components/blocks/constants/reportTemplate";
import { type SelectedPeriod } from "@/app/components/blocks/utils/financialDataService";
import { useFinanceData } from "@/app/finance-report/contexts/FinanceDataContext";
import { formatCurrency } from "@/lib/utils";
import {
  useAnalysisFilter,
  type DetailLevel,
} from "@/app/dashboard/board/contexts/AnalysisFilterContext";
import {
  ChevronRightIcon,
  ChevronDownIcon,
  ArrowDownTrayIcon,
} from "@heroicons/react/24/outline";
import EditableContent from "../EditableContent";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  calculateDimensionAmounts,
  hasDimensionColumns,
  type DimensionColumnConfig,
} from "@/app/utils/financialColumnAggregator";
import FinanceReportColumnConfigDropdown from "@/app/dashboard/board/components/FinanceReportColumnConfigDropdown";
import ColumnConfigDropdown from "@/app/dashboard/board/components/ColumnConfigDropdown";
import { FeedbackButton } from "@/components/ui/feedback-button";

interface BalanceSheetSectionProps {
  // Mode prop to switch between block and standalone
  mode?: "block" | "standalone";

  // Show export buttons (for analysis page only)
  showExportButtons?: boolean;
  showHeaderButtons?: boolean;

  // Block mode props (optional when mode='standalone')
  canEdit?: boolean;
  reportData?: typeof defaultReportData;
  onContentChange?: (
    field: keyof typeof defaultReportData,
    value: string
  ) => void;
  selectedPeriod?: SelectedPeriod;
  loggedIn?: boolean;
  onDataUpdate?: (tableData: any[]) => void;
  savedTableData?: any[];

  // Standalone mode props (optional when mode='block')
  data?: {
    items: any[];
    previousMonthItems?: any[];
    accounts?: any[];
    filterInfo?: {
      filters: any;
      columnSelections: any;
      isFiltered: boolean;
      dimensionColumns?: {
        dimensionType:
          | "accounts"
          | "classes"
          | "departments"
          | "locations"
          | "subsidiaries"
          | null;
        selectedValues: {
          id: string;
          name: string;
        }[];
      };
    };
  };
  loading?: boolean;
  error?: string | null;
  className?: string;
  title?: string;
  description?: string;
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
  consolidatedAmount?: number; // Sum of all dimension amounts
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
    return "font-bold text-foreground border-t-2 border-b-2 border-border";
  }
  if (row.isTotal) {
    return "font-semibold text-foreground border-t border-b border-border";
  }
  if (row.isSubheader) {
    return "font-medium text-foreground";
  }
  return "text-muted-foreground";
};

export default function BalanceSheetSection({
  mode = "block",
  showExportButtons = false,
  showHeaderButtons = true,
  canEdit,
  loggedIn = true,
  reportData = defaultReportData,
  onContentChange,
  selectedPeriod,
  onDataUpdate,
  savedTableData,
  data,
  loading,
  error,
  className = "",
  title,
  description,
}: BalanceSheetSectionProps) {
  // Get financial data from context for block mode
  const contextData =
    mode === "block"
      ? useFinanceData()
      : { financialData: null, isPeriodPending: null };
  const { financialData: contextFinancialData, isPeriodPending } = contextData;

  // State for export format (standalone mode only)
  const [exportFormat, setExportFormat] = useState<"csv" | "pdf">("csv");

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
    // Standalone mode: use data from props
    if (mode === "standalone") {
      if (!data?.items) return null;
      // Filter to only Balance Sheet items
      return data.items.filter((item) => item.statement === "Balance Sheet");
    }

    // Block mode: use data from context
    if (!contextFinancialData || !selectedPeriod) return null;

    // Get the data for the currently selected period
    const currentPeriodKey = getCurrentPeriodKey(selectedPeriod);
    const currentPeriodData = contextFinancialData[currentPeriodKey];

    if (!currentPeriodData || currentPeriodData.length === 0) {
      return null;
    }

    // Filter to only Balance Sheet items
    return currentPeriodData.filter(
      (item) => item.statement === "Balance Sheet"
    );
  }, [mode, data, contextFinancialData, selectedPeriod]);

  // Build rows for the balance sheet
  const rows = React.useMemo(() => {
    if (!getCurrentPeriodData) return [];

    // Get dimension configuration for standalone mode
    const dimensionConfig =
      mode === "standalone" && data?.filterInfo?.dimensionColumns
        ? {
            dimensionType:
              data.filterInfo.dimensionColumns.dimensionType || null,
            selectedValues:
              data.filterInfo.dimensionColumns.selectedValues || [],
          }
        : undefined;

    return buildRows(getCurrentPeriodData, [], dimensionConfig);
  }, [getCurrentPeriodData, mode, data]);

  // Check if dimension columns are active
  const dimensionConfig =
    mode === "standalone" && data?.filterInfo?.dimensionColumns
      ? {
          dimensionType: data.filterInfo.dimensionColumns.dimensionType || null,
          selectedValues: data.filterInfo.dimensionColumns.selectedValues || [],
        }
      : undefined;
  const hasDimensionColumnsActive = dimensionConfig
    ? hasDimensionColumns(dimensionConfig)
    : false;

  // Capture the calculated rows and save them to the block (block mode only)
  // This ensures the data is persisted when the report is saved
  React.useEffect(() => {
    if (mode === "block" && rows && rows.length > 0 && onDataUpdate) {
      onDataUpdate(rows);
    }
  }, [mode, rows, onDataUpdate]);

  // Ensure data is saved to the block when it's first created and has no saved data (block mode only)
  React.useEffect(() => {
    if (
      mode === "block" &&
      rows &&
      rows.length > 0 &&
      (!savedTableData || savedTableData.length === 0) &&
      onDataUpdate
    ) {
      onDataUpdate(rows);
    }
  }, [mode, rows, savedTableData, onDataUpdate]);

  // Determine which data to render
  // Block mode: prioritize saved data over calculated data (for shared reports)
  // Standalone mode: always use calculated rows
  const rowsToRender: Row[] = React.useMemo(() => {
    // Standalone mode: always use calculated rows
    if (mode === "standalone") {
      return rows;
    }

    // If we have saved data, use it (this is the case for shared reports)
    if (savedTableData && savedTableData.length > 0) {
      return savedTableData;
    }

    // Otherwise, use calculated data (this is the case for report creators)
    if (rows && rows.length > 0) {
      return rows;
    }
    return [];
  }, [savedTableData, rows, contextFinancialData]);

  // Extract totals for summary mode
  const totals = React.useMemo(() => {
    const findAmount = (id: string) => {
      const row = rowsToRender.find((r) => r.id === id);
      return row?.amount || "$0.00";
    };

    const parseAmount = (amount: string) => {
      return parseFloat(amount.replace(/[$,]/g, "")) || 0;
    };

    return {
      currentAssets: findAmount("current-assets-total"),
      currentAssetsNum: parseAmount(findAmount("current-assets-total")),
      nonCurrentAssets: findAmount("non-current-assets-total"),
      nonCurrentAssetsNum: parseAmount(findAmount("non-current-assets-total")),
      totalAssets: findAmount("assets-total"),
      totalAssetsNum: parseAmount(findAmount("assets-total")),
      currentLiabilities: findAmount("current-liabilities-total"),
      currentLiabilitiesNum: parseAmount(
        findAmount("current-liabilities-total")
      ),
      nonCurrentLiabilities: findAmount("non-current-liabilities-total"),
      nonCurrentLiabilitiesNum: parseAmount(
        findAmount("non-current-liabilities-total")
      ),
      totalLiabilities: findAmount("liabilities-total"),
      totalLiabilitiesNum: parseAmount(findAmount("liabilities-total")),
      totalEquity: findAmount("equity-total"),
      totalEquityNum: parseAmount(findAmount("equity-total")),
    };
  }, [rowsToRender]);

  // Export functions (standalone mode only)
  const exportToCSV = () => {
    if (!rowsToRender.length) return alert("No data to export");
    const header = ["Account", "Account Type", "Amount"];
    const body = rowsToRender.map((r) => [
      r.label,
      r.accountType || "",
      r.amount || "",
    ]);
    const csvRows = [header, ...body].map((row) =>
      row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(",")
    );
    const csvContent = "\uFEFF" + csvRows.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `balance-sheet_${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    link.click();
  };

  const exportToPDF = () => {
    if (!rowsToRender.length) return alert("No data to export");
    const doc = new jsPDF();
    doc.text("Balance Sheet", 14, 15);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 22);
    autoTable(doc, {
      head: [["Account", "Account Type", "Amount"]],
      body: rowsToRender.map((r) => [
        r.label,
        r.accountType || "",
        r.amount || "",
      ]),
      startY: 30,
    });
    doc.save(`balance-sheet_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  // Add state for edited rows
  const [editedRows, setEditedRows] = useState<Row[]>([]);

  // Update edited rows when rowsToRender changes
  useEffect(() => {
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

  // Get detail level from context - read directly from columnSelections to ensure reactivity
  const { columnSelections } = useAnalysisFilter();
  const detailLevel = columnSelections.balanceSheet.detailLevel || "detailed";

  // Debug: Log when detail level changes
  useEffect(() => {
    console.log(
      `[BalanceSheetSection] Detail level changed to: ${detailLevel}`,
      columnSelections.balanceSheet
    );
  }, [detailLevel, columnSelections.balanceSheet]);

  // Helper function to get max level based on detail level
  const getMaxLevel = (level: DetailLevel): number => {
    switch (level) {
      case "summary":
        return 0;
      case "moderate":
        return 1;
      case "detailed":
        return Infinity;
    }
  };

  const toggleSection = (sectionId: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  };

  const isRowVisible = (row: Row) => {
    const maxLevel = getMaxLevel(detailLevel);

    // First check detail level constraint
    // If row level exceeds max level, it should be hidden (unless it's a section header or total at level 0)
    if (row.level !== undefined && row.level > maxLevel) {
      // Allow section headers and totals at level 0 regardless of detail level
      if (
        (row.isSubheader || row.isTotal || row.isNetTotal) &&
        row.level === 0
      ) {
        // Continue with normal visibility check below
      } else {
        // Row exceeds detail level - hide it
        return false;
      }
    }

    // If detailLevel is "detailed" (maxLevel is Infinity), show all rows regardless of expand/collapse
    // This gives users full visibility when they explicitly choose detailed view
    if (maxLevel === Infinity) {
      // Show all rows within the detail level (which is all rows since maxLevel is Infinity)
      // Still respect some basic rules for special rows
      if (row.isNetTotal) return true;
      if (row.id === "spacing-line") return true;
      // For detailed view, show everything (rows are already filtered by level above)
      return true;
    }

    // For non-detailed views, apply expand/collapse logic within the detail level constraint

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

  // Standalone mode: show loading/error states
  if (mode === "standalone") {
    if (loading) {
      return (
        <div className={className}>
          <div className="py-12 text-center text-muted-foreground">
            Loading financial data...
          </div>
        </div>
      );
    }

    if (error) {
      return (
        <div className={className}>
          <div className="py-12 text-center text-red-600 dark:text-red-400">
            {error}
          </div>
        </div>
      );
    }
  }

  return (
    <div
      className={
        mode === "standalone"
          ? `w-full relative group ${className}`
          : "report-section h-full"
      }
    >
      {/* Header - different for block vs standalone mode */}
      {mode === "standalone" && showExportButtons ? (
        <div className="flex justify-between items-center px-2 py-6 border-b">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">BALANCE SHEET</h1>
            {showHeaderButtons && (
              <>
                <FeedbackButton feedbackType="feature" iconOnly={true} />
                <ColumnConfigDropdown tableType="balanceSheet" />
              </>
            )}
          </div>
          <div className="flex items-center space-x-3">
            <select
              className="border rounded-md px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              value={exportFormat}
              onChange={(e) => setExportFormat(e.target.value as any)}
            >
              <option value="csv">CSV</option>
              <option value="pdf">PDF</option>
            </select>
            <button
              onClick={exportFormat === "csv" ? exportToCSV : exportToPDF}
              className="flex items-center px-4 py-2 text-sm bg-purple-600 hover:bg-purple-700 text-white border-0 rounded-md transition-colors duration-200 shadow-sm hover:shadow-md"
            >
              <ArrowDownTrayIcon className="h-4 w-4 mr-2" />
              Export
            </button>
          </div>
        </div>
      ) : mode === "standalone" ? (
        <div className="pb-4">
          <div className="flex items-center gap-3">
            {canEdit ? (
              <EditableContent
                loggedIn={loggedIn}
                canEdit={canEdit}
                initialValue={title || "Balance Sheet"}
                onSave={(val) => onContentChange?.("balanceSheetTitle", val)}
                className="text-2xl font-bold text-foreground"
                isTitle={true}
              />
            ) : (
              <div className="text-2xl font-bold text-foreground">
                {title || "Balance Sheet"}
              </div>
            )}
            {showHeaderButtons && (
              <>
                <FeedbackButton feedbackType="feature" iconOnly={true} />
                <ColumnConfigDropdown tableType="balanceSheet" />
              </>
            )}
            {/* <FeedbackButton feedbackType="general" iconOnly={true} /> */}
          </div>
          {canEdit ? (
            <EditableContent
              loggedIn={loggedIn}
              canEdit={canEdit}
              initialValue={description || ""}
              onSave={(val) =>
                onContentChange?.("balanceSheetDescription", val)
              }
              className="text-sm text-muted-foreground mt-1"
              isTitle={false}
            />
          ) : description ? (
            <div className="text-sm text-muted-foreground mt-1">
              {description}
            </div>
          ) : null}
        </div>
      ) : (
        <div className="text-2xl font-bold pb-4 text-foreground">
          Balance Sheet
        </div>
      )}

      {/* Table - detailed mode */}
      {mode === "block" &&
      !contextFinancialData &&
      (!savedTableData || savedTableData.length === 0) ? (
        <div className="py-4 text-center text-muted-foreground">
          No financial data available. Please select a different period.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-md border bg-white">
          <div className="min-w-[640px] md:min-w-max">
            <table className="w-full text-sm text-foreground">
              <thead className="sticky top-0 bg-white z-10">
                <tr className="border-t-2 border-b-2 border-border">
                  <th className="px-2 md:px-4 py-3 text-left font-semibold text-foreground text-xs uppercase tracking-wide">
                    Account
                  </th>
                  {/* Show standard columns only when dimension columns are not active */}
                  {!hasDimensionColumnsActive && (
                    <>
                      <th className="px-2 md:px-4 py-3 text-right font-semibold text-foreground text-xs uppercase tracking-wide">
                        Type
                      </th>
                      <th className="px-2 md:px-4 py-3 text-right font-semibold text-foreground text-xs uppercase tracking-wide">
                        Amount
                      </th>
                    </>
                  )}
                  {/* Show dimension columns when active */}
                  {hasDimensionColumnsActive &&
                    dimensionConfig?.selectedValues?.map((item) => (
                      <th
                        key={item.id}
                        className="px-2 md:px-4 py-3 text-right font-semibold text-foreground text-xs uppercase tracking-wide"
                      >
                        {item.name}
                      </th>
                    ))}
                </tr>
              </thead>
              <tbody>
                {rowsToRender.length === 0 ? (
                  <tr>
                    <td
                      colSpan={3}
                      className="py-12 text-center text-muted-foreground"
                    >
                      No data available for the selected period
                    </td>
                  </tr>
                ) : (
                  React.useMemo(() => {
                    const filtered = editedRows.filter(isRowVisible);
                    const levelCounts = editedRows.reduce((acc, row) => {
                      const lvl = row.level ?? "undefined";
                      acc[lvl] = (acc[lvl] || 0) + 1;
                      return acc;
                    }, {} as Record<string | number, number>);
                    console.log(
                      `[BalanceSheetSection] Filtering: ${
                        editedRows.length
                      } total rows, ${
                        filtered.length
                      } visible rows, detailLevel: ${detailLevel}, maxLevel: ${getMaxLevel(
                        detailLevel
                      )}`,
                      levelCounts
                    );
                    return filtered;
                  }, [editedRows, detailLevel, expandedSections]).map(
                    (r, index) => (
                      <tr
                        key={r.id}
                        className={`
                        ${getRowStyling(r)}
                        ${index % 2 === 0 ? "" : ""}
                        hover:bg-muted/50 transition-colors
                      `}
                      >
                        <td
                          className={`${getIndentationClass(
                            r.level
                          )} py-2 pr-4`}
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
                                className="mr-3 inline-flex items-center text-muted-foreground hover:text-foreground focus:outline-none transition-colors"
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
                              {/* Editable section headers (canEdit) or static labels */}
                              {canEdit ? (
                                <>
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
                                        onContentChange?.(
                                          `${r.id
                                            .replace("sec-", "")
                                            .toLowerCase()}SectionTitle` as keyof typeof reportData,
                                          val
                                        )
                                      }
                                      className=""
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
                                        onContentChange?.(
                                          `${r.id.replace(
                                            /-/g,
                                            ""
                                          )}Title` as keyof typeof reportData,
                                          val
                                        )
                                      }
                                      className=""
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
                                        onContentChange?.(
                                          `${r.id.replace(
                                            /-/g,
                                            ""
                                          )}Title` as keyof typeof reportData,
                                          val
                                        )
                                      }
                                      className=""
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
                                        onContentChange?.(
                                          `${r.id.replace(
                                            /-/g,
                                            ""
                                          )}Title` as keyof typeof reportData,
                                          val
                                        )
                                      }
                                      className=""
                                      isTitle={true}
                                    />
                                  ) : (
                                    <EditableContent
                                      canEdit={canEdit}
                                      loggedIn={loggedIn}
                                      initialValue={r.label}
                                      onSave={(val) =>
                                        updateRow(r.id, "label", val)
                                      }
                                      className=""
                                      isTitle={true}
                                    />
                                  )}
                                </>
                              ) : (
                                <span>{r.label}</span>
                              )}
                            </span>
                          </div>
                        </td>
                        {/* Show standard columns only when dimension columns are not active */}
                        {!hasDimensionColumnsActive && (
                          <>
                            <td className="px-2 md:px-4 py-1.5 md:py-2 text-right text-sm min-w-0">
                              {/* Hide account type for section headers when expanded, just like amounts */}
                              {canEdit ? (
                                r.isSubheader ? (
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
                                )
                              ) : r.isSubheader ? (
                                !expandedSections[
                                  r.level === 0 ? r.section! : r.id
                                ] ? (
                                  <span>{r.accountType || ""}</span>
                                ) : (
                                  ""
                                )
                              ) : (
                                <span>{r.accountType || ""}</span>
                              )}
                            </td>
                            <td className="px-2 md:px-4 py-1.5 md:py-2 text-right font-mono text-sm min-w-0">
                              <span
                                className={
                                  r.isTotal || r.isNetTotal
                                    ? "font-semibold"
                                    : ""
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
                          </>
                        )}
                        {/* Show dimension columns when active */}
                        {hasDimensionColumnsActive &&
                          dimensionConfig?.selectedValues?.map((item) => (
                            <td
                              key={item.id}
                              className="px-2 md:px-4 py-1.5 md:py-2 text-right font-mono text-sm min-w-0"
                            >
                              <span
                                className={
                                  r.isTotal || r.isNetTotal
                                    ? "font-semibold"
                                    : ""
                                }
                              >
                                {r.dimensionAmounts?.[item.name] !== undefined
                                  ? formatCurrency(
                                      r.dimensionAmounts[item.name],
                                      "USD"
                                    )
                                  : "$0"}
                              </span>
                            </td>
                          ))}
                      </tr>
                    )
                  )
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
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

    // Add all individual accounts of this type (DE-DUPED by account)
    const accountsByKey: Record<
      string,
      { name: string; type: string; total: number }
    > = {};
    accounts.forEach((account) => {
      const key = (
        account.account_id ||
        account.id ||
        account.account_name ||
        ""
      )
        .toString()
        .toLowerCase();
      const label = account.account_name;
      const accType = account.account_type;
      const amt = parseFloat(account.balance);
      if (!accountsByKey[key]) {
        accountsByKey[key] = { name: label, type: accType, total: 0 };
      }
      accountsByKey[key].total += amt;
    });

    const typeDimTotals: Record<string, number> = {};
    Object.entries(accountsByKey).forEach(([accKey, info]) => {
      const dimensionAmounts = dimensionConfig
        ? calculateDimensionAmounts(items, dimensionConfig, info.name)
        : ({} as Record<string, number>);

      Object.entries(dimensionAmounts).forEach(([k, v]) => {
        typeDimTotals[k] = (typeDimTotals[k] || 0) + (v || 0);
      });

      rows.push({
        id: `${typeId}-account-${accKey}`,
        label: info.name,
        accountType: info.type,
        amount: formatCurrency(info.total, "USD"),
        level: 3,
        parentId: typeId,
        section: "sec-assets",
        dimensionAmounts,
      });
    });

    rows.push({
      id: `${typeId}-total`,
      label: `Total ${typeName}`,
      amount: formatCurrency(typeTotal, "USD"),
      isTotal: true,
      level: 2,
      parentId: typeId,
      section: "sec-assets",
      dimensionAmounts: typeDimTotals,
    });

    // Attach dimension totals to the type header so it shows non-zero when collapsed
    const typeHeaderIdx = rows.findIndex((r) => r.id === typeId);
    if (typeHeaderIdx >= 0) {
      rows[typeHeaderIdx] = {
        ...(rows[typeHeaderIdx] as any),
        dimensionAmounts: typeDimTotals,
      } as Row;
    }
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

      // Add all individual accounts of this type (DE-DUPED by account)
      const accountsByKey: Record<
        string,
        { name: string; type: string; total: number }
      > = {};
      accounts.forEach((account) => {
        const key = (
          account.account_id ||
          account.id ||
          account.account_name ||
          ""
        )
          .toString()
          .toLowerCase();
        const label = account.account_name;
        const accType = account.account_type;
        const amt = parseFloat(account.balance);
        if (!accountsByKey[key]) {
          accountsByKey[key] = { name: label, type: accType, total: 0 };
        }
        accountsByKey[key].total += amt;
      });

      const typeDimTotals: Record<string, number> = {};
      Object.entries(accountsByKey).forEach(([accKey, info]) => {
        const dimensionAmounts = dimensionConfig
          ? calculateDimensionAmounts(items, dimensionConfig, info.name)
          : ({} as Record<string, number>);

        Object.entries(dimensionAmounts).forEach(([k, v]) => {
          typeDimTotals[k] = (typeDimTotals[k] || 0) + (v || 0);
        });

        rows.push({
          id: `${typeId}-account-${accKey}`,
          label: info.name,
          accountType: info.type,
          amount: formatCurrency(info.total, "USD"),
          level: 3,
          parentId: typeId,
          section: "sec-assets",
          dimensionAmounts,
        });
      });

      rows.push({
        id: `${typeId}-total`,
        label: `Total ${typeName}`,
        amount: formatCurrency(typeTotal, "USD"),
        isTotal: true,
        level: 2,
        parentId: typeId,
        section: "sec-assets",
        dimensionAmounts: typeDimTotals,
      });

      const typeHeaderIdx2 = rows.findIndex((r) => r.id === typeId);
      if (typeHeaderIdx2 >= 0) {
        rows[typeHeaderIdx2] = {
          ...(rows[typeHeaderIdx2] as any),
          dimensionAmounts: typeDimTotals,
        } as Row;
      }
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

      // Add all individual accounts of this type (DE-DUPED by account)
      const accountsByKey: Record<
        string,
        { name: string; type: string; total: number }
      > = {};
      accounts.forEach((account) => {
        const key = (
          account.account_id ||
          account.id ||
          account.account_name ||
          ""
        )
          .toString()
          .toLowerCase();
        const label = account.account_name;
        const accType = account.account_type;
        const amt = parseFloat(account.balance);
        if (!accountsByKey[key]) {
          accountsByKey[key] = { name: label, type: accType, total: 0 };
        }
        accountsByKey[key].total += amt;
      });

      const typeDimTotals: Record<string, number> = {};
      Object.entries(accountsByKey).forEach(([accKey, info]) => {
        const dimensionAmounts = dimensionConfig
          ? calculateDimensionAmounts(items, dimensionConfig, info.name)
          : ({} as Record<string, number>);

        Object.entries(dimensionAmounts).forEach(([k, v]) => {
          typeDimTotals[k] = (typeDimTotals[k] || 0) + (v || 0);
        });

        rows.push({
          id: `${typeId}-account-${accKey}`,
          label: info.name,
          accountType: info.type,
          amount: formatCurrency(info.total, "USD"),
          level: 3,
          parentId: typeId,
          section: "sec-liabilities",
          dimensionAmounts,
        });
      });

      rows.push({
        id: `${typeId}-total`,
        label: `Total ${typeName}`,
        amount: formatCurrency(typeTotal, "USD"),
        isTotal: true,
        level: 2,
        parentId: typeId,
        section: "sec-liabilities",
        dimensionAmounts: typeDimTotals,
      });

      const typeHeaderIdx3 = rows.findIndex((r) => r.id === typeId);
      if (typeHeaderIdx3 >= 0) {
        rows[typeHeaderIdx3] = {
          ...(rows[typeHeaderIdx3] as any),
          dimensionAmounts: typeDimTotals,
        } as Row;
      }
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
        const dimensionAmounts = dimensionConfig
          ? calculateDimensionAmounts(
              items,
              dimensionConfig,
              account.account_name
            )
          : {};

        rows.push({
          id: `${typeId}-account-${idx}`,
          label: account.account_name,
          accountType: account.account_type,
          amount: formatCurrency(parseFloat(account.balance), "USD"),
          level: 3,
          parentId: typeId,
          section: "sec-liabilities",
          dimensionAmounts,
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

      // Add all individual accounts of this type (DE-DUPED by account)
      const accountsByKey: Record<
        string,
        { name: string; type: string; total: number }
      > = {};
      accounts.forEach((account) => {
        const key = (
          account.account_id ||
          account.id ||
          account.account_name ||
          ""
        )
          .toString()
          .toLowerCase();
        const label = account.account_name;
        const accType = account.account_type;
        const amt = parseFloat(account.balance);
        if (!accountsByKey[key]) {
          accountsByKey[key] = { name: label, type: accType, total: 0 };
        }
        accountsByKey[key].total += amt;
      });

      const typeDimTotals: Record<string, number> = {};
      Object.entries(accountsByKey).forEach(([accKey, info]) => {
        const dimensionAmounts = dimensionConfig
          ? calculateDimensionAmounts(items, dimensionConfig, info.name)
          : ({} as Record<string, number>);

        Object.entries(dimensionAmounts).forEach(([k, v]) => {
          typeDimTotals[k] = (typeDimTotals[k] || 0) + (v || 0);
        });

        rows.push({
          id: `${typeId}-account-${accKey}`,
          label: info.name,
          accountType: info.type,
          amount: formatCurrency(info.total, "USD"),
          level: 3,
          parentId: typeId,
          section: "sec-equity",
          dimensionAmounts,
        });
      });

      rows.push({
        id: `${typeId}-total`,
        label: `Total ${typeName}`,
        amount: formatCurrency(typeTotal, "USD"),
        isTotal: true,
        level: 2,
        parentId: typeId,
        section: "sec-equity",
        dimensionAmounts: typeDimTotals,
      });

      const typeHeaderIdx5 = rows.findIndex((r) => r.id === typeId);
      if (typeHeaderIdx5 >= 0) {
        rows[typeHeaderIdx5] = {
          ...(rows[typeHeaderIdx5] as any),
          dimensionAmounts: typeDimTotals,
        } as Row;
      }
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

  // Aggregate dimension amounts for top-level sections
  if (dimensionConfig && hasDimensionColumns(dimensionConfig)) {
    // Helper to aggregate dimension amounts for a section
    const aggregateDimensionAmounts = (
      sectionId: string
    ): Record<string, number> => {
      const aggregated: Record<string, number> = {};
      rows.forEach((row) => {
        if (row.section === sectionId && row.dimensionAmounts) {
          Object.entries(row.dimensionAmounts).forEach(([dimId, amount]) => {
            aggregated[dimId] = (aggregated[dimId] || 0) + (amount || 0);
          });
        }
      });
      return aggregated;
    };

    // Update top-level section headers and totals with aggregated amounts
    const sectionsToAggregate = [
      "sec-assets",
      "current-assets-section",
      "current-assets-total",
      "non-current-assets-section",
      "non-current-assets-total",
      "assets-total",
      "sec-liabilities",
      "current-liabilities-section",
      "current-liabilities-total",
      "non-current-liabilities-section",
      "non-current-liabilities-total",
      "liabilities-total",
      "sec-equity",
      "equity-section",
      "equity-total",
    ];

    sectionsToAggregate.forEach((sectionId) => {
      const idx = rows.findIndex((r) => r.id === sectionId);
      if (idx >= 0) {
        const aggregated = aggregateDimensionAmounts(
          rows[idx].section || sectionId
        );
        rows[idx] = {
          ...rows[idx],
          dimensionAmounts: aggregated,
        };
      }
    });
  }

  return rows;
}
