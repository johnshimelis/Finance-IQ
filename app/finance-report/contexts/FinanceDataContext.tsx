"use client";

import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  useEffect,
  useMemo,
  useCallback,
} from "react";
import { useDataFetch } from "@/app/hooks/useDataFetch";
import { useNotificationSystem } from "@/app/hooks/useNotificationSystem";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { getDemoFinancialData } from "@/app/lib/demoData";
// Define the types for our context
interface Account {
  id: string;
  accountsearchdisplaynamecopy: string;
  acctnumber: string;
  accttype: string;
  parent?: string;
  parent_account?: string;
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
  class_name?: string;
  department_name?: string;
  location_name?: string;
  subsidiary_name?: string;
  [key: string]: any;
}

// Filter types for report filtering
export interface ReportFilter {
  id: string;
  type: "accounts" | "classes" | "departments" | "locations" | "subsidiaries";
  selectedValues: {
    id: string;
    name: string;
  }[];
}

export interface FilterGroup {
  [filterId: string]: ReportFilter;
}

// Column configuration types (similar to AnalysisFilterContext)
export interface DimensionColumnConfig {
  dimensionType:
    | "accounts"
    | "classes"
    | "departments"
    | "locations"
    | "subsidiaries"
    | null;
  selectedValues: {
    id: string;
    name: string;
  }[];
}

export type DetailLevel = "summary" | "moderate" | "detailed";

export interface TableColumnSelections {
  dimensionColumns: DimensionColumnConfig;
  detailLevel?: DetailLevel;
}

interface FinanceDataContextType {
  financialData: { [key: string]: FinancialDataItem[] } | null;
  rawFinancialData: { [key: string]: FinancialDataItem[] } | null;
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

  // Filter functionality
  filters: FilterGroup;
  addFilter: (filter: ReportFilter) => void;
  updateFilter: (filterId: string, updates: Partial<ReportFilter>) => void;
  removeFilter: (filterId: string) => void;
  clearAllFilters: () => void;
  setFilters: (filters: FilterGroup) => void;
  getActiveFiltersCount: () => number;
  isFilterActive: boolean;

  // Column configuration functionality
  columnSelections: {
    balanceSheet: TableColumnSelections;
    incomeStatement: TableColumnSelections;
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
  setDetailLevel: (
    tableType: "balanceSheet" | "incomeStatement",
    level: DetailLevel
  ) => void;
  getDetailLevel: (
    tableType: "balanceSheet" | "incomeStatement"
  ) => DetailLevel;
}

// Create the context with default values
const FinanceDataContext = createContext<FinanceDataContextType>({
  financialData: null,
  rawFinancialData: null,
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
  filters: {},
  addFilter: () => {},
  updateFilter: () => {},
  removeFilter: () => {},
  clearAllFilters: () => {},
  setFilters: () => {},
  getActiveFiltersCount: () => 0,
  isFilterActive: false,
  columnSelections: {
    balanceSheet: {
      dimensionColumns: {
        dimensionType: null,
        selectedValues: [],
      },
      detailLevel: "detailed",
    },
    incomeStatement: {
      dimensionColumns: {
        dimensionType: null,
        selectedValues: [],
      },
      detailLevel: "detailed",
    },
  },
  setDimensionColumnType: () => {},
  setDimensionColumnValues: () => {},
  clearDimensionColumns: () => {},
  getDimensionColumns: () => ({
    dimensionType: null,
    selectedValues: [],
    includeConsolidated: false,
  }),
  setDetailLevel: () => {},
  getDetailLevel: () => "detailed",
});

// Provider component
export function FinanceDataProvider({
  children,
  initialFinancialData = null,
  initialAccountsData = null,
  skipAccountsFetch = false,
  initialFilters = {},
  initialColumns = {
    balanceSheet: {
      dimensionColumns: {
        dimensionType: null,
        selectedValues: [],
      },
      detailLevel: "detailed",
    },
    incomeStatement: {
      dimensionColumns: {
        dimensionType: null,
        selectedValues: [],
      },
      detailLevel: "detailed",
    },
  },
}: {
  children: ReactNode;
  initialFinancialData?: { [key: string]: FinancialDataItem[] } | null;
  initialAccountsData?: Account[] | null;
  skipAccountsFetch?: boolean;
  initialFilters?: FilterGroup;
  initialColumns?: {
    balanceSheet: TableColumnSelections;
    incomeStatement: TableColumnSelections;
  };
}) {
  const { selectedInstance } = useNetSuiteInstance();
  const [pendingPeriods, setPendingPeriods] = useState<Set<string>>(new Set());
  const { showNetSuiteError } = useNotificationSystem();

  // State for financial data (can be set by parent components)
  const [rawFinancialData, setRawFinancialData] = useState<{
    [key: string]: FinancialDataItem[];
  } | null>(() => {
    // If no initial data and we're in demo mode, use demo data
    if (!initialFinancialData && selectedInstance?.id === "demo-instance") {
      const demoData = getDemoFinancialData();
      return demoData.financial_data;
    }
    return initialFinancialData;
  });

  // Filter state
  const [filters, setFilters] = useState<FilterGroup>(initialFilters);

  // Column configuration state
  const [columnSelections, setColumnSelections] = useState<{
    balanceSheet: TableColumnSelections;
    incomeStatement: TableColumnSelections;
  }>(initialColumns);

  // Track if columns have been modified by user to prevent overwriting with initialColumns
  const columnsModifiedByUserRef = React.useRef(false);
  // Track the last initialColumns that was applied to detect if it's a new value from server
  const lastAppliedInitialColumnsRef = React.useRef<string>(
    JSON.stringify(initialColumns)
  );

  // Sync column selections when initialColumns prop changes
  useEffect(() => {
    console.log(
      "[FinanceDataContext] initialColumns prop changed:",
      initialColumns
    );
    console.log(
      "[FinanceDataContext] Current columnSelections before update:",
      JSON.parse(JSON.stringify(columnSelections))
    );
    console.log(
      "[FinanceDataContext] Columns modified by user:",
      columnsModifiedByUserRef.current
    );

    const initialStr = JSON.stringify(initialColumns);
    const lastAppliedStr = lastAppliedInitialColumnsRef.current;

    // Only sync if:
    // 1. initialColumns is actually different from what we last applied, AND
    // 2. User hasn't made local changes (or the new initialColumns matches what user changed to)
    const isNewInitialValue = initialStr !== lastAppliedStr;
    const currentStr = JSON.stringify(columnSelections);
    const columnsChanged = currentStr !== initialStr;

    if (isNewInitialValue && columnsChanged) {
      // Check if user has made changes that differ from the new initialColumns
      if (columnsModifiedByUserRef.current) {
        // User has made changes - only update if the new initialColumns matches current state
        // (meaning user's changes were saved and we're getting the updated value back)
        if (currentStr === initialStr) {
          console.log(
            "[FinanceDataContext] New initialColumns matches user changes, updating"
          );
          setColumnSelections(initialColumns);
          lastAppliedInitialColumnsRef.current = initialStr;
          columnsModifiedByUserRef.current = false; // Reset flag since changes are now saved
        } else {
          console.log(
            "[FinanceDataContext] User has made local changes, skipping sync to preserve user changes"
          );
          return;
        }
      } else {
        // No user changes, safe to sync
        console.log(
          "[FinanceDataContext] Column selections differ, updating from saved report data"
        );
        setColumnSelections(initialColumns);
        lastAppliedInitialColumnsRef.current = initialStr;
      }
      console.log(
        "[FinanceDataContext] columnSelections updated to:",
        JSON.parse(JSON.stringify(initialColumns))
      );
      console.log(
        "[FinanceDataContext] Income Statement dimension columns:",
        initialColumns.incomeStatement.dimensionColumns.selectedValues.length,
        "values, detailLevel:",
        initialColumns.incomeStatement.detailLevel
      );
      console.log(
        "[FinanceDataContext] Balance Sheet dimension columns:",
        initialColumns.balanceSheet.dimensionColumns.selectedValues.length,
        "values, detailLevel:",
        initialColumns.balanceSheet.detailLevel
      );
    } else {
      console.log(
        "[FinanceDataContext] Column selections unchanged, skipping update"
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialColumns]);

  const [loadingFinancialData, setLoadingFinancialData] =
    useState<boolean>(false);
  const [errorFinancialData, setErrorFinancialData] = useState<string | null>(
    null
  );

  // Filter application function
  const applyFilters = useCallback(
    (data: FinancialDataItem[], filters: FilterGroup): FinancialDataItem[] => {
      const activeFilters = Object.values(filters).filter(
        (f) => f.selectedValues.length > 0
      );

      if (activeFilters.length === 0) return data;

      return data.filter((item) => {
        return activeFilters.every((filter) => {
          const fieldMapping: Record<string, string> = {
            accounts: "account_name",
            classes: "class_name",
            departments: "department_name",
            locations: "location_name",
            subsidiaries: "subsidiary_name",
          };

          const fieldName = fieldMapping[filter.type];
          if (!fieldName) return true;

          return filter.selectedValues.some((v) => {
            // Handle -No [Dimension]- special values
            const isNoDimensionValue =
              v.name === "-No Class-" ||
              v.name === "-No Department-" ||
              v.name === "-No Location-";

            if (isNoDimensionValue) {
              const fieldValue = item[fieldName];
              return (
                fieldValue === null ||
                fieldValue === undefined ||
                fieldValue === "" ||
                !(fieldName in item)
              );
            }

            // Regular matching logic
            return item[fieldName] === v.name;
          });
        });
      });
    },
    []
  );

  // Apply filters to financial data
  const financialData = useMemo(() => {
    if (!rawFinancialData) return null;

    const filteredData: { [key: string]: FinancialDataItem[] } = {};
    Object.keys(rawFinancialData).forEach((periodKey) => {
      filteredData[periodKey] = applyFilters(
        rawFinancialData[periodKey],
        filters
      );
    });

    return filteredData;
  }, [rawFinancialData, filters, applyFilters]);

  // Account mappings
  const [parentAccountMap, setParentAccountMap] = useState<
    Record<string, Account[]>
  >({});
  const [accountsById, setAccountsById] = useState<Record<string, Account>>({});

  // State for accounts data (can be initialized or fetched)
  const [accountsDataState, setAccountsDataState] = useState<Account[] | null>(
    initialAccountsData
  );

  // Use the data fetch hook for accounts data (only if not provided initially)
  const {
    data: fetchedAccountsData,
    loading: loadingAccountsData,
    error: errorAccountsData,
    fetchData: fetchAccountsData,
  } = useDataFetch<any>({
    disableAutoNotifications: true, // We handle notifications manually in the context
    onSuccess: (data) => {
      if (data?.items) {
        setAccountsDataState(data.items);
        processAccountsData(data.items);
      }
    },
    onError: (error) => {
      // Show user-friendly notification for NetSuite errors
      showNetSuiteError(error);
    },
  });

  // Use either provided or fetched accounts data
  const accountsData = accountsDataState || fetchedAccountsData?.items || null;

  // Filter management functions
  const addFilter = useCallback((filter: ReportFilter) => {
    setFilters((prev) => ({
      ...prev,
      [filter.id]: filter,
    }));
  }, []);

  const updateFilter = useCallback(
    (filterId: string, updates: Partial<ReportFilter>) => {
      setFilters((prev) => ({
        ...prev,
        [filterId]: {
          ...prev[filterId],
          ...updates,
        },
      }));
    },
    []
  );

  const removeFilter = useCallback((filterId: string) => {
    setFilters((prev) => {
      const newFilters = { ...prev };
      delete newFilters[filterId];
      return newFilters;
    });
  }, []);

  const clearAllFilters = useCallback(() => {
    setFilters({});
  }, []);

  // Computed values
  const getActiveFiltersCount = useCallback(() => {
    return Object.values(filters).filter((f) => f.selectedValues.length > 0)
      .length;
  }, [filters]);

  const isFilterActive = useMemo(() => {
    return getActiveFiltersCount() > 0;
  }, [getActiveFiltersCount]);

  // Column configuration functions
  const setDimensionColumnType = useCallback(
    (
      tableType: "balanceSheet" | "incomeStatement",
      dimensionType: string | null
    ) => {
      console.log("FinanceDataContext setDimensionColumnType called:", {
        tableType,
        dimensionType,
      });
      columnsModifiedByUserRef.current = true; // Mark that user made changes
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
          "FinanceDataContext setDimensionColumnType new state:",
          newState
        );
        console.log(
          "FinanceDataContext setDimensionColumnType selectedValues count:",
          newState[tableType].dimensionColumns.selectedValues.length
        );
        return newState;
      });
    },
    []
  );

  const setDimensionColumnValues = useCallback(
    (
      tableType: "balanceSheet" | "incomeStatement",
      values: { id: string; name: string }[]
    ) => {
      console.log("FinanceDataContext setDimensionColumnValues called:", {
        tableType,
        values,
        valuesCount: values.length,
      });
      columnsModifiedByUserRef.current = true; // Mark that user made changes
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
          "FinanceDataContext setDimensionColumnValues new state:",
          newState
        );
        console.log(
          "FinanceDataContext setDimensionColumnValues selectedValues count:",
          newState[tableType].dimensionColumns.selectedValues.length
        );
        return newState;
      });
    },
    []
  );

  const clearDimensionColumns = useCallback(
    (tableType: "balanceSheet" | "incomeStatement") => {
      columnsModifiedByUserRef.current = true; // Mark that user made changes
      setColumnSelections((prev) => ({
        ...prev,
        [tableType]: {
          ...prev[tableType],
          dimensionColumns: {
            dimensionType: null,
            selectedValues: [],
          },
        },
      }));
    },
    []
  );

  const getDimensionColumns = useCallback(
    (tableType: "balanceSheet" | "incomeStatement"): DimensionColumnConfig => {
      const result = columnSelections[tableType].dimensionColumns;
      console.log(
        "FinanceDataContext getDimensionColumns called for",
        tableType,
        "returning:",
        result,
        "selectedValues count:",
        result.selectedValues.length
      );
      return result;
    },
    [columnSelections]
  );

  const setDetailLevel = useCallback(
    (tableType: "balanceSheet" | "incomeStatement", level: DetailLevel) => {
      console.log("FinanceDataContext setDetailLevel called:", {
        tableType,
        level,
      });
      columnsModifiedByUserRef.current = true; // Mark that user made changes
      setColumnSelections((prev) => {
        const newState = {
          ...prev,
          [tableType]: {
            ...prev[tableType],
            detailLevel: level,
          },
        };
        console.log("FinanceDataContext setDetailLevel new state:", newState);
        return newState;
      });
    },
    []
  );

  const getDetailLevel = useCallback(
    (tableType: "balanceSheet" | "incomeStatement"): DetailLevel => {
      return columnSelections[tableType].detailLevel || "detailed";
    },
    [columnSelections]
  );

  // Update setFinancialData to work with raw data
  const setFinancialData = useCallback(
    (
      data: React.SetStateAction<{ [key: string]: FinancialDataItem[] } | null>
    ) => {
      if (typeof data === "function") {
        setRawFinancialData(data);
      } else {
        setRawFinancialData(data);
      }
    },
    []
  );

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
  };

  // Handle demo instance changes - only provide demo data for demo instances
  useEffect(() => {
    if (selectedInstance?.id === "demo-instance" && !initialFinancialData) {
      const demoData = getDemoFinancialData();
      setRawFinancialData(demoData.financial_data);
    } else if (
      selectedInstance?.id !== "demo-instance" &&
      !initialFinancialData
    ) {
      // Clear demo data when switching away from demo instance
      setRawFinancialData(null);
    }
  }, [selectedInstance, initialFinancialData]);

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
      setRawFinancialData(processedData);
    }
  }, [initialFinancialData, accountsById]);

  // Process initial accounts data if provided
  useEffect(() => {
    if (initialAccountsData && initialAccountsData.length > 0) {
      processAccountsData(initialAccountsData);
    }
  }, [initialAccountsData]);

  // Fetch accounts data on component mount (only if not skipped and not provided)
  useEffect(() => {
    if (!skipAccountsFetch && !initialAccountsData) {
      refreshAccountsData();
    }
  }, [skipAccountsFetch, initialAccountsData]);

  // Function to refresh accounts data
  const refreshAccountsData = () => {
    fetchAccountsData({
      url: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
      method: "POST",
      body: {
        q: "SELECT child.id, child.acctnumber, child.accountsearchdisplaynamecopy, child.parent, parentAccount.accountsearchdisplaynamecopy AS parent_account, child.accttype FROM account AS child LEFT JOIN account AS parentAccount ON child.parent = parentAccount.id",
      },
      instanceId: selectedInstance?.id,
    });
  };

  // When fetched accounts data changes, process it (only if not using initial data)
  useEffect(() => {
    if (selectedInstance && !initialAccountsData) {
      if (fetchedAccountsData?.items) {
        processAccountsData(fetchedAccountsData.items);
      }
    }
  }, [fetchedAccountsData, selectedInstance, initialAccountsData]);

  return (
    <FinanceDataContext.Provider
      value={{
        financialData,
        rawFinancialData,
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
        filters,
        addFilter,
        updateFilter,
        removeFilter,
        clearAllFilters,
        setFilters,
        getActiveFiltersCount,
        isFilterActive,
        columnSelections,
        setDimensionColumnType,
        setDimensionColumnValues,
        clearDimensionColumns,
        getDimensionColumns,
        setDetailLevel,
        getDetailLevel,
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
