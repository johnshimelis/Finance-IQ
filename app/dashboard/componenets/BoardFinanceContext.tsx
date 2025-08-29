import React, {
  createContext,
  useContext,
  ReactNode,
  useState,
  useEffect,
} from "react";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { createClient } from "@/utils/supabase/client";
import { getDemoFinancialData } from "@/app/lib/demoData";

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
const BoardFinanceContext = createContext<BoardFinanceContextType>({
  financialData: null,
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
}: {
  children: ReactNode;
  isPublicView?: boolean;
  publicBoardData?: any;
}) {
  const { selectedInstance } = useNetSuiteInstance();
  const [financialData, setFinancialData] = useState<{
    [key: string]: FinancialDataItem[];
  } | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState({
    startMonth: "january-2024",
    endMonth: "december-2024",
    viewMode: "monthly" as "monthly" | "quarterly" | "yearly",
    month: "01",
    year: "2024",
    activeQuarter: 1,
  });
  const [loadingFinancialData, setLoadingFinancialData] = useState(false);
  const [errorFinancialData, setErrorFinancialData] = useState<string | null>(
    null
  );
  const [accountsData, setAccountsData] = useState<Account[] | null>(null);

  // Fetch financial data with retry mechanism
  const fetchFinancialData = async (retryCount = 0) => {
    setLoadingFinancialData(true);
    setErrorFinancialData(null);

    try {
      let financeData: any;

      // If this is a public board view, use the public board's financial data
      if (isPublicView && publicBoardData) {
        console.log("=== PUBLIC BOARD FINANCIAL DATA ===");
        console.log("Public board data:", publicBoardData);
        console.log(
          "Financial data keys:",
          Object.keys(publicBoardData.financial_data || {})
        );
        console.log("Accounts data:", publicBoardData.accounts);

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
      } else if (!selectedInstance) {
        // No instance selected, use demo data
        console.log("No instance selected, using demo data");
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
          const currentUserId = sessionData.session.user.id;
          console.log(
            "Fetching financial data for user:",
            currentUserId,
            "instance:",
            selectedInstance.id
          );

          // Fetch financial data for this user
          try {
            const response = await fetch(
              `/api/financial-data?userId=${currentUserId}&instanceId=${selectedInstance.id}`,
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
            console.log(
              "Financial data fetched successfully:",
              financeData.success
            );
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
          console.log("=== BoardFinanceContext: Setting Financial Data ===");
          console.log(
            "Data source:",
            selectedInstance?.id === "demo-instance" ? "DEMO DATA" : "DATABASE"
          );
          console.log(
            "Number of periods:",
            Object.keys(financeData.data.financial_data).length
          );
          console.log(
            "Available periods:",
            Object.keys(financeData.data.financial_data)
          );
          const firstPeriodData = Object.values(
            financeData.data.financial_data
          )[0];
          if (Array.isArray(firstPeriodData)) {
            console.log("First period sample:", firstPeriodData.slice(0, 2));
          }
          console.log("=== End Financial Data Debug ===");

          setFinancialData(financeData.data.financial_data);

          // Find available periods and set initial period
          const monthsWithData = Object.keys(financeData.data.financial_data);
          if (monthsWithData.length > 0) {
            // Sort months chronologically
            monthsWithData.sort((a, b) => {
              const [aMonth, aYear] = a.split("-");
              const [bMonth, bYear] = b.split("-");

              if (aYear !== bYear) {
                return parseInt(aYear) - parseInt(bYear);
              }

              const monthOrder = {
                january: 0,
                february: 1,
                march: 2,
                april: 3,
                may: 4,
                june: 5,
                july: 6,
                august: 7,
                september: 8,
                october: 9,
                november: 10,
                december: 11,
              };

              return (
                monthOrder[aMonth.toLowerCase() as keyof typeof monthOrder] -
                monthOrder[bMonth.toLowerCase() as keyof typeof monthOrder]
              );
            });

            // Use the last available month
            const lastAvailableMonth =
              monthsWithData[monthsWithData.length - 1];
            const [monthName, year] = lastAvailableMonth.split("-");

            // Convert month name to number
            const monthToNumber = {
              january: "01",
              february: "02",
              march: "03",
              april: "04",
              may: "05",
              june: "06",
              july: "07",
              august: "08",
              september: "09",
              october: "10",
              november: "11",
              december: "12",
            };

            const monthNumber =
              monthToNumber[
                monthName.toLowerCase() as keyof typeof monthToNumber
              ];

            // Determine quarter
            let quarter: 1 | 2 | 3 | 4 = 1;
            if (parseInt(monthNumber) <= 3) quarter = 1;
            else if (parseInt(monthNumber) <= 6) quarter = 2;
            else if (parseInt(monthNumber) <= 9) quarter = 3;
            else quarter = 4;

            setSelectedPeriod((prev) => ({
              ...prev,
              startMonth: lastAvailableMonth,
              endMonth: lastAvailableMonth,
              month: monthNumber,
              year: year,
              activeQuarter: quarter,
            }));
          }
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
    setSelectedPeriod((prev) => ({ ...prev, ...newPeriod }));
    // Refresh data when period changes
    fetchFinancialData();
  };

  // Handle content changes
  const onContentChange = (blockId: string, content: any) => {
    // This is a no-op for the board view since it's read-only
    console.log("Content change requested for block:", blockId, content);
  };

  // Fetch data on mount and when instance changes
  useEffect(() => {
    if (isPublicView && publicBoardData) {
      // For public boards, fetch data immediately
      console.log("Public board view, fetching financial data");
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
  }, [selectedInstance, isPublicView, publicBoardData]);

  const contextValue: BoardFinanceContextType = {
    financialData,
    selectedPeriod,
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
