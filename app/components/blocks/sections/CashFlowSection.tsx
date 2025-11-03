import React, { useState, useEffect } from "react";
import EditableCard from "../EditableCard";
import EditableContent from "../EditableContent";
import { defaultReportData } from "@/app/components/blocks/constants/reportTemplate";
import { type SelectedPeriod } from "@/app/components/blocks/utils/financialDataService";
import { formatCurrency } from "@/lib/utils";
import {
  ChevronDownIcon,
  ChevronRightIcon,
  ArrowDownTrayIcon,
} from "@heroicons/react/24/outline";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { useFinanceData } from "@/app/finance-report/contexts/FinanceDataContext";
import {
  calculateDimensionAmounts,
  hasDimensionColumns,
  type DimensionColumnConfig,
} from "@/app/utils/financialColumnAggregator";
import {
  useAnalysisFilter,
  type DetailLevel,
} from "@/app/dashboard/board/contexts/AnalysisFilterContext";
import {
  calculateTotalIncomeBalance,
  calculateTotalCOGSBalance,
  calculateTotalExpenseBalance,
  calculateTotalCOGSDepreciationBalance,
  calculateTotalGeneralDepreciationBalance,
  calculateTotalAmortizationBalance,
  calculateAccountsReceivableChange,
  calculateUnbilledReceivableChange,
  calculateInventoryChange,
  calculateWorkInProgressChange,
  calculateOtherCurrentAssetChange,
  calculateAccountsPayableChange,
  calculateCreditCardChange,
  calculateTaxLiabilityChange,
  calculateDeferredRevenueChange,
  calculateOtherCurrentLiabilitiesChange,
  calculateFixedAssetsChange,
  calculateIntangibleAssetsChange,
  calculateOtherIncomeChange,
  calculateOtherNonCurrentAssetsChange,
  calculateShortTermDebtChange,
  calculateLongTermDebtChange,
  calculateEquityChange,
  calculateBankAccountChange,
  getAllIncomeEntries,
  getCOGSEntries,
  getExpenseEntries,
} from "@/app/dashboard/utils/cashFlowUtils";

interface CashFlowSectionProps {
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
  onDataUpdate?: (tableData: any[], cashFlowData?: any) => void;
  savedTableData?: any[];
  savedCashFlowData?: any;
  permissions?: any;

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
  title?: string;
  description?: string;
}

interface Row {
  label: string;
  value: number;
  level?: number;
  type?: "regular" | "summary";
  section?: string;
  isTransaction?: boolean;
  transactionId?: string;
  isTotal?: boolean;
  // Add dimension amounts for dynamic columns
  dimensionAmounts?: Record<string, number>; // dimensionValueId -> amount
}

// Helper function to get font weight and styling based on row type
const getRowStyling = (row: any) => {
  if (row.isTotal) {
    return "font-semibold text-foreground dark:text-foreground border-t border-b border-border dark:border-border";
  }
  return "text-muted-foreground dark:text-muted-foreground dark:text-white";
};

export default function CashFlowSection({
  mode = "block",
  canEdit,
  loggedIn = true,
  reportData = defaultReportData,
  onContentChange,
  selectedPeriod,
  onDataUpdate,
  savedTableData,
  savedCashFlowData,
  permissions,
  data,
  loading,
  error,
  className = "",
  showExportButtons = false,
  title,
  description,
}: CashFlowSectionProps) {
  // Get financial data from context for block mode
  const contextData =
    mode === "block" ? useFinanceData() : { financialData: null };
  const { financialData: contextFinancialData } = contextData;

  // Get detail level from context - read directly from columnSelections to ensure reactivity
  const { columnSelections } = useAnalysisFilter();
  const detailLevel = columnSelections.cashFlow.detailLevel || "detailed";

  // Debug: Log when detail level changes
  useEffect(() => {
    console.log(
      `[CashFlowSection] Detail level changed to: ${detailLevel}`,
      columnSelections.cashFlow
    );
  }, [detailLevel, columnSelections.cashFlow]);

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

  // State for export format (standalone mode only)
  const [exportFormat, setExportFormat] = useState<"csv" | "pdf">("csv");

  // State for expanded sections
  const [expandedSections, setExpandedSections] = useState<{
    revenue: boolean;
    cogs: boolean;
    expenses: boolean;
  }>(() => {
    // Initialize with saved expanded state if available
    if (savedCashFlowData && savedCashFlowData.expandedSections) {
      return savedCashFlowData.expandedSections;
    }
    return {
      revenue: false,
      cogs: false,
      expenses: false,
    };
  });

  const toggleSection = (section: "revenue" | "cogs" | "expenses") => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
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

  // Get the previous month key
  const getPreviousMonthKey = (period: SelectedPeriod): string => {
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

    // Create a date based on the current period
    let year = parseInt(period.year);
    let month: number;

    if (period.viewMode === "quarterly") {
      const quarterStartMonths = {
        1: 1, // January (Q1)
        2: 4, // April (Q2)
        3: 7, // July (Q3)
        4: 10, // October (Q4)
      };
      month = quarterStartMonths[period.activeQuarter];
    } else {
      month = parseInt(period.month);
    }

    // Go back one month
    month -= 1;
    if (month === 0) {
      month = 12;
      year -= 1;
    }

    const previousMonthKey = `${monthNames[month - 1]}-${year}`;

    return previousMonthKey;
  };

  // Get current period data - dual mode support
  const currentPeriodData = React.useMemo(() => {
    // Standalone mode: use data from props
    if (mode === "standalone") {
      if (!data?.items) return [];
      return data.items;
    }

    // Block mode: use data from context
    if (!contextFinancialData || !selectedPeriod) return [];

    // Get the data for the currently selected period
    const currentPeriodKey = getCurrentPeriodKey(selectedPeriod);
    return contextFinancialData[currentPeriodKey] || [];
  }, [mode, data, contextFinancialData, selectedPeriod]);

  // Get previous period data - dual mode support
  const previousPeriodData = React.useMemo(() => {
    // Standalone mode: use previousMonthItems from props
    if (mode === "standalone") {
      return data?.previousMonthItems || [];
    }

    // Block mode: use data from context
    if (!contextFinancialData || !selectedPeriod) return [];

    // Get the data for the previous period
    const previousPeriodKey = getPreviousMonthKey(selectedPeriod);
    let periodData = contextFinancialData[previousPeriodKey] || [];

    // If no data found and we're in January 2025, explicitly try December 2024
    if (
      periodData.length === 0 &&
      selectedPeriod.month === "1" &&
      selectedPeriod.year === "2025"
    ) {
      periodData = contextFinancialData["december-2024"] || [];
    }

    // If still no data, try a few more previous months
    if (periodData.length === 0) {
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

      // Try up to 3 months back
      for (let i = 2; i <= 4; i++) {
        let testYear = parseInt(selectedPeriod.year);
        let testMonth = parseInt(selectedPeriod.month) - i;

        if (testMonth <= 0) {
          testMonth += 12;
          testYear -= 1;
        }

        const testKey = `${monthNames[testMonth - 1]}-${testYear}`;
        periodData = contextFinancialData[testKey] || [];

        if (periodData.length > 0) {
          break;
        }
      }
    }
    return periodData;
  }, [mode, data, contextFinancialData, selectedPeriod]);

  // Cash flow calculations - exactly matching cash-flow.tsx
  const cashFlowData = React.useMemo(() => {
    // For owners: always try to calculate new data for the selected period
    // For invited users: use saved data since they don't have financial data access
    const isOwner = permissions?.canEdit;
    const shouldUseSavedData = !isOwner || !contextFinancialData;

    // If we should use saved data and it exists, return it
    if (
      shouldUseSavedData &&
      savedCashFlowData &&
      Object.keys(savedCashFlowData).length > 0
    ) {
      return savedCashFlowData;
    }

    // If no saved data and no current/previous period data, return zeros
    if (currentPeriodData.length === 0 || previousPeriodData.length === 0) {
      return {
        beginningCash: 0,
        endingCash: 0,
        revenue: 0,
        cogs: 0,
        grossProfit: 0,
        operatingExpenses: 0,
        ebit: 0,
        cogsDep: 0,
        genDep: 0,
        amort: 0,
        ar: 0,
        ubr: 0,
        inv: 0,
        wip: 0,
        oca: 0,
        ap: 0,
        cc: 0,
        tl: 0,
        dr: 0,
        ocl: 0,
        workingCapitalChanges: 0,
        operatingCashFlow: 0,
        fa: 0,
        ia: 0,
        proceeds: 0,
        onca: 0,
        freeCashFlow: 0,
        stdProceeds: 0,
        ltdProceeds: 0,
        equity: 0,
        netCashFlow: 0,
        calculatedClosingBalance: 0,
        revenueTransactions: [],
        cogsTransactions: [],
        expenseTransactions: [],
      };
    }

    // Get beginning and ending cash balances
    const bankAccountChange = calculateBankAccountChange(
      previousPeriodData as any[],
      currentPeriodData as any[]
    );
    const beginningCash = bankAccountChange.previousMonthTotal;
    const endingCash = bankAccountChange.currentMonthTotal;

    // Get detailed transactions
    const revenueTransactions = getAllIncomeEntries(currentPeriodData as any[]);
    const cogsTransactions = getCOGSEntries(currentPeriodData as any[]);
    const expenseTransactions = getExpenseEntries(currentPeriodData as any[]);

    // Detailed P&L calculations
    const revenue = Math.abs(
      calculateTotalIncomeBalance(currentPeriodData as any[])
    );
    const cogs = calculateTotalCOGSBalance(currentPeriodData as any[]);
    const grossProfit = revenue - cogs;
    const operatingExpenses = calculateTotalExpenseBalance(
      currentPeriodData as any[]
    );
    const ebit = grossProfit - operatingExpenses;

    // Adjustments
    const cogsDep = calculateTotalCOGSDepreciationBalance(
      currentPeriodData as any[]
    );
    const genDep = calculateTotalGeneralDepreciationBalance(
      currentPeriodData as any[]
    );
    const amort = calculateTotalAmortizationBalance(currentPeriodData as any[]);

    // Working capital changes
    const ar = calculateAccountsReceivableChange(
      previousPeriodData as any[],
      currentPeriodData as any[]
    ).value;
    const ubr = calculateUnbilledReceivableChange(
      previousPeriodData as any[],
      currentPeriodData as any[]
    ).value;
    const inv = calculateInventoryChange(
      previousPeriodData as any[],
      currentPeriodData as any[]
    ).value;
    const wip = calculateWorkInProgressChange(
      previousPeriodData as any[],
      currentPeriodData as any[]
    ).value;
    const oca = calculateOtherCurrentAssetChange(
      previousPeriodData as any[],
      currentPeriodData as any[]
    ).value;
    const ap = calculateAccountsPayableChange(
      currentPeriodData as any[],
      previousPeriodData as any[]
    ).value;
    const cc = calculateCreditCardChange(
      currentPeriodData as any[],
      previousPeriodData as any[]
    ).value;
    const tl = calculateTaxLiabilityChange(
      previousPeriodData as any[],
      currentPeriodData as any[]
    ).value;
    const dr = calculateDeferredRevenueChange(
      currentPeriodData as any[],
      previousPeriodData as any[]
    ).value;
    const ocl = calculateOtherCurrentLiabilitiesChange(
      currentPeriodData as any[],
      previousPeriodData as any[]
    ).value;

    // Calculate working capital changes total
    const workingCapitalChanges =
      ar + ubr + inv + wip + oca + ap + cc + tl + dr + ocl;

    // Calculate operating cash flow
    const operatingCashFlow =
      ebit + cogsDep + genDep + amort + workingCapitalChanges;

    // Investing activities
    const fa = calculateFixedAssetsChange(
      previousPeriodData as any[],
      currentPeriodData as any[]
    ).value;
    const ia = calculateIntangibleAssetsChange(
      previousPeriodData as any[],
      currentPeriodData as any[]
    ).value;
    const proceeds = calculateOtherIncomeChange(
      previousPeriodData as any[],
      currentPeriodData as any[]
    ).value;
    const onca = calculateOtherNonCurrentAssetsChange(
      previousPeriodData as any[],
      currentPeriodData as any[]
    ).value;

    // Calculate free cash flow
    const freeCashFlow = operatingCashFlow + fa + ia + proceeds + onca;

    // Financing activities
    const stdProceeds = calculateShortTermDebtChange(
      previousPeriodData as any[],
      currentPeriodData as any[]
    ).value;
    const ltdProceeds = calculateLongTermDebtChange(
      previousPeriodData as any[],
      currentPeriodData as any[]
    ).value;
    const equity = calculateEquityChange(
      previousPeriodData as any[],
      currentPeriodData as any[]
    ).value;

    // Calculate net cash flow
    const netCashFlow = freeCashFlow + stdProceeds + ltdProceeds + equity;

    // Calculate closing balance
    const calculatedClosingBalance = beginningCash + netCashFlow;

    return {
      beginningCash,
      endingCash,
      revenue,
      cogs,
      grossProfit,
      operatingExpenses,
      ebit,
      cogsDep,
      genDep,
      amort,
      ar,
      ubr,
      inv,
      wip,
      oca,
      ap,
      cc,
      tl,
      dr,
      ocl,
      workingCapitalChanges,
      operatingCashFlow,
      fa,
      ia,
      proceeds,
      onca,
      freeCashFlow,
      stdProceeds,
      ltdProceeds,
      equity,
      netCashFlow,
      calculatedClosingBalance,
      revenueTransactions,
      cogsTransactions,
      expenseTransactions,
    };
  }, [
    currentPeriodData,
    previousPeriodData,
    savedCashFlowData,
    permissions,
    contextFinancialData,
  ]);

  // Fallback to saved data if no new data is available for owners
  const finalCashFlowData = React.useMemo(() => {
    const isOwner = permissions?.canEdit;

    // If we have calculated data with actual values, use it
    if (cashFlowData && cashFlowData.revenue !== 0) {
      return cashFlowData;
    }

    // If no calculated data and we have saved data, fall back to it (for owners)
    if (
      isOwner &&
      savedCashFlowData &&
      Object.keys(savedCashFlowData).length > 0
    ) {
      return savedCashFlowData;
    }

    // Otherwise use the calculated data (which might be zeros)
    return cashFlowData;
  }, [cashFlowData, savedCashFlowData, permissions]);

  // Create comprehensive table structure including all child rows and transaction details
  const createCompleteTableStructure = (
    dataSource: any,
    expandedSections: any
  ): Row[] => {
    const rows: Row[] = [];

    // Revenue Row
    rows.push({
      label: "Revenue",
      value: dataSource.revenue,
      type: "regular",
      section: "revenue",
      level: 0,
    });

    // Revenue Transaction Details (when expanded)
    if (expandedSections.revenue && dataSource.revenueTransactions) {
      dataSource.revenueTransactions.forEach(
        (transaction: any, idx: number) => {
          rows.push({
            label: transaction.account_name || "Unnamed Account",
            value: parseFloat(transaction.balance || "0"),
            type: "regular",
            section: "revenue",
            level: 1,
            isTransaction: true,
            transactionId: `revenue-${idx}`,
          });
        }
      );
      // Revenue Total Row
      rows.push({
        label: "Total Revenue",
        value: dataSource.revenue,
        type: "summary",
        section: "revenue",
        level: 1,
        isTotal: true,
      });
    }

    // COGS Row
    rows.push({
      label: "Cost of Goods Sold",
      value: -dataSource.cogs,
      type: "regular",
      section: "cogs",
      level: 0,
    });

    // COGS Transaction Details (when expanded)
    if (expandedSections.cogs && dataSource.cogsTransactions) {
      dataSource.cogsTransactions.forEach((transaction: any, idx: number) => {
        rows.push({
          label: transaction.account_name || "Unnamed Account",
          value: -parseFloat(transaction.balance || "0"),
          type: "regular",
          section: "cogs",
          level: 1,
          isTransaction: true,
          transactionId: `cogs-${idx}`,
        });
      });
      // COGS Total Row
      rows.push({
        label: "Total Cost of Goods Sold",
        value: -dataSource.cogs,
        type: "summary",
        section: "cogs",
        level: 1,
        isTotal: true,
      });
    }

    // Gross Profit Row
    rows.push({
      label: "Gross Profit",
      value: dataSource.grossProfit,
      type: "summary",
      level: 0,
    });

    // Operating Expenses Row
    rows.push({
      label: "Operating Expenses",
      value: -dataSource.operatingExpenses,
      type: "regular",
      section: "expenses",
      level: 0,
    });

    // Operating Expenses Transaction Details (when expanded)
    if (expandedSections.expenses && dataSource.expenseTransactions) {
      dataSource.expenseTransactions.forEach(
        (transaction: any, idx: number) => {
          rows.push({
            label: transaction.account_name || "Unnamed Account",
            value: -parseFloat(transaction.balance || "0"),
            type: "regular",
            section: "expenses",
            level: 1,
            isTransaction: true,
            transactionId: `expenses-${idx}`,
          });
        }
      );
      // Operating Expenses Total Row
      rows.push({
        label: "Total Operating Expenses",
        value: -dataSource.operatingExpenses,
        type: "summary",
        section: "expenses",
        level: 1,
        isTotal: true,
      });
    }

    // EBIT Row
    rows.push({
      label: "EBIT",
      value: dataSource.ebit,
      type: "summary",
      level: 0,
    });

    // Operating Activities
    rows.push({
      label: "Depreciation – COGS",
      value: dataSource.cogsDep,
      type: "regular",
      level: 0,
    });
    rows.push({
      label: "Depreciation – General",
      value: dataSource.genDep,
      type: "regular",
      level: 0,
    });
    rows.push({
      label: "Amortisation",
      value: dataSource.amort,
      type: "regular",
      level: 0,
    });
    rows.push({
      label: "Accounts Receivable",
      value: dataSource.ar,
      type: "regular",
      level: 0,
    });
    rows.push({
      label: "Unbilled Receivable",
      value: dataSource.ubr,
      type: "regular",
      level: 0,
    });
    rows.push({
      label: "Inventory",
      value: dataSource.inv,
      type: "regular",
      level: 0,
    });
    rows.push({
      label: "Work in Progress",
      value: dataSource.wip,
      type: "regular",
      level: 0,
    });
    rows.push({
      label: "Other Current Assets",
      value: dataSource.oca,
      type: "regular",
      level: 0,
    });
    rows.push({
      label: "Accounts Payable",
      value: dataSource.ap,
      type: "regular",
      level: 0,
    });
    rows.push({
      label: "Credit Card Liabilities",
      value: dataSource.cc,
      type: "regular",
      level: 0,
    });
    rows.push({
      label: "Tax Liability",
      value: dataSource.tl,
      type: "regular",
      level: 0,
    });
    rows.push({
      label: "Deferred Revenue",
      value: dataSource.dr,
      type: "regular",
      level: 0,
    });
    rows.push({
      label: "Other Current Liabilities",
      value: dataSource.ocl,
      type: "regular",
      level: 0,
    });
    rows.push({
      label: "Operating Cash Flow",
      value: dataSource.operatingCashFlow,
      type: "summary",
      level: 0,
    });

    // Investing Activities
    rows.push({
      label: "Fixed Assets",
      value: dataSource.fa,
      type: "regular",
      level: 0,
    });
    rows.push({
      label: "Intangible Assets",
      value: dataSource.ia,
      type: "regular",
      level: 0,
    });
    rows.push({
      label: "Included in Other Income",
      value: dataSource.proceeds,
      type: "regular",
      level: 0,
    });
    rows.push({
      label: "Other Non-Current Assets",
      value: dataSource.onca,
      type: "regular",
      level: 0,
    });
    rows.push({
      label: "Free Cash Flow",
      value: dataSource.freeCashFlow,
      type: "summary",
      level: 0,
    });

    // Financing Activities
    rows.push({
      label: "Short Term Debt",
      value: dataSource.stdProceeds,
      type: "regular",
      level: 0,
    });
    rows.push({
      label: "Long Term Debt",
      value: dataSource.ltdProceeds,
      type: "regular",
      level: 0,
    });
    rows.push({
      label: "Dividends",
      value: dataSource.equity,
      type: "regular",
      level: 0,
    });
    rows.push({
      label: "Net Cash Flow",
      value: dataSource.netCashFlow,
      type: "summary",
      level: 0,
    });

    return rows;
  };

  // Create cash movements rows from the appropriate data source
  const createCashMovementsRows = (dataSource: any): Row[] => [
    // Income Statement
    { label: "Revenue", value: dataSource.revenue, type: "regular" },
    { label: "Cost of Goods Sold", value: -dataSource.cogs, type: "regular" },
    { label: "Gross Profit", value: dataSource.grossProfit, type: "summary" },
    {
      label: "Operating Expenses",
      value: -dataSource.operatingExpenses,
      type: "regular",
    },
    { label: "EBIT", value: dataSource.ebit, type: "summary" },

    // Operating Activities
    {
      label: "Depreciation – COGS",
      value: dataSource.cogsDep,
      type: "regular",
    },
    {
      label: "Depreciation – General",
      value: dataSource.genDep,
      type: "regular",
    },
    { label: "Amortisation", value: dataSource.amort, type: "regular" },
    { label: "Accounts Receivable", value: dataSource.ar, type: "regular" },
    { label: "Unbilled Receivable", value: dataSource.ubr, type: "regular" },
    { label: "Inventory", value: dataSource.inv, type: "regular" },
    { label: "Work in Progress", value: dataSource.wip, type: "regular" },
    { label: "Other Current Assets", value: dataSource.oca, type: "regular" },
    { label: "Accounts Payable", value: dataSource.ap, type: "regular" },
    { label: "Credit Card Liabilities", value: dataSource.cc, type: "regular" },
    { label: "Tax Liability", value: dataSource.tl, type: "regular" },
    { label: "Deferred Revenue", value: dataSource.dr, type: "regular" },
    {
      label: "Other Current Liabilities",
      value: dataSource.ocl,
      type: "regular",
    },
    {
      label: "Operating Cash Flow",
      value: dataSource.operatingCashFlow,
      type: "summary",
    },

    // Investing Activities
    { label: "Fixed Assets", value: dataSource.fa, type: "regular" },
    { label: "Intangible Assets", value: dataSource.ia, type: "regular" },
    {
      label: "Included in Other Income",
      value: dataSource.proceeds,
      type: "regular",
    },
    {
      label: "Other Non-Current Assets",
      value: dataSource.onca,
      type: "regular",
    },
    {
      label: "Free Cash Flow",
      value: dataSource.freeCashFlow,
      type: "summary",
    },

    // Financing Activities
    {
      label: "Short Term Debt",
      value: dataSource.stdProceeds,
      type: "regular",
    },
    { label: "Long Term Debt", value: dataSource.ltdProceeds, type: "regular" },
    { label: "Dividends", value: dataSource.equity, type: "regular" },
    { label: "Net Cash Flow", value: dataSource.netCashFlow, type: "summary" },
  ];

  // Cash Movements Rows - use comprehensive table structure with all child rows
  // For owners: always try to calculate new data for the selected period
  // For invited users: use saved data since they don't have financial data access
  const isOwner = permissions?.canEdit;
  const shouldUseSavedData = !isOwner || !contextFinancialData;

  const allCashMovementsRows: Row[] =
    shouldUseSavedData &&
    savedCashFlowData &&
    Object.keys(savedCashFlowData).length > 0
      ? createCompleteTableStructure(savedCashFlowData, expandedSections) // Use saved data if available
      : createCompleteTableStructure(finalCashFlowData, expandedSections); // Fall back to calculated data

  // Filter rows based on detail level
  const maxLevel = getMaxLevel(detailLevel);
  const cashMovementsRows: Row[] = allCashMovementsRows.filter((row) => {
    // Always show level 0 rows (main sections)
    if (row.level === 0) return true;
    // Show rows within detail level limit
    if (row.level !== undefined && row.level <= maxLevel) return true;
    // Hide rows beyond detail level
    return false;
  });

  // Determine which data to render - prioritize saved data over calculated data
  // This ensures shared reports show the correct saved data
  // For owners: shows new period data when available, falls back to saved data
  // For invited users: always shows saved data
  // rowsToRender combines the first 5 static rows with filtered cash movements rows
  const rowsToRender: Row[] =
    shouldUseSavedData && savedTableData && savedTableData.length > 0
      ? savedTableData // Use saved data if it exists
      : cashMovementsRows; // Fall back to calculated data

  // Determine which cash flow data to use - prioritize saved data over calculated data
  // This ensures that when we have saved data, we use it completely instead of falling back to calculated data
  const dataToUse =
    shouldUseSavedData &&
    savedCashFlowData &&
    Object.keys(savedCashFlowData).length > 0
      ? savedCashFlowData // Use saved data if it exists
      : finalCashFlowData; // Fall back to calculated data

  // Data persistence logic - capture both table data and complete cash flow data
  React.useEffect(() => {
    if (cashMovementsRows && cashMovementsRows.length > 0 && onDataUpdate) {
      // For owners: always save the current calculated data (new period data)
      // For invited users: save the saved data
      const dataToSave =
        shouldUseSavedData &&
        savedCashFlowData &&
        Object.keys(savedCashFlowData).length > 0
          ? savedCashFlowData
          : finalCashFlowData;

      // Include expanded sections state in the saved data
      const dataWithExpandedState = {
        ...dataToSave,
        expandedSections: expandedSections,
      };

      onDataUpdate(cashMovementsRows, dataWithExpandedState);
    }
  }, [
    cashMovementsRows,
    savedCashFlowData,
    finalCashFlowData,
    expandedSections,
    shouldUseSavedData,
    onDataUpdate,
  ]);

  // Ensure data is saved to the block when it's first created and has no saved data
  React.useEffect(() => {
    if (
      cashMovementsRows &&
      cashMovementsRows.length > 0 &&
      (!savedTableData || savedTableData.length === 0) &&
      onDataUpdate
    ) {
      const dataToSave =
        shouldUseSavedData &&
        savedCashFlowData &&
        Object.keys(savedCashFlowData).length > 0
          ? savedCashFlowData
          : finalCashFlowData;

      // Include expanded sections state in the saved data
      const dataWithExpandedState = {
        ...dataToSave,
        expandedSections: expandedSections,
      };

      onDataUpdate(cashMovementsRows, dataWithExpandedState);
    }
  }, [
    cashMovementsRows,
    savedCashFlowData,
    finalCashFlowData,
    savedTableData,
    expandedSections,
    shouldUseSavedData,
    onDataUpdate,
  ]);

  // Helper function to render transaction details
  const renderTransactionDetails = (transactions: any[], type: string) => {
    return (
      <>
        {transactions.map((transaction, idx) => (
          <tr
            key={`${type}-${idx}`}
            className="text-muted-foreground/70 dark:text-muted-foreground/70"
          >
            <td className="pl-12 pr-4 py-1.5">
              <span className="text-xs text-muted-foreground/80 dark:text-muted-foreground/80">
                {transaction.account_name || "Unnamed Account"}
              </span>
            </td>
            <td className="px-4 py-1.5 text-right font-mono text-xs text-muted-foreground/80 dark:text-muted-foreground/80">
              {formatCurrency(parseFloat(transaction.balance || "0"))}
            </td>
          </tr>
        ))}
      </>
    );
  };

  // Standalone mode: show loading/error states
  if (mode === "standalone") {
    if (loading) {
      return (
        <div className={className}>
          <div className="py-12 text-center text-muted-foreground">
            Loading cash flow data...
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
        mode === "standalone" ? `w-full ${className}` : "report-section h-full"
      }
    >
      {/* Header - different for block vs standalone mode */}
      {mode === "standalone" && showExportButtons ? (
        <div className="flex justify-between items-center px-2 py-6 border-b">
          <h1 className="text-2xl font-bold tracking-tight">
            CASH FLOW STATEMENT
          </h1>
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
              onClick={() => {
                /* TODO: Add export logic */
              }}
              className="flex items-center px-4 py-2 text-sm bg-purple-600 hover:bg-purple-700 text-white border-0 rounded-md transition-colors duration-200 shadow-sm hover:shadow-md"
            >
              <ArrowDownTrayIcon className="h-4 w-4 mr-2" />
              Export
            </button>
          </div>
        </div>
      ) : mode === "standalone" ? (
        <div className="pb-4">
          {canEdit ? (
            <EditableContent
              loggedIn={loggedIn}
              canEdit={canEdit}
              initialValue={title || "Cash Flow Statement"}
              onSave={(val) => onContentChange?.("cashFlowTitle", val)}
              className="text-2xl font-bold text-foreground"
              isTitle={true}
            />
          ) : (
            <div className="text-2xl font-bold text-foreground">
              {title || "Cash Flow Statement"}
            </div>
          )}
          {canEdit ? (
            <EditableContent
              loggedIn={loggedIn}
              canEdit={canEdit}
              initialValue={description || ""}
              onSave={(val) => onContentChange?.("cashFlowDescription", val)}
              className="text-sm text-muted-foreground mt-1"
              isTitle={false}
            />
          ) : description ? (
            <div className="text-sm text-muted-foreground mt-1">
              {description}
            </div>
          ) : null}
        </div>
      ) : null}
      {/* Check if we have saved data or can calculate from current data */}
      {mode === "block" &&
      (!savedCashFlowData || Object.keys(savedCashFlowData).length === 0) &&
      previousPeriodData.length === 0 ? (
        <div className="p-6 text-center text-yellow-600 dark:text-yellow-400">
          Cannot calculate cash flow for this period - No previous month data
          available.
        </div>
      ) : mode === "standalone" && previousPeriodData.length === 0 ? (
        <div className="p-6 text-center text-yellow-600 dark:text-yellow-400">
          Cannot calculate cash flow for this period - No previous month data
          available.
        </div>
      ) : (
        <div className="py-6">
          {/* Opening Balance */}
          <div className="border-t-2 border-b-2 border-slate-800 dark:border-white py-3 flex justify-between items-center mb-4">
            <div className="text-foreground dark:text-white font-bold text-lg px-4">
              {canEdit ? (
                <EditableContent
                  loggedIn={loggedIn}
                  canEdit={canEdit}
                  initialValue={reportData.cashFlowOpeningBalanceTitle}
                  onSave={(val) =>
                    onContentChange?.("cashFlowOpeningBalanceTitle", val)
                  }
                  className="text-foreground font-bold text-lg dark:text-white"
                  isTitle={true}
                />
              ) : (
                <span className="text-foreground font-bold text-lg dark:text-white">
                  {reportData.cashFlowOpeningBalanceTitle}
                </span>
              )}
            </div>
            <div className="text-foreground font-bold text-lg px-4 dark:text-white">
              {formatCurrency(dataToUse.beginningCash)}
            </div>
          </div>

          {/* Cash Movements Table */}
          <div className="mb-4 overflow-x-auto rounded-md border bg-white">
            <div className="min-w-[640px] md:min-w-max">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-white z-10">
                  <tr className="border-t-2 border-b-2 border-border">
                    <th className="px-2 md:px-4 py-3 text-left font-semibold text-foreground text-xs uppercase tracking-wide">
                      Account
                    </th>
                    <th className="px-2 md:px-4 py-3 text-right font-semibold text-foreground text-xs uppercase tracking-wide">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {/* Revenue Row with Expand/Collapse */}
                  <tr
                    className="cursor-pointer hover:bg-muted/50 dark:hover:bg-muted/50 transition-colors"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSection("revenue");
                    }}
                    onMouseDown={(e) => e.stopPropagation()}
                  >
                    <td className="px-2 md:px-4 py-1.5 md:py-2">
                      <div className="flex items-center">
                        {expandedSections.revenue ? (
                          <ChevronDownIcon className="h-3 w-3 mr-3 text-slate-400" />
                        ) : (
                          <ChevronRightIcon className="h-3 w-3 mr-3 text-slate-400" />
                        )}
                        {canEdit ? (
                          <EditableContent
                            loggedIn={loggedIn}
                            canEdit={canEdit}
                            initialValue={reportData.cashFlowRevenueTitle}
                            onSave={(val) =>
                              onContentChange?.("cashFlowRevenueTitle", val)
                            }
                            className="text-sm text-foreground dark:text-foreground"
                            isTitle={true}
                          />
                        ) : (
                          <span className="text-sm text-foreground dark:text-foreground">
                            {reportData.cashFlowRevenueTitle}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 md:px-4 py-1.5 md:py-2 text-right font-mono text-sm">
                      {!expandedSections.revenue &&
                        formatCurrency(dataToUse.revenue)}
                    </td>
                  </tr>
                  {expandedSections.revenue && (
                    <>
                      {renderTransactionDetails(
                        dataToUse.revenueTransactions,
                        "revenue"
                      )}
                      <tr className="font-semibold text-foreground dark:text-foreground border-t border-b border-border dark:border-border">
                        <td className="pl-8 pr-4 py-1.5">
                          <span className="text-xs uppercase tracking-wide font-medium">
                            Total Revenue
                          </span>
                        </td>
                        <td className="px-4 py-1.5 text-right font-mono text-xs font-semibold">
                          {formatCurrency(dataToUse.revenue)}
                        </td>
                      </tr>
                    </>
                  )}

                  {/* COGS Row with Expand/Collapse */}
                  <tr
                    className="cursor-pointer hover:bg-muted/50 dark:hover:bg-muted/50 transition-colors"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSection("cogs");
                    }}
                    onMouseDown={(e) => e.stopPropagation()}
                  >
                    <td className="px-2 md:px-4 py-1.5 md:py-2">
                      <div className="flex items-center">
                        {expandedSections.cogs ? (
                          <ChevronDownIcon className="h-3 w-3 mr-3 text-slate-400" />
                        ) : (
                          <ChevronRightIcon className="h-3 w-3 mr-3 text-slate-400" />
                        )}
                        {canEdit ? (
                          <EditableContent
                            canEdit={canEdit}
                            loggedIn={loggedIn}
                            initialValue={reportData.cashFlowCOGSTitle}
                            onSave={(val) =>
                              onContentChange?.("cashFlowCOGSTitle", val)
                            }
                            className="text-sm text-foreground dark:text-foreground"
                            isTitle={true}
                          />
                        ) : (
                          <span className="text-sm text-foreground dark:text-foreground">
                            {reportData.cashFlowCOGSTitle}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 md:px-4 py-1.5 md:py-2 text-right font-mono text-sm">
                      {!expandedSections.cogs &&
                        formatCurrency(-dataToUse.cogs)}
                    </td>
                  </tr>
                  {expandedSections.cogs && (
                    <>
                      {renderTransactionDetails(
                        dataToUse.cogsTransactions,
                        "cogs"
                      )}
                      <tr className="font-semibold text-foreground dark:text-foreground border-t border-b border-border dark:border-border">
                        <td className="pl-8 pr-4 py-1.5">
                          <span className="text-xs uppercase tracking-wide font-medium">
                            Total Cost of Goods Sold
                          </span>
                        </td>
                        <td className="px-4 py-1.5 text-right font-mono text-xs font-semibold">
                          {formatCurrency(-dataToUse.cogs)}
                        </td>
                      </tr>
                    </>
                  )}

                  {/* Gross Profit Row */}
                  <tr className="font-semibold text-foreground dark:text-foreground border-t border-b border-border dark:border-border">
                    <td className="px-2 md:px-4 py-1.5 md:py-2">
                      {canEdit ? (
                        <EditableContent
                          canEdit={canEdit}
                          loggedIn={loggedIn}
                          initialValue={reportData.cashFlowGrossProfitTitle}
                          onSave={(val) =>
                            onContentChange?.("cashFlowGrossProfitTitle", val)
                          }
                          className="text-sm uppercase tracking-wide font-medium"
                          isTitle={true}
                        />
                      ) : (
                        <span className="text-sm uppercase tracking-wide font-medium">
                          {reportData.cashFlowGrossProfitTitle}
                        </span>
                      )}
                    </td>
                    <td className="px-2 md:px-4 py-1.5 md:py-2 text-right font-mono text-sm font-semibold">
                      {formatCurrency(dataToUse.grossProfit)}
                    </td>
                  </tr>

                  {/* Operating Expenses Row with Expand/Collapse */}
                  <tr
                    className="cursor-pointer hover:bg-muted/50 dark:hover:bg-muted/50 transition-colors"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSection("expenses");
                    }}
                    onMouseDown={(e) => e.stopPropagation()}
                  >
                    <td className="px-2 md:px-4 py-1.5 md:py-2">
                      <div className="flex items-center">
                        {expandedSections.expenses ? (
                          <ChevronDownIcon className="h-3 w-3 mr-3 text-slate-400" />
                        ) : (
                          <ChevronRightIcon className="h-3 w-3 mr-3 text-slate-400" />
                        )}
                        {canEdit ? (
                          <EditableContent
                            canEdit={canEdit}
                            loggedIn={loggedIn}
                            initialValue={
                              reportData.cashFlowOperatingExpensesTitle
                            }
                            onSave={(val) =>
                              onContentChange?.(
                                "cashFlowOperatingExpensesTitle",
                                val
                              )
                            }
                            className="text-sm text-foreground dark:text-foreground"
                            isTitle={true}
                          />
                        ) : (
                          <span className="text-sm text-foreground dark:text-foreground">
                            {reportData.cashFlowOperatingExpensesTitle}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 md:px-4 py-1.5 md:py-2 text-right font-mono text-sm">
                      {!expandedSections.expenses &&
                        formatCurrency(-dataToUse.operatingExpenses)}
                    </td>
                  </tr>
                  {expandedSections.expenses && (
                    <>
                      {renderTransactionDetails(
                        dataToUse.expenseTransactions,
                        "expenses"
                      )}
                      <tr className="font-semibold text-foreground dark:text-foreground border-t border-b border-border dark:border-border">
                        <td className="pl-8 pr-4 py-1.5">
                          <span className="text-xs uppercase tracking-wide font-medium">
                            Total Operating Expenses
                          </span>
                        </td>
                        <td className="px-4 py-1.5 text-right font-mono text-xs font-semibold">
                          {formatCurrency(-dataToUse.operatingExpenses)}
                        </td>
                      </tr>
                    </>
                  )}

                  {/* EBIT Row */}
                  <tr className="font-semibold text-foreground dark:text-foreground border-t border-b border-border dark:border-border">
                    <td className="px-2 md:px-4 py-1.5 md:py-2">
                      {canEdit ? (
                        <EditableContent
                          canEdit={canEdit}
                          loggedIn={loggedIn}
                          initialValue={reportData.cashFlowEBITTitle}
                          onSave={(val) =>
                            onContentChange?.("cashFlowEBITTitle", val)
                          }
                          className="text-sm uppercase tracking-wide font-medium"
                          isTitle={true}
                        />
                      ) : (
                        <span className="text-sm uppercase tracking-wide font-medium">
                          {reportData.cashFlowEBITTitle}
                        </span>
                      )}
                    </td>
                    <td className="px-2 md:px-4 py-1.5 md:py-2 text-right font-mono text-sm font-semibold">
                      {formatCurrency(dataToUse.ebit)}
                    </td>
                  </tr>

                  {/* Rest of the cash flow items */}
                  {rowsToRender.slice(5).map((row, idx) => (
                    <tr key={idx} className={getRowStyling(row)}>
                      <td className="px-2 md:px-4 py-1.5 md:py-2">
                        {canEdit ? (
                          <EditableContent
                            canEdit={canEdit}
                            loggedIn={loggedIn}
                            initialValue={
                              row.label === "Depreciation – COGS"
                                ? reportData.cashFlowDepreciationCOGSTitle
                                : row.label === "Depreciation – General"
                                ? reportData.cashFlowDepreciationGeneralTitle
                                : row.label === "Amortisation"
                                ? reportData.cashFlowAmortisationTitle
                                : row.label === "Accounts Receivable"
                                ? reportData.cashFlowAccountsReceivableTitle
                                : row.label === "Unbilled Receivable"
                                ? reportData.cashFlowUnbilledReceivableTitle
                                : row.label === "Inventory"
                                ? reportData.cashFlowInventoryTitle
                                : row.label === "Work in Progress"
                                ? reportData.cashFlowWorkInProgressTitle
                                : row.label === "Other Current Assets"
                                ? reportData.cashFlowOtherCurrentAssetsTitle
                                : row.label === "Accounts Payable"
                                ? reportData.cashFlowAccountsPayableTitle
                                : row.label === "Credit Card Liabilities"
                                ? reportData.cashFlowCreditCardLiabilitiesTitle
                                : row.label === "Tax Liability"
                                ? reportData.cashFlowTaxLiabilityTitle
                                : row.label === "Deferred Revenue"
                                ? reportData.cashFlowDeferredRevenueTitle
                                : row.label === "Other Current Liabilities"
                                ? reportData.cashFlowOtherCurrentLiabilitiesTitle
                                : row.label === "Operating Cash Flow"
                                ? reportData.cashFlowOperatingCashFlowTitle
                                : row.label === "Fixed Assets"
                                ? reportData.cashFlowFixedAssetsTitle
                                : row.label === "Intangible Assets"
                                ? reportData.cashFlowIntangibleAssetsTitle
                                : row.label === "Included in Other Income"
                                ? reportData.cashFlowIncludedInOtherIncomeTitle
                                : row.label === "Other Non-Current Assets"
                                ? reportData.cashFlowOtherNonCurrentAssetsTitle
                                : row.label === "Free Cash Flow"
                                ? reportData.cashFlowFreeCashFlowTitle
                                : row.label === "Short Term Debt"
                                ? reportData.cashFlowShortTermDebtTitle
                                : row.label === "Long Term Debt"
                                ? reportData.cashFlowLongTermDebtTitle
                                : row.label === "Dividends"
                                ? reportData.cashFlowDividendsTitle
                                : row.label === "Net Cash Flow"
                                ? reportData.cashFlowNetCashFlowTitle
                                : row.label
                            }
                            onSave={(val) => {
                              const propertyMap: Record<
                                string,
                                keyof typeof reportData
                              > = {
                                "Depreciation – COGS":
                                  "cashFlowDepreciationCOGSTitle",
                                "Depreciation – General":
                                  "cashFlowDepreciationGeneralTitle",
                                Amortisation: "cashFlowAmortisationTitle",
                                "Accounts Receivable":
                                  "cashFlowAccountsReceivableTitle",
                                "Unbilled Receivable":
                                  "cashFlowUnbilledReceivableTitle",
                                Inventory: "cashFlowInventoryTitle",
                                "Work in Progress":
                                  "cashFlowWorkInProgressTitle",
                                "Other Current Assets":
                                  "cashFlowOtherCurrentAssetsTitle",
                                "Accounts Payable":
                                  "cashFlowAccountsPayableTitle",
                                "Credit Card Liabilities":
                                  "cashFlowCreditCardLiabilitiesTitle",
                                "Tax Liability": "cashFlowTaxLiabilityTitle",
                                "Deferred Revenue":
                                  "cashFlowDeferredRevenueTitle",
                                "Other Current Liabilities":
                                  "cashFlowOtherCurrentLiabilitiesTitle",
                                "Operating Cash Flow":
                                  "cashFlowOperatingCashFlowTitle",
                                "Fixed Assets": "cashFlowFixedAssetsTitle",
                                "Intangible Assets":
                                  "cashFlowIntangibleAssetsTitle",
                                "Included in Other Income":
                                  "cashFlowIncludedInOtherIncomeTitle",
                                "Other Non-Current Assets":
                                  "cashFlowOtherNonCurrentAssetsTitle",
                                "Free Cash Flow": "cashFlowFreeCashFlowTitle",
                                "Short Term Debt": "cashFlowShortTermDebtTitle",
                                "Long Term Debt": "cashFlowLongTermDebtTitle",
                                Dividends: "cashFlowDividendsTitle",
                                "Net Cash Flow": "cashFlowNetCashFlowTitle",
                              };
                              const property = propertyMap[row.label];
                              if (property) {
                                onContentChange?.(property, val);
                              }
                            }}
                            className={`text-sm ${
                              row.type === "summary"
                                ? "uppercase tracking-wide font-medium"
                                : "text-slate-600 dark:text-slate-400"
                            }`}
                            isTitle={true}
                          />
                        ) : (
                          <span
                            className={`text-sm ${
                              row.type === "summary"
                                ? "uppercase tracking-wide font-medium"
                                : "text-slate-600 dark:text-slate-400"
                            }`}
                          >
                            {row.label === "Depreciation – COGS"
                              ? reportData.cashFlowDepreciationCOGSTitle
                              : row.label === "Depreciation – General"
                              ? reportData.cashFlowDepreciationGeneralTitle
                              : row.label === "Amortisation"
                              ? reportData.cashFlowAmortisationTitle
                              : row.label === "Accounts Receivable"
                              ? reportData.cashFlowAccountsReceivableTitle
                              : row.label === "Unbilled Receivable"
                              ? reportData.cashFlowUnbilledReceivableTitle
                              : row.label === "Inventory"
                              ? reportData.cashFlowInventoryTitle
                              : row.label === "Work in Progress"
                              ? reportData.cashFlowWorkInProgressTitle
                              : row.label === "Other Current Assets"
                              ? reportData.cashFlowOtherCurrentAssetsTitle
                              : row.label === "Accounts Payable"
                              ? reportData.cashFlowAccountsPayableTitle
                              : row.label === "Credit Card Liabilities"
                              ? reportData.cashFlowCreditCardLiabilitiesTitle
                              : row.label === "Tax Liability"
                              ? reportData.cashFlowTaxLiabilityTitle
                              : row.label === "Deferred Revenue"
                              ? reportData.cashFlowDeferredRevenueTitle
                              : row.label === "Other Current Liabilities"
                              ? reportData.cashFlowOtherCurrentLiabilitiesTitle
                              : row.label === "Operating Cash Flow"
                              ? reportData.cashFlowOperatingCashFlowTitle
                              : row.label === "Fixed Assets"
                              ? reportData.cashFlowFixedAssetsTitle
                              : row.label === "Intangible Assets"
                              ? reportData.cashFlowIntangibleAssetsTitle
                              : row.label === "Included in Other Income"
                              ? reportData.cashFlowIncludedInOtherIncomeTitle
                              : row.label === "Other Non-Current Assets"
                              ? reportData.cashFlowOtherNonCurrentAssetsTitle
                              : row.label === "Free Cash Flow"
                              ? reportData.cashFlowFreeCashFlowTitle
                              : row.label === "Short Term Debt"
                              ? reportData.cashFlowShortTermDebtTitle
                              : row.label === "Long Term Debt"
                              ? reportData.cashFlowLongTermDebtTitle
                              : row.label === "Dividends"
                              ? reportData.cashFlowDividendsTitle
                              : row.label === "Net Cash Flow"
                              ? reportData.cashFlowNetCashFlowTitle
                              : row.label}
                          </span>
                        )}
                      </td>
                      <td className="px-2 md:px-4 py-1.5 md:py-2 text-right font-mono text-sm">
                        <span
                          className={
                            row.type === "summary" ? "font-semibold" : ""
                          }
                        >
                          {formatCurrency(row.value)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Closing Balance */}
          <div className="border-t-2 border-b-2 border-border py-3 flex justify-between items-center">
            <div className="text-foreground font-bold text-lg px-4">
              {canEdit ? (
                <EditableContent
                  canEdit={canEdit}
                  loggedIn={loggedIn}
                  initialValue={reportData.cashFlowClosingBalanceTitle}
                  onSave={(val) =>
                    onContentChange?.("cashFlowClosingBalanceTitle", val)
                  }
                  className="text-foreground dark:text-foreground font-bold text-lg"
                  isTitle={true}
                />
              ) : (
                <span className="text-foreground dark:text-foreground font-bold text-lg">
                  {reportData.cashFlowClosingBalanceTitle}
                </span>
              )}
            </div>
            <div className="text-foreground font-bold text-lg px-4">
              {formatCurrency(dataToUse.calculatedClosingBalance)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
