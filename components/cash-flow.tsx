// components/CashFlowStatement.tsx
"use client";

import React, { useState } from "react";
import { formatCurrency } from "@/lib/utils";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  ArrowDownTrayIcon,
  ChevronDownIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";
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

interface CashFlowStatementProps {
  data?: {
    items: any[];
    previousMonthItems?: any[];
    contextFinancialData?: any;
    selectedPeriod?: any;
  };
  loading?: boolean;
  error?: string | null;
  className?: string;
}

interface Row {
  label: string;
  value: number;
  level?: number;
  type?: "regular" | "summary";
}

interface DetailedTransaction {
  account_name: string;
  balance: string;
  account_number?: string;
}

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
  if (row.type === "summary") {
    return "font-semibold text-slate-800 border-t border-b border-slate-300";
  }
  return "text-slate-600";
};

/* ═════════ COMPONENT ═════════ */
export default function CashFlowStatement({
  data,
  loading = false,
  error = null,
  className = "",
}: CashFlowStatementProps) {
  const [exportFormat, setExportFormat] = useState<"csv" | "pdf">("csv");
  const [expandedSections, setExpandedSections] = useState<{
    revenue: boolean;
    cogs: boolean;
    expenses: boolean;
  }>({
    revenue: false,
    cogs: false,
    expenses: false,
  });

  /* ─────────── DATA + CALCULATIONS ─────────── */
  const items = data?.items ?? [];
  let previousMonthItems = data?.previousMonthItems ?? [];
  // console.log("cash flow ",data)

  // Enhanced previous month detection for year transitions (like January 2025 -> December 2024)
  if (
    previousMonthItems.length === 0 &&
    data?.contextFinancialData &&
    data?.selectedPeriod
  ) {
    const contextFinancialData = data.contextFinancialData;
    const selectedPeriod = data.selectedPeriod;

    console.log("No previous month data found, attempting smart fallback...");

    // If we're in January 2025, explicitly try December 2024
    if (selectedPeriod.month === "1" && selectedPeriod.year === "2025") {
      console.log("January 2025 detected, trying december-2024 explicitly");
      previousMonthItems = contextFinancialData["december-2024"] || [];
    }

    // If still no data, try a few more previous months
    if (previousMonthItems.length === 0) {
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
        previousMonthItems = contextFinancialData[testKey] || [];

        if (previousMonthItems.length > 0) {
          console.log(`Found data in fallback month: ${testKey}`);
          break;
        }
      }
    }

    console.log(
      `Final previous month data: ${previousMonthItems.length} entries`
    );
  }

  // Get beginning and ending cash balances using the same method as cash-flow-overall.tsx
  const bankAccountChange =
    items.length > 0 && previousMonthItems.length > 0
      ? calculateBankAccountChange(previousMonthItems, items)
      : { previousMonthTotal: 0, currentMonthTotal: 0, difference: 0 };

  const beginningCash = bankAccountChange.previousMonthTotal;
  const endingCash = bankAccountChange.currentMonthTotal;

  // Get detailed transactions
  const revenueTransactions = getAllIncomeEntries(items);
  const cogsTransactions = getCOGSEntries(items);
  const expenseTransactions = getExpenseEntries(items);

  // Detailed P&L calculations - following cash-flow-overall.tsx sign conventions
  const revenue = Math.abs(calculateTotalIncomeBalance(items)); // Revenue is always positive
  const cogs = calculateTotalCOGSBalance(items); // Keep raw value
  const grossProfit = revenue - cogs; // COGS should reduce gross profit
  const operatingExpenses = calculateTotalExpenseBalance(items); // Keep raw value
  const ebit = grossProfit - operatingExpenses; // Expenses should reduce EBIT

  // Adjustments
  const cogsDep = calculateTotalCOGSDepreciationBalance(items);
  const genDep = calculateTotalGeneralDepreciationBalance(items);
  const amort = calculateTotalAmortizationBalance(items);

  // Working capital changes
  const ar =
    items.length > 0 && previousMonthItems.length > 0
      ? calculateAccountsReceivableChange(previousMonthItems, items).value
      : 0;

  const ubr =
    items.length > 0 && previousMonthItems.length > 0
      ? calculateUnbilledReceivableChange(previousMonthItems, items).value
      : 0;

  const inv =
    items.length > 0 && previousMonthItems.length > 0
      ? calculateInventoryChange(previousMonthItems, items).value
      : 0;

  const wip =
    items.length > 0 && previousMonthItems.length > 0
      ? calculateWorkInProgressChange(previousMonthItems, items).value
      : 0;

  const oca =
    items.length > 0 && previousMonthItems.length > 0
      ? calculateOtherCurrentAssetChange(previousMonthItems, items).value
      : 0;

  const ap =
    items.length > 0 && previousMonthItems.length > 0
      ? calculateAccountsPayableChange(items, previousMonthItems).value
      : 0;

  const cc =
    items.length > 0 && previousMonthItems.length > 0
      ? calculateCreditCardChange(items, previousMonthItems).value
      : 0;

  const tl =
    items.length > 0 && previousMonthItems.length > 0
      ? calculateTaxLiabilityChange(previousMonthItems, items).value
      : 0;

  const dr =
    items.length > 0 && previousMonthItems.length > 0
      ? calculateDeferredRevenueChange(items, previousMonthItems).value
      : 0;

  const ocl =
    items.length > 0 && previousMonthItems.length > 0
      ? calculateOtherCurrentLiabilitiesChange(items, previousMonthItems).value
      : 0;

  // Calculate working capital changes total - include all working capital items that affect operating cash flow
  // Include: Accounts Receivable, Unbilled Receivable, Inventory, Work in Progress, Other Current Assets,
  // Accounts Payable, Credit Card Liabilities, Tax Liability, Deferred Revenue, Other Current Liabilities
  const workingCapitalChanges =
    ar + ubr + inv + wip + oca + ap + cc + tl + dr + ocl;

  // Calculate operating cash flow - add back non-cash expenses and working capital changes
  const operatingCashFlow =
    ebit + cogsDep + genDep + amort + workingCapitalChanges;

  // Investing activities
  const fa =
    items.length > 0 && previousMonthItems.length > 0
      ? calculateFixedAssetsChange(previousMonthItems, items).value
      : 0;

  const ia =
    items.length > 0 && previousMonthItems.length > 0
      ? calculateIntangibleAssetsChange(previousMonthItems, items).value
      : 0;

  const proceeds =
    items.length > 0 && previousMonthItems.length > 0
      ? calculateOtherIncomeChange(previousMonthItems, items).value
      : 0;

  const onca =
    items.length > 0 && previousMonthItems.length > 0
      ? calculateOtherNonCurrentAssetsChange(previousMonthItems, items).value
      : 0;

  // Calculate free cash flow
  const freeCashFlow = operatingCashFlow + fa + ia + proceeds + onca;

  // Financing activities
  const stdProceeds =
    items.length > 0 && previousMonthItems.length > 0
      ? calculateShortTermDebtChange(previousMonthItems, items).value
      : 0;

  const ltdProceeds =
    items.length > 0 && previousMonthItems.length > 0
      ? calculateLongTermDebtChange(previousMonthItems, items).value
      : 0;

  const div =
    items.length > 0 && previousMonthItems.length > 0
      ? calculateEquityChange(previousMonthItems, items).value
      : 0;

  // Calculate net cash flow
  const netCashFlow = freeCashFlow + stdProceeds + ltdProceeds + div;

  // Calculate closing balance based on opening + net cash flow
  const calculatedClosingBalance = beginningCash + netCashFlow;

  // Toggle expanded sections
  const toggleSection = (section: "revenue" | "cogs" | "expenses") => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  /* ─────────── PRESENTATION ROWS ─────────── */
  const cashMovementsRows: Row[] = [
    // Income Statement
    { label: "Revenue", value: revenue, type: "regular" },
    { label: "Cost of Goods Sold", value: -cogs, type: "regular" },
    { label: "Gross Profit", value: grossProfit, type: "summary" },
    { label: "Operating Expenses", value: -operatingExpenses, type: "regular" },
    { label: "EBIT", value: ebit, type: "summary" },

    // Operating Activities
    { label: "Depreciation – COGS", value: cogsDep, type: "regular" },
    { label: "Depreciation – General", value: genDep, type: "regular" },
    { label: "Amortisation", value: amort, type: "regular" },
    { label: "Accounts Receivable", value: ar, type: "regular" },
    { label: "Unbilled Receivable", value: ubr, type: "regular" },
    { label: "Inventory", value: inv, type: "regular" },
    { label: "Work in Progress", value: wip, type: "regular" },
    { label: "Other Current Assets", value: oca, type: "regular" },
    { label: "Accounts Payable", value: ap, type: "regular" },
    { label: "Credit Card Liabilities", value: cc, type: "regular" },
    { label: "Tax Liability", value: tl, type: "regular" },
    { label: "Deferred Revenue", value: dr, type: "regular" },
    { label: "Other Current Liabilities", value: ocl, type: "regular" },
    { label: "Operating Cash Flow", value: operatingCashFlow, type: "summary" },

    // Investing Activities
    { label: "Fixed Assets", value: fa, type: "regular" },
    { label: "Intangible Assets", value: ia, type: "regular" },
    { label: "Included in Other Income", value: proceeds, type: "regular" },
    { label: "Other Non-Current Assets", value: onca, type: "regular" },
    { label: "Free Cash Flow", value: freeCashFlow, type: "summary" },

    // Financing Activities
    { label: "Short Term Debt", value: stdProceeds, type: "regular" },
    { label: "Long Term Debt", value: ltdProceeds, type: "regular" },
    { label: "Dividends", value: div, type: "regular" },
    { label: "Net Cash Flow", value: netCashFlow, type: "summary" },
  ];

  /* ─────────── EXPORT HELPERS ─────────── */
  const flatRowsForExport = [
    {
      section: "Opening Balance",
      description: "Opening Balance",
      amount: formatCurrency(beginningCash),
    },
    ...cashMovementsRows.map((r) => ({
      section: "Cash Movements",
      description: r.label,
      amount: formatCurrency(r.value),
    })),
    {
      section: "Closing Balance",
      description: "Closing Balance",
      amount: formatCurrency(calculatedClosingBalance),
    },
  ];

  const toCSV = () => {
    const csv = [
      ["Section", "Description", "Amount"],
      ...flatRowsForExport.map((r) => [r.section, r.description, r.amount]),
    ]
      .map((row) =>
        row
          .map((c) => `"${c !== undefined ? c.replace(/"/g, '""') : ""}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    Object.assign(document.createElement("a"), {
      href: URL.createObjectURL(blob),
      download: `cash-flow_${new Date().toISOString().slice(0, 10)}.csv`,
    }).click();
  };

  const toPDF = () => {
    const doc = new jsPDF();
    doc.text("Cash-Flow Statement", 14, 15).setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 22);

    autoTable(doc, {
      head: [["Section", "Description", "Amount"]],
      body: flatRowsForExport.map((r) => [r.section, r.description, r.amount]),
      startY: 30,
      styles: { cellPadding: 2, fontSize: 9 },
      headStyles: { fillColor: [41, 128, 185], textColor: [255, 255, 255] },
      alternateRowStyles: { fillColor: [240, 245, 250] },
    });

    doc.save(`cash-flow_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  /* ─────────── RENDER ─────────── */
  if (loading)
    return (
      <div className="py-12 text-center text-slate-500">
        Loading financial data...
      </div>
    );
  if (error)
    return (
      <div className="py-12 text-center text-red-600 dark:text-red-400">
        {error}
      </div>
    );
  if (previousMonthItems.length === 0)
    return (
      <div className="py-12 text-center text-yellow-600 dark:text-yellow-400">
        Cannot calculate cash flow for this period - No previous month data
        available. For January 2025, ensure December 2024 data is loaded.
      </div>
    );

  // Helper function to render transaction details
  const renderTransactionDetails = (transactions: any[], type: string) => {
    return (
      <>
        {transactions.map((transaction, idx) => (
          <tr key={`${type}-${idx}`} className="text-slate-600">
            <td className="pl-12 pr-4 py-1.5">
              <span className="text-xs">
                {transaction.account_name || "Unnamed Account"}
              </span>
            </td>
            <td className="px-4 py-1.5 text-right font-mono text-xs">
              {formatCurrency(parseFloat(transaction.balance || "0"))}
            </td>
          </tr>
        ))}
      </>
    );
  };

  return (
    <div className={`${className}`}>
      {/* Header */}
      <div className="flex justify-between items-center px-2 py-6 border-b border-slate-200">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          CASH-FLOW STATEMENT
        </h1>
        <div className="flex items-center space-x-3">
          <select
            className="border border-slate-300 rounded-md px-3 py-2 text-sm bg-white text-slate-700 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            value={exportFormat}
            onChange={(e) => setExportFormat(e.target.value as any)}
          >
            <option value="csv">CSV</option>
            <option value="pdf">PDF</option>
          </select>

          <button
            onClick={exportFormat === "csv" ? toCSV : toPDF}
            className="flex items-center px-4 py-2 text-sm bg-purple-600 hover:bg-purple-700 text-white border-0 rounded-md transition-colors duration-200 shadow-sm hover:shadow-md"
          >
            <ArrowDownTrayIcon className="h-4 w-4 mr-2" />
            Export
          </button>
        </div>
      </div>

      <div className="p-6">
        {/* Opening Balance */}
        <div className="border-t-2 border-b-2 border-slate-800 py-3 flex justify-between items-center mb-4">
          <div className="text-slate-900 font-bold text-lg px-4">
            OPENING BALANCE
          </div>
          <div className="text-slate-900 font-bold text-lg px-4">
            {formatCurrency(beginningCash)}
          </div>
        </div>

        {/* Cash Movements Table */}
        <div className="mb-4 overflow-x-auto">
          <table className="w-full text-sm">
            <tbody>
              {/* Revenue Row with Expand/Collapse */}
              <tr
                className="cursor-pointer hover:bg-slate-25 transition-colors"
                onClick={() => toggleSection("revenue")}
              >
                <td className="px-4 py-2">
                  <div className="flex items-center">
                    {expandedSections.revenue ? (
                      <ChevronDownIcon className="h-3 w-3 mr-3 text-slate-400" />
                    ) : (
                      <ChevronRightIcon className="h-3 w-3 mr-3 text-slate-400" />
                    )}
                    <span className="text-sm text-slate-700">Revenue</span>
                  </div>
                </td>
                <td className="px-4 py-2 text-right font-mono text-sm">
                  {!expandedSections.revenue && formatCurrency(revenue)}
                </td>
              </tr>
              {expandedSections.revenue && (
                <>
                  {renderTransactionDetails(revenueTransactions, "revenue")}
                  <tr className="font-semibold text-slate-800 border-t border-b border-slate-300">
                    <td className="pl-8 pr-4 py-1.5">
                      <span className="text-xs uppercase tracking-wide font-medium">
                        Total Revenue
                      </span>
                    </td>
                    <td className="px-4 py-1.5 text-right font-mono text-xs font-semibold">
                      {formatCurrency(revenue)}
                    </td>
                  </tr>
                </>
              )}

              {/* COGS Row with Expand/Collapse */}
              <tr
                className="cursor-pointer hover:bg-slate-25 transition-colors"
                onClick={() => toggleSection("cogs")}
              >
                <td className="px-4 py-2">
                  <div className="flex items-center">
                    {expandedSections.cogs ? (
                      <ChevronDownIcon className="h-3 w-3 mr-3 text-slate-400" />
                    ) : (
                      <ChevronRightIcon className="h-3 w-3 mr-3 text-slate-400" />
                    )}
                    <span className="text-sm text-slate-700">
                      Cost of Goods Sold
                    </span>
                  </div>
                </td>
                <td className="px-4 py-2 text-right font-mono text-sm">
                  {!expandedSections.cogs && formatCurrency(-cogs)}
                </td>
              </tr>
              {expandedSections.cogs && (
                <>
                  {renderTransactionDetails(cogsTransactions, "cogs")}
                  <tr className="font-semibold text-slate-800 border-t border-b border-slate-300">
                    <td className="pl-8 pr-4 py-1.5">
                      <span className="text-xs uppercase tracking-wide font-medium">
                        Total Cost of Goods Sold
                      </span>
                    </td>
                    <td className="px-4 py-1.5 text-right font-mono text-xs font-semibold">
                      {formatCurrency(-cogs)}
                    </td>
                  </tr>
                </>
              )}

              {/* Gross Profit Row */}
              <tr className="font-semibold text-slate-800 border-t border-b border-slate-300">
                <td className="px-4 py-2">
                  <span className="text-sm uppercase tracking-wide font-medium">
                    Gross Profit
                  </span>
                </td>
                <td className="px-4 py-2 text-right font-mono text-sm font-semibold">
                  {formatCurrency(grossProfit)}
                </td>
              </tr>

              {/* Operating Expenses Row with Expand/Collapse */}
              <tr
                className="cursor-pointer hover:bg-slate-25 transition-colors"
                onClick={() => toggleSection("expenses")}
              >
                <td className="px-4 py-2">
                  <div className="flex items-center">
                    {expandedSections.expenses ? (
                      <ChevronDownIcon className="h-3 w-3 mr-3 text-slate-400" />
                    ) : (
                      <ChevronRightIcon className="h-3 w-3 mr-3 text-slate-400" />
                    )}
                    <span className="text-sm text-slate-700">
                      Operating Expenses
                    </span>
                  </div>
                </td>
                <td className="px-4 py-2 text-right font-mono text-sm">
                  {!expandedSections.expenses &&
                    formatCurrency(-operatingExpenses)}
                </td>
              </tr>
              {expandedSections.expenses && (
                <>
                  {renderTransactionDetails(expenseTransactions, "expenses")}
                  <tr className="font-semibold text-slate-800 border-t border-b border-slate-300">
                    <td className="pl-8 pr-4 py-1.5">
                      <span className="text-xs uppercase tracking-wide font-medium">
                        Total Operating Expenses
                      </span>
                    </td>
                    <td className="px-4 py-1.5 text-right font-mono text-xs font-semibold">
                      {formatCurrency(-operatingExpenses)}
                    </td>
                  </tr>
                </>
              )}

              {/* EBIT Row */}
              <tr className="font-semibold text-slate-800 border-t border-b border-slate-300">
                <td className="px-4 py-2">
                  <span className="text-sm uppercase tracking-wide font-medium">
                    EBIT
                  </span>
                </td>
                <td className="px-4 py-2 text-right font-mono text-sm font-semibold">
                  {formatCurrency(ebit)}
                </td>
              </tr>

              {/* Rest of the cash flow items */}
              {cashMovementsRows.slice(5).map((row, idx) => (
                <tr key={idx} className={getRowStyling(row)}>
                  <td className="px-4 py-2">
                    <span
                      className={`text-sm ${
                        row.type === "summary"
                          ? "uppercase tracking-wide font-medium"
                          : "text-slate-600"
                      }`}
                    >
                      {row.label}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-sm">
                    <span
                      className={row.type === "summary" ? "font-semibold" : ""}
                    >
                      {formatCurrency(row.value)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Closing Balance */}
        <div className="border-t-2 border-b-2 border-slate-800 py-3 flex justify-between items-center">
          <div className="text-slate-900 font-bold text-lg px-4">
            CLOSING BALANCE
          </div>
          <div className="text-slate-900 font-bold text-lg px-4">
            {formatCurrency(calculatedClosingBalance)}
          </div>
        </div>
      </div>
    </div>
  );
}
