import React, { useState, useEffect } from "react";
import { defaultReportData } from "../../constants/reportTemplate";
import {
  type FinancialData,
  type SelectedPeriod,
} from "../../utils/financialDataService";
import { formatCurrency, cn } from "@/lib/utils";
import { ChevronDownIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import EditableContent from "../EditableContent";
import EditableCard from "../EditableCard";
import { useFinanceData } from "../../contexts/FinanceDataContext";
import {
  calculateDimensionAmounts,
  hasDimensionColumns,
  type DimensionColumnConfig,
} from "@/app/utils/financialColumnAggregator";
import {
  aggregateFinancialData,
  convertPeriodToAggregatedFormat,
  getAggregatedPeriodKeys,
  parseComparisonPeriod,
  formatPeriodDisplay,
  convertComparativeToPeriodKey,
} from "../../utils/topAccountsUtils";

interface IncomeStatementSectionProps {
  canEdit?: boolean;
  loggedIn?: boolean;
  reportData: typeof defaultReportData;
  onContentChange: (
    field: keyof typeof defaultReportData,
    value: string
  ) => void;
  selectedPeriod: SelectedPeriod;
  basePeriodKey?: string | null; // Optional base period key (overrides selectedPeriod)
  onDataUpdate?: (tableData: any[]) => void;
  savedTableData?: any[];
  comparisonPeriodKey?: string | null;
  aggregationMode?: "month" | "quarter" | "year";
  hideDefaultTitles?: boolean;
  financialsTitle?: string;
  onFinancialsTitleChange?: (value: string) => void;
  selectedColor?: string; // Background color for the date column
  selectedComparatives?: string[]; // Array of comparative selections like ["actuals-Last year", "budget-YTD"]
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
  // Comparison period data
  comparisonAmount?: number;
  comparisonFormattedAmount?: string;
  changeAmount?: number;
  changeFormattedAmount?: string;
  changePercent?: number;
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
  canEdit,
  loggedIn = true,
  reportData,
  onContentChange,
  selectedPeriod,
  basePeriodKey,
  onDataUpdate,
  savedTableData,
  comparisonPeriodKey,
  aggregationMode = "month",
  hideDefaultTitles = false,
  financialsTitle,
  onFinancialsTitleChange,
  selectedColor,
  selectedComparatives = [],
}: IncomeStatementSectionProps) {
  // Debug: Log selectedColor and selectedComparatives to verify they're being passed
  React.useEffect(() => {
    console.log("🎨 IncomeStatementSection - selectedColor received:", selectedColor, "Type:", typeof selectedColor);
    console.log("🎨 IncomeStatementSection - Will apply style:", selectedColor ? { backgroundColor: selectedColor } : "No color");
    if (selectedColor) {
      console.log("🎨 IncomeStatementSection - Color will be applied to amount column with value:", selectedColor);
    }
    console.log("📊 IncomeStatementSection - selectedComparatives received:", selectedComparatives, "Length:", selectedComparatives?.length || 0);
  }, [selectedColor, selectedComparatives]);
  
  // Create style object for amount column cells
  const amountColumnStyle = React.useMemo(() => {
    if (selectedColor) {
      return {
        backgroundColor: selectedColor,
        color: '#000',
        background: selectedColor,
      };
    }
    return {};
  }, [selectedColor]);
  
  // Get financial data and column configuration from context
  const {
    financialData: contextFinancialData,
    accountsData,
    isPeriodPending,
    getDimensionColumns,
    getDetailLevel,
  } = useFinanceData();

  // Get column configuration - memoize to ensure reactivity
  const dimensionConfig = React.useMemo(
    () => getDimensionColumns("incomeStatement"),
    [getDimensionColumns]
  );
  console.log("IncomeStatementSection dimensionConfig:", dimensionConfig);
  console.log(
    "IncomeStatementSection hasDimensionColumns:",
    hasDimensionColumns(dimensionConfig)
  );

  // State for expanded sections - simplified to match financials-table.tsx
  const [expandedSections, setExpandedSections] = useState<
    Record<string, boolean>
  >({});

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

  // Calculate current period key based on aggregation mode
  const currentPeriodKey = React.useMemo(() => {
    if (!contextFinancialData) return null;

    // Use basePeriodKey if provided (from block), otherwise convert selectedPeriod
    const basePeriod = basePeriodKey || getCurrentPeriodKey(selectedPeriod);

    if (aggregationMode === "month") {
      return basePeriod;
    }

    // For quarter/year modes, aggregate the data
    const aggregated = aggregateFinancialData(
      contextFinancialData,
      aggregationMode
    );
    const basePeriodKeys = Object.keys(contextFinancialData)
      .filter((k) => /-\d{4}$/.test(k))
      .sort((a, b) => {
        const months = [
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
          return new Date(parseInt(y), months.indexOf(m.toLowerCase()));
        };
        return toDate(a).getTime() - toDate(b).getTime();
      });

    const periodKeys = getAggregatedPeriodKeys(basePeriodKeys, aggregationMode);
    const converted = convertPeriodToAggregatedFormat(
      basePeriod,
      aggregationMode
    );

    return converted && periodKeys.includes(converted)
      ? converted
      : periodKeys[periodKeys.length - 1];
  }, [contextFinancialData, selectedPeriod, basePeriodKey, aggregationMode]);

  // Calculate comparison period key
  const resolvedComparisonPeriodKey = React.useMemo(() => {
    if (!comparisonPeriodKey || !currentPeriodKey || !contextFinancialData)
      return null;

    const basePeriodKeys = Object.keys(contextFinancialData)
      .filter((k) => /-\d{4}$/.test(k))
      .sort((a, b) => {
        const months = [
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
          return new Date(parseInt(y), months.indexOf(m.toLowerCase()));
        };
        return toDate(a).getTime() - toDate(b).getTime();
      });

    const periodKeys = getAggregatedPeriodKeys(basePeriodKeys, aggregationMode);

    return parseComparisonPeriod(
      comparisonPeriodKey,
      currentPeriodKey,
      periodKeys,
      aggregationMode
    );
  }, [
    comparisonPeriodKey,
    currentPeriodKey,
    contextFinancialData,
    aggregationMode,
  ]);

  // Get aggregated financial data
  const aggregatedFinancialData = React.useMemo(() => {
    if (!contextFinancialData) return null;
    if (aggregationMode === "month") return contextFinancialData;
    return aggregateFinancialData(contextFinancialData, aggregationMode);
  }, [contextFinancialData, aggregationMode]);

  // Convert selectedComparatives to period keys and labels
  const comparativeColumns = React.useMemo(() => {
    if (!selectedComparatives || selectedComparatives.length === 0 || !currentPeriodKey || !contextFinancialData) {
      console.log("📊 comparativeColumns: Returning empty - selectedComparatives:", selectedComparatives, "currentPeriodKey:", currentPeriodKey, "contextFinancialData:", !!contextFinancialData);
      return [];
    }

    console.log("📊 comparativeColumns: Processing", selectedComparatives.length, "comparatives:", selectedComparatives);

    const basePeriodKeys = Object.keys(contextFinancialData)
      .filter((k) => /-\d{4}$/.test(k))
      .sort((a, b) => {
        const months = [
          "january", "february", "march", "april", "may", "june",
          "july", "august", "september", "october", "november", "december",
        ];
        const toDate = (key: string) => {
          const [m, y] = key.split("-");
          return new Date(parseInt(y), months.indexOf(m.toLowerCase()));
        };
        return toDate(a).getTime() - toDate(b).getTime();
      });

    const periodKeys = getAggregatedPeriodKeys(basePeriodKeys, aggregationMode);

    const columns = selectedComparatives
      .map((comparativeKey) => {
        const result = convertComparativeToPeriodKey(
          comparativeKey,
          currentPeriodKey,
          periodKeys,
          aggregationMode
        );
        if (result && result.periodKey) {
          console.log("📊 comparativeColumns: Mapped", comparativeKey, "to", result.periodKey, "with label", result.label);
          return {
            key: comparativeKey,
            periodKey: result.periodKey,
            label: result.label,
          };
        }
        console.log("📊 comparativeColumns: Failed to map", comparativeKey, "result:", result);
        return null;
      })
      .filter((col): col is { key: string; periodKey: string; label: string } => col !== null);
    
    console.log("📊 comparativeColumns: Final columns:", columns);
    return columns;
  }, [selectedComparatives, currentPeriodKey, contextFinancialData, aggregationMode]);

  // Get comparison period data for each comparative column
  const getComparativeData = React.useMemo(() => {
    if (!aggregatedFinancialData || comparativeColumns.length === 0) {
      console.log("📊 getComparativeData: Returning empty - aggregatedFinancialData:", !!aggregatedFinancialData, "comparativeColumns.length:", comparativeColumns.length);
      return {};
    }

    const dataMap: Record<string, any[]> = {};

    console.log("📊 getComparativeData: Processing", comparativeColumns.length, "columns");
    comparativeColumns.forEach((col) => {
      console.log("📊 getComparativeData: Looking for periodKey:", col.periodKey, "for column:", col.key);
      const comparisonData = aggregatedFinancialData[col.periodKey];
      if (comparisonData && comparisonData.length > 0) {
        console.log("📊 getComparativeData: Found data for", col.key, "-", comparisonData.length, "items");
        dataMap[col.key] = comparisonData.map((item: any) => {
          const accountName =
            item.account_name || item.account || "Unknown Account";
          const accountType = item.account_type || "Expense";
          const balanceValue = item.balance || item.amount;
          const numericBalance =
            typeof balanceValue === "string"
              ? parseFloat(balanceValue) || 0
              : balanceValue || 0;

          return {
            ...item,
            statement:
              item.statement === "income" ? "Income Statement" : item.statement,
            account_name: accountName,
            account_type: accountType,
            account_id: item.id || item.account_id,
            balance: numericBalance,
            amount: numericBalance,
          };
        });
      } else {
        console.log("📊 getComparativeData: No data found for", col.key, "periodKey:", col.periodKey);
      }
    });

    console.log("📊 getComparativeData: Final dataMap keys:", Object.keys(dataMap));
    return dataMap;
  }, [aggregatedFinancialData, comparativeColumns]);

  // Get comparison period data (for backward compatibility with single comparison)
  const getComparisonPeriodData = React.useMemo(() => {
    if (!resolvedComparisonPeriodKey || !aggregatedFinancialData) return null;

    const comparisonData = aggregatedFinancialData[resolvedComparisonPeriodKey];

    if (!comparisonData || comparisonData.length === 0) {
      return null;
    }

    return comparisonData.map((item: any) => {
      const accountName =
        item.account_name || item.account || "Unknown Account";
      const accountType = item.account_type || "Expense";
      const balanceValue = item.balance || item.amount;
      const numericBalance =
        typeof balanceValue === "string"
          ? parseFloat(balanceValue) || 0
          : balanceValue || 0;

      return {
        ...item,
        statement:
          item.statement === "income" ? "Income Statement" : item.statement,
        account_name: accountName,
        account_type: accountType,
        account_id: item.id || item.account_id,
        balance: numericBalance,
        amount: numericBalance,
      };
    });
  }, [resolvedComparisonPeriodKey, aggregatedFinancialData]);

  // Get current period data from aggregated financial data
  const getCurrentPeriodData = React.useMemo(() => {
    if (!aggregatedFinancialData || !currentPeriodKey) return null;

    const currentPeriodData = aggregatedFinancialData[currentPeriodKey];

    if (!currentPeriodData || currentPeriodData.length === 0) {
      const pending = isPeriodPending?.(currentPeriodKey);
      console.log(
        "No data available for period:",
        currentPeriodKey,
        "pending?",
        pending
      );
      return null;
    }

    console.log(
      `Using data for period: ${currentPeriodKey} (${currentPeriodData.length} items)`
    );

    // Extract income statement items - ensure we're preserving the original balance/amount
    return currentPeriodData.map((item: any) => {
      // Get account info from the item
      const accountName =
        item.account_name || item.account || "Unknown Account";
      const accountType = item.account_type || "Expense";

      // Preserve the original balance value - convert to number if string
      const balanceValue = item.balance || item.amount;
      const numericBalance =
        typeof balanceValue === "string"
          ? parseFloat(balanceValue) || 0
          : balanceValue || 0;

      return {
        ...item,
        statement:
          item.statement === "income" ? "Income Statement" : item.statement,
        account_name: accountName,
        account_type: accountType,
        account_id: item.id || item.account_id,
        balance: numericBalance,
        amount: numericBalance,
      };
    });
  }, [aggregatedFinancialData, currentPeriodKey, isPeriodPending]);

  // Check if comparison is enabled
  const hasComparison =
    resolvedComparisonPeriodKey !== null && getComparisonPeriodData !== null;

  // Build income statement rows with calculated values - exactly matching financials-table.tsx approach
  const rows: Row[] = React.useMemo(() => {
    if (!getCurrentPeriodData) {
      return [];
    }

    const baseRows = buildCategorizedIncomeStatement(
      getCurrentPeriodData,
      accountsData || undefined,
      dimensionConfig
    );

    // If comparison is enabled, enrich rows with comparison data
    if (hasComparison && getComparisonPeriodData) {
      const comparisonRows = buildCategorizedIncomeStatement(
        getComparisonPeriodData,
        accountsData || undefined,
        dimensionConfig
      );

      // Create a map of comparison rows by id
      const comparisonMap = new Map<string, Row>();
      comparisonRows.forEach((row) => {
        comparisonMap.set(row.id, row);
      });

      // Enrich base rows with comparison data
      return baseRows.map((row) => {
        const comparisonRow = comparisonMap.get(row.id);
        if (comparisonRow) {
          const comparisonAmount = comparisonRow.amount || 0;
          const changeAmount = row.amount - comparisonAmount;
          const changePercent =
            comparisonAmount !== 0
              ? (changeAmount / Math.abs(comparisonAmount)) * 100
              : changeAmount !== 0
              ? 100
              : 0;

          return {
            ...row,
            comparisonAmount,
            comparisonFormattedAmount: formatCurrency(comparisonAmount, "USD"),
            changeAmount,
            changeFormattedAmount: formatCurrency(changeAmount, "USD"),
            changePercent,
          };
        }
        return row;
      });
    }

    // If comparative columns are enabled, enrich rows with comparative data
    if (comparativeColumns.length > 0) {
      console.log("📊 Enriching rows with comparative data for", comparativeColumns.length, "columns");
      const comparativeRowsMap: Record<string, Map<string, Row>> = {};
      
      // Build rows for each comparative column
      comparativeColumns.forEach((col) => {
        const comparativeData = getComparativeData[col.key];
        if (comparativeData && comparativeData.length > 0) {
          console.log("📊 Building rows for column", col.key, "with", comparativeData.length, "data items");
          const comparativeRows = buildCategorizedIncomeStatement(
            comparativeData,
            accountsData || undefined,
            dimensionConfig
          );
          const map = new Map<string, Row>();
          comparativeRows.forEach((row) => {
            map.set(row.id, row);
          });
          comparativeRowsMap[col.key] = map;
        } else {
          console.log("📊 No data for column", col.key, "- will show zeros");
        }
      });

      // Enrich base rows with comparative data - ensure ALL columns get data, even if empty
      return baseRows.map((row) => {
        const enrichedRow: any = { ...row };
        
        comparativeColumns.forEach((col) => {
          const comparativeMap = comparativeRowsMap[col.key];
          if (comparativeMap) {
            const comparativeRow = comparativeMap.get(row.id);
            if (comparativeRow) {
              enrichedRow[`comparative_${col.key}`] = comparativeRow.amount || 0;
              enrichedRow[`comparative_${col.key}_formatted`] = formatCurrency(comparativeRow.amount || 0, "USD");
            } else {
              enrichedRow[`comparative_${col.key}`] = 0;
              enrichedRow[`comparative_${col.key}_formatted`] = formatCurrency(0, "USD");
            }
          } else {
            // Ensure all columns have data, even if no comparative data exists
            enrichedRow[`comparative_${col.key}`] = 0;
            enrichedRow[`comparative_${col.key}_formatted`] = formatCurrency(0, "USD");
          }
        });
        
        return enrichedRow;
      });
    }

    return baseRows;
  }, [
    getCurrentPeriodData,
    accountsData,
    dimensionConfig,
    hasComparison,
    getComparisonPeriodData,
    comparativeColumns,
    getComparativeData,
  ]);

  // Capture the calculated rows and save them to the block
  // This ensures the data is persisted when the report is saved
  React.useEffect(() => {
    if (rows && rows.length > 0 && onDataUpdate) {
      console.log(
        "Income Statement: Capturing table data for persistence:",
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
        "Income Statement: Initializing block with calculated data:",
        rows.length,
        "rows"
      );
      onDataUpdate(rows);
    }
  }, [rows, savedTableData, onDataUpdate]);

  // Helper function to enrich rows with dimension amounts
  const enrichRowsWithDimensions = React.useCallback(
    (rowsToEnrich: Row[]): Row[] => {
      if (
        !hasDimensionColumns(dimensionConfig) ||
        !getCurrentPeriodData ||
        getCurrentPeriodData.length === 0
      ) {
        console.log(
          "enrichRowsWithDimensions: Skipping - no dimension config or data",
          {
            hasDimensionColumns: hasDimensionColumns(dimensionConfig),
            hasData: !!getCurrentPeriodData,
            dataLength: getCurrentPeriodData?.length || 0,
            dimensionConfig,
          }
        );
        return rowsToEnrich;
      }

      console.log("enrichRowsWithDimensions: Starting enrichment", {
        rowsToEnrich: rowsToEnrich.length,
        dimensionConfig,
        dataLength: getCurrentPeriodData.length,
        sampleData: getCurrentPeriodData.slice(0, 2),
      });

      // Initialize dimension amounts with zeros for all selected values
      const initializeDimensionAmounts = (): Record<string, number> => {
        if (!dimensionConfig || !hasDimensionColumns(dimensionConfig)) {
          return {};
        }
        return Object.fromEntries(
          dimensionConfig.selectedValues.map((dv) => [dv.name, 0])
        );
      };

      // First, calculate dimension amounts for detail rows
      let processedRows = 0;
      let skippedRows = 0;
      const rowsWithDimensions = rowsToEnrich.map((row, index) => {
        // Process detail rows (with accountType)
        if (
          row.accountType &&
          !row.isSubheader &&
          !row.isTotal &&
          !row.isNetTotal
        ) {
          processedRows++;
          const dimensionAmounts = calculateDimensionAmounts(
            getCurrentPeriodData,
            dimensionConfig,
            row.label,
            row.accountId || row.id || null
          );

          if (index < 5 || Object.keys(dimensionAmounts).length > 0) {
            console.log(
              `enrichRowsWithDimensions: Row "${row.label}" (${row.accountType})`,
              {
                dimensionAmounts,
                hasValues: Object.keys(dimensionAmounts).length > 0,
                dimensionKeys: Object.keys(dimensionAmounts),
              }
            );
          }

          return { ...row, dimensionAmounts };
        }

        // For rows without accountType, try to match by label if it's a valid account name
        if (!row.isSubheader && !row.isTotal && !row.isNetTotal && row.label) {
          processedRows++;
          const dimensionAmounts = calculateDimensionAmounts(
            getCurrentPeriodData,
            dimensionConfig,
            row.label,
            row.accountId || row.id || null
          );

          if (Object.keys(dimensionAmounts).length > 0) {
            console.log(
              `enrichRowsWithDimensions: Found dimension amounts for row "${row.label}" by label matching`,
              dimensionAmounts
            );
            return { ...row, dimensionAmounts };
          }
        }

        skippedRows++;
        if (index < 5) {
          console.log(`enrichRowsWithDimensions: Skipping row "${row.label}"`, {
            accountType: row.accountType,
            isSubheader: row.isSubheader,
            isTotal: row.isTotal,
            isNetTotal: row.isNetTotal,
          });
        }

        // Ensure all rows have dimensionAmounts initialized (even if empty)
        return {
          ...row,
          dimensionAmounts:
            row.dimensionAmounts || initializeDimensionAmounts(),
        };
      });

      console.log("enrichRowsWithDimensions: Processing summary", {
        totalRows: rowsToEnrich.length,
        processedRows,
        skippedRows,
        sampleRows: rowsToEnrich.slice(0, 10).map((r) => ({
          label: r.label,
          accountType: r.accountType,
          isSubheader: r.isSubheader,
          isTotal: r.isTotal,
          isNetTotal: r.isNetTotal,
        })),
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

      Object.entries(sectionGroups).forEach(([sectionId, sectionRows]) => {
        const sectionTotals = initializeDimensionAmounts();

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
        });

        sectionDimensionTotals[sectionId] = sectionTotals;
      });

      // Update section headers and totals with aggregated dimension amounts
      const enrichedRows = rowsWithDimensions.map((row) => {
        if (row.section && (row.isSubheader || row.isTotal)) {
          const aggregatedAmounts =
            sectionDimensionTotals[row.section] || initializeDimensionAmounts();
          return {
            ...row,
            dimensionAmounts: aggregatedAmounts,
          };
        }
        // Ensure all rows have dimensionAmounts initialized
        if (!row.dimensionAmounts && hasDimensionColumns(dimensionConfig)) {
          return {
            ...row,
            dimensionAmounts: initializeDimensionAmounts(),
          };
        }
        return row;
      });

      console.log("enrichRowsWithDimensions: Enrichment complete", {
        enrichedRows: enrichedRows.length,
        rowsWithDimensionAmounts: enrichedRows.filter(
          (r) =>
            r.dimensionAmounts && Object.keys(r.dimensionAmounts).length > 0
        ).length,
        sampleRow: enrichedRows.find(
          (r) =>
            r.dimensionAmounts && Object.keys(r.dimensionAmounts).length > 0
        ),
      });

      return enrichedRows;
    },
    [dimensionConfig, getCurrentPeriodData]
  );

  // Determine which data to render - prioritize saved data over calculated data
  // This ensures shared reports show the correct saved data
  // Enrich saved data with dimension amounts when dimension columns are active
  const rowsToRender: Row[] = React.useMemo(() => {
    console.log("rowsToRender: Calculating", {
      hasSavedData: !!savedTableData && savedTableData.length > 0,
      savedDataLength: savedTableData?.length || 0,
      hasCalculatedRows: !!rows && rows.length > 0,
      calculatedRowsLength: rows?.length || 0,
      hasDimensionConfig: hasDimensionColumns(dimensionConfig),
    });

    if (savedTableData && savedTableData.length > 0) {
      // Enrich saved data with dimension amounts if dimension columns are active
      const enriched = enrichRowsWithDimensions(savedTableData);
      console.log("rowsToRender: Using enriched saved data", {
        originalLength: savedTableData.length,
        enrichedLength: enriched.length,
      });
      return enriched;
    }
    // Fall back to calculated data (which already has dimension amounts)
    console.log("rowsToRender: Using calculated rows", {
      rowsLength: rows?.length || 0,
    });
    return rows;
  }, [savedTableData, rows, enrichRowsWithDimensions, dimensionConfig]);

  // Detail level filtering - memoize to ensure reactivity
  const detailLevel = React.useMemo(
    () => getDetailLevel("incomeStatement"),
    [getDetailLevel]
  );
  const getMaxLevel = (level: "summary" | "moderate" | "detailed") => {
    switch (level) {
      case "summary":
        return 0;
      case "moderate":
        return 1;
      case "detailed":
        return Infinity;
    }
  };

  // Visibility logic matching financials-table.tsx with detail level support
  const isRowVisible = React.useCallback(
    (row: Row) => {
      const maxLevel = getMaxLevel(detailLevel);

      // Enforce detail level depth first (allow level 0 headers/totals regardless)
      if (row.level !== undefined && row.level > maxLevel) {
        if (
          (row.isSubheader || row.isTotal || row.isNetTotal) &&
          row.level === 0
        ) {
          // continue
        } else {
          return false;
        }
      }

      // In detailed view, show all rows regardless of expand/collapse
      if (maxLevel === Infinity) {
        return true;
      }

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
    },
    [detailLevel, expandedSections]
  );

  // Helper to format date based on aggregationMode
  const getFormattedDate = (period: SelectedPeriod | null): string => {
    if (!period) return "";
    
    const monthNames = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
    ];
    
    const quarterNames: Record<number, string> = {
      1: "Q1", 2: "Q2", 3: "Q3", 4: "Q4",
    };
    
    const year = period.year || "";
    
    switch (aggregationMode) {
      case "month":
        const monthIndex = parseInt(period.month) - 1;
        if (monthIndex >= 0 && monthIndex < monthNames.length) {
          return `${monthNames[monthIndex]} ${year}`;
        }
        return year;
      case "quarter":
        return `${quarterNames[period.activeQuarter]} ${year}`;
      case "year":
        // For year mode, show "2025 (YTD)" or "2025 (YTD to Oct 2025)"
        const currentMonthIndex = parseInt(period.month) - 1;
        if (currentMonthIndex >= 0 && currentMonthIndex < monthNames.length) {
          return `${year} (YTD to ${monthNames[currentMonthIndex]} ${year})`;
        }
        return `${year} (YTD)`;
      default:
        const defaultMonthIndex = parseInt(period.month) - 1;
        if (defaultMonthIndex >= 0 && defaultMonthIndex < monthNames.length) {
          return `${monthNames[defaultMonthIndex]} ${year}`;
        }
        return year;
    }
  };

  const formattedDate = selectedPeriod ? getFormattedDate(selectedPeriod) : "";

  return (
    <div className="w-full relative group">
      {/* Header with date next to icons area - positioned below icons */}
      {formattedDate && (
        <div className="flex justify-end items-center pr-4 pt-8 pb-2 mb-2">
          <div className="text-base font-bold text-foreground dark:text-foreground">
            {formattedDate}
          </div>
        </div>
      )}
      {/* Custom financials title - appears above the default title, editable on canvas */}
      <div className="mb-2">
        <EditableContent
          initialValue={financialsTitle || ""}
          onSave={(value) => {
            if (onFinancialsTitleChange) {
              onFinancialsTitleChange(value);
            }
          }}
          className="text-2xl font-bold text-foreground dark:text-foreground"
          isTitle={true}
          loggedIn={loggedIn}
          canEdit={canEdit}
          showEditButton={!!financialsTitle}
        />
      </div>
      <EditableCard
        canEdit={canEdit}
        loggedIn={loggedIn}
        title={
          hideDefaultTitles
            ? ""
            : reportData.incomeStatementTitle || "Income Statement"
        }
        description={
          reportData.incomeStatementDescription ||
          "This income statement shows revenue, expenses, and net income for the reporting period."
        }
        onTitleChange={(value) =>
          onContentChange("incomeStatementTitle", value)
        }
        onDescriptionChange={(value) =>
          onContentChange("incomeStatementDescription", value)
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-foreground dark:text-foreground">
            <thead>
              <tr className="border-t-2 border-b-2 border-border dark:border-border">
                <th className="px-4 py-3 text-left font-semibold text-foreground dark:text-foreground text-xs uppercase tracking-wide">
                  Account
                </th>
                {hasComparison ? (
                  <>
                    <th 
                      className="px-4 py-3 text-right font-semibold text-foreground dark:text-foreground text-xs uppercase tracking-wide"
                      style={amountColumnStyle}
                    >
                      {currentPeriodKey
                        ? formatPeriodDisplay(currentPeriodKey)
                        : "Current Period"}
                    </th>
                    <th className="px-4 py-3 text-right font-semibold text-foreground dark:text-foreground text-xs uppercase tracking-wide">
                      {resolvedComparisonPeriodKey
                        ? formatPeriodDisplay(resolvedComparisonPeriodKey)
                        : "Previous Period"}
                    </th>
                    <th className="px-4 py-3 text-right font-semibold text-foreground dark:text-foreground text-xs uppercase tracking-wide">
                      Change
                    </th>
                  </>
                ) : (
                  <>
                    <th 
                      className="px-4 py-3 text-right font-semibold text-foreground dark:text-foreground text-xs uppercase tracking-wide"
                      style={amountColumnStyle}
                    >
                      Amount
                    </th>
                    {/* Comparative columns - show when selectedComparatives is not empty */}
                    {comparativeColumns.map((col) => (
                      <th
                        key={col.key}
                        className="px-4 py-3 text-right font-semibold text-foreground dark:text-foreground text-xs uppercase tracking-wide"
                      >
                        {col.label}
                      </th>
                    ))}
                    {/* Dynamic dimension columns - only show when comparison is NOT enabled and no comparatives */}
                    {!comparativeColumns.length && hasDimensionColumns(dimensionConfig) &&
                      dimensionConfig.selectedValues.map((dimValue) => (
                        <th
                          key={dimValue.id}
                          className="px-4 py-3 text-right font-semibold text-foreground dark:text-foreground text-xs uppercase tracking-wide"
                        >
                          {dimValue.name}
                        </th>
                      ))}
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {rowsToRender.filter(isRowVisible).map((r, index) => (
                <tr
                  key={r.id}
                  className={`
                  ${getRowStyling(r)}
                  ${index % 2 === 0 ? "" : ""}
                  transition-colors
                `}
                >
                  <td className={`${getIndentationClass(r.level)} py-2 pr-4`}>
                    <div className="flex items-center">
                      {r.isSubheader && r.section && (
                        <button
                          onClick={() => r.section && toggleSection(r.section)}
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
                      <EditableContent
                        loggedIn={loggedIn}
                        canEdit={canEdit}
                        initialValue={
                          r.label === "REVENUE"
                            ? reportData.revenueTitle
                            : r.label === "COGS"
                            ? reportData.cogsTitle
                            : r.label ===
                              "GROSS PROFIT (Revenue − Cost of Goods Sold)"
                            ? reportData.grossProfitLabel
                            : r.label === "OPEX"
                            ? reportData.opexTitle
                            : r.label ===
                              "OPERATING INCOME (Gross Profit − Operating Expenses)"
                            ? reportData.operatingIncomeLabel
                            : r.label === "OTHER INCOME"
                            ? reportData.otherIncomeTitle
                            : r.label === "OTHER EXPENSES"
                            ? reportData.otherExpensesTitle
                            : r.label ===
                              "INCOME BEFORE TAX (Operating Income + Other Income − Other Expenses)"
                            ? reportData.incomeBeforeTaxLabel
                            : r.label === "TAX"
                            ? reportData.taxTitle
                            : r.label ===
                              "NET INCOME (Income Before Tax − Tax Expenses)"
                            ? reportData.netIncomeLabel
                            : r.label
                        }
                        onSave={(val: string) => {
                          const propertyMap: Record<
                            string,
                            keyof typeof reportData
                          > = {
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
                          const property = propertyMap[r.label];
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
                    </div>
                  </td>
                  {hasComparison ? (
                    <>
                      <td 
                        className="px-4 py-2 text-right font-mono text-sm"
                        style={amountColumnStyle}
                      >
                        <span
                          className={
                            r.isTotal || r.isNetTotal ? "font-semibold" : ""
                          }
                        >
                          {r.isSubheader && r.section
                            ? !expandedSections[r.section]
                              ? r.formattedAmount || ""
                              : ""
                            : r.formattedAmount || ""}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-right font-mono text-sm">
                        <span
                          className={
                            r.isTotal || r.isNetTotal ? "font-semibold" : ""
                          }
                        >
                          {r.isSubheader && r.section
                            ? !expandedSections[r.section]
                              ? r.comparisonFormattedAmount || ""
                              : ""
                            : r.comparisonFormattedAmount || ""}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-right font-mono text-sm">
                        <span
                          className={cn(
                            r.isTotal || r.isNetTotal ? "font-semibold" : "",
                            r.changeAmount !== undefined && r.changeAmount > 0
                              ? "text-emerald-600"
                              : r.changeAmount !== undefined &&
                                r.changeAmount < 0
                              ? "text-rose-600"
                              : ""
                          )}
                        >
                          {r.isSubheader && r.section
                            ? !expandedSections[r.section]
                              ? r.changeFormattedAmount || ""
                              : ""
                            : r.changeFormattedAmount || ""}
                        </span>
                      </td>
                    </>
                  ) : (
                    <td 
                      className="px-4 py-2 text-right font-mono text-sm"
                      style={amountColumnStyle}
                    >
                      <span
                        className={
                          r.isTotal || r.isNetTotal ? "font-semibold" : ""
                        }
                      >
                        {r.isSubheader && r.section
                          ? !expandedSections[r.section]
                            ? r.formattedAmount || ""
                            : ""
                          : r.formattedAmount || ""}
                      </span>
                    </td>
                  )}
                  {/* Comparative columns - show when selectedComparatives is not empty */}
                  {comparativeColumns.length > 0 && comparativeColumns.map((col) => {
                    const comparativeAmount = (r as any)[`comparative_${col.key}`] || 0;
                    const comparativeFormatted = (r as any)[`comparative_${col.key}_formatted`] || formatCurrency(0, "USD");
                    return (
                      <td
                        key={col.key}
                        className="px-4 py-2 text-right font-mono text-sm"
                      >
                        <span
                          className={
                            r.isTotal || r.isNetTotal ? "font-semibold" : ""
                          }
                        >
                          {r.isSubheader && r.section
                            ? !expandedSections[r.section]
                              ? comparativeFormatted
                              : ""
                            : comparativeFormatted}
                        </span>
                      </td>
                    );
                  })}
                  {/* Dynamic dimension columns - only show when comparison is NOT enabled and no comparatives */}
                  {!hasComparison &&
                    !comparativeColumns.length &&
                    hasDimensionColumns(dimensionConfig) &&
                    dimensionConfig.selectedValues.map((dimValue) => (
                      <td
                        key={dimValue.id}
                        className="px-4 py-2 text-right font-mono text-sm min-w-0"
                      >
                        <span
                          className={
                            r.isTotal || r.isNetTotal ? "font-semibold" : ""
                          }
                        >
                          {r.dimensionAmounts &&
                          r.dimensionAmounts[dimValue.name] !== undefined
                            ? formatCurrency(
                                r.dimensionAmounts[dimValue.name] || 0
                              )
                            : ""}
                        </span>
                      </td>
                    ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </EditableCard>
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
    console.log("Accounts data available:", accounts.length);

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

    console.log(
      "Account name map created with",
      Object.keys(accountNameMap).length,
      "entries"
    );
    console.log("Account name map:", accountNameMap);
  } else {
    console.log("No accounts data available for parent grouping");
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

            // Add parent account as a subheader (collapsible) first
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
              {
                name: string;
                type: string;
                total: number;
                accountId?: string | null;
              }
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
              const accountId =
                item.account_id || item.accountId || item.id || null;
              if (!childByAccount[key]) {
                childByAccount[key] = {
                  name: label,
                  type: accType,
                  total: 0,
                  accountId,
                };
              }
              childByAccount[key].total += item.signedValue;
            });

            const parentDimTotals: Record<string, number> = {};
            Object.entries(childByAccount).forEach(([accKey, info]) => {
              const dimensionAmounts = dimensionConfig
                ? calculateDimensionAmounts(
                    enriched,
                    dimensionConfig,
                    info.name,
                    info.accountId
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

            // Update parent subheader row to include dimension totals
            const parentHeaderId = `${title}-${code}-parent-${parentIdx}`;
            const parentHeaderIndex = rows.findIndex(
              (r) => r.id === parentHeaderId
            );

            if (parentHeaderIndex >= 0) {
              rows[parentHeaderIndex] = {
                ...(rows[parentHeaderIndex] as any),
                dimensionAmounts: parentDimTotals,
              } as Row;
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
          {
            name: string;
            type: string;
            total: number;
            accountId?: string | null;
          }
        > = {};
        itemsWithoutParent.forEach((i) => {
          const key = (i.account_id || i.accountId || i.account_name || "")
            .toString()
            .toLowerCase();
          const label = i.account_name;
          const accType = i.account_type;
          const accountId = i.account_id || i.accountId || i.id || null;
          if (!orphanByAccount[key]) {
            orphanByAccount[key] = {
              name: label,
              type: accType,
              total: 0,
              accountId,
            };
          }
          orphanByAccount[key].total += i.signedValue;
        });

        Object.entries(orphanByAccount).forEach(([accKey, info]) => {
          const dimensionAmounts = dimensionConfig
            ? calculateDimensionAmounts(
                enriched,
                dimensionConfig,
                info.name,
                info.accountId
              )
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
          dimensionAmounts:
            dimensionConfig && hasDimensionColumns(dimensionConfig)
              ? Object.fromEntries(
                  dimensionConfig.selectedValues.map((dv) => [dv.name, 0])
                )
              : {},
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
    accountType: "",
  });
  addSection("OPEX", sectionMap.OPEX, opexTotal);
  rows.push({
    id: "operating-income",
    label: "OPERATING INCOME",
    amount: operatingIncome,
    formattedAmount: formatCurrency(operatingIncome, "USD"),
    isTotal: true,
    level: 0,
    accountType: "",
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
    accountType: "",
  });
  addSection("TAX", sectionMap.TAX, taxTotal);
  rows.push({
    id: "net-income",
    label: "NET INCOME",
    amount: netIncome,
    formattedAmount: formatCurrency(netIncome, "USD"),
    isNetTotal: true,
    level: 0,
    accountType: "",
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
