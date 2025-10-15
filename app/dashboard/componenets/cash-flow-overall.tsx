import React, { useEffect, useState, useCallback } from "react";
import { createClient } from "@/utils/supabase/client";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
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

const CashFlowOverall = () => {
  const { selectedInstance } = useNetSuiteInstance();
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

  // Existing states
  const [allFinancialData, setAllFinancialData] = useState<Record<string, any>>(
    {}
  );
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
      const {
        month: currentMonth,
        year: currentYear,
        previousMonth,
      } = getCurrentMonthYear();
      const monthYearKey = getMonthYearKey(currentMonth, currentYear);
      const previousMonthYearKey = getMonthYearKey(
        previousMonth.month,
        previousMonth.year.toString()
      );

      console.log(`Cash Flow Overall - Processing period: ${monthYearKey}`);
      console.log(`Looking for previous month data: ${previousMonthYearKey}`);

      // Check if we have data for this month/year and previous month/year
      if (allFinancialData && allFinancialData[monthYearKey]) {
        const currentData = allFinancialData[monthYearKey];
        let previousData = allFinancialData[previousMonthYearKey] || {};

        // Enhanced previous month detection for year transitions (like January 2025 -> December 2024)
        if (
          (!previousData || Object.keys(previousData).length === 0) &&
          currentMonth === "01" &&
          currentYear === "2025"
        ) {
          console.log("January 2025 detected, trying december-2024 explicitly");
          previousData = allFinancialData["december-2024"] || {};
        }

        // If still no data, try a few more previous months
        if (!previousData || Object.keys(previousData).length === 0) {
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
            let testYear = parseInt(currentYear);
            let testMonth = parseInt(currentMonth) - i;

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
          `Previous month data found: ${
            Object.keys(previousData).length
          } entries for key: ${previousMonthYearKey}`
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

        // Calculate bank account change between periods
        console.log("previousDataArr", previousDataArr);
        console.log("currentDataArr", currentDataArr);
        const bankAccountChange = calculateBankAccountChange(
          previousDataArr,
          currentDataArr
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
            date: previousMonthYearKey,
            value: bankAccountChange.previousMonthTotal,
          },
          closingBalance: {
            date: monthYearKey,
            value: 0,
          },
          items: prev.items.map((item) => {
            if (item.name === "Revenue") {
              const totalBalance = calculateTotalIncomeBalance(currentDataArr);
              return {
                ...item,
                value: Math.abs(totalBalance),
                type: "positive",
                icon: "positive",
              };
            }
            if (item.name === "Cost of Goods Sold") {
              const totalCOGS = calculateTotalCOGSBalance(currentDataArr);
              return {
                ...item,
                value: -totalCOGS,
                type: totalCOGS <= 0 ? "positive" : "negative",
                icon: totalCOGS <= 0 ? "positive" : "negative",
              };
            }
            if (item.name === "Operating Expenses") {
              const totalExpenses =
                calculateTotalExpenseBalance(currentDataArr);
              return {
                ...item,
                value: -totalExpenses,
                type: totalExpenses <= 0 ? "positive" : "negative",
                icon: totalExpenses <= 0 ? "positive" : "negative",
              };
            }
            if (item.name === "COGS Depreciation") {
              const cogsDepreciation =
                calculateTotalCOGSDepreciationBalance(currentDataArr);
              return {
                ...item,
                value: cogsDepreciation,
                type: cogsDepreciation >= 0 ? "positive" : "negative",
                icon: cogsDepreciation >= 0 ? "positive" : "negative",
              };
            }
            if (item.name === "General Depreciation") {
              const generalDepreciation =
                calculateTotalGeneralDepreciationBalance(currentDataArr);
              return {
                ...item,
                value: generalDepreciation,
                type: generalDepreciation >= 0 ? "positive" : "negative",
                icon: generalDepreciation >= 0 ? "positive" : "negative",
              };
            }
            if (item.name === "Amortization") {
              const amortization =
                calculateTotalAmortizationBalance(currentDataArr);
              return {
                ...item,
                value: amortization,
                type: amortization >= 0 ? "positive" : "negative",
                icon: amortization >= 0 ? "positive" : "negative",
              };
            }
            if (item.name === "Accounts Receivable") {
              const arChange = calculateAccountsReceivableChange(
                previousDataArr,
                currentDataArr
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
                  previousDataArr,
                  currentDataArr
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
                previousDataArr,
                currentDataArr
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
                previousDataArr,
                currentDataArr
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
                previousDataArr,
                currentDataArr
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
                currentDataArr,
                previousDataArr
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
                currentDataArr,
                previousDataArr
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
                previousDataArr,
                currentDataArr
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
                currentDataArr,
                previousDataArr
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
                currentDataArr,
                previousDataArr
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
                previousDataArr,
                currentDataArr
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
                previousDataArr,
                currentDataArr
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
                  previousDataArr,
                  currentDataArr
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
                previousDataArr,
                currentDataArr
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
                previousDataArr,
                currentDataArr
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
                previousDataArr,
                currentDataArr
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
                previousDataArr,
                currentDataArr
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
  }, [allFinancialData, getCurrentMonthYear, getMonthYearKey]);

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
        const response = await fetch(`/api/financial-data?userId=${userId}&instanceId=${selectedInstance?.id}`);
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
        </div>
      );
    });
  };

  return (
    <div className="relative min-h-[200px]">
      {/* Add date selector UI */}
      <div className="mb-6 flex justify-between items-center">
        <h1 className="text-3xl font-medium text-foreground">
          Cash Flow Statement
        </h1>
        <div className="flex items-center gap-2 ml-auto">
          <div
            className={cn(
              "relative date-picker-container mr-6",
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
                <div className="absolute top-full left-0 mt-1 bg-white border border-border rounded-md shadow-lg z-10 flex flex-col min-w-[320px] max-w-xs p-4">
                  <div className="flex border-b border-border">
                    <button
                      className={cn(
                        "flex-1 py-1.5 text-xs",
                        viewMode === "monthly"
                          ? "bg-[#0074C7]/10 text-[#0074C7] font-medium"
                          : "hover:bg-muted"
                      )}
                      onClick={() => setViewMode("monthly")}
                    >
                      Monthly View
                    </button>
                    {/* Quarterly view temporarily commented out
                    <button
                      className={cn(
                        "flex-1 py-1.5 text-xs",
                        viewMode === 'quarterly' ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-medium" : "hover:bg-muted"
                      )}
                      onClick={() => setViewMode('quarterly')}    
                    >
                      Quarterly View     
                    </button>
                    */}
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
                        /* Quarterly view options temporarily commented out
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
                                  inRange ? "cursor-pointer" : "cursor-not-allowed opacity-40",
                                  activeQuarter === q ? "bg-green-50 dark:bg-green-900/20" : inRange ? "hover:bg-muted" : ""
                                )}
                              >
                                {getQuarterName(q)}    
                              </div>
                            );
                          })}     
                        </div>
                        */
                        <div className="grid grid-cols-3 gap-0.5">
                          {renderMonthOptions()}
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
      </div>

      {/* Existing content */}
      {isLoadingData ? (
        <div className="absolute inset-0 flex items-center justify-center bg-white/80">
          <Loader2 className="h-8 w-8 animate-spin text-[#0074C7]" />
        </div>
      ) : dataError ? (
        <div className="text-red-500 p-4 text-center">{dataError}</div>
      ) : (
        <>
          <CashMovementsSummary
            openingBalance={cashMovementsData.openingBalance}
            closingBalance={cashMovementsData.closingBalance}
            items={cashMovementsData.items}
          />
        </>
      )}
    </div>
  );
};

export default CashFlowOverall;
