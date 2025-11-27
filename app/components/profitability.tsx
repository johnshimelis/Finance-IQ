"use client";

import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { Calendar } from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/utils/supabase/client";
import ProfitabilityGraphBlockComponent from "./blocks/ProfitabilityGraphBlockComponent";
import ProfitabilityMetrics from "./ProfitabilityMetrics";
import {
  calculateProfitabilityMetrics,
  formatCurrency,
  formatPercentage,
  calculateBreakevenPoint,
  calculateMarginOfSafety,
  type ProfitabilityMetrics as ProfitabilityMetricsType,
} from "../dashboard/utils/profitabilityUtils";
import { FeedbackButton } from "@/components/ui/feedback-button";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { useDateContext } from "@/app/context/DateContext";
import DateSyncIndicator from "@/app/components/DateSyncIndicator";
import {
  useAnalysisFilter,
  type AnalysisFilter,
  type FilterGroup,
} from "../dashboard/board/contexts/AnalysisFilterContext";
import DataFiltersDropdown from "../dashboard/board/components/DataFiltersDropdown";
import { MobileControlsDrawer } from "../dashboard/componenets/mobile-controls-drawer";
import { FilterOptionsModal } from "../dashboard/componenets/filter-options-modal";
import { Settings } from "lucide-react";

// Demo data for profitability metrics - will be replaced by calculated data
const defaultProfitabilityData = {
  grossProfit: "$ 660,931",
  operatingProfit: "$ 183,342",
  ebit: "$ 183,342",
  revenue: "$ 1,483,550",
  totalCosts: "$ 1,300,208",
  breakEvenPoint: "$ 1,088,555",
  marginOfSafety: "$ 394,995",
  variableCostsRatio: "$ 0.54 per $ 1 of Revenue",
  fixedCosts: "$ 505,265",
};

// Define type for hovered point
interface HoveredPoint {
  x: number;
  revenueY: number;
  costsY: number;
  profit?: number;
}

export default function Profitability() {
  const { selectedInstance } = useNetSuiteInstance();
  const [selectedMonth, setSelectedMonth] = useState("Mar 2025");
  const [hoveredPoint, setHoveredPoint] = useState<HoveredPoint | null>(null);
  const [calculatedMetrics, setCalculatedMetrics] =
    useState<ProfitabilityMetricsType | null>(null);

  // Analysis filter context
  const { filters, getDimensionColumns } = useAnalysisFilter();
  const profitabilityFilters = filters;
  const profitabilityDimensionColumns = getDimensionColumns("profitability");

  // Helper function to apply filters to financial data
  const applyFiltersToData = useCallback(
    (data: any[], filters: FilterGroup) => {
      if (!data || data.length === 0) return data;

      const activeFilters = Object.values(filters).filter(
        (filter) => filter.selectedValues.length > 0
      );

      if (activeFilters.length === 0) return data;

      return data.filter((item) => {
        return activeFilters.every((filter) => {
          const selectedIds = filter.selectedValues.map((v) => v.id);

          switch (filter.type) {
            case "accounts":
              return selectedIds.includes(item.account_id || item.account);
            case "classes":
              return selectedIds.includes(item.class_id || item.class_name);
            case "departments":
              return selectedIds.includes(
                item.department_id || item.department_name
              );
            case "locations":
              return selectedIds.includes(
                item.location_id || item.location_name
              );
            case "subsidiaries":
              return selectedIds.includes(
                item.subsidiary_id || item.subsidiary_name
              );
            default:
              return true;
          }
        });
      });
    },
    []
  );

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
  const [isMobileControlsOpen, setIsMobileControlsOpen] = useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [userId, setUserId] = useState("");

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

  // Update available years when date range changes
  useEffect(() => {
    setAvailableYears(generateAvailableYears());
  }, [startDate, endDate, generateAvailableYears]);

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

  // Aggregate financial data for quarterly view
  const aggregateQuarterlyData = useCallback((quarterData: any[][]) => {
    const aggregatedData: any[] = [];
    const categoryTotals: Record<
      string,
      { amount: number; account_type: string; statement: string }
    > = {};

    // Combine all months' data
    quarterData.forEach((monthData, monthIndex) => {
      if (Array.isArray(monthData)) {
        monthData.forEach((item) => {
          if (item && typeof item === "object") {
            // Use existing field names from the original data structure
            const category =
              item.category ||
              item.name ||
              item.account_type ||
              "Uncategorized";
            const rawAmount = item.amount || item.value || item.balance || 0;
            const amount = parseFloat(rawAmount);

            // Preserve important metadata from original items
            const accountType = item.account_type || "unknown";
            const statement = item.statement || "unknown";

            // Validate the amount - ensure it's a valid number
            if (!isNaN(amount) && isFinite(amount)) {
              if (!categoryTotals[category]) {
                categoryTotals[category] = {
                  amount: 0,
                  account_type: accountType,
                  statement: statement,
                };
              }
              categoryTotals[category].amount += amount;
            }
          }
        });
      }
    });

    // Validate aggregated totals and create data in the format expected by calculateProfitabilityMetrics
    Object.entries(categoryTotals).forEach(([category, data]) => {
      // Only include categories with valid totals
      if (!isNaN(data.amount) && isFinite(data.amount)) {
        // Create data in the format expected by profitability calculations
        aggregatedData.push({
          // Use the field names expected by calculateProfitabilityMetrics
          balance: data.amount.toString(), // Convert back to string as expected
          account_type: data.account_type,
          statement: data.statement,
          // Keep additional fields for reference
          category,
          date: "quarterly-aggregated",
          period: "quarterly",
        });
      }
    });

    // Ensure we always return an array, even if empty
    return aggregatedData.length > 0 ? aggregatedData : [];
  }, []);

  // Get previous quarter data
  const getPreviousQuarterData = useCallback(() => {
    if (!startDate || viewMode !== "quarterly") return [];

    // Calculate previous quarter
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

  // Filter financial data for current month/quarter
  const filterFinancialData = useCallback(() => {
    setIsLoadingData(true);

    try {
      let rawData: any[] = [];

      if (viewMode === "quarterly") {
        // Quarterly view: aggregate data from all 3 months
        const quarterMonths = getQuarterMonths(activeQuarter);
        const quarterData: any[][] = [];

        // Fetch data for each month in the quarter
        quarterMonths.forEach((month) => {
          if (isMonthInRange(month, year)) {
            const monthYearKey = getMonthYearKey(month, year);
            const monthData = allFinancialData[monthYearKey] || [];
            quarterData.push(monthData);
          }
        });

        // Aggregate all quarter data
        rawData = aggregateQuarterlyData(quarterData);
      } else {
        // Monthly view: use existing logic
        const { month: currentMonth, year: currentYear } =
          getCurrentMonthYear();
        const monthYearKey = getMonthYearKey(currentMonth, currentYear);

        // Check if we have data for this month/year
        if (allFinancialData && allFinancialData[monthYearKey]) {
          rawData = allFinancialData[monthYearKey];
        } else {
          // No data available for this month/year
          rawData = [];
        }
      }

      // Apply filters to the data
      const filteredData = applyFiltersToData(rawData, profitabilityFilters);
      setCurrentMonthData(filteredData);

      // Calculate metrics from filtered data
      if (filteredData.length > 0) {
        const metrics = calculateProfitabilityMetrics(filteredData);
        setCalculatedMetrics(metrics);
      } else {
        setCalculatedMetrics(null);
      }

      setDataError(null);
    } catch (error) {
      console.error("Error processing financial data:", error);
      setDataError("Failed to process financial data for the selected period");
      setCurrentMonthData([]);
      setCalculatedMetrics(null);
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
    aggregateQuarterlyData,
    getCurrentMonthYear,
    applyFiltersToData,
    profitabilityFilters,
  ]);

  // Filter data when month, year, or viewMode changes
  useEffect(() => {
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

  // Fetch user and financial data on component mount and when instance changes
  useEffect(() => {
    const fetchUserAndFinancialData = async () => {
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
                setDateRange(
                  userData.data.start_date,
                  userData.data.end_date,
                  "profitability"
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
                    setMonth(end.month, "profitability");
                    setYear(end.year, "profitability");
                  } else if (start) {
                    // Fallback to start date if end date parsing fails
                    setMonth(start.month, "profitability");
                    setYear(start.year, "profitability");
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
    };

    if (selectedInstance) {
      fetchUserAndFinancialData();
    }
  }, [selectedInstance]);

  // Prevent date override during initialization
  useEffect(() => {
    if (isInitialized && !hasUserSetDate) {
      preventOverride();
    } else {
      allowOverride();
    }
  }, [isInitialized, hasUserSetDate, preventOverride, allowOverride]);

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

  // Use previous month/quarter data in the formatted data
  const formattedData = useMemo(() => {
    const previousData =
      viewMode === "quarterly"
        ? getPreviousQuarterData()
        : getPreviousMonthData();

    return {
      items: currentMonthData,
      previousMonthItems: previousData, // Keep the same name for backward compatibility
    };
  }, [
    currentMonthData,
    viewMode,
    getPreviousQuarterData,
    getPreviousMonthData,
  ]);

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

  // Handler functions for date changes
  const handleMonthChange = (value: string) => {
    setMonth(value, "profitability");
  };

  const handleYearChange = (value: string) => {
    setYear(value, "profitability");
  };

  const handleQuarterChange = (quarter: 1 | 2 | 3 | 4) => {
    setActiveQuarter(quarter, "profitability");
    // Set the first month of the quarter
    const quarterMonths = {
      1: "01", // Jan-Mar (Q1)
      2: "04", // Apr-Jun (Q2)
      3: "07", // Jul-Sep (Q3)
      4: "10", // Oct-Dec (Q4)
    };
    setMonth(quarterMonths[quarter], "profitability");
  };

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
      setDataError("Failed to refresh financial data");
    } finally {
      setIsLoadingData(false);
    }
  };

  // Handle hover point changes from chart
  const handleHoveredPointChange = (point: HoveredPoint | null) => {
    setHoveredPoint(point);
  };

  // Get profitability data to display (calculated if available, otherwise default)
  const profitabilityData = useMemo(() => {
    if (calculatedMetrics) {
      return {
        grossProfit: formatCurrency(calculatedMetrics.grossProfit),
        operatingProfit: formatCurrency(calculatedMetrics.operatingProfit),
        ebit: formatCurrency(calculatedMetrics.operatingProfit), // Using operating profit as EBIT
        revenue: formatCurrency(calculatedMetrics.revenue),
        totalCosts: formatCurrency(Math.abs(calculatedMetrics.totalCosts)), // Display as positive for UI
        breakEvenPoint: formatCurrency(
          calculateBreakevenPoint(
            Math.abs(calculatedMetrics.fixedCosts),
            calculatedMetrics.contributionMarginRatio
          )
        ),
        marginOfSafety: formatCurrency(
          calculateMarginOfSafety(
            calculatedMetrics.revenue,
            calculateBreakevenPoint(
              Math.abs(calculatedMetrics.fixedCosts),
              calculatedMetrics.contributionMarginRatio
            )
          )
        ),
        variableCostsRatio: `${calculatedMetrics.variableCostsRatio.toFixed(
          2
        )} per $ 1 of Revenue`,
        fixedCosts: formatCurrency(Math.abs(calculatedMetrics.fixedCosts)), // Display as positive for UI
      };
    }
    return defaultProfitabilityData;
  }, [calculatedMetrics]);

  return (
    <div className="flex-1 overflow-auto bg-muted p-6">
      {isLoadingData ? (
        <div className="flex h-[80vh] w-full items-center justify-center">
          <div className="flex flex-col items-center">
            <div className="h-16 w-16 animate-spin rounded-full border-b-2 border-t-2 border-[#0074C7]"></div>
            <p className="mt-4 text-muted-foreground">
              Loading financial data...
            </p>
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-7xl">
          {/* Header */}
          <div className="mb-6 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <h1 className="text-xl md:text-2xl font-semibold text-foreground">
                Profitability
              </h1>
              <FeedbackButton
                feedbackType="component"
                targetId="profitability-analysis-feature"
                targetName="profitability analysis feature"
                variant="outline"
                size="sm"
                iconOnly
                className="hidden md:inline-flex"
              />
            </div>

            {/* Desktop Controls */}
            <div className="hidden md:flex items-center space-x-2">
              {/* Data Filters Dropdown */}
              <DataFiltersDropdown tableType="profitability" />
              <span className="text-sm text-muted-foreground">For the</span>
              <div className="relative date-picker-container hidden md:block">
                <div
                  className="flex items-center rounded-md border bg-white px-3 py-2 md:py-1 text-sm cursor-pointer min-h-[44px] md:min-h-auto"
                  onClick={() => setIsDatePickerOpen(!isDatePickerOpen)}
                >
                  <span className="mr-2">Month</span>
                  <span>of</span>
                  <span className="ml-2 font-medium">
                    {viewMode === "monthly"
                      ? `${getMonthName(month)} ${year}`
                      : `${getQuarterName(activeQuarter)} ${year}`}
                  </span>
                </div>

                {/* Dropdown for year and month/quarter selection */}
                {isDatePickerOpen && (
                  <div className="absolute top-full right-0 mt-1 bg-white border border-border rounded-md shadow-lg z-10 flex flex-col w-[320px] md:w-[320px] max-w-[calc(100vw-2rem)]">
                    {/* View toggle */}
                    <div className="flex border-b border-border">
                      <button
                        className={cn(
                          "flex-1 py-2 md:py-1.5 text-xs min-h-[44px] md:min-h-auto",
                          viewMode === "monthly"
                            ? "bg-[#0074C7]/10 text-[#0074C7] font-medium"
                            : "hover:bg-muted"
                        )}
                        onClick={() => setViewMode("monthly", "profitability")}
                      >
                        Monthly View
                      </button>
                      <button
                        className={cn(
                          "flex-1 py-2 md:py-1.5 text-xs min-h-[44px] md:min-h-auto",
                          viewMode === "quarterly"
                            ? "bg-[#0074C7]/10 text-[#0074C7] font-medium"
                            : "hover:bg-muted"
                        )}
                        onClick={() =>
                          setViewMode("quarterly", "profitability")
                        }
                      >
                        Quarterly View
                      </button>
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
                              "py-2 md:py-1.5 px-3 cursor-pointer hover:bg-muted flex items-center text-xs min-h-[44px] md:min-h-auto",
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
                            {[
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
                            ].map((m) => {
                              // Check if the month is within the date range
                              const inRange = isMonthInRange(m.num, year);

                              // Get date range boundaries
                              const startMonthVal = startDate
                                ? parseDateString(startDate)?.month || "01"
                                : "01";
                              const startYearVal = startDate
                                ? parseDateString(startDate)?.year || "2000"
                                : "2000";
                              const endMonthVal = endDate
                                ? parseDateString(endDate)?.month || "12"
                                : "12";
                              const endYearVal = endDate
                                ? parseDateString(endDate)?.year || "2099"
                                : "2099";

                              // Check if month is outside date range
                              const isBeforeStartDate =
                                (parseInt(year) === parseInt(startYearVal) &&
                                  m.num < startMonthVal) ||
                                parseInt(year) < parseInt(startYearVal);

                              const isAfterEndDate =
                                (parseInt(year) === parseInt(endYearVal) &&
                                  m.num > endMonthVal) ||
                                parseInt(year) > parseInt(endYearVal);

                              // Month is in range only if it's neither before start nor after end
                              const monthInRange =
                                !isBeforeStartDate && !isAfterEndDate;

                              return (
                                <div
                                  key={m.num}
                                  onClick={() => {
                                    if (monthInRange) {
                                      handleMonthChange(m.num);
                                      setIsDatePickerOpen(false);
                                    }
                                  }}
                                  className={cn(
                                    "py-2 md:py-1.5 text-center text-xs min-h-[44px] md:min-h-auto",
                                    monthInRange
                                      ? "cursor-pointer"
                                      : "cursor-not-allowed opacity-40",
                                    month === m.num
                                      ? "bg-[#0074C7]/10"
                                      : monthInRange
                                      ? "hover:bg-muted"
                                      : ""
                                  )}
                                >
                                  {m.name}
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-1 p-1">
                            {[1, 2, 3, 4].map((q) => {
                              // Get date range boundaries
                              const startMonthVal = startDate
                                ? parseDateString(startDate)?.month || "01"
                                : "01";
                              const startYearVal = startDate
                                ? parseDateString(startDate)?.year || "2000"
                                : "2000";
                              const endMonthVal = endDate
                                ? parseDateString(endDate)?.month || "12"
                                : "12";
                              const endYearVal = endDate
                                ? parseDateString(endDate)?.year || "2099"
                                : "2099";

                              // Convert month to quarter
                              const getQuarterFromMonth = (month: string) => {
                                const monthNum = parseInt(month);
                                if (monthNum <= 3) return 1;
                                if (monthNum <= 6) return 2;
                                if (monthNum <= 9) return 3;
                                return 4;
                              };

                              const startQuarter =
                                getQuarterFromMonth(startMonthVal);
                              const endQuarter =
                                getQuarterFromMonth(endMonthVal);

                              // Check if quarter is outside date range
                              const isBeforeStartDate =
                                (parseInt(year) === parseInt(startYearVal) &&
                                  q < startQuarter) ||
                                parseInt(year) < parseInt(startYearVal);

                              const isAfterEndDate =
                                (parseInt(year) === parseInt(endYearVal) &&
                                  q > endQuarter) ||
                                parseInt(year) > parseInt(endYearVal);

                              // Quarter is in range only if it's neither before start nor after end
                              const quarterInRange =
                                !isBeforeStartDate && !isAfterEndDate;

                              return (
                                <div
                                  key={q}
                                  onClick={() => {
                                    if (quarterInRange) {
                                      handleQuarterChange(q as 1 | 2 | 3 | 4);
                                      setIsDatePickerOpen(false);
                                    }
                                  }}
                                  className={cn(
                                    "py-2 px-2 text-center text-xs rounded min-h-[44px] md:min-h-auto",
                                    quarterInRange
                                      ? "cursor-pointer"
                                      : "cursor-not-allowed opacity-40",
                                    activeQuarter === q
                                      ? "bg-[#0074C7]/10"
                                      : quarterInRange
                                      ? "hover:bg-muted"
                                      : ""
                                  )}
                                >
                                  {getQuarterName(q)}
                                  {!quarterInRange && (
                                    <span className="text-[8px] text-red-400 block">
                                      {isBeforeStartDate
                                        ? "Too early"
                                        : "Too late"}
                                    </span>
                                  )}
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
              {/* <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 dark:bg-blue-900/200 text-white">
                  <Calendar className="h-4 w-4" />
                </div> */}
              <button
                onClick={handleRefresh}
                disabled={isLoadingData}
                className="ml-2 px-3 py-1 text-sm bg-[#0074C7] text-white rounded hover:bg-[#081D40] disabled:opacity-50 flex items-center transition-all duration-300 ease-in-out transform hover:scale-105"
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

          {/* Key Metrics */}
          <div className="mb-8 grid grid-cols-3 gap-4">
            <div className="rounded-md bg-white p-4">
              <div className="mb-2 text-sm font-medium uppercase text-muted-foreground">
                Gross Profit
              </div>
              <div className="text-2xl font-semibold">
                {profitabilityData.grossProfit}
              </div>
            </div>
            <div className="rounded-md bg-white p-4">
              <div className="mb-2 text-sm font-medium uppercase text-muted-foreground">
                Operating Profit
              </div>
              <div className="text-2xl font-semibold">
                {profitabilityData.operatingProfit}
              </div>
            </div>
            <div className="rounded-md bg-white p-4">
              <div className="mb-2 text-sm font-medium uppercase text-muted-foreground">
                EBIT
              </div>
              <div className="text-2xl font-semibold">
                {profitabilityData.ebit}
              </div>
            </div>
          </div>

          {/* Breakeven Analysis */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 md:gap-6">
            {/* Chart Component */}
            <div className="lg:col-span-3">
              <div className="overflow-x-auto rounded-md border bg-white">
                <div className="min-w-[640px] md:min-w-max">
                  <ProfitabilityGraphBlockComponent
                    mode="standalone"
                    onHoveredPointChange={handleHoveredPointChange}
                    calculatedMetrics={calculatedMetrics}
                  />
                </div>
              </div>
            </div>

            {/* Metrics Component */}
            <div className="lg:col-span-1">
              <ProfitabilityMetrics
                hoveredPoint={hoveredPoint}
                profitabilityData={profitabilityData}
                calculatedMetrics={calculatedMetrics}
              />
            </div>
          </div>
        </div>
      )}

      {/* Mobile Modals */}
      <MobileControlsDrawer
        isOpen={isMobileControlsOpen}
        onClose={() => setIsMobileControlsOpen(false)}
        tableType="profitability"
        datePicker={
          <div className="relative date-picker-container">
            <div
              className="flex items-center rounded-md border bg-white px-3 py-2 text-sm cursor-pointer min-h-[44px]"
              onClick={() => setIsDatePickerOpen(!isDatePickerOpen)}
            >
              <span className="mr-2">Month</span>
              <span>of</span>
              <span className="ml-2 font-medium">
                {viewMode === "monthly"
                  ? `${getMonthName(month)} ${year}`
                  : `${getQuarterName(activeQuarter)} ${year}`}
              </span>
            </div>
            {isDatePickerOpen && (
              <div className="absolute top-full right-0 mt-1 bg-white border border-border rounded-md shadow-lg z-10 flex flex-col w-[320px] max-w-[calc(100vw-2rem)]">
                <div className="flex border-b border-border">
                  <button
                    className={cn(
                      "flex-1 py-2 text-xs min-h-[44px]",
                      viewMode === "monthly"
                        ? "bg-[#0074C7]/10 text-[#0074C7] font-medium"
                        : "hover:bg-muted"
                    )}
                    onClick={() => setViewMode("monthly", "profitability")}
                  >
                    Monthly View
                  </button>
                  <button
                    className={cn(
                      "flex-1 py-2 text-xs min-h-[44px]",
                      viewMode === "quarterly"
                        ? "bg-[#0074C7]/10 text-[#0074C7] font-medium"
                        : "hover:bg-muted"
                    )}
                    onClick={() => setViewMode("quarterly", "profitability")}
                  >
                    Quarterly View
                  </button>
                </div>
                <div className="flex">
                  <div className="w-[35%] border-r border-border max-h-64 overflow-y-auto py-1">
                    {availableYears.map((yearVal) => (
                      <div
                        key={yearVal}
                        onClick={() => handleYearChange(yearVal.toString())}
                        className={cn(
                          "py-2 px-3 cursor-pointer hover:bg-muted flex items-center text-xs min-h-[44px]",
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
                        {[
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
                        ].map((m) => {
                          const inRange = isMonthInRange(m.num, year);
                          const startMonthVal = startDate
                            ? parseDateString(startDate)?.month || "01"
                            : "01";
                          const startYearVal = startDate
                            ? parseDateString(startDate)?.year || "2000"
                            : "2000";
                          const endMonthVal = endDate
                            ? parseDateString(endDate)?.month || "12"
                            : "12";
                          const endYearVal = endDate
                            ? parseDateString(endDate)?.year || "2099"
                            : "2099";
                          const isBeforeStartDate =
                            (parseInt(year) === parseInt(startYearVal) &&
                              m.num < startMonthVal) ||
                            parseInt(year) < parseInt(startYearVal);
                          const isAfterEndDate =
                            (parseInt(year) === parseInt(endYearVal) &&
                              m.num > endMonthVal) ||
                            parseInt(year) > parseInt(endYearVal);
                          const monthInRange =
                            !isBeforeStartDate && !isAfterEndDate;

                          return (
                            <div
                              key={m.num}
                              onClick={() => {
                                if (monthInRange) {
                                  handleMonthChange(m.num);
                                  setIsDatePickerOpen(false);
                                }
                              }}
                              className={cn(
                                "py-2 text-center text-xs min-h-[44px]",
                                monthInRange
                                  ? "cursor-pointer"
                                  : "cursor-not-allowed opacity-40",
                                month === m.num
                                  ? "bg-[#0074C7]/10"
                                  : monthInRange
                                  ? "hover:bg-muted"
                                  : ""
                              )}
                            >
                              {m.name}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-1 p-1">
                        {[1, 2, 3, 4].map((q) => {
                          const startMonthVal = startDate
                            ? parseDateString(startDate)?.month || "01"
                            : "01";
                          const startYearVal = startDate
                            ? parseDateString(startDate)?.year || "2000"
                            : "2000";
                          const endMonthVal = endDate
                            ? parseDateString(endDate)?.month || "12"
                            : "12";
                          const endYearVal = endDate
                            ? parseDateString(endDate)?.year || "2099"
                            : "2099";
                          const getQuarterFromMonth = (month: string) => {
                            const monthNum = parseInt(month);
                            if (monthNum <= 3) return 1;
                            if (monthNum <= 6) return 2;
                            if (monthNum <= 9) return 3;
                            return 4;
                          };
                          const startQuarter =
                            getQuarterFromMonth(startMonthVal);
                          const endQuarter = getQuarterFromMonth(endMonthVal);
                          const isBeforeStartDate =
                            (parseInt(year) === parseInt(startYearVal) &&
                              q < startQuarter) ||
                            parseInt(year) < parseInt(startYearVal);
                          const isAfterEndDate =
                            (parseInt(year) === parseInt(endYearVal) &&
                              q > endQuarter) ||
                            parseInt(year) > parseInt(endYearVal);
                          const quarterInRange =
                            !isBeforeStartDate && !isAfterEndDate;

                          return (
                            <div
                              key={q}
                              onClick={() => {
                                if (quarterInRange) {
                                  handleQuarterChange(q as 1 | 2 | 3 | 4);
                                  setIsDatePickerOpen(false);
                                }
                              }}
                              className={cn(
                                "py-2 px-2 text-center text-xs rounded min-h-[44px]",
                                quarterInRange
                                  ? "cursor-pointer"
                                  : "cursor-not-allowed opacity-40",
                                activeQuarter === q
                                  ? "bg-[#0074C7]/10"
                                  : quarterInRange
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
}
