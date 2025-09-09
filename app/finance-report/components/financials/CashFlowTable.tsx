"use client";

import { useState } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  ArrowDownTrayIcon,
  ChevronDownIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";

interface CashFlowTableProps {
  data?: any;
  loading?: boolean;
  error?: string | null;
  className?: string;
  showHeader?: boolean;
}

interface Row {
  id: string;
  label: string;
  category?: string;
  amount?: string;
  isTotal?: boolean;
  isSectionTotal?: boolean;
  level: number;
  section?: string;
  isSubheader?: boolean;
}

export default function CashFlowTable({
  data,
  loading,
  error,
  className = "",
  showHeader = false,
}: CashFlowTableProps) {
  const [exportFormat, setExportFormat] = useState<"csv" | "pdf">("csv");
  const [expandedSections, setExpandedSections] = useState<
    Record<string, boolean>
  >({
    OPERATING: true,
    INVESTING: true,
    FINANCING: true,
  });

  // Transform the provided data into cash flow rows
  const transformDataToRows = (inputData: any[]): Row[] => {
    if (!inputData || !Array.isArray(inputData)) return [];

    const rows: Row[] = [];
    let operatingTotal = 0;
    let investingTotal = 0;
    let financingTotal = 0;

    // Group data by category
    const operatingItems = inputData.filter(
      (item) => item.category === "Operating Activities"
    );
    const investingItems = inputData.filter(
      (item) => item.category === "Investing Activities"
    );
    const financingItems = inputData.filter(
      (item) => item.category === "Financing Activities"
    );

    // Operating Activities Section
    if (operatingItems.length > 0) {
      rows.push({
        id: "operating",
        label: "OPERATING ACTIVITIES",
        isSubheader: true,
        level: 0,
        section: "OPERATING",
      });
      operatingItems.forEach((item, index) => {
        const amount = item.amount || 0;
        operatingTotal += amount;
        rows.push({
          id: `operating-${index}`,
          label: item.description || "Operating Item",
          category: "Operating",
          amount: `$${amount.toLocaleString()}`,
          level: 1,
          section: "OPERATING",
        });
      });
      rows.push({
        id: "operating-total",
        label: "NET CASH FROM OPERATING ACTIVITIES",
        amount: `$${operatingTotal.toLocaleString()}`,
        isSectionTotal: true,
        level: 0,
        section: "OPERATING",
      });
    }

    // Investing Activities Section
    if (investingItems.length > 0) {
      rows.push({
        id: "investing",
        label: "INVESTING ACTIVITIES",
        isSubheader: true,
        level: 0,
        section: "INVESTING",
      });
      investingItems.forEach((item, index) => {
        const amount = item.amount || 0;
        investingTotal += amount;
        rows.push({
          id: `investing-${index}`,
          label: item.description || "Investing Item",
          category: "Investing",
          amount: `$${amount.toLocaleString()}`,
          level: 1,
          section: "INVESTING",
        });
      });
      rows.push({
        id: "investing-total",
        label: "NET CASH FROM INVESTING ACTIVITIES",
        amount: `$${investingTotal.toLocaleString()}`,
        isSectionTotal: true,
        level: 0,
        section: "INVESTING",
      });
    }

    // Financing Activities Section
    if (financingItems.length > 0) {
      rows.push({
        id: "financing",
        label: "FINANCING ACTIVITIES",
        isSubheader: true,
        level: 0,
        section: "FINANCING",
      });
      financingItems.forEach((item, index) => {
        const amount = item.amount || 0;
        financingTotal += amount;
        rows.push({
          id: `financing-${index}`,
          label: item.description || "Financing Item",
          category: "Financing",
          amount: `$${amount.toLocaleString()}`,
          level: 1,
          section: "FINANCING",
        });
      });
      rows.push({
        id: "financing-total",
        label: "NET CASH FROM FINANCING ACTIVITIES",
        amount: `$${financingTotal.toLocaleString()}`,
        isSectionTotal: true,
        level: 0,
        section: "FINANCING",
      });
    }

    // Net Change in Cash
    const netChange = operatingTotal + investingTotal + financingTotal;
    rows.push({
      id: "net-change",
      label: "NET CHANGE IN CASH",
      amount: `$${netChange.toLocaleString()}`,
      isTotal: true,
      level: 0,
    });

    return rows;
  };

  // Use transformed data or fallback to sample data
  const dynamicRows: Row[] =
    data && Array.isArray(data) ? transformDataToRows(data) : [];

  const toggleSection = (sectionId: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  };

  const isRowVisible = (row: Row) => {
    // Always show headers and totals
    if (row.isSubheader || row.isTotal || row.isSectionTotal) return true;

    // For detail rows, check if their parent section is expanded
    if (row.level > 0 && row.section) {
      return !!expandedSections[row.section];
    }

    return true;
  };

  // Sample cash flow statement data (fallback)
  const sampleRows: Row[] = [
    // Operating Activities
    {
      id: "operating",
      label: "OPERATING ACTIVITIES",
      isSubheader: true,
      level: 0,
      section: "OPERATING",
    },
    {
      id: "op-net-income",
      label: "Net Income",
      category: "Operating",
      amount: "$480,000",
      level: 1,
      section: "OPERATING",
    },
    {
      id: "op-depreciation",
      label: "Depreciation",
      category: "Operating",
      amount: "$120,000",
      level: 1,
      section: "OPERATING",
    },
    {
      id: "op-ar-decrease",
      label: "Decrease in Accounts Receivable",
      category: "Operating",
      amount: "$35,000",
      level: 1,
      section: "OPERATING",
    },
    {
      id: "op-inventory-increase",
      label: "Increase in Inventory",
      category: "Operating",
      amount: "-$85,000",
      level: 1,
      section: "OPERATING",
    },
    {
      id: "op-ap-increase",
      label: "Increase in Accounts Payable",
      category: "Operating",
      amount: "$65,000",
      level: 1,
      section: "OPERATING",
    },
    {
      id: "operating-total",
      label: "NET CASH FROM OPERATING ACTIVITIES",
      amount: "$615,000",
      isSectionTotal: true,
      level: 0,
      section: "OPERATING",
    },

    // Investing Activities
    {
      id: "investing",
      label: "INVESTING ACTIVITIES",
      isSubheader: true,
      level: 0,
      section: "INVESTING",
    },
    {
      id: "inv-equipment",
      label: "Purchase of Equipment",
      category: "Investing",
      amount: "-$250,000",
      level: 1,
      section: "INVESTING",
    },
    {
      id: "inv-securities",
      label: "Sale of Investment Securities",
      category: "Investing",
      amount: "$75,000",
      level: 1,
      section: "INVESTING",
    },
    {
      id: "investing-total",
      label: "NET CASH FROM INVESTING ACTIVITIES",
      amount: "-$175,000",
      isSectionTotal: true,
      level: 0,
      section: "INVESTING",
    },

    // Financing Activities
    {
      id: "financing",
      label: "FINANCING ACTIVITIES",
      isSubheader: true,
      level: 0,
      section: "FINANCING",
    },
    {
      id: "fin-debt",
      label: "Debt Repayment",
      category: "Financing",
      amount: "-$100,000",
      level: 1,
      section: "FINANCING",
    },
    {
      id: "fin-dividends",
      label: "Dividends Paid",
      category: "Financing",
      amount: "-$120,000",
      level: 1,
      section: "FINANCING",
    },
    {
      id: "financing-total",
      label: "NET CASH FROM FINANCING ACTIVITIES",
      amount: "-$220,000",
      isSectionTotal: true,
      level: 0,
      section: "FINANCING",
    },

    // Net Change in Cash
    {
      id: "net-change",
      label: "NET INCREASE IN CASH",
      amount: "$220,000",
      isTotal: true,
      level: 0,
    },
    {
      id: "beginning-cash",
      label: "Cash at Beginning of Period",
      amount: "$350,000",
      level: 0,
    },
    {
      id: "ending-cash",
      label: "CASH AT END OF PERIOD",
      amount: "$570,000",
      isTotal: true,
      level: 0,
    },
  ];

  // Use dynamic rows if available, otherwise fall back to sample
  const displayRows = dynamicRows.length > 0 ? dynamicRows : sampleRows;

  const exportToCSV = () => {
    const header = ["Item", "Category", "Amount"];
    const body = displayRows.map((r) => [
      r.label,
      r.category || "",
      r.amount || "",
    ]);
    const csvRows = [header, ...body].map((row) =>
      row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(",")
    );
    const csvContent = "\uFEFF" + csvRows.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `cash-flow-statement_${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    link.click();
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    doc.text("Cash Flow Statement", 14, 15);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 22);
    autoTable(doc, {
      head: [["Item", "Category", "Amount"]],
      body: displayRows.map((r) => [r.label, r.category || "", r.amount || ""]),
      startY: 30,
    });
    doc.save(
      `cash-flow-statement_${new Date().toISOString().slice(0, 10)}.pdf`
    );
  };

  return (
    <div className={`rounded-lg border bg-card ${className}`}>
      {showHeader && (
        <div className="flex justify-between items-center px-6 py-4 border-b border-border">
          <h2 className="text-lg font-semibold text-foreground">CASH FLOW STATEMENT</h2>
          <div className="flex items-center space-x-2">
            <select
              className="border border-input rounded px-2 py-1 text-sm bg-background text-foreground"
              value={exportFormat}
              onChange={(e) => setExportFormat(e.target.value as any)}
            >
              <option value="csv">CSV</option>
              <option value="pdf">PDF</option>
            </select>
            <button
              onClick={exportFormat === "csv" ? exportToCSV : exportToPDF}
              className="flex items-center px-3 py-2 text-sm bg-purple-600 hover:bg-purple-700 text-white border-0 rounded-md transition-colors duration-200 shadow-sm hover:shadow-md"
            >
              <ArrowDownTrayIcon className="h-4 w-4 mr-2" /> Export
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="p-6 text-center text-muted-foreground">Loading...</div>
      ) : error ? (
        <div className="p-6 text-center text-red-600 dark:text-red-400">
          {error}
        </div>
      ) : (
        <table className="w-full text-sm text-foreground">
          <thead className="bg-secondary">
            <tr>
              <th className="px-6 py-3 text-left">Item</th>
              <th className="px-6 py-3 text-right">Category</th>
              <th className="px-6 py-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {displayRows.filter(isRowVisible).map((r) => (
              <tr
                key={r.id}
                className={[
                  r.isSubheader && "bg-secondary font-semibold",
                  r.isSectionTotal &&
                    "bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-300 font-semibold",
                  r.isTotal &&
                    "bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-300 font-bold",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <td className={`px-6 py-2 ${r.level > 0 ? "pl-8" : ""}`}>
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
                  <span className={r.level > 0 ? "text-muted-foreground/70 dark:text-muted-foreground/70" : ""}>
                    {r.label}
                  </span>
                </td>
                <td className="px-6 py-2 text-right">{r.category || ""}</td>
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
