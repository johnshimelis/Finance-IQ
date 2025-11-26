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
  import FinanceReportColumnConfigDropdown from "@/app/dashboard/board/components/FinanceReportColumnConfigDropdown";
  import { FeedbackButton } from "@/components/ui/feedback-button";

  interface IncomeStatementSectionProps {
    canEdit?: boolean;
    loggedIn?: boolean;
    reportData: typeof defaultReportData;
    onContentChange: (
      field: keyof typeof defaultReportData,
      value: string
    ) => void;
    selectedPeriod: SelectedPeriod | null;
    onDataUpdate?: (tableData: any[]) => void;
    savedTableData?: any[];
    selectedColor?: string; // Background color for the date column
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
      return "font-bold text-slate-900 dark:text-white dark:text-white border-t-2 border-b-2 border-slate-800 dark:border-white";
    }
    if (row.isTotal) {
      // Different styling for section totals vs main totals
      if (row.section && row.id.endsWith("-total")) {
        return "font-bold text-slate-800 dark:text-white border-t border-b border-slate-300";
      }
      return "font-semibold text-slate-800 dark:text-white border-t border-b border-slate-300";
    }
    if (row.isSubheader) {
      return "font-medium text-slate-700 dark:text-white";
    }
    return "text-slate-200 dark:text-slate-400 dark:text-white";
  };

  export default function IncomeStatementSection({
    canEdit,
    loggedIn = true,
    reportData,
    onContentChange,
    selectedPeriod,
    onDataUpdate,
    savedTableData,
    selectedColor,
  }: IncomeStatementSectionProps) {
    // DEBUG: Log when component renders
    console.log("🚀 IncomeStatementSection RENDER - selectedPeriod:", selectedPeriod, "exists:", !!selectedPeriod);
    
    // Create style object for amount column cells
    const amountColumnStyle = React.useMemo(() => {
      if (selectedColor) {
        console.log("🎨 Dashboard IncomeStatementSection - Creating style with color:", selectedColor);
        return {
          backgroundColor: selectedColor,
          color: '#000',
          background: selectedColor,
        };
      }
      return {};
    }, [selectedColor]);
    
    // Get financial data from context instead of props - simpler approach
    const {
      financialData: contextFinancialData,
      accountsData,
      isPeriodPending,
    } = useFinanceData();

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

  // Helper to format the date for display above Amount column (format: "OCT 25" or "SEP 25" - matching modal format)
  const getFormattedDate = (period: SelectedPeriod | null): string => {
    if (!period) {
      console.log("❌ getFormattedDate: No period provided");
      return "";
    }

    const monthNames = [
      "JAN", "FEB", "MAR", "APR", "MAY", "JUN",
      "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"
    ];

    const quarterNames: Record<number, string> = {
      1: "Q1", 2: "Q2", 3: "Q3", 4: "Q4",
    };

    try {
      // Get 2-digit year (matching modal format)
      const year = period.year ? period.year.slice(-2) : "";
      console.log("📅 getFormattedDate - period:", period, "year:", year, "viewMode:", period.viewMode);

      switch (period.viewMode) {
        case "monthly":
          const monthIndex = parseInt(period.month) - 1;
          if (monthIndex >= 0 && monthIndex < monthNames.length) {
            const result = `${monthNames[monthIndex]} ${year}`;
            console.log("📅 Monthly date result:", result);
            return result;
          }
          return year;
        case "quarterly":
          const quarterResult = `${quarterNames[period.activeQuarter]} ${year}`;
          console.log("📅 Quarterly date result:", quarterResult);
          return quarterResult;
        case "yearly":
          console.log("📅 Yearly date result:", year);
          return year;
        default:
          const defaultMonthIndex = parseInt(period.month) - 1;
          if (defaultMonthIndex >= 0 && defaultMonthIndex < monthNames.length) {
            const defaultResult = `${monthNames[defaultMonthIndex]} ${year}`;
            console.log("📅 Default date result:", defaultResult);
            return defaultResult;
          }
          return year;
      }
    } catch (error) {
      console.error("❌ Error formatting date:", error, period);
      return period.year ? period.year.slice(-2) : "";
    }
  };
    
    // Format the date for display - always calculate it directly
    const formattedDate = React.useMemo(() => {
      console.log("🔥 formattedDate useMemo - selectedPeriod:", selectedPeriod);
      if (!selectedPeriod) {
        console.log("IncomeStatement: No selectedPeriod provided");
        return "";
      }
      const date = getFormattedDate(selectedPeriod);
      console.log("🔥 IncomeStatement: Formatted date:", date, "from period:", selectedPeriod);
      return date;
    }, [selectedPeriod]);

    // Get current period data from context based on selectedPeriod
    const getCurrentPeriodData = React.useMemo(() => {
      console.log(
        "📊 Income Statement Section - Context data available:",
        !!contextFinancialData
      );
      console.log(
        "📊 Income Statement Section - Selected period:",
        selectedPeriod
      );
      console.log(
        "📊 Income Statement Section - Available data keys:",
        contextFinancialData ? Object.keys(contextFinancialData) : "No data"
      );

      if (!contextFinancialData) return null;

      // Get the data for the currently selected period
      if (!selectedPeriod) return null;
      const currentPeriodKey = getCurrentPeriodKey(selectedPeriod);
      console.log(
        "📊 Income Statement Section - Current period key:",
        currentPeriodKey
      );

      const currentPeriodData = contextFinancialData[currentPeriodKey];
      console.log(
        "📊 Income Statement Section - Current period data:",
        currentPeriodData ? currentPeriodData.length : 0,
        "items"
      );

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
    }, [contextFinancialData, selectedPeriod]);

    // Build income statement rows with calculated values - exactly matching financials-table.tsx approach
    const rows: Row[] = React.useMemo(() => {
      if (!getCurrentPeriodData) {
        return [];
      }

      return buildCategorizedIncomeStatement(
        getCurrentPeriodData,
        accountsData || undefined
      );
    }, [getCurrentPeriodData, accountsData]);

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

    // Determine which data to render - prioritize saved data over calculated data
    // This ensures shared reports show the correct saved data
    const rowsToRender: Row[] =
      savedTableData && savedTableData.length > 0
        ? savedTableData // Use saved data if it exists
        : rows; // Fall back to calculated data

    // Visibility logic matching financials-table.tsx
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

    return (
      <div className="w-full">
        <div className="flex items-center justify-between pb-4">
          <div className="flex items-center gap-3">
            <FinanceReportColumnConfigDropdown tableType="incomeStatement" />
            <FeedbackButton feedbackType="component" iconOnly={true} />
          </div>
          {selectedPeriod && (
            <div className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              {formattedDate || getFormattedDate(selectedPeriod)}
            </div>
          )}
        </div>
        <EditableCard
          canEdit={canEdit}
          loggedIn={loggedIn}
          title={reportData.incomeStatementTitle || "Income Statement"}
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
          headerDate={selectedPeriod ? (formattedDate || getFormattedDate(selectedPeriod) || '') : ''}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-t-2 border-b-2 border-slate-800 dark:border-white ">
                  <th className="px-4 py-3 text-left font-semibold text-slate-900 dark:text-white text-xs uppercase tracking-wide">
                    Account
                  </th>
                  <th 
                    className="px-4 py-3 text-right font-semibold text-slate-900 dark:text-white text-xs uppercase tracking-wide"
                    style={amountColumnStyle}
                  >
                    <div className="flex flex-col items-end justify-center gap-1">
                      {selectedPeriod && (() => {
                        const dateText = formattedDate || getFormattedDate(selectedPeriod);
                        console.log("🔥 TABLE HEADER - selectedPeriod:", selectedPeriod, "formattedDate:", formattedDate, "dateText:", dateText);
                        return (
                          <div className="text-sm font-semibold leading-tight whitespace-nowrap text-slate-700 dark:text-slate-300 mb-1 min-h-[20px]">
                            {dateText}
                          </div>
                        );
                      })()}
                      <div className="leading-tight uppercase text-xs">Amount</div>
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rowsToRender.filter(isRowVisible).map((r, index) => (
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
                        {r.isSubheader && r.section && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                              if (r.section) {
                                toggleSection(r.section);
                              }
                            }}
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                            }}
                            className="mr-3 inline-flex items-center text-slate-400 dark:text-white hover:text-slate-200 dark:text-slate-400 dark:text-white focus:outline-none transition-colors z-10 relative"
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
                    <td 
                      className="px-4 py-2 text-right font-mono text-sm"
                      style={amountColumnStyle}
                    >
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

              // Add children accounts
              const childItems = groupedByParent[parentId] || [];

              // Calculate unique account types for this parent group
              const parentGroupItems = childItems.filter(
                (i) => i.classCode === code
              );
              const parentUniqueTypes = new Set(
                parentGroupItems.map((i) => i.account_type)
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
              childItems
                .filter((i) => i.classCode === code)
                .forEach((item, idx) => {
                  rows.push({
                    id: `${title}-${code}-parent-${parentId}-child-${idx}`,
                    label: item.account_name,
                    amount: item.signedValue,
                    formattedAmount: formatCurrency(item.signedValue, "USD"),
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
                amount: totalValue,
                formattedAmount: formatCurrency(totalValue, "USD"),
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
              amount: i.signedValue,
              formattedAmount: formatCurrency(i.signedValue, "USD"),
              level: 1,
              section: title,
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

      // Add the section total row last with proper spacing
      rows.push({
        id: `${title}-total`,
        label: `TOTAL ${title.replace(/_/g, " ")}`,
        amount: total,
        formattedAmount: formatCurrency(total, "USD"),
        isTotal: true,
        level: 1,
        section: title,
        accountType: "",
      });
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

    return rows;
  }
