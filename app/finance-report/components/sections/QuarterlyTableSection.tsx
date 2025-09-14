import React from "react";
import EditableCard from "../EditableCard";
import EditableTable from "../EditableTable";
import { defaultReportData } from "../../constants/reportTemplate";
import {
  type FinancialData,
  transformDataWithCache,
  type SelectedPeriod,
} from "../../utils/financialDataService";
import { useFinanceData } from "../../contexts/FinanceDataContext";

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

      console.log(`Month ${monthNum + 1} metrics:`, {
        revenueTotal,
        cogsTotal,
        grossProfit,
        grossProfitMargin,
        opexTotal,
        netIncome,
      });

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
    console.log(
      "Quarterly Table Section: transformedData calculation triggered:",
      {
        hasSavedTableData: !!savedTableData,
        savedTableDataLength: savedTableData?.length || 0,
        hasContextFinancialData: !!contextFinancialData,
        hasFinancialData: !!financialData,
        hasSelectedPeriod: !!selectedPeriod,
        selectedPeriodYear: selectedPeriod?.year,
      }
    );

    // If we have saved data, use it instead of calculating
    if (savedTableData && savedTableData.length > 0) {
      console.log("Quarterly Table Section: Using saved data:", savedTableData);
      console.log(
        "Quarterly Table Section: Saved data structure:",
        savedTableData[0]
      );

      // Ensure the saved data has the correct structure
      const validatedData = savedTableData.map((row) => ({
        period: row.period || row["period"] || "",
        revenue: row.revenue || row["revenue"] || "",
        netIncome: row.netIncome || row["netIncome"] || "",
        grossProfitMargin:
          row.grossProfitMargin || row["grossProfitMargin"] || "",
      }));

      console.log(
        "Quarterly Table Section: Validated saved data:",
        validatedData
      );
      return validatedData;
    }

    // Use context data if available
    if (contextFinancialData && selectedPeriod) {
      console.log("Quarterly Table Section: Using context financial data");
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

      console.log(
        "Quarterly Table Section: Generated monthly data from context:",
        monthlyData
      );
      return monthlyData;
    }

    // Always generate a data structure even when no financial data is available
    // This ensures the data can be persisted and the table is always rendered
    console.log(
      "Quarterly Table Section: No financial data available, generating default structure"
    );
    const currentYear = selectedPeriod?.year || new Date().getFullYear();

    // Generate a default data structure that can be persisted
    const defaultData = monthNames.map((month) => ({
      period: `${month} ${currentYear}`,
      revenue: "-",
      netIncome: "-",
      grossProfitMargin: "-",
    }));

    console.log(
      "Quarterly Table Section: Generated default data structure:",
      defaultData
    );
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
      console.log(
        "Quarterly Table Section: Using saved headers:",
        savedHeaders
      );

      // Ensure the saved headers have the correct structure
      const validatedHeaders = {
        period: savedHeaders.period || "Month",
        revenue: savedHeaders.revenue || "Revenue",
        netIncome: savedHeaders.netIncome || "Net Income",
        grossProfitMargin:
          savedHeaders.grossProfitMargin || "Gross Profit Margin",
      };

      console.log(
        "Quarterly Table Section: Validated saved headers:",
        validatedHeaders
      );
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
    console.log("Quarterly Table Section: Data persistence effect triggered:", {
      hasTransformedData: !!transformedData,
      transformedDataLength: transformedData?.length || 0,
      hasTransformedHeaders: !!transformedHeaders,
      hasOnDataUpdate: !!onDataUpdate,
      savedTableDataLength: savedTableData?.length || 0,
      savedHeadersKeys: savedHeaders ? Object.keys(savedHeaders) : [],
    });

    if (
      transformedData &&
      transformedData.length > 0 &&
      transformedHeaders &&
      onDataUpdate
    ) {
      console.log("Quarterly Table Section: Capturing data for persistence:", {
        dataLength: transformedData.length,
        firstRow: transformedData[0],
        headers: transformedHeaders,
      });
      onDataUpdate(transformedData, transformedHeaders);
    } else {
      console.log("Quarterly Table Section: Cannot persist data:", {
        reason: !transformedData
          ? "No transformed data"
          : !transformedData.length
          ? "Empty transformed data"
          : !transformedHeaders
          ? "No transformed headers"
          : !onDataUpdate
          ? "No onDataUpdate callback"
          : "Unknown",
      });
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
      console.log(
        "Quarterly Table Section: Initializing block with calculated data:",
        transformedData.length,
        "data points"
      );
      onDataUpdate(transformedData, transformedHeaders);
    }
  }, [transformedData, transformedHeaders, savedTableData, onDataUpdate]);

  // Handle data changes from EditableTable
  const handleTableDataChange = React.useCallback(
    (data: CustomTableData[]) => {
      console.log("Quarterly Table Section: Table data changed by user:", {
        dataLength: data?.length || 0,
        firstRow: data?.[0],
      });

      // Call the callback if provided
      if (onTableDataChange) {
        onTableDataChange(data);
      }

      // Also trigger data persistence through onDataUpdate
      if (onDataUpdate && data && data.length > 0) {
        console.log("Quarterly Table Section: Persisting user-edited data");
        onDataUpdate(data, transformedHeaders);
      }
    },
    [onTableDataChange, onDataUpdate, transformedHeaders]
  );

  // Handle header changes from EditableTable
  const handleTableHeaderChange = React.useCallback(
    (headers: CustomTableHeaders) => {
      console.log(
        "Quarterly Table Section: Table headers changed by user:",
        headers
      );

      // Call the callback if provided
      if (onTableHeaderChange) {
        onTableHeaderChange(headers);
      }

      // Also trigger data persistence through onDataUpdate
      if (onDataUpdate && transformedData && transformedData.length > 0) {
        console.log("Quarterly Table Section: Persisting user-edited headers");
        onDataUpdate(transformedData, headers);
      }
    },
    [onTableHeaderChange, onDataUpdate, transformedData]
  );

  // Trigger auto-height recalculation when table data changes
  React.useEffect(() => {
    console.log(
      "[QuarterlyTable] Data changed, triggering auto-height:",
      transformedData?.length || 0
    );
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
          console.log(
            "[QuarterlyTable] Dispatching event to block:",
            blockElement.getAttribute("data-block-id")
          );
          blockElement.dispatchEvent(event);
        } else {
          console.log("[QuarterlyTable] No block element found");
        }
      } else {
        console.log("[QuarterlyTable] No block container found");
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
