import React, { useEffect, useState, useCallback } from "react";
import { createClient } from "@/utils/supabase/client";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, ChevronUp, Loader2, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import {
  useAnalysisFilter,
  type AnalysisFilter,
} from "../board/contexts/AnalysisFilterContext";
import DataFiltersDropdown from "../board/components/DataFiltersDropdown";
import {
  calculateTotalIncomeBalance,
  getAllIncomeEntries,
  getCOGSEntries,
  calculateTotalCOGSBalance,
  getExpenseEntries,
  calculateTotalExpenseBalance,
  getAccountsReceivableEntries,
  calculateTotalAccountsReceivableBalance,
  calculateAccountsReceivableChange,
  calculateOtherCurrentAssetChange,
  calculateAccountsPayableChange,
  calculateCreditCardChange,
  calculateDeferredRevenueChange,
  calculateOtherCurrentLiabilitiesChange,
  calculateBankAccountChange,
  calculateTotalCOGSDepreciationBalance,
  calculateTotalGeneralDepreciationBalance,
  calculateTotalAmortizationBalance,
  calculateUnbilledReceivableChange,
  calculateInventoryChange,
  calculateWorkInProgressChange,
  calculateTaxLiabilityChange,
  calculateFixedAssetsChange,
  calculateIntangibleAssetsChange,
  calculateOtherIncomeChange,
  calculateOtherNonCurrentAssetsChange,
  calculateShortTermDebtChange,
  calculateLongTermDebtChange,
  calculateEquityChange,
} from "../utils/cashFlowUtils";
import CashMovementsSummary from "./cash-flow-table";
import { MobileControlsDrawer } from "./mobile-controls-drawer";
import { FilterOptionsModal } from "./filter-options-modal";

// Helper function to get quarter months
function getQuarterMonths(quarter: number): string[] {
  const quarterToMonths = {
    1: ["01", "02", "03"], // Q1: Jan, Feb, Mar
    2: ["04", "05", "06"], // Q2: Apr, May, Jun
    3: ["07", "08", "09"], // Q3: Jul, Aug, Sep
    4: ["10", "11", "12"], // Q4: Oct, Nov, Dec
  };
  return quarterToMonths[quarter as 1 | 2 | 3 | 4] || [];
}

// Function to aggregate data for a single quarter
function aggregateQuarterData(quarterData: any[][]): any[] {
  if (!quarterData.length) return [];

  const hasAnyData = quarterData.some(
    (monthData) => Array.isArray(monthData) && monthData.length > 0
  );
  if (!hasAnyData) return [];

  const aggregatedData: any[] = [];
  const itemMap: Record<string, any> = {};

  // Process each month's data
  quarterData.forEach((monthData) => {
    if (!Array.isArray(monthData)) return;

    monthData.forEach((item) => {
      if (!item || typeof item !== "object") return;

      // Create unique key based on account properties
      const key = `${item.statement || ""}_${item.account_type || ""}_${
        item.account_name || ""
      }_${item.account_id || ""}_${item.class_name || ""}_${
        item.department_name || ""
      }_${item.location_name || ""}_${item.subsidiary_name || ""}`;

      if (!itemMap[key]) {
        // First occurrence: clone the item
        itemMap[key] = { ...item };
      } else {
        // Subsequent occurrences: sum the balance
        if (typeof item.balance === "number") {
          itemMap[key].balance = (itemMap[key].balance || 0) + item.balance;
        }
      }
    });
  });

  return Object.values(itemMap);
}

const CashFlowOverall = () => {
  const { selectedInstance } = useNetSuiteInstance();
  const { filters } = useAnalysisFilter();
  // Add date selector states
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const [month, setMonth] = useState("01");
  const [year, setYear] = useState(currentYear.toString());
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"monthly" | "quarterly">("monthly");
  const [activeQuarter, setActiveQuarter] = useState<1 | 2 | 3 | 4>(1);
  const [startDate, setStartDate] = useState<string | null>(null);
  const [endDate, setEndDate] = useState<string | null>(null);
  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [hasUserSelectedMonth, setHasUserSelectedMonth] = useState(false);
  const [isMobileControlsOpen, setIsMobileControlsOpen] = useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  // Existing states
  const [allFinancialData, setAllFinancialData] = useState<Record<string, any>>(
    {}
  );
  const [aggregatedFinancialData, setAggregatedFinancialData] = useState<
    Record<string, any>
  >({});
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);
  const [userId, setUserId] = useState("");
  const [cashMovementsData, setCashMovementsData] = useState<{
    openingBalance: { date: string; value: number };
    closingBalance: { date: string; value: number };
    items: any[];
  }>({
    openingBalance: {
      date: "",
      value: 0,
    },
    closingBalance: {
      date: "",
      value: 0,
    },
    items: [
      {
        name: "Revenue",
        value: 0,
        type: "positive",
        icon: "positive",
      },
      {
        name: "Cost of Goods Sold",
        value: -327364,
        type: "negative",
        icon: "negative",
      },
      {
        name: "Operating Expenses",
        value: -492075,
        type: "negative",
        icon: "negative",
      },
      {
        name: "COGS Depreciation",
        value: 0,
        type: "positive",
        icon: "positive",
      },
      {
        name: "General Depreciation",
        value: 0,
        type: "positive",
        icon: "positive",
      },
      {
        name: "Amortization",
        value: 0,
        type: "positive",
        icon: "positive",
      },
      {
        name: "Accounts Receivable",
        value: 0,
        type: "positive",
        icon: "positive",
      },
      {
        name: "Unbilled Receivable",
        value: 0,
        type: "positive",
        icon: "positive",
      },
      {
        name: "Inventory",
        value: 0,
        type: "positive",
        icon: "positive",
      },
      {
        name: "Work in Progress",
        value: 0,
        type: "positive",
        icon: "positive",
      },
      {
        name: "Other Current Assets",
        value: 0,
        type: "positive",
        icon: "positive",
      },
      {
        name: "Accounts Payable",
        value: 0,
        type: "positive",
        icon: "positive",
      },
      {
        name: "Credit Card Liabilities",
        value: 0,
        type: "positive",
        icon: "positive",
      },
      {
        name: "Tax Liability",
        value: 0,
        type: "positive",
        icon: "positive",
      },
      {
        name: "Deferred Revenue",
        value: 0,
        type: "positive",
        icon: "positive",
      },
      {
        name: "Other Current Liabilities",
        value: 0,
        type: "positive",
        icon: "positive",
      },
      {
        name: "Fixed Assets",
        value: 0,
        type: "negative",
        icon: "negative",
      },
      {
        name: "Intangible Assets",
        value: 0,
        type: "negative",
        icon: "negative",
      },
      {
        name: "Included in Other Income",
        value: 0,
        type: "positive",
        icon: "positive",
      },
      {
        name: "Other Non-Current Assets",
        value: 0,
        type: "negative",
        icon: "negative",
      },
      {
        name: "Short Term Debt",
        value: 0,
        type: "negative",
        icon: "negative",
      },
      {
        name: "Long Term Debt",
        value: 0,
        type: "negative",
        icon: "negative",
      },
      {
        name: "Dividends",
        value: 0,
        type: "negative",
        icon: "negative",
      },
    ],
  });

  // Add a key that changes when the data context changes
  const dataKey = `${month}-${year}-${viewMode}-${activeQuarter}`;

  // Get current month/year based on view mode
  const getCurrentMonthYear = useCallback(() => {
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
        previousMonth: {
          month: quarterMonths[activeQuarter as 1 | 2 | 3 | 4],
          year: parseInt(year) - 1,
        },
      };
    }

    // Handle year transition for monthly view
    let prevMonth = parseInt(month) - 1;
    let prevYear = parseInt(year);

    if (prevMonth === 0) {
      prevMonth = 12;
      prevYear -= 1;
    }

    return {
      month,
      year,
      previousMonth: {
        month: prevMonth.toString().padStart(2, "0"),
        year: prevYear,
      },
    };
  }, [month, year, viewMode, activeQuarter]);

  // Get the month-year key in the format stored in Supabase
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

  // Add helper functions for date handling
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

  // Apply filters to financial data
  const applyFilters = useCallback(
    (data: any[]) => {
      if (!data) return data;

      const activeFilters = Object.values(filters).filter(
        (filter) => filter.selectedValues && filter.selectedValues.length > 0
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
                  item.accountsearchdisplaynamecopy === filterValue.name ||
                  item.account_name === filterValue.name
              );
            case "classes":
              return filter.selectedValues.some(
                (filterValue) =>
                  item.class_name === filterValue.name ||
                  item.class === filterValue.id ||
                  item.class_id === filterValue.id
              );
            case "departments":
              return filter.selectedValues.some(
                (filterValue) =>
                  item.department_name === filterValue.name ||
                  item.department === filterValue.id ||
                  item.department_id === filterValue.id
              );
            case "locations":
              return filter.selectedValues.some(
                (filterValue) =>
                  item.location_name === filterValue.name ||
                  item.location === filterValue.id ||
                  item.location_id === filterValue.id
              );
            case "subsidiaries":
              return filter.selectedValues.some(
                (filterValue) =>
                  item.subsidiary_name === filterValue.name ||
                  item.subsidiary === filterValue.id ||
                  item.subsidiary_id === filterValue.id
              );
            default:
              return true;
          }
        });
      });
    },
    [filters]
  );

  const generateAvailableYears = useCallback(() => {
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
  }, [startDate, endDate, currentYear]);

  const isMonthInRange = useCallback(
    (monthNum: string, yearVal: string) => {
      if (!startDate || !endDate) return true;

      const start = parseDateString(startDate);
      const end = parseDateString(endDate);

      if (!start || !end) return true;

      const startYear = parseInt(start.year);
      const endYear = parseInt(end.year);
      const monthYear = parseInt(yearVal);

      if (monthYear < startYear || monthYear > endYear) return false;

      if (monthYear === startYear) {
        return monthNum >= start.month;
      }

      if (monthYear === endYear) {
        return monthNum <= end.month;
      }

      return true;
    },
    [startDate, endDate]
  );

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

  const getQuarterName = (quarter: number) => {
    const quarters = {
      1: "Q1 (Jan-Mar)",
      2: "Q2 (Apr-Jun)",
      3: "Q3 (Jul-Sep)",
      4: "Q4 (Oct-Dec)",
    };
    return quarters[quarter as 1 | 2 | 3 | 4];
  };

  const isQuarterInRange = useCallback(
    (quarter: number, yearVal: string) => {
      if (!startDate || !endDate) return true;

      const start = parseDateString(startDate);
      const end = parseDateString(endDate);

      if (!start || !end) return true;

      const startYear = parseInt(start.year);
      const endYear = parseInt(end.year);
      const currentYear = parseInt(yearVal);

      if (currentYear < startYear || currentYear > endYear) return false;

      const getQuarterFromMonth = (month: string) => {
        const monthNum = parseInt(month);
        if (monthNum <= 3) return 1;
        if (monthNum <= 6) return 2;
        if (monthNum <= 9) return 3;
        return 4;
      };

      const startQuarter = getQuarterFromMonth(start.month);
      const endQuarter = getQuarterFromMonth(end.month);

      if (currentYear === startYear && quarter < startQuarter) {
        return false;
      }

      if (currentYear === endYear && quarter > endQuarter) {
        return false;
      }

      return true;
    },
    [startDate, endDate]
  );

  // Add handlers for date selection
  const handleMonthChange = (value: string) => {
    setMonth(value);
    setHasUserSelectedMonth(true);
  };

  const handleYearChange = (value: string) => {
    setYear(value);
    setHasUserSelectedMonth(true);
  };

  const handleQuarterChange = (quarter: 1 | 2 | 3 | 4) => {
    setActiveQuarter(quarter);
    const quarterMonths = {
      1: "01",
      2: "04",
      3: "07",
      4: "10",
    };
    setMonth(quarterMonths[quarter]);
    setHasUserSelectedMonth(true);
  };

  // Helper function to get quarter from month
  const getQuarterFromMonth = (monthNum: string): 1 | 2 | 3 | 4 => {
    const month = parseInt(monthNum);
    if (month >= 1 && month <= 3) return 1;
    if (month >= 4 && month <= 6) return 2;
    if (month >= 7 && month <= 9) return 3;
    return 4;
  };

  // Handler for view mode changes with automatic synchronization
  const handleViewModeChange = (newViewMode: "monthly" | "quarterly") => {
    if (newViewMode === "quarterly") {
      // Switching to quarterly: set the quarter based on current month
      const quarter = getQuarterFromMonth(month);
      setActiveQuarter(quarter);
      setViewMode("quarterly");
    } else {
      // Switching to monthly: set the month to first month of current quarter
      const quarterMonths = {
        1: "01",
        2: "04",
        3: "07",
        4: "10",
      };
      setMonth(quarterMonths[activeQuarter]);
      setViewMode("monthly");
    }
  };

  // Update available years when date range changes
  useEffect(() => {
    setAvailableYears(generateAvailableYears());
  }, [startDate, endDate, generateAvailableYears]);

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

  // Filter financial data for current month/quarter
  const filterFinancialData = useCallback(() => {
    setIsLoadingData(true);

    try {
      let monthYearKey: string;
      let previousPeriodKey: string;

      if (viewMode === "quarterly") {
        // Use quarterly keys like "Q1-2024"
        monthYearKey = `Q${activeQuarter}-${year}`;

        // Previous quarter
        let prevQuarter = activeQuarter - 1;
        let prevYear = parseInt(year);
        if (prevQuarter === 0) {
          prevQuarter = 4;
          prevYear -= 1;
        }
        previousPeriodKey = `Q${prevQuarter}-${prevYear}`;
      } else {
        // Use monthly keys
        const {
          month: currentMonth,
          year: currentYear,
          previousMonth,
        } = getCurrentMonthYear();
        monthYearKey = getMonthYearKey(currentMonth, currentYear);
        previousPeriodKey = getMonthYearKey(
          previousMonth.month,
          previousMonth.year.toString()
        );
      }

      console.log(`Cash Flow Overall - Processing period: ${monthYearKey}`);
      console.log(`Looking for previous period data: ${previousPeriodKey}`);

      // Get data from aggregated data
      const currentData = aggregatedFinancialData[monthYearKey];
      let previousData = aggregatedFinancialData[previousPeriodKey] || {};

      // Check if we have data for this period
      if (currentData) {
        // For quarterly view, try previous quarters if no data
        if (
          viewMode === "quarterly" &&
          (!previousData || Object.keys(previousData).length === 0)
        ) {
          console.log(
            "No previous quarter data found, trying previous quarters..."
          );

          // Try up to 2 quarters back
          for (let i = 2; i <= 3; i++) {
            let testQuarter = activeQuarter - i;
            let testYear = parseInt(year);

            while (testQuarter <= 0) {
              testQuarter += 4;
              testYear -= 1;
            }

            const testKey = `Q${testQuarter}-${testYear}`;
            console.log(`Trying fallback quarter: ${testKey}`);
            previousData = aggregatedFinancialData[testKey] || {};

            if (previousData && Object.keys(previousData).length > 0) {
              console.log(`Found data in fallback quarter: ${testKey}`);
              break;
            }
          }
        }

        // For monthly view, keep existing fallback logic
        if (
          viewMode === "monthly" &&
          (!previousData || Object.keys(previousData).length === 0)
        ) {
          console.log(
            "No previous month data found, attempting smart fallback..."
          );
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

          // Try up to 3 months back
          for (let i = 2; i <= 4; i++) {
            let testYear = parseInt(year);
            let testMonth = parseInt(month) - i;

            if (testMonth <= 0) {
              testMonth += 12;
              testYear -= 1;
            }

            const testKey = `${monthNames[testMonth - 1]}-${testYear}`;
            console.log(`Trying fallback month: ${testKey}`);
            previousData = allFinancialData[testKey] || {};

            if (previousData && Object.keys(previousData).length > 0) {
              console.log(`Found data in fallback month: ${testKey}`);
              break;
            }
          }
        }

        console.log(
          `Previous period data found: ${
            Object.keys(previousData).length
          } entries for key: ${previousPeriodKey}`
        );

        const filterAccounts = (data: any) => {
          return Array.isArray(data)
            ? data.filter(
                (item) =>
                  item !== null &&
                  item !== undefined &&
                  typeof item === "object" &&
                  "account_type" in item
              )
            : Object.values(data || {}).filter(
                (item) =>
                  item !== null &&
                  item !== undefined &&
                  typeof item === "object" &&
                  "account_type" in item
              );
        };
        // Ensure both are arrays
        const currentDataArr = filterAccounts(
          Array.isArray(currentData)
            ? currentData.filter((item) => item !== null && item !== undefined)
            : Object.values(currentData || {}).filter(
                (item) => item !== null && item !== undefined
              )
        );

        const previousDataArr = filterAccounts(
          Array.isArray(previousData)
            ? previousData.filter((item) => item !== null && item !== undefined)
            : Object.values(previousData || {}).filter(
                (item) => item !== null && item !== undefined
              )
        );

        // Apply filters to both current and previous data
        const filteredCurrentData = applyFilters(currentDataArr);
        const filteredPreviousData = applyFilters(previousDataArr);

        // Debug logging for filtering
        console.log("🔍 Cash Flow Filtering Debug:", {
          originalCurrentDataLength: currentDataArr.length,
          originalPreviousDataLength: previousDataArr.length,
          filteredCurrentDataLength: filteredCurrentData.length,
          filteredPreviousDataLength: filteredPreviousData.length,
          activeFilters: Object.values(filters).filter(
            (f) => f.selectedValues.length > 0
          ),
          filtersObject: filters,
        });

        // Calculate bank account change between periods
        console.log("filteredPreviousData", filteredPreviousData);
        console.log("filteredCurrentData", filteredCurrentData);
        const bankAccountChange = calculateBankAccountChange(
          filteredPreviousData,
          filteredCurrentData
        );

        // Log the current month's bank account total
        console.log(
          "Current Month Bank Total:",
          bankAccountChange.currentMonthTotal
        );
        console.log(
          "Previous Month Bank Total:",
          bankAccountChange.previousMonthTotal
        );

        // Update cashMovementsData with new values
        setCashMovementsData((prev) => ({
          ...prev,
          openingBalance: {
            date: previousPeriodKey,
            value: bankAccountChange.previousMonthTotal,
          },
          closingBalance: {
            date: monthYearKey,
            value: 0,
          },
          items: prev.items.map((item) => {
            if (item.name === "Revenue") {
              const totalBalance =
                calculateTotalIncomeBalance(filteredCurrentData);
              return {
                ...item,
                value: Math.abs(totalBalance),
                type: "positive",
                icon: "positive",
              };
            }
            if (item.name === "Cost of Goods Sold") {
              const totalCOGS = calculateTotalCOGSBalance(filteredCurrentData);
              return {
                ...item,
                value: -totalCOGS,
                type: totalCOGS <= 0 ? "positive" : "negative",
                icon: totalCOGS <= 0 ? "positive" : "negative",
              };
            }
            if (item.name === "Operating Expenses") {
              const totalExpenses =
                calculateTotalExpenseBalance(filteredCurrentData);
              return {
                ...item,
                value: -totalExpenses,
                type: totalExpenses <= 0 ? "positive" : "negative",
                icon: totalExpenses <= 0 ? "positive" : "negative",
              };
            }
            if (item.name === "COGS Depreciation") {
              const cogsDepreciation =
                calculateTotalCOGSDepreciationBalance(filteredCurrentData);
              return {
                ...item,
                value: cogsDepreciation,
                type: cogsDepreciation >= 0 ? "positive" : "negative",
                icon: cogsDepreciation >= 0 ? "positive" : "negative",
              };
            }
            if (item.name === "General Depreciation") {
              const generalDepreciation =
                calculateTotalGeneralDepreciationBalance(filteredCurrentData);
              return {
                ...item,
                value: generalDepreciation,
                type: generalDepreciation >= 0 ? "positive" : "negative",
                icon: generalDepreciation >= 0 ? "positive" : "negative",
              };
            }
            if (item.name === "Amortization") {
              const amortization =
                calculateTotalAmortizationBalance(filteredCurrentData);
              return {
                ...item,
                value: amortization,
                type: amortization >= 0 ? "positive" : "negative",
                icon: amortization >= 0 ? "positive" : "negative",
              };
            }
            if (item.name === "Accounts Receivable") {
              const arChange = calculateAccountsReceivableChange(
                filteredPreviousData,
                filteredCurrentData
              );
              return {
                ...item,
                value: arChange.value,
                type: arChange.type,
                icon: arChange.icon,
              };
            }
            if (item.name === "Unbilled Receivable") {
              const unbilledReceivableChange =
                calculateUnbilledReceivableChange(
                  filteredPreviousData,
                  filteredCurrentData
                );
              return {
                ...item,
                value: unbilledReceivableChange.value,
                type: unbilledReceivableChange.type,
                icon: unbilledReceivableChange.icon,
              };
            }
            if (item.name === "Inventory") {
              const inventoryChange = calculateInventoryChange(
                filteredPreviousData,
                filteredCurrentData
              );
              return {
                ...item,
                value: inventoryChange.value,
                type: inventoryChange.type,
                icon: inventoryChange.icon,
              };
            }
            if (item.name === "Work in Progress") {
              const workInProgressChange = calculateWorkInProgressChange(
                filteredPreviousData,
                filteredCurrentData
              );
              return {
                ...item,
                value: workInProgressChange.value,
                type: workInProgressChange.type,
                icon: workInProgressChange.icon,
              };
            }
            if (item.name === "Other Current Assets") {
              const assetChange = calculateOtherCurrentAssetChange(
                filteredPreviousData,
                filteredCurrentData
              );
              return {
                ...item,
                value: assetChange.value,
                type: assetChange.type,
                icon: assetChange.icon,
              };
            }
            if (item.name === "Accounts Payable") {
              const apChange = calculateAccountsPayableChange(
                filteredCurrentData,
                filteredPreviousData
              );
              return {
                ...item,
                value: apChange.value,
                type: apChange.type,
                icon: apChange.icon,
              };
            }
            if (item.name === "Credit Card Liabilities") {
              const ccChange = calculateCreditCardChange(
                filteredCurrentData,
                filteredPreviousData
              );
              return {
                ...item,
                value: ccChange.value,
                type: ccChange.type,
                icon: ccChange.icon,
              };
            }
            if (item.name === "Tax Liability") {
              const taxLiabilityChange = calculateTaxLiabilityChange(
                filteredPreviousData,
                filteredCurrentData
              );
              return {
                ...item,
                value: taxLiabilityChange.value,
                type: taxLiabilityChange.type,
                icon: taxLiabilityChange.icon,
              };
            }
            if (item.name === "Deferred Revenue") {
              const drChange = calculateDeferredRevenueChange(
                filteredCurrentData,
                filteredPreviousData
              );
              return {
                ...item,
                value: drChange.value,
                type: drChange.type,
                icon: drChange.icon,
              };
            }
            if (item.name === "Other Current Liabilities") {
              const liabChange = calculateOtherCurrentLiabilitiesChange(
                filteredCurrentData,
                filteredPreviousData
              );
              return {
                ...item,
                value: liabChange.value,
                type: liabChange.type,
                icon: liabChange.icon,
              };
            }
            if (item.name === "Fixed Assets") {
              const fixedAssetsChange = calculateFixedAssetsChange(
                filteredPreviousData,
                filteredCurrentData
              );
              return {
                ...item,
                value: fixedAssetsChange.value,
                type: fixedAssetsChange.type,
                icon: fixedAssetsChange.icon,
              };
            }
            if (item.name === "Intangible Assets") {
              const intangibleAssetsChange = calculateIntangibleAssetsChange(
                filteredPreviousData,
                filteredCurrentData
              );
              return {
                ...item,
                value: intangibleAssetsChange.value,
                type: intangibleAssetsChange.type,
                icon: intangibleAssetsChange.icon,
              };
            }
            if (item.name === "Other Non-Current Assets") {
              const otherNonCurrentAssetsChange =
                calculateOtherNonCurrentAssetsChange(
                  filteredPreviousData,
                  filteredCurrentData
                );
              return {
                ...item,
                value: otherNonCurrentAssetsChange.value,
                type: otherNonCurrentAssetsChange.type,
                icon: otherNonCurrentAssetsChange.icon,
              };
            }
            if (item.name === "Short Term Debt") {
              const shortTermDebtChange = calculateShortTermDebtChange(
                filteredPreviousData,
                filteredCurrentData
              );
              return {
                ...item,
                value: shortTermDebtChange.value,
                type: shortTermDebtChange.type,
                icon: shortTermDebtChange.icon,
              };
            }
            if (item.name === "Long Term Debt") {
              const longTermDebtChange = calculateLongTermDebtChange(
                filteredPreviousData,
                filteredCurrentData
              );
              return {
                ...item,
                value: longTermDebtChange.value,
                type: longTermDebtChange.type,
                icon: longTermDebtChange.icon,
              };
            }
            if (item.name === "Dividends") {
              const equityChange = calculateEquityChange(
                filteredPreviousData,
                filteredCurrentData
              );
              return {
                ...item,
                value: equityChange.value,
                type: equityChange.type,
                icon: equityChange.icon,
              };
            }
            if (item.name === "Included in Other Income") {
              const otherIncomeChange = calculateOtherIncomeChange(
                filteredPreviousData,
                filteredCurrentData
              );
              return {
                ...item,
                value: otherIncomeChange.value,
                type: otherIncomeChange.type,
                icon: otherIncomeChange.icon,
              };
            }
            if (item.name === "Change in Taxes") {
              // Do nothing for now, keep the static value
              return item;
            }
            return item;
          }),
        }));
      } else {
        // No data available for this month/year
        setCashMovementsData((prev) => ({
          ...prev,
          openingBalance: {
            date: monthYearKey,
            value: 0,
          },
          closingBalance: {
            date: monthYearKey,
            value: 0,
          },
          items: prev.items.map((item) => ({
            ...item,
            value: 0,
          })),
        }));
      }

      setDataError(null);
    } catch (error) {
      console.error("Error filtering financial data:", error);
      setDataError("Failed to process financial data for the selected period");
    } finally {
      setIsLoadingData(false);
    }
  }, [
    allFinancialData,
    aggregatedFinancialData,
    getCurrentMonthYear,
    getMonthYearKey,
    applyFilters,
    filters,
    viewMode,
    activeQuarter,
    year,
  ]);

  // Filter data when month, year, viewMode, or filters change
  useEffect(() => {
    if (Object.keys(aggregatedFinancialData).length > 0) {
      filterFinancialData();
    }
  }, [
    month,
    year,
    viewMode,
    activeQuarter,
    allFinancialData,
    aggregatedFinancialData,
    filterFinancialData,
    filters,
  ]);

  useEffect(() => {
    const fetchUserAndFinancialData = async () => {
      setIsLoadingData(true);
      try {
        const supabase = createClient();
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData.session) {
          const currentUserId = sessionData.session.user.id;
          setUserId(currentUserId);
          try {
            const response = await fetch(
              `/api/financial-data?userId=${currentUserId}&instanceId=${selectedInstance?.id}`
            );
            const userData = await response.json();
            console.log("userData", userData);
            if (userData.success && userData.data) {
              if (userData.data.start_date && userData.data.end_date) {
                setStartDate(userData.data.start_date);
                setEndDate(userData.data.end_date);

                if (!hasUserSelectedMonth) {
                  // Use end date (most recent month) as default with fallback to start date
                  const end = parseDateString(userData.data.end_date);
                  const start = parseDateString(userData.data.start_date);

                  if (end) {
                    setMonth(end.month);
                    setYear(end.year);
                  } else if (start) {
                    setMonth(start.month);
                    setYear(start.year);
                  }
                }
              }
              if (userData.data.financial_data) {
                setAllFinancialData(userData.data.financial_data);

                // Aggregate quarterly data
                const monthlyData = userData.data.financial_data;
                const aggregated = { ...monthlyData };

                // Process each year
                const years = new Set<string>();
                Object.keys(monthlyData).forEach((key) => {
                  const year = key.split("-")[1];
                  if (year) years.add(year);
                });

                years.forEach((year) => {
                  // Process each quarter
                  for (let quarter = 1; quarter <= 4; quarter++) {
                    const quarterKey = `Q${quarter}-${year}`;
                    const quarterMonths = getQuarterMonths(quarter);
                    const quarterData: any[][] = [];

                    // Collect data for each month in the quarter
                    quarterMonths.forEach((month) => {
                      const monthYearKey = getMonthYearKey(month, year);
                      const monthData = monthlyData[monthYearKey] || [];
                      quarterData.push(monthData);
                    });

                    // Aggregate the quarter data
                    const aggregatedQuarterData =
                      aggregateQuarterData(quarterData);
                    if (aggregatedQuarterData.length > 0) {
                      aggregated[quarterKey] = aggregatedQuarterData;
                    }
                  }
                });

                setAggregatedFinancialData(aggregated);
              }
              setDataError(null);
            } else {
              setDataError("No financial data available");
            }
          } catch (error) {
            console.error("Error fetching financial data:", error);
            setDataError("Failed to load financial data");
          }
        } else {
          setDataError("Authentication required");
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
        setDataError("Failed to authenticate user");
      } finally {
        setIsLoadingData(false);
      }
    };
    if (selectedInstance) {
      fetchUserAndFinancialData();
    }
  }, [
    selectedInstance,
    getCurrentMonthYear,
    getMonthYearKey,
    hasUserSelectedMonth,
  ]);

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

          // Update date settings based on user data
          if (userData.data.start_date && userData.data.end_date) {
            setStartDate(userData.data.start_date);
            setEndDate(userData.data.end_date);

            // Initialize with a valid month/year from the range
            const start = parseDateString(userData.data.start_date);
            if (start) {
              setMonth(start.month);
              setYear(start.year);
            }
          }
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

  // In renderMonthOptions, show the first month but make it disabled instead of hiding it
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
    const startMonth = startDate
      ? parseDateString(startDate)?.month || "01"
      : "01";
    const endMonth = endDate ? parseDateString(endDate)?.month || "12" : "12";

    return months.map((m) => {
      // Check if the month is within the date range
      const inRange = isMonthInRange(m.num, year);

      // Check if month is the start month (for cash flow needs previous month data)
      const isStartMonth = currentYearNum === startYear && m.num === startMonth;

      // Check if month is after end date
      const isAfterEndDate =
        (currentYearNum === endYear && m.num > endMonth) ||
        currentYearNum > endYear;

      // For cash flow we always need previous month data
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

      // Disable if month is out of range, after end date, or has no previous data
      const isDisabled = !inRange || isAfterEndDate || !hasPreviousMonth;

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
            "py-2 md:py-1.5 text-center text-xs min-h-[44px] md:min-h-auto",
            !isDisabled ? "cursor-pointer" : "cursor-not-allowed opacity-40",
            month === m.num
              ? "bg-[#0074C7]/10"
              : !isDisabled
              ? "hover:bg-muted"
              : ""
          )}
        >
          {m.name}
        </div>
      );
    });
  };

  return (
    <div className="relative min-h-[200px]">
      {/* Add date selector UI */}
      <div className="mb-6 flex justify-between items-center">
        <h1 className="text-xl md:text-3xl font-medium text-foreground">
          Cash Flow Statement
        </h1>
        <div className="hidden md:flex items-center gap-2 ml-auto">
          {/* Data Filters Dropdown */}
          <DataFiltersDropdown tableType="cashFlow" />
          <div
            className={cn(
              "relative date-picker-container mr-6 hidden md:block",
              isLoadingData && "opacity-50 pointer-events-none"
            )}
          >
            <div
              className="text-center mb-1 cursor-pointer"
              onClick={() =>
                !isLoadingData && setIsDatePickerOpen(!isDatePickerOpen)
              }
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
              <div className="absolute left-0 top-0 w-1 h-full bg-[#0074C7] rounded-l-sm"></div>

              <button
                className="py-1.5 px-4 flex items-center gap-2 border border-border rounded-md w-full justify-between"
                onClick={() =>
                  !isLoadingData && setIsDatePickerOpen(!isDatePickerOpen)
                }
                disabled={isLoadingData}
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

              {isDatePickerOpen && !isLoadingData && (
                <div className="absolute top-full left-0 mt-1 bg-white border border-border rounded-md shadow-lg z-10 flex flex-col min-w-[320px] md:min-w-[320px] max-w-[calc(100vw-2rem)] p-4">
                  <div className="flex border-b border-border">
                    <button
                      className={cn(
                        "flex-1 py-2 md:py-1.5 text-xs min-h-[44px] md:min-h-auto",
                        viewMode === "monthly"
                          ? "bg-[#0074C7]/10 text-[#0074C7] font-medium"
                          : "hover:bg-muted"
                      )}
                      onClick={() => handleViewModeChange("monthly")}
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
                      onClick={() => handleViewModeChange("quarterly")}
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

                    <div className="w-[65%] py-1">
                      {viewMode === "monthly" ? (
                        <div className="grid grid-cols-3 gap-0.5">
                          {renderMonthOptions()}
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-0.5">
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
                                  "py-2 px-2 text-center text-xs rounded min-h-[44px] md:min-h-auto",
                                  inRange
                                    ? "cursor-pointer"
                                    : "cursor-not-allowed opacity-40",
                                  activeQuarter === q
                                    ? "bg-[#0074C7]/10 text-[#0074C7] font-medium"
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
                  className="animate-spin -ml-1 mr-2 h-3 w-3 "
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

      {/* Loading State */}
      {isLoadingData ? (
        <div className="min-h-[400px] flex items-center justify-center bg-background/95 backdrop-blur-sm">
          <div className="flex flex-col items-center space-y-4">
            {/* Circular Loading Spinner */}
            <div className="relative">
              <div className="w-12 h-12 border-4 border-muted rounded-full"></div>
              <div className="absolute top-0 left-0 w-12 h-12 border-4 border-[#0074C7] border-t-transparent rounded-full animate-spin"></div>
            </div>

            {/* Loading Text */}
            <div className="text-center space-y-2">
              <h3 className="text-lg font-medium text-foreground">
                Processing Cash Flow Data
              </h3>
              <p className="text-sm text-muted-foreground">
                Applying filters and calculating metrics...
              </p>
            </div>

            {/* Progress Dots */}
            <div className="flex space-x-1">
              <div
                className="w-2 h-2 bg-[#0074C7] rounded-full animate-bounce"
                style={{ animationDelay: "0ms" }}
              ></div>
              <div
                className="w-2 h-2 bg-[#0074C7] rounded-full animate-bounce"
                style={{ animationDelay: "150ms" }}
              ></div>
              <div
                className="w-2 h-2 bg-[#0074C7] rounded-full animate-bounce"
                style={{ animationDelay: "300ms" }}
              ></div>
            </div>
          </div>
        </div>
      ) : dataError ? (
        <div className="min-h-[400px] flex items-center justify-center">
          <div className="text-center space-y-4">
            <div className="w-16 h-16 mx-auto bg-destructive/10 rounded-full flex items-center justify-center">
              <svg
                className="w-8 h-8 text-destructive"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">
                Error Loading Data
              </h3>
              <p className="text-sm text-muted-foreground mt-1">{dataError}</p>
            </div>
            <button
              onClick={handleRefresh}
              className="px-4 py-2 bg-[#0074C7] text-white text-sm rounded-md hover:bg-[#081D40] transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-md border bg-white">
            <div className="min-w-[640px] md:min-w-max">
              <CashMovementsSummary
                openingBalance={cashMovementsData.openingBalance}
                closingBalance={cashMovementsData.closingBalance}
                items={cashMovementsData.items}
              />
            </div>
          </div>
        </>
      )}
      {/* Mobile Modals */}
      <MobileControlsDrawer
        isOpen={isMobileControlsOpen}
        onClose={() => setIsMobileControlsOpen(false)}
        tableType="cashFlow"
        datePicker={
          <div className="relative date-picker-container">
            <div className="flex relative">
              <div className="absolute left-0 top-0 w-1 h-full bg-[#0074C7] rounded-l-sm"></div>
              <button
                className="py-2 md:py-1.5 px-4 flex items-center gap-2 border border-border rounded-md w-full justify-between min-h-[44px] md:min-h-auto"
                onClick={() =>
                  !isLoadingData && setIsDatePickerOpen(!isDatePickerOpen)
                }
                disabled={isLoadingData}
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
              {isDatePickerOpen && !isLoadingData && (
                <div className="absolute top-full left-0 mt-1 bg-white border border-border rounded-md shadow-lg z-10 flex flex-col min-w-[320px] md:min-w-[320px] max-w-[calc(100vw-2rem)] p-4">
                  <div className="flex border-b border-border">
                    <button
                      className={cn(
                        "flex-1 py-2 md:py-1.5 text-xs min-h-[44px] md:min-h-auto",
                        viewMode === "monthly"
                          ? "bg-[#0074C7]/10 text-[#0074C7] font-medium"
                          : "hover:bg-muted"
                      )}
                      onClick={() => handleViewModeChange("monthly")}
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
                      onClick={() => handleViewModeChange("quarterly")}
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
                    <div className="w-[65%] py-1">
                      {viewMode === "monthly" ? (
                        <div className="grid grid-cols-3 gap-0.5">
                          {renderMonthOptions()}
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-0.5">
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
                                  "py-2 px-2 text-center text-xs rounded min-h-[44px] md:min-h-auto",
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

export default CashFlowOverall;
