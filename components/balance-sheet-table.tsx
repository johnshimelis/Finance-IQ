"use client";

import { formatCurrency } from "@/lib/utils";
import { useState } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  ArrowDownTrayIcon,
  ChevronRightIcon,
  ChevronDownIcon,
} from "@heroicons/react/24/outline";

/* ═════════ TYPES ═════════ */

interface BalanceSheetTableProps {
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
  level: number;
  accountType?: string;
  amount?: string;
  isSubheader?: boolean;
  isTotal?: boolean;
  isNetTotal?: boolean;
  section?: string;
  parentId?: string | null;
}

type Bucket = {
  section: "Assets" | "Liabilities" | "Equity";
  sub: string;
  abbrev: string;
  notation: "+" | "-";
};

/* ═════════ STATIC MAP ═════════ */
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
    return "font-bold text-slate-900 border-t-2 border-b-2 border-slate-800";
  }
  if (row.isTotal) {
    return "font-semibold text-slate-800 border-t border-b border-slate-300";
  }
  if (row.isSubheader) {
    return "font-medium text-slate-700";
  }
  return "text-slate-600";
};

/* ═════════ COMPONENT ═════════ */
export default function BalanceSheetTable({
  data,
  loading,
  error,
  className = "",
}: BalanceSheetTableProps) {
  const [exportFormat, setExportFormat] = useState<"csv" | "pdf">("csv");
  const rows = data?.items ? buildRows(data.items, data.accounts) : [];

  // By default, collapse all sections except main headers
  const initialExpandedSections = rows.reduce((acc, row) => {
    // Only main section headers should be expanded by default
    if (row.id.startsWith("sec-") || row.isTotal || row.isNetTotal) {
      acc[row.id] = true;
    } else {
      acc[row.id] = false;
    }
    return acc;
  }, {} as Record<string, boolean>);

  const [expandedSections, setExpandedSections] = useState<
    Record<string, boolean>
  >(initialExpandedSections);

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

  const toCSV = () => {
    if (!rows.length) return;
    const csv = [
      ["Account", "Type", "Amount"],
      ...rows.map((r) => [r.label, r.accountType || "", r.amount || ""]),
    ]
      .map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    Object.assign(document.createElement("a"), {
      href: URL.createObjectURL(blob),
      download: `balance-sheet_${new Date().toISOString().slice(0, 10)}.csv`,
    }).click();
  };

  const toPDF = () => {
    if (!rows.length) return;
    const doc = new jsPDF();
    doc.text("Balance Sheet", 14, 15).setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 22);
    autoTable(doc, {
      head: [["Account", "Type", "Amount"]],
      body: rows.map((r) => [r.label, r.accountType || "", r.amount || ""]),
      startY: 30,
    });
    doc.save(`balance-sheet_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  return (
    <div className={`${className}`}>
      {/* Header */}
      <div className="flex justify-between items-center px-2 py-6 border-b border-slate-200">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          BALANCE SHEET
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
              <tr className="border-t-2 border-b-2 border-slate-800">
                <th className="px-4 py-3 text-left font-semibold text-slate-900 text-xs uppercase tracking-wide">
                  Account
                </th>
                <th className="px-4 py-3 text-right font-semibold text-slate-900 text-xs uppercase tracking-wide">
                  Type
                </th>
                <th className="px-4 py-3 text-right font-semibold text-slate-900 text-xs uppercase tracking-wide">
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
                    hover:bg-slate-25 transition-colors
                  `}
                >
                  <td className={`${getIndentationClass(r.level)} py-2 pr-4`}>
                    <div className="flex items-center">
                      {r.isSubheader && (
                        <button
                          onClick={() => {
                            const sectionToToggle =
                              r.level === 0 ? r.section! : r.id;
                            toggleSection(sectionToToggle);
                          }}
                          className="mr-3 inline-flex items-center text-slate-400 hover:text-slate-600 focus:outline-none transition-colors"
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
                        {r.label}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-2 text-right text-xs text-slate-600">
                    {/* Hide account type for section headers when expanded, just like amounts */}
                    {r.isSubheader
                      ? !expandedSections[r.level === 0 ? r.section! : r.id]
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
                      {r.isSubheader
                        ? !expandedSections[r.level === 0 ? r.section! : r.id]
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

function buildRows(items: any[], accounts?: any[]): Row[] {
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
  rows.push({
    id: "sec-assets",
    label: "ASSETS",
    isSubheader: true,
    level: 0,
    section: "sec-assets",
    amount: formatCurrency(assetsTotalForHeader, "USD"),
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
  rows.push({
    id: currentAssetsId,
    label: "Current Assets",
    isSubheader: true,
    level: 1,
    section: "sec-assets",
    amount: formatCurrency(currentAssetsTotalForHeader, "USD"),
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
    rows.push({
      id: nonCurrentAssetsId,
      label: "Non-Current Assets",
      isSubheader: true,
      level: 1,
      section: "sec-assets",
      amount: formatCurrency(nonCurrentAssetsTotalForHeader, "USD"),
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
  rows.push({
    id: "sec-liabilities",
    label: "LIABILITIES",
    isSubheader: true,
    level: 0,
    section: "sec-liabilities",
    amount: formatCurrency(liabilitiesTotalForHeader, "USD"),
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
    rows.push({
      id: currentLiabilitiesId,
      label: "Current Liabilities",
      isSubheader: true,
      level: 1,
      section: "sec-liabilities",
      amount: formatCurrency(currentLiabilitiesTotalForHeader, "USD"),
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
  rows.push({
    id: "sec-equity",
    label: "EQUITY",
    isSubheader: true,
    level: 0,
    section: "sec-equity",
    amount: formatCurrency(equityTotalForHeader, "USD"),
  });

  if (equity.length > 0) {
    const equityId = "equity-section";
    const equitySubTotalForHeader = equity.reduce(
      (sum, item) => sum + parseFloat(item.balance),
      0
    );
    rows.push({
      id: equityId,
      label: "Equity",
      isSubheader: true,
      level: 1,
      section: "sec-equity",
      amount: formatCurrency(equitySubTotalForHeader, "USD"),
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

  // Add spacing
  rows.push({
    id: "spacing-line",
    label: "",
    level: 0,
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

  console.log("Rows:", rows);

  return rows;
}
