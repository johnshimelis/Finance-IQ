import React, {
  useEffect,
  useRef,
  useState,
  useCallback,
  useMemo,
} from "react";
import FinancialsTable from "@/components/financials-table";
import BalanceSheetTable from "@/components/balance-sheet-table";
import CashFlowStatement from "@/components/cash-flow";
import { useDataFetch } from "@/app/hooks/useDataFetch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { createClient } from "@/utils/supabase/client";
import { motion, AnimatePresence } from "framer-motion";
import { FeedbackButton } from "@/components/ui/feedback-button";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { useDateContext } from "@/app/context/DateContext";
import DateSyncIndicator from "@/app/components/DateSyncIndicator";
import { useAnalysisFilter } from "../board/contexts/AnalysisFilterContext";
import DataFiltersDropdown from "../board/components/DataFiltersDropdown";
import { MobileControlsDrawer } from "./mobile-controls-drawer";
import { FilterOptionsModal } from "./filter-options-modal";
import { Settings } from "lucide-react";

// Main component that uses the filter context
const FinancialsContent = () => {
  const [activeTab, setActiveTab] = useState<"income" | "balance" | "cashflow">(
    "income"
  );
  const { selectedInstance } = useNetSuiteInstance();
  const { filters, getFilterQuery, columnSelections } = useAnalysisFilter();

  const onSuccess = useCallback((data: any) => {
    console.log("Successfully fetched accounts data:", data);
  }, []);

  const onError = useCallback((error: string) => {
    console.error("Error fetching accounts data:", error);
  }, []);

  const { data, loading, error, fetchData, reset } = useDataFetch<any>({
    onSuccess,
    onError,
  });

  // Use global date context instead of local state
  const {
    year,
    month,
    viewMode,
    activeQuarter,
    startDate,
    endDate,
    setYear,
    setMonth,
    setViewMode,
    setActiveQuarter,
    setDateRange,
    isInitialized,
    hasUserSetDate,
    preventOverride,
    allowOverride,
  } = useDateContext();

  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [userId, setUserId] = useState("");
  const [isMobileControlsOpen, setIsMobileControlsOpen] = useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  // State for Supabase financial data
  const [allFinancialData, setAllFinancialData] = useState<Record<string, any>>(
    {}
  );
  const [currentMonthData, setCurrentMonthData] = useState<any[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  const [availableYears, setAvailableYears] = useState<number[]>([]);

  // Track previous instance ID to detect instance changes
  const previousInstanceIdRef = useRef<string | null>(null);
  // Track if this is the first load of the component
  const isFirstLoadRef = useRef<boolean>(true);

  // Add a key that changes when the data context changes
  const dataKey = `${month}-${year}-${viewMode}-${activeQuarter}`;

  // Helper to parse the date format from updateSourceMedia
  const parseDateString = (dateString: string) => {
    if (!dateString) return null;

    const [month, year] = dateString.split("-");
    const monthMap: Record<string, string> = {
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

    return {
      month: monthMap[month.toLowerCase()],
      year: year,
    };
  };

  // Generate available years based on date range
  const generateAvailableYears = useCallback(() => {
    const currentYear = new Date().getFullYear();
    if (!startDate || !endDate) return [currentYear];

    const start = parseDateString(startDate);
    const end = parseDateString(endDate);

    if (!start || !end) return [currentYear];

    const startYear = parseInt(start.year);
    const endYear = parseInt(end.year);

    const years = [];
    for (let year = startYear; year <= endYear; year++) {
      years.push(year);
    }

    return years;
  }, [startDate, endDate]);

  // Check if a month is in range for a specific year
  const isMonthInRange = useCallback(
    (monthNum: string, yearVal: string) => {
      if (!startDate || !endDate) return true;

      const start = parseDateString(startDate);
      const end = parseDateString(endDate);

      if (!start || !end) return true;

      const startYear = parseInt(start.year);
      const endYear = parseInt(end.year);
      const monthYear = parseInt(yearVal);

      // If year is outside range, all months are out of range
      if (monthYear < startYear || monthYear > endYear) return false;

      // If it's the start year, check if month is >= start month
      if (monthYear === startYear) {
        return monthNum >= start.month;
      }

      // If it's the end year, check if month is <= end month
      if (monthYear === endYear) {
        return monthNum <= end.month;
      }

      // For years in between, all months are in range
      return true;
    },
    [startDate, endDate]
  );

  // Get month and year from current selections
  const getCurrentMonthYear = useCallback(() => {
    // For quarterly view, convert quarter to corresponding first month
    if (viewMode === "quarterly") {
      const quarterMonths = {
        1: "01", // Jan-Mar (Q1)
        2: "04", // Apr-Jun (Q2)
        3: "07", // Jul-Sep (Q3)
        4: "10", // Oct-Dec (Q4)
      };
      return {
        month: quarterMonths[activeQuarter as 1 | 2 | 3 | 4],
        year,
      };
    }

    return { month, year };
  }, [month, year, viewMode, activeQuarter]);

  // Get the month-year key in the format stored in Supabase (e.g., "january-2023")
  const getMonthYearKey = useCallback((numMonth: string, numYear: string) => {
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

    const monthIndex = parseInt(numMonth) - 1;
    const monthName = monthNames[monthIndex];

    return `${monthName}-${numYear}`;
  }, []);

  // Add a function to get previous month's data
  const getPreviousMonthData = useCallback(() => {
    if (!startDate) return [];

    const { month: currentMonth, year: currentYear } = getCurrentMonthYear();

    // Calculate previous month and year
    let prevMonth: string;
    let prevYear: string;

    if (currentMonth === "01") {
      prevMonth = "12";
      prevYear = (parseInt(currentYear) - 1).toString();
    } else {
      prevMonth = (parseInt(currentMonth) - 1).toString().padStart(2, "0");
      prevYear = currentYear;
    }

    // Check if previous month is in range
    if (!isMonthInRange(prevMonth, prevYear)) {
      return [];
    }

    // Get data for previous month
    const prevMonthYearKey = getMonthYearKey(prevMonth, prevYear);
    return allFinancialData[prevMonthYearKey] || [];
  }, [
    getCurrentMonthYear,
    getMonthYearKey,
    allFinancialData,
    isMonthInRange,
    startDate,
  ]);

  // Get all months in a quarter
  const getQuarterMonths = useCallback((quarter: number) => {
    const quarterToMonths = {
      1: ["01", "02", "03"], // Q1: Jan, Feb, Mar
      2: ["04", "05", "06"], // Q2: Apr, May, Jun
      3: ["07", "08", "09"], // Q3: Jul, Aug, Sep
      4: ["10", "11", "12"], // Q4: Oct, Nov, Dec
    };
    return quarterToMonths[quarter as 1 | 2 | 3 | 4] || [];
  }, []);

  // Aggregate financial data for quarterly view
  const aggregateQuarterlyData = useCallback((quarterData: any[][]) => {
    console.log("🔍 AggregateQuarterlyData - Input:", quarterData);
    console.log(
      "🔍 AggregateQuarterlyData - Input length:",
      quarterData.length
    );

    // Return early if no data
    if (!quarterData.length) {
      console.log(
        "🔍 AggregateQuarterlyData - No quarter data, returning empty array"
      );
      return [];
    }

    // Check if we have any non-empty month data
    const hasAnyData = quarterData.some(
      (monthData) => Array.isArray(monthData) && monthData.length > 0
    );
    console.log("🔍 AggregateQuarterlyData - Has any data:", hasAnyData);

    if (!hasAnyData) {
      console.log(
        "🔍 AggregateQuarterlyData - All months empty, returning empty array"
      );
      return [];
    }

    // The result will be an array of aggregated items
    const aggregatedData: any[] = [];

    // For each category/account, we'll track totals and preserve metadata
    const itemMap: Record<string, any> = {};

    // Process each month's data
    quarterData.forEach((monthData, monthIndex) => {
      console.log(
        `🔍 Processing month ${monthIndex + 1}, data length:`,
        monthData?.length || 0
      );

      if (!Array.isArray(monthData)) {
        console.log(`🔍 Month ${monthIndex + 1} is not an array, skipping`);
        return;
      }

      // Process each item in the month
      monthData.forEach((item) => {
        if (!item || typeof item !== "object") {
          console.log("🔍 Invalid item found, skipping:", item);
          return;
        }

        // Create a unique key based on all relevant properties to ensure proper grouping
        // This preserves the structure expected by the financial statement components
        const key = `${item.statement || ""}_${item.account_type || ""}_${
          item.category || item.name || ""
        }`;

        if (!itemMap[key]) {
          // First time seeing this item, initialize it with all properties from the original
          itemMap[key] = { ...item, originalValues: [] };

          // Convert amount/balance to number for aggregation
          if (item.amount !== undefined) {
            itemMap[key].amount = 0;
          }
          if (item.balance !== undefined) {
            itemMap[key].balance = 0;
          }
          if (item.value !== undefined) {
            itemMap[key].value = 0;
          }
        }

        // Store original value for reference
        itemMap[key].originalValues.push({
          month: monthIndex + 1,
          amount: item.amount,
          balance: item.balance,
          value: item.value,
        });

        // Add to running totals (handle different property names)
        if (item.amount !== undefined) {
          const amount = parseFloat(item.amount) || 0;
          if (!isNaN(amount)) {
            itemMap[key].amount += amount;
          }
        }

        if (item.balance !== undefined) {
          const balance = parseFloat(item.balance) || 0;
          if (!isNaN(balance)) {
            itemMap[key].balance += balance;
          }
        }

        if (item.value !== undefined) {
          const value = parseFloat(item.value) || 0;
          if (!isNaN(value)) {
            itemMap[key].value += value;
          }
        }
      });
    });

    console.log(
      "🔍 AggregateQuarterlyData - Item map keys:",
      Object.keys(itemMap)
    );

    // Convert the map back to an array and format values
    Object.values(itemMap).forEach((item) => {
      // Convert numeric totals back to strings to match expected format
      if (item.amount !== undefined) {
        item.amount = item.amount.toString();
      }
      if (item.balance !== undefined) {
        item.balance = item.balance.toString();
      }
      if (item.value !== undefined) {
        item.value = item.value.toString();
      }

      // Add to result array
      aggregatedData.push(item);
    });

    console.log(
      "🔍 AggregateQuarterlyData - Final result length:",
      aggregatedData.length
    );
    return aggregatedData;
  }, []);

  // Get previous quarter data
  const getPreviousQuarterData = useCallback(() => {
    if (!startDate || viewMode !== "quarterly") return [];

    // Calculate previous quarter and year
    let prevQuarter: number;
    let prevYear: string;

    if (activeQuarter === 1) {
      prevQuarter = 4;
      prevYear = (parseInt(year) - 1).toString();
    } else {
      prevQuarter = activeQuarter - 1;
      prevYear = year;
    }

    // Get all months for previous quarter
    const prevQuarterMonths = getQuarterMonths(prevQuarter);
    const prevQuarterData: any[][] = [];

    prevQuarterMonths.forEach((month) => {
      if (isMonthInRange(month, prevYear)) {
        const monthYearKey = getMonthYearKey(month, prevYear);
        const monthData = allFinancialData[monthYearKey] || [];
        prevQuarterData.push(monthData);
      }
    });

    // Aggregate the previous quarter data
    return aggregateQuarterlyData(prevQuarterData);
  }, [
    activeQuarter,
    year,
    getQuarterMonths,
    getMonthYearKey,
    allFinancialData,
    isMonthInRange,
    startDate,
    viewMode,
    aggregateQuarterlyData,
  ]);

  // Filter financial data for current month/quarter
  const filterFinancialData = useCallback(() => {
    setIsLoadingData(true);

    try {
      if (viewMode === "quarterly" && activeTab !== "cashflow") {
        // Quarterly view: aggregate data from all 3 months
        const quarterMonths = getQuarterMonths(activeQuarter);
        const quarterData: any[][] = [];

        console.log(
          "🔍 Quarterly Debug - Starting aggregation for Q" +
            activeQuarter +
            " " +
            year
        );
        console.log("🔍 Quarter months:", quarterMonths);
        console.log("🔍 Available data keys:", Object.keys(allFinancialData));

        // Fetch data for each month in the quarter
        quarterMonths.forEach((month) => {
          const isInRange = isMonthInRange(month, year);
          console.log(`🔍 Month ${month} in range:`, isInRange);

          // Always try to fetch data, even if not in range (for debugging)
          const monthYearKey = getMonthYearKey(month, year);
          console.log(`🔍 Generated key for month ${month}:`, monthYearKey);

          const monthData = allFinancialData[monthYearKey] || [];
          console.log(
            `🔍 Data found for ${monthYearKey}:`,
            monthData.length,
            "items"
          );

          // Only add to quarter data if month is in range AND has data
          if (isInRange) {
            quarterData.push(monthData);
            console.log(
              `🔍 Added month ${month} data to quarter (${monthData.length} items)`
            );
          } else {
            console.log(`🔍 Month ${month} is out of range, skipping`);
          }
        });

        console.log("🔍 Quarter data before aggregation:", quarterData);
        console.log(
          "🔍 Quarter data lengths:",
          quarterData.map((arr) => arr.length)
        );

        // If no data was collected due to range restrictions, try to collect any available data
        if (
          quarterData.length === 0 ||
          quarterData.every((arr) => arr.length === 0)
        ) {
          console.log(
            "🔍 No data collected due to range restrictions, trying fallback..."
          );
          const fallbackQuarterData: any[][] = [];

          quarterMonths.forEach((month) => {
            const monthYearKey = getMonthYearKey(month, year);
            const monthData = allFinancialData[monthYearKey] || [];
            console.log(
              `🔍 Fallback - Data for ${monthYearKey}:`,
              monthData.length,
              "items"
            );

            if (monthData.length > 0) {
              fallbackQuarterData.push(monthData);
              console.log(
                `🔍 Fallback - Added month ${month} data (${monthData.length} items)`
              );
            }
          });

          if (fallbackQuarterData.length > 0) {
            console.log("🔍 Using fallback data:", fallbackQuarterData);
            quarterData.push(...fallbackQuarterData);
          }
        }

        // Aggregate all quarter data
        const aggregatedData = aggregateQuarterlyData(quarterData);
        console.log(
          "🔍 Aggregated data result:",
          aggregatedData.length,
          "items"
        );
        setCurrentMonthData(aggregatedData);
      } else {
        // Monthly view: use existing logic
        const { month: currentMonth, year: currentYear } =
          getCurrentMonthYear();
        const monthYearKey = getMonthYearKey(currentMonth, currentYear);

        // Check if we have data for this month/year
        if (allFinancialData && allFinancialData[monthYearKey]) {
          setCurrentMonthData(allFinancialData[monthYearKey]);
        } else {
          // No data available for this month/year
          setCurrentMonthData([]);
        }
      }

      setDataError(null);
    } catch (error) {
      console.error("Error filtering financial data:", error);
      setDataError("Failed to process financial data for the selected period");
      setCurrentMonthData([]);
    } finally {
      setIsLoadingData(false);
    }
  }, [
    viewMode,
    activeQuarter,
    year,
    getQuarterMonths,
    isMonthInRange,
    getMonthYearKey,
    allFinancialData,
    getCurrentMonthYear,
    aggregateQuarterlyData,
    activeTab,
  ]);
  const fetchUserAndFinancialData = useCallback(async () => {
    setIsLoadingData(true);

    try {
      // Get user data from Supabase
      const supabase = createClient();
      const { data: sessionData } = await supabase.auth.getSession();

      if (sessionData.session) {
        const currentUserId = sessionData.session.user.id;
        setUserId(currentUserId);

        // Fetch financial data for this user
        try {
          fetchData({
            url: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
            method: "POST",
            body: {
              q: "SELECT child.id, child.acctnumber, child.accountsearchdisplaynamecopy, child.parent, parentAccount.accountsearchdisplaynamecopy AS parent_account, child.currency, c.name as currency_name, child.issummary, child.isinactive, child.accttype FROM account AS child LEFT JOIN account AS parentAccount ON child.parent = parentAccount.id LEFT JOIN Currency as c ON child.currency = c.id",
            },
            instanceId: selectedInstance?.id,
          });
          const response = await fetch(
            `/api/financial-data?userId=${currentUserId}&instanceId=${selectedInstance?.id}`
          );
          const userData = await response.json();

          if (userData.success && userData.data) {
            // Check if instance has changed
            const instanceChanged =
              previousInstanceIdRef.current !== null &&
              previousInstanceIdRef.current !== selectedInstance?.id;

            // Update date settings based on user data
            if (userData.data.start_date && userData.data.end_date) {
              // Set date range from user preferences
              setDateRange(
                userData.data.start_date,
                userData.data.end_date,
                "financials"
              );

              // Initialize dates if user hasn't set them yet OR if instance has changed OR if this is first load
              if (
                !hasUserSetDate ||
                instanceChanged ||
                isFirstLoadRef.current
              ) {
                const start = parseDateString(userData.data.start_date);
                const end = parseDateString(userData.data.end_date);

                if (end) {
                  // Set to the end date (most recent) instead of start date
                  setMonth(end.month, "financials");
                  setYear(end.year, "financials");
                } else if (start) {
                  // Fallback to start date if end date parsing fails
                  setMonth(start.month, "financials");
                  setYear(start.year, "financials");
                }
              }
            }

            // Store all financial data
            if (userData.data.financial_data) {
              setAllFinancialData(userData.data.financial_data);
            }

            // Update the previous instance ID reference
            if (selectedInstance?.id) {
              previousInstanceIdRef.current = selectedInstance.id;
            }

            // Mark first load as complete
            isFirstLoadRef.current = false;
          } else {
            setDataError("No financial data available");
          }
        } catch (error) {
          setDataError("Failed to load financial data");
        }
      } else {
        setDataError("Authentication required");
      }
    } catch (error) {
      setDataError("Failed to authenticate user");
    } finally {
      setIsLoadingData(false);
    }
  }, [selectedInstance]); // Removed fetchData from dependencies
  // Prevent date override during initialization
  useEffect(() => {
    if (isInitialized && !hasUserSetDate) {
      preventOverride();
    } else {
      allowOverride();
    }
  }, [isInitialized, hasUserSetDate, preventOverride, allowOverride]);

  // Fetch user and financial data on component mount
  useEffect(() => {
    if (selectedInstance) {
      fetchUserAndFinancialData();
    }
  }, [selectedInstance, fetchUserAndFinancialData]);

  // Update available years when date range changes
  useEffect(() => {
    setAvailableYears(generateAvailableYears());
  }, [startDate, endDate, generateAvailableYears]);

  // Filter data when month, year, or viewMode changes
  useEffect(() => {
    console.log("🔍 useEffect triggered - filterFinancialData", {
      month,
      year,
      viewMode,
      activeQuarter,
      allFinancialDataKeys: Object.keys(allFinancialData),
      hasData: Object.keys(allFinancialData).length > 0,
    });

    if (Object.keys(allFinancialData).length > 0) {
      filterFinancialData();
    }
  }, [
    month,
    year,
    viewMode,
    activeQuarter,
    allFinancialData,
    filterFinancialData,
  ]);

  // Handle month change
  const handleMonthChange = (value: string) => {
    setMonth(value, "financials");
  };

  // Handle year change
  const handleYearChange = (value: string) => {
    setYear(value, "financials");
  };

  // Handle quarter change
  const handleQuarterChange = (quarter: 1 | 2 | 3 | 4) => {
    setActiveQuarter(quarter, "financials");
    // Set the first month of the quarter
    const quarterMonths = {
      1: "01", // Jan-Mar (Q1)
      2: "04", // Apr-Jun (Q2)
      3: "07", // Jul-Sep (Q3)
      4: "10", // Oct-Dec (Q4)
    };
    setMonth(quarterMonths[quarter], "financials");
  };

  // Close date picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (isDatePickerOpen && !target.closest(".date-picker-container")) {
        setIsDatePickerOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isDatePickerOpen]);

  const handleRefresh = async () => {
    setIsLoadingData(true);

    try {
      // Re-fetch data from API
      if (userId) {
        const response = await fetch(
          `/api/financial-data?userId=${userId}&instanceId=${selectedInstance?.id}`
        );
        const userData = await response.json();

        if (userData.success && userData.data && userData.data.financial_data) {
          setAllFinancialData(userData.data.financial_data);
          setDataError(null);
        } else {
          setDataError("No financial data available");
        }
      }
    } catch (error) {
      console.error("Error refreshing data:", error);
      setDataError("Failed to refresh financial data");
    } finally {
      setIsLoadingData(false);
    }
  };

  // Get month name from month number
  const getMonthName = (monthNum: string) => {
    const months = [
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
    return months[parseInt(monthNum) - 1];
  };

  // Get quarter name from quarter number
  const getQuarterName = (quarter: number) => {
    const quarters = {
      1: "Q1 (Jan-Mar)",
      2: "Q2 (Apr-Jun)",
      3: "Q3 (Jul-Sep)",
      4: "Q4 (Oct-Dec)",
    };
    return quarters[quarter as 1 | 2 | 3 | 4];
  };

  // Check if a quarter is in range for a specific year
  const isQuarterInRange = useCallback(
    (quarter: number, yearVal: string) => {
      if (!startDate || !endDate) return true;

      const start = parseDateString(startDate);
      const end = parseDateString(endDate);

      if (!start || !end) return true;

      const startYear = parseInt(start.year);
      const endYear = parseInt(end.year);
      const currentYear = parseInt(yearVal);

      // If year is outside range, all quarters are out of range
      if (currentYear < startYear || currentYear > endYear) return false;

      // Determine start and end quarters based on months
      const getQuarterFromMonth = (month: string) => {
        const monthNum = parseInt(month);
        if (monthNum <= 3) return 1;
        if (monthNum <= 6) return 2;
        if (monthNum <= 9) return 3;
        return 4;
      };

      const startQuarter = getQuarterFromMonth(start.month);
      const endQuarter = getQuarterFromMonth(end.month);

      // For start year, check if quarter >= start quarter
      if (currentYear === startYear && quarter < startQuarter) {
        return false;
      }

      // For end year, check if quarter <= end quarter
      if (currentYear === endYear && quarter > endQuarter) {
        return false;
      }

      return true;
    },
    [startDate, endDate]
  );

  // Check if we have valid data to display
  const hasFinancialData = Boolean(currentMonthData?.length);

  // Debug logging for data availability
  console.log("🔍 hasFinancialData check:", {
    currentMonthDataLength: currentMonthData?.length || 0,
    hasFinancialData,
    viewMode,
    activeQuarter,
    year,
  });

  // Handle tab change with month adjustment for cash flow
  const handleTabChange = (value: "income" | "balance" | "cashflow") => {
    // If switching to cash flow tab and current month is start month (which has no previous data)
    if (value === "cashflow") {
      // Force monthly view when switching to cash flow
      if (viewMode === "quarterly") {
        setViewMode("monthly");
      }

      const startMonthVal = startDate
        ? parseDateString(startDate)?.month
        : "01";

      // If current month is the start month or doesn't have previous data
      if (month === startMonthVal) {
        // Find the next month with previous data
        const monthNum = parseInt(startMonthVal);
        if (monthNum < 12) {
          // Set to next month if available
          const nextMonth = (monthNum + 1).toString().padStart(2, "0");
          if (isMonthInRange(nextMonth, year)) {
            setMonth(nextMonth);
          }
        }
      }
    }

    setActiveTab(value);
  };

  // Modify renderMonthOptions to correctly handle disabled state
  const renderMonthOptions = () => {
    const months = [
      { num: "01", name: "Jan" },
      { num: "02", name: "Feb" },
      { num: "03", name: "Mar" },
      { num: "04", name: "Apr" },
      { num: "05", name: "May" },
      { num: "06", name: "Jun" },
      { num: "07", name: "Jul" },
      { num: "08", name: "Aug" },
      { num: "09", name: "Sep" },
      { num: "10", name: "Oct" },
      { num: "11", name: "Nov" },
      { num: "12", name: "Dec" },
    ];

    const startYear = startDate
      ? parseInt(parseDateString(startDate)?.year || "0")
      : 0;
    const endYear = endDate
      ? parseInt(parseDateString(endDate)?.year || "0")
      : 0;
    const currentYearNum = parseInt(year);
    const startMonth = startDate ? parseDateString(startDate)?.month : "01";
    const endMonth = endDate ? parseDateString(endDate)?.month || "12" : "12";

    return months.map((m) => {
      // Check if the month is within the date range
      const inRange = isMonthInRange(m.num, year);

      // Check if month is outside end date range
      const isAfterEndDate =
        (currentYearNum === endYear && m.num > endMonth) ||
        currentYearNum > endYear;

      // Check if this month has a previous month in the data range
      let hasPreviousMonth = false;
      if (m.num === "01") {
        // For January, check if December of previous year is available
        hasPreviousMonth = isMonthInRange(
          "12",
          (currentYearNum - 1).toString()
        );
      } else {
        // For other months, check if previous month is available
        const prevMonth = (parseInt(m.num) - 1).toString().padStart(2, "0");
        hasPreviousMonth = isMonthInRange(prevMonth, year);
      }

      // For cash flow, we need previous month data
      const disableForCashFlow = activeTab === "cashflow" && !hasPreviousMonth;

      // Disable if month is out of range, after end date, or (for cash flow tab) has no previous data
      const isDisabled = !inRange || isAfterEndDate || disableForCashFlow;

      return (
        <div
          key={m.num}
          onClick={() => {
            if (!isDisabled) {
              handleMonthChange(m.num);
              setIsDatePickerOpen(false);
            }
          }}
          className={cn(
            "py-1.5 text-center text-xs",
            !isDisabled ? "cursor-pointer" : "cursor-not-allowed opacity-40",
            month === m.num
              ? "bg-[#0074C7]/10"
              : !isDisabled
              ? "hover:bg-muted"
              : ""
          )}
        >
          {m.name}
          {disableForCashFlow && !(!inRange || isAfterEndDate) && (
            <span className="text-[10px] text-red-400 block">No prev data</span>
          )}
        </div>
      );
    });
  };

  // Apply filters to data
  const applyFilters = useCallback(
    (data: any[]) => {
      const activeFilters = Object.values(filters).filter(
        (filter) => filter.selectedValues.length > 0
      );

      if (activeFilters.length === 0) {
        return data;
      }

      return data.filter((item) => {
        // All active filters must match (AND logic)
        return activeFilters.every((filter) => {
          switch (filter.type) {
            case "accounts":
              return filter.selectedValues.some(
                (filterValue) =>
                  item.account_id === filterValue.id ||
                  item.account === filterValue.id ||
                  item.accountsearchdisplaynamecopy === filterValue.name
              );
            case "classes":
              return filter.selectedValues.some((filterValue) => {
                // Handle -No Class- special value
                if (filterValue.name === "-No Class-") {
                  return (
                    item.class_name === null ||
                    item.class_name === undefined ||
                    item.class_name === "" ||
                    !("class_name" in item)
                  );
                }
                return (
                  item.class_name === filterValue.name ||
                  item.class === filterValue.id
                );
              });
            case "departments":
              return filter.selectedValues.some((filterValue) => {
                // Handle -No Department- special value
                if (filterValue.name === "-No Department-") {
                  return (
                    item.department_name === null ||
                    item.department_name === undefined ||
                    item.department_name === "" ||
                    !("department_name" in item)
                  );
                }
                return (
                  item.department_name === filterValue.name ||
                  item.department === filterValue.id
                );
              });
            case "locations":
              return filter.selectedValues.some((filterValue) => {
                // Handle -No Location- special value
                if (filterValue.name === "-No Location-") {
                  return (
                    item.location_name === null ||
                    item.location_name === undefined ||
                    item.location_name === "" ||
                    !("location_name" in item)
                  );
                }
                return (
                  item.location_name === filterValue.name ||
                  item.location === filterValue.id
                );
              });
            case "subsidiaries":
              return filter.selectedValues.some(
                (filterValue) =>
                  item.subsidiary_name === filterValue.name ||
                  item.subsidiary === filterValue.id
              );
            default:
              return true;
          }
        });
      });
    },
    [filters]
  );

  // Use previous month/quarter data in the formatted data
  const formattedData = useMemo(() => {
    const previousData =
      viewMode === "quarterly"
        ? getPreviousQuarterData()
        : getPreviousMonthData();

    // Apply filters to current and previous data
    const filteredCurrentData = applyFilters(currentMonthData);
    const filteredPreviousData = applyFilters(previousData);

    return {
      items: filteredCurrentData,
      previousMonthItems: filteredPreviousData,
      accounts: data?.items || [],
      // Add filter and column information for table components
      filterInfo: {
        filters,
        columnSelections,
        isFiltered: Object.values(filters).some(
          (filter) => filter.selectedValues.length > 0
        ),
        // Add dimension column configuration
        dimensionColumns:
          columnSelections[
            activeTab === "income"
              ? "incomeStatement"
              : activeTab === "balance"
              ? "balanceSheet"
              : "cashFlow"
          ].dimensionColumns,
      },
    };
  }, [
    currentMonthData,
    viewMode,
    getPreviousQuarterData,
    getPreviousMonthData,
    data,
    applyFilters,
    filters,
    columnSelections,
    activeTab,
  ]);

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <h1 className="text-xl md:text-3xl font-medium text-foreground">
            Financial Statements
          </h1>
          <FeedbackButton
            feedbackType="component"
            targetId="financial-statements-feature"
            targetName="financial statements feature"
            variant="outline"
            size="sm"
            iconOnly
            className="hidden md:inline-flex"
          />
        </div>

        {/* Desktop Controls */}
        <div className="hidden md:flex items-center gap-2 ml-auto">
          {/* Data Filters Dropdown */}
          <DataFiltersDropdown
            tableType={
              activeTab === "income"
                ? "incomeStatement"
                : activeTab === "balance"
                ? "balanceSheet"
                : "cashFlow"
            }
          />
          <div className="relative date-picker-container mr-6 hidden md:block">
            <div
              className="text-center mb-1 cursor-pointer"
              onClick={() => setIsDatePickerOpen(!isDatePickerOpen)}
            >
              <span className="text-muted-foreground text-xs">For the </span>
              <span className="text-foreground text-xs font-medium">
                {viewMode === "monthly" ? "Month" : "Quarter"}
              </span>
              <span className="text-muted-foreground text-xs"> of </span>
              <span className="text-foreground text-xs font-medium">
                {viewMode === "monthly"
                  ? `${getMonthName(month)} ${year}`
                  : `${getQuarterName(activeQuarter)} ${year}`}
              </span>
            </div>

            <div className="flex relative">
              {/* Primary blue indicator bar */}
              <div className="absolute left-0 top-0 w-1 h-full bg-[#0074C7] rounded-l-sm"></div>

              {/* Date picker - single button */}
              <button
                className="py-1.5 px-4 flex items-center gap-2 border border-border rounded-md w-full justify-between"
                onClick={() => setIsDatePickerOpen(!isDatePickerOpen)}
              >
                <div className="flex items-center">
                  <span className="text-xs">
                    {viewMode === "monthly"
                      ? `${getMonthName(month)} ${year}`
                      : `${getQuarterName(activeQuarter)} ${year}`}
                  </span>
                </div>
                <svg
                  width="8"
                  height="8"
                  viewBox="0 0 12 12"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M2.5 4.5L6 8L9.5 4.5"
                    stroke="#6B7280"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              {/* Dropdown for year and month/quarter selection */}
              {isDatePickerOpen && (
                <div className="absolute top-full left-0 mt-1 bg-white border border-border rounded-md shadow-lg z-10 flex flex-col w-[320px]">
                  {/* View toggle */}
                  <div className="flex border-b border-border">
                    <button
                      className={cn(
                        "flex-1 py-1.5 text-xs",
                        viewMode === "monthly"
                          ? "bg-[#0074C7]/10 text-[#0074C7] font-medium"
                          : "hover:bg-muted"
                      )}
                      onClick={() => setViewMode("monthly", "financials")}
                    >
                      Monthly View
                    </button>
                    {activeTab !== "cashflow" && (
                      <button
                        className={cn(
                          "flex-1 py-1.5 text-xs",
                          viewMode === "quarterly"
                            ? "bg-[#0074C7]/10 text-[#0074C7] font-medium"
                            : "hover:bg-muted"
                        )}
                        onClick={() => setViewMode("quarterly", "financials")}
                      >
                        Quarterly View
                      </button>
                    )}
                  </div>

                  {/* Selection area */}
                  <div className="flex">
                    {/* Year selection (left column) */}
                    <div className="w-[35%] border-r border-border max-h-64 overflow-y-auto py-1">
                      {availableYears.map((yearVal) => (
                        <div
                          key={yearVal}
                          onClick={() => {
                            handleYearChange(yearVal.toString());
                            // Don't close picker yet, let user select month first
                          }}
                          className={cn(
                            "py-1.5 px-3 cursor-pointer hover:bg-muted flex items-center text-xs",
                            parseInt(year) === yearVal &&
                              "bg-[#0074C7]/10 relative"
                          )}
                        >
                          {parseInt(year) === yearVal && (
                            <div className="absolute left-0 top-0 w-1 h-full bg-[#0074C7]"></div>
                          )}
                          <span>{yearVal}</span>
                        </div>
                      ))}
                    </div>

                    {/* Month/Quarter selection (right column) */}
                    <div className="w-[65%] py-1">
                      {viewMode === "monthly" ? (
                        <div className="grid grid-cols-3 gap-0.5">
                          {renderMonthOptions()}
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-1 p-1">
                          {[1, 2, 3, 4].map((q) => {
                            // Check if quarter is in range
                            const inRange = isQuarterInRange(q, year);

                            return (
                              <div
                                key={q}
                                onClick={() => {
                                  if (inRange) {
                                    handleQuarterChange(q as 1 | 2 | 3 | 4);
                                    setIsDatePickerOpen(false);
                                  }
                                }}
                                className={cn(
                                  "py-2 px-2 text-center text-xs rounded",
                                  inRange
                                    ? "cursor-pointer"
                                    : "cursor-not-allowed opacity-40",
                                  activeQuarter === q
                                    ? "bg-[#0074C7]/10"
                                    : inRange
                                    ? "hover:bg-muted"
                                    : ""
                                )}
                              >
                                {getQuarterName(q)}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <button
            onClick={handleRefresh}
            disabled={isLoadingData}
            className="px-3 py-1 text-sm bg-[#0074C7] text-white rounded hover:bg-[#081D40] disabled:opacity-50 flex items-center transition-all duration-300 ease-in-out transform hover:scale-105"
          >
            {isLoadingData ? (
              <>
                <svg
                  className="animate-spin -ml-1 mr-2 h-3 w-3 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                Refreshing...
              </>
            ) : (
              <>
                <svg
                  className="w-3 h-3 mr-1 transition-transform duration-300 group-hover:rotate-180"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                Refresh
              </>
            )}
          </button>
        </div>

        {/* Mobile Controls Button */}
        <button
          onClick={() => setIsMobileControlsOpen(true)}
          className="md:hidden p-2 rounded-md border border-border hover:bg-muted transition-colors"
          aria-label="Open controls"
        >
          <Settings className="h-5 w-5 text-muted-foreground" />
        </button>
      </div>

      {/* Date Synchronization Indicator */}
      {/* <div className="mb-4">
        <DateSyncIndicator />
      </div> */}

      <div className="space-y-4">
        <AnimatePresence mode="wait">
          {isLoadingData ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="flex justify-center items-center p-10"
            >
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#0074C7]"></div>
            </motion.div>
          ) : dataError ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 px-4 py-3 rounded"
            >
              <p className="font-medium">Error loading financial data</p>
              <p className="text-sm">{dataError}</p>
            </motion.div>
          ) : !hasFinancialData ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 text-yellow-700 px-4 py-3 rounded"
            >
              <p className="font-medium">No financial data available</p>
              <p className="text-sm">
                There are no financial records for the selected period (
                {getMonthName(month)} {year}).
              </p>
            </motion.div>
          ) : (
            <motion.div
              key={dataKey}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <Tabs
                value={activeTab}
                className="w-full"
                onValueChange={(value) =>
                  handleTabChange(value as "income" | "balance" | "cashflow")
                }
              >
                <TabsList className="mb-4 bg-secondary overflow-x-auto md:overflow-visible snap-x [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <TabsTrigger
                    value="income"
                    className={cn(
                      "transition-all duration-300 ease-in-out snap-start px-3 py-1.5 text-sm md:text-base",
                      activeTab === "income"
                        ? "bg-[#0074C7] text-white font-medium shadow-md"
                        : "hover:bg-secondary"
                    )}
                  >
                    Income Statement
                  </TabsTrigger>
                  <TabsTrigger
                    value="balance"
                    className={cn(
                      "transition-all duration-300 ease-in-out snap-start px-3 py-1.5 text-sm md:text-base",
                      activeTab === "balance"
                        ? "bg-[#0074C7] text-white font-medium shadow-md"
                        : "hover:bg-secondary"
                    )}
                  >
                    Balance Sheet
                  </TabsTrigger>
                  <TabsTrigger
                    value="cashflow"
                    className={cn(
                      "transition-all duration-300 ease-in-out snap-start px-3 py-1.5 text-sm md:text-base",
                      activeTab === "cashflow"
                        ? "bg-[#0074C7] text-white font-medium shadow-md"
                        : "hover:bg-secondary"
                    )}
                  >
                    Cash Flow
                  </TabsTrigger>
                </TabsList>
                <AnimatePresence mode="wait">
                  {activeTab === "income" && (
                    <TabsContent
                      value="income"
                      className="space-y-4"
                      forceMount
                    >
                      <motion.div
                        key="income"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.3 }}
                      >
                        <FinancialsTable
                          data={formattedData}
                          loading={isLoadingData}
                          error={dataError}
                        />
                      </motion.div>
                    </TabsContent>
                  )}
                  {activeTab === "balance" && (
                    <TabsContent
                      value="balance"
                      className="space-y-4"
                      forceMount
                    >
                      <motion.div
                        key="balance"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.3 }}
                      >
                        <BalanceSheetTable
                          data={formattedData}
                          loading={isLoadingData}
                          error={dataError}
                        />
                      </motion.div>
                    </TabsContent>
                  )}
                  {activeTab === "cashflow" && (
                    <TabsContent
                      value="cashflow"
                      className="space-y-4"
                      forceMount
                    >
                      <motion.div
                        key="cashflow"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.3 }}
                      >
                        <CashFlowStatement
                          data={formattedData}
                          loading={isLoadingData}
                          error={dataError}
                        />
                      </motion.div>
                    </TabsContent>
                  )}
                </AnimatePresence>
              </Tabs>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile Modals */}
      <MobileControlsDrawer
        isOpen={isMobileControlsOpen}
        onClose={() => setIsMobileControlsOpen(false)}
        tableType={
          activeTab === "income"
            ? "incomeStatement"
            : activeTab === "balance"
            ? "balanceSheet"
            : "cashFlow"
        }
        datePicker={
          <div className="relative date-picker-container">
            <div className="flex relative">
              <div className="absolute left-0 top-0 w-1 h-full bg-[#0074C7] rounded-l-sm"></div>
              <button
                className="py-1.5 px-4 flex items-center gap-2 border border-border rounded-md w-full justify-between"
                onClick={() => setIsDatePickerOpen(!isDatePickerOpen)}
              >
                <div className="flex items-center">
                  <span className="text-xs">
                    {viewMode === "monthly"
                      ? `${getMonthName(month)} ${year}`
                      : `${getQuarterName(activeQuarter)} ${year}`}
                  </span>
                </div>
                <svg
                  width="8"
                  height="8"
                  viewBox="0 0 12 12"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M2.5 4.5L6 8L9.5 4.5"
                    stroke="#6B7280"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              {isDatePickerOpen && (
                <div className="absolute top-full left-0 mt-1 bg-white border border-border rounded-md shadow-lg z-10 flex flex-col w-[320px]">
                  <div className="flex border-b border-border">
                    <button
                      className={cn(
                        "flex-1 py-1.5 text-xs",
                        viewMode === "monthly"
                          ? "bg-[#0074C7]/10 text-[#0074C7] font-medium"
                          : "hover:bg-muted"
                      )}
                      onClick={() => setViewMode("monthly", "financials")}
                    >
                      Monthly View
                    </button>
                    {activeTab !== "cashflow" && (
                      <button
                        className={cn(
                          "flex-1 py-1.5 text-xs",
                          viewMode === "quarterly"
                            ? "bg-[#0074C7]/10 text-[#0074C7] font-medium"
                            : "hover:bg-muted"
                        )}
                        onClick={() => setViewMode("quarterly", "financials")}
                      >
                        Quarterly View
                      </button>
                    )}
                  </div>
                  <div className="flex">
                    <div className="w-[35%] border-r border-border max-h-64 overflow-y-auto py-1">
                      {availableYears.map((yearVal) => (
                        <div
                          key={yearVal}
                          onClick={() => handleYearChange(yearVal.toString())}
                          className={cn(
                            "py-1.5 px-3 cursor-pointer hover:bg-muted flex items-center text-xs",
                            parseInt(year) === yearVal &&
                              "bg-[#0074C7]/10 relative"
                          )}
                        >
                          {parseInt(year) === yearVal && (
                            <div className="absolute left-0 top-0 w-1 h-full bg-[#0074C7]"></div>
                          )}
                          <span>{yearVal}</span>
                        </div>
                      ))}
                    </div>
                    <div className="w-[65%] py-1">
                      {viewMode === "monthly" ? (
                        <div className="grid grid-cols-3 gap-0.5">
                          {renderMonthOptions()}
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-1 p-1">
                          {[1, 2, 3, 4].map((q) => {
                            const inRange = isQuarterInRange(q, year);
                            return (
                              <div
                                key={q}
                                onClick={() => {
                                  if (inRange) {
                                    handleQuarterChange(q as 1 | 2 | 3 | 4);
                                    setIsDatePickerOpen(false);
                                  }
                                }}
                                className={cn(
                                  "py-2 px-2 text-center text-xs rounded",
                                  inRange
                                    ? "cursor-pointer"
                                    : "cursor-not-allowed opacity-40",
                                  activeQuarter === q
                                    ? "bg-[#0074C7]/10"
                                    : inRange
                                    ? "hover:bg-muted"
                                    : ""
                                )}
                              >
                                {getQuarterName(q)}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        }
      />
      <FilterOptionsModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        selectedShowing="All Data"
        onShowingChange={() => {}}
        selectedCompare="Previous Period"
        onCompareChange={() => {}}
        totalAlerts={0}
      />
    </div>
  );
};

export default FinancialsContent;
