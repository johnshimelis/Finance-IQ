"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Search, X, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import FinancialsByCompanyTable from "./FinancialsByCompanyTable";
import { useDateContext } from "@/app/context/DateContext";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { createClient } from "@/utils/supabase/client";

type FinancialViewType = 
  | "All"
  | "Financials"
  | "Financial Snippets"
  | "Financial Trends"
  | "Financials by Company"
  | "KPIs"
  | "KPI Trends"
  | "KPIs by Company"
  | "Forecasting";

export default function TablesAndFinancialsPage() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [financialData, setFinancialData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewType, setViewType] = useState<"yearly" | "monthly" | "quarterly">("yearly");
  const [financialView, setFinancialView] = useState<FinancialViewType>("Financials by Company");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { selectedInstance } = useNetSuiteInstance();
  const {
    year,
    month,
    viewMode,
    activeQuarter,
    startDate,
    endDate,
  } = useDateContext();

  // Get month name
  const getMonthName = (monthNum: string) => {
    const months = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December",
    ];
    return months[parseInt(monthNum) - 1] || "";
  };

  // Get quarter name
  const getQuarterName = (quarter: number) => {
    const quarters = {
      1: "Q1 (Jan-Mar)",
      2: "Q2 (Apr-Jun)",
      3: "Q3 (Jul-Sep)",
      4: "Q4 (Oct-Dec)",
    };
    return quarters[quarter as 1 | 2 | 3 | 4] || "";
  };

  // Format period display
  const getPeriodDisplay = () => {
    if (viewMode === "quarterly") {
      return `${getQuarterName(activeQuarter)} ${year}`;
    } else if (viewMode === "monthly") {
      return `${getMonthName(month)} ${year}`;
    } else {
      return `${year}`;
    }
  };

  // Fetch financial data
  const fetchFinancialData = useCallback(async () => {
    if (!selectedInstance?.id) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const { data: sessionData } = await supabase.auth.getSession();

      if (!sessionData.session) {
        setError("Authentication required");
        setIsLoading(false);
        return;
      }

      const userId = sessionData.session.user.id;
      const response = await fetch(
        `/api/financial-data?userId=${userId}&instanceId=${selectedInstance.id}`
      );
      const userData = await response.json();

      if (userData.success && userData.data?.financial_data) {
        // Get current period data
        const { month: currentMonth, year: currentYear } =
          viewMode === "quarterly"
            ? {
                month: activeQuarter === 1 ? "01" : activeQuarter === 2 ? "04" : activeQuarter === 3 ? "07" : "10",
                year,
              }
            : { month, year };

        const monthNames = [
          "january", "february", "march", "april", "may", "june",
          "july", "august", "september", "october", "november", "december",
        ];
        let periodData: any[] = [];
        
        // If quarterly view, aggregate data from all months in quarter
        if (viewMode === "quarterly") {
          const quarterMonths = {
            1: ["01", "02", "03"],
            2: ["04", "05", "06"],
            3: ["07", "08", "09"],
            4: ["10", "11", "12"],
          };
          const months = quarterMonths[activeQuarter as 1 | 2 | 3 | 4] || [];
          const quarterData: any[] = [];
          
          months.forEach((m) => {
            const monthKey = `${monthNames[parseInt(m) - 1]}-${currentYear}`;
            const monthData = userData.data.financial_data[monthKey] || [];
            quarterData.push(...monthData);
          });
          
          // Aggregate quarterly data by grouping similar accounts
          const aggregated: Record<string, any> = {};
          quarterData.forEach((item) => {
            const key = `${item.statement || ""}_${item.account_type || ""}_${item.account_name || ""}_${item.subsidiary_name || item.subsidiary || item.Subsidiary || "Other"}`;
            if (!aggregated[key]) {
              aggregated[key] = { ...item, balance: 0 };
            }
            const itemBalance = parseFloat(item.balance || item.amount || 0) || 0;
            aggregated[key].balance = (parseFloat(aggregated[key].balance) || 0) + itemBalance;
          });
          
          periodData = Object.values(aggregated);
        } else {
          // Monthly view - get data for current month
          const monthKey = `${monthNames[parseInt(currentMonth) - 1]}-${currentYear}`;
          periodData = userData.data.financial_data[monthKey] || [];
        }
        
        setFinancialData(periodData);
      } else {
        setError("No financial data available");
      }
    } catch (err) {
      console.error("Error fetching financial data:", err);
      setError("Failed to load financial data");
    } finally {
      setIsLoading(false);
    }
  }, [selectedInstance, month, year, viewMode, activeQuarter]);

  useEffect(() => {
    fetchFinancialData();
  }, [fetchFinancialData]);

  // Determine view type based on viewMode
  useEffect(() => {
    if (viewMode === "quarterly") {
      setViewType("quarterly");
    } else if (viewMode === "monthly") {
      setViewType("monthly");
    } else {
      setViewType("yearly");
    }
  }, [viewMode]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const financialViewOptions: FinancialViewType[] = [
    "All",
    "Financials",
    "Financial Snippets",
    "Financial Trends",
    "Financials by Company",
    "KPIs",
    "KPI Trends",
    "KPIs by Company",
    "Forecasting",
  ];

  return (
    <div className="flex-1 overflow-auto bg-gray-50">
      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-gray-900">
              Tables & Financials
            </h1>
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              className="p-2 rounded-md hover:bg-gray-100 transition-colors"
              aria-label="Search"
            >
              <Search className="h-5 w-5 text-gray-600" />
            </button>
          </div>
          <button
            className="p-2 rounded-md hover:bg-gray-100 transition-colors"
            aria-label="Close"
          >
            <X className="h-5 w-5 text-gray-600" />
          </button>
        </div>

        {/* Sub-navigation */}
        <div className="mb-6 pb-4 border-b border-gray-200">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <span>Showing</span>
            <button
              onClick={() => {
                if (viewType === "yearly") setViewType("monthly");
                else if (viewType === "monthly") setViewType("quarterly");
                else setViewType("yearly");
              }}
              className={cn(
                "font-medium underline decoration-2 underline-offset-4 cursor-pointer",
                "text-gray-900 hover:text-gray-700"
              )}
            >
              {viewType === "yearly" ? "Yearly" : viewType === "quarterly" ? "Quarterly" : "Monthly"}
            </button>
            <span>Financials by</span>
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className={cn(
                  "font-medium underline decoration-2 underline-offset-4 cursor-pointer flex items-center gap-1",
                  "text-gray-900 hover:text-gray-700"
                )}
              >
                {financialView}
                <ChevronDown className={cn(
                  "h-4 w-4 transition-transform",
                  isDropdownOpen && "rotate-180"
                )} />
              </button>
              
              {/* Dropdown Menu */}
              {isDropdownOpen && (
                <div className="absolute top-full left-0 mt-1 w-64 bg-white border border-gray-200 rounded-md shadow-lg z-50 max-h-96 overflow-y-auto">
                  {financialViewOptions.map((option) => (
                    <button
                      key={option}
                      onClick={() => {
                        setFinancialView(option);
                        setIsDropdownOpen(false);
                      }}
                      className={cn(
                        "w-full text-left px-4 py-2 text-sm hover:bg-gray-50 transition-colors",
                        financialView === option && "bg-green-50 text-gray-900"
                      )}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <span>tables</span>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        )}

        {/* Error State */}
        {error && !isLoading && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            <p className="font-medium">Error loading financial data</p>
            <p className="text-sm">{error}</p>
          </div>
        )}

        {/* Financial Tables */}
        {!isLoading && !error && (
          <div className="space-y-6">
            {/* Financials by Company Table */}
            <FinancialsByCompanyTable
              data={financialData}
              title="Financials by company"
              period={getPeriodDisplay()}
            />

            {/* Optional: Budgets by Company Table (if budget data is available) */}
            {/* <FinancialsByCompanyTable
              data={budgetData}
              title="Budgets by company"
              period={getPeriodDisplay()}
            /> */}
          </div>
        )}
      </div>
    </div>
  );
}

