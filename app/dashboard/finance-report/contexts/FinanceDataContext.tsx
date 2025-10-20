"use client";

import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  useEffect,
} from "react";
import { useDataFetch } from "@/app/hooks/useDataFetch";
import { useNotificationSystem } from "@/app/hooks/useNotificationSystem";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
// Define the types for our context
interface Account {
  id: string;
  accountsearchdisplaynamecopy: string;
  acctnumber: string;
  accttype: string;
  parent?: string;
  parent_account?: string;
}

// Column configuration types
export interface DimensionColumnConfig {
  dimensionType:
    | "accounts"
    | "classes"
    | "departments"
    | "locations"
    | "subsidiaries"
    | null;
  selectedValues: { id: string; name: string }[];
}

interface FinancialDataItem {
  account_id?: string;
  account_name?: string;
  account?: string;
  account_type?: string;
  type?: string;
  balance?: string;
  amount?: string;
  statement?: string;
  [key: string]: any;
}

interface FinanceDataContextType {
  financialData: { [key: string]: FinancialDataItem[] } | null;
  isPeriodPending?: (periodKey: string) => boolean;
  accountsData: Account[] | null;
  setFinancialData: React.Dispatch<
    React.SetStateAction<{ [key: string]: FinancialDataItem[] } | null>
  >;
  loadingFinancialData: boolean;
  loadingAccountsData: boolean;
  errorFinancialData: string | null;
  errorAccountsData: string | null;
  refreshAccountsData: () => void;
  parentAccountMap: Record<string, Account[]>;
  accountsById: Record<string, Account>;
  // Column configuration
  columnSelections: {
    balanceSheet: { dimensionColumns: DimensionColumnConfig };
    incomeStatement: { dimensionColumns: DimensionColumnConfig };
  };
  setDimensionColumnType: (
    tableType: "balanceSheet" | "incomeStatement",
    dimensionType: string | null
  ) => void;
  setDimensionColumnValues: (
    tableType: "balanceSheet" | "incomeStatement",
    values: { id: string; name: string }[]
  ) => void;
  clearDimensionColumns: (
    tableType: "balanceSheet" | "incomeStatement"
  ) => void;
  getDimensionColumns: (
    tableType: "balanceSheet" | "incomeStatement"
  ) => DimensionColumnConfig;
}

// Create the context with default values
const FinanceDataContext = createContext<FinanceDataContextType>({
  financialData: null,
  isPeriodPending: undefined,
  accountsData: null,
  setFinancialData: () => {},
  loadingFinancialData: false,
  loadingAccountsData: false,
  errorFinancialData: null,
  errorAccountsData: null,
  refreshAccountsData: () => {},
  parentAccountMap: {},
  accountsById: {},
  // Column configuration defaults
  columnSelections: {
    balanceSheet: {
      dimensionColumns: { dimensionType: null, selectedValues: [] },
    },
    incomeStatement: {
      dimensionColumns: { dimensionType: null, selectedValues: [] },
    },
  },
  setDimensionColumnType: () => {},
  setDimensionColumnValues: () => {},
  clearDimensionColumns: () => {},
  getDimensionColumns: () => ({ dimensionType: null, selectedValues: [] }),
});

// Provider component
export function FinanceDataProvider({
  children,
  initialFinancialData = null,
}: {
  children: ReactNode;
  initialFinancialData?: { [key: string]: FinancialDataItem[] } | null;
}) {
  const { selectedInstance } = useNetSuiteInstance();
  const [pendingPeriods, setPendingPeriods] = useState<Set<string>>(new Set());
  const { showNetSuiteError } = useNotificationSystem();
  // State for financial data (can be set by parent components)
  const [financialData, setFinancialData] = useState<{
    [key: string]: FinancialDataItem[];
  } | null>(initialFinancialData);
  const [loadingFinancialData, setLoadingFinancialData] =
    useState<boolean>(false);
  const [errorFinancialData, setErrorFinancialData] = useState<string | null>(
    null
  );

  // Account mappings
  const [parentAccountMap, setParentAccountMap] = useState<
    Record<string, Account[]>
  >({});
  const [accountsById, setAccountsById] = useState<Record<string, Account>>({});

  // Column configuration state
  const [columnSelections, setColumnSelections] = useState({
    balanceSheet: {
      dimensionColumns: {
        dimensionType: null,
        selectedValues: [],
      } as DimensionColumnConfig,
    },
    incomeStatement: {
      dimensionColumns: {
        dimensionType: null,
        selectedValues: [],
      } as DimensionColumnConfig,
    },
  });

  // Use the data fetch hook for accounts data
  const {
    data: accountsData,
    loading: loadingAccountsData,
    error: errorAccountsData,
    fetchData: fetchAccountsData,
  } = useDataFetch<any>({
    disableAutoNotifications: true, // We handle notifications manually in the context
    onSuccess: (data) => {
      console.log("Accounts data fetched successfully in context");
      if (data?.items) {
        processAccountsData(data.items);

        // Log some sample data to verify the accounts loaded correctly
        console.log(`Successfully loaded ${data.items.length} accounts`);
        if (data.items.length > 0) {
          console.log("Sample account:", data.items[0]);
        }
      }
    },
    onError: (error) => {
      // Show user-friendly notification for NetSuite errors
      showNetSuiteError(error);
    },
  });

  // Process accounts data to create parent-child mapping and by-id lookup
  const processAccountsData = (accounts: Account[]) => {
    const parentMap: Record<string, Account[]> = {};
    const byIdMap: Record<string, Account> = {};

    // Group accounts by parent and build the by-id lookup
    accounts.forEach((account: Account) => {
      // Add to by-id lookup
      byIdMap[account.id] = account;

      // Add to parent-child mapping
      const parentId = account.parent || "root";
      if (!parentMap[parentId]) {
        parentMap[parentId] = [];
      }
      parentMap[parentId].push(account);
    });

    setParentAccountMap(parentMap);
    setAccountsById(byIdMap);

    // Log the created mappings
    console.log(
      `Created account mappings: ${
        Object.keys(parentMap).length
      } parent groups, ${Object.keys(byIdMap).length} accounts by ID`
    );
  };

  // Process initial financial data to link with accounts if provided
  useEffect(() => {
    if (initialFinancialData && Object.keys(accountsById).length > 0) {
      // Deep clone the initial data
      const processedData = JSON.parse(JSON.stringify(initialFinancialData));

      // Process each period's data
      Object.keys(processedData).forEach((periodKey) => {
        const periodData = processedData[periodKey];

        // Update each item with account info from accountsById if available
        periodData.forEach((item: FinancialDataItem) => {
          if (item.account_id && accountsById[item.account_id]) {
            const account = accountsById[item.account_id];
            // Set the account name from the accounts data if not already set
            if (!item.account_name || item.account_name === "Unknown Account") {
              item.account_name = account.accountsearchdisplaynamecopy;
            }
            // Set the account type from the accounts data if not already set
            if (!item.account_type) {
              item.account_type = account.accttype;
            }
          }
        });
      });

      // Update the financial data with the processed data
      setFinancialData(processedData);
      console.log("Updated financial data with account information");
    } else if (initialFinancialData && Object.keys(accountsById).length === 0) {
      // Fallback: Set financial data directly if no accounts data available (for chatbot context)
      console.log(
        "Setting initial financial data directly (no accounts data available)"
      );
      setFinancialData(initialFinancialData);
    }
  }, [initialFinancialData, accountsById]);

  // Fetch accounts data on component mount
  useEffect(() => {
    console.log("Fetching accounts data...");
    refreshAccountsData();
  }, []);

  // Function to refresh accounts data
  const refreshAccountsData = () => {
    console.log("Refreshing accounts data from API...");
    fetchAccountsData({
      url: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
      method: "POST",
      body: {
        q: "SELECT child.id, child.acctnumber, child.accountsearchdisplaynamecopy, child.parent, parentAccount.accountsearchdisplaynamecopy AS parent_account, child.accttype FROM account AS child LEFT JOIN account AS parentAccount ON child.parent = parentAccount.id",
      },
      instanceId: selectedInstance?.id,
    });
  };

  // When accountsData changes, process it
  useEffect(() => {
    if (selectedInstance) {
      if (accountsData?.items) {
        console.log(`Processing ${accountsData.items.length} accounts...`);
        processAccountsData(accountsData.items);
      }
    }
  }, [accountsData, selectedInstance]);

  // Column configuration functions
  const setDimensionColumnType = (
    tableType: "balanceSheet" | "incomeStatement",
    dimensionType: string | null
  ) => {
    console.log("Dashboard FinanceDataContext setDimensionColumnType called:", {
      tableType,
      dimensionType,
    });
    setColumnSelections((prev) => {
      const newState = {
        ...prev,
        [tableType]: {
          ...prev[tableType],
          dimensionColumns: {
            ...prev[tableType].dimensionColumns,
            dimensionType: dimensionType as any,
          },
        },
      };
      console.log(
        "Dashboard FinanceDataContext setDimensionColumnType new state:",
        newState
      );
      return newState;
    });
  };

  const setDimensionColumnValues = (
    tableType: "balanceSheet" | "incomeStatement",
    values: { id: string; name: string }[]
  ) => {
    console.log(
      "Dashboard FinanceDataContext setDimensionColumnValues called:",
      { tableType, values }
    );
    setColumnSelections((prev) => {
      const newState = {
        ...prev,
        [tableType]: {
          ...prev[tableType],
          dimensionColumns: {
            ...prev[tableType].dimensionColumns,
            selectedValues: values,
          },
        },
      };
      console.log(
        "Dashboard FinanceDataContext setDimensionColumnValues new state:",
        newState
      );
      return newState;
    });
  };

  const clearDimensionColumns = (
    tableType: "balanceSheet" | "incomeStatement"
  ) => {
    console.log(
      "Dashboard FinanceDataContext clearDimensionColumns called for",
      tableType
    );
    setColumnSelections((prev) => ({
      ...prev,
      [tableType]: {
        ...prev[tableType],
        dimensionColumns: { dimensionType: null, selectedValues: [] },
      },
    }));
  };

  const getDimensionColumns = (
    tableType: "balanceSheet" | "incomeStatement"
  ): DimensionColumnConfig => {
    const result = columnSelections[tableType].dimensionColumns;
    console.log(
      "Dashboard FinanceDataContext getDimensionColumns called for",
      tableType,
      "returning:",
      result
    );
    return result;
  };

  return (
    <FinanceDataContext.Provider
      value={{
        financialData,
        isPeriodPending: (key: string) => pendingPeriods.has(key.toLowerCase()),
        accountsData: accountsData?.items || null,
        setFinancialData,
        loadingFinancialData,
        loadingAccountsData,
        errorFinancialData,
        errorAccountsData,
        refreshAccountsData,
        parentAccountMap,
        accountsById,
        // Column configuration
        columnSelections,
        setDimensionColumnType,
        setDimensionColumnValues,
        clearDimensionColumns,
        getDimensionColumns,
      }}
    >
      {children}
    </FinanceDataContext.Provider>
  );
}

// Custom hook to use the finance data context
export function useFinanceData() {
  const context = useContext(FinanceDataContext);
  if (context === undefined) {
    throw new Error("useFinanceData must be used within a FinanceDataProvider");
  }
  return context;
}
