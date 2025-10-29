"use client";

import { useState, useEffect } from "react";
import { getDataOAuth2 } from "@/app/actions/getDataOAuth2";
import { toast } from "sonner";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { getDemoFinancialData } from "@/app/lib/demoData";
import { useNotificationSystem } from "@/app/hooks/useNotificationSystem";
interface BudgetItem {
  budget_id: string;
  month: string;
  year: string;
  account_number: string;
  account_name: string;
  class: string;
  department: string;
  location: string;
  amount: string;
  currency: string;
  subsidiary: string;
}

const budgetQuery = `SELECT 
  b.id AS budget_id,
  bmap.periodName as month,
  ap.periodName as year,
  a.acctNumber as account_number,
  a.fullName AS account_name,
  cl.fullName AS class,
  d.fullName as department,
  l.fullName as location,
  bm.amount,
  c.name as currency,
  s.name as subsidiary
  
FROM 
  budgets b
LEFT JOIN account a ON b.account = a.id
LEFT JOIN accountingBook ab ON b.accountingBook = ab.id
LEFT JOIN accountingPeriod ap on b.year = ap.id
LEFT JOIN currency c ON b.currency = c.id
LEFT JOIN department d on b.department = d.id
LEFT JOIN classification cl on b.class = cl.id
LEFT JOIN location l on b.location = l.id
LEFT JOIN budgetsMachine bm on b.id = bm.budget
LEFT JOIN accountingPeriod bmap on bm.period = bmap.id
LEFT JOIN subsidiary s on b.subsidiary = s.id`;

interface UseBudgetDataOptions {
  enabled?: boolean;
}

export function useBudgetData(options: UseBudgetDataOptions = {}) {
  const { enabled = true } = options;
  const [budgetData, setBudgetData] = useState<BudgetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [initialLoad, setInitialLoad] = useState(true);
  const [selectedYear, setSelectedYear] = useState<string>("");
  const [selectedBudgetType, setSelectedBudgetType] =
    useState<string>("accounts");
  const { selectedInstance } = useNetSuiteInstance();
  const { showNetSuiteError } = useNotificationSystem();
  // Month order for proper display
  const monthOrder = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  // Auto-load budget data when hook is used
  useEffect(() => {
    if (!enabled) {
      console.warn("Budget fetch skipped: page under construction");
      setLoading(false);
      return;
    }
    if (selectedInstance) {
      loadBudgetData();
    }
  }, [selectedInstance, enabled]);

  // Set default year when data loads
  useEffect(() => {
    if (budgetData.length > 0 && !selectedYear) {
      const currentYear = new Date().getFullYear().toString();
      const availableYears = [
        ...new Set(
          budgetData.map((item) => item.year?.replace("FY ", "") || "")
        ),
      ]
        .filter(Boolean)
        .sort();
      setSelectedYear(
        availableYears.includes(currentYear)
          ? currentYear
          : availableYears[availableYears.length - 1]
      );
    }
  }, [budgetData, selectedYear]);

  const loadBudgetData = async () => {
    if (!enabled) {
      console.warn("Budget fetch skipped: under construction");
      return;
    }

    setLoading(true);
    try {
      // Handle demo instance
      if (selectedInstance?.id === "demo-instance") {
        return {
          success: true,
          data: getDemoFinancialData(),
          source: "sample",
          message: "Using demo data due demo instance selection",
        };
      }
      const result = await getDataOAuth2({
        url: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
        method: "POST",
        body: { q: budgetQuery.trim() },
        instanceId: selectedInstance?.id,
      });

      if (result.error) {
        // Check if it's a NetSuite-related error
        if (
          result.error.toLowerCase().includes("netsuite") ||
          result.error.toLowerCase().includes("authorization") ||
          result.error.toLowerCase().includes("re-authenticate")
        ) {
          showNetSuiteError(result.error);
        } else {
          toast.error(result.error);
        }
      } else if (
        result.data &&
        typeof result.data === "object" &&
        "items" in result.data &&
        Array.isArray(result.data.items)
      ) {
        setBudgetData(result.data.items);
        if (initialLoad) {
          toast.success(
            `🎯 Budget Dashboard Ready! Loaded ${result.data.items.length} budget records`
          );
          setInitialLoad(false);
        } else {
          toast.success(`Refreshed ${result.data.items.length} budget records`);
        }
      } else {
        toast.error("No budget data found");
        console.error("Unexpected data structure:", result.data);
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Error loading budget data";

      // Check if it's a NetSuite-related error
      if (
        errorMessage.toLowerCase().includes("netsuite") ||
        errorMessage.toLowerCase().includes("authorization") ||
        errorMessage.toLowerCase().includes("re-authenticate")
      ) {
        showNetSuiteError(errorMessage);
      } else {
        console.error("Error loading budget data:", error);
        toast.error("Error loading budget data");
      }
    } finally {
      setLoading(false);
    }
  };

  // Get available years (clean format without FY)
  const availableYears = [
    ...new Set(budgetData.map((item) => item.year?.replace("FY ", "") || "")),
  ]
    .filter(Boolean)
    .sort();

  // Filter data for selected year
  const yearlyData = budgetData.filter((item) => {
    const itemYear = item.year?.replace("FY ", "") || "";
    return itemYear === selectedYear;
  });

  // Helper function to create monthly breakdown
  const createMonthlyBreakdown = (filterField: keyof BudgetItem) => {
    return yearlyData.reduce((acc, item) => {
      let key: string;

      // Handle the class field specially to include "Unclassified"
      if (filterField === "class") {
        key =
          item[filterField] && String(item[filterField]).trim() !== ""
            ? String(item[filterField])
            : "Unclassified";
      } else {
        // For other fields, filter out empty values
        if (!item[filterField] || String(item[filterField]).trim() === "") {
          return acc;
        }
        key = String(item[filterField]);
      }

      const itemMonth = item.month || "";
      const month = itemMonth.split(" ")[0] || itemMonth;
      const amount = parseFloat(item.amount || "0");

      if (!acc[key]) {
        acc[key] = {};
      }
      if (!acc[key][month]) {
        acc[key][month] = 0;
      }
      acc[key][month] += amount;

      return acc;
    }, {} as Record<string, Record<string, number>>);
  };

  // Create monthly budget breakdowns
  const monthlyBudgetByAccount = createMonthlyBreakdown("account_name");
  const monthlyBudgetByDepartment = createMonthlyBreakdown("department");
  const monthlyBudgetByClass = createMonthlyBreakdown("class");

  // Calculate totals for each type
  const calculateTotal = (data: Record<string, Record<string, number>>) => {
    return Object.keys(data).reduce((total, key) => {
      return (
        total +
        Object.values(data[key]).reduce((sum, amount) => sum + amount, 0)
      );
    }, 0);
  };

  const exportToCSV = () => {
    const headers = [
      "Budget ID",
      "Year",
      "Month",
      "Account Number",
      "Account Name",
      "Class",
      "Department",
      "Amount",
    ];
    const csvContent = [
      headers.join(","),
      ...yearlyData.map((item) =>
        [
          item.budget_id,
          item.year,
          item.month,
          item.account_number,
          `"${item.account_name}"`,
          `"${item.class}"`,
          `"${item.department}"`,
          item.amount,
        ].join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `budget-analysis-${
      new Date().toISOString().split("T")[0]
    }.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return {
    // State
    budgetData,
    loading,
    selectedYear,
    selectedBudgetType,

    // Computed data
    availableYears,
    yearlyData,
    monthOrder,
    monthlyBudgetByAccount,
    monthlyBudgetByDepartment,
    monthlyBudgetByClass,

    // Totals
    accountTotal: calculateTotal(monthlyBudgetByAccount),
    departmentTotal: calculateTotal(monthlyBudgetByDepartment),
    classTotal: calculateTotal(monthlyBudgetByClass),

    // Actions
    setSelectedYear,
    setSelectedBudgetType,
    loadBudgetData,
    exportToCSV,
  };
}
