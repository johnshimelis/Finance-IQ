import React, {
  createContext,
  useContext,
  ReactNode,
  useState,
  useEffect,
  useMemo,
} from "react";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { useDateContext } from "@/app/context/DateContext";
import { createClient } from "@/utils/supabase/client";
import { getDemoFinancialData } from "@/app/lib/demoData";
import { useDashboardFilter } from "../board/contexts/DashboardFilterContext";

// Types for financial data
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

// Helper functions for date conversion and filtering
const formatDateToMonthYear = (dateString: string): string => {
  const date = new Date(dateString);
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
  const month = monthNames[date.getMonth()];
  const year = date.getFullYear().toString();
  return `${month}-${year}`;
};

const parsePeriodToDate = (period: string): Date => {
  const [month, year] = period.split("-");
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
  const monthIndex = monthNames.indexOf(month.toLowerCase());
  return new Date(parseInt(year), monthIndex);
};

const filterFinancialDataByTimeRange = (
  data: { [key: string]: FinancialDataItem[] } | null,
  startDate: string | null,
  endDate: string | null
): { [key: string]: FinancialDataItem[] } | null => {
  if (!data || !startDate || !endDate) return data;

  const start = new Date(startDate);
  const end = new Date(endDate);

  const filteredData: { [key: string]: FinancialDataItem[] } = {};

  Object.keys(data).forEach((period) => {
    const periodDate = parsePeriodToDate(period);
    if (periodDate >= start && periodDate <= end) {
      filteredData[period] = data[period];
    }
  });

  return filteredData;
};

// Apply dashboard filters to financial data (supports multiple filters with AND logic)
const applyDashboardFilters = (
  data: { [key: string]: FinancialDataItem[] } | null,
  filters: any, // NEW: FilterGroup object
  currentFilter: any // Keep for backward compatibility
): { [key: string]: FinancialDataItem[] } | null => {
  if (!data) {
    return data;
  }

  // Get active filters from new multi-filter format
  const activeFilters =
    filters && typeof filters === "object"
      ? Object.values(filters).filter(
          (filter: any) =>
            filter.selectedValues && filter.selectedValues.length > 0
        )
      : [];

  // Fallback to legacy single filter if no new filters
  if (activeFilters.length === 0) {
    if (
      !currentFilter ||
      !currentFilter.selectedValues ||
      currentFilter.selectedValues.length === 0
    ) {
      return data;
    }
    // Use legacy single filter logic
    activeFilters.push(currentFilter);
  }

  console.log("🔍 BoardFinanceContext: Applying dashboard filters", {
    filterCount: activeFilters.length,
    filterTypes: activeFilters.map((f: any) => f.type),
    dataPeriods: Object.keys(data).length,
  });

  const filteredData: { [key: string]: FinancialDataItem[] } = {};

  Object.keys(data).forEach((period) => {
    const periodData = data[period];

    // Apply ALL filters with AND logic
    const filteredPeriodData = periodData.filter((item) => {
      // Item must match ALL active filters
      return activeFilters.every((filter: any) => {
        const selectedIds = new Set(
          filter.selectedValues.map((v: any) => v.id)
        );
        const filterField = filter.type;

        // Map filter types to actual data fields
        let itemValue;
        switch (filterField) {
          case "accounts":
            itemValue = item.account_id || item.account;
            break;
          case "classes":
            itemValue = item.class_name || item.class_id || item.class;
            break;
          case "departments":
            itemValue =
              item.department_name || item.department_id || item.department;
            break;
          case "locations":
            itemValue = item.location_name || item.location_id || item.location;
            break;
          case "subsidiaries":
            itemValue =
              item.subsidiary_name || item.subsidiary_id || item.subsidiary;
            break;
          default:
            return true; // No filtering if unknown type
        }

        // Handle -No [Dimension]- special values
        const selectedNames = new Set(
          filter.selectedValues.map((v: any) => v.name)
        );

        if (filterField === "classes" && selectedNames.has("-No Class-")) {
          // Check if any selected value is -No Class-
          if (selectedNames.has("-No Class-")) {
            const hasNoClass =
              !item.class_name ||
              item.class_name === "" ||
              !("class_name" in item);
            if (hasNoClass) return true;
          }
        }

        if (
          filterField === "departments" &&
          selectedNames.has("-No Department-")
        ) {
          if (selectedNames.has("-No Department-")) {
            const hasNoDepartment =
              !item.department_name ||
              item.department_name === "" ||
              !("department_name" in item);
            if (hasNoDepartment) return true;
          }
        }

        if (filterField === "locations" && selectedNames.has("-No Location-")) {
          if (selectedNames.has("-No Location-")) {
            const hasNoLocation =
              !item.location_name ||
              item.location_name === "" ||
              !("location_name" in item);
            if (hasNoLocation) return true;
          }
        }

        if (Array.isArray(itemValue)) {
          return itemValue.some((val) => selectedIds.has(val));
        }
        return selectedIds.has(itemValue);
      });
    });

    if (filteredPeriodData.length > 0) {
      filteredData[period] = filteredPeriodData;
    }
  });

  console.log("🔍 BoardFinanceContext: Dashboard filtering applied", {
    originalPeriods: Object.keys(data).length,
    filteredPeriods: Object.keys(filteredData).length,
    totalOriginalItems: Object.values(data).reduce(
      (sum, arr) => sum + arr.length,
      0
    ),
    totalFilteredItems: Object.values(filteredData).reduce(
      (sum, arr) => sum + arr.length,
      0
    ),
  });

  return filteredData;
};

interface Account {
  id: string;
  accountsearchdisplaynamecopy: string;
  acctnumber: string;
  accttype: string;
  parent?: string;
  parent_account?: string;
}

interface BoardFinanceContextType {
  financialData: { [key: string]: FinancialDataItem[] } | null;
  rawFinancialData: { [key: string]: FinancialDataItem[] } | null;
  selectedPeriod: {
    startMonth: string;
    endMonth: string;
    viewMode: "monthly" | "quarterly" | "yearly";
    month?: string;
    year?: string;
    activeQuarter?: number;
  };
  reportData: any;
  onContentChange: (blockId: string, content: any) => void;
  accountsData: Account[] | null;
  loadingFinancialData: boolean;
  errorFinancialData: string | null;
  refreshFinancialData: () => void;
  setSelectedPeriod: (period: any) => void;
  isPublicView?: boolean;
  publicBoardData?: any;
  selectedInstance?: any; // Add instance ID access
}

// Create the context with default values
export const BoardFinanceContext = createContext<BoardFinanceContextType>({
  financialData: null,
  rawFinancialData: null,
  selectedPeriod: {
    startMonth: "january-2024",
    endMonth: "december-2024",
    viewMode: "monthly",
  },
  reportData: {},
  onContentChange: () => {},
  accountsData: null,
  loadingFinancialData: false,
  errorFinancialData: null,
  refreshFinancialData: () => {},
  setSelectedPeriod: () => {},
});

// Provider component
export function BoardFinanceProvider({
  children,
  isPublicView = false,
  publicBoardData = null,
  boardOwnerId = null,
  boardInstanceId = null,
  boardId = null,
}: {
  children: ReactNode;
  isPublicView?: boolean;
  publicBoardData?: any;
  boardOwnerId?: string | null;
  boardInstanceId?: string | null;
  boardId?: string | null;
}) {
  const { selectedInstance } = useNetSuiteInstance();
  const {
    year,
    month,
    viewMode,
    activeQuarter,
    startDate,
    endDate,
    isInitialized,
  } = useDateContext();

  // Get dashboard filter context (optional - might not be available in all contexts)
  let currentFilter = null;
  let filters = {};
  let isFilterActive = false;

  try {
    const filterContext = useDashboardFilter();
    currentFilter = filterContext.currentFilter;
    filters = filterContext.filters; // NEW: Get multiple filters
    isFilterActive = filterContext.isFilterActive;
  } catch (error) {
    // Dashboard filter context not available - this is fine for non-dashboard contexts
    console.log(
      "Dashboard filter context not available - using unfiltered data"
    );
  }

  const [rawFinancialData, setRawFinancialData] = useState<{
    [key: string]: FinancialDataItem[];
  } | null>(null);
  const [loadingFinancialData, setLoadingFinancialData] = useState(false);
  const [errorFinancialData, setErrorFinancialData] = useState<string | null>(
    null
  );
  const [accountsData, setAccountsData] = useState<Account[] | null>(null);

  // Create selectedPeriod from global DateContext
  const selectedPeriod = useMemo(() => {
    if (!isInitialized) {
      return {
        startMonth: "january-2024",
        endMonth: "december-2024",
        viewMode: "monthly" as "monthly" | "quarterly" | "yearly",
        month: "01",
        year: "2024",
        activeQuarter: 1,
      };
    }

    return {
      startMonth: startDate ? formatDateToMonthYear(startDate) : "january-2024",
      endMonth: endDate ? formatDateToMonthYear(endDate) : "december-2024",
      viewMode: viewMode as "monthly" | "quarterly" | "yearly",
      month: month,
      year: year,
      activeQuarter: activeQuarter,
    };
  }, [year, month, viewMode, activeQuarter, startDate, endDate, isInitialized]);

  // Filter financial data based on time range from Settings AND dashboard filters
  const financialData = useMemo(() => {
    // First apply time range filtering
    const timeFiltered = filterFinancialDataByTimeRange(
      rawFinancialData,
      startDate,
      endDate
    );

    // Then apply dashboard filters if active
    const dashboardFiltered = applyDashboardFilters(
      timeFiltered,
      filters, // NEW: Pass multiple filters
      currentFilter // Keep for backward compatibility
    );

    // Debug logging for filtering
    if (rawFinancialData) {
      // console.log("🔍 BoardFinanceContext: Data filtering applied");
      // console.log("Raw data periods:", Object.keys(rawFinancialData).length);
      // console.log(
      //   "Time filtered periods:",
      //   timeFiltered ? Object.keys(timeFiltered).length : 0
      // );
      // console.log(
      //   "Dashboard filtered periods:",
      //   dashboardFiltered ? Object.keys(dashboardFiltered).length : 0
      // );
      // console.log("Time range from Settings:", { startDate, endDate });
      // console.log("Dashboard filter active:", isFilterActive);
      // console.log("Dashboard filter type:", currentFilter?.type);
      // console.log("Selected period:", selectedPeriod);
    }

    return dashboardFiltered;
  }, [
    rawFinancialData,
    startDate,
    endDate,
    selectedPeriod,
    filters, // NEW: Add filters dependency
    currentFilter,
    isFilterActive,
  ]);

  // Fetch financial data with retry mechanism
  const fetchFinancialData = async (retryCount = 0) => {
    setLoadingFinancialData(true);
    setErrorFinancialData(null);

    try {
      let financeData: any;

      // If this is a public board view, use the public board's financial data
      if (isPublicView && publicBoardData) {
        // console.log("=== PUBLIC BOARD FINANCIAL DATA ===");
        // console.log("Public board data:", publicBoardData);
        // console.log(
        //   "Financial data keys:",
        //   Object.keys(publicBoardData.financial_data || {})
        // );
        // console.log("Accounts data:", publicBoardData.accounts);

        // The public board data should already contain the owner's financial data
        // fetched from the API when the public board was loaded
        financeData = {
          success: true,
          data: {
            financial_data: publicBoardData.financial_data || {},
            accounts: publicBoardData.accounts || null,
          },
        };
        console.log("=== END PUBLIC BOARD FINANCIAL DATA ===");
      } else if (boardInstanceId) {
        // Check if current user is the board owner
        const supabase = createClient();
        const { data: sessionData } = await supabase.auth.getSession();
        const isCurrentUserOwner =
          sessionData.session &&
          boardOwnerId &&
          sessionData.session.user.id === boardOwnerId;

        if (isCurrentUserOwner) {
          // Current user is the board owner, use regular API
          console.log("=== USING REGULAR API FOR BOARD OWNER ===");
          const targetUserId = boardOwnerId;
          const targetInstanceId = boardInstanceId;

          try {
            const response = await fetch(
              `/api/financial-data?userId=${targetUserId}&instanceId=${targetInstanceId}`,
              {
                method: "GET",
                headers: {
                  "Content-Type": "application/json",
                },
                signal: AbortSignal.timeout(10000),
              }
            );

            if (response.ok) {
              const result = await response.json();
              if (result.success) {
                financeData = result;
              } else {
                console.error("❌ Regular API returned error:", result.error);
                // Fall back to demo data
                const demoData = getDemoFinancialData();
                financeData = {
                  success: true,
                  data: demoData,
                };
              }
            } else {
              console.error("❌ Regular API request failed:", response.status);
              // Fall back to demo data
              const demoData = getDemoFinancialData();
              financeData = {
                success: true,
                data: demoData,
              };
            }
          } catch (error) {
            console.error("❌ Error calling regular API:", error);
            // Fall back to demo data
            const demoData = getDemoFinancialData();
            financeData = {
              success: true,
              data: demoData,
            };
          }
          console.log("=== END REGULAR API FOR BOARD OWNER ===");
        } else {
          // Current user is not the board owner, use public API
          console.log("=== USING PUBLIC API FOR NON-OWNER ===");
          console.log("Board instance ID:", boardInstanceId);
          console.log("Board owner ID:", boardOwnerId);
          console.log("Board ID:", boardId);

          const response = await fetch(
            `/api/financial-data/public?userId=${boardOwnerId}&instanceId=${boardInstanceId}&boardId=${boardId}`
          );
          const result = await response.json();

          if (result.success) {
            financeData = result;
          } else {
            console.error(
              "❌ Failed to fetch financial data using public API:",
              result.error
            );
            // Fall back to demo data
            const demoData = getDemoFinancialData();
            financeData = {
              success: true,
              data: demoData,
            };
          }
          console.log("=== END PUBLIC API FOR NON-OWNER ===");
        }
      } else if (!selectedInstance) {
        // No instance selected, use demo data
        // console.log("No instance selected, using demo data");
        const demoData = getDemoFinancialData();
        financeData = {
          success: true,
          data: demoData,
        };
      } else if (selectedInstance.id === "demo-instance") {
        // Use demo data for demo instance
        console.log("Using demo instance data");
        const demoData = getDemoFinancialData();
        financeData = {
          success: true,
          data: demoData,
        };
      } else {
        // Get user data from Supabase
        const supabase = createClient();
        const { data: sessionData } = await supabase.auth.getSession();

        if (sessionData.session) {
          // Use board owner's data if available, otherwise use current user's data
          const targetUserId = boardOwnerId || sessionData.session.user.id;
          const targetInstanceId = boardInstanceId || selectedInstance.id;

          // console.log(
          //   "Fetching financial data for user:",
          //   targetUserId,
          //   "instance:",
          //   targetInstanceId,
          //   boardOwnerId ? "(board owner)" : "(current user)"
          // );

          // Fetch financial data for the target user
          try {
            const response = await fetch(
              `/api/financial-data?userId=${targetUserId}&instanceId=${targetInstanceId}`,
              {
                method: "GET",
                headers: {
                  "Content-Type": "application/json",
                },
                // Add timeout and other fetch options
                signal: AbortSignal.timeout(10000), // 10 second timeout
              }
            );

            if (!response.ok) {
              throw new Error(`HTTP error! status: ${response.status}`);
            }

            financeData = await response.json();
            // console.log(
            //   "Financial data fetched successfully:",
            //   financeData.success
            // );
          } catch (fetchError) {
            console.error("Fetch error:", fetchError);

            // Retry up to 2 times for network errors
            if (
              retryCount < 2 &&
              fetchError instanceof TypeError &&
              fetchError.message.includes("fetch")
            ) {
              console.log(`Retrying fetch (attempt ${retryCount + 1}/2)...`);
              setLoadingFinancialData(false);
              setTimeout(
                () => fetchFinancialData(retryCount + 1),
                1000 * (retryCount + 1)
              );
              return;
            }

            // Fallback to demo data if fetch fails after retries
            console.log("Falling back to demo data due to fetch error");
            const demoData = getDemoFinancialData();
            financeData = {
              success: true,
              data: demoData,
            };
          }
        } else {
          throw new Error("No active session");
        }
      }

      if (financeData.success && financeData.data) {
        // Store all financial data
        if (financeData.data.financial_data) {
          const firstPeriodData = Object.values(
            financeData.data.financial_data
          )[0];
          if (Array.isArray(firstPeriodData)) {
            // console.log("First period sample:", firstPeriodData.slice(0, 2));
          }
          console.log("=== End Raw Financial Data Debug ===");

          setRawFinancialData(financeData.data.financial_data);

          // Note: selectedPeriod is now managed by global DateContext
          // No need to set it here as it's derived from the global state
        }

        // Set accounts data if available
        if (financeData.data.accounts) {
          setAccountsData(financeData.data.accounts);
        }
      } else {
        // Handle NetSuite errors gracefully
        const errorMessage =
          financeData.error || "Failed to fetch financial data";

        // Check if it's a NetSuite-related error
        if (
          errorMessage.toLowerCase().includes("netsuite") ||
          errorMessage.toLowerCase().includes("authorization") ||
          errorMessage.toLowerCase().includes("re-authenticate")
        ) {
          // Don't throw the error, just set it as state
          setErrorFinancialData(errorMessage);
        } else {
          throw new Error(errorMessage);
        }
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Failed to fetch financial data";

      // Check if it's a NetSuite-related error
      if (
        errorMessage.toLowerCase().includes("netsuite") ||
        errorMessage.toLowerCase().includes("authorization") ||
        errorMessage.toLowerCase().includes("re-authenticate")
      ) {
        // Don't log NetSuite errors to console to avoid triggering GlobalErrorMonitor
        setErrorFinancialData(errorMessage);
      } else {
        console.error("Error fetching financial data:", error);
        setErrorFinancialData(errorMessage);
      }
    } finally {
      setLoadingFinancialData(false);
    }
  };

  // Refresh financial data
  const refreshFinancialData = () => {
    fetchFinancialData();
  };

  // Update selected period and refresh data
  const updateSelectedPeriod = (newPeriod: any) => {
    // Note: selectedPeriod is now managed by global DateContext
    // This function is kept for compatibility but doesn't need to do anything
    // as the global DateContext will trigger re-renders when it changes
    console.log("updateSelectedPeriod called with:", newPeriod);
    console.log("Note: selectedPeriod is now managed by global DateContext");
  };

  // Handle content changes
  const onContentChange = (blockId: string, content: any) => {
    // This is a no-op for the board view since it's read-only
    // console.log("Content change requested for block:", blockId, content);
  };

  // Fetch data on mount and when instance changes
  useEffect(() => {
    if (isPublicView && publicBoardData) {
      // For public boards, fetch data immediately
      console.log("Public board view, fetching financial data");
      fetchFinancialData();
    } else if (boardInstanceId) {
      // Use board owner's instance if available (from shared link redirect)
      console.log(
        "Using board owner's instance for financial data:",
        boardInstanceId
      );
      fetchFinancialData();
    } else if (selectedInstance) {
      console.log(
        "Selected instance changed, fetching financial data:",
        selectedInstance.id
      );
      fetchFinancialData();
    } else {
      console.log("No selected instance, skipping financial data fetch");
    }
  }, [selectedInstance, isPublicView, publicBoardData, boardInstanceId]);

  const contextValue: BoardFinanceContextType = {
    financialData, // This is now the filtered data based on Settings time range
    rawFinancialData, // Unfiltered data - all available periods
    selectedPeriod, // This is now derived from global DateContext
    reportData: {}, // Empty for board view
    onContentChange,
    accountsData,
    loadingFinancialData,
    errorFinancialData,
    refreshFinancialData,
    setSelectedPeriod: updateSelectedPeriod,
    isPublicView,
    publicBoardData,
    selectedInstance, // Add instance to context
  };

  return (
    <BoardFinanceContext.Provider value={contextValue}>
      {children}
    </BoardFinanceContext.Provider>
  );
}

// Hook to use the context
export const useBoardFinanceContext = () => {
  const context = useContext(BoardFinanceContext);
  if (!context) {
    throw new Error(
      "useBoardFinanceContext must be used within a BoardFinanceProvider"
    );
  }
  return context;
};
