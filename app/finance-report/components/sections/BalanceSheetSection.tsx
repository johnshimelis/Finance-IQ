import React, { useState, useEffect } from "react";
import EditableCard from "../EditableCard";
import { defaultReportData } from "../../constants/reportTemplate";
import { type SelectedPeriod } from "../../utils/financialDataService";
import { useFinanceData } from "../../contexts/FinanceDataContext";
import { formatCurrency, cn } from "@/lib/utils";
import { ChevronRightIcon, ChevronDownIcon } from "@heroicons/react/24/outline";
import EditableContent from "../EditableContent";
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
  parsePeriodKey,
  formatPeriodKey,
} from "../../utils/topAccountsUtils";

interface BalanceSheetSectionProps {
  canEdit?: boolean;
  reportData: typeof defaultReportData;
  onContentChange: (
    field: keyof typeof defaultReportData,
    value: string
  ) => void;
  selectedPeriod: SelectedPeriod;
  basePeriodKey?: string | null; // Optional base period key (overrides selectedPeriod)
  loggedIn?: boolean;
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
  level: number;
  accountType?: string;
  amount?: number;
  formattedAmount?: string;
  isSubheader?: boolean;
  isTotal?: boolean;
  isNetTotal?: boolean;
  section?: string;
  parentId?: string | null;
  accountId?: string | null;
  // Add dimension amounts for dynamic columns
  dimensionAmounts?: Record<string, number>; // dimensionValueId -> amount
  // Comparison period data
  comparisonAmount?: number;
  comparisonFormattedAmount?: string;
  changeAmount?: number;
  changeFormattedAmount?: string;
  changePercent?: number;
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
}: BalanceSheetSectionProps) {
    // Debug: Log all important props at component initialization
    React.useEffect(() => {
      console.log("🚀 BalanceSheetSection INIT - comparisonPeriodKey:", comparisonPeriodKey, "type:", typeof comparisonPeriodKey, "basePeriodKey:", basePeriodKey, "selectedPeriod:", selectedPeriod);
      console.log("🎨 BalanceSheetSection - selectedColor received:", selectedColor, "Type:", typeof selectedColor);
      if (selectedColor) {
        console.log("🎨 BalanceSheetSection - Color will be applied to amount column with value:", selectedColor);
      }
      console.log("📊 BalanceSheetSection - selectedComparatives received:", selectedComparatives, "Length:", selectedComparatives?.length || 0);
      
      // CRITICAL: Log if comparisonPeriodKey is set and should show comparison columns
      if (comparisonPeriodKey && comparisonPeriodKey !== "none" && comparisonPeriodKey !== "") {
        console.log("✅ BalanceSheetSection - comparisonPeriodKey IS SET! Should show comparison columns:", comparisonPeriodKey);
      } else {
        console.log("❌ BalanceSheetSection - comparisonPeriodKey is NOT set or is disabled:", comparisonPeriodKey);
      }
    }, [selectedColor, selectedComparatives, comparisonPeriodKey, basePeriodKey, selectedPeriod]);
    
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
    isPeriodPending,
    getDimensionColumns,
    getDetailLevel,
  } = useFinanceData();

  // Get column configuration - memoize to ensure reactivity
  const dimensionConfig = React.useMemo(
    () => getDimensionColumns("balanceSheet"),
    [getDimensionColumns]
  );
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

  // Calculate current period key based on aggregation mode
  const currentPeriodKey = React.useMemo(() => {
    if (!contextFinancialData) return null;

    // Use basePeriodKey if provided (from block), otherwise convert selectedPeriod
    const basePeriod = basePeriodKey || getCurrentPeriodKey(selectedPeriod);

    if (aggregationMode === "month") {
      return basePeriod;
    }

    // For quarter/year modes, aggregate the data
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
    if (!comparisonPeriodKey || !currentPeriodKey || !contextFinancialData) {
      console.log("🔍 BalanceSheet: No comparison - comparisonPeriodKey:", comparisonPeriodKey, "currentPeriodKey:", currentPeriodKey, "hasData:", !!contextFinancialData);
      return null;
    }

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

    const resolved = parseComparisonPeriod(
      comparisonPeriodKey,
      currentPeriodKey,
      periodKeys,
      aggregationMode
    );
    
    console.log("🔍 BalanceSheet: Comparison resolution - comparisonPeriodKey:", comparisonPeriodKey, "currentPeriodKey:", currentPeriodKey, "resolved:", resolved, "periodKeys:", periodKeys.slice(0, 5));
    
    return resolved;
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
        console.log("📊 BalanceSheet comparativeColumns: Returning empty - selectedComparatives:", selectedComparatives, "currentPeriodKey:", currentPeriodKey, "contextFinancialData:", !!contextFinancialData);
        return [];
      }

      console.log("📊 BalanceSheet comparativeColumns: Processing", selectedComparatives.length, "comparatives:", selectedComparatives);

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
            console.log("📊 BalanceSheet comparativeColumns: Mapped", comparativeKey, "to", result.periodKey, "with label", result.label);
            return {
              key: comparativeKey,
              periodKey: result.periodKey,
              label: result.label,
            };
          }
          console.log("📊 BalanceSheet comparativeColumns: Failed to map", comparativeKey, "result:", result);
          return null;
        })
        .filter((col): col is { key: string; periodKey: string; label: string } => col !== null);
      
      console.log("📊 BalanceSheet comparativeColumns: Final columns:", columns);
      return columns;
    }, [selectedComparatives, currentPeriodKey, contextFinancialData, aggregationMode]);

    // Get comparison period data for each comparative column
    const getComparativeData = React.useMemo(() => {
      if (!aggregatedFinancialData || comparativeColumns.length === 0) {
        console.log("📊 BalanceSheet getComparativeData: Returning empty - aggregatedFinancialData:", !!aggregatedFinancialData, "comparativeColumns.length:", comparativeColumns.length);
        return {};
      }

      const dataMap: Record<string, any[]> = {};

      console.log("📊 BalanceSheet getComparativeData: Processing", comparativeColumns.length, "columns");
      comparativeColumns.forEach((col) => {
        console.log("📊 BalanceSheet getComparativeData: Looking for periodKey:", col.periodKey, "for column:", col.key);
        const comparisonData = aggregatedFinancialData[col.periodKey];
        if (comparisonData && comparisonData.length > 0) {
          console.log("📊 BalanceSheet getComparativeData: Found data for", col.key, "-", comparisonData.length, "items");
          dataMap[col.key] = comparisonData;
        } else {
          console.log("📊 BalanceSheet getComparativeData: No data found for", col.key, "periodKey:", col.periodKey);
        }
      });

      console.log("📊 BalanceSheet getComparativeData: Final dataMap keys:", Object.keys(dataMap));
      return dataMap;
    }, [aggregatedFinancialData, comparativeColumns]);

  // Get comparison period data
  const getComparisonPeriodData = React.useMemo(() => {
    if (!resolvedComparisonPeriodKey || !aggregatedFinancialData) return null;

    const comparisonData = aggregatedFinancialData[resolvedComparisonPeriodKey];

    if (!comparisonData || comparisonData.length === 0) {
      return null;
    }

    return comparisonData;
  }, [resolvedComparisonPeriodKey, aggregatedFinancialData]);

  // Get current period data from aggregated financial data
  const getCurrentPeriodData = React.useMemo(() => {
    if (!aggregatedFinancialData || !currentPeriodKey) return null;

    const currentPeriodData = aggregatedFinancialData[currentPeriodKey];

    if (!currentPeriodData || currentPeriodData.length === 0) {
      const pending = isPeriodPending?.(currentPeriodKey);
      return null;
    }

    return currentPeriodData;
  }, [aggregatedFinancialData, currentPeriodKey, isPeriodPending]);

  // Check if comparison is enabled
  // If comparisonPeriodKey is set, show comparison columns even if data is still loading
  // We'll show empty/zero values if comparison data isn't available yet
  const hasComparison = React.useMemo(() => {
    // ULTRA CRITICAL: If comparisonPeriodKey is "last-month", ALWAYS show comparison columns
    if (comparisonPeriodKey === "last-month") {
      console.log("🚀🚀🚀 BalanceSheet hasComparison - comparisonPeriodKey is 'last-month', FORCING comparison columns to show");
      return true;
    }
    
    // CRITICAL CHECK: If comparisonPeriodKey exists and is valid, ALWAYS show comparison columns
    const isValidKey = comparisonPeriodKey && 
                       comparisonPeriodKey !== "none" && 
                       comparisonPeriodKey !== "" &&
                       comparisonPeriodKey !== null &&
                       comparisonPeriodKey !== undefined;
    
    if (isValidKey) {
      console.log("✅✅✅ BalanceSheet hasComparison - comparisonPeriodKey IS VALID:", comparisonPeriodKey, "FORCING comparison columns to show");
      return true; // ALWAYS return true if key is valid
    }
    
    console.log("❌❌❌ BalanceSheet hasComparison - comparisonPeriodKey is INVALID:", comparisonPeriodKey, "comparison columns will NOT show");
    return false;
  }, [comparisonPeriodKey]);
  
  // Debug logging
  React.useEffect(() => {
    console.log("🔍 BalanceSheet: Comparison state - hasComparison:", hasComparison, "comparisonPeriodKey:", comparisonPeriodKey, "resolvedComparisonPeriodKey:", resolvedComparisonPeriodKey, "getComparisonPeriodData:", !!getComparisonPeriodData, "currentPeriodKey:", currentPeriodKey);
  }, [hasComparison, resolvedComparisonPeriodKey, getComparisonPeriodData, comparisonPeriodKey, currentPeriodKey]);

  // Build rows for the balance sheet
  const rows = React.useMemo(() => {
    if (!getCurrentPeriodData) return [];

    const baseRows = buildRows(getCurrentPeriodData, [], dimensionConfig);

    // If comparison is enabled, enrich rows with comparison data
    if (hasComparison) {
      // If comparison data is available, use it; otherwise show zeros
      if (getComparisonPeriodData) {
        const comparisonRows = buildRows(
          getComparisonPeriodData,
          [],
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
            const currentAmount = row.amount || 0;
            const comparisonAmount = comparisonRow.amount || 0;
            const changeAmount = currentAmount - comparisonAmount;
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
          // If no comparison row found, show zeros
          const currentAmount = row.amount || 0;
          return {
            ...row,
            comparisonAmount: 0,
            comparisonFormattedAmount: formatCurrency(0, "USD"),
            changeAmount: currentAmount,
            changeFormattedAmount: formatCurrency(currentAmount, "USD"),
            changePercent: currentAmount !== 0 ? 100 : 0,
          };
        });
      } else {
        // Comparison data not available yet, show zeros for comparison columns
        return baseRows.map((row) => {
          const currentAmount = row.amount || 0;
          return {
            ...row,
            comparisonAmount: 0,
            comparisonFormattedAmount: formatCurrency(0, "USD"),
            changeAmount: currentAmount,
            changeFormattedAmount: formatCurrency(currentAmount, "USD"),
            changePercent: currentAmount !== 0 ? 100 : 0,
          };
        });
      }
    }

      // If comparative columns are enabled, enrich rows with comparative data
      if (comparativeColumns.length > 0) {
        console.log("📊 BalanceSheet Enriching rows with comparative data for", comparativeColumns.length, "columns");
        const comparativeRowsMap: Record<string, Map<string, Row>> = {};
        
        // Build rows for each comparative column
        comparativeColumns.forEach((col) => {
          const comparativeData = getComparativeData[col.key];
          if (comparativeData && comparativeData.length > 0) {
            console.log("📊 BalanceSheet Building rows for column", col.key, "with", comparativeData.length, "data items");
            const comparativeRows = buildRows(
              comparativeData,
              [],
              dimensionConfig
            );
            const map = new Map<string, Row>();
            comparativeRows.forEach((row) => {
              map.set(row.id, row);
            });
            comparativeRowsMap[col.key] = map;
          } else {
            console.log("📊 BalanceSheet No data for column", col.key, "- will show zeros");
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
    dimensionConfig,
    hasComparison,
    getComparisonPeriodData,
      comparativeColumns,
      getComparativeData,
  ]);

  // Detail level filtering - memoize to ensure reactivity
  const detailLevel = React.useMemo(
    () => getDetailLevel("balanceSheet"),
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

  // Helper function to enrich rows with dimension amounts
  const enrichRowsWithDimensions = React.useCallback(
    (rowsToEnrich: Row[]): Row[] => {
      if (
        !hasDimensionColumns(dimensionConfig) ||
        !getCurrentPeriodData ||
        getCurrentPeriodData.length === 0
      ) {
        console.log(
          "BalanceSheet enrichRowsWithDimensions: Skipping - no dimension config or data",
          {
            hasDimensionColumns: hasDimensionColumns(dimensionConfig),
            hasData: !!getCurrentPeriodData,
            dataLength: getCurrentPeriodData?.length || 0,
            dimensionConfig,
          }
        );
        return rowsToEnrich;
      }

      console.log(
        "BalanceSheet enrichRowsWithDimensions: Starting enrichment",
        {
          rowsToEnrich: rowsToEnrich.length,
          dimensionConfig,
          dataLength: getCurrentPeriodData.length,
        }
      );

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
      const rowsWithDimensions = rowsToEnrich.map((row) => {
        // Process detail rows (with accountType)
        if (
          row.accountType &&
          !row.isSubheader &&
          !row.isTotal &&
          !row.isNetTotal
        ) {
          const dimensionAmounts = calculateDimensionAmounts(
            getCurrentPeriodData as any[],
            dimensionConfig,
            row.label,
            row.accountId || null
          );

          if (Object.keys(dimensionAmounts).length > 0) {
            console.log(
              `BalanceSheet enrichRowsWithDimensions: Row "${row.label}" has dimension amounts:`,
              dimensionAmounts
            );
          }

          return { ...row, dimensionAmounts };
        }

        // For rows without accountType, try to match by label if it's a valid account name
        if (!row.isSubheader && !row.isTotal && !row.isNetTotal && row.label) {
          const dimensionAmounts = calculateDimensionAmounts(
            getCurrentPeriodData as any[],
            dimensionConfig,
            row.label,
            row.accountId || null
          );

          if (Object.keys(dimensionAmounts).length > 0) {
            console.log(
              `BalanceSheet enrichRowsWithDimensions: Found dimension amounts for row "${row.label}" by label matching`,
              dimensionAmounts
            );
            return { ...row, dimensionAmounts };
          }
        }

        // Ensure all rows have dimensionAmounts initialized (even if empty)
        return {
          ...row,
          dimensionAmounts:
            row.dimensionAmounts || initializeDimensionAmounts(),
        };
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

      console.log(
        "BalanceSheet enrichRowsWithDimensions: Enrichment complete",
        {
          enrichedRows: enrichedRows.length,
          rowsWithDimensionAmounts: enrichedRows.filter(
            (r) =>
              r.dimensionAmounts && Object.keys(r.dimensionAmounts).length > 0
          ).length,
        }
      );

      return enrichedRows;
    },
    [dimensionConfig, getCurrentPeriodData]
  );

  // Determine which data to render - prioritize saved data over calculated data
  // This ensures shared reports show the correct saved data
  // Enrich saved data with dimension amounts when dimension columns are active
  const rowsToRender: Row[] = React.useMemo(() => {
    console.log("BalanceSheet rowsToRender: Calculating", {
      hasSavedData: !!savedTableData && savedTableData.length > 0,
      savedDataLength: savedTableData?.length || 0,
      hasCalculatedRows: !!rows && rows.length > 0,
      calculatedRowsLength: rows?.length || 0,
      hasDimensionConfig: hasDimensionColumns(dimensionConfig),
    });

    // If we have saved data, use it (this is the case for shared reports)
    if (savedTableData && savedTableData.length > 0) {
      // If comparison is enabled but saved data doesn't have comparison fields, enrich it
      let enriched = savedTableData;
      if (hasComparison && getComparisonPeriodData) {
        // Check if saved data has comparison fields
        const hasComparisonFields = savedTableData.some((row: any) => 
          row.comparisonAmount !== undefined || row.changeAmount !== undefined
        );
        
        if (!hasComparisonFields) {
          // Enrich saved data with comparison data
          const comparisonRows = buildRows(
            getComparisonPeriodData,
            [],
            dimensionConfig
          );
          const comparisonMap = new Map<string, Row>();
          comparisonRows.forEach((row) => {
            comparisonMap.set(row.id, row);
          });
          
          enriched = savedTableData.map((row: Row) => {
            const comparisonRow = comparisonMap.get(row.id);
            if (comparisonRow) {
              const currentAmount = row.amount || 0;
              const comparisonAmount = comparisonRow.amount || 0;
              const changeAmount = currentAmount - comparisonAmount;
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
            // If no comparison row found, show zeros
            const currentAmount = row.amount || 0;
            return {
              ...row,
              comparisonAmount: 0,
              comparisonFormattedAmount: formatCurrency(0, "USD"),
              changeAmount: currentAmount,
              changeFormattedAmount: formatCurrency(currentAmount, "USD"),
              changePercent: currentAmount !== 0 ? 100 : 0,
            };
          });
        }
      }
      
      // Enrich saved data with dimension amounts if dimension columns are active
      const finalEnriched = enrichRowsWithDimensions(enriched);
      console.log("BalanceSheet rowsToRender: Using enriched saved data", {
        originalLength: savedTableData.length,
        enrichedLength: finalEnriched.length,
        hasComparison: hasComparison,
      });
      return finalEnriched;
    }

    // Otherwise, use calculated data (this is the case for report creators)
    if (rows && rows.length > 0) {
      console.log("BalanceSheet rowsToRender: Using calculated rows", {
        rowsLength: rows.length,
      });
      return rows;
    }

    // No data available
    console.log("BalanceSheet rowsToRender: No table data available");
    return [];
  }, [
    savedTableData,
    rows,
    contextFinancialData,
    enrichRowsWithDimensions,
    dimensionConfig,
    hasComparison,
    getComparisonPeriodData,
  ]);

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
  const updateRow = (rowId: string, field: "label", value: string) => {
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

    // Helper to format period key to abbreviated format (e.g., "september-2025" -> "Sep 2025")
    const formatPeriodAbbreviated = (periodKey: string | null | undefined): string => {
      if (!periodKey) return "";
      
      // Handle quarter format: Q1-2024, Q2-2024, etc.
      if (periodKey.startsWith("Q") && periodKey.includes("-")) {
        const [quarter, year] = periodKey.split("-");
        return `${quarter} ${year}`;
      }
      
      // Handle year format: 2024, 2025, etc.
      if (/^\d{4}$/.test(periodKey)) {
        return periodKey;
      }
      
      // Handle month format: january-2024, etc.
      const monthNames = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
      ];
      
      const parsed = parsePeriodKey(periodKey);
      if (!parsed) return periodKey;
      
      const monthAbbr = monthNames[parsed.month] || periodKey;
      return `${monthAbbr} ${parsed.year}`;
    };

    const formattedDate = selectedPeriod ? getFormattedDate(selectedPeriod) : "";

  return (
    <div className="report-section h-full relative group">
      {/* Header with date next to icons area - positioned below icons */}
      {formattedDate && (
        <div className="flex justify-end items-center pr-2 sm:pr-4 pt-8 pb-2 mb-2">
          <div className="text-base font-bold text-black dark:text-white">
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
          className="text-2xl font-bold text-black dark:text-white"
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
              : reportData.balanceSheetTitle || "Balance Sheet"
          }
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
            <>
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm min-w-full">
              <thead>
                <tr className="border-t-2 border-b-2 border-black dark:border-white">
                  <th className="px-2 sm:px-4 py-2 text-left font-semibold text-black dark:text-white text-xs sm:text-sm uppercase tracking-wide">
                    Account
                  </th>
                  {(() => {
                    // ULTRA CRITICAL: If comparisonPeriodKey is "last-month", ALWAYS show comparison columns
                    if (comparisonPeriodKey === "last-month") {
                      console.log("🚀🚀🚀 BalanceSheet TABLE HEADER - comparisonPeriodKey is 'last-month', FORCING comparison columns");
                      return true;
                    }
                    
                    // CRITICAL: Direct check - if comparisonPeriodKey is set, ALWAYS show comparison columns
                    const showComparison = Boolean(
                      comparisonPeriodKey && 
                      comparisonPeriodKey !== "none" && 
                      comparisonPeriodKey !== "" &&
                      comparisonPeriodKey !== null &&
                      comparisonPeriodKey !== undefined
                    );
                    const finalResult = showComparison || hasComparison;
                    console.log("🎯🎯🎯 BalanceSheet TABLE HEADER RENDER - comparisonPeriodKey:", comparisonPeriodKey, "hasComparison:", hasComparison, "showComparison:", showComparison, "finalResult:", finalResult);
                    if (finalResult) {
                      console.log("✅✅✅ WILL RENDER COMPARISON COLUMNS");
                    } else {
                      console.log("❌❌❌ WILL NOT RENDER COMPARISON COLUMNS - ONLY AMOUNT COLUMN");
                    }
                    return finalResult;
                  })() ? (
                    <>
                          <th 
                            className="px-2 sm:px-4 py-2 text-right font-semibold text-black dark:text-white text-xs sm:text-sm uppercase tracking-wide"
                            style={amountColumnStyle}
                          >
                        {currentPeriodKey
                          ? formatPeriodAbbreviated(currentPeriodKey)
                          : "Current Period"}
                      </th>
                      <th className="px-2 sm:px-4 py-2 text-right font-semibold text-black dark:text-white text-xs sm:text-sm uppercase tracking-wide">
                        {resolvedComparisonPeriodKey
                          ? formatPeriodAbbreviated(resolvedComparisonPeriodKey)
                          : comparisonPeriodKey === "last-month" && currentPeriodKey
                          ? formatPeriodAbbreviated((() => {
                              // Calculate previous month from currentPeriodKey
                              const parsed = parsePeriodKey(currentPeriodKey);
                              if (parsed) {
                                let prevMonth = parsed.month - 1;
                                let prevYear = parsed.year;
                                if (prevMonth < 0) {
                                  prevMonth = 11;
                                  prevYear -= 1;
                                }
                                return formatPeriodKey(prevMonth, prevYear);
                              }
                              return null;
                            })())
                          : "Previous Period"}
                      </th>
                      <th className="px-2 sm:px-4 py-2 text-right font-semibold text-black dark:text-white text-xs sm:text-sm uppercase tracking-wide">
                        Variance ($)
                      </th>
                      <th className="px-2 sm:px-4 py-2 text-right font-semibold text-black dark:text-white text-xs sm:text-sm uppercase tracking-wide">
                        Variance (%)
                      </th>
                    </>
                  ) : (
                    <>
                          <th 
                            className="px-2 sm:px-4 py-2 text-right font-semibold text-black dark:text-white text-xs sm:text-sm uppercase tracking-wide"
                            style={amountColumnStyle}
                          >
                        Amount
                      </th>
                        {/* Comparative columns - show when selectedComparatives is not empty */}
                        {comparativeColumns.map((col) => (
                          <th
                            key={col.key}
                            className="px-2 sm:px-4 py-2 text-right font-semibold text-black dark:text-white text-xs sm:text-sm uppercase tracking-wide"
                          >
                            {col.label}
                          </th>
                        ))}
                        {/* Dynamic dimension columns - only show when comparison is NOT enabled and no comparatives */}
                        {!comparativeColumns.length && hasDimensionColumns(dimensionConfig) &&
                        dimensionConfig.selectedValues.map((dimValue) => (
                          <th
                            key={dimValue.id}
                            className="px-2 sm:px-4 py-2 text-right font-semibold text-black dark:text-white text-xs sm:text-sm uppercase tracking-wide"
                          >
                            {dimValue.name}
                          </th>
                        ))}
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {rowsToRender.length === 0 ? (
                  <tr>
                    <td
                      colSpan={(() => {
                        // ULTRA CRITICAL: If comparisonPeriodKey is "last-month", ALWAYS show comparison columns
                        if (comparisonPeriodKey === "last-month") {
                          return 5;
                        }
                        
                        // CRITICAL: Direct check - if comparisonPeriodKey is set, ALWAYS show comparison columns
                        const showComparison = Boolean(
                          comparisonPeriodKey && 
                          comparisonPeriodKey !== "none" && 
                          comparisonPeriodKey !== "" &&
                          comparisonPeriodKey !== null &&
                          comparisonPeriodKey !== undefined
                        );
                        const finalHasComparison = showComparison || hasComparison;
                        return (finalHasComparison ? 5 : 2) +
                          (comparativeColumns.length > 0 ? comparativeColumns.length : 0) +
                          (!finalHasComparison && !comparativeColumns.length && hasDimensionColumns(dimensionConfig)
                          ? dimensionConfig.selectedValues.length
                          : 0);
                      })()}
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
                      {(() => {
                        // ULTRA CRITICAL: If comparisonPeriodKey is "last-month", ALWAYS show comparison columns
                        if (comparisonPeriodKey === "last-month") {
                          console.log("🚀🚀🚀 BalanceSheet TABLE BODY - comparisonPeriodKey is 'last-month', FORCING comparison columns");
                          return true;
                        }
                        
                        // CRITICAL: Direct check - if comparisonPeriodKey is set, ALWAYS show comparison columns
                        const showComparison = Boolean(
                          comparisonPeriodKey && 
                          comparisonPeriodKey !== "none" && 
                          comparisonPeriodKey !== "" &&
                          comparisonPeriodKey !== null &&
                          comparisonPeriodKey !== undefined
                        );
                        return showComparison || hasComparison;
                      })() ? (
                        <>
                            <td 
                              className="px-2 sm:px-4 py-1 text-right font-mono text-xs sm:text-sm min-w-0"
                              style={amountColumnStyle}
                            >
                            <span
                              className={
                                r.isTotal || r.isNetTotal ? "font-semibold" : ""
                              }
                            >
                              {r.isSubheader
                                ? !expandedSections[
                                    r.level === 0 ? r.section! : r.id
                                  ]
                                  ? r.formattedAmount || ""
                                  : ""
                                : r.formattedAmount || ""}
                            </span>
                          </td>
                          <td className="px-2 sm:px-4 py-1 text-right font-mono text-xs sm:text-sm min-w-0">
                            <span
                              className={
                                r.isTotal || r.isNetTotal ? "font-semibold" : ""
                              }
                            >
                              {r.isSubheader
                                ? !expandedSections[
                                    r.level === 0 ? r.section! : r.id
                                  ]
                                  ? r.comparisonFormattedAmount || ""
                                  : ""
                                : r.comparisonFormattedAmount || ""}
                            </span>
                          </td>
                          <td className="px-2 sm:px-4 py-1 text-right font-mono text-xs sm:text-sm min-w-0">
                            <span
                              className={cn(
                                r.isTotal || r.isNetTotal
                                  ? "font-semibold"
                                  : "",
                                r.changeAmount !== undefined &&
                                  r.changeAmount > 0
                                  ? "text-emerald-600"
                                  : r.changeAmount !== undefined &&
                                    r.changeAmount < 0
                                  ? "text-rose-600"
                                  : ""
                              )}
                            >
                              {r.isSubheader
                                ? !expandedSections[
                                    r.level === 0 ? r.section! : r.id
                                  ]
                                  ? r.changeFormattedAmount || ""
                                  : ""
                                : r.changeFormattedAmount || ""}
                            </span>
                          </td>
                          <td className="px-2 sm:px-4 py-1 text-right font-mono text-xs sm:text-sm min-w-0">
                            <span
                              className={cn(
                                r.isTotal || r.isNetTotal
                                  ? "font-semibold"
                                  : "",
                                r.changePercent !== undefined &&
                                  r.changePercent > 0
                                  ? "text-emerald-600"
                                  : r.changePercent !== undefined &&
                                    r.changePercent < 0
                                  ? "text-rose-600"
                                  : ""
                              )}
                            >
                              {r.isSubheader
                                ? !expandedSections[
                                    r.level === 0 ? r.section! : r.id
                                  ]
                                  ? r.changePercent !== undefined
                                    ? `${r.changePercent >= 0 ? "" : ""}${r.changePercent.toFixed(2)}%`
                                    : ""
                                  : ""
                                : r.changePercent !== undefined
                                  ? `${r.changePercent >= 0 ? "" : ""}${r.changePercent.toFixed(2)}%`
                                  : ""}
                            </span>
                          </td>
                        </>
                      ) : (
                          <td 
                            className="px-2 sm:px-4 py-1 text-right font-mono text-xs sm:text-sm min-w-0"
                            style={amountColumnStyle}
                          >
                          <span
                            className={
                              r.isTotal || r.isNetTotal ? "font-semibold" : ""
                            }
                          >
                            {r.isSubheader
                              ? !expandedSections[
                                  r.level === 0 ? r.section! : r.id
                                ]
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
                              className="px-2 sm:px-4 py-1 text-right font-mono text-xs sm:text-sm min-w-0"
                            >
                              <span
                                className={
                                  r.isTotal || r.isNetTotal ? "font-semibold" : ""
                                }
                              >
                                {r.isSubheader
                                  ? !expandedSections[
                                      r.level === 0 ? r.section! : r.id
                                    ]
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
                            className="px-2 sm:px-4 py-1 text-right font-mono text-xs sm:text-sm min-w-0"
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
                  ))
                )}
              </tbody>
            </table>
          </div>
            </>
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
    amount: assetsTotalForHeader,
    formattedAmount: formatCurrency(assetsTotalForHeader, "USD"),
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
    amount: currentAssetsTotalForHeader,
    formattedAmount: formatCurrency(currentAssetsTotalForHeader, "USD"),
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
      amount: typeTotal,
      formattedAmount: formatCurrency(typeTotal, "USD"),
      isSubheader: true,
      level: 2,
      parentId: currentAssetsId,
      section: "sec-assets",
    });

    // Add all individual accounts of this type (DE-DUPED by account)
    const accountsByKey: Record<
      string,
      { name: string; type: string; total: number; accountId?: string | null }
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
      const accountId = account.account_id || account.id || null;
      if (!accountsByKey[key]) {
        accountsByKey[key] = {
          name: label,
          type: accType,
          total: 0,
          accountId,
        };
      }
      accountsByKey[key].total += amt;
    });

    const typeDimTotals: Record<string, number> = {};
    Object.entries(accountsByKey).forEach(([accKey, info]) => {
      const dimensionAmounts = dimensionConfig
        ? calculateDimensionAmounts(
            items,
            dimensionConfig,
            info.name,
            info.accountId
          )
        : ({} as Record<string, number>);

      Object.entries(dimensionAmounts).forEach(([k, v]) => {
        typeDimTotals[k] = (typeDimTotals[k] || 0) + (v || 0);
      });

      rows.push({
        id: `${typeId}-account-${accKey}`,
        label: info.name,
        accountType: info.type,
        amount: info.total,
        formattedAmount: formatCurrency(info.total, "USD"),
        level: 3,
        parentId: typeId,
        section: "sec-assets",
        dimensionAmounts,
      });
    });

    rows.push({
      id: `${typeId}-total`,
      label: `Total ${typeName}`,
      amount: typeTotal,
      formattedAmount: formatCurrency(typeTotal, "USD"),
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
    amount: currentAssetsTotal,
    formattedAmount: formatCurrency(currentAssetsTotal, "USD"),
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
      amount: nonCurrentAssetsTotalForHeader,
      formattedAmount: formatCurrency(nonCurrentAssetsTotalForHeader, "USD"),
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
        amount: typeTotal,
        formattedAmount: formatCurrency(typeTotal, "USD"),
        isSubheader: true,
        level: 2,
        parentId: nonCurrentAssetsId,
        section: "sec-assets",
      });

      // Add all individual accounts of this type (DE-DUPED by account)
      const accountsByKey: Record<
        string,
        { name: string; type: string; total: number; accountId?: string | null }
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
        const accountId = account.account_id || account.id || null;
        if (!accountsByKey[key]) {
          accountsByKey[key] = {
            name: label,
            type: accType,
            total: 0,
            accountId,
          };
        }
        accountsByKey[key].total += amt;
      });

      const typeDimTotals: Record<string, number> = {};
      Object.entries(accountsByKey).forEach(([accKey, info]) => {
        const dimensionAmounts = dimensionConfig
          ? calculateDimensionAmounts(
              items as any[],
              dimensionConfig,
              info.name,
              info.accountId
            )
          : ({} as Record<string, number>);

        Object.entries(dimensionAmounts).forEach(([k, v]) => {
          typeDimTotals[k] = (typeDimTotals[k] || 0) + (v || 0);
        });

        rows.push({
          id: `${typeId}-account-${accKey}`,
          label: info.name,
          amount: info.total,
          formattedAmount: formatCurrency(info.total, "USD"),
          level: 3,
          parentId: typeId,
          section: "sec-assets",
          dimensionAmounts,
        });
      });

      rows.push({
        id: `${typeId}-total`,
        label: `Total ${typeName}`,
        amount: typeTotal,
        formattedAmount: formatCurrency(typeTotal, "USD"),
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

    // Non-Current Assets Total - should be nested inside Non-Current Assets section
    const nonCurrentAssetsTotal = nonCurrentAssets.reduce(
      (sum, item) => sum + parseFloat(item.balance),
      0
    );
    rows.push({
      id: "non-current-assets-total",
      label: "TOTAL NON-CURRENT ASSETS",
      amount: nonCurrentAssetsTotal,
      formattedAmount: formatCurrency(nonCurrentAssetsTotal, "USD"),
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
    amount: assetsTotal,
    formattedAmount: formatCurrency(assetsTotal, "USD"),
    isTotal: true,
    level: 0,
    section: "sec-assets",
  });

  // Total Assets (standalone section right after assets dropdown)
  rows.push({
    id: "standalone-total-assets",
    label: "TOTAL ASSETS",
    amount: assetsTotal,
    formattedAmount: formatCurrency(assetsTotal, "USD"),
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
    amount: liabilitiesTotalForHeader,
    formattedAmount: formatCurrency(liabilitiesTotalForHeader, "USD"),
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
      amount: currentLiabilitiesTotalForHeader,
      formattedAmount: formatCurrency(currentLiabilitiesTotalForHeader, "USD"),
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
        amount: typeTotal,
        formattedAmount: formatCurrency(typeTotal, "USD"),
        isSubheader: true,
        level: 2,
        parentId: currentLiabilitiesId,
        section: "sec-liabilities",
      });

      // Add all individual accounts of this type (DE-DUPED by account)
      const accountsByKey: Record<
        string,
        { name: string; type: string; total: number; accountId?: string | null }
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
        const accountId = account.account_id || account.id || null;
        if (!accountsByKey[key]) {
          accountsByKey[key] = {
            name: label,
            type: accType,
            total: 0,
            accountId,
          };
        }
        accountsByKey[key].total += amt;
      });

      const typeDimTotals: Record<string, number> = {};
      Object.entries(accountsByKey).forEach(([accKey, info]) => {
        const dimensionAmounts = dimensionConfig
          ? calculateDimensionAmounts(
              items as any[],
              dimensionConfig,
              info.name,
              info.accountId
            )
          : ({} as Record<string, number>);

        Object.entries(dimensionAmounts).forEach(([k, v]) => {
          typeDimTotals[k] = (typeDimTotals[k] || 0) + (v || 0);
        });

        rows.push({
          id: `${typeId}-account-${accKey}`,
          label: info.name,
          amount: info.total,
          formattedAmount: formatCurrency(info.total, "USD"),
          level: 3,
          parentId: typeId,
          section: "sec-liabilities",
          dimensionAmounts,
        });
      });

      rows.push({
        id: `${typeId}-total`,
        label: `Total ${typeName}`,
        amount: typeTotal,
        formattedAmount: formatCurrency(typeTotal, "USD"),
        isTotal: true,
        level: 2,
        parentId: typeId,
        section: "sec-liabilities",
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

    // Current Liabilities Total - should be nested inside Current Liabilities section
    const currentLiabilitiesTotal = currentLiabilities.reduce(
      (sum, item) => sum + parseFloat(item.balance),
      0
    );
    rows.push({
      id: "current-liabilities-total",
      label: "TOTAL CURRENT LIABILITIES",
      amount: currentLiabilitiesTotal,
      formattedAmount: formatCurrency(currentLiabilitiesTotal, "USD"),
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
      amount: nonCurrentLiabilitiesTotalForHeader,
      formattedAmount: formatCurrency(
        nonCurrentLiabilitiesTotalForHeader,
        "USD"
      ),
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
        amount: typeTotal,
        formattedAmount: formatCurrency(typeTotal, "USD"),
        isSubheader: true,
        level: 2,
        parentId: nonCurrentLiabilitiesId,
        section: "sec-liabilities",
      });

      // Add all individual accounts of this type (DE-DUPED by account)
      const accountsByKey: Record<
        string,
        { name: string; type: string; total: number; accountId?: string | null }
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
        const accountId = account.account_id || account.id || null;
        if (!accountsByKey[key]) {
          accountsByKey[key] = {
            name: label,
            type: accType,
            total: 0,
            accountId,
          };
        }
        accountsByKey[key].total += amt;
      });

      const typeDimTotals: Record<string, number> = {};
      Object.entries(accountsByKey).forEach(([accKey, info]) => {
        const dimensionAmounts = dimensionConfig
          ? calculateDimensionAmounts(
              items as any[],
              dimensionConfig,
              info.name,
              info.accountId
            )
          : ({} as Record<string, number>);

        Object.entries(dimensionAmounts).forEach(([k, v]) => {
          typeDimTotals[k] = (typeDimTotals[k] || 0) + (v || 0);
        });

        rows.push({
          id: `${typeId}-account-${accKey}`,
          label: info.name,
          amount: info.total,
          formattedAmount: formatCurrency(info.total, "USD"),
          level: 3,
          parentId: typeId,
          section: "sec-liabilities",
          dimensionAmounts,
        });
      });

      rows.push({
        id: `${typeId}-total`,
        label: `Total ${typeName}`,
        amount: typeTotal,
        formattedAmount: formatCurrency(typeTotal, "USD"),
        isTotal: true,
        level: 2,
        parentId: typeId,
        section: "sec-liabilities",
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

    // Non-Current Liabilities Total - should be nested inside Non-Current Liabilities section
    const nonCurrentLiabilitiesTotal = nonCurrentLiabilities.reduce(
      (sum, item) => sum + parseFloat(item.balance),
      0
    );
    rows.push({
      id: "non-current-liabilities-total",
      label: "TOTAL NON-CURRENT LIABILITIES",
      amount: nonCurrentLiabilitiesTotal,
      formattedAmount: formatCurrency(nonCurrentLiabilitiesTotal, "USD"),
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
    amount: liabilitiesTotal,
    formattedAmount: formatCurrency(liabilitiesTotal, "USD"),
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
    amount: equityTotalForHeader,
    formattedAmount: formatCurrency(equityTotalForHeader, "USD"),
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
      amount: equitySubTotalForHeader,
      formattedAmount: formatCurrency(equitySubTotalForHeader, "USD"),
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
        amount: typeTotal,
        formattedAmount: formatCurrency(typeTotal, "USD"),
        isSubheader: true,
        level: 2,
        parentId: equityId,
        section: "sec-equity",
      });

      // Add all individual accounts of this type (DE-DUPED by account)
      const accountsByKey: Record<
        string,
        { name: string; type: string; total: number; accountId?: string | null }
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
        const accountId = account.account_id || account.id || null;
        if (!accountsByKey[key]) {
          accountsByKey[key] = {
            name: label,
            type: accType,
            total: 0,
            accountId,
          };
        }
        accountsByKey[key].total += amt;
      });

      const typeDimTotals: Record<string, number> = {};
      Object.entries(accountsByKey).forEach(([accKey, info]) => {
        const dimensionAmounts = dimensionConfig
          ? calculateDimensionAmounts(
              items as any[],
              dimensionConfig,
              info.name,
              info.accountId
            )
          : ({} as Record<string, number>);

        Object.entries(dimensionAmounts).forEach(([k, v]) => {
          typeDimTotals[k] = (typeDimTotals[k] || 0) + (v || 0);
        });

        rows.push({
          id: `${typeId}-account-${accKey}`,
          label: info.name,
          amount: info.total,
          formattedAmount: formatCurrency(info.total, "USD"),
          level: 3,
          parentId: typeId,
          section: "sec-equity",
          dimensionAmounts,
        });
      });

      rows.push({
        id: `${typeId}-total`,
        label: `Total ${typeName}`,
        amount: typeTotal,
        formattedAmount: formatCurrency(typeTotal, "USD"),
        isTotal: true,
        level: 2,
        parentId: typeId,
        section: "sec-equity",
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
  }

  // Total Equity
  const equityTotal = equity.reduce(
    (sum, item) => sum + parseFloat(item.balance),
    0
  );
  rows.push({
    id: "equity-total",
    label: "TOTAL EQUITY",
    amount: equityTotal,
    formattedAmount: formatCurrency(equityTotal, "USD"),
    isTotal: true,
    level: 0,
    section: "sec-equity",
  });

  // Total Liabilities and Equity - This should always be visible
  const liabilitiesAndEquityTotal = liabilitiesTotal + equityTotal;
  rows.push({
    id: "liabilities-and-equity-total",
    label: "TOTAL LIABILITIES AND EQUITY",
    amount: liabilitiesAndEquityTotal,
    formattedAmount: formatCurrency(liabilitiesAndEquityTotal, "USD"),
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

    // Calculate TOTAL LIABILITIES AND EQUITY = LIABILITIES + EQUITY
    const liabilitiesTotalDims = aggregateDimensionAmounts("sec-liabilities");
    const equityTotalDims = aggregateDimensionAmounts("sec-equity");
    const liabilitiesAndEquityDims = addDimensionAmounts(
      liabilitiesTotalDims,
      equityTotalDims
    );
    const liabilitiesAndEquityIdx = rows.findIndex(
      (r) => r.id === "liabilities-and-equity-total"
    );
    if (liabilitiesAndEquityIdx >= 0) {
      rows[liabilitiesAndEquityIdx] = {
        ...rows[liabilitiesAndEquityIdx],
        dimensionAmounts: liabilitiesAndEquityDims,
      } as Row;
    }
  }

  return rows;
}
