import React from "react";
import EditableCard from "../EditableCard";
import EditableTable from "../EditableTable";
import { defaultReportData } from "@/app/components/blocks/constants/reportTemplate";
import {
  type FinancialData,
  transformDataWithCache,
  type SelectedPeriod,
} from "@/app/components/blocks/utils/financialDataService";
import { useFinanceData } from "@/app/finance-report/contexts/FinanceDataContext";

// Classification rules with normal balance for sign inference (from MetricsSection)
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
    name: "Operating Expenses",
    abbreviation: "OPEX",
    netSuiteType: "Expense",
    isDefault: true,
    normalBalance: "Debit",
  },
];

// Month names for formatting
const monthNames = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

// Define custom table data types that match EditableTable component
interface CustomTableData {
  period: string;
  revenue: string;
  netIncome: string;
  grossProfitMargin: string;
  [key: string]: string;
}

interface CustomTableHeaders {
  period: string;
  revenue: string;
  netIncome: string;
  grossProfitMargin: string;
  [key: string]: string;
}

interface QuarterlyTableSectionProps {
  canEdit?: boolean;
  loggedIn?: boolean;
  reportData: typeof defaultReportData;
  onContentChange: (
    field: keyof typeof defaultReportData,
    value: string
  ) => void;
  onTableDataChange?: (data: CustomTableData[]) => void;
  onTableHeaderChange?: (headers: CustomTableHeaders) => void;
  financialData?: FinancialData | null;
  selectedPeriod?: SelectedPeriod;
  onDataUpdate?: (
    tableData: CustomTableData[],
    headers: CustomTableHeaders
  ) => void;
  savedTableData?: CustomTableData[];
  savedHeaders?: CustomTableHeaders;
}

// Memoized component to prevent unnecessary re-renders
export default React.memo(function QuarterlyTableSection({
  canEdit,
  reportData,
  onContentChange,
  onTableDataChange,
  onTableHeaderChange,
  financialData,
  selectedPeriod,
  loggedIn = true,
  onDataUpdate,
  savedTableData,
  savedHeaders,
}: QuarterlyTableSectionProps) {
  // Get financial data from context (like in MetricsSection)
  const { financialData: contextFinancialData } = useFinanceData();

  // Helper to get the current period key in the format stored in the data
  const getCurrentPeriodKey = (
    period?: SelectedPeriod,
    monthNum?: number
  ): string => {
    if (!period) return "";

    const monthsArray = [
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

    // If month number is provided, use that specific month
    if (monthNum !== undefined) {
      const month = monthsArray[monthNum];
      return `${month}-${period.year}`;
    }

    // Otherwise use the selected month from period
    const month = monthsArray[parseInt(period.month) - 1];
    return `${month}-${period.year}`;
  };

  // Helper function to format currency values appropriately based on their magnitude
  const formatCurrency = (value: number): string => {
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`;
    } else if (value >= 100000) {
      // For values between 100K and 1M, show as $XXXk without decimal
      return `$${Math.round(value / 1000)}K`;
    } else if (value >= 1000) {
      // For values under 100K, show one decimal point
      return `$${(value / 1000).toFixed(1)}K`;
    } else if (value > 0) {
      return `$${value.toFixed(0)}`;
    }
    return "-";
  };

  // Helper function to format percentage values
  const formatPercentage = (value: number): string => {
    return `${value.toFixed(1)}%`;
  };

  // Processes raw financial data from context for a specific month
  const processMonthData = React.useCallback(
    (monthNum: number) => {
      if (!contextFinancialData || !selectedPeriod) return null;

      // Get data for the specific month
      const periodKey = getCurrentPeriodKey(selectedPeriod, monthNum);
      const monthData = contextFinancialData[periodKey];

      if (!monthData || monthData.length === 0) {
        return null; // No data for this month
      }

      // Extract and process income statement items - MATCH INCOME STATEMENT APPROACH
      const incomeItems = monthData
        .filter(
          (item) =>
            item.statement === "income" || item.statement === "Income Statement"
        )
        .map((item) => {
          // Get account info
          const accountName = item.account_name || item.account || "Unknown";
          const accountType = item.account_type || "Expense";

          // Parse the amount/balance value - EXACTLY like IncomeStatementSection
          let rawValue: number;
          if (typeof item.balance === "string") {
            // Remove any commas and convert to number
            rawValue = parseFloat(item.balance.replace(/,/g, "")) || 0;
          } else if (typeof item.balance === "number") {
            rawValue = item.balance;
          } else if (typeof item.amount === "string") {
            rawValue = parseFloat(item.amount.replace(/,/g, "")) || 0;
          } else if (typeof item.amount === "number") {
            rawValue = item.amount;
          } else {
            rawValue = 0;
          }

          // Get the classification rule
          const ruleCandidates = classificationRules.filter(
            (r) => r.netSuiteType === accountType
          );
          let rule = ruleCandidates.find(
            (r) =>
              !r.isDefault &&
              (accountName || "").toLowerCase().includes(r.name.toLowerCase())
          );
          if (!rule) rule = ruleCandidates.find((r) => r.isDefault);
          if (!rule) {
            return null;
          }

          // Apply the correct sign based on normal balance - CRITICAL FIX
          const signedValue =
            rule.normalBalance === "Credit" ? -rawValue : rawValue;

          return {
            id: item.id || item.account_id || Math.random().toString(),
            account: accountName,
            account_name: accountName,
            amount: rawValue,
            signedValue: signedValue, // Keep both raw and signed values
            classCode: rule.abbreviation,
            type: rule.name.toLowerCase().includes("income")
              ? "revenue"
              : rule.name.toLowerCase().includes("cost of goods")
              ? "cost_of_goods_sold"
              : "expense",
            date: item.date || new Date().toISOString().split("T")[0],
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null);

      if (!incomeItems || incomeItems.length === 0) {
        return null;
      }

      // Group by section codes - LIKE INCOME STATEMENT
      const sectionMap: Record<string, string[]> = {
        REVENUE: ["INC"],
        COGS: ["COGS", "CDEP"],
        OPEX: ["OPEX", "EDEP", "AMT"],
        OTHER_INCOME: ["IINC", "OINC"],
        OTHER_EXPENSES: ["IEXP", "OEXP"],
        TAX: ["TEXP"],
      };

      // Sum function - LIKE INCOME STATEMENT
      const sum = (codes: string[]) =>
        incomeItems
          .filter((i) => i.classCode && codes.includes(i.classCode))
          .reduce((acc, i) => acc + i.signedValue, 0);

      // Calculate key metrics - USING INCOME STATEMENT APPROACH
      const revenueTotal = sum(sectionMap.REVENUE);
      const cogsTotal = sum(sectionMap.COGS);
      const grossProfit = revenueTotal - cogsTotal;
      const opexTotal = sum(sectionMap.OPEX);
      const netIncome = grossProfit - opexTotal;

      // Calculate gross profit margin
      const grossProfitMargin =
        revenueTotal !== 0 ? (grossProfit / revenueTotal) * 100 : 0;

      return {
        revenue: Math.abs(revenueTotal), // Revenue is displayed as positive
        netIncome: netIncome,
        grossProfitMargin: grossProfitMargin,
      };
    },
    [contextFinancialData, selectedPeriod]
  );

  // Transform financial data to yearly format with monthly breakdown
  const transformedData = React.useMemo<CustomTableData[]>(() => {

    // If we have saved data, use it instead of calculating
    if (savedTableData && savedTableData.length > 0) {

      // Ensure the saved data has the correct structure
      const validatedData = savedTableData.map((row) => ({
        period: row.period || row["period"] || "",
        revenue: row.revenue || row["revenue"] || "",
        netIncome: row.netIncome || row["netIncome"] || "",
        grossProfitMargin:
          row.grossProfitMargin || row["grossProfitMargin"] || "",
      }));

      return validatedData;
    }

    // Use context data if available
    if (contextFinancialData && selectedPeriod) {
      const year = selectedPeriod.year;
      const monthlyData: CustomTableData[] = [];

      // Process each month of the year
      for (let month = 0; month < 12; month++) {
        const data = processMonthData(month);

        if (data) {
          monthlyData.push({
            period: `${monthNames[month]} ${year}`,
            revenue: formatCurrency(data.revenue),
            netIncome: formatCurrency(data.netIncome),
            grossProfitMargin: formatPercentage(data.grossProfitMargin),
          });
        } else {
          // Add empty data for months without data
          monthlyData.push({
            period: `${monthNames[month]} ${year}`,
            revenue: "-",
            netIncome: "-",
            grossProfitMargin: "-",
          });
        }
      }

      return monthlyData;
    }

    const currentYear = selectedPeriod?.year || new Date().getFullYear();

    // Generate a default data structure that can be persisted
    const defaultData = monthNames.map((month) => ({
      period: `${month} ${currentYear}`,
      revenue: "-",
      netIncome: "-",
      grossProfitMargin: "-",
    }));

    return defaultData;
  }, [
    contextFinancialData,
    financialData,
    processMonthData,
    selectedPeriod,
    savedTableData,
  ]);

  // Update headers to match updated TableData structure
  const transformedHeaders = React.useMemo<CustomTableHeaders>(() => {
    // If we have saved headers, use them instead of default
    if (savedHeaders && Object.keys(savedHeaders).length > 0) {

      // Ensure the saved headers have the correct structure
      const validatedHeaders = {
        period: savedHeaders.period || "Month",
        revenue: savedHeaders.revenue || "Revenue",
        netIncome: savedHeaders.netIncome || "Net Income",
        grossProfitMargin:
          savedHeaders.grossProfitMargin || "Gross Profit Margin",
      };
      return validatedHeaders;
    }

    return {
      period: "Month",
      revenue: "Revenue",
      netIncome: "Net Income",
      grossProfitMargin: "Gross Profit Margin",
    };
  }, [savedHeaders]);

  // Data persistence logic - capture table data for persistence
  React.useEffect(() => {

    if (
      transformedData &&
      transformedData.length > 0 &&
      transformedHeaders &&
      onDataUpdate
    ) {
      onDataUpdate(transformedData, transformedHeaders);
    } 
  }, [
    transformedData,
    transformedHeaders,
    onDataUpdate,
    savedTableData,
    savedHeaders,
  ]);

  // Ensure data is saved to the block when it's first created and has no saved data
  React.useEffect(() => {
    if (
      transformedData &&
      transformedData.length > 0 &&
      (!savedTableData || savedTableData.length === 0) &&
      onDataUpdate
    ) {
      onDataUpdate(transformedData, transformedHeaders);
    }
  }, [transformedData, transformedHeaders, savedTableData, onDataUpdate]);

  // Handle data changes from EditableTable
  const handleTableDataChange = React.useCallback(
    (data: CustomTableData[]) => {

      // Call the callback if provided
      if (onTableDataChange) {
        onTableDataChange(data);
      }

      // Also trigger data persistence through onDataUpdate
      if (onDataUpdate && data && data.length > 0) {
        onDataUpdate(data, transformedHeaders);
      }
    },
    [onTableDataChange, onDataUpdate, transformedHeaders]
  );

  // Handle header changes from EditableTable
  const handleTableHeaderChange = React.useCallback(
    (headers: CustomTableHeaders) => {

      // Call the callback if provided
      if (onTableHeaderChange) {
        onTableHeaderChange(headers);
      }

      // Also trigger data persistence through onDataUpdate
      if (onDataUpdate && transformedData && transformedData.length > 0) {
        onDataUpdate(transformedData, headers);
      }
    },
    [onTableHeaderChange, onDataUpdate, transformedData]
  );

  // Trigger auto-height recalculation when table data changes
  React.useEffect(() => {
    const timeoutId = setTimeout(() => {
      const event = new CustomEvent("force-remeasure", {
        detail: { reason: "content-change" },
      });

      const blockContainer = document.querySelector(
        '[data-content="quarterly-table-section"]'
      );
      if (blockContainer) {
        const blockElement = blockContainer.closest("[data-block-id]");
        if (blockElement) {
          blockElement.dispatchEvent(event);
        }
      }
    }, 100);

    return () => clearTimeout(timeoutId);
  }, [transformedData]);

  return (
    <div className="report-section" data-content="quarterly-table-section">
      <EditableCard
        canEdit={canEdit}
        loggedIn={loggedIn}
        title={"Yearly Performance by Month"}
        description={
          "Monthly breakdown of revenue, net income, and profitability metrics"
        }
        onTitleChange={(value) => onContentChange("quarterlyTableTitle", value)}
        onDescriptionChange={(value) =>
          onContentChange("quarterlyTableDescription", value)
        }
      >
        <EditableTable
          canEdit={canEdit}
          loggedIn={loggedIn}
          initialData={transformedData || []}
          headers={transformedHeaders}
          onDataChange={handleTableDataChange}
          onHeaderChange={handleTableHeaderChange}
        />

        {selectedPeriod && (
          <div className="mt-2 text-xs text-muted-foreground">
            Financial performance for {selectedPeriod.year}
          </div>
        )}
      </EditableCard>
    </div>
  );
});
