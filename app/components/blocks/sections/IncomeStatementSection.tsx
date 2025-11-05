import React, { useState, useEffect } from "react";
import { defaultReportData } from "@/app/components/blocks/constants/reportTemplate";
import {
  type FinancialData,
  type SelectedPeriod,
} from "@/app/components/blocks/utils/financialDataService";
import { formatCurrency, cn } from "@/lib/utils";
import {
  useAnalysisFilter,
  type DetailLevel,
} from "@/app/dashboard/board/contexts/AnalysisFilterContext";
import {
  ChevronDownIcon,
  ChevronRightIcon,
  ArrowDownTrayIcon,
} from "@heroicons/react/24/outline";
import EditableContent from "../EditableContent";
import { useFinanceData } from "@/app/finance-report/contexts/FinanceDataContext";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  calculateDimensionAmounts,
  hasDimensionColumns,
  type DimensionColumnConfig,
} from "@/app/utils/financialColumnAggregator";
import ColumnConfigDropdown from "@/app/dashboard/board/components/ColumnConfigDropdown";
import { FeedbackButton } from "@/components/ui/feedback-button";

interface IncomeStatementSectionProps {
  // Mode prop to switch between block and standalone
  mode?: "block" | "standalone";

  // Block mode props (optional when mode='standalone')
  canEdit?: boolean;
  loggedIn?: boolean;
  reportData?: typeof defaultReportData;
  onContentChange?: (
    field: keyof typeof defaultReportData,
    value: string
  ) => void;
  selectedPeriod?: SelectedPeriod;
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
  showExportButtons?: boolean;
  showHeaderButtons?: boolean;
  title?: string;
  description?: string;
}

interface Row {
  id: string;
  label: string;
  amount: number;
  formattedAmount: string;
  isTotal?: boolean;
  isSubheader?: boolean;
  isNetTotal?: boolean;
  level: number;
  section?: string;
  editable?: boolean;
  textKey?: keyof typeof defaultReportData;
  accountType?: string;
  parentId?: string;
  accountId?: string;
  parent_account?: string;
  // Add dimension amounts for dynamic columns
  dimensionAmounts?: Record<string, number>; // dimensionValueId -> amount
  consolidatedAmount?: number; // Sum of all dimension amounts
}

interface Account {
  id: string;
  accountsearchdisplaynamecopy: string;
  acctnumber: string;
  accttype: string;
  parent?: string;
  parent_account?: string;
}

// Classification rules with normal balance for sign inference - exactly matching financials-table.tsx
const classificationRules = [
  {
    name: "Income",
    abbreviation: "INC",
    netSuiteType: "Income",
    isDefault: true,
    normalBalance: "Credit",
  },
  {
    name: "Cost of Goods Sold",
    abbreviation: "COGS",
    netSuiteType: "COGS",
    isDefault: true,
    normalBalance: "Debit",
  },
  {
    name: "COGS Depreciation",
    abbreviation: "CDEP",
    netSuiteType: "Cost of Goods Sold",
    isDefault: false,
    normalBalance: "Debit",
  },
  {
    name: "Operating Expenses",
    abbreviation: "OPEX",
    netSuiteType: "Expense",
    isDefault: true,
    normalBalance: "Debit",
  },
  {
    name: "General Depreciation",
    abbreviation: "EDEP",
    netSuiteType: "Expense",
    isDefault: false,
    normalBalance: "Debit",
  },
  {
    name: "Amortisation",
    abbreviation: "AMT",
    netSuiteType: "Expense",
    isDefault: false,
    normalBalance: "Debit",
  },
  {
    name: "Interest Income",
    abbreviation: "IINC",
    netSuiteType: "Other Income",
    isDefault: false,
    normalBalance: "Credit",
  },
  {
    name: "Other Income",
    abbreviation: "OINC",
    netSuiteType: "Other Income",
    isDefault: true,
    normalBalance: "Credit",
  },
  {
    name: "Interest Expenses",
    abbreviation: "IEXP",
    netSuiteType: "Other Expense",
    isDefault: false,
    normalBalance: "Debit",
  },
  {
    name: "Other Expenses",
    abbreviation: "OEXP",
    netSuiteType: "Other Expense",
    isDefault: true,
    normalBalance: "Debit",
  },
  {
    name: "Tax Expenses",
    abbreviation: "TEXP",
    netSuiteType: "Other Expense",
    isDefault: false,
    normalBalance: "Debit",
  },
];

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
    // Different styling for section totals vs main totals
    if (row.section && row.id.endsWith("-total")) {
      return "font-bold text-foreground dark:text-foreground border-t border-b border-border dark:border-border";
    }
    return "font-semibold text-foreground dark:text-foreground border-t border-b border-border dark:border-border";
  }
  if (row.isSubheader) {
    return "font-medium text-foreground dark:text-foreground";
  }
  return "text-muted-foreground dark:text-muted-foreground";
};

export default function IncomeStatementSection({
  mode = "block",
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
  showExportButtons = false,
  showHeaderButtons = true,
  title,
  description,
}: IncomeStatementSectionProps) {
  // Get financial data from context for block mode
  const contextData =
    mode === "block"
      ? useFinanceData()
      : { financialData: null, accountsData: null, isPeriodPending: null };
  const {
    financialData: contextFinancialData,
    accountsData,
    isPeriodPending,
  } = contextData;

  // Get detail level from context - read directly from columnSelections to ensure reactivity
  // If context is not available, the hook will throw and component won't render
  // This is expected behavior - components using this section should be wrapped in AnalysisFilterProvider
  const { columnSelections } = useAnalysisFilter();
  const detailLevel =
    columnSelections.incomeStatement.detailLevel || "detailed";

  // Debug: Log when detail level changes
  useEffect(() => {
    console.log(
      `[IncomeStatementSection] Detail level changed to: ${detailLevel}`,
      columnSelections.incomeStatement
    );
  }, [detailLevel, columnSelections.incomeStatement]);

  // State for expanded sections
  const [expandedSections, setExpandedSections] = useState<
    Record<string, boolean>
  >({});

  // State for export format (standalone mode only)
  const [exportFormat, setExportFormat] = useState<"csv" | "pdf">("csv");

  const toggleSection = (sectionId: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  };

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

  // Get current period data - dual mode support
  const getCurrentPeriodData = React.useMemo(() => {
    // Standalone mode: use data from props
    if (mode === "standalone") {
      if (!data?.items) return null;
      return data.items;
    }

    // Block mode: use data from context
    if (!contextFinancialData || !selectedPeriod) return null;

    // Get the data for the currently selected period
    const currentPeriodKey = getCurrentPeriodKey(selectedPeriod);
    const currentPeriodData = contextFinancialData[currentPeriodKey];

    if (!currentPeriodData || currentPeriodData.length === 0) {
      const pending = isPeriodPending?.(currentPeriodKey);
      return null;
    }

    // Extract income statement items - ensure we're preserving the original balance/amount
    return currentPeriodData.map((item) => {
      // Get account info from the item
      const accountName =
        item.account_name || item.account || "Unknown Account";
      const accountType = item.account_type || "Expense";

      // Preserve the original balance value
      const balanceValue = item.balance || item.amount;

      return {
        ...item,
        statement:
          item.statement === "income" ? "Income Statement" : item.statement,
        account_name: accountName,
        account_type: accountType,
        account_id: item.id || item.account_id,
        balance: balanceValue,
      };
    });
  }, [mode, data, contextFinancialData, selectedPeriod]);

  // Build income statement rows with calculated values
  const rows: Row[] = React.useMemo(() => {
    if (!getCurrentPeriodData) {
      return [];
    }

    // Use accounts data from props (standalone) or context (block)
    const accountsToUse = mode === "standalone" ? data?.accounts : accountsData;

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

    return buildCategorizedIncomeStatement(
      getCurrentPeriodData,
      accountsToUse || undefined,
      dimensionConfig
    );
  }, [mode, getCurrentPeriodData, accountsData, data]);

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
  const rowsToRender: Row[] =
    mode === "standalone"
      ? rows
      : savedTableData && savedTableData.length > 0
      ? savedTableData // Use saved data if it exists
      : rows; // Fall back to calculated data

  // Export functions (standalone mode only)
  const exportToCSV = () => {
    if (!rowsToRender.length) return alert("No data to export");
    const header = ["Account", "Account Type", "Amount"];
    const body = rowsToRender.map((r) => [
      r.label,
      r.accountType || "",
      r.formattedAmount || "",
    ]);
    const csvRows = [header, ...body].map((row) =>
      row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(",")
    );
    const csvContent = "\uFEFF" + csvRows.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `income-statement_${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    link.click();
  };

  const exportToPDF = () => {
    if (!rowsToRender.length) return alert("No data to export");
    const doc = new jsPDF();
    doc.text("Income Statement", 14, 15);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 22);
    autoTable(doc, {
      head: [["Account", "Account Type", "Amount"]],
      body: rowsToRender.map((r) => [
        r.label,
        r.accountType || "",
        r.formattedAmount || "",
      ]),
      startY: 30,
    });
    doc.save(`income-statement_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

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

  // Visibility logic matching financials-table.tsx, enhanced with detail level support
  const isRowVisible = (row: Row) => {
    const maxLevel = getMaxLevel(detailLevel);

    // First check detail level constraint
    // Detail level sets the maximum depth - rows deeper than maxLevel should be hidden
    // EXCEPT for section headers and totals at level 0 (which are always shown)
    if (row.level !== undefined && row.level > maxLevel) {
      // Allow section headers and totals at level 0 regardless of detail level
      // These are the main section headers that should always be visible
      if (
        (row.isSubheader || row.isTotal || row.isNetTotal) &&
        row.level === 0
      ) {
        // Continue with normal visibility check below
      } else {
        // Row exceeds detail level limit - hide it
        // Expand/collapse works within the detail level constraint
        return false;
      }
    }

    // If detailLevel is "detailed" (maxLevel is Infinity), show all rows regardless of expand/collapse
    // This gives users full visibility when they explicitly choose detailed view
    if (maxLevel === Infinity) {
      // Show all rows within the detail level (which is all rows since maxLevel is Infinity)
      // Rows are already filtered by level above, so just return true
      return true;
    }

    // For non-detailed views, apply expand/collapse logic within the detail level constraint

    // Always show main section headers and totals that are not part of collapsible sections
    if (
      (row.isSubheader || row.isTotal || row.isNetTotal) &&
      row.level === 0 &&
      !row.section
    )
      return true;

    // For section headers (collapsible), always show them
    if (row.isSubheader && row.level === 0 && row.section) return true;

    // For section totals, show them when the section is expanded AND it's a main section total
    if (
      row.isTotal &&
      row.section &&
      row.id.endsWith("-total") &&
      row.level === 1
    ) {
      return !!expandedSections[row.section];
    }

    // For nested totals within parent groups, show when parent section is expanded
    if (
      row.isTotal &&
      row.section &&
      row.id.includes("-parent-") &&
      row.id.endsWith("-total")
    ) {
      const sectionParts = row.section.split("-parent-");
      const topLevelSection = sectionParts[0];
      return (
        !!expandedSections[topLevelSection] && !!expandedSections[row.section]
      );
    }

    // For detail rows and nested headers, check if all parent sections are expanded
    if (row.section) {
      // Split the section string to handle nested sections (e.g., 'REVENUE-parent-123')
      const sectionParts = row.section.split("-parent-");
      const topLevelSection = sectionParts[0];

      // Check if the top-level section is collapsed
      if (!expandedSections[topLevelSection]) {
        return false;
      }

      // For nested items, check if their immediate parent section is expanded
      if (sectionParts.length > 1 && row.level > 1) {
        const parentSection = row.section;
        return !!expandedSections[parentSection];
      }
    }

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
    <div className={`w-full relative group ${className}`}>
      {/* Header - different for block vs standalone mode */}
      {mode === "standalone" && showExportButtons ? (
        <div className="flex justify-between items-center px-2 py-6 border-b">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">
              INCOME STATEMENT
            </h1>
            {showHeaderButtons && (
              <>
                <FeedbackButton feedbackType="feature" iconOnly={true} />
                <ColumnConfigDropdown tableType="incomeStatement" />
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
                initialValue={title || "Income Statement"}
                onSave={(val) => onContentChange?.("incomeStatementTitle", val)}
                className="text-2xl font-bold text-foreground"
                isTitle={true}
              />
            ) : (
              <div className="text-2xl font-bold text-foreground">
                {title || "Income Statement"}
              </div>
            )}
            {showHeaderButtons && (
              <>
                <FeedbackButton feedbackType="feature" iconOnly={true} />
                <ColumnConfigDropdown tableType="incomeStatement" />
              </>
            )}
          </div>
          {canEdit ? (
            <EditableContent
              loggedIn={loggedIn}
              canEdit={canEdit}
              initialValue={description || ""}
              onSave={(val) =>
                onContentChange?.("incomeStatementDescription", val)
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
        <div className="text-2xl font-bold pb-4">Income Statement</div>
      )}

      <div className="overflow-x-auto rounded-md border bg-white">
        <div className="min-w-[640px] md:min-w-max">
          <table className="w-full text-sm text-foreground dark:text-foreground">
            <thead className="sticky top-0 bg-white z-10">
              <tr className="border-t-2 border-b-2 border-border dark:border-border">
                <th className="px-2 md:px-4 py-3 text-left font-semibold text-foreground dark:text-foreground text-xs uppercase tracking-wide">
                  Account
                </th>
                {/* Show standard columns only when dimension columns are not active */}
                {!hasDimensionColumnsActive && (
                  <>
                    <th className="px-2 md:px-4 py-3 text-right font-semibold text-foreground dark:text-foreground text-xs uppercase tracking-wide">
                      Amount
                    </th>
                  </>
                )}
                {/* Show dimension columns when active */}
                {hasDimensionColumnsActive &&
                  dimensionConfig?.selectedValues?.map((item) => (
                    <th
                      key={item.id}
                      className="px-2 md:px-4 py-3 text-right font-semibold text-foreground dark:text-foreground text-xs uppercase tracking-wide"
                    >
                      {item.name}
                    </th>
                  ))}
              </tr>
            </thead>
            <tbody>
              {React.useMemo(() => {
                const filteredRows = rowsToRender.filter(isRowVisible);
                console.log(
                  `[IncomeStatementSection] Filtering: ${
                    rowsToRender.length
                  } total rows, ${
                    filteredRows.length
                  } visible rows, detailLevel: ${detailLevel}, maxLevel: ${getMaxLevel(
                    detailLevel
                  )}`
                );
                // Log sample of row levels for debugging
                if (rowsToRender.length > 0) {
                  const levelCounts = rowsToRender.reduce((acc, row) => {
                    const level = row.level ?? "undefined";
                    acc[level] = (acc[level] || 0) + 1;
                    return acc;
                  }, {} as Record<string | number, number>);
                  console.log(
                    `[IncomeStatementSection] Row level distribution:`,
                    levelCounts
                  );
                }
                return filteredRows;
              }, [rowsToRender, detailLevel, expandedSections]).map(
                (r, index) => (
                  <tr
                    key={r.id}
                    className={`
                  ${getRowStyling(r)}
                  ${index % 2 === 0 ? "" : ""}
                  hover:bg-muted/50 dark:hover:bg-muted/50 transition-colors
                `}
                  >
                    <td
                      className={`${getIndentationClass(
                        r.level
                      )} py-1.5 md:py-2 pr-2 md:pr-4`}
                    >
                      <div className="flex items-center">
                        {r.isSubheader && r.section && (
                          <button
                            onClick={() =>
                              r.section && toggleSection(r.section)
                            }
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                            }}
                            className="mr-3 inline-flex items-center text-muted-foreground dark:text-muted-foreground hover:text-foreground dark:hover:text-foreground focus:outline-none transition-colors"
                          >
                            {expandedSections[r.section || ""] ? (
                              <ChevronDownIcon className="h-3 w-3" />
                            ) : (
                              <ChevronRightIcon className="h-3 w-3" />
                            )}
                          </button>
                        )}
                        {canEdit ? (
                          <EditableContent
                            loggedIn={loggedIn}
                            canEdit={canEdit}
                            initialValue={
                              (r.label === "REVENUE"
                                ? reportData?.revenueTitle
                                : r.label === "COGS"
                                ? reportData?.cogsTitle
                                : r.label ===
                                  "GROSS PROFIT (Revenue − Cost of Goods Sold)"
                                ? reportData?.grossProfitLabel
                                : r.label === "OPEX"
                                ? reportData?.opexTitle
                                : r.label ===
                                  "OPERATING INCOME (Gross Profit − Operating Expenses)"
                                ? reportData?.operatingIncomeLabel
                                : r.label === "OTHER INCOME"
                                ? reportData?.otherIncomeTitle
                                : r.label === "OTHER EXPENSES"
                                ? reportData?.otherExpensesTitle
                                : r.label ===
                                  "INCOME BEFORE TAX (Operating Income + Other Income − Other Expenses)"
                                ? reportData?.incomeBeforeTaxLabel
                                : r.label === "TAX"
                                ? reportData?.taxTitle
                                : r.label ===
                                  "NET INCOME (Income Before Tax − Tax Expenses)"
                                ? reportData?.netIncomeLabel
                                : r.label) || r.label
                            }
                            onSave={(val: string) => {
                              if (!onContentChange) return;
                              const propertyMap: Record<string, string> = {
                                REVENUE: "revenueTitle",
                                COGS: "cogsTitle",
                                "GROSS PROFIT (Revenue − Cost of Goods Sold)":
                                  "grossProfitLabel",
                                OPEX: "opexTitle",
                                "OPERATING INCOME (Gross Profit − Operating Expenses)":
                                  "operatingIncomeLabel",
                                "OTHER INCOME": "otherIncomeTitle",
                                "OTHER EXPENSES": "otherExpensesTitle",
                                "INCOME BEFORE TAX (Operating Income + Other Income − Other Expenses)":
                                  "incomeBeforeTaxLabel",
                                TAX: "taxTitle",
                                "NET INCOME (Income Before Tax − Tax Expenses)":
                                  "netIncomeLabel",
                              };
                              const property = propertyMap[
                                r.label
                              ] as keyof typeof defaultReportData;
                              if (property) {
                                onContentChange(property, val);
                              }
                            }}
                            className={`text-sm ${
                              r.isTotal || r.isNetTotal
                                ? "uppercase tracking-wide font-medium"
                                : ""
                            }`}
                            isTitle={true}
                          />
                        ) : (
                          <span
                            className={`text-sm ${
                              r.isTotal || r.isNetTotal
                                ? "uppercase tracking-wide font-medium"
                                : ""
                            }`}
                          >
                            {r.label}
                          </span>
                        )}
                      </div>
                    </td>
                    {/* Show standard columns only when dimension columns are not active */}
                    {!hasDimensionColumnsActive && (
                      <>
                        <td className="px-2 md:px-4 py-1.5 md:py-2 text-right font-mono text-sm">
                          <span
                            className={
                              r.isTotal || r.isNetTotal ? "font-semibold" : ""
                            }
                          >
                            {/* Show amount for section headers only when collapsed, or always for other rows */}
                            {r.isSubheader && r.section
                              ? !expandedSections[r.section]
                                ? r.formattedAmount || ""
                                : ""
                              : r.formattedAmount || ""}
                          </span>
                        </td>
                      </>
                    )}
                    {/* Show dimension columns when active */}
                    {hasDimensionColumnsActive &&
                      dimensionConfig?.selectedValues?.map((item) => (
                        <td
                          key={item.id}
                          className="px-2 md:px-4 py-1.5 md:py-2 text-right font-mono text-sm"
                        >
                          <span
                            className={
                              r.isTotal || r.isNetTotal ? "font-semibold" : ""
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
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// Build categorized income statement - extracted from financials-table.tsx
function buildCategorizedIncomeStatement(
  items: any[],
  accounts?: any[],
  dimensionConfig?: {
    dimensionType:
      | "accounts"
      | "classes"
      | "departments"
      | "locations"
      | "subsidiaries"
      | null;
    selectedValues: { id: string; name: string }[];
  }
): Row[] {
  // Create a map of account names to their parent account info when accounts data is available
  const accountParentMap: Record<string, any> = {};
  const accountNameMap: Record<string, any> = {};

  if (accounts && accounts.length) {
    // Build the mapping of account names to parent account info
    accounts.forEach((account) => {
      const name = account.accountsearchdisplaynamecopy || "";
      const accountNumber = account.acctnumber || "";

      // Store by name for easier lookup
      if (name) {
        accountNameMap[name.toLowerCase()] = {
          id: account.id,
          name: name,
          parent: account.parent || null,
          parentName: account.parent_account || "",
          accountNumber: accountNumber,
          accountType: account.accttype || "",
        };
      }

      // Also store by ID for completeness
      if (account.id) {
        accountParentMap[account.id] = {
          id: account.id,
          name: name,
          parent: account.parent || null,
          parentName: account.parent_account || "",
          accountNumber: accountNumber,
          accountType: account.accttype || "",
        };
      }
    });
  }

  // Classify and compute signed values
  const enriched = items
    .filter((i) => i.statement === "Income Statement")
    .map((i) => {
      const ruleCandidates = classificationRules.filter(
        (r) => r.netSuiteType === i.account_type
      );
      let rule = ruleCandidates.find(
        (r) =>
          !r.isDefault &&
          i.account_name.toLowerCase().includes(r.name.toLowerCase())
      );
      if (!rule) rule = ruleCandidates.find((r) => r.isDefault);
      if (!rule) return null;

      const raw = parseFloat(i.balance) || 0;
      const value = rule.normalBalance === "Credit" ? -raw : raw;

      // Try to find parent account info using the account name
      let parentInfo = null;
      let matchedName = null;

      if (i.account_name) {
        const name = i.account_name.toLowerCase();

        // First try exact name match
        if (accountNameMap[name]) {
          parentInfo = accountNameMap[name];
          matchedName = name;
        } else {
          // Try to find partial matches
          const potentialMatches = Object.keys(accountNameMap).filter(
            (key) => name.includes(key) || key.includes(name)
          );

          if (potentialMatches.length > 0) {
            // Sort by length of match (longer matches are likely more specific)
            potentialMatches.sort((a, b) => b.length - a.length);
            matchedName = potentialMatches[0];
            parentInfo = accountNameMap[matchedName];
          }
        }
      }

      return {
        ...i,
        classCode: rule.abbreviation,
        signedValue: value,
        parentInfo,
        matchedName,
      };
    })
    .filter(Boolean) as Array<any>;

  // Group by parent account if we have parent info
  const groupedByParent: Record<string, any[]> = {};

  // Group by parent when we have matches
  enriched.forEach((item) => {
    if (item.parentInfo && item.parentInfo.parent) {
      const parentId = item.parentInfo.parent;
      if (!groupedByParent[parentId]) {
        groupedByParent[parentId] = [];
      }
      groupedByParent[parentId].push(item);
    }
  });

  const sum = (codes: string[]) =>
    enriched
      .filter((i) => codes.includes(i.classCode))
      .reduce((acc, i) => acc + i.signedValue, 0);

  // Section codes
  const sectionMap: Record<string, string[]> = {
    REVENUE: ["INC"],
    COGS: ["COGS", "CDEP"],
    OPEX: ["OPEX", "EDEP", "AMT"],
    OTHER_INCOME: ["IINC", "OINC"],
    OTHER_EXPENSES: ["IEXP", "OEXP"],
    TAX: ["TEXP"],
  };

  const revenueTotal = sum(sectionMap.REVENUE);
  const cogsTotal = sum(sectionMap.COGS);
  const grossProfit = revenueTotal - cogsTotal;
  const opexTotal = sum(sectionMap.OPEX);
  const operatingIncome = grossProfit - opexTotal;
  const otherIncomeTotal = sum(sectionMap.OTHER_INCOME);
  const otherExpensesTotal = sum(sectionMap.OTHER_EXPENSES);
  const incomeBeforeTax =
    operatingIncome + otherIncomeTotal - otherExpensesTotal;
  const taxTotal = sum(sectionMap.TAX);
  const netIncome = incomeBeforeTax - taxTotal;

  const rows: Row[] = [];

  const addSection = (title: string, codes: string[], total: number) => {
    // Calculate unique account types for this section
    const sectionItems = enriched.filter((i) => codes.includes(i.classCode));
    const uniqueTypes = new Set(sectionItems.map((i) => i.account_type)).size;

    // Add section header first
    rows.push({
      id: title,
      label: title.replace(/_/g, " "),
      isSubheader: true,
      level: 0,
      section: title,
      amount: total,
      formattedAmount: formatCurrency(total, "USD"), // Add total for when collapsed
    });

    // Then add all the detail rows
    const sectionDimTotals: Record<string, number> = {};
    codes.forEach((code) => {
      const itemsForCode = enriched.filter((i) => i.classCode === code);

      if (itemsForCode.length > 0) {
        // Create a map to track parent totals
        const parentTotals: Record<string, number> = {};
        const itemsWithoutParent: any[] = [];

        // First pass: calculate parent totals and identify orphan items
        itemsForCode.forEach((item) => {
          if (item.parentInfo && item.parentInfo.parent) {
            const parentId = item.parentInfo.parent;
            if (!parentTotals[parentId]) {
              parentTotals[parentId] = 0;
            }
            parentTotals[parentId] += item.signedValue;
          } else {
            itemsWithoutParent.push(item);
          }
        });

        // Add parent account rows first
        Object.entries(parentTotals).forEach(
          ([parentId, totalValue], parentIdx) => {
            const parentAccount = accountParentMap[parentId];
            const parentSectionId = `${title}-parent-${parentId}`;

            // Add children accounts (DE-DUPED by account)
            const childItems = (groupedByParent[parentId] || []).filter(
              (i) => i.classCode === code
            );

            // Calculate unique account types for this parent group
            const parentUniqueTypes = new Set(
              childItems.map((i) => i.account_type)
            ).size;

            // Add parent account as a subheader (collapsible)
            rows.push({
              id: `${title}-${code}-parent-${parentIdx}`,
              label: parentAccount?.name || `Account Group ${parentIdx + 1}`,
              amount: totalValue,
              formattedAmount: formatCurrency(totalValue, "USD"),
              isSubheader: true,
              level: 1,
              section: parentSectionId,
            });
            const childByAccount: Record<
              string,
              { name: string; type: string; total: number }
            > = {};
            childItems.forEach((item) => {
              const key = (
                item.account_id ||
                item.accountId ||
                item.account_name ||
                ""
              )
                .toString()
                .toLowerCase();
              const label = item.account_name;
              const accType = item.account_type;
              if (!childByAccount[key]) {
                childByAccount[key] = { name: label, type: accType, total: 0 };
              }
              childByAccount[key].total += item.signedValue;
            });

            const parentDimTotals: Record<string, number> = {};
            Object.entries(childByAccount).forEach(([accKey, info]) => {
              const dimensionAmounts = dimensionConfig
                ? calculateDimensionAmounts(
                    enriched,
                    dimensionConfig,
                    info.name
                  )
                : ({} as Record<string, number>);

              // accumulate for parent total row
              Object.entries(dimensionAmounts).forEach(([k, v]) => {
                parentDimTotals[k] = (parentDimTotals[k] || 0) + (v || 0);
                sectionDimTotals[k] = (sectionDimTotals[k] || 0) + (v || 0);
              });

              rows.push({
                id: `${title}-${code}-parent-${parentId}-child-${accKey}`,
                label: info.name,
                amount: info.total,
                formattedAmount: formatCurrency(info.total, "USD"),
                level: 2,
                section: parentSectionId,
                dimensionAmounts,
              });
            });

            // Add or update parent subheader row to include dimension totals
            const parentHeaderId = `${title}-${code}-parent-${parentIdx}`;
            const parentHeaderIndex = rows.findIndex(
              (r) => r.id === parentHeaderId
            );

            if (parentHeaderIndex >= 0) {
              rows[parentHeaderIndex] = {
                ...(rows[parentHeaderIndex] as any),
                dimensionAmounts: parentDimTotals,
              } as Row;
            } else {
              rows.push({
                id: parentHeaderId,
                label: parentAccount?.name || `Account Group ${parentIdx + 1}`,
                amount: totalValue,
                formattedAmount: formatCurrency(totalValue, "USD"),
                isSubheader: true,
                level: 1,
                section: parentSectionId,
                dimensionAmounts: parentDimTotals,
              });
            }

            // Add parent account total
            rows.push({
              id: `${title}-${code}-parent-${parentId}-total`,
              label: `TOTAL ${
                parentAccount?.name || `Account Group ${parentIdx + 1}`
              }`,
              amount: totalValue,
              formattedAmount: formatCurrency(totalValue, "USD"),
              isTotal: true,
              level: 2,
              section: parentSectionId,
              dimensionAmounts: parentDimTotals,
            });
          }
        );

        // Add items without parent (DE-DUPED by account)
        const orphanByAccount: Record<
          string,
          { name: string; type: string; total: number }
        > = {};
        itemsWithoutParent.forEach((i) => {
          const key = (i.account_id || i.accountId || i.account_name || "")
            .toString()
            .toLowerCase();
          const label = i.account_name;
          const accType = i.account_type;
          if (!orphanByAccount[key]) {
            orphanByAccount[key] = { name: label, type: accType, total: 0 };
          }
          orphanByAccount[key].total += i.signedValue;
        });

        Object.entries(orphanByAccount).forEach(([accKey, info]) => {
          const dimensionAmounts = dimensionConfig
            ? calculateDimensionAmounts(enriched, dimensionConfig, info.name)
            : ({} as Record<string, number>);

          // accumulate for section total row
          Object.entries(dimensionAmounts).forEach(([k, v]) => {
            sectionDimTotals[k] = (sectionDimTotals[k] || 0) + (v || 0);
          });

          rows.push({
            id: `${title}-${code}-noparent-${accKey}`,
            label: info.name,
            amount: info.total,
            formattedAmount: formatCurrency(info.total, "USD"),
            level: 1,
            section: title,
            dimensionAmounts,
          });
        });
      } else {
        const rule = classificationRules.find((r) => r.abbreviation === code);
        rows.push({
          id: `${title}-${code}`,
          label: rule?.name ?? code,
          amount: 0,
          formattedAmount: formatCurrency(0, "USD"),
          level: 1,
          section: title,
        });
      }
    });

    // Add the section total row last with proper spacing (include dimension totals)
    rows.push({
      id: `${title}-total`,
      label: `TOTAL ${title.replace(/_/g, " ")}`,
      amount: total,
      formattedAmount: formatCurrency(total, "USD"),
      isTotal: true,
      level: 1,
      section: title,
      dimensionAmounts: sectionDimTotals,
    });

    // Update the section header row with dimension totals and consolidated amount
    const headerIdx = rows.findIndex((r) => r.id === title);
    if (headerIdx >= 0) {
      rows[headerIdx] = {
        ...(rows[headerIdx] as any),
        dimensionAmounts: sectionDimTotals,
      } as Row;
    }
  };

  // Build in sequence with clean labels
  addSection("REVENUE", sectionMap.REVENUE, revenueTotal);
  addSection("COGS", sectionMap.COGS, cogsTotal);

  rows.push({
    id: "gross-profit",
    label: "GROSS PROFIT",
    amount: grossProfit,
    formattedAmount: formatCurrency(grossProfit, "USD"),
    isTotal: true,
    level: 0,
  });
  addSection("OPEX", sectionMap.OPEX, opexTotal);

  rows.push({
    id: "operating-income",
    label: "OPERATING INCOME",
    amount: operatingIncome,
    formattedAmount: formatCurrency(operatingIncome, "USD"),
    isTotal: true,
    level: 0,
  });
  addSection("OTHER_INCOME", sectionMap.OTHER_INCOME, otherIncomeTotal);
  addSection("OTHER_EXPENSES", sectionMap.OTHER_EXPENSES, otherExpensesTotal);

  rows.push({
    id: "income-before-tax",
    label: "INCOME BEFORE TAX",
    amount: incomeBeforeTax,
    formattedAmount: formatCurrency(incomeBeforeTax, "USD"),
    isTotal: true,
    level: 0,
  });
  addSection("TAX", sectionMap.TAX, taxTotal);

  rows.push({
    id: "net-income",
    label: "NET INCOME",
    amount: netIncome,
    formattedAmount: formatCurrency(netIncome, "USD"),
    isNetTotal: true,
    level: 0,
  });

  // Calculate dimension amounts for calculated totals by aggregating from section totals
  if (dimensionConfig && hasDimensionColumns(dimensionConfig)) {
    // Helper to get dimension amounts from a section total row
    const getSectionDimensionAmounts = (
      sectionTitle: string
    ): Record<string, number> => {
      const sectionTotalRow = rows.find(
        (r) => r.id === `${sectionTitle}-total`
      );
      return sectionTotalRow?.dimensionAmounts || {};
    };

    // Helper to subtract dimension amounts (for expenses)
    const subtractDimensionAmounts = (
      base: Record<string, number>,
      subtract: Record<string, number>
    ): Record<string, number> => {
      const result: Record<string, number> = {};
      const allKeys = new Set([...Object.keys(base), ...Object.keys(subtract)]);
      allKeys.forEach((key) => {
        result[key] = (base[key] || 0) - (subtract[key] || 0);
      });
      return result;
    };

    // Helper to add dimension amounts
    const addDimensionAmounts = (
      base: Record<string, number>,
      add: Record<string, number>
    ): Record<string, number> => {
      const result: Record<string, number> = {};
      const allKeys = new Set([...Object.keys(base), ...Object.keys(add)]);
      allKeys.forEach((key) => {
        result[key] = (base[key] || 0) + (add[key] || 0);
      });
      return result;
    };

    // Calculate GROSS PROFIT = REVENUE - COGS
    const revenueDims = getSectionDimensionAmounts("REVENUE");
    const cogsDims = getSectionDimensionAmounts("COGS");
    const grossProfitDims = subtractDimensionAmounts(revenueDims, cogsDims);
    const grossProfitIdx = rows.findIndex((r) => r.id === "gross-profit");
    if (grossProfitIdx >= 0) {
      rows[grossProfitIdx] = {
        ...rows[grossProfitIdx],
        dimensionAmounts: grossProfitDims,
      } as Row;
    }

    // Calculate OPERATING INCOME = GROSS PROFIT - OPEX
    const opexDims = getSectionDimensionAmounts("OPEX");
    const operatingIncomeDims = subtractDimensionAmounts(
      grossProfitDims,
      opexDims
    );
    const operatingIncomeIdx = rows.findIndex(
      (r) => r.id === "operating-income"
    );
    if (operatingIncomeIdx >= 0) {
      rows[operatingIncomeIdx] = {
        ...rows[operatingIncomeIdx],
        dimensionAmounts: operatingIncomeDims,
      } as Row;
    }

    // Calculate INCOME BEFORE TAX = OPERATING INCOME + OTHER_INCOME - OTHER_EXPENSES
    const otherIncomeDims = getSectionDimensionAmounts("OTHER_INCOME");
    const otherExpensesDims = getSectionDimensionAmounts("OTHER_EXPENSES");
    const incomeBeforeTaxDims = subtractDimensionAmounts(
      addDimensionAmounts(operatingIncomeDims, otherIncomeDims),
      otherExpensesDims
    );
    const incomeBeforeTaxIdx = rows.findIndex(
      (r) => r.id === "income-before-tax"
    );
    if (incomeBeforeTaxIdx >= 0) {
      rows[incomeBeforeTaxIdx] = {
        ...rows[incomeBeforeTaxIdx],
        dimensionAmounts: incomeBeforeTaxDims,
      } as Row;
    }

    // Calculate NET INCOME = INCOME BEFORE TAX - TAX
    const taxDims = getSectionDimensionAmounts("TAX");
    const netIncomeDims = subtractDimensionAmounts(
      incomeBeforeTaxDims,
      taxDims
    );
    const netIncomeIdx = rows.findIndex((r) => r.id === "net-income");
    if (netIncomeIdx >= 0) {
      rows[netIncomeIdx] = {
        ...rows[netIncomeIdx],
        dimensionAmounts: netIncomeDims,
      } as Row;
    }
  }

  return rows;
}
