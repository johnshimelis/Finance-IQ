import React, { useState } from "react";
import EditableCard from "../EditableCard";
import EditableContent from "../EditableContent";
import { defaultReportData } from "../../constants/reportTemplate";
import { type SelectedPeriod } from "../../utils/financialDataService";
import { formatCurrency } from "@/lib/utils";
import { ChevronDownIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import { useFinanceData } from "../../contexts/FinanceDataContext";
import {
  aggregateFinancialData,
  getAggregatedPeriodKeys,
  convertComparativeToPeriodKey,
  formatPeriodDisplay,
} from "../../utils/topAccountsUtils";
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
  canEdit?: boolean;
  loggedIn?: boolean;
  reportData: typeof defaultReportData;
  onContentChange: (
    field: keyof typeof defaultReportData,
    value: string
  ) => void;
  selectedPeriod: SelectedPeriod;
  onDataUpdate?: (tableData: any[], cashFlowData?: any) => void;
  savedTableData?: any[];
  savedCashFlowData?: any;
  permissions?: any;
  aggregationMode?: "month" | "quarter" | "year";
  hideDefaultTitles?: boolean;
  financialsTitle?: string;
  onFinancialsTitleChange?: (value: string) => void;
  selectedColor?: string; // Background color for the date column
  selectedComparatives?: string[]; // Array of comparative selections like ["actuals-Last year", "budget-YTD"]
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
}

// Helper function to get font weight and styling based on row type
const getRowStyling = (row: any) => {
  if (row.isTotal) {
    return 'font-semibold text-foreground dark:text-foreground border-t border-b border-border dark:border-border'
  }
  return "text-muted-foreground dark:text-muted-foreground dark:text-white";
};

export default function CashFlowSection({
  canEdit,
  loggedIn = true,
  reportData,
  onContentChange,
  selectedPeriod,
  onDataUpdate,
  savedTableData,
  savedCashFlowData,
  permissions,
  aggregationMode = "month",
  hideDefaultTitles = false,
  financialsTitle,
  onFinancialsTitleChange,
  selectedColor,
  selectedComparatives = [],
}: CashFlowSectionProps) {
  // Debug: Log selectedColor and selectedComparatives to verify they're being passed
  React.useEffect(() => {
    console.log("🎨 CashFlowSection - selectedColor received:", selectedColor, "Type:", typeof selectedColor);
    if (selectedColor) {
      console.log("🎨 CashFlowSection - Color will be applied to amount column with value:", selectedColor);
    }
    console.log("📊 CashFlowSection - selectedComparatives received:", selectedComparatives, "Length:", selectedComparatives?.length || 0);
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
  
  // Get financial data from context
  const { financialData: contextFinancialData } = useFinanceData();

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
    console.log(
      `Previous month calculation: Current=${period.month}/${period.year} -> Previous=${previousMonthKey}`
    );

    return previousMonthKey;
  };

  // Get current period data from context based on selectedPeriod
  const currentPeriodData = React.useMemo(() => {
    if (!contextFinancialData) return [];

    // Get the data for the currently selected period
    const currentPeriodKey = getCurrentPeriodKey(selectedPeriod);
    return contextFinancialData[currentPeriodKey] || [];
  }, [contextFinancialData, selectedPeriod]);

  // Get previous period data from context
  const previousPeriodData = React.useMemo(() => {
    if (!contextFinancialData) return [];

    // Get the data for the previous period
    const previousPeriodKey = getPreviousMonthKey(selectedPeriod);
    let data = contextFinancialData[previousPeriodKey] || [];

    // If no data found and we're in January 2025, explicitly try December 2024
    if (
      data.length === 0 &&
      selectedPeriod.month === "1" &&
      selectedPeriod.year === "2025"
    ) {
      console.log(
        "No data found for previous month, trying december-2024 explicitly"
      );
      data = contextFinancialData["december-2024"] || [];
    }

    // If still no data, try a few more previous months
    if (data.length === 0) {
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
        console.log(`Trying fallback month: ${testKey}`);
        data = contextFinancialData[testKey] || [];

        if (data.length > 0) {
          console.log(`Found data in fallback month: ${testKey}`);
          break;
        }
      }
    }

    console.log(
      `Previous period data found: ${data.length} entries for key: ${previousPeriodKey}`
    );
    return data;
  }, [contextFinancialData, selectedPeriod]);

  // Get current period key for comparative calculations
  const currentPeriodKey = React.useMemo(() => {
    return getCurrentPeriodKey(selectedPeriod);
  }, [selectedPeriod]);

  // Get aggregated financial data
  const aggregatedFinancialData = React.useMemo(() => {
    if (!contextFinancialData) return null;
    if (aggregationMode === "month") return contextFinancialData;
    return aggregateFinancialData(contextFinancialData, aggregationMode);
  }, [contextFinancialData, aggregationMode]);

  // Convert selectedComparatives to period keys and labels
  const comparativeColumns = React.useMemo(() => {
    if (!selectedComparatives || selectedComparatives.length === 0 || !currentPeriodKey || !contextFinancialData) {
      return [];
    }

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
          return {
            key: comparativeKey,
            periodKey: result.periodKey,
            label: result.label,
          };
        }
        return null;
      })
      .filter((col): col is { key: string; periodKey: string; label: string } => col !== null);
    
    return columns;
  }, [selectedComparatives, currentPeriodKey, contextFinancialData, aggregationMode]);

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
      console.log("Cash Flow: Using saved data for calculations");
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
      console.log("Cash Flow: Using calculated data for new period");
      return cashFlowData;
    }

    // If no calculated data and we have saved data, fall back to it (for owners)
    if (
      isOwner &&
      savedCashFlowData &&
      Object.keys(savedCashFlowData).length > 0
    ) {
      console.log(
        "Cash Flow: No data for new period, falling back to saved data"
      );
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

  console.log("Cash Flow: Data source decision:", {
    isOwner,
    hasFinancialData: !!contextFinancialData,
    hasSelectedPeriod: !!selectedPeriod,
    hasSavedCashFlowData: !!savedCashFlowData?.length,
    hasSavedTableData: !!savedTableData?.length,
    shouldUseSavedData,
    willCalculateNew: !shouldUseSavedData,
  });

  const cashMovementsRows: Row[] =
    shouldUseSavedData &&
      savedCashFlowData &&
      Object.keys(savedCashFlowData).length > 0
      ? createCompleteTableStructure(savedCashFlowData, expandedSections) // Use saved data if available
      : createCompleteTableStructure(finalCashFlowData, expandedSections); // Fall back to calculated data

  // Determine which data to render - prioritize saved data over calculated data
  // This ensures shared reports show the correct saved data
  // For owners: shows new period data when available, falls back to saved data
  // For invited users: always shows saved data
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
      console.log(
        "Cash Flow: Capturing data for persistence:",
        cashMovementsRows.length,
        "rows"
      );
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
      console.log(
        "Cash Flow: Initializing block with calculated data:",
        cashMovementsRows.length,
        "rows"
      );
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
          <tr key={`${type}-${idx}`} className="text-muted-foreground/70 dark:text-muted-foreground/70">
            <td className="pl-12 pr-4 py-1.5">
              <span className="text-xs text-muted-foreground/80 dark:text-muted-foreground/80">{transaction.account_name || 'Unnamed Account'}</span>
            </td>
            <td className="px-4 py-1.5 text-right font-mono text-xs text-muted-foreground/80 dark:text-muted-foreground/80">
              {formatCurrency(parseFloat(transaction.balance || '0'))}
            </td>
            {/* Comparative columns for transaction details */}
            {comparativeColumns.map((col) => (
              <td
                key={col.key}
                className="px-4 py-1.5 text-right font-mono text-xs text-muted-foreground/80 dark:text-muted-foreground/80"
              >
                {formatCurrency(0)}
              </td>
            ))}
          </tr>
        ))}
      </>
    );
  };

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
        loggedIn={loggedIn}
        canEdit={canEdit}
        title={
          hideDefaultTitles
            ? ""
            : reportData.cashFlowTitle || "Cash Flow Statement Analysis"
        }
        description={
          reportData.cashFlowDescription || "Cash flow analysis by activity type"
        }
        onTitleChange={(value) => onContentChange("cashFlowTitle", value)}
        onDescriptionChange={(value) =>
          onContentChange("cashFlowDescription", value)
        }
        className="w-full"
      >
        {/* Check if we have saved data or can calculate from current data */}
        {(!savedCashFlowData || Object.keys(savedCashFlowData).length === 0) &&
          previousPeriodData.length === 0 ? (
          <div className="p-6 text-center text-yellow-600 dark:text-yellow-400">
            Cannot calculate cash flow for this period - No previous month data
            available.
          </div>
        ) : (
          <div className="py-6">
          {/* Opening Balance */}
          <div className="border-t-2 border-b-2 border-slate-800 dark:border-white py-3 flex justify-between items-center mb-4">
            <div className="text-foreground dark:text-white font-bold text-lg px-4">
              <EditableContent
                loggedIn={loggedIn}
                canEdit={canEdit}
                initialValue={reportData.cashFlowOpeningBalanceTitle}
                onSave={val => onContentChange('cashFlowOpeningBalanceTitle', val)}
                className="text-foreground font-bold text-lg dark:text-white"
                isTitle={true}
              />
            </div>
            <div className="text-foreground font-bold text-lg px-4 dark:text-white">
              {formatCurrency(dataToUse.beginningCash)}
            </div>
          </div>

          {/* Cash Movements Table */}
          <div className="mb-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-t-2 border-b-2 border-border dark:border-border">
                  <th className="px-4 py-3 text-left font-semibold text-foreground dark:text-foreground text-xs uppercase tracking-wide">
                    Account
                  </th>
                  <th 
                    className="px-4 py-3 text-right font-semibold text-foreground dark:text-foreground text-xs uppercase tracking-wide"
                    style={amountColumnStyle}
                  >
                    Amount
                  </th>
                  {/* Comparative columns */}
                  {comparativeColumns.map((col) => (
                    <th
                      key={col.key}
                      className="px-4 py-3 text-right font-semibold text-foreground dark:text-foreground text-xs uppercase tracking-wide"
                    >
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {/* Revenue Row with Expand/Collapse */}
                <tr className="cursor-pointer hover:bg-muted/50 dark:hover:bg-muted/50 transition-colors" onClick={(e) => { e.stopPropagation(); toggleSection('revenue'); }} onMouseDown={(e) => e.stopPropagation()}>
                  <td className="px-4 py-2">
                    <div className="flex items-center">
                      {expandedSections.revenue ?
                        <ChevronDownIcon className="h-3 w-3 mr-3 text-slate-400" /> :
                        <ChevronRightIcon className="h-3 w-3 mr-3 text-slate-400" />
                      }
                      <EditableContent
                        loggedIn={loggedIn}
                        canEdit={canEdit}
                        initialValue={reportData.cashFlowRevenueTitle}
                        onSave={val => onContentChange('cashFlowRevenueTitle', val)}
                        className="text-sm text-foreground dark:text-foreground"
                        isTitle={true}
                      />
                    </div>
                  </td>
                  <td 
                    className="px-4 py-2 text-right font-mono text-sm"
                    style={amountColumnStyle}
                  >
                    {!expandedSections.revenue &&
                      formatCurrency(dataToUse.revenue)}
                  </td>
                  {/* Comparative columns */}
                  {comparativeColumns.map((col) => (
                    <td
                      key={col.key}
                      className="px-4 py-2 text-right font-mono text-sm"
                    >
                      {!expandedSections.revenue && formatCurrency(0)}
                    </td>
                  ))}
                </tr>
                {expandedSections.revenue && (
                  <>
                    {renderTransactionDetails(dataToUse.revenueTransactions, 'revenue')}
                    <tr className="font-semibold text-foreground dark:text-foreground border-t border-b border-border dark:border-border">
                      <td className="pl-8 pr-4 py-1.5">
                        <span className="text-xs uppercase tracking-wide font-medium">
                          Total Revenue
                        </span>
                      </td>
                      <td 
                        className="px-4 py-1.5 text-right font-mono text-xs font-semibold"
                        style={amountColumnStyle}
                      >
                        {formatCurrency(dataToUse.revenue)}
                      </td>
                      {/* Comparative columns */}
                      {comparativeColumns.map((col) => (
                        <td
                          key={col.key}
                          className="px-4 py-1.5 text-right font-mono text-xs font-semibold"
                        >
                          {formatCurrency(0)}
                        </td>
                      ))}
                    </tr>
                  </>
                )}

                {/* COGS Row with Expand/Collapse */}
                <tr className="cursor-pointer hover:bg-muted/50 dark:hover:bg-muted/50 transition-colors" onClick={(e) => { e.stopPropagation(); toggleSection('cogs'); }} onMouseDown={(e) => e.stopPropagation()}>
                  <td className="px-4 py-2">
                    <div className="flex items-center">
                      {expandedSections.cogs ?
                        <ChevronDownIcon className="h-3 w-3 mr-3 text-slate-400" /> :
                        <ChevronRightIcon className="h-3 w-3 mr-3 text-slate-400" />
                      }
                      <EditableContent
                        canEdit={canEdit}
                        loggedIn={loggedIn}
                        initialValue={reportData.cashFlowCOGSTitle}
                        onSave={val => onContentChange('cashFlowCOGSTitle', val)}
                        className="text-sm text-foreground dark:text-foreground"
                        isTitle={true}
                      />
                    </div>
                  </td>
                  <td 
                    className="px-4 py-2 text-right font-mono text-sm"
                    style={amountColumnStyle}
                  >
                    {!expandedSections.cogs && formatCurrency(-dataToUse.cogs)}
                  </td>
                  {/* Comparative columns */}
                  {comparativeColumns.map((col) => (
                    <td
                      key={col.key}
                      className="px-4 py-2 text-right font-mono text-sm"
                    >
                      {!expandedSections.cogs && formatCurrency(0)}
                    </td>
                  ))}
                </tr>
                {expandedSections.cogs && (
                  <>
                    {renderTransactionDetails(dataToUse.cogsTransactions, 'cogs')}
                    <tr className="font-semibold text-foreground dark:text-foreground border-t border-b border-border dark:border-border">
                      <td className="pl-8 pr-4 py-1.5">
                        <span className="text-xs uppercase tracking-wide font-medium">
                          Total Cost of Goods Sold
                        </span>
                      </td>
                      <td 
                        className="px-4 py-1.5 text-right font-mono text-xs font-semibold"
                        style={amountColumnStyle}
                      >
                        {formatCurrency(-dataToUse.cogs)}
                      </td>
                      {/* Comparative columns */}
                      {comparativeColumns.map((col) => (
                        <td
                          key={col.key}
                          className="px-4 py-1.5 text-right font-mono text-xs font-semibold"
                        >
                          {formatCurrency(0)}
                        </td>
                      ))}
                    </tr>
                  </>
                )}

                {/* Gross Profit Row */}
                <tr className="font-semibold text-foreground dark:text-foreground border-t border-b border-border dark:border-border">
                  <td className="px-4 py-2">
                    <EditableContent
                      canEdit={canEdit}
                      loggedIn={loggedIn}
                      initialValue={reportData.cashFlowGrossProfitTitle}
                      onSave={(val) =>
                        onContentChange("cashFlowGrossProfitTitle", val)
                      }
                      className="text-sm uppercase tracking-wide font-medium"
                      isTitle={true}
                    />
                  </td>
                  <td 
                    className="px-4 py-2 text-right font-mono text-sm font-semibold"
                    style={amountColumnStyle}
                  >
                    {formatCurrency(dataToUse.grossProfit)}
                  </td>
                  {/* Comparative columns */}
                  {comparativeColumns.map((col) => (
                    <td
                      key={col.key}
                      className="px-4 py-2 text-right font-mono text-sm font-semibold"
                    >
                      {formatCurrency(0)}
                    </td>
                  ))}
                </tr>

                {/* Operating Expenses Row with Expand/Collapse */}
                <tr className="cursor-pointer hover:bg-muted/50 dark:hover:bg-muted/50 transition-colors" onClick={(e) => { e.stopPropagation(); toggleSection('expenses'); }} onMouseDown={(e) => e.stopPropagation()}>
                  <td className="px-4 py-2">
                    <div className="flex items-center">
                      {expandedSections.expenses ?
                        <ChevronDownIcon className="h-3 w-3 mr-3 text-slate-400" /> :
                        <ChevronRightIcon className="h-3 w-3 mr-3 text-slate-400" />
                      }
                      < EditableContent
                        canEdit={canEdit}
                        loggedIn={loggedIn}
                        initialValue={reportData.cashFlowOperatingExpensesTitle}
                        onSave={val => onContentChange('cashFlowOperatingExpensesTitle', val)}
                        className="text-sm text-foreground dark:text-foreground"
                        isTitle={true}
                      />
                    </div>
                  </td>
                  <td 
                    className="px-4 py-2 text-right font-mono text-sm"
                    style={amountColumnStyle}
                  >
                    {!expandedSections.expenses &&
                      formatCurrency(-dataToUse.operatingExpenses)}
                  </td>
                  {/* Comparative columns */}
                  {comparativeColumns.map((col) => (
                    <td
                      key={col.key}
                      className="px-4 py-2 text-right font-mono text-sm"
                    >
                      {!expandedSections.expenses && formatCurrency(0)}
                    </td>
                  ))}
                </tr>
                {expandedSections.expenses && (
                  <>
                    {renderTransactionDetails(dataToUse.expenseTransactions, 'expenses')}
                    <tr className="font-semibold text-foreground dark:text-foreground border-t border-b border-border dark:border-border">
                      <td className="pl-8 pr-4 py-1.5">
                        <span className="text-xs uppercase tracking-wide font-medium">
                          Total Operating Expenses
                        </span>
                      </td>
                      <td 
                        className="px-4 py-1.5 text-right font-mono text-xs font-semibold"
                        style={amountColumnStyle}
                      >
                        {formatCurrency(-dataToUse.operatingExpenses)}
                      </td>
                      {/* Comparative columns */}
                      {comparativeColumns.map((col) => (
                        <td
                          key={col.key}
                          className="px-4 py-1.5 text-right font-mono text-xs font-semibold"
                        >
                          {formatCurrency(0)}
                        </td>
                      ))}
                    </tr>
                  </>
                )}

                {/* EBIT Row */}
                <tr className="font-semibold text-foreground dark:text-foreground border-t border-b border-border dark:border-border">
                  <td className="px-4 py-2">
                    <EditableContent
                      canEdit={canEdit}
                      loggedIn={loggedIn}
                      initialValue={reportData.cashFlowEBITTitle}
                      onSave={(val) =>
                        onContentChange("cashFlowEBITTitle", val)
                      }
                      className="text-sm uppercase tracking-wide font-medium"
                      isTitle={true}
                    />
                  </td>
                  <td 
                    className="px-4 py-2 text-right font-mono text-sm font-semibold"
                    style={amountColumnStyle}
                  >
                    {formatCurrency(dataToUse.ebit)}
                  </td>
                  {/* Comparative columns */}
                  {comparativeColumns.map((col) => (
                    <td
                      key={col.key}
                      className="px-4 py-2 text-right font-mono text-sm font-semibold"
                    >
                      {formatCurrency(0)}
                    </td>
                  ))}
                </tr>

                {/* Rest of the cash flow items */}
                {rowsToRender.slice(5).map((row, idx) => (
                  <tr key={idx} className={getRowStyling(row)}>
                    <td className="px-4 py-2">
                      <EditableContent
                        canEdit={canEdit}
                        loggedIn={loggedIn}
                        initialValue={
                          row.label === 'Depreciation – COGS' ? reportData.cashFlowDepreciationCOGSTitle :
                            row.label === 'Depreciation – General' ? reportData.cashFlowDepreciationGeneralTitle :
                              row.label === 'Amortisation' ? reportData.cashFlowAmortisationTitle :
                                row.label === 'Accounts Receivable' ? reportData.cashFlowAccountsReceivableTitle :
                                  row.label === 'Unbilled Receivable' ? reportData.cashFlowUnbilledReceivableTitle :
                                    row.label === 'Inventory' ? reportData.cashFlowInventoryTitle :
                                      row.label === 'Work in Progress' ? reportData.cashFlowWorkInProgressTitle :
                                        row.label === 'Other Current Assets' ? reportData.cashFlowOtherCurrentAssetsTitle :
                                          row.label === 'Accounts Payable' ? reportData.cashFlowAccountsPayableTitle :
                                            row.label === 'Credit Card Liabilities' ? reportData.cashFlowCreditCardLiabilitiesTitle :
                                              row.label === 'Tax Liability' ? reportData.cashFlowTaxLiabilityTitle :
                                                row.label === 'Deferred Revenue' ? reportData.cashFlowDeferredRevenueTitle :
                                                  row.label === 'Other Current Liabilities' ? reportData.cashFlowOtherCurrentLiabilitiesTitle :
                                                    row.label === 'Operating Cash Flow' ? reportData.cashFlowOperatingCashFlowTitle :
                                                      row.label === 'Fixed Assets' ? reportData.cashFlowFixedAssetsTitle :
                                                        row.label === 'Intangible Assets' ? reportData.cashFlowIntangibleAssetsTitle :
                                                          row.label === 'Included in Other Income' ? reportData.cashFlowIncludedInOtherIncomeTitle :
                                                            row.label === 'Other Non-Current Assets' ? reportData.cashFlowOtherNonCurrentAssetsTitle :
                                                              row.label === 'Free Cash Flow' ? reportData.cashFlowFreeCashFlowTitle :
                                                                row.label === 'Short Term Debt' ? reportData.cashFlowShortTermDebtTitle :
                                                                  row.label === 'Long Term Debt' ? reportData.cashFlowLongTermDebtTitle :
                                                                    row.label === 'Dividends' ? reportData.cashFlowDividendsTitle :
                                                                      row.label === 'Net Cash Flow' ? reportData.cashFlowNetCashFlowTitle :
                                                                        row.label
                        }
                        onSave={val => {
                          const propertyMap: Record<string, keyof typeof reportData> = {
                            'Depreciation – COGS': 'cashFlowDepreciationCOGSTitle',
                            'Depreciation – General': 'cashFlowDepreciationGeneralTitle',
                            'Amortisation': 'cashFlowAmortisationTitle',
                            'Accounts Receivable': 'cashFlowAccountsReceivableTitle',
                            'Unbilled Receivable': 'cashFlowUnbilledReceivableTitle',
                            'Inventory': 'cashFlowInventoryTitle',
                            'Work in Progress': 'cashFlowWorkInProgressTitle',
                            'Other Current Assets': 'cashFlowOtherCurrentAssetsTitle',
                            'Accounts Payable': 'cashFlowAccountsPayableTitle',
                            'Credit Card Liabilities': 'cashFlowCreditCardLiabilitiesTitle',
                            'Tax Liability': 'cashFlowTaxLiabilityTitle',
                            'Deferred Revenue': 'cashFlowDeferredRevenueTitle',
                            'Other Current Liabilities': 'cashFlowOtherCurrentLiabilitiesTitle',
                            'Operating Cash Flow': 'cashFlowOperatingCashFlowTitle',
                            'Fixed Assets': 'cashFlowFixedAssetsTitle',
                            'Intangible Assets': 'cashFlowIntangibleAssetsTitle',
                            'Included in Other Income': 'cashFlowIncludedInOtherIncomeTitle',
                            'Other Non-Current Assets': 'cashFlowOtherNonCurrentAssetsTitle',
                            'Free Cash Flow': 'cashFlowFreeCashFlowTitle',
                            'Short Term Debt': 'cashFlowShortTermDebtTitle',
                            'Long Term Debt': 'cashFlowLongTermDebtTitle',
                            'Dividends': 'cashFlowDividendsTitle',
                            'Net Cash Flow': 'cashFlowNetCashFlowTitle'
                          };
                          const property = propertyMap[row.label];
                          if (property) {
                            onContentChange(property, val);
                          }
                        }}
                        className={`text-sm ${row.type === "summary" ? 'uppercase tracking-wide font-medium' : 'text-slate-600 dark:text-slate-400'}`}
                        isTitle={true}
                      />
                    </td>
                    <td 
                      className="px-4 py-2 text-right font-mono text-sm"
                      style={amountColumnStyle}
                    >
                      <span
                        className={
                          row.type === "summary" ? "font-semibold" : ""
                        }
                      >
                        {formatCurrency(row.value)}
                      </span>
                    </td>
                    {/* Comparative columns */}
                    {comparativeColumns.map((col) => (
                      <td
                        key={col.key}
                        className="px-4 py-2 text-right font-mono text-sm"
                      >
                        <span
                          className={
                            row.type === "summary" ? "font-semibold" : ""
                          }
                        >
                          {formatCurrency(0)}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Closing Balance */}
          <div className="border-t-2 border-b-2 border-border py-3 flex justify-between items-center">
            <div className="text-foreground font-bold text-lg px-4">
              <EditableContent
                canEdit={canEdit}
                loggedIn={loggedIn}
                initialValue={reportData.cashFlowClosingBalanceTitle}
                onSave={val => onContentChange('cashFlowClosingBalanceTitle', val)}
                className="text-foreground dark:text-foreground font-bold text-lg"
                isTitle={true}
              />
            </div>
            <div className="text-foreground font-bold text-lg px-4">
              {formatCurrency(dataToUse.calculatedClosingBalance)}
            </div>
          </div>
        </div>
      )}
      </EditableCard>
    </div>
  );
}
