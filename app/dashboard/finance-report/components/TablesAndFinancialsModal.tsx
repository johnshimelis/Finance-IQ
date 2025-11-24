"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Search, X, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDateContext } from "@/app/context/DateContext";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { createClient } from "@/utils/supabase/client";
import { formatCurrency } from "@/lib/utils";

interface TablesAndFinancialsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function TablesAndFinancialsModal({
  isOpen,
  onClose,
}: TablesAndFinancialsModalProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [financialData, setFinancialData] = useState<{ current: any[]; previous: any[] }>({ current: [], previous: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewType, setViewType] = useState<"yearly" | "monthly" | "quarterly">("monthly");

  const { selectedInstance } = useNetSuiteInstance();
  const {
    year,
    month,
    viewMode,
    activeQuarter,
  } = useDateContext();

  // Get month name and abbreviation
  const getMonthName = (monthNum: string) => {
    const months = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December",
    ];
    return months[parseInt(monthNum) - 1] || "";
  };

  const getMonthAbbr = (monthNum: string) => {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return months[parseInt(monthNum) - 1] || "";
  };

  // Get previous month
  const getPreviousMonth = (currentMonth: string, currentYear: string) => {
    const monthNum = parseInt(currentMonth);
    if (monthNum === 1) {
      return { month: "12", year: String(parseInt(currentYear) - 1) };
    }
    return { month: String(monthNum - 1).padStart(2, "0"), year: currentYear };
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
        const monthNames = [
          "january", "february", "march", "april", "may", "june",
          "july", "august", "september", "october", "november", "december",
        ];
        
        // Get current month data
        const currentMonthKey = `${monthNames[parseInt(month) - 1]}-${year}`;
        const currentMonthData = userData.data.financial_data[currentMonthKey] || [];
        
        // Get previous month data
        const prevMonth = getPreviousMonth(month, year);
        const prevMonthKey = `${monthNames[parseInt(prevMonth.month) - 1]}-${prevMonth.year}`;
        const prevMonthData = userData.data.financial_data[prevMonthKey] || [];
        
        setFinancialData({
          current: currentMonthData,
          previous: prevMonthData,
        });
      } else {
        setError("No financial data available");
      }
    } catch (err) {
      console.error("Error fetching financial data:", err);
      setError("Failed to load financial data");
    } finally {
      setIsLoading(false);
    }
  }, [selectedInstance, month, year]);

  useEffect(() => {
    if (isOpen) {
      fetchFinancialData();
    }
  }, [isOpen, fetchFinancialData]);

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


  // Process Income Statement data
  const incomeStatementData = useMemo(() => {
    const current = financialData.current || [];
    const revenue = current
      .filter((item: any) => item.statement === "Income Statement" && (item.account_type === "Income" || item.account_type === "Other Income"))
      .reduce((sum: number, item: any) => sum + Math.abs(parseFloat(item.balance || 0)), 0);
    
    const cogs = current
      .filter((item: any) => item.statement === "Income Statement" && (item.account_type === "COGS" || item.account_type === "Cost of Goods Sold"))
      .reduce((sum: number, item: any) => sum + Math.abs(parseFloat(item.balance || 0)), 0);
    
    const expenses = current
      .filter((item: any) => item.statement === "Income Statement" && (item.account_type === "Expense" || item.account_type === "Other Expense"))
      .reduce((sum: number, item: any) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

    return { revenue, cogs, expenses };
  }, [financialData]);

  // Process Balance Sheet data
  const balanceSheetData = useMemo(() => {
    const current = financialData.current || [];
    const previous = financialData.previous || [];
    
    const getBalance = (data: any[], accountType: string) => {
      return data
        .filter((item: any) => item.statement === "Balance Sheet" && item.account_type === accountType)
        .reduce((sum: number, item: any) => sum + Math.abs(parseFloat(item.balance || 0)), 0);
    };

    const cashCurrent = getBalance(current, "Bank");
    const cashPrevious = getBalance(previous, "Bank");
    const arCurrent = getBalance(current, "Accounts Receivable");
    const arPrevious = getBalance(previous, "Accounts Receivable");
    const inventoryCurrent = getBalance(current, "Other Current Asset");
    const inventoryPrevious = getBalance(previous, "Other Current Asset");

    return {
      cash: { current: cashCurrent, previous: cashPrevious },
      ar: { current: arCurrent, previous: arPrevious },
      inventory: { current: inventoryCurrent, previous: inventoryPrevious },
    };
  }, [financialData]);

  const currentMonthLabel = `${getMonthAbbr(month)} ${year.slice(-2)}`;
  const prevMonth = getPreviousMonth(month, year);
  const previousMonthLabel = `${getMonthAbbr(prevMonth.month)} ${prevMonth.year.slice(-2)}`;

  useEffect(() => {
    if (isOpen) {
      console.log("[TablesModal] Modal is open, fetching data...");
      // Prevent body scroll when modal is open
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) {
    console.log("[TablesModal] Modal is closed, not rendering");
    return null;
  }

  console.log("[TablesModal] Rendering FathomHQ modal - isOpen:", isOpen);

  return (
    <div 
      className="fixed inset-0 bg-white" 
      style={{ 
        top: 0, 
        left: 0, 
        right: 0, 
        bottom: 0,
        position: 'fixed',
        zIndex: 99999,
        width: '100vw',
        height: '100vh'
      }}
    >
      <div className="w-full h-full flex flex-col bg-white" style={{ width: '100%', height: '100%' }}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-white">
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
            onClick={onClose}
            className="p-2 rounded-md hover:bg-gray-100 transition-colors"
            aria-label="Close"
          >
            <X className="h-5 w-5 text-gray-600" />
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-auto bg-gray-50">
          <div className="w-full max-w-full px-6 py-6">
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
                <button
                  className={cn(
                    "font-medium underline decoration-2 underline-offset-4 cursor-pointer",
                    "text-gray-900 hover:text-gray-700"
                  )}
                >
                  Financials
                </button>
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
              <div className="space-y-8">
                {/* This month - Income Statement */}
                <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200 bg-white">
                    <h3 className="text-base font-semibold text-gray-900">This month</h3>
                  </div>
                  
                  <div className="px-6 py-3 bg-gray-50 border-b border-gray-200">
                    <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wide">
                      Income Statement
                    </h4>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-gray-200 bg-gray-50">
                          <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                            Account
                          </th>
                          <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider min-w-[120px]">
                            {currentMonthLabel}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        <tr className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            Revenue
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                            {incomeStatementData.revenue === 0 ? "~" : formatCurrency(incomeStatementData.revenue)}
                          </td>
                        </tr>
                        <tr className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            Cost of Goods Sold
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                            {incomeStatementData.cogs === 0 ? "~" : formatCurrency(incomeStatementData.cogs)}
                          </td>
                        </tr>
                        <tr className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            Expenses
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                            {incomeStatementData.expenses === 0 ? "~" : formatCurrency(incomeStatementData.expenses)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* This month vs Last month - Balance Sheet */}
                <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200 bg-white">
                    <h3 className="text-base font-semibold text-gray-900">This month vs Last month</h3>
                  </div>
                  
                  <div className="px-6 py-3 bg-gray-50 border-b border-gray-200">
                    <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wide">
                      Balance Sheet
                    </h4>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-gray-200 bg-gray-50">
                          <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                            Account
                          </th>
                          <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider min-w-[120px]">
                            {currentMonthLabel}
                          </th>
                          <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider min-w-[120px]">
                            {previousMonthLabel}
                          </th>
                          <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider min-w-[120px]">
                            Variance ($)
                          </th>
                          <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider min-w-[120px]">
                            Variance (%)
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        <tr className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            Cash & Equivalents
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                            {balanceSheetData.cash.current === 0 ? "~" : formatCurrency(balanceSheetData.cash.current)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                            {balanceSheetData.cash.previous === 0 ? "~" : formatCurrency(balanceSheetData.cash.previous)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                            {balanceSheetData.cash.current === 0 && balanceSheetData.cash.previous === 0 ? "~" : formatCurrency(balanceSheetData.cash.current - balanceSheetData.cash.previous)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                            {balanceSheetData.cash.previous === 0 ? "~" : `${((balanceSheetData.cash.current - balanceSheetData.cash.previous) / balanceSheetData.cash.previous * 100).toFixed(1)}%`}
                          </td>
                        </tr>
                        <tr className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            Accounts Receivable
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                            {balanceSheetData.ar.current === 0 ? "~" : formatCurrency(balanceSheetData.ar.current)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                            {balanceSheetData.ar.previous === 0 ? "~" : formatCurrency(balanceSheetData.ar.previous)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                            {balanceSheetData.ar.current === 0 && balanceSheetData.ar.previous === 0 ? "~" : formatCurrency(balanceSheetData.ar.current - balanceSheetData.ar.previous)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                            {balanceSheetData.ar.previous === 0 ? "~" : `${((balanceSheetData.ar.current - balanceSheetData.ar.previous) / balanceSheetData.ar.previous * 100).toFixed(1)}%`}
                          </td>
                        </tr>
                        <tr className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            Inventory
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                            {balanceSheetData.inventory.current === 0 ? "~" : formatCurrency(balanceSheetData.inventory.current)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                            {balanceSheetData.inventory.previous === 0 ? "~" : formatCurrency(balanceSheetData.inventory.previous)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                            {balanceSheetData.inventory.current === 0 && balanceSheetData.inventory.previous === 0 ? "~" : formatCurrency(balanceSheetData.inventory.current - balanceSheetData.inventory.previous)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                            {balanceSheetData.inventory.previous === 0 ? "~" : `${((balanceSheetData.inventory.current - balanceSheetData.inventory.previous) / balanceSheetData.inventory.previous * 100).toFixed(1)}%`}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
