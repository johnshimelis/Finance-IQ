"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  BarChart3,
  Bell,
  Calendar,
  ChevronDown,
  ChevronLeft,
  Clock,
  FileText,
  HelpCircle,
  LineChart,
  Link2,
  List,
  Loader2,
  PieChart,
  Settings,
  ThumbsUp,
  User,
  Users,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { KpiDetailModal } from "./kpi-detail-modal";
import { FeedbackButton } from "@/components/ui/feedback-button";
import { ProfitabilitySection } from "./profitability-section";
import { LiquiditySection } from "./liquidity-section";
import { EfficiencySection } from "./efficiency-section";
import { CashFlowSection } from "./cash-flow-section";
import { GrowthSection } from "./growth-section";
import { getData } from "@/app/actions/getData";
import { createClient } from "@/utils/supabase/client";
import {
  calculateProfitabilityMetrics,
  formatCurrency,
  formatPercentage,
} from "../utils/profitabilityUtils";
import { calculateLiquidityMetrics } from "../utils/liquidityUtils";
import { calculateEfficiencyMetrics } from "../utils/efficiencyUtils";
import { calculateGrowthMetrics } from "../utils/growthUtils";
import {
  calculateTotalIncomeBalance,
  calculateTotalCOGSBalance,
  calculateTotalExpenseBalance,
  calculateTotalAccountsReceivableBalance,
  calculateTotalBankAccountBalance,
  getAccountsReceivableEntries,
  getBankAccountEntries,
  calculateNetCashFlow,
  formatCashFlow,
} from "../utils/cashFlowUtils";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { useDateContext } from "@/app/context/DateContext";
import DateSyncIndicator from "@/app/components/DateSyncIndicator";
import {
  useAnalysisFilter,
  type AnalysisFilter,
  type DimensionColumnConfig,
} from "../board/contexts/AnalysisFilterContext";
import DataFiltersDropdown from "../board/components/DataFiltersDropdown";
import ColumnConfigDropdown from "../board/components/ColumnConfigDropdown";
import { MobileControlsDrawer } from "./mobile-controls-drawer";
import { FilterOptionsModal } from "./filter-options-modal";
import { DimensionColumnModal } from "./dimension-column-modal";
import {
  calculateKPIsForMultipleDimensions,
  KPIDimensionResult,
} from "../utils/kpiDimensionAggregator";

// Define KPI interface
interface KPI {
  name: string;
  result: string;
  status: string;
  direction: string;
  percentile: number | null;
  alert?: boolean;
  comparisonValue?: string; // Add comparison value for comparison mode
  difference?: string; // Add difference between current and comparison values
}

// Initial empty data structure for KPIs
const kpiData: Record<string, KPI[]> = {
  profitability: [],
  liquidity: [],
  efficiency: [],
  cashFlow: [],
  growth: [],
};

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

// Helper function to get month-year key
function getMonthYearKey(month: string, year: string): string {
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
  const monthIndex = parseInt(month) - 1;
  const monthName = monthNames[monthIndex];
  return `${monthName}-${year}`;
}

// Function to aggregate data for a single quarter
function aggregateQuarterData(quarterData: any[][]): any[] {
  console.log(
    "🔍 Aggregating quarter data:",
    quarterData.map((arr) => arr.length)
  );

  if (!quarterData.length) return [];

  // Check if we have any non-empty month data
  const hasAnyData = quarterData.some(
    (monthData) => Array.isArray(monthData) && monthData.length > 0
  );
  if (!hasAnyData) {
    console.log("🔍 No data in any month, returning empty array");
    return [];
  }

  const aggregatedData: any[] = [];
  const itemMap: Record<string, any> = {};

  // Process each month's data
  quarterData.forEach((monthData, monthIndex) => {
    if (!Array.isArray(monthData)) return;

    monthData.forEach((item) => {
      if (!item || typeof item !== "object") return;

      // Create a unique key based on all relevant properties
      const key = `${item.statement || ""}_${item.account_type || ""}_${
        item.category || item.name || ""
      }`;

      if (!itemMap[key]) {
        // First time seeing this item, initialize it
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

      // Add to running totals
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

    aggregatedData.push(item);
  });

  console.log(`🔍 Aggregated ${aggregatedData.length} items for quarter`);
  return aggregatedData;
}

// Define KPI calculation functions
interface KPICalculationResult {
  name: string;
  result: string;
  status: string;
  direction: string;
  percentile: number | null;
  alert?: boolean;
  comparisonValue?: string; // Add comparison value field
}

// Function to calculate metrics from financial data
function calculateKPIMetrics(
  currentData: any[],
  previousData: any[] = []
): Record<string, KPICalculationResult[]> {
  // Default response if no data
  if (!currentData?.length) {
    return { ...kpiData };
  }

  try {
    // Calculate profitability metrics using existing utility
    const profitabilityMetrics = calculateProfitabilityMetrics(currentData);

    // Calculate liquidity metrics using our new utility
    const liquidityMetrics = calculateLiquidityMetrics(currentData);

    // Calculate efficiency metrics using our new utility
    const efficiencyMetrics = calculateEfficiencyMetrics(
      currentData,
      previousData
    );

    // Calculate growth metrics using our new utility
    const growthMetrics = calculateGrowthMetrics(currentData, previousData);

    // Calculate Net Cash Flow
    const netCashFlow = calculateNetCashFlow(currentData, previousData);
    const prevNetCashFlow =
      previousData?.length > 0 ? calculateNetCashFlow(previousData, []) : 0;

    // Calculate previous period liquidity metrics for comparison
    const prevLiquidityMetrics = previousData?.length
      ? calculateLiquidityMetrics(previousData)
      : null;

    // Calculate previous period efficiency metrics for comparison
    const prevEfficiencyMetrics = previousData?.length
      ? calculateEfficiencyMetrics(previousData)
      : null;

    // Calculate key balance totals - ensure values are properly signed
    const revenue = Math.abs(calculateTotalIncomeBalance(currentData)); // Revenue should be positive
    const cogs = Math.abs(calculateTotalCOGSBalance(currentData)); // COGS as absolute value
    const expenses = Math.abs(calculateTotalExpenseBalance(currentData)); // Expenses as absolute value
    const cashBalance = Math.abs(calculateTotalBankAccountBalance(currentData)); // Cash should be positive

    // For previous period comparisons (if available)
    const prevRevenue = previousData?.length
      ? Math.abs(calculateTotalIncomeBalance(previousData))
      : 0;
    const prevCogs = previousData?.length
      ? Math.abs(calculateTotalCOGSBalance(previousData))
      : 0;
    const prevExpenses = previousData?.length
      ? Math.abs(calculateTotalExpenseBalance(previousData))
      : 0;

    // Get account receivable and current assets/liabilities entries
    const accountsReceivable = Math.abs(
      calculateTotalAccountsReceivableBalance(currentData)
    );

    // Total current assets & liabilities
    const totalCurrentAssets = liquidityMetrics.currentAssets;
    const totalCurrentLiabilities = liquidityMetrics.currentLiabilities;

    // Calculate total assets (simplified estimate)
    const totalAssets = totalCurrentAssets * 1.5; // Estimate: current assets + fixed assets
    const totalEquity = totalAssets - totalCurrentLiabilities; // Simplified equity calculation

    // Calculate profitability metrics according to spreadsheet formulas
    // 1. Gross Profit = Revenue - COGS
    const grossProfit = revenue - cogs; // COGS as positive value here

    // 2. Gross Profit Margin (%) = (Gross Profit / Revenue) * 100
    const grossProfitMargin = revenue !== 0 ? (grossProfit / revenue) * 100 : 0;

    // 3. Operating Income (Operating Profit) = Gross Profit - Operating Expenses
    const operatingIncome = grossProfit - expenses; // Expenses as positive value

    // 4. Operating Profit Margin (%) = (Operating Profit / Revenue) * 100
    const operatingProfitMargin =
      revenue !== 0 ? (operatingIncome / revenue) * 100 : 0;

    // 5. Net Income = Revenue - COGS - Operating Expenses + Other Income - Other Expenses - Taxes
    // Simplified: Net Income = Operating Income (ignoring other income/expenses/taxes for demo)
    const netIncome = operatingIncome;

    // 6. Net Income Margin (%) = (Net Income / Revenue) * 100
    const netIncomeMargin = revenue !== 0 ? (netIncome / revenue) * 100 : 0;

    // Previous period values for comparison
    const prevGrossProfit = prevRevenue - prevCogs;
    const prevOperatingIncome = prevGrossProfit - prevExpenses;

    // Helper function to determine direction and status
    const getDirectionAndStatus = (current: number, previous: number) => {
      const isIncreasing = current > previous;

      // For most financial metrics, an increase is positive
      return {
        direction: isIncreasing ? "up" : "down",
        status: isIncreasing ? "positive" : "negative",
      };
    };

    // Helper function to determine direction and status for margins specifically
    const getMarginDirectionAndStatus = (current: number, previous: number) => {
      const isIncreasing = current > previous;

      // For margin metrics, we want to be consistent with the raw values
      return {
        direction: isIncreasing ? "up" : "down",
        status: isIncreasing ? "positive" : "negative",
      };
    };

    // Helper function to determine direction and status for ratios
    // For ratios like current ratio, higher is generally better
    const getRatioDirectionAndStatus = (
      current: number,
      previous: number,
      targetThreshold: number = 1
    ) => {
      const isIncreasing = current > previous;
      const isAboveTarget = current >= targetThreshold;

      // For liquidity ratios:
      // 1. Arrow Direction: Up if increasing, Down if decreasing
      // 2. Status: Positive if above target OR if increasing from previous period
      //           Negative if below target AND decreasing from previous period
      return {
        direction: isIncreasing ? "up" : "down",
        // For liquidity metrics, status determines arrow color
        // If arrow is pointing down (decreasing), status should be negative (red)
        // If above target and increasing, status should be positive (green)
        status: isIncreasing
          ? isAboveTarget
            ? "positive"
            : "negative"
          : "negative",
      };
    };

    // Format all profitability metrics according to their type
    const updatedProfitability: KPICalculationResult[] = [
      {
        name: "Revenue",
        result: formatCurrency(revenue),
        ...getDirectionAndStatus(revenue, prevRevenue),
        percentile: 4,
      },
      {
        name: "Gross Profit",
        result: formatCurrency(grossProfit),
        ...getDirectionAndStatus(grossProfit, prevGrossProfit),
        percentile: 3,
      },
      {
        name: "Gross Profit Margin (%)",
        result: formatPercentage(grossProfitMargin),
        ...getMarginDirectionAndStatus(
          grossProfitMargin,
          prevGrossProfit > 0 && prevRevenue > 0
            ? (prevGrossProfit / prevRevenue) * 100
            : 0
        ),
        percentile: 3,
      },
      {
        name: "Operating Income",
        result: formatCurrency(operatingIncome),
        ...getDirectionAndStatus(operatingIncome, prevOperatingIncome),
        percentile: 4,
      },
      {
        name: "Operating Profit Margin (%)",
        result: formatPercentage(operatingProfitMargin),
        ...getMarginDirectionAndStatus(
          operatingProfitMargin,
          prevOperatingIncome > 0 && prevRevenue > 0
            ? (prevOperatingIncome / prevRevenue) * 100
            : 0
        ),
        percentile: 4,
      },
      {
        name: "Net Income",
        result: formatCurrency(netIncome),
        ...getDirectionAndStatus(netIncome, prevOperatingIncome),
        percentile: 4,
      },
      {
        name: "Net Income Margin (%)",
        result: formatPercentage(netIncomeMargin),
        ...getMarginDirectionAndStatus(
          netIncomeMargin,
          prevOperatingIncome > 0 && prevRevenue > 0
            ? (prevOperatingIncome / prevRevenue) * 100
            : 0
        ),
        percentile: 4,
      },
    ];

    // Create liquidity metrics with proper comparisons
    const updatedLiquidity: KPICalculationResult[] = [
      {
        name: "Cash on Hand",
        result: liquidityMetrics.cashOnHand,
        ...getDirectionAndStatus(
          liquidityMetrics.cashBalance,
          prevLiquidityMetrics ? prevLiquidityMetrics.cashBalance : 0
        ),
        percentile: liquidityMetrics.cashBalance > 100000 ? 4 : 2,
        alert: liquidityMetrics.cashBalance < 10000,
      },
      {
        name: "Cash Ratio",
        result: liquidityMetrics.cashRatioFormatted,
        ...getRatioDirectionAndStatus(
          liquidityMetrics.cashRatio,
          prevLiquidityMetrics ? prevLiquidityMetrics.cashRatio : 0,
          0.5 // Target threshold for cash ratio (0.5:1 is minimum acceptable)
        ),
        percentile:
          liquidityMetrics.cashRatio > 1
            ? 5
            : liquidityMetrics.cashRatio > 0.8
            ? 4
            : liquidityMetrics.cashRatio > 0.5
            ? 3
            : 2,
      },
      {
        name: "Current Ratio",
        result: liquidityMetrics.currentRatioFormatted,
        ...getRatioDirectionAndStatus(
          liquidityMetrics.currentRatio,
          prevLiquidityMetrics ? prevLiquidityMetrics.currentRatio : 0,
          1.5 // Target threshold for current ratio (1.5:1 is generally healthy)
        ),
        percentile:
          liquidityMetrics.currentRatio > 2.5
            ? 5
            : liquidityMetrics.currentRatio > 2
            ? 4
            : liquidityMetrics.currentRatio > 1.5
            ? 3
            : liquidityMetrics.currentRatio > 1
            ? 2
            : 1,
        alert: liquidityMetrics.currentRatio < 1, // Alert if below 1:1
      },
      {
        name: "Quick Ratio",
        result: liquidityMetrics.quickRatioFormatted,
        ...getRatioDirectionAndStatus(
          liquidityMetrics.quickRatio,
          prevLiquidityMetrics ? prevLiquidityMetrics.quickRatio : 0,
          1.0 // Target threshold for quick ratio (1:1 is minimum acceptable)
        ),
        percentile:
          liquidityMetrics.quickRatio > 1.5
            ? 5
            : liquidityMetrics.quickRatio > 1
            ? 4
            : liquidityMetrics.quickRatio > 0.8
            ? 3
            : liquidityMetrics.quickRatio > 0.5
            ? 2
            : 1,
        alert: liquidityMetrics.quickRatio < 0.5, // Alert if below 0.5:1
      },
    ];

    // Create efficiency metrics with proper data from utility
    const updatedEfficiency: KPICalculationResult[] = [
      {
        name: "Asset Turnover",
        result: efficiencyMetrics.assetTurnoverFormatted,
        ...getDirectionAndStatus(
          efficiencyMetrics.assetTurnover,
          prevEfficiencyMetrics ? prevEfficiencyMetrics.assetTurnover : 0
        ),
        percentile:
          efficiencyMetrics.assetTurnover > 1.0
            ? 5
            : efficiencyMetrics.assetTurnover > 0.8
            ? 4
            : efficiencyMetrics.assetTurnover > 0.5
            ? 3
            : efficiencyMetrics.assetTurnover > 0.3
            ? 2
            : 1,
      },
      {
        name: "Return on Equity",
        result: efficiencyMetrics.returnOnEquityFormatted,
        ...getDirectionAndStatus(
          efficiencyMetrics.returnOnEquity,
          prevEfficiencyMetrics ? prevEfficiencyMetrics.returnOnEquity : 0
        ),
        percentile:
          efficiencyMetrics.returnOnEquity > 30
            ? 5
            : efficiencyMetrics.returnOnEquity > 25
            ? 4
            : efficiencyMetrics.returnOnEquity > 20
            ? 3
            : efficiencyMetrics.returnOnEquity > 10
            ? 2
            : 1,
      },
    ];

    // For the first month (when no previous data available), force indicators to show increasing
    if (!prevEfficiencyMetrics) {
      updatedEfficiency.forEach((kpi) => {
        kpi.direction = "up";
        kpi.status = "positive";
      });
    }

    // Create cashflow metrics
    const updatedCashFlow: KPICalculationResult[] = [
      {
        name: "Net Cash Flow",
        result: formatCashFlow(netCashFlow),
        direction: netCashFlow > prevNetCashFlow ? "up" : "down",
        status: netCashFlow > prevNetCashFlow ? "positive" : "negative",
        percentile:
          netCashFlow > 100000
            ? 5
            : netCashFlow > 75000
            ? 4
            : netCashFlow > 50000
            ? 3
            : netCashFlow > 25000
            ? 2
            : 1,
        alert: netCashFlow < 0,
      },
    ];

    // For the first month (when no previous data available), force indicators to show increasing
    if (previousData.length === 0) {
      updatedCashFlow.forEach((kpi) => {
        kpi.direction = "up";
        kpi.status = "positive";
        kpi.alert = false; // Remove any alerts for first month
      });
    }

    // Create growth metrics with real data
    const updatedGrowth: KPICalculationResult[] = [
      {
        name: "Revenue",
        result: growthMetrics.revenueFormatted,
        direction: growthMetrics.revenueGrowthDirection,
        status: growthMetrics.revenueGrowthStatus,
        percentile: 4,
      },
      {
        name: "Revenue Growth",
        result: growthMetrics.revenueGrowthFormatted,
        direction: growthMetrics.revenueGrowthDirection,
        status: growthMetrics.revenueGrowthStatus,
        percentile:
          growthMetrics.revenueGrowth > 10
            ? 5
            : growthMetrics.revenueGrowth > 5
            ? 4
            : growthMetrics.revenueGrowth > 0
            ? 3
            : growthMetrics.revenueGrowth > -5
            ? 2
            : 1,
      },
    ];

    // Return the complete KPI data structure with real calculations
    return {
      profitability: updatedProfitability,
      liquidity: updatedLiquidity,
      efficiency: updatedEfficiency,
      cashFlow: updatedCashFlow,
      growth: updatedGrowth,
      activity: [], // No longer using demo data
      gearing: [], // No longer using demo data
      customer: [], // No longer using demo data
    };
  } catch (error) {
    // Return demo data as fallback
    return { ...kpiData };
  }
}

// Define LoadingSpinner component
function LoadingSpinner() {
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <Loader2 className="h-12 w-12 animate-spin text-[#0074C7] mb-4" />
      <p className="text-muted-foreground font-medium">
        Loading financial data...
      </p>
    </div>
  );
}

export default function KPIDashboard() {
  const [selectedKpi, setSelectedKpi] = useState<KPI | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [financialData, setFinancialData] = useState<any>(null);
  const [monthlyData, setMonthlyData] = useState<Record<string, any>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [calculatedKpis, setCalculatedKpis] = useState<Record<string, KPI[]>>({
    ...kpiData,
  });

  // State for dimension-specific KPIs
  const [dimensionKPIs, setDimensionKPIs] = useState<Record<string, any>>({});

  // New filter state
  const [showingFilter, setShowingFilter] = useState(false);
  const [compareFilter, setCompareFilter] = useState(false);
  const [benchmarkFilter, setBenchmarkFilter] = useState(false);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

  // Mobile state
  const [isMobileControlsOpen, setIsMobileControlsOpen] = useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [isDimensionModalOpen, setIsDimensionModalOpen] = useState(false);
  const [selectedDimensionKpi, setSelectedDimensionKpi] = useState<{
    name: string;
    dimensions: Array<{
      name: string;
      value: string;
      direction: "up" | "down";
      status: "positive" | "negative";
    }>;
  } | null>(null);

  // Selected filter values
  const [selectedShowing, setSelectedShowing] = useState("All KPIs");
  const [selectedCompare, setSelectedCompare] = useState("Previous Period");
  const [selectedBenchmark, setSelectedBenchmark] = useState(
    "Segmented Benchmark Group"
  );

  // State for comparison data
  const [comparisonKpis, setComparisonKpis] = useState<Record<string, KPI[]>>({
    ...kpiData,
  });

  // Analysis filter context
  const { filters, getDimensionColumns } = useAnalysisFilter();

  const kpiFilters = filters; // Use global filters
  const kpiDimensionColumns = getDimensionColumns("kpiDashboard");
  const [isComparing, setIsComparing] = useState(false);

  // Helper function to apply filters to financial data
  // excludeDimensionType: dimension type to exclude from filtering (used for column calculations)
  const applyFilters = useCallback(
    (
      data: any[],
      filters: Record<string, AnalysisFilter>,
      excludeDimensionType?: string | null
    ) => {
      if (!data || Object.keys(filters).length === 0) return data;

      return data.filter((item) => {
        return Object.entries(filters).every(([dimensionType, filter]) => {
          // Skip filtering by this dimension if it's being used for columns
          if (excludeDimensionType && dimensionType === excludeDimensionType) {
            return true;
          }

          if (!filter.selectedValues || filter.selectedValues.length === 0)
            return true;

          const fieldMapping: Record<string, string> = {
            accounts: "account_name",
            classes: "class_name",
            departments: "department_name",
            locations: "location_name",
            subsidiaries: "subsidiary_name",
          };

          const fieldName = fieldMapping[dimensionType];
          if (!fieldName) return true;

          return filter.selectedValues.some(
            (filterValue: { id: string; name: string }) => {
              // Handle -No [Dimension]- special values
              const isNoDimensionValue =
                filterValue.name === "-No Class-" ||
                filterValue.name === "-No Department-" ||
                filterValue.name === "-No Location-";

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
              return item[fieldName] === filterValue.name;
            }
          );
        });
      });
    },
    []
  );

  // Get current date for default selections - only use current year
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();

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

  const [userId, setUserId] = useState("");
  const { selectedInstance } = useNetSuiteInstance();
  const [availableYears, setAvailableYears] = useState<number[]>([]);
  // Check if no instance is selected
  const noInstanceSelected = !selectedInstance?.id;

  // Track previous instance ID to detect instance changes
  const previousInstanceIdRef = useRef<string | null>(null);
  // Track if this is the first load of the component
  const isFirstLoadRef = useRef<boolean>(true);

  // Fetch financial data when component mounts and when instance changes
  useEffect(() => {
    if (selectedInstance?.id) {
      fetchUserFinancialData();
    }
  }, [selectedInstance]);

  // Helper to parse the date format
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

  // Generate available years based on date range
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

  // Handle month change
  const handleMonthChange = (value: string) => {
    setMonth(value, "kpi-dashboard");
  };

  // Handle year change
  const handleYearChange = (value: string) => {
    setYear(value, "kpi-dashboard");
  };

  // Handle quarter change
  const handleQuarterChange = (quarter: 1 | 2 | 3 | 4) => {
    setActiveQuarter(quarter, "kpi-dashboard");
    // Set the first month of the quarter
    const quarterMonths = {
      1: "01", // Jan-Mar (Q1)
      2: "04", // Apr-Jun (Q2)
      3: "07", // Jul-Sep (Q3)
      4: "10", // Oct-Dec (Q4)
    };
    setMonth(quarterMonths[quarter], "kpi-dashboard");
  };

  // Prevent date override during initialization
  useEffect(() => {
    console.log("🔍 KPI Dashboard - Override Prevention:", {
      isInitialized,
      hasUserSetDate,
      currentYear: year,
      currentMonth: month,
      currentViewMode: viewMode,
      currentQuarter: activeQuarter,
    });

    if (isInitialized && !hasUserSetDate) {
      preventOverride();
      console.log("🔒 KPI Dashboard - Override Prevented");
    } else {
      allowOverride();
      console.log("🔓 KPI Dashboard - Override Allowed");
    }
  }, [
    isInitialized,
    hasUserSetDate,
    preventOverride,
    allowOverride,
    year,
    month,
    viewMode,
    activeQuarter,
  ]);

  // Fetch user and financial data
  const fetchUserFinancialData = async () => {
    // Don't fetch if no instance is selected
    if (noInstanceSelected) {
      setError("Please select a NetSuite instance to view KPI data");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Get user data from Supabase
      const supabase = createClient();
      const { data: sessionData } = await supabase.auth.getSession();

      if (sessionData.session) {
        const currentUserId = sessionData.session.user.id;
        setUserId(currentUserId);
        // Fetch financial data for this user and instance
        try {
          const response = await fetch(
            `/api/financial-data?userId=${currentUserId}&instanceId=${selectedInstance.id}`
          );
          const userData = await response.json();

          if (userData.success && userData.data) {
            // Check if instance has changed
            const instanceChanged =
              previousInstanceIdRef.current !== null &&
              previousInstanceIdRef.current !== selectedInstance.id;

            // Update date settings based on user data
            if (userData.data.start_date && userData.data.end_date) {
              // Set date range from user preferences
              setDateRange(
                userData.data.start_date,
                userData.data.end_date,
                "kpi-dashboard"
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
                  setMonth(end.month, "kpi-dashboard");
                  setYear(end.year, "kpi-dashboard");
                } else if (start) {
                  // Fallback to start date if end date parsing fails
                  setMonth(start.month, "kpi-dashboard");
                  setYear(start.year, "kpi-dashboard");
                }
              }
            }

            // Store all financial data
            if (userData.data.financial_data) {
              // Aggregate quarterly data from monthly data
              const monthlyData = userData.data.financial_data;
              const aggregatedData = { ...monthlyData };

              console.log("🔍 KPI Dashboard - Starting quarterly aggregation");
              console.log(
                "🔍 Available monthly keys:",
                Object.keys(monthlyData)
              );

              // Process each year
              const years = new Set<string>();
              Object.keys(monthlyData).forEach((key) => {
                const year = key.split("-")[1];
                if (year) years.add(year);
              });

              years.forEach((year) => {
                console.log(`🔍 Processing year: ${year}`);

                // Process each quarter
                for (let quarter = 1; quarter <= 4; quarter++) {
                  const quarterKey = `Q${quarter}-${year}`;
                  const quarterMonths = getQuarterMonths(quarter);

                  console.log(
                    `🔍 Processing ${quarterKey}, months:`,
                    quarterMonths
                  );

                  const quarterData: any[][] = [];

                  // Collect data for each month in the quarter
                  quarterMonths.forEach((month) => {
                    const monthYearKey = getMonthYearKey(month, year);
                    const monthData = monthlyData[monthYearKey] || [];
                    console.log(
                      `🔍 Month ${month} (${monthYearKey}): ${monthData.length} items`
                    );
                    quarterData.push(monthData);
                  });

                  // Aggregate the quarter data
                  const aggregatedQuarterData =
                    aggregateQuarterData(quarterData);
                  console.log(
                    `🔍 Aggregated ${quarterKey}: ${aggregatedQuarterData.length} items`
                  );

                  if (aggregatedQuarterData.length > 0) {
                    aggregatedData[quarterKey] = aggregatedQuarterData;
                  }
                }
              });

              console.log(
                "🔍 Final aggregated data keys:",
                Object.keys(aggregatedData)
              );
              setMonthlyData(aggregatedData);
            }

            // Update the previous instance ID reference
            previousInstanceIdRef.current = selectedInstance.id;

            // Mark first load as complete
            isFirstLoadRef.current = false;
          } else {
            setError(
              "No financial data found for the selected NetSuite instance. If you recently connected this instance, please sync your data in Settings."
            );
          }
        } catch (error) {
          setError("Failed to load financial data");
        }
      } else {
        setError("Authentication required");
      }
    } catch (error) {
      setError("Failed to authenticate user");
    } finally {
      setIsLoading(false);
    }
  };

  // Get comparison period based on selected compare option
  const getComparisonPeriod = useCallback(() => {
    let compMonth = month;
    let compYear = year;
    let compQuarter = activeQuarter;

    if (selectedCompare === "Previous Period") {
      if (viewMode === "monthly") {
        // Get previous month
        const prevMonth = parseInt(month);
        if (prevMonth === 1) {
          compMonth = "12";
          compYear = (parseInt(year) - 1).toString();
        } else {
          compMonth = (prevMonth - 1).toString().padStart(2, "0");
        }
      } else {
        // Get previous quarter
        const prevQuarter = activeQuarter;
        if (prevQuarter === 1) {
          compQuarter = 4 as 1 | 2 | 3 | 4;
          compYear = (parseInt(year) - 1).toString();
        } else {
          compQuarter = (prevQuarter - 1) as 1 | 2 | 3 | 4;
        }
      }
    } else if (selectedCompare === "Next Period") {
      if (viewMode === "monthly") {
        // Get next month
        const nextMonth = parseInt(month);
        if (nextMonth === 12) {
          compMonth = "01";
          compYear = (parseInt(year) + 1).toString();
        } else {
          compMonth = (nextMonth + 1).toString().padStart(2, "0");
        }
      } else {
        // Get next quarter
        const nextQuarter = activeQuarter;
        if (nextQuarter === 4) {
          compQuarter = 1 as 1 | 2 | 3 | 4;
          compYear = (parseInt(year) + 1).toString();
        } else {
          compQuarter = (nextQuarter + 1) as 1 | 2 | 3 | 4;
        }
      }
    } else if (selectedCompare === "Previous Year") {
      compYear = (parseInt(year) - 1).toString();
    }

    return {
      month: compMonth,
      year: compYear,
      quarter: compQuarter,
    };
  }, [month, year, activeQuarter, selectedCompare, viewMode]);

  // Calculate KPIs when month, year, or viewMode changes
  useEffect(() => {
    if (Object.keys(monthlyData).length > 0) {
      const periodKey =
        viewMode === "monthly"
          ? getMonthYearKey(month, year)
          : `Q${activeQuarter}-${year}`;

      // Get current period data
      const currentPeriodData = monthlyData[periodKey] || [];

      // Get previous period data for comparisons
      let previousPeriodData: any[] = [];

      if (viewMode === "monthly") {
        // For monthly view, get previous month
        let prevMonth = parseInt(month) - 1;
        let prevYear = parseInt(year);

        if (prevMonth === 0) {
          prevMonth = 12;
          prevYear -= 1;
        }

        const prevPeriodKey = getMonthYearKey(
          prevMonth.toString().padStart(2, "0"),
          prevYear.toString()
        );
        previousPeriodData = monthlyData[prevPeriodKey] || [];
      } else {
        // For quarterly view, get previous quarter
        let prevQuarter = activeQuarter - 1;
        let prevYear = parseInt(year);

        if (prevQuarter === 0) {
          prevQuarter = 4;
          prevYear -= 1;
        }

        const prevPeriodKey = `Q${prevQuarter}-${prevYear}`;
        previousPeriodData = monthlyData[prevPeriodKey] || [];
      }

      // Apply filters to the data before calculating KPIs
      const filteredCurrentData = applyFilters(currentPeriodData, kpiFilters);
      const filteredPreviousData = applyFilters(previousPeriodData, kpiFilters);

      // Calculate KPIs with the filtered data
      const calculatedData = calculateKPIMetrics(
        filteredCurrentData,
        filteredPreviousData
      );
      setCalculatedKpis(calculatedData);

      // Calculate dimension-specific KPIs if dimension columns are active
      if (
        kpiDimensionColumns.dimensionType &&
        kpiDimensionColumns.selectedValues.length > 0
      ) {
        // For dimension columns, we need to exclude the column dimension from filtering
        // so that each column can aggregate data for its specific dimension value
        const dataForDimensionColumns = applyFilters(
          currentPeriodData,
          kpiFilters,
          kpiDimensionColumns.dimensionType
        );

        console.log("KPI Dashboard - Dimension Columns Active:", {
          dimensionType: kpiDimensionColumns.dimensionType,
          selectedValues: kpiDimensionColumns.selectedValues,
          totalDataCount: currentPeriodData.length,
          filteredDataCount: dataForDimensionColumns.length,
        });

        const dimensionKPIsResult = calculateKPIsForMultipleDimensions(
          dataForDimensionColumns,
          kpiDimensionColumns.dimensionType,
          kpiDimensionColumns.selectedValues
        );

        console.log(
          "KPI Dashboard - Dimension KPIs Result:",
          dimensionKPIsResult
        );

        // Store dimension KPIs for use in section components
        setDimensionKPIs(dimensionKPIsResult);
      } else {
        // Clear dimension KPIs if no dimension columns are active
        setDimensionKPIs({});
      }

      // Calculate comparison data if needed
      if (selectedCompare !== "Target") {
        const {
          month: compMonth,
          year: compYear,
          quarter: compQuarter,
        } = getComparisonPeriod();

        const comparisonPeriodKey =
          viewMode === "monthly"
            ? getMonthYearKey(compMonth, compYear)
            : `Q${compQuarter}-${compYear}`;

        // Get comparison period data
        const comparisonPeriodData = monthlyData[comparisonPeriodKey] || [];

        // Get previous period for comparison period
        let comparisonPreviousPeriodData: any[] = [];

        if (viewMode === "monthly") {
          // For monthly view, get previous month
          let prevCompMonth = parseInt(compMonth) - 1;
          let prevCompYear = parseInt(compYear);

          if (prevCompMonth === 0) {
            prevCompMonth = 12;
            prevCompYear -= 1;
          }

          const prevCompPeriodKey = getMonthYearKey(
            prevCompMonth.toString().padStart(2, "0"),
            prevCompYear.toString()
          );
          comparisonPreviousPeriodData = monthlyData[prevCompPeriodKey] || [];
        } else {
          // For quarterly view, get previous quarter
          let prevCompQuarter = compQuarter - 1;
          let prevCompYear = parseInt(compYear);

          if (prevCompQuarter === 0) {
            prevCompQuarter = 4;
            prevCompYear -= 1;
          }

          const prevCompPeriodKey = `Q${prevCompQuarter}-${prevCompYear}`;
          comparisonPreviousPeriodData = monthlyData[prevCompPeriodKey] || [];
        }

        // Calculate KPIs for comparison period
        if (comparisonPeriodData.length > 0) {
          // Apply filters to comparison data
          const filteredComparisonData = applyFilters(
            comparisonPeriodData,
            kpiFilters
          );
          const filteredComparisonPreviousData = applyFilters(
            comparisonPreviousPeriodData,
            kpiFilters
          );

          const comparisonData = calculateKPIMetrics(
            filteredComparisonData,
            filteredComparisonPreviousData
          );
          setComparisonKpis(comparisonData);
          setIsComparing(true);
        } else {
          setComparisonKpis({ ...kpiData });
          setIsComparing(false);
        }
      } else {
        // For target comparison, we don't need to fetch different data
        // but we want to mark as comparing for display purposes
        setIsComparing(true);
        setComparisonKpis({ ...kpiData });
      }
    }
  }, [
    month,
    year,
    viewMode,
    activeQuarter,
    monthlyData,
    selectedCompare,
    getComparisonPeriod,
    getMonthYearKey,
    kpiFilters,
    applyFilters,
    kpiDimensionColumns,
  ]);

  // Update available years when date range changes
  useEffect(() => {
    setAvailableYears(generateAvailableYears());
  }, [startDate, endDate, generateAvailableYears]);

  // Handle outside click to close date picker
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

  // Filter KPIs based on selected filter
  const getFilteredKPIs = () => {
    if (selectedShowing === "All KPIs") {
      return calculatedKpis;
    }

    // Filter to show only the selected category
    const filteredData: Record<string, KPI[]> = {};
    const category = selectedShowing.toLowerCase();

    Object.entries(calculatedKpis).forEach(([key, kpis]) => {
      if (key.toLowerCase() === category) {
        filteredData[key] = kpis;
      }
    });

    return filteredData;
  };

  const handleKpiClick = (kpi: KPI) => {
    setSelectedKpi(kpi);
    setIsModalOpen(true);
  };

  // Render month options with disabled state handling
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

    return months.map((m) => {
      // Check if the month is within the date range
      const inRange = isMonthInRange(m.num, year);

      // Check if month is outside end date range
      const isAfterEndDate =
        endDate &&
        parseDateString(endDate) &&
        ((parseInt(year) === parseInt(parseDateString(endDate)!.year) &&
          m.num > parseDateString(endDate)!.month) ||
          parseInt(year) > parseInt(parseDateString(endDate)!.year));

      // Disable if month is out of range or after end date
      const isDisabled = !inRange || isAfterEndDate;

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

  // Get comparison period display name
  const getComparisonPeriodName = () => {
    if (selectedCompare === "Target") {
      return "Target";
    }

    const {
      month: compMonth,
      year: compYear,
      quarter: compQuarter,
    } = getComparisonPeriod();

    if (viewMode === "monthly") {
      return `${getMonthName(compMonth)} ${compYear}`;
    } else {
      return `${getQuarterName(compQuarter)} ${compYear}`;
    }
  };

  // Combine current and comparison data for display
  const combineKpiData = (currentKpis: KPI[], comparisonKpis: KPI[]) => {
    // Even when comparing with Target, we want to mark as comparing
    // so that the column headers display properly
    if (selectedCompare === "Target") {
      return currentKpis.map((kpi) => ({
        ...kpi,
        comparisonValue: "Target", // Add placeholder for target
        difference: "", // Empty difference for target
      }));
    }

    if (!isComparing) {
      return currentKpis;
    }

    return currentKpis.map((kpi) => {
      const matchingCompKpi = comparisonKpis.find(
        (comp) => comp.name === kpi.name
      );
      if (matchingCompKpi) {
        // Calculate difference for numeric values
        let difference = "";

        // Extract numeric values (remove currency symbols, commas, % signs, etc.)
        const currentValueStr = kpi.result.replace(/[$,€£%]/g, "");
        const comparisonValueStr = matchingCompKpi.result.replace(
          /[$,€£%]/g,
          ""
        );

        // Try to parse as numbers
        const currentValue = parseFloat(currentValueStr);
        const comparisonValue = parseFloat(comparisonValueStr);

        // Only calculate difference if both are valid numbers
        if (!isNaN(currentValue) && !isNaN(comparisonValue)) {
          const diff = currentValue - comparisonValue;

          // Format as currency if original value has currency symbol
          if (
            kpi.result.includes("$") ||
            kpi.result.includes("€") ||
            kpi.result.includes("£")
          ) {
            difference =
              diff >= 0
                ? `+$${Math.abs(diff).toFixed(0)}`
                : `-$${Math.abs(diff).toFixed(0)}`;
          }
          // Format as percentage if original value has % symbol
          else if (kpi.result.includes("%")) {
            difference =
              diff >= 0 ? `+${diff.toFixed(2)}%` : `${diff.toFixed(2)}%`;
          }
          // Otherwise just use the number
          else {
            difference =
              diff >= 0 ? `+${diff.toFixed(2)}` : `${diff.toFixed(2)}`;
          }
        }

        return {
          ...kpi,
          comparisonValue: matchingCompKpi.result,
          difference,
        };
      }
      return kpi;
    });
  };

  // Get filtered KPIs based on selected filter
  const filteredKPIs = getFilteredKPIs();
  const profitabilityKPIs =
    selectedCompare === "Target" ||
    (isComparing && selectedCompare !== "Target")
      ? combineKpiData(
          calculatedKpis.profitability || [],
          comparisonKpis.profitability || []
        )
      : calculatedKpis.profitability || [];
  const liquidityKPIs =
    selectedCompare === "Target" ||
    (isComparing && selectedCompare !== "Target")
      ? combineKpiData(
          calculatedKpis.liquidity || [],
          comparisonKpis.liquidity || []
        )
      : calculatedKpis.liquidity || [];
  const efficiencyKPIs =
    selectedCompare === "Target" ||
    (isComparing && selectedCompare !== "Target")
      ? combineKpiData(
          calculatedKpis.efficiency || [],
          comparisonKpis.efficiency || []
        )
      : calculatedKpis.efficiency || [];
  const cashFlowKPIs =
    selectedCompare === "Target" ||
    (isComparing && selectedCompare !== "Target")
      ? combineKpiData(
          calculatedKpis.cashFlow || [],
          comparisonKpis.cashFlow || []
        )
      : calculatedKpis.cashFlow || [];
  const growthKPIs =
    selectedCompare === "Target" ||
    (isComparing && selectedCompare !== "Target")
      ? combineKpiData(calculatedKpis.growth || [], comparisonKpis.growth || [])
      : calculatedKpis.growth || [];

  // Create other KPIs object excluding the main categories
  const otherKPIs: Record<string, KPI[]> = { ...filteredKPIs };
  delete otherKPIs.profitability;
  delete otherKPIs.liquidity;
  delete otherKPIs.efficiency;
  delete otherKPIs.cashFlow;
  delete otherKPIs.growth;

  // Determine which sections should be visible based on the selected filter
  const shouldShowProfitability =
    selectedShowing === "All KPIs" || selectedShowing === "Profitability";
  const shouldShowLiquidity =
    selectedShowing === "All KPIs" || selectedShowing === "Liquidity";
  const shouldShowEfficiency =
    selectedShowing === "All KPIs" || selectedShowing === "Efficiency";
  const shouldShowCashFlow =
    selectedShowing === "All KPIs" || selectedShowing === "Cash Flow";
  const shouldShowGrowth =
    selectedShowing === "All KPIs" || selectedShowing === "Growth";

  return (
    <div className="flex h-screen flex-col">
      {/* Navbar */}

      <div className="flex flex-1 overflow-hidden">
        {/* Main Content */}
        <main className="flex-1 overflow-auto bg-muted p-6">
          <div className="mx-auto max-w-7xl">
            {/* Header */}
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h1 className="text-xl md:text-2xl font-semibold text-foreground">
                  KPIs
                </h1>
                <FeedbackButton
                  feedbackType="component"
                  targetId="kpi-feature"
                  targetName="KPI feature"
                  variant="outline"
                  size="sm"
                  iconOnly
                  className="hidden md:inline-flex"
                />
              </div>

              {/* Desktop Controls */}
              <div className="hidden md:flex items-center space-x-2">
                <FeedbackButton
                  feedbackType="component"
                  targetId="date-selecting-component"
                  targetName="date selecting component"
                  variant="outline"
                  size="sm"
                  iconOnly
                />
                {/* Data Filters Dropdown */}
                <DataFiltersDropdown tableType="kpiDashboard" />
                {/* Date Picker - Desktop Only */}
                <div className="relative date-picker-container hidden md:block">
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
                      <div className="absolute top-full right-0 mt-1 bg-white border border-border rounded-md shadow-lg z-10 flex flex-col w-[320px]">
                        {/* View toggle */}
                        <div className="flex border-b border-border">
                          <button
                            className={cn(
                              "flex-1 py-1.5 text-xs",
                              viewMode === "monthly"
                                ? "bg-[#0074C7]/10 text-[#0074C7] font-medium"
                                : "hover:bg-muted"
                            )}
                            onClick={() =>
                              setViewMode("monthly", "kpi-dashboard")
                            }
                          >
                            Monthly View
                          </button>
                          <button
                            className={cn(
                              "flex-1 py-1.5 text-xs",
                              viewMode === "quarterly"
                                ? "bg-[#0074C7]/10 text-[#0074C7] font-medium"
                                : "hover:bg-muted"
                            )}
                            onClick={() =>
                              setViewMode("quarterly", "kpi-dashboard")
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
                                          handleQuarterChange(
                                            q as 1 | 2 | 3 | 4
                                          );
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

            {/* Desktop Filters */}
            <div className="hidden md:block mb-6">
              <div className="flex items-center justify-between rounded-md bg-white p-3 text-sm">
                <div className="flex items-center space-x-2">
                  <span className="text-muted-foreground">Showing:</span>
                  <div className="relative">
                    <span
                      className="font-medium cursor-pointer flex items-center"
                      onClick={() => setShowingFilter(!showingFilter)}
                    >
                      {selectedShowing} <ChevronDown className="ml-1 h-3 w-3" />
                    </span>

                    {/* Showing filter dropdown */}
                    {showingFilter && (
                      <div className="absolute top-full left-0 mt-1 w-40 rounded-md border bg-card shadow-lg z-10">
                        {[
                          "All KPIs",
                          "Profitability",
                          "Liquidity",
                          "Efficiency",
                          "Cash Flow",
                          "Growth",
                        ].map((option) => (
                          <div
                            key={option}
                            className={`px-3 py-2 text-sm cursor-pointer hover:bg-secondary ${
                              selectedShowing === option
                                ? "bg-secondary font-medium"
                                : ""
                            }`}
                            onClick={() => {
                              setSelectedShowing(option);
                              setShowingFilter(false);
                            }}
                          >
                            {option}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <span className="text-muted-foreground">comparing with</span>
                  <div className="relative">
                    <span
                      className="font-medium cursor-pointer flex items-center"
                      onClick={() => setCompareFilter(!compareFilter)}
                    >
                      {selectedCompare} <ChevronDown className="ml-1 h-3 w-3" />
                    </span>

                    {/* Compare filter dropdown */}
                    {compareFilter && (
                      <div className="absolute top-full left-0 mt-1 w-40 rounded-md border bg-card shadow-lg z-10">
                        {["Target", "Previous Period", "Next Period"].map(
                          (option) => (
                            <div
                              key={option}
                              className={`px-3 py-2 text-sm cursor-pointer hover:bg-secondary ${
                                selectedCompare === option
                                  ? "bg-secondary font-medium"
                                  : ""
                              }`}
                              onClick={() => {
                                setSelectedCompare(option);
                                setCompareFilter(false);
                              }}
                            >
                              {option}
                            </div>
                          )
                        )}
                      </div>
                    )}
                  </div>

                  <FeedbackButton
                    feedbackType="component"
                    targetId="filter-selector-component"
                    targetName="filter selector component"
                    variant="outline"
                    size="sm"
                    iconOnly
                  />
                  {/* Column Configuration Dropdown */}
                  <ColumnConfigDropdown tableType="kpiDashboard" />
                </div>

                {/* Calculate total alerts */}
                {(() => {
                  const totalAlerts = [
                    ...profitabilityKPIs,
                    ...liquidityKPIs,
                    ...efficiencyKPIs,
                    ...cashFlowKPIs,
                    ...growthKPIs,
                    ...Object.values(otherKPIs).flat(),
                  ].filter((kpi) => kpi.alert).length;

                  return totalAlerts > 0 ? (
                    <div className="flex items-center space-x-2 text-red-500">
                      <AlertCircle className="h-4 w-4" />
                      <span className="font-medium">
                        {totalAlerts} alert{totalAlerts !== 1 ? "s" : ""}
                      </span>
                    </div>
                  ) : null;
                })()}
              </div>
            </div>

            {/* Mobile Filter Button */}
            <div className="md:hidden mb-6">
              <button
                onClick={() => setIsFilterModalOpen(true)}
                className="w-full flex items-center justify-between p-3 rounded-md bg-white border border-border"
              >
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-muted-foreground">
                    Filters:
                  </span>
                  <span className="text-sm font-medium">{selectedShowing}</span>
                  <span className="text-sm text-muted-foreground">•</span>
                  <span className="text-sm font-medium">{selectedCompare}</span>
                </div>
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              </button>
            </div>

            {/* Loading State */}
            {isLoading && (
              <div className="overflow-hidden rounded-md border bg-white">
                <LoadingSpinner />
              </div>
            )}

            {/* No Instance Selected State */}
            {noInstanceSelected && !isLoading && !error && (
              <div className="overflow-hidden rounded-md border bg-white p-8 text-center">
                <div className="flex flex-col items-center justify-center">
                  <div className="w-12 h-12 bg-secondary rounded-lg flex items-center justify-center mx-auto mb-4">
                    <User className="w-6 h-6 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-medium text-foreground mb-2">
                    No NetSuite Instance Selected
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    Please select a NetSuite instance from the navbar to view
                    KPI data.
                  </p>
                  <p className="text-sm text-muted-foreground">
                    KPI data is specific to each NetSuite instance and requires
                    an active connection.
                  </p>
                </div>
              </div>
            )}

            {/* Error State */}
            {error && !isLoading && (
              <div className="overflow-hidden rounded-md border bg-white p-8 text-center">
                <div className="flex flex-col items-center justify-center">
                  <AlertCircle className="h-12 w-12 text-red-500 mb-4" />
                  <h3 className="text-lg font-medium text-red-500 mb-2">
                    {noInstanceSelected
                      ? "No NetSuite Instance Selected"
                      : "Error Loading Data"}
                  </h3>
                  <p className="text-muted-foreground">{error}</p>
                  {noInstanceSelected && (
                    <p className="text-sm text-muted-foreground mt-2">
                      Please select a NetSuite instance from the navbar to view
                      KPI data.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* KPI Table - Only show when not loading and no error */}
            {!isLoading && !error && (
              <div className="overflow-x-auto rounded-md border bg-white">
                <div className="min-w-[640px] md:min-w-max px-1">
                  {/* Table Header */}
                  <div className="border-b py-3 text-center text-sm font-medium text-muted-foreground">
                    <div className="text-left pl-8 flex justify-between pr-8">
                      <span>
                        {viewMode === "monthly"
                          ? `${getMonthName(month)} ${year}`
                          : `${getQuarterName(activeQuarter)} ${year}`}
                      </span>
                      {isComparing && selectedCompare !== "Target" && (
                        <span>Comparing with: {getComparisonPeriodName()}</span>
                      )}
                    </div>
                  </div>

                  {/* Profitability Section - Only show if filter matches */}
                  {shouldShowProfitability && profitabilityKPIs.length > 0 && (
                    <ProfitabilitySection
                      data={profitabilityKPIs}
                      period={
                        viewMode === "monthly"
                          ? `${getMonthName(month)} ${year}`
                          : `${getQuarterName(activeQuarter)} ${year}`
                      }
                      onKpiClick={handleKpiClick}
                      isComparing={isComparing && selectedCompare !== "Target"}
                      comparisonPeriod={getComparisonPeriodName()}
                      dimensionColumns={kpiDimensionColumns}
                      dimensionKPIs={dimensionKPIs}
                    />
                  )}

                  {/* Liquidity Section - Only show if filter matches */}
                  {shouldShowLiquidity && liquidityKPIs.length > 0 && (
                    <LiquiditySection
                      data={liquidityKPIs}
                      period={
                        viewMode === "monthly"
                          ? `${getMonthName(month)} ${year}`
                          : `${getQuarterName(activeQuarter)} ${year}`
                      }
                      onKpiClick={handleKpiClick}
                      isComparing={isComparing && selectedCompare !== "Target"}
                      comparisonPeriod={getComparisonPeriodName()}
                      dimensionColumns={kpiDimensionColumns}
                      dimensionKPIs={dimensionKPIs}
                    />
                  )}

                  {/* Efficiency Section - Only show if filter matches */}
                  {shouldShowEfficiency && efficiencyKPIs.length > 0 && (
                    <EfficiencySection
                      data={efficiencyKPIs}
                      period={
                        viewMode === "monthly"
                          ? `${getMonthName(month)} ${year}`
                          : `${getQuarterName(activeQuarter)} ${year}`
                      }
                      onKpiClick={handleKpiClick}
                      isComparing={isComparing && selectedCompare !== "Target"}
                      comparisonPeriod={getComparisonPeriodName()}
                      dimensionColumns={kpiDimensionColumns}
                      dimensionKPIs={dimensionKPIs}
                    />
                  )}

                  {/* Cash Flow Section - Only show if filter matches */}
                  {shouldShowCashFlow && cashFlowKPIs.length > 0 && (
                    <CashFlowSection
                      data={cashFlowKPIs}
                      period={
                        viewMode === "monthly"
                          ? `${getMonthName(month)} ${year}`
                          : `${getQuarterName(activeQuarter)} ${year}`
                      }
                      onKpiClick={handleKpiClick}
                      isComparing={isComparing && selectedCompare !== "Target"}
                      comparisonPeriod={getComparisonPeriodName()}
                      dimensionColumns={kpiDimensionColumns}
                      dimensionKPIs={dimensionKPIs}
                    />
                  )}

                  {/* Growth Section - Only show if filter matches */}
                  {shouldShowGrowth && growthKPIs.length > 0 && (
                    <GrowthSection
                      data={growthKPIs}
                      period={
                        viewMode === "monthly"
                          ? `${getMonthName(month)} ${year}`
                          : `${getQuarterName(activeQuarter)} ${year}`
                      }
                      onKpiClick={handleKpiClick}
                      isComparing={isComparing && selectedCompare !== "Target"}
                      comparisonPeriod={getComparisonPeriodName()}
                      dimensionColumns={kpiDimensionColumns}
                      dimensionKPIs={dimensionKPIs}
                    />
                  )}

                  {/* Render Other KPI Sections - Only if "All KPIs" is selected */}
                  {selectedShowing === "All KPIs" &&
                    Object.entries(otherKPIs).map(([category, kpis], index) => {
                      // Skip sections with no data
                      if (kpis.length === 0) return null;

                      // Determine section letter and color based on category
                      let letter = "";
                      let color = "";

                      switch (category.toLowerCase()) {
                        case "activity":
                          letter = "C";
                          color = "bg-purple-500";
                          break;
                        case "efficiency":
                          letter = "D";
                          color = "bg-blue-50 dark:bg-blue-900/200";
                          break;
                        case "cashflow":
                        case "cash flow":
                          letter = "E";
                          color = "bg-pink-500";
                          break;
                        case "gearing":
                          letter = "F";
                          color = "bg-orange-500";
                          break;
                        case "growth":
                          letter = "G";
                          color = "bg-yellow-50 dark:bg-yellow-900/200";
                          break;
                        case "customer":
                          letter = "H";
                          color = "bg-blue-800";
                          break;
                        default:
                          letter = String.fromCharCode(67 + index); // C, D, E, etc. (since A and B are used)
                          color = "bg-muted0";
                      }

                      return (
                        <KpiSection
                          key={category}
                          letter={letter}
                          title={category.toUpperCase()}
                          color={color}
                          data={kpis}
                          period={
                            viewMode === "monthly"
                              ? `${getMonthName(month)} ${year}`
                              : `${getQuarterName(activeQuarter)} ${year}`
                          }
                          onKpiClick={handleKpiClick}
                          isComparing={
                            isComparing && selectedCompare !== "Target"
                          }
                          comparisonPeriod={getComparisonPeriodName()}
                          dimensionColumns={kpiDimensionColumns}
                          dimensionKPIs={dimensionKPIs}
                        />
                      );
                    })}

                  {/* Footer - only show if there are metrics with asterisks */}
                  {(profitabilityKPIs.some((kpi) => kpi.name.includes("*")) ||
                    liquidityKPIs.some((kpi) => kpi.name.includes("*")) ||
                    efficiencyKPIs.some((kpi) => kpi.name.includes("*")) ||
                    cashFlowKPIs.some((kpi) => kpi.name.includes("*")) ||
                    growthKPIs.some((kpi) => kpi.name.includes("*")) ||
                    Object.values(otherKPIs).some((section) =>
                      section.some((kpi) => kpi.name.includes("*"))
                    )) && (
                    <div className="border-t p-3 text-xs text-muted-foreground">
                      * For this metric, a result below target is favorable
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* No Data State - Show when not loading, no error, but no visible KPIs */}
            {!isLoading &&
              !error &&
              // Check if there are no KPIs to display based on the current filter
              ((selectedShowing === "All KPIs" &&
                profitabilityKPIs.length === 0 &&
                liquidityKPIs.length === 0 &&
                efficiencyKPIs.length === 0 &&
                cashFlowKPIs.length === 0 &&
                growthKPIs.length === 0 &&
                Object.values(otherKPIs).every(
                  (section) => section.length === 0
                )) ||
                (selectedShowing === "Profitability" &&
                  profitabilityKPIs.length === 0) ||
                (selectedShowing === "Liquidity" &&
                  liquidityKPIs.length === 0) ||
                (selectedShowing === "Efficiency" &&
                  efficiencyKPIs.length === 0) ||
                (selectedShowing === "Cash Flow" &&
                  cashFlowKPIs.length === 0) ||
                (selectedShowing === "Growth" && growthKPIs.length === 0)) && (
                <div className="overflow-hidden rounded-md border bg-white p-8 text-center">
                  <div className="flex flex-col items-center justify-center py-8">
                    <FileText className="h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-medium text-foreground mb-2">
                      No Financial Data Available
                    </h3>
                    <p className="text-muted-foreground max-w-md mx-auto">
                      There is no financial data available for the selected
                      period or filter. Please try selecting a different month,
                      year, or filter option.
                    </p>
                  </div>
                </div>
              )}
          </div>
        </main>
      </div>

      {/* KPI Detail Modal */}
      <KpiDetailModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        kpi={selectedKpi}
      />

      {/* Mobile Controls Drawer */}
      <MobileControlsDrawer
        isOpen={isMobileControlsOpen}
        onClose={() => setIsMobileControlsOpen(false)}
        datePicker={
          <div className="relative date-picker-container">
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
                <div className="absolute top-full right-0 mt-1 bg-white border border-border rounded-md shadow-lg z-10 flex flex-col w-[320px]">
                  {/* View toggle */}
                  <div className="flex border-b border-border">
                    <button
                      className={cn(
                        "flex-1 py-1.5 text-xs",
                        viewMode === "monthly"
                          ? "bg-[#0074C7]/10 text-[#0074C7] font-medium"
                          : "hover:bg-muted"
                      )}
                      onClick={() => setViewMode("monthly", "kpi-dashboard")}
                    >
                      Monthly View
                    </button>
                    <button
                      className={cn(
                        "flex-1 py-1.5 text-xs",
                        viewMode === "quarterly"
                          ? "bg-[#0074C7]/10 text-[#0074C7] font-medium"
                          : "hover:bg-muted"
                      )}
                      onClick={() => setViewMode("quarterly", "kpi-dashboard")}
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

      {/* Mobile Filter Options Modal */}
      <FilterOptionsModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        selectedShowing={selectedShowing}
        onShowingChange={setSelectedShowing}
        selectedCompare={selectedCompare}
        onCompareChange={setSelectedCompare}
        totalAlerts={
          [
            ...profitabilityKPIs,
            ...liquidityKPIs,
            ...efficiencyKPIs,
            ...cashFlowKPIs,
            ...growthKPIs,
            ...Object.values(otherKPIs).flat(),
          ].filter((kpi) => kpi.alert).length
        }
      />

      {/* Mobile Dimension Column Modal */}
      <DimensionColumnModal
        isOpen={isDimensionModalOpen}
        onClose={() => setIsDimensionModalOpen(false)}
        kpiName={selectedDimensionKpi?.name || ""}
        dimensions={selectedDimensionKpi?.dimensions || []}
      />
    </div>
  );
}

// Define KpiSection props interface
interface KpiSectionProps {
  letter: string;
  title: string;
  color: string;
  data: KPI[];
  period: string;
  onKpiClick: (kpi: KPI) => void;
  isComparing?: boolean;
  comparisonPeriod?: string;
  dimensionColumns?: DimensionColumnConfig;
  dimensionKPIs?: Record<string, any>;
}

function KpiSection({
  letter,
  title,
  color,
  data,
  period,
  onKpiClick,
  isComparing = false,
  comparisonPeriod = "",
  dimensionColumns,
  dimensionKPIs = {},
}: KpiSectionProps) {
  // Check if we're comparing with Target
  const isTargetComparison = comparisonPeriod === "Target";

  return (
    <div>
      {/* Section Header */}
      <div className="border-b dark:border-gray-600 bg-muted px-4 py-2">
        <div className="flex items-center">
          <div
            className={`mr-2 flex h-6 w-6 items-center justify-center rounded text-xs font-bold text-white ${color}`}
          >
            {letter}
          </div>
          <span className="font-medium text-foreground">{title}</span>

          {/* Show dimension columns headers */}
          {dimensionColumns && dimensionColumns.selectedValues.length > 0 ? (
            <div className="ml-auto flex gap-4">
              {dimensionColumns.selectedValues.map(
                (item: { id: string; name: string }) => (
                  <div
                    key={item.id}
                    className="w-32 text-center text-xs font-medium"
                  >
                    {item.name}
                  </div>
                )
              )}
            </div>
          ) : (
            <>
              {/* Standard period display when not comparing */}
              {period && !isComparing && (
                <div className="ml-auto text-center text-xs font-medium">
                  <div>{period}</div>
                </div>
              )}

              {/* Three-column header when comparing */}
              {period && isComparing && (
                <div className="ml-auto w-[450px] grid grid-cols-3 gap-4 text-center text-xs font-medium">
                  <div>{period}</div>
                  <div>{isTargetComparison ? "Target" : comparisonPeriod}</div>
                  <div>Difference</div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Section Data */}
      {data.map((item, index) => (
        <div
          key={index}
          className={cn(
            "border-b dark:border-gray-600 py-4 text-sm cursor-pointer hover:bg-secondary dark:hover:bg-gray-600 transition-colors",
            index % 2 === 0 ? "bg-white dark:bg-gray-800" : "bg-muted"
          )}
          onClick={() => onKpiClick(item)}
        >
          {/* Metric Name and Result */}
          <div className="flex items-center px-8">
            {/* Metric Name - on the left */}
            <div className="flex items-center flex-1">
              {item.alert && (
                <div className="mr-2 h-2 w-2 rounded-full bg-red-50 dark:bg-red-900/200"></div>
              )}
              <div className="font-medium">{item.name}</div>
            </div>

            {/* Dimension column values */}
            {dimensionColumns && dimensionColumns.selectedValues.length > 0 ? (
              <div className="ml-auto flex gap-4 min-w-0">
                {dimensionColumns.selectedValues.map(
                  (dimValue: { id: string; name: string }) => {
                    // For generic KpiSection, we need to find the right category
                    const categoryData = dimensionKPIs[dimValue.name];
                    if (!categoryData) return null;

                    // Try to find the KPI in any of the categories
                    let kpiData = null;
                    for (const [category, kpis] of Object.entries(
                      categoryData
                    )) {
                      kpiData = (kpis as any[]).find(
                        (kpi: any) => kpi.name === item.name
                      );
                      if (kpiData) break;
                    }

                    return (
                      <div
                        key={dimValue.id}
                        className="w-32 text-center flex-shrink-0"
                      >
                        <span className="font-medium text-lg">
                          {kpiData?.result || "—"}
                        </span>
                      </div>
                    );
                  }
                )}
              </div>
            ) : (
              <>
                {/* Three-column layout for values when comparing */}
                {isComparing && item.comparisonValue ? (
                  <div className="w-[450px] grid grid-cols-3 gap-4">
                    {/* Current month value */}
                    <div className="text-center">
                      <span className="font-medium text-lg">{item.result}</span>
                    </div>

                    {/* Comparison month value */}
                    <div className="text-center">
                      <span className="font-medium text-lg text-muted-foreground">
                        {isTargetComparison ? "—" : item.comparisonValue}
                      </span>
                    </div>

                    {/* Difference */}
                    <div className="text-center">
                      {!isTargetComparison && item.difference && (
                        <span
                          className={`font-medium text-lg ${
                            item.difference.startsWith("+")
                              ? "text-[#0074C7]"
                              : "text-red-500"
                          }`}
                        >
                          {item.difference}
                        </span>
                      )}
                      {isTargetComparison && (
                        <span className="font-medium text-lg text-muted-foreground">
                          —
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  /* Standard single-column layout when not comparing */
                  <div className="w-[300px] flex">
                    {/* Indicator column - fixed position */}
                    <div className="w-[60px] flex justify-center">
                      <div
                        className={cn(
                          "flex items-center justify-center w-7 h-7 rounded-full",
                          item.status === "positive"
                            ? "bg-[#0074C7]/10"
                            : "bg-red-100"
                        )}
                      >
                        {item.direction === "up" ? (
                          <ArrowUp
                            className={cn(
                              "h-3 w-3",
                              item.status === "positive"
                                ? "text-[#0074C7]"
                                : "text-red-600 dark:text-red-400"
                            )}
                          />
                        ) : (
                          <ArrowDown
                            className={cn(
                              "h-3 w-3",
                              item.status === "positive"
                                ? "text-[#0074C7]"
                                : "text-red-600 dark:text-red-400"
                            )}
                          />
                        )}
                      </div>
                    </div>

                    {/* Value column */}
                    <div className="flex-1">
                      <span className="font-medium text-lg">{item.result}</span>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
