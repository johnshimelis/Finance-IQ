// IncomeStatementTable.tsx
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

interface IncomeStatementTableProps {
  data?: {
    items: any[];
    previousMonthItems?: any[];
    accounts?: any[];
  };
  loading?: boolean;
  error?: string | null;
  className?: string;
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
    return "font-bold text-foreground dark:text-foreground border-t-2 border-b-2 border-border dark:border-border";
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

export default function IncomeStatementTable({
  data,
  loading,
  error,
  className = "",
}: IncomeStatementTableProps) {
  const rows: Row[] = data?.items
    ? buildCategorizedIncomeStatement(data.items, data.accounts)
    : [];
  const [exportFormat, setExportFormat] = useState<"csv" | "pdf">("csv");
  const [expandedSections, setExpandedSections] = useState<
    Record<string, boolean>
  >({});

  const toggleSection = (sectionId: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  };

  const isRowVisible = (row: Row) => {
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

  const exportToCSV = () => {
    if (!rows.length) return alert("No data to export");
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
    if (!rows.length) return alert("No data to export");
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

  return (
    <div className={`${className}`}>
      {/* Header */}
      <div className="flex justify-between items-center px-2 py-6 border-b border-slate-200">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          INCOME STATEMENT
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
            onClick={exportFormat === "csv" ? exportToCSV : exportToPDF}
            className="flex items-center px-4 py-2 text-sm bg-purple-600 hover:bg-purple-700 text-white border-0 rounded-md transition-colors duration-200 shadow-sm hover:shadow-md"
          >
            <ArrowDownTrayIcon className="h-4 w-4 mr-2" />
            Export
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-slate-500">
          Loading financial data...
        </div>
      ) : error ? (
        <div className="py-12 text-center text-red-600 dark:text-red-400">
          {error}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-t-2 border-b-2 border-border dark:border-border">
                <th className="px-4 py-3 text-left font-semibold text-foreground dark:text-foreground text-xs uppercase tracking-wide">
                  Account
                </th>
                <th className="px-4 py-3 text-right font-semibold text-foreground dark:text-foreground text-xs uppercase tracking-wide">
                  Account Type
                </th>
                <th className="px-4 py-3 text-right font-semibold text-foreground dark:text-foreground text-xs uppercase tracking-wide">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.filter(isRowVisible).map((r, index) => (
                <tr
                  key={r.id}
                  className={`
                    ${getRowStyling(r)}
                    ${index % 2 === 0 ? "" : ""}
                    hover:bg-muted/50 dark:hover:bg-muted/50 transition-colors
                  `}
                >
                  <td className={`${getIndentationClass(r.level)} py-2 pr-4`}>
                    <div className="flex items-center">
                      {r.isSubheader && r.section && (
                        <button
                          onClick={() => r.section && toggleSection(r.section)}
                          className="mr-3 inline-flex items-center text-muted-foreground dark:text-muted-foreground hover:text-foreground dark:hover:text-foreground focus:outline-none transition-colors"
                        >
                          {expandedSections[r.section || ""] ? (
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
                        {r.label}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-2 text-right text-xs text-muted-foreground dark:text-muted-foreground">
                    {/* Hide account type for section headers when expanded, just like amounts */}
                    {r.isSubheader && r.section
                      ? !expandedSections[r.section]
                        ? r.accountType || ""
                        : ""
                      : r.accountType || ""}
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-sm">
                    <span
                      className={
                        r.isTotal || r.isNetTotal ? "font-semibold" : ""
                      }
                    >
                      {/* Show amount for section headers only when collapsed, or always for other rows */}
                      {r.isSubheader && r.section
                        ? !expandedSections[r.section]
                          ? r.amount
                          : ""
                        : r.amount || ""}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function buildCategorizedIncomeStatement(
  items: any[],
  accounts?: any[]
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
    console.log(
      "Sample account names:",
      Object.keys(accountNameMap).slice(0, 5)
    );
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

  // Log match statistics
  if (enriched.length > 0) {
    const matchedItems = enriched.filter((i) => i.parentInfo).length;
    console.log(
      `Matched ${matchedItems} out of ${enriched.length} items with account info`
    );
  }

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

  console.log(
    "Items grouped by parent account:",
    Object.keys(groupedByParent).length,
    "parent groups"
  );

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
      amount: formatCurrency(total, "USD"), // Add total for when collapsed
    });

    // Then add all the detail rows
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

            // Add parent account as a subheader (collapsible)
            rows.push({
              id: `${title}-${code}-parent-${parentIdx}`,
              label: parentAccount?.name || `Account Group ${parentIdx + 1}`,
              accountType: parentAccount?.accountType || "",
              amount: formatCurrency(totalValue, "USD"),
              isSubheader: true,
              level: 1,
              section: parentSectionId,
            });

            // Add children accounts
            const childItems = groupedByParent[parentId] || [];
            childItems
              .filter((i) => i.classCode === code)
              .forEach((item, idx) => {
                rows.push({
                  id: `${title}-${code}-parent-${parentId}-child-${idx}`,
                  label: item.account_name,
                  accountType: item.account_type,
                  amount: formatCurrency(item.signedValue, "USD"),
                  level: 2,
                  section: parentSectionId,
                });
              });

            // Add parent account total
            rows.push({
              id: `${title}-${code}-parent-${parentId}-total`,
              label: `TOTAL ${
                parentAccount?.name || `Account Group ${parentIdx + 1}`
              }`,
              amount: formatCurrency(totalValue, "USD"),
              isTotal: true,
              level: 2,
              section: parentSectionId,
            });
          }
        );

        // Add items without parent
        itemsWithoutParent.forEach((i, idx) => {
          rows.push({
            id: `${title}-${code}-noparent-${idx}`,
            label: i.account_name,
            accountType: i.account_type,
            amount: formatCurrency(i.signedValue, "USD"),
            level: 1,
            section: title,
          });
        });
      } else {
        const rule = classificationRules.find((r) => r.abbreviation === code);
        rows.push({
          id: `${title}-${code}`,
          label: rule?.name ?? code,
          accountType: rule?.netSuiteType ?? "",
          amount: formatCurrency(0, "USD"),
          level: 1,
          section: title,
        });
      }
    });

    // Add the section total row last with proper spacing
    rows.push({
      id: `${title}-total`,
      label: `TOTAL ${title.replace(/_/g, " ")}`,
      amount: formatCurrency(total, "USD"),
      isTotal: true,
      level: 1,
      section: title,
    });
  };

  // Build in sequence with clean labels
  addSection("REVENUE", sectionMap.REVENUE, revenueTotal);
  addSection("COGS", sectionMap.COGS, cogsTotal);
  rows.push({
    id: "gross-profit",
    label: "GROSS PROFIT",
    amount: formatCurrency(grossProfit, "USD"),
    isTotal: true,
    level: 0,
  });
  addSection("OPEX", sectionMap.OPEX, opexTotal);
  rows.push({
    id: "operating-income",
    label: "OPERATING INCOME",
    amount: formatCurrency(operatingIncome, "USD"),
    isTotal: true,
    level: 0,
  });
  addSection("OTHER_INCOME", sectionMap.OTHER_INCOME, otherIncomeTotal);
  addSection("OTHER_EXPENSES", sectionMap.OTHER_EXPENSES, otherExpensesTotal);
  rows.push({
    id: "income-before-tax",
    label: "INCOME BEFORE TAX",
    amount: formatCurrency(incomeBeforeTax, "USD"),
    isTotal: true,
    level: 0,
  });
  addSection("TAX", sectionMap.TAX, taxTotal);
  rows.push({
    id: "net-income",
    label: "NET INCOME",
    amount: formatCurrency(netIncome, "USD"),
    isNetTotal: true,
    level: 0,
  });

  console.log("Rows:", rows);
  return rows;
}
