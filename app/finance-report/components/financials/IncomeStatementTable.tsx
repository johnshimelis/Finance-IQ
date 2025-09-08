"use client";

import { formatCurrency } from "@/lib/utils";
import { useState } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  ArrowDownTrayIcon,
  ChevronDownIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";
import { useFinanceData } from "@/app/finance-report/contexts/FinanceDataContext";

interface IncomeStatementTableProps {
  periodKey?: string; // The period key to use, e.g. "january-2023"
  className?: string;
  showHeader?: boolean;
}

interface Row {
  id: string;
  label: string;
  accountType?: string;
  amount?: string;
  isTotal?: boolean;
  isNetTotal?: boolean;
  level: number;
  section?: string;
  isSubheader?: boolean;
  parentId?: string;
  accountId?: string;
  parent_account?: string;
}

interface Account {
  id: string;
  accountsearchdisplaynamecopy: string;
  acctnumber: string;
  accttype: string;
  parent?: string;
  parent_account?: string;
}

// Classification rules with normal balance for sign inference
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

// Function to build categorized income statement data
function buildCategorizedIncomeStatement(
  items: any[],
  accounts: Account[]
): Row[] {
  // Return empty array if no items
  if (!items || !Array.isArray(items) || items.length === 0) {
    return [];
  }
  // Create a lookup map for accounts by ID
  const accountsById: Record<string, Account> = {};
  accounts.forEach((account) => {
    accountsById[account.id] = account;
  });

  // Classify and compute signed values
  const enriched = items
    .filter(
      (i) => i.statement === "Income Statement" || i.statement === "income"
    )
    .map((i) => {
      const accountType = i.account_type || i.type || "";
      const accountName = i.account_name || i.account || "";

      const ruleCandidates = classificationRules.filter(
        (r) => r.netSuiteType === accountType
      );
      let rule = ruleCandidates.find(
        (r) =>
          !r.isDefault &&
          accountName.toLowerCase().includes(r.name.toLowerCase())
      );
      if (!rule) rule = ruleCandidates.find((r) => r.isDefault);
      if (!rule) return null;

      const raw = parseFloat(i.balance || i.amount) || 0;
      const value = rule.normalBalance === "Credit" ? -raw : raw;

      // Find the corresponding account to get parent information
      const accountId = i.account_id || "";
      const account = accountsById[accountId];

      return {
        ...i,
        classCode: rule.abbreviation,
        signedValue: value,
        accountId,
        parentId: account?.parent || "root",
        parent_account: account?.parent_account,
      };
    })
    .filter(Boolean) as Array<any>;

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
    // Add section header first
    rows.push({
      id: title,
      label: title.replace(/_/g, " "),
      isSubheader: true,
      level: 0,
      section: title,
    });

    // Group items by parent account
    const parentGroups: Record<string, any[]> = {};

    codes.forEach((code) => {
      const itemsForCode = enriched.filter((i) => i.classCode === code);

      // Group by parent
      itemsForCode.forEach((item) => {
        const parentId = item.parentId || "root";
        if (!parentGroups[parentId]) {
          parentGroups[parentId] = [];
        }
        parentGroups[parentId].push(item);
      });
    });

    // First add all root/parent accounts
    const rootItems = parentGroups["root"] || [];
    rootItems.forEach((item, idx) => {
      rows.push({
        id: `${title}-root-${idx}`,
        label: item.account_name || item.account || "",
        accountType: item.account_type || item.type || "",
        amount: formatCurrency(item.signedValue, "USD"),
        level: 1,
        section: title,
        parentId: "root",
        accountId: item.accountId,
      });
    });

    // Then add all child accounts under their parents
    Object.entries(parentGroups).forEach(([parentId, items]) => {
      if (parentId === "root") return; // Skip root items as they're already added

      // Find parent account name
      const parentAccount = accountsById[parentId];
      if (!parentAccount) return;

      // Add parent as a row first
      const parentItems = enriched.filter((i) => i.accountId === parentId);
      if (parentItems.length > 0) {
        // Parent itself is in the data, so it's already added above
      } else {
        // Parent is not in the data, add a placeholder
        rows.push({
          id: `${title}-parent-${parentId}`,
          label: parentAccount.accountsearchdisplaynamecopy,
          accountType: parentAccount.accttype,
          amount: formatCurrency(0, "USD"),
          level: 1,
          section: title,
          parentId: "root",
          accountId: parentId,
        });
      }

      // Add all children
      items.forEach((item, idx) => {
        rows.push({
          id: `${title}-child-${parentId}-${idx}`,
          label: item.account_name || item.account || "",
          accountType: item.account_type || item.type || "",
          amount: formatCurrency(item.signedValue, "USD"),
          level: 1,
          section: title,
          parentId: parentId,
          accountId: item.accountId,
        });
      });
    });

    // Add the section total row last
    rows.push({
      id: `${title}-total`,
      label: `TOTAL ${title.replace(/_/g, " ")}`,
      amount: formatCurrency(total, "USD"),
      isTotal: true,
      level: 0,
      section: title,
    });
  };

  // Build in sequence with formula labels
  addSection("REVENUE", sectionMap.REVENUE, revenueTotal);
  addSection("COGS", sectionMap.COGS, cogsTotal);
  rows.push({
    id: "gross-profit",
    label: "GROSS PROFIT (Revenue − Cost of Goods Sold)",
    amount: formatCurrency(grossProfit, "USD"),
    isTotal: true,
    level: 0,
  });
  addSection("OPEX", sectionMap.OPEX, opexTotal);
  rows.push({
    id: "operating-income",
    label: "OPERATING INCOME (Gross Profit − Operating Expenses)",
    amount: formatCurrency(operatingIncome, "USD"),
    isTotal: true,
    level: 0,
  });
  addSection("OTHER_INCOME", sectionMap.OTHER_INCOME, otherIncomeTotal);
  addSection("OTHER_EXPENSES", sectionMap.OTHER_EXPENSES, otherExpensesTotal);
  rows.push({
    id: "income-before-tax",
    label:
      "INCOME BEFORE TAX (Operating Income + Other Income − Other Expenses)",
    amount: formatCurrency(incomeBeforeTax, "USD"),
    isTotal: true,
    level: 0,
  });
  addSection("TAX", sectionMap.TAX, taxTotal);
  rows.push({
    id: "net-income",
    label: "NET INCOME (Income Before Tax − Tax Expenses)",
    amount: formatCurrency(netIncome, "USD"),
    isNetTotal: true,
    level: 0,
  });

  return rows;
}

export default function IncomeStatementTable({
  periodKey,
  className = "",
  showHeader = true,
}: IncomeStatementTableProps) {
  // Use the finance data context
  const {
    financialData,
    accountsData,
    loadingFinancialData,
    loadingAccountsData,
    errorFinancialData,
    errorAccountsData,
    parentAccountMap,
  } = useFinanceData();

  // State for expanded accounts/parents
  const [expandedSections, setExpandedSections] = useState<
    Record<string, boolean>
  >({
    REVENUE: true,
    COGS: true,
    OPEX: true,
    OTHER_INCOME: true,
    OTHER_EXPENSES: true,
    TAX: true,
  });
  const [expandedParents, setExpandedParents] = useState<
    Record<string, boolean>
  >({});
  const [exportFormat, setExportFormat] = useState<"csv" | "pdf">("csv");

  // Get the data for the current period from context
  // The financialData object can be structured in different ways, so we need to handle both possibilities
  let currentPeriodData = null;

  if (financialData && periodKey && financialData[periodKey]) {
    // Direct period key access (month-year format)
    currentPeriodData = financialData[periodKey];
    console.log(`Using data from period key: ${periodKey}`, currentPeriodData);
  } else if (financialData && financialData.incomeStatement) {
    // FinancialData with incomeStatement property
    const transformedData = financialData.incomeStatement.map((item) => {
      // Safely convert amount to string, handling different types
      let balanceString = "0";
      if (item.amount !== undefined && item.amount !== null) {
        balanceString =
          typeof item.amount === "string" ? item.amount : String(item.amount);
      }

      return {
        ...item,
        account_name: item.account,
        account_type: item.account_type || mapItemTypeToAccountType(item.type),
        balance: balanceString,
        statement: "Income Statement",
      };
    });
    currentPeriodData = transformedData;
    console.log("Using transformed income statement data:", transformedData);
  }

  // Build the income statement rows with parent-child structure
  const rows: Row[] =
    currentPeriodData && accountsData
      ? buildCategorizedIncomeStatement(currentPeriodData, accountsData)
      : [];

  // Helper function to map item types to account types
  function mapItemTypeToAccountType(type: string = ""): string {
    const typeMap: Record<string, string> = {
      revenue: "Income",
      income: "Income",
      sales: "Income",
      cost_of_goods_sold: "COGS",
      cogs: "COGS",
      expense: "Expense",
      opex: "Expense",
      operating_expense: "Expense",
      other_income: "Other Income",
      interest_income: "Other Income",
      other_expense: "Other Expense",
      interest_expense: "Other Expense",
      tax_expense: "Other Expense",
      tax: "Other Expense",
    };

    return typeMap[type.toLowerCase()] || "Income";
  }

  const toggleSection = (sectionId: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  };

  const toggleParent = (parentId: string) => {
    setExpandedParents((prev) => ({
      ...prev,
      [parentId]: !prev[parentId],
    }));
  };

  const isRowVisible = (row: Row) => {
    // Always show headers and totals at level 0 if they are not part of a collapsible section
    if ((row.isSubheader || row.isTotal || row.isNetTotal) && row.level === 0)
      return true;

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

  const exportToCSV = () => {
    if (!rows.length) {
      console.error("No data to export");
      return;
    }
    const header = ["Account", "Account Type", "Amount"];
    const body = rows.map((r) => [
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
    link.download = `income-statement_${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    link.click();
  };

  const exportToPDF = () => {
    if (!rows.length) {
      console.error("No data to export");
      return;
    }
    const doc = new jsPDF();
    doc.text("Income Statement", 14, 15);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 22);
    autoTable(doc, {
      head: [["Account", "Account Type", "Amount"]],
      body: rows.map((r) => [r.label, r.accountType || "", r.amount || ""]),
      startY: 30,
    });
    doc.save(`income-statement_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  // Determine if we're loading either financial data or accounts data
  const isLoading = loadingFinancialData || loadingAccountsData;
  const displayError = errorFinancialData || errorAccountsData;

  // If no period key was provided or no data exists for the period
  const noDataAvailable =
    !periodKey || !currentPeriodData || !accountsData || rows.length === 0;

  return (
    <div className={`rounded-lg border bg-card ${className}`}>
      {showHeader && (
        <div className="flex justify-between items-center px-6 py-4 border-b">
          <h2 className="text-lg font-semibold text-foreground">INCOME STATEMENT</h2>
          <div className="flex items-center space-x-2">
            <select
              className="border rounded px-2 py-1 text-sm"
              value={exportFormat}
              onChange={(e) => setExportFormat(e.target.value as any)}
            >
              <option value="csv">CSV</option>
              <option value="pdf">PDF</option>
            </select>
            <button
              onClick={exportFormat === "csv" ? exportToCSV : exportToPDF}
              className="flex items-center px-3 py-2 text-sm bg-purple-600 hover:bg-purple-700 text-white border-0 rounded-md transition-colors duration-200 shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={noDataAvailable}
            >
              <ArrowDownTrayIcon className="h-4 w-4 mr-2" /> Export
            </button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="p-6 text-center">Loading...</div>
      ) : displayError ? (
        <div className="p-6 text-center text-red-600 dark:text-red-400">
          {displayError}
        </div>
      ) : noDataAvailable ? (
        <div className="p-6 text-center text-muted-foreground">
          No financial data available for this period.
        </div>
      ) : (
        <table className="w-full text-sm text-foreground">
          <thead className="bg-secondary">
            <tr>
              <th className="px-6 py-3 text-left">Account</th>
              <th className="px-6 py-3 text-right">Account Type</th>
              <th className="px-6 py-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.filter(isRowVisible).map((r) => (
              <tr
                key={r.id}
                className={[
                  r.isSubheader && "bg-secondary font-semibold",
                  r.isTotal &&
                    "bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-200 font-bold",
                  r.isNetTotal &&
                    "bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-200 font-bold",
                  r.parentId === "root" && r.level > 0 && "bg-muted",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <td
                  className={`px-6 py-2 ${r.level > 0 ? "pl-8" : ""} ${
                    r.parentId && r.parentId !== "root" ? "pl-12" : ""
                  }`}
                >
                  {r.isSubheader && r.section && (
                    <button
                      onClick={() => r.section && toggleSection(r.section)}
                      className="mr-2 inline-flex items-center focus:outline-none"
                    >
                      {expandedSections[r.section || ""] ? (
                        <ChevronDownIcon className="h-4 w-4" />
                      ) : (
                        <ChevronRightIcon className="h-4 w-4" />
                      )}
                    </button>
                  )}

                  {/* Add dropdown toggle for parent accounts */}
                  {!r.isSubheader &&
                    !r.isTotal &&
                    !r.isNetTotal &&
                    r.level > 0 &&
                    r.parentId === "root" &&
                    parentAccountMap[r.accountId || ""] &&
                    parentAccountMap[r.accountId || ""].length > 0 && (
                      <button
                        onClick={() => r.accountId && toggleParent(r.accountId)}
                        className="mr-2 inline-flex items-center focus:outline-none"
                      >
                        {expandedParents[r.accountId || ""] ? (
                          <ChevronDownIcon className="h-3 w-3" />
                        ) : (
                          <ChevronRightIcon className="h-3 w-3" />
                        )}
                      </button>
                    )}

                  <span className={r.parentId && r.parentId !== "root" ? "text-muted-foreground/70 dark:text-muted-foreground/70" : ""}>
                    {r.label}
                  </span>

                  {/* Show count of child accounts for parent accounts */}
                  {!r.isSubheader &&
                    !r.isTotal &&
                    !r.isNetTotal &&
                    r.level > 0 &&
                    r.parentId === "root" &&
                    parentAccountMap[r.accountId || ""] &&
                    parentAccountMap[r.accountId || ""].length > 0 && (
                      <span className="text-xs text-muted-foreground ml-2">
                        ({parentAccountMap[r.accountId || ""].length})
                      </span>
                    )}
                </td>
                <td className="px-6 py-2 text-right">{r.accountType || ""}</td>
                <td className="px-6 py-2 text-right font-mono">
                  {r.amount || ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
