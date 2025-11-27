"use client";

import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  Suspense,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import Navbar from "@/components/navbar2";
import { LoadingScreen } from "@/components/ui/loading";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  BarChart3,
  TrendingUp,
  Calendar,
  DollarSign,
  Building2,
  Users,
  Settings,
  Plus,
  Minus,
  ChevronRight,
  Search,
  RefreshCw,
  X,
  Calculator,
} from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { formatCurrency } from "@/lib/utils";
import {
  classifyAccountForForecasting,
  getCategoryFromClassification,
  ClassifiedAccount,
} from "./utils/accountClassification";
import { useForecastMemo } from "./hooks/useForecastMemo";
import { useSaveForecastData } from "./hooks/useSaveForecastData";
import ForecastSidebar from "./components/ForecastSidebar";
import ProfitLossTable from "./components/ProfitLossTable";
import BalanceSheetTable from "./components/BalanceSheetTable";
import CashFlowTable from "./components/CashFlowTable";
import Sidebar from "./components/SidebarForcast";
import RangeTypeDropdown from "./components/RangeTypeDropdown";
import ScenariosDropdown, {
  SCENARIO_CONFIG,
} from "./components/ScenariosDropdown";
import FiscalRangePicker from "./components/FiscalRangePicker";
import DownloadModal from "./components/DownloadModal";
import { ForecastView } from "./components/SidebarForcast";
import { FeedbackButton } from "@/components/ui/feedback-button";
import ForecastDrawer from "./components/ForecastDrawer";
import ForecastControls from "./components/ForecastControls";
import ForecastHeader from "./components/ForecastHeader";
import ForecastTabs from "./components/ForecastTabs";
import Roadmap from "./components/Roadmap";
import BlurryFeature from "@/app/components/blurryFeature";
import NetSuiteExpirationBar from "@/components/netsuite-expiration-bar";
import BudgetFilters from "../budget/components/BudgetFilters";

// Types for forecasting data
interface ForecastEntry {
  accountName: string;
  accountType: string;
  category: string;
  historical: Record<string, number>; // monthYear -> value
  forecasted: Record<string, number>; // monthYear -> forecasted value
  forecastMethod:
    | "manual"
    | "growth"
    | "statistical"
    | "revenue-driven"
    | "moving_average"
    | "linear_regression"
    | "seasonal";
  growthRate?: number;
  classCode?: string;
  normalBalance?: string;
}

interface ForecastData {
  entries: ForecastEntry[];
  forecastPeriods: string[]; // Array of future month-year strings
}

// Balance Sheet MAP from original component (same as in balance-sheet-table.tsx)
const MAP: Record<
  string,
  {
    section: "Assets" | "Liabilities" | "Equity";
    sub: string;
    abbrev: string;
    notation: "+" | "-";
  }
> = {
  // Asset accounts - using actual account types from financial data
  Bank: {
    section: "Assets",
    sub: "Current Assets",
    abbrev: "CASH",
    notation: "+",
  },
  AcctRec: {
    section: "Assets",
    sub: "Current Assets",
    abbrev: "AR",
    notation: "-",
  },
  "Accounts Receivable": {
    section: "Assets",
    sub: "Current Assets",
    abbrev: "AR",
    notation: "-",
  },
  "Trade Receivables": {
    section: "Assets",
    sub: "Current Assets",
    abbrev: "TR",
    notation: "-",
  },
  OthCurrAsset: {
    section: "Assets",
    sub: "Current Assets",
    abbrev: "OCA",
    notation: "+",
  },
  "Other Asset": {
    section: "Assets",
    sub: "Current Assets",
    abbrev: "OCA",
    notation: "+",
  },
  "Other Current Asset": {
    section: "Assets",
    sub: "Current Assets",
    abbrev: "OCA",
    notation: "+",
  },
  FixedAsset: {
    section: "Assets",
    sub: "Non-current Assets",
    abbrev: "FA",
    notation: "+",
  },
  "Fixed Asset": {
    section: "Assets",
    sub: "Non-current Assets",
    abbrev: "FA",
    notation: "+",
  },

  // Liability accounts - using actual account types from financial data
  AcctPay: {
    section: "Liabilities",
    sub: "Current Liabilities",
    abbrev: "AP",
    notation: "-",
  },
  "Accounts Payable": {
    section: "Liabilities",
    sub: "Current Liabilities",
    abbrev: "AP",
    notation: "-",
  },
  CreditCard: {
    section: "Liabilities",
    sub: "Current Liabilities",
    abbrev: "CC",
    notation: "-",
  },
  "Credit Card": {
    section: "Liabilities",
    sub: "Current Liabilities",
    abbrev: "CC",
    notation: "-",
  },
  OthCurrLiab: {
    section: "Liabilities",
    sub: "Current Liabilities",
    abbrev: "OCL",
    notation: "-",
  },
  "Other Current Liability": {
    section: "Liabilities",
    sub: "Current Liabilities",
    abbrev: "OCL",
    notation: "-",
  },
  LongTermLiab: {
    section: "Liabilities",
    sub: "Non-current Liabilities",
    abbrev: "LTD",
    notation: "-",
  },
  "Long Term Liability": {
    section: "Liabilities",
    sub: "Non-current Liabilities",
    abbrev: "LTD",
    notation: "-",
  },

  // Equity accounts
  Equity: { section: "Equity", sub: "Equity", abbrev: "OEQ", notation: "-" },

  // Special account types for calculations
  NI_SUM: { section: "Equity", sub: "Equity", abbrev: "NI", notation: "-" },
  NI_SUM2: { section: "Equity", sub: "Equity", abbrev: "NI2", notation: "-" },
  RE_SUM: { section: "Equity", sub: "Equity", abbrev: "RE", notation: "-" },
};

// Note: Classification rules are now handled by the generic accountClassification utility

// Component that handles search params (wrapped in Suspense)
function ForecastPageWithSearchParams() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [activeSidebarView, setActiveSidebarView] =
    useState<ForecastView>("forecast");
  const [activeOverlay, setActiveOverlay] = useState<ForecastView | null>(null);

  // Handle URL parameters for navigation
  useEffect(() => {
    const view = searchParams.get("view") as ForecastView;
    const overlay = searchParams.get("overlay") as ForecastView;

    console.log("🔍 URL Parameters - view:", view, "overlay:", overlay);

    if (
      view &&
      ["forecast", "roadmap", "microforecast", "scenarios"].includes(view)
    ) {
      console.log("✅ Setting activeSidebarView to:", view);
      setActiveSidebarView(view);
    }

    if (overlay && ["microforecast", "generate-forecast"].includes(overlay)) {
      console.log("✅ Setting activeOverlay to:", overlay);
      setActiveOverlay(overlay);
    }
  }, [searchParams]);

  return (
    <ForecastPageContent
      activeSidebarView={activeSidebarView}
      setActiveSidebarView={setActiveSidebarView}
      activeOverlay={activeOverlay}
      setActiveOverlay={setActiveOverlay}
    />
  );
}

// Main component content (without search params)
function ForecastPageContent({
  activeSidebarView,
  setActiveSidebarView,
  activeOverlay,
  setActiveOverlay,
}: {
  activeSidebarView: ForecastView;
  setActiveSidebarView: (view: ForecastView) => void;
  activeOverlay: ForecastView | null;
  setActiveOverlay: (overlay: ForecastView | null) => void;
}) {
  // Set to false when page is ready for production
  const isUnderConstruction = true;
  const fetchEnabled = !isUnderConstruction;

  const { selectedInstance } = useNetSuiteInstance();
  const [activeTab, setActiveTab] = useState<
    "profit-loss" | "balance-sheet" | "cash-flow"
  >("profit-loss");
  const [previousView, setPreviousView] = useState<ForecastView>("forecast");
  const [viewMode, setViewMode] = useState<"monthly" | "quarterly">("monthly");
  const [startPeriod, setStartPeriod] = useState("May 2025");
  const [forecastPeriods, setForecastPeriods] = useState(6); // Number of future periods to forecast
  const [searchTerm, setSearchTerm] = useState("");
  const [reforecast, setReforecast] = useState(false);
  const [reforecastCellData, setReforecastCellData] = useState<{
    accountName: string;
    accountType: string;
    period: string;
    value: number;
    forecastMethod:
      | "manual"
      | "growth"
      | "statistical"
      | "revenue-driven"
      | "moving_average"
      | "linear_regression"
      | "seasonal";
    growthRate?: number;
    classCode?: string;
    normalBalance?: string;
  } | null>(null);
  const [isReforecasting, setIsReforecasting] = useState(false);

  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    new Set()
  );
  const [selectedAccount, setSelectedAccount] = useState<{
    name: string;
    type: string;
    category: string;
    lastValue: number;
  } | null>(null);
  const [showForecastSidebar, setShowForecastSidebar] = useState(false);
  const [rangeType, setRangeType] = useState<
    "monthly" | "quarterly" | "yearly"
  >("monthly");

  // Data states
  const [allFinancialData, setAllFinancialData] = useState<Record<string, any>>(
    {}
  );
  const [accountsData, setAccountsData] = useState<any[]>([]); // Add accounts data state
  const [forecastData, setForecastData] = useState<ForecastData>({
    entries: [],
    forecastPeriods: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [userId, setUserId] = useState("");
  const [dataSource, setDataSource] = useState<
    "loading" | "supabase" | "forecast" | "none"
  >("loading");
  const [dataError, setDataError] = useState<string | null>(null);
  const [isConvertingData, setIsConvertingData] = useState(false);

  // Ref to prevent infinite re-renders during data conversion
  const isConvertingRef = useRef(false);

  // Add global error handler for Supabase auth errors
  useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      if (
        event.reason &&
        typeof event.reason === "object" &&
        "message" in event.reason
      ) {
        const errorMessage = event.reason.message as string;
        if (
          errorMessage.includes("Failed to fetch") ||
          errorMessage.includes("token")
        ) {
          // Suppress console error for known Supabase auth issues
          event.preventDefault();
          console.warn("Supabase authentication error handled:", errorMessage);
        }
      }
    };

    window.addEventListener("unhandledrejection", handleUnhandledRejection);

    return () => {
      window.removeEventListener(
        "unhandledrejection",
        handleUnhandledRejection
      );
    };
  }, []);

  // Fiscal range picker state
  const [isFiscalRangePickerOpen, setIsFiscalRangePickerOpen] = useState(false);
  const [selectedFiscalYear, setSelectedFiscalYear] = useState("2024/2025");
  const [selectedFiscalMonth, setSelectedFiscalMonth] = useState("Jul");

  // Download modal state
  const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);

  // Cell drawer state
  const [isCellDrawerOpen, setIsCellDrawerOpen] = useState(false);
  const [selectedCellData, setSelectedCellData] = useState<{
    accountName: string;
    accountType: string;
    period: string;
    value: number;
    isHistorical: boolean;
  } | null>(null);

  // State to track data source and prevent period generation when loading saved data
  const [isLoadingFromSavedForecast, setIsLoadingFromSavedForecast] =
    useState(false);

  // Scenario state
  const [selectedScenario, setSelectedScenario] = useState<string>("base-case");

  // Forecast method state - will be set from ForecastControls when forecast is generated
  const [currentForecastMethod, setCurrentForecastMethod] = useState<
    "growth" | "moving_average" | "linear_regression" | "seasonal"
  >("growth");

  // Handle scenario selection
  const handleScenarioSelect = (scenario: string) => {
    setSelectedScenario(scenario);

    // Apply scenario impact to forecast data
    if (forecastData.entries.length > 0) {
      console.log("🔄 Applying scenario impact to forecast data");
      applyScenarioToForecast(scenario);

      // Trigger re-forecasting for ALL periods after scenario change
      const { forecastPeriods } = getDataPeriods();
      const firstForecastPeriod = forecastPeriods[0];

      console.log("🔄 Triggering re-forecasting after scenario change");
      setReforecastCellData({
        accountName: "Scenario Change Trigger",
        accountType: "Scenario Change",
        period: firstForecastPeriod,
        value: 0,
        forecastMethod: "manual", // Use 'manual' as it's a valid type
        classCode: "OTHER",
        normalBalance: "Debit",
      });

      setReforecast(true); // Trigger re-forecasting
    }
  };

  // Apply scenario impact to forecast data
  const applyScenarioToForecast = (scenario: string) => {
    const scenarioConfig =
      SCENARIO_CONFIG[scenario as keyof typeof SCENARIO_CONFIG];
    if (!scenarioConfig) {
      console.warn("⚠️ Unknown scenario:", scenario);
      return;
    }

    console.log("📊 Applying scenario:", scenarioConfig.label);

    // Create a copy of current forecast data
    const updatedForecastData = {
      ...forecastData,
      entries: forecastData.entries.map((entry) => {
        const updatedEntry = { ...entry };

        // Apply scenario impact based on account type
        Object.keys(updatedEntry.forecasted).forEach((period) => {
          let originalValue = updatedEntry.forecasted[period];
          let adjustedValue = originalValue;

          // Apply different multipliers based on account category
          switch (entry.category.toLowerCase()) {
            case "revenue":
            case "sales":
              // Check if revenueGrowth exists in this scenario
              if ("revenueGrowth" in scenarioConfig.impact) {
                adjustedValue =
                  originalValue * scenarioConfig.impact.revenueGrowth;
              }
              break;

            case "cost of goods sold":
            case "cogs":
              // Check if costReduction exists in this scenario
              if ("costReduction" in scenarioConfig.impact) {
                adjustedValue =
                  originalValue * scenarioConfig.impact.costReduction;
              }
              break;

            case "accounts receivable":
            case "ar":
              // Apply collection days impact
              if ("collectionDays" in scenarioConfig.impact) {
                const collectionRatio =
                  scenarioConfig.impact.collectionDays / 60; // Base case is 60 days
                adjustedValue = originalValue * collectionRatio;
              }
              break;

            case "accounts payable":
            case "ap":
              // Apply payment days impact
              if ("paymentDays" in scenarioConfig.impact) {
                const paymentRatio = scenarioConfig.impact.paymentDays / 30; // Base case is 30 days
                adjustedValue = originalValue * paymentRatio;
              }
              break;

            case "operating expenses":
            case "expenses":
              // Check if costIncrease exists in this scenario
              if ("costIncrease" in scenarioConfig.impact) {
                adjustedValue =
                  originalValue * scenarioConfig.impact.costIncrease;
              }
              break;

            default:
              // For other accounts, apply growth rate impact
              if ("growthRate" in scenarioConfig.impact) {
                adjustedValue =
                  originalValue * scenarioConfig.impact.growthRate;
              }
          }

          updatedEntry.forecasted[period] = adjustedValue;
        });

        return updatedEntry;
      }),
    };

    // Update forecast data with scenario adjustments
    setForecastData(updatedForecastData);
    console.log("✅ Scenario applied successfully");
  };

  // Handle fiscal date selection
  const handleFiscalDateSelect = (year: string, month: string) => {
    console.log("📅 Fiscal date selected:", { year, month });
    setSelectedFiscalYear(year);
    setSelectedFiscalMonth(month);
    setIsFiscalRangePickerOpen(false);

    // Trigger data refresh with new fiscal period
    if (allFinancialData && Object.keys(allFinancialData).length > 0) {
      console.log("🔄 Refreshing forecast data with new fiscal period");
      // This will trigger a re-render with the new fiscal period
      setForecastData((prev) => ({ ...prev }));
    }
  };

  // Handle range type change
  const handleRangeTypeChange = (
    newRangeType: "monthly" | "quarterly" | "yearly"
  ) => {
    console.log("📊 Range type changed:", newRangeType);
    // setRangeType(newRangeType)

    // Trigger data refresh with new range type
    if (allFinancialData && Object.keys(allFinancialData).length > 0) {
      console.log("🔄 Refreshing forecast data with new range type");
      // This will trigger a re-render with the new range type
      // setForecastData(prev => ({ ...prev }))
    }
  };

  // Handle cell drawer open
  const handleCellDrawerOpen = (cellData: {
    accountName: string;
    accountType: string;
    period: string;
    value: number;
    isHistorical: boolean;
  }) => {
    setSelectedCellData(cellData);
    setIsCellDrawerOpen(true);
  };

  // Generate chart data for the selected account (ADVANCED VERSION WITH 5 STRATEGIES)
  const generateChartData = (accountName: string, accountType: string) => {
    // Add safety check for accountName
    if (!accountName) {
      return [];
    }

    // Strategy 1: Try exact match first (for individual accounts)
    const exactMatch = forecastData.entries.find(
      (entry) =>
        entry.accountName === accountName && entry.accountType === accountType
    );

    if (exactMatch) {
      const chartData = allPeriods.map((period) => {
        let value = 0;

        if (exactMatch.historical[period] !== undefined) {
          value = exactMatch.historical[period];
        } else if (exactMatch.forecasted[period] !== undefined) {
          value = exactMatch.forecasted[period];
        }

        return {
          period: formatPeriodForDisplay(period),
          value: Math.abs(value),
        };
      });
      console.log(`  📊 Generated chart data:`, chartData);
      return chartData;
    }

    // Strategy 2: Try partial name match (for accounts with slight name variations)
    const partialMatch = forecastData.entries.find(
      (entry) =>
        (entry.accountName &&
          entry.accountName
            .toLowerCase()
            .includes(accountName.toLowerCase())) ||
        (accountName &&
          accountName
            .toLowerCase()
            .includes(entry.accountName?.toLowerCase() || ""))
    );

    if (partialMatch) {
      console.log(
        `  ✅ Found partial match for: ${accountName} -> ${partialMatch.accountName}`
      );
      const chartData = allPeriods.map((period) => {
        let value = 0;

        if (partialMatch.historical[period] !== undefined) {
          value = partialMatch.historical[period];
        } else if (partialMatch.forecasted[period] !== undefined) {
          value = partialMatch.forecasted[period];
        }

        return {
          period: formatPeriodForDisplay(period),
          value: Math.abs(value),
        };
      });
      console.log(`  📊 Generated chart data:`, chartData);
      return chartData;
    }

    // Strategy 3: Check if this might be a category total by finding accounts in the same category
    // Get all unique categories to understand the actual data structure
    const availableCategories = [
      ...new Set(forecastData.entries.map((e) => e.category)),
    ];

    // Try to find accounts that match this account name as a category
    const categoryMatches = forecastData.entries.filter(
      (entry) =>
        (entry.category &&
          entry.category.toLowerCase() === accountName.toLowerCase()) ||
        (entry.category &&
          entry.category.toLowerCase().includes(accountName.toLowerCase())) ||
        (accountName &&
          accountName
            .toLowerCase()
            .includes(entry.category?.toLowerCase() || ""))
    );

    if (categoryMatches.length > 0) {
      console.log(
        `  ✅ Found category matches for: ${accountName} (${categoryMatches.length} accounts)`
      );
      // This appears to be a category total, aggregate all matching accounts
      const chartData = allPeriods.map((period) => {
        const totalValue = categoryMatches.reduce((sum, entry) => {
          let entryValue = 0;

          if (entry.historical[period] !== undefined) {
            entryValue = entry.historical[period];
          } else if (entry.forecasted[period] !== undefined) {
            entryValue = entry.forecasted[period];
          }

          return sum + entryValue;
        }, 0);

        return {
          period: formatPeriodForDisplay(period),
          value: Math.abs(totalValue),
        };
      });
      console.log(`  📊 Generated chart data:`, chartData);
      return chartData;
    }

    // Strategy 4: For computed financial statement totals (like Gross Profit, Net Income)
    if (accountName.toLowerCase().includes("gross profit")) {
      console.log(`  ✅ Generating Gross Profit chart data`);
      const chartData = allPeriods.map((period) => {
        const revenueTotal = forecastData.entries
          .filter(
            (entry) =>
              entry.category && entry.category.toLowerCase().includes("revenue")
          )
          .reduce(
            (sum, entry) =>
              sum + (entry.historical[period] || entry.forecasted[period] || 0),
            0
          );

        const cogsTotal = forecastData.entries
          .filter(
            (entry) =>
              entry.category &&
              (entry.category.toLowerCase().includes("cost") ||
                entry.category.toLowerCase().includes("cogs"))
          )
          .reduce(
            (sum, entry) =>
              sum + (entry.historical[period] || entry.forecasted[period] || 0),
            0
          );

        return {
          period: formatPeriodForDisplay(period),
          value: Math.abs(revenueTotal - cogsTotal),
        };
      });
      console.log(`  📊 Generated chart data:`, chartData);
      return chartData;
    }

    // Strategy 5: Fallback - return sample data to prevent chart errors
    console.log(
      `  ⚠️ No data found for: ${accountName}, returning fallback data`
    );
    const fallbackData = allPeriods.map((period) => ({
      period: formatPeriodForDisplay(period),
      value: 0,
    }));
    console.log(`  📊 Generated fallback chart data:`, fallbackData);
    return fallbackData;
  };

  // Handle download from modal
  const handleDownload = (options: any) => {
    console.log("📊 Download options:", options);

    // Check if we have forecast data to export
    if (
      !forecastData ||
      !forecastData.entries ||
      forecastData.entries.length === 0
    ) {
      console.log("❌ No forecast data available to export");
      return;
    }

    try {
      // Import xlsx dynamically to avoid SSR issues
      import("xlsx")
        .then((XLSX) => {
          // Extract all unique periods from the forecast data entries
          const allPeriodsSet = new Set<string>();

          forecastData.entries.forEach((entry) => {
            // Add historical periods
            Object.keys(entry.historical).forEach((period) => {
              allPeriodsSet.add(period);
            });
            // Add forecasted periods
            Object.keys(entry.forecasted).forEach((period) => {
              allPeriodsSet.add(period);
            });
          });

          // Convert to array and sort chronologically
          const allPeriods = Array.from(allPeriodsSet).sort((a, b) => {
            const [monthA, yearA] = a.split("-");
            const [monthB, yearB] = b.split("-");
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
            const indexA = monthNames.indexOf(monthA.toLowerCase());
            const indexB = monthNames.indexOf(monthB.toLowerCase());

            if (yearA !== yearB) {
              return parseInt(yearA) - parseInt(yearB);
            }
            return indexA - indexB;
          });

          console.log(
            "📅 All available periods from forecast data:",
            allPeriods
          );

          // Filter periods based on modal selection (if provided)
          let selectedPeriods = allPeriods;
          if (
            options &&
            options.periodRange &&
            options.periodRange.length === 2
          ) {
            const startIndex = Math.max(0, options.periodRange[0]);
            const endIndex = Math.min(
              allPeriods.length - 1,
              options.periodRange[1]
            );
            selectedPeriods = allPeriods.slice(startIndex, endIndex + 1);
          }

          // Create workbook
          const workbook = XLSX.utils.book_new();
          // Define statement types and their categories
          const statementTypes = {
            "Profit & Loss": {
              categories: [
                "Revenue",
                "Cost of Goods Sold",
                "Operating Expenses",
              ],
              accountTypes: ["Income", "COGS", "Expense"],
            },
            "Balance Sheet": {
              categories: ["Assets", "Liabilities", "Equity"],
              accountTypes: [
                "Bank",
                "AcctRec",
                "OthCurrAsset",
                "AcctPay",
                "OthCurrLiab",
                "Equity",
              ],
            },
            "Cash Flow": {
              categories: [
                "Operating Activities",
                "Investing Activities",
                "Financing Activities",
              ],
              accountTypes: [
                "Income",
                "COGS",
                "Expense",
                "Bank",
                "AcctRec",
                "AcctPay",
                "OthCurrAsset",
                "OthCurrLiab",
                "Equity",
              ],
            },
          };

          // Create sheets for each statement
          Object.entries(statementTypes).forEach(([statementName, config]) => {
            // Filter entries for this statement
            const statementEntries = forecastData.entries.filter(
              (entry) =>
                config.categories.includes(entry.category) ||
                config.accountTypes.includes(entry.accountType)
            );

            if (statementEntries.length === 0) {
              console.log(`⚠️ No entries found for ${statementName}`);
              return;
            }

            // Create headers for this sheet
            const headers = [
              "Account",
              "Category",
              "Account Type",
              ...selectedPeriods,
            ];

            // Create rows for this sheet
            const rows: string[][] = [];

            statementEntries.forEach((entry) => {
              const row = [
                entry.accountName,
                entry.category,
                entry.accountType,
              ];

              selectedPeriods.forEach((period) => {
                const historicalValue = entry.historical[period];
                const forecastedValue = entry.forecasted[period];
                const value =
                  historicalValue !== undefined
                    ? historicalValue
                    : forecastedValue || 0;
                row.push(value.toString());
              });

              rows.push(row);
            });

            // Create worksheet data
            const worksheetData = [headers, ...rows];

            // Create worksheet
            const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

            // Calculate dynamic column widths based on content
            const calculateColumnWidth = (colIndex: number): number => {
              let maxLength = 0;

              // Check all rows in this column
              for (let row = 0; row < worksheetData.length; row++) {
                const cellValue = worksheetData[row][colIndex];
                if (cellValue !== undefined && cellValue !== null) {
                  let cellLength = cellValue.toString().length;

                  // For number columns (period columns), account for formatted numbers
                  if (colIndex >= 3) {
                    const numValue = parseFloat(cellValue.toString());
                    if (!isNaN(numValue)) {
                      // Add extra space for commas, decimals, and negative signs
                      cellLength = Math.max(cellLength, 15); // Minimum width for numbers
                      if (numValue >= 1000000) cellLength += 2; // Extra space for millions
                      if (numValue >= 1000000000) cellLength += 2; // Extra space for billions
                      if (numValue < 0) cellLength += 1; // Space for negative sign
                    }
                  }

                  maxLength = Math.max(maxLength, cellLength);
                }
              }

              // Add padding and set minimum/maximum widths
              const padding = 3;
              const minWidth = colIndex < 3 ? 12 : 15; // Minimum width for text vs numbers
              const maxWidth = 50; // Maximum width to prevent overly wide columns

              return Math.min(
                Math.max(maxLength + padding, minWidth),
                maxWidth
              );
            };

            // Set column widths dynamically
            const columnWidths = [];
            for (let col = 0; col < worksheetData[0].length; col++) {
              columnWidths.push({ wch: calculateColumnWidth(col) });
            }
            worksheet["!cols"] = columnWidths;

            // Set row heights for better readability
            const rowHeights = [
              { hpt: 25 }, // Header row
              ...rows.map(() => ({ hpt: 20 })), // Data rows
            ];
            worksheet["!rows"] = rowHeights;

            // Add header styling and number formatting
            const range = XLSX.utils.decode_range(worksheet["!ref"] || "A1");

            // Style header row (first row)
            for (let col = range.s.c; col <= range.e.c; col++) {
              const cellAddress = XLSX.utils.encode_cell({ r: 0, c: col });
              if (!worksheet[cellAddress]) continue;

              worksheet[cellAddress].s = {
                font: { bold: true, color: { rgb: "FFFFFF" } },
                fill: { fgColor: { rgb: "4472C4" } },
                alignment: { horizontal: "center", vertical: "center" },
                border: {
                  top: { style: "thin" },
                  bottom: { style: "thin" },
                  left: { style: "thin" },
                  right: { style: "thin" },
                },
              };
            }

            // Style data rows and format numbers
            for (let row = 1; row <= range.e.r; row++) {
              for (let col = range.s.c; col <= range.e.c; col++) {
                const cellAddress = XLSX.utils.encode_cell({ r: row, c: col });
                if (!worksheet[cellAddress]) continue;

                // Add borders to all cells
                worksheet[cellAddress].s = {
                  border: {
                    top: { style: "thin" },
                    bottom: { style: "thin" },
                    left: { style: "thin" },
                    right: { style: "thin" },
                  },
                };

                // Format number columns (period columns starting from column 3)
                if (col >= 3) {
                  const cellValue = worksheet[cellAddress].v;
                  if (
                    typeof cellValue === "number" ||
                    !isNaN(parseFloat(cellValue))
                  ) {
                    const numValue = parseFloat(cellValue.toString());

                    // Choose appropriate number format based on magnitude
                    if (Math.abs(numValue) >= 1000000000) {
                      worksheet[cellAddress].z = '#,##0.0,,,"B"'; // Billions with B suffix
                    } else if (Math.abs(numValue) >= 1000000) {
                      worksheet[cellAddress].z = '#,##0.0,,"M"'; // Millions with M suffix
                    } else if (Math.abs(numValue) >= 1000) {
                      worksheet[cellAddress].z = '#,##0.0,"K"'; // Thousands with K suffix
                    } else {
                      worksheet[cellAddress].z = "#,##0.00"; // Standard format with 2 decimals
                    }

                    worksheet[cellAddress].s = {
                      ...worksheet[cellAddress].s,
                      alignment: { horizontal: "right" },
                    };
                  }
                }
              }
            }

            // Add worksheet to workbook
            XLSX.utils.book_append_sheet(workbook, worksheet, statementName);

            console.log(
              `📊 Created sheet "${statementName}" with ${rows.length} rows`
            );
          });

          // Generate filename
          const dateStr = new Date().toISOString().split("T")[0];
          const rangeType = options?.rangeType || "all";
          const filename = `forecast-${rangeType}-${dateStr}.xlsx`;

          // Download Excel file
          XLSX.writeFile(workbook, filename);
        })
        .catch((error) => {
          // Fallback to CSV if xlsx fails
          exportAsCSV(options);
        });
    } catch (error) {
      console.error("❌ Error exporting forecast data:", error);
    }
  };

  // Fallback CSV export function
  const exportAsCSV = (options: any) => {
    try {
      // Extract all unique periods from the forecast data entries
      const allPeriodsSet = new Set<string>();

      forecastData.entries.forEach((entry) => {
        Object.keys(entry.historical).forEach((period) =>
          allPeriodsSet.add(period)
        );
        Object.keys(entry.forecasted).forEach((period) =>
          allPeriodsSet.add(period)
        );
      });

      const allPeriods = Array.from(allPeriodsSet).sort((a, b) => {
        const [monthA, yearA] = a.split("-");
        const [monthB, yearB] = b.split("-");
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
        const indexA = monthNames.indexOf(monthA.toLowerCase());
        const indexB = monthNames.indexOf(monthB.toLowerCase());

        if (yearA !== yearB) {
          return parseInt(yearA) - parseInt(yearB);
        }
        return indexA - indexB;
      });

      let selectedPeriods = allPeriods;
      if (options && options.periodRange && options.periodRange.length === 2) {
        const startIndex = Math.max(0, options.periodRange[0]);
        const endIndex = Math.min(
          allPeriods.length - 1,
          options.periodRange[1]
        );
        selectedPeriods = allPeriods.slice(startIndex, endIndex + 1);
      }

      const headers = [
        "Account",
        "Category",
        "Account Type",
        ...selectedPeriods,
      ];
      const rows: string[][] = [];

      forecastData.entries.forEach((entry) => {
        const row = [entry.accountName, entry.category, entry.accountType];

        selectedPeriods.forEach((period) => {
          const historicalValue = entry.historical[period];
          const forecastedValue = entry.forecasted[period];
          const value =
            historicalValue !== undefined
              ? historicalValue
              : forecastedValue || 0;
          row.push(value.toString());
        });

        rows.push(row);
      });

      const csvContent = [
        headers.join(","),
        ...rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
      ].join("\n");

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);

      const dateStr = new Date().toISOString().split("T")[0];
      const rangeType = options?.rangeType || "all";
      link.setAttribute("download", `forecast-${rangeType}-${dateStr}.csv`);

      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      console.log("✅ CSV file exported successfully (fallback)");
    } catch (error) {
      console.error("❌ Error exporting forecast data:", error);
    }
  };

  // Generate forecast periods
  const generateForecastPeriods = useCallback(
    (startDate: string, periods: number) => {
      const result = [];
      const [monthName, year] = startDate.split(" ");
      const monthNames = [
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

      let monthIndex = monthNames.indexOf(monthName);
      let currentYear = parseInt(year);

      for (let i = 0; i < periods; i++) {
        result.push(`${monthNames[monthIndex]} ${currentYear}`);
        monthIndex++;
        if (monthIndex >= 12) {
          monthIndex = 0;
          currentYear++;
        }
      }

      return result;
    },
    []
  );

  // Get dynamic periods based on actual data range
  const getDataPeriods = useCallback(() => {
    if (Object.keys(allFinancialData).length === 0) {
      return { historicalPeriods: [], forecastPeriods: [], allPeriods: [] };
    }

    // Get all available periods from financial data and sort chronologically
    const availablePeriods = Object.keys(allFinancialData).sort((a, b) => {
      const [monthA, yearA] = a.split("-");
      const [monthB, yearB] = b.split("-");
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
      const indexA = monthNames.indexOf(monthA.toLowerCase());
      const indexB = monthNames.indexOf(monthB.toLowerCase());

      if (yearA !== yearB) {
        return parseInt(yearA) - parseInt(yearB);
      }
      return indexA - indexB;
    });

    // Separate historical and forecasted periods based on is_historical field
    const historicalPeriods: string[] = [];
    const existingForecastedPeriods: string[] = [];
    console.log("allFinancialData", allFinancialData);

    availablePeriods.forEach((period) => {
      const periodData = allFinancialData[period];
      if (Array.isArray(periodData) && periodData.length > 0) {
        // Check if any item in this period has is_historical field
        const hasHistoricalField = periodData.some(
          (item: any) => item.is_historical !== undefined
        );

        if (hasHistoricalField) {
          // Use is_historical field to determine if period is historical
          const isHistoricalPeriod = periodData.some(
            (item: any) => item.is_historical === true
          );
          if (isHistoricalPeriod) {
            historicalPeriods.push(period);
          } else {
            existingForecastedPeriods.push(period);
          }
        } else {
          // Fallback: treat as historical if no is_historical field (backward compatibility)
          historicalPeriods.push(period);
        }
      } else {
        // Fallback: treat as historical if no data
        historicalPeriods.push(period);
      }
    });

    // Only generate new forecast periods if NOT loading from saved forecast data
    const forecastPeriodsGenerated: string[] = [];

    if (!isLoadingFromSavedForecast) {
      // Generate future forecast periods (next 6 months after last historical period)
      const lastHistoricalPeriod =
        historicalPeriods[historicalPeriods.length - 1];

      if (lastHistoricalPeriod) {
        const [lastMonth, lastYear] = lastHistoricalPeriod.split("-");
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

        let monthIndex = monthNames.indexOf(lastMonth.toLowerCase());
        let currentYear = parseInt(lastYear);

        // Generate next 6 months
        for (let i = 0; i < 6; i++) {
          monthIndex++;
          if (monthIndex >= 12) {
            monthIndex = 0;
            currentYear++;
          }
          const newPeriod = `${monthNames[monthIndex]}-${currentYear}`;
          // Only add if it's not already in existingForecastedPeriods
          if (!existingForecastedPeriods.includes(newPeriod)) {
            forecastPeriodsGenerated.push(newPeriod);
          }
        }
      }
    }

    const allPeriods = [
      ...historicalPeriods,
      ...existingForecastedPeriods,
      ...forecastPeriodsGenerated,
    ];

    return {
      historicalPeriods,
      forecastPeriods: [
        ...existingForecastedPeriods,
        ...forecastPeriodsGenerated,
      ],
      allPeriods,
    };
  }, [allFinancialData, isLoadingFromSavedForecast]);

  // Helper function to format period for display (e.g., "january-2024" -> "Jan 2024")
  const formatPeriodForDisplay = (period: string) => {
    const [month, year] = period.split("-");
    const monthNames = {
      january: "Jan",
      february: "Feb",
      march: "Mar",
      april: "Apr",
      may: "May",
      june: "Jun",
      july: "Jul",
      august: "Aug",
      september: "Sep",
      october: "Oct",
      november: "Nov",
      december: "Dec",
    };
    return `${
      monthNames[month.toLowerCase() as keyof typeof monthNames] || month
    } ${year}`;
  };

  // Helper function to compare periods chronologically
  const isPeriodBeforeOrEqual = (period1: string, period2: string): boolean => {
    const [month1, year1] = period1.split("-");
    const [month2, year2] = period2.split("-");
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
    const index1 = monthNames.indexOf(month1.toLowerCase());
    const index2 = monthNames.indexOf(month2.toLowerCase());

    if (year1 !== year2) {
      return parseInt(year1) - parseInt(year2) <= 0;
    }
    return index1 - index2 <= 0;
  };

  // Range filtering and aggregation functions
  const getFilteredAndAggregatedPeriods = useCallback(() => {
    const { historicalPeriods, forecastPeriods, allPeriods } = getDataPeriods();

    // Filter periods based on fiscal date selection
    const startDate = `${selectedFiscalMonth.toLowerCase()}-${
      selectedFiscalYear.split("/")[1]
    }`;
    const filteredPeriods = allPeriods.filter((period) => {
      const [month, year] = period.split("-");
      const periodDate = `${month}-${year}`;
      return isPeriodBeforeOrEqual(startDate, periodDate);
    });

    // Aggregate periods based on range type
    if (rangeType === "monthly") {
      return {
        periods: filteredPeriods,
        displayPeriods: filteredPeriods.map((p) => formatPeriodForDisplay(p)),
        aggregationType: "monthly",
      };
    } else if (rangeType === "quarterly") {
      return aggregateToQuarters(filteredPeriods);
    } else if (rangeType === "yearly") {
      return aggregateToYears(filteredPeriods);
    }

    return {
      periods: filteredPeriods,
      displayPeriods: filteredPeriods.map((p) => formatPeriodForDisplay(p)),
      aggregationType: "monthly",
    };
  }, [getDataPeriods, selectedFiscalMonth, selectedFiscalYear, rangeType]);

  const aggregateToQuarters = (periods: string[]) => {
    const quarterMap: Record<string, string[]> = {};

    periods.forEach((period) => {
      const [month, year] = period.split("-");
      const monthIndex = [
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
      ].indexOf(month.toLowerCase());

      const quarter = Math.floor(monthIndex / 3) + 1;
      const quarterKey = `Q${quarter}-${year}`;

      if (!quarterMap[quarterKey]) {
        quarterMap[quarterKey] = [];
      }
      quarterMap[quarterKey].push(period);
    });

    const aggregatedPeriods = Object.keys(quarterMap).sort((a, b) => {
      const [quarterA, yearA] = a.split("-");
      const [quarterB, yearB] = b.split("-");
      const yearDiff = parseInt(yearA) - parseInt(yearB);
      if (yearDiff !== 0) return yearDiff;
      return parseInt(quarterA.slice(1)) - parseInt(quarterB.slice(1));
    });

    return {
      periods: aggregatedPeriods,
      displayPeriods: aggregatedPeriods,
      aggregationType: "quarterly",
      periodMapping: quarterMap,
    };
  };

  const aggregateToYears = (periods: string[]) => {
    const yearMap: Record<string, string[]> = {};

    periods.forEach((period) => {
      const [, year] = period.split("-");
      if (!yearMap[year]) {
        yearMap[year] = [];
      }
      yearMap[year].push(period);
    });

    const aggregatedPeriods = Object.keys(yearMap).sort(
      (a, b) => parseInt(a) - parseInt(b)
    );

    return {
      periods: aggregatedPeriods,
      displayPeriods: aggregatedPeriods,
      aggregationType: "yearly",
      periodMapping: yearMap,
    };
  };

  const aggregateAccountValues = (entry: any, aggregatedPeriods: any) => {
    if (aggregatedPeriods.aggregationType === "monthly") {
      return entry;
    }

    const aggregatedEntry = { ...entry };
    const { periodMapping } = aggregatedPeriods;

    // Aggregate historical values
    const aggregatedHistorical: Record<string, number> = {};
    Object.entries(periodMapping).forEach(
      ([aggregatedPeriod, originalPeriods]) => {
        const totalValue = (originalPeriods as string[]).reduce(
          (sum, period) => {
            return sum + (entry.historical[period] || 0);
          },
          0
        );
        aggregatedHistorical[aggregatedPeriod] = totalValue;
      }
    );
    aggregatedEntry.historical = aggregatedHistorical;

    // Aggregate forecasted values
    const aggregatedForecasted: Record<string, number> = {};
    Object.entries(periodMapping).forEach(
      ([aggregatedPeriod, originalPeriods]) => {
        const totalValue = (originalPeriods as string[]).reduce(
          (sum, period) => {
            return sum + (entry.forecasted[period] || 0);
          },
          0
        );
        aggregatedForecasted[aggregatedPeriod] = totalValue;
      }
    );
    aggregatedEntry.forecasted = aggregatedForecasted;

    return aggregatedEntry;
  };

  // Categorize account using generic classification system
  const categorizeAccount = (
    accountType: string,
    accountName: string
  ): string => {
    const classification = classifyAccountForForecasting(
      accountName,
      accountType
    );
    return getCategoryFromClassification(classification);
  };

  // Data states matching financials component
  const [startDate, setStartDate] = useState<string | null>(null);
  const [endDate, setEndDate] = useState<string | null>(null);
  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [currentMonthData, setCurrentMonthData] = useState<any[]>([]);

  // Helper functions from financials component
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

  // Helper function to convert financial_data format back to ForecastData format
  const convertFinancialDataToForecastData = (
    financialData: Record<string, any[]>
  ): ForecastData => {
    // Check if financialData is null, undefined, or not an object
    if (
      !financialData ||
      typeof financialData !== "object" ||
      Array.isArray(financialData)
    ) {
      return {
        entries: [],
        forecastPeriods: [],
      };
    }

    const entries: ForecastEntry[] = [];
    const allPeriods = Object.keys(financialData);

    // Group accounts by name and type
    const accountMap = new Map<string, any>();

    allPeriods.forEach((period) => {
      const periodData = financialData[period] || [];

      // Ensure periodData is an array
      if (!Array.isArray(periodData)) {
        return; // Skip this period
      }

      periodData.forEach((item: any) => {
        // Skip Net Income and Retained Earnings as they are calculated
        if (
          item.account_name === "Net Income" ||
          item.account_name === "Retained Earnings"
        ) {
          return;
        }

        const key = `${item.account_name}-${item.account_type}`;
        const value = parseFloat(item.balance) || 0;
        const isHistorical = item.is_historical === true;

        if (!accountMap.has(key)) {
          accountMap.set(key, {
            accountName: item.account_name,
            accountType: item.account_type,
            category: getCategoryFromStatement(
              item.statement,
              item.account_type,
              item.account_name
            ),
            historical: {},
            forecasted: {},
            forecastMethod: "manual",
            classCode: getClassCodeFromAccountType(item.account_type),
            normalBalance: getNormalBalanceFromAccountType(item.account_type),
          });
        }

        const entry = accountMap.get(key);
        if (isHistorical) {
          entry.historical[period] = value;
        } else {
          entry.forecasted[period] = value;
        }
      });
    });

    // Convert map to array
    const forecastEntries = Array.from(accountMap.values());
    console.log("forecastEntries", forecastEntries);

    // Determine forecast periods (periods that have forecasted data)
    const forecastPeriods = allPeriods.filter((period) => {
      return forecastEntries.some(
        (entry) => entry.forecasted[period] !== undefined
      );
    });

    return {
      entries: forecastEntries,
      forecastPeriods,
    };
  };

  // Helper function to get category from statement (improved mapping)
  const getCategoryFromStatement = (
    statement: string,
    accountType?: string,
    accountName?: string
  ): string => {
    if (statement === "Income Statement") {
      // Use account type and name to determine specific category
      if (accountType && accountName) {
        const lowerAccountType = accountType.toLowerCase();
        const lowerAccountName = accountName.toLowerCase();

        if (
          lowerAccountType === "income" ||
          lowerAccountName.includes("revenue") ||
          lowerAccountName.includes("sales")
        ) {
          return "Revenue";
        }
        if (
          lowerAccountType === "cogs" ||
          lowerAccountName.includes("cost") ||
          lowerAccountName.includes("cogs")
        ) {
          return "Cost of Goods Sold";
        }
        if (lowerAccountType === "expense") {
          return "Operating Expenses";
        }
      }
      return "Operating Expenses"; // Default for Income Statement
    }

    // Balance Sheet categories based on account type
    if (statement === "Balance Sheet" && accountType) {
      const lowerAccountType = accountType.toLowerCase();
      const lowerAccountName = accountName?.toLowerCase() || "";

      if (
        lowerAccountType === "bank" ||
        lowerAccountName.includes("checking") ||
        lowerAccountName.includes("cash")
      ) {
        return "Cash & Cash Equivalents";
      }
      if (
        lowerAccountType === "acctrec" ||
        lowerAccountName.includes("receivable")
      ) {
        return "Accounts Receivable";
      }
      if (lowerAccountName.includes("inventory")) {
        return "Inventory";
      }
      if (
        lowerAccountType === "acctpay" ||
        lowerAccountName.includes("payable")
      ) {
        return "Accounts Payable";
      }
      if (
        lowerAccountName.includes("credit") ||
        lowerAccountName.includes("card")
      ) {
        return "Credit Cards";
      }
      if (
        lowerAccountName.includes("debt") ||
        lowerAccountName.includes("loan")
      ) {
        return "Short Term Debt";
      }
      if (
        lowerAccountType === "equity" ||
        lowerAccountName.includes("equity") ||
        lowerAccountName.includes("capital")
      ) {
        return "Equity";
      }
    }

    return "Assets"; // Default for Balance Sheet
  };

  // Helper function to get class code from account type
  const getClassCodeFromAccountType = (accountType: string): string => {
    if (!accountType) return "OTHER";

    switch (accountType) {
      case "Income":
        return "INC";
      case "COGS":
        return "COGS";
      case "Expense":
        return "OPEX";
      case "Bank":
        return "BANK";
      case "AcctRec":
        return "AR";
      case "AcctPay":
        return "AP";
      default:
        return "OTHER";
    }
  };

  // Helper function to get normal balance from account type
  const getNormalBalanceFromAccountType = (accountType: string): string => {
    if (!accountType) return "Debit";

    switch (accountType) {
      case "Income":
        return "Credit";
      case "Expense":
        return "Debit";
      case "COGS":
        return "Debit";
      case "Bank":
        return "Debit";
      case "AcctRec":
        return "Debit";
      case "AcctPay":
        return "Credit";
      default:
        return "Debit";
    }
  };

  // Helper function to determine if a specific account/period is historical based on is_historical field
  const isAccountPeriodHistorical = (
    accountName: string,
    accountType: string,
    period: string
  ): boolean => {
    // First check if we have the data in allFinancialData with is_historical field
    const periodData = allFinancialData[period];
    if (Array.isArray(periodData)) {
      const matchingItem = periodData.find(
        (item: any) =>
          item.account_name === accountName && item.account_type === accountType
      );
      if (matchingItem && matchingItem.is_historical !== undefined) {
        return matchingItem.is_historical === true;
      }
    }

    // Fallback to the old method if is_historical field is not available
    return historicalPeriods.includes(period);
  };

  // Fetch user financial data (exact pattern from financials component)
  useEffect(() => {
    if (!fetchEnabled) {
      console.warn("Forecast fetch skipped: page under construction");
      setIsLoading(false);
      setDataSource("none");
      return;
    }

    const fetchUserAndFinancialData = async () => {
      setIsLoading(true);
      setDataSource("loading");

      try {
        // Get user data from Supabase
        const supabase = createClient();
        const { data: sessionData } = await supabase.auth.getSession();

        if (sessionData.session) {
          const currentUserId = sessionData.session.user.id;
          setUserId(currentUserId);

          // First, try to load existing forecast data
          // try {
          //   const forecastResponse = await fetch(`/api/forecast?userId=${currentUserId}`);
          //   const forecastData = await forecastResponse.json();
          //   console.log("response of forecasted",forecastData)

          //   if (forecastData.success && forecastData.data) {
          //     console.log('📥 === LOADING EXISTING FORECAST DATA ===');
          //     console.log('📊 Loaded forecast data from /api/forecast');

          //     // Set flag to prevent period generation
          //     setIsLoadingFromSavedForecast(true);

          //     // Extract the forecasted_data field from the response
          //     const forecastedData = forecastData.data.forecasted_data;
          //     console.log("forecastedData",forecastedData)
          //     console.log("Type of forecastedData:", typeof forecastedData);

          //     // Check if data needs to be parsed from JSON string
          //     let parsedData = forecastedData;
          //     if (typeof forecastedData === 'string') {
          //       try {
          //         parsedData = JSON.parse(forecastedData);
          //         console.log("Parsed data from JSON string:", parsedData);
          //       } catch (error) {
          //         console.error("Failed to parse JSON string:", error);
          //         parsedData = null;
          //       }
          //     }

          //     // Only convert if we have valid data
          //     if (parsedData && typeof parsedData === 'object' && !Array.isArray(parsedData)) {
          //       // Convert financial_data format back to ForecastData format
          //       const convertedForecastData = convertFinancialDataToForecastData(parsedData);
          //       setForecastData(convertedForecastData);

          //       // Use the data directly since it's now in the same format as financial_data
          //       // But ensure the is_historical field is preserved
          //       setAllFinancialData(parsedData);

          //       setDataSource('forecast');

          //       // Update date settings if available
          //       if (forecastData.data.historical_start_date && forecastData.data.historical_end_date) {
          //         setStartDate(forecastData.data.historical_start_date);
          //         setEndDate(forecastData.data.historical_end_date);
          //       }

          //       console.log('✅ Using existing forecast data');
          //       console.log('📊 Saved data structure:', {
          //         totalPeriods: Object.keys(parsedData).length,
          //         samplePeriod: Object.keys(parsedData)[0],
          //         sampleDataLength: Array.isArray(parsedData[Object.keys(parsedData)[0]])
          //           ? parsedData[Object.keys(parsedData)[0]].length
          //           : 'Not array',
          //         sampleItem: Array.isArray(parsedData[Object.keys(parsedData)[0]])
          //           ? parsedData[Object.keys(parsedData)[0]][0]
          //           : 'No sample'
          //       });

          //       // Debug historical periods determination
          //       const allPeriodsFromData = Object.keys(parsedData);
          //       const samplePeriodData = parsedData[allPeriodsFromData[0]] || [];
          //       const historicalItemsInSample = samplePeriodData.filter((item: any) => item.is_historical === true);
          //       const forecastedItemsInSample = samplePeriodData.filter((item: any) => item.is_historical === false);

          //       console.log('📊 Historical Periods Analysis:', {
          //         allPeriodsFromData,
          //         samplePeriod: allPeriodsFromData[0],
          //         historicalItemsInSample: historicalItemsInSample.length,
          //         forecastedItemsInSample: forecastedItemsInSample.length,
          //         sampleHistoricalItems: historicalItemsInSample.slice(0, 3),
          //         sampleForecastedItems: forecastedItemsInSample.slice(0, 3)
          //       });

          //       return; // Exit early, don't fetch historical data
          //     } else {
          //       // Handle the case when there's no valid forecast data (parsedData is undefined/null)
          //       if (parsedData === null || parsedData === undefined) {
          //         console.log('ℹ️ No saved forecast data found, will fall back to historical data');
          //       } else {
          //         console.error('❌ Invalid forecast data structure:', parsedData);
          //       }
          //       // Continue to fallback to historical data
          //     }
          //   }
          // }
          // catch (error) {
          //   console.error('Error loading forecast data:', error);
          // }

          // Fallback: Fetch historical data if no forecast data exists
          console.log(
            "🔄 No forecast data found, falling back to historical data"
          );

          // Reset flag to allow period generation for historical data
          setIsLoadingFromSavedForecast(false);

          try {
            const response = await fetch(
              `/api/financial-data?userId=${currentUserId}&instanceId=${selectedInstance?.id}`
            );
            const userData = await response.json();
            console.log("userdata", userData);

            if (userData.success && userData.data) {
              // Update date settings based on user data
              if (userData.data.start_date && userData.data.end_date) {
                // Set date range from user preferences
                setStartDate(userData.data.start_date);
                setEndDate(userData.data.end_date);
              }

              // Store all financial data
              if (userData.data.financial_data) {
                setAllFinancialData(userData.data.financial_data);
                // Data is loaded from Supabase (which stores NetSuite data)
                setDataSource("supabase");
              } else {
                // No financial data available
                setDataSource("none");
              }

              // Store accounts data if available
              if (userData.data.accounts) {
                setAccountsData(userData.data.accounts);
                console.log(
                  "Accounts data loaded:",
                  userData.data.accounts.length,
                  "accounts"
                );
              }
            } else {
              setDataError("No financial data available");
              setDataSource("none");
            }
          } catch (error) {
            console.error("Error fetching financial data:", error);
            setDataError(
              "Failed to load financial data. Please try refreshing the page."
            );
            setDataSource("none");
          }
        } else {
          setDataError("Authentication required. Please log in again.");
          setDataSource("none");
        }
      } catch (error) {
        console.error("Error fetching user data:", error);

        // Handle specific authentication errors
        const errorMessage =
          error instanceof Error ? error.message : String(error);
        if (
          errorMessage.includes("Failed to fetch") ||
          errorMessage.includes("NetworkError")
        ) {
          setDataError(
            "Network error. Please check your internet connection and try again."
          );
        } else if (errorMessage.includes("auth")) {
          setDataError("Authentication error. Please log in again.");
        } else {
          setDataError(
            "Failed to authenticate user. Please try refreshing the page."
          );
        }
        setDataSource("none");
      } finally {
        setIsLoading(false);
      }
    };

    fetchUserAndFinancialData();
  }, [fetchEnabled]);

  // Initialize forecast data from historical data (using same pattern as financials)
  const initializeForecastData = useCallback(() => {
    if (Object.keys(allFinancialData).length === 0) return;

    // Don't initialize if we're loading from saved forecast data
    if (isLoadingFromSavedForecast) {
      console.log(
        "🚫 Skipping forecast initialization - loading from saved forecast data"
      );
      return;
    }

    const entries: ForecastEntry[] = [];
    // Use the correct period format that matches historical data
    const {
      forecastPeriods: futurePeriods,
      historicalPeriods,
      allPeriods,
    } = getDataPeriods();
    const periods = futurePeriods;

    // Get all unique accounts from historical data with proper classification
    const accountMap = new Map<
      string,
      {
        accountName: string;
        accountType: string;
        category: string;
        values: Record<string, number>;
        classCode: string;
        normalBalance: string;
      }
    >();

    // Track data processing statistics
    let totalItems = 0;
    let incomeStatementItems = 0;
    let balanceSheetItems = 0;
    let includedItems = 0;
    let excludedItems = 0;

    Object.entries(allFinancialData).forEach(([period, data]) => {
      if (Array.isArray(data)) {
        data.forEach((item: any) => {
          totalItems++;
          const accountName =
            item.account_name ||
            item.accountsearchdisplaynamecopy ||
            "Unknown Account";
          const accountType = item.account_type || "Other";
          const rawBalance = parseFloat(item.balance) || 0;
          const statement = item.statement || "Unknown";

          // Track statement types
          if (statement === "Income Statement") incomeStatementItems++;
          if (statement === "Balance Sheet") balanceSheetItems++;

          // Load all relevant data - we need both Income Statement and Balance Sheet data for calculations
          let includeInTab = true;

          if (includeInTab) {
            includedItems++;
          } else {
            excludedItems++;
            console.log(
              `Excluded item: ${accountName} (${accountType}) - Statement: ${statement}`
            );
          }

          if (!includeInTab) {
            return;
          }

          // Apply generic classification system
          const classification = classifyAccountForForecasting(
            accountName,
            accountType
          );

          // Calculate signed value based on normal balance (same as financials)
          let signedValue = rawBalance;
          if (classification && item.statement === "Income Statement") {
            // Only apply sign corrections to Income Statement accounts
            signedValue =
              classification.normalBalance === "Credit"
                ? -rawBalance
                : rawBalance;
          }
          // Balance Sheet accounts keep their raw balance values (exactly like original balance-sheet-table.tsx)

          const category = categorizeAccount(accountType, accountName);
          const key = `${accountName}-${accountType}`;

          if (!accountMap.has(key)) {
            accountMap.set(key, {
              accountName,
              accountType,
              category,
              values: {},
              classCode: classification.classCode || "OTHER",
              normalBalance: classification.normalBalance || "Debit",
            });
          }

          // Keep period in original format (march-2024) for consistency
          accountMap.get(key)!.values[period] = signedValue;
        });
      }
    });

    // Terminal logging for processing statistics
    if (accountMap.size === 0) {
      console.log(
        `🚨 CRITICAL ERROR [${activeTab?.toUpperCase()}]: No accounts in accountMap! Forecasting will fail completely.`
      );
      return;
    }

    console.log("accountMap", accountMap);

    // Convert to forecast entries, collect by category for processing
    const entriesByCategory: Record<string, any[]> = {};

    accountMap.forEach((account) => {
      if (!entriesByCategory[account.category]) {
        entriesByCategory[account.category] = [];
      }

      // Generate default forecasts using two-tier revenue-driven approach
      // Sort historical values chronologically to get the actual last value
      const historicalEntries = Object.entries(account.values).sort((a, b) => {
        const [monthA, yearA] = a[0].split("-");
        const [monthB, yearB] = b[0].split("-");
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
        const indexA = monthNames.indexOf(monthA.toLowerCase());
        const indexB = monthNames.indexOf(monthB.toLowerCase());

        if (yearA !== yearB) {
          return parseInt(yearA) - parseInt(yearB);
        }
        return indexA - indexB;
      });

      const historicalValues = historicalEntries.map(([_, value]) => value);
      const lastValue =
        historicalValues.length > 0
          ? historicalValues[historicalValues.length - 1]
          : 0;

      // Store account for later processing (we need to process revenue accounts first)
      const accountData = {
        account,
        historicalEntries,
        historicalValues,
        lastValue,
        periods,
      };

      // We'll generate forecasts after collecting all accounts
      entriesByCategory[account.category].push(accountData);
    });

    console.log("entriesByCategory", entriesByCategory);
    // console.log("forecasted data",forecastData)

    // Now apply two-tier revenue-driven forecasting
    const finalEntries: ForecastEntry[] = [];

    // Step 1: Calculate historical ratios
    const totalRevenueByPeriod: Record<string, number> = {};
    const totalCogsByPeriod: Record<string, number> = {};

    // Calculate historical ratios from all collected data
    Object.values(allFinancialData).forEach((periodData: any) => {
      if (Array.isArray(periodData)) {
        let periodRevenue = 0;
        let periodCogs = 0;

        periodData.forEach((item: any) => {
          const balance = Math.abs(parseFloat(item.balance) || 0);
          const accountType = item.account_type?.toLowerCase() || "";
          const accountName = item.account_name?.toLowerCase() || "";

          if (
            accountType === "income" &&
            (accountName.includes("revenue") || accountName.includes("sales"))
          ) {
            periodRevenue += balance;
          } else if (
            accountType === "cogs" ||
            accountName.includes("cost of goods") ||
            accountName.includes("3rd party")
          ) {
            periodCogs += balance;
          }
        });

        // Store period totals for ratio calculation
        const periodKey = Object.keys(allFinancialData).find(
          (key) => allFinancialData[key] === periodData
        );
        console.log("periodKey", periodKey);
        if (periodKey) {
          totalRevenueByPeriod[periodKey] = periodRevenue;
          totalCogsByPeriod[periodKey] = periodCogs;
        }
      }
    });

    // Calculate average COGS to Revenue ratio
    const validPeriods = Object.keys(totalRevenueByPeriod).filter(
      (period) =>
        totalRevenueByPeriod[period] > 0 && totalCogsByPeriod[period] > 0
    );
    const avgCogsRatio =
      validPeriods.length > 0
        ? validPeriods.reduce(
            (sum, period) =>
              sum + totalCogsByPeriod[period] / totalRevenueByPeriod[period],
            0
          ) / validPeriods.length
        : 0.42; // Default 42%

    // Step 2: First, forecast Revenue accounts (Tier 1)
    const forecastedRevenueByPeriod: Record<string, number> = {};
    const originalForecastPeriods = new Set<string>();

    Object.entries(entriesByCategory).forEach(([category, accountDataList]) => {
      accountDataList.forEach((accountData: any) => {
        const { account, lastValue, periods } = accountData;
        const classification = classifyAccountForForecasting(
          account.accountName,
          account.accountType
        );

        if (classification.forecastingCategory === "revenue-driver") {
          // Apply default growth rate to revenue accounts
          const defaultForecasted: Record<string, number> = {};
          periods.forEach((period: string, index: number) => {
            const forecastValue =
              lastValue *
              Math.pow(1 + classification.defaultGrowthRate, index + 1);
            defaultForecasted[period] = forecastValue;

            // Accumulate total forecasted revenue
            forecastedRevenueByPeriod[period] =
              (forecastedRevenueByPeriod[period] || 0) + forecastValue;
          });

          // Move original forecast periods from historical back to forecasted
          const correctedHistorical = { ...account.values };
          const correctedForecasted = { ...defaultForecasted };

          // Remove original forecast periods from historical
          originalForecastPeriods.forEach((period) => {
            if (correctedHistorical[period] !== undefined) {
              delete correctedHistorical[period];
            }
          });

          // Preserve any existing forecasted values that should stay in forecasted
          const existingEntry = forecastData.entries.find(
            (entry) =>
              entry.accountName === account.accountName &&
              entry.accountType === account.accountType
          );

          if (existingEntry) {
            Object.entries(existingEntry.forecasted).forEach(
              ([period, value]) => {
                // If this period is in original forecast periods, keep it in forecasted
                if (originalForecastPeriods.has(period)) {
                  correctedForecasted[period] = value;
                }
              }
            );
          }

          finalEntries.push({
            accountName: account.accountName,
            accountType: account.accountType,
            category: account.category,
            historical: account.values,
            forecasted: correctedForecasted,
            forecastMethod: "growth",
            classCode: account.classCode,
            normalBalance: account.normalBalance,
          });
        }
      });
    });

    // Step 3: Forecast dependent accounts (Tier 2)
    Object.entries(entriesByCategory).forEach(([category, accountDataList]) => {
      accountDataList.forEach((accountData: any) => {
        const { account, lastValue, periods } = accountData;
        const classification = classifyAccountForForecasting(
          account.accountName,
          account.accountType
        );

        if (classification.forecastingCategory !== "revenue-driver") {
          let defaultForecasted: Record<string, number> = {};

          if (classification.forecastingCategory === "revenue-dependent") {
            // Revenue-dependent accounts: Use growth rate approach for individual accounts
            if (classification.ratioType === "cogs-to-revenue") {
              // Use growth rate approach instead of revenue ratio for individual COGS accounts
              periods.forEach((period: string, index: number) => {
                const forecastValue =
                  lastValue *
                  Math.pow(1 + classification.defaultGrowthRate, index + 1);
                defaultForecasted[period] = forecastValue;
              });
            } else if (classification.ratioType === "ar-to-revenue") {
              // Accounts Receivable: Use growth rate approach instead of revenue ratio
              periods.forEach((period: string, index: number) => {
                const forecastValue =
                  lastValue *
                  Math.pow(1 + classification.defaultGrowthRate, index + 1);
                defaultForecasted[period] = forecastValue;
              });
            } else if (classification.ratioType === "ap-to-cogs") {
              // Accounts Payable: Use A/P to COGS ratio
              periods.forEach((period: string) => {
                const forecastedRevenue =
                  forecastedRevenueByPeriod[period] || 0;
                const forecastedCogs = forecastedRevenue * avgCogsRatio;
                defaultForecasted[period] = forecastedCogs * 0.12; // Default 12% A/P to COGS
              });
            } else if (classification.ratioType === "inventory-to-cogs") {
              // Inventory: Use more realistic approach - maintain historical levels with gradual adjustment
              periods.forEach((period: string, index: number) => {
                const forecastedRevenue =
                  forecastedRevenueByPeriod[period] || 0;
                const forecastedCogs = forecastedRevenue * avgCogsRatio;

                // Calculate target inventory based on COGS ratio
                const targetInventory = forecastedCogs * 0.25; // 25% of COGS

                // Use gradual adjustment: start with historical level and gradually move toward target
                const adjustmentFactor = Math.min(0.1 * (index + 1), 1.0); // Max 10% adjustment per period
                const adjustedInventory =
                  lastValue + (targetInventory - lastValue) * adjustmentFactor;

                // Safeguard: Don't let inventory drop below 50% of historical level
                const minimumInventory = lastValue * 0.5;
                const finalInventory = Math.max(
                  adjustedInventory,
                  minimumInventory
                );

                defaultForecasted[period] = finalInventory;
              });
            } else if (classification.ratioType === "oca-to-revenue") {
              // Other Current Assets: Use OCA to Revenue ratio
              periods.forEach((period: string) => {
                const forecastedRevenue =
                  forecastedRevenueByPeriod[period] || 0;
                defaultForecasted[period] = forecastedRevenue * 0.08; // Default 8% OCA to Revenue
              });
            } else if (classification.ratioType === "cc-to-revenue") {
              // Credit Cards: Use CC to Revenue ratio
              periods.forEach((period: string) => {
                const forecastedRevenue =
                  forecastedRevenueByPeriod[period] || 0;
                defaultForecasted[period] = forecastedRevenue * 0.03; // Default 3% CC to Revenue
              });
            } else if (classification.ratioType === "ocl-to-revenue") {
              // Other Current Liabilities: Use OCL to Revenue ratio
              periods.forEach((period: string) => {
                const forecastedRevenue =
                  forecastedRevenueByPeriod[period] || 0;
                defaultForecasted[period] = forecastedRevenue * 0.05; // Default 5% OCL to Revenue
              });
            } else {
              // Fallback for other revenue-dependent accounts
              periods.forEach((period: string, index: number) => {
                const forecastValue =
                  lastValue *
                  Math.pow(1 + classification.defaultGrowthRate, index + 1);
                defaultForecasted[period] = forecastValue;
              });
            }
          } else {
            // Fixed cost accounts: Use classification-specific growth rate
            periods.forEach((period: string, index: number) => {
              const forecastValue =
                lastValue *
                Math.pow(1 + classification.defaultGrowthRate, index + 1);
              defaultForecasted[period] = forecastValue;
            });
          }

          finalEntries.push({
            accountName: account.accountName,
            accountType: account.accountType,
            category: account.category,
            historical: account.values,
            forecasted: defaultForecasted,
            forecastMethod:
              classification.forecastingCategory === "revenue-dependent"
                ? "revenue-driven"
                : "growth",
            classCode: account.classCode,
            normalBalance: account.normalBalance,
          });
        }
      });
    });

    // Step 4: Balance Sheet Balancing (Real-world feature)
    // Ensure Assets = Liabilities + Equity by adjusting Cash as a plug

    periods.forEach((period: string) => {
      let totalAssets = 0;
      let totalLiabilities = 0;
      let totalEquity = 0;
      let cashAccountIndex = -1;

      // Calculate totals for each balance sheet section
      finalEntries.forEach((entry, index) => {
        const classification = classifyAccountForForecasting(
          entry.accountName,
          entry.accountType
        );
        const forecastValue = entry.forecasted[period] || 0;

        if (
          classification.forecastingCategory === "balance-sheet" ||
          classification.forecastingCategory === "revenue-dependent" ||
          (classification.forecastingCategory === "fixed-cost" &&
            entry.category.includes("Asset"))
        ) {
          const category = getCategoryFromClassification(classification);

          if (category === "Assets" || category.includes("Asset")) {
            totalAssets += forecastValue;
            // Track cash account for balancing
            if (classification.classCode === "CASH") {
              cashAccountIndex = index;
            }
          } else if (category === "Liabilities" || category.includes("Liab")) {
            totalLiabilities += forecastValue;
          } else if (category === "Equity") {
            totalEquity += forecastValue;
          }
        }
      });

      // Calculate imbalance
      const liabilitiesAndEquity = totalLiabilities + totalEquity;
      const imbalance = totalAssets - liabilitiesAndEquity;

      // Adjust Cash to balance the sheet - but only use parent cash accounts, not child accounts
      if (cashAccountIndex !== -1 && Math.abs(imbalance) > 1) {
        const cashAccount = finalEntries[cashAccountIndex];
        const currentCash = cashAccount.forecasted[period] || 0;

        // Only use this account for balancing if it's a parent account (not a child)
        // Check if this account name suggests it's a parent account (no "Sub" in name)
        const isParentCashAccount =
          !cashAccount.accountName.toLowerCase().includes("sub") &&
          !cashAccount.accountName.toLowerCase().includes("child") &&
          !cashAccount.accountName.toLowerCase().includes("-");

        if (isParentCashAccount) {
          const adjustedCash = currentCash - imbalance;
          finalEntries[cashAccountIndex].forecasted[period] = adjustedCash;
        } else {
        }
      }
    });

    // Sort finalEntries for proper display order
    const categoryOrder = {
      Revenue: 1,
      "Cost of Goods Sold": 2,
      "Operating Expenses": 3,
      "Other Income": 4,
      "Other Expenses": 5,
      "Tax Expenses": 6,
      // Balance sheet categories
      "Cash & Cash Equivalents": 10,
      "Accounts Receivable": 11,
      Inventory: 12,
      "Other Current Assets": 13,
      "Fixed Assets": 14,
      "Accounts Payable": 20,
      "Credit Cards": 21,
      "Short Term Debt": 22,
      "Other Current Liabilities": 23,
      "Long Term Debt": 24,
      Equity: 30,
      Other: 99,
    };

    const sortedEntries = finalEntries.sort((a, b) => {
      const categoryOrderA =
        categoryOrder[a.category as keyof typeof categoryOrder] || 99;
      const categoryOrderB =
        categoryOrder[b.category as keyof typeof categoryOrder] || 99;

      if (categoryOrderA !== categoryOrderB) {
        return categoryOrderA - categoryOrderB;
      }

      return a.accountName.localeCompare(b.accountName);
    });

    // Show sample of each account type
    const revenueAccounts = sortedEntries.filter(
      (e) => e.category === "Revenue"
    );
    const revenueDrivenAccounts = sortedEntries.filter(
      (e) => e.forecastMethod === "revenue-driven"
    );
    const balanceSheetAccounts = sortedEntries.filter((e) =>
      ["Cash & Cash Equivalents", "Accounts Receivable", "Inventory"].includes(
        e.category
      )
    );

    if (revenueAccounts.length > 0) {
    }

    if (revenueDrivenAccounts.length > 0) {
    }

    if (balanceSheetAccounts.length > 0) {
    }

    console.log(
      `\n✅ ===== FORECAST INITIALIZATION COMPLETE [${activeTab?.toUpperCase()}] =====\n`
    );

    // Fix: Use functional update to get current forecastData state instead of stale closure
    setForecastData((currentForecastData) => {
      console.log("📊 Current forecastData in setForecastData:", {
        currentEntriesCount: currentForecastData.entries.length,
        currentForecastPeriods: currentForecastData.forecastPeriods,
      });

      return {
        entries: sortedEntries,
        forecastPeriods: currentForecastData.forecastPeriods,
      };
    });
  }, [allFinancialData, isLoadingFromSavedForecast]);

  const reForecastingData = useCallback(() => {
    if (Object.keys(allFinancialData).length === 0) return;

    // Don't initialize if we're loading from saved forecast data

    const entries: ForecastEntry[] = [];
    // Use the correct period format that matches historical data
    const {
      forecastPeriods: futurePeriods,
      historicalPeriods,
      allPeriods,
    } = getDataPeriods();

    // Determine which periods to re-forecast based on the trigger type
    let periods: string[];
    let triggerType: string;

    if (
      reforecastCellData?.accountName === "Method Change Trigger" ||
      reforecastCellData?.accountName === "Scenario Change Trigger"
    ) {
      // For method change or scenario change: use last historical period and re-forecast all future periods
      const lastHistoricalPeriod =
        historicalPeriods[historicalPeriods.length - 1];
      triggerType = "method_or_scenario_change";

      // Re-forecast all future periods from the last historical period onwards
      periods = futurePeriods.filter((period) => {
        const [month1, year1] = period.split("-");
        const [month2, year2] = lastHistoricalPeriod.split("-");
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
        const index1 = monthNames.indexOf(month1.toLowerCase());
        const index2 = monthNames.indexOf(month2.toLowerCase());

        if (year1 !== year2) {
          return parseInt(year1) > parseInt(year2);
        }
        return index1 > index2;
      });

      console.log(
        "🔄 Method/Scenario Change: Re-forecasting from last historical period onwards:",
        periods
      );
    } else {
      // For cell edits: use the current changes and re-forecast from edited period onwards
      const lastPeriod =
        reforecastCellData?.period ||
        historicalPeriods[historicalPeriods.length - 1];
      triggerType = "cell_edit";

      // Re-forecast from the edited period onwards
      periods = futurePeriods.filter((period) => {
        const [month1, year1] = period.split("-");
        const [month2, year2] = lastPeriod.split("-");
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
        const index1 = monthNames.indexOf(month1.toLowerCase());
        const index2 = monthNames.indexOf(month2.toLowerCase());

        if (year1 !== year2) {
          return parseInt(year1) > parseInt(year2);
        }
        return index1 > index2;
      });

      console.log(
        "📝 Cell Edit: Re-forecasting from edited period onwards:",
        periods
      );
    }

    // Store lastPeriod for use in the rest of the function
    const lastPeriod =
      reforecastCellData?.period ||
      historicalPeriods[historicalPeriods.length - 1];

    console.log("📅 Final periods to re-forecast:", periods);
    console.log("🎯 Trigger type:", triggerType);

    // Get all unique accounts from historical data with proper classification
    const accountMap = new Map<
      string,
      {
        accountName: string;
        accountType: string;
        category: string;
        values: Record<string, number>;
        classCode: string;
        normalBalance: string;
      }
    >();

    // Track data processing statistics
    let totalItems = 0;
    let incomeStatementItems = 0;
    let balanceSheetItems = 0;
    let includedItems = 0;
    let excludedItems = 0;

    Object.entries(allFinancialData).forEach(([period, data]) => {
      if (Array.isArray(data)) {
        data.forEach((item: any) => {
          totalItems++;
          const accountName =
            item.account_name ||
            item.accountsearchdisplaynamecopy ||
            "Unknown Account";
          const accountType = item.account_type || "Other";
          const rawBalance = parseFloat(item.balance) || 0;
          const statement = item.statement || "Unknown";

          // Track statement types
          if (statement === "Income Statement") incomeStatementItems++;
          if (statement === "Balance Sheet") balanceSheetItems++;

          // Load all relevant data - we need both Income Statement and Balance Sheet data for calculations
          let includeInTab = true;

          if (includeInTab) {
            includedItems++;
          } else {
            excludedItems++;
            console.log(
              `Excluded item: ${accountName} (${accountType}) - Statement: ${statement}`
            );
          }

          if (!includeInTab) {
            return;
          }

          // Apply generic classification system
          const classification = classifyAccountForForecasting(
            accountName,
            accountType
          );

          // Calculate signed value based on normal balance (same as financials)
          let signedValue = rawBalance;
          if (classification && item.statement === "Income Statement") {
            // Only apply sign corrections to Income Statement accounts
            signedValue =
              classification.normalBalance === "Credit"
                ? -rawBalance
                : rawBalance;
          }
          // Balance Sheet accounts keep their raw balance values (exactly like original balance-sheet-table.tsx)

          const category = categorizeAccount(accountType, accountName);
          const key = `${accountName}-${accountType}`;

          if (!accountMap.has(key)) {
            accountMap.set(key, {
              accountName,
              accountType,
              category,
              values: {},
              classCode: classification.classCode || "OTHER",
              normalBalance: classification.normalBalance || "Debit",
            });
          }

          // Keep period in original format (march-2024) for consistency
          accountMap.get(key)!.values[period] = signedValue;
        });
      }
    });
    console.log("last period", lastPeriod);

    forecastData.entries.forEach((element) => {
      const key = `${element.accountName}-${element.accountType}`;

      // Check if this account exists in accountMap
      if (accountMap.has(key)) {
        // Add forecasted values up to the last period of edited cell
        Object.entries(element.forecasted).forEach(([period, value]) => {
          if (isPeriodBeforeOrEqual(period, lastPeriod)) {
            accountMap.get(key)!.values[period] = value;
          }
        });
      }
    });

    // Terminal logging for processing statistics
    if (accountMap.size === 0) {
      console.log(
        `🚨 CRITICAL ERROR [${activeTab?.toUpperCase()}]: No accounts in accountMap! Forecasting will fail completely.`
      );
      return;
    }

    console.log("accountMap", accountMap);

    // Convert to forecast entries, collect by category for processing
    const entriesByCategory: Record<string, any[]> = {};

    accountMap.forEach((account) => {
      if (!entriesByCategory[account.category]) {
        entriesByCategory[account.category] = [];
      }

      // Generate default forecasts using two-tier revenue-driven approach
      // Sort historical values chronologically to get the actual last value
      const historicalEntries = Object.entries(account.values).sort((a, b) => {
        const [monthA, yearA] = a[0].split("-");
        const [monthB, yearB] = b[0].split("-");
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
        const indexA = monthNames.indexOf(monthA.toLowerCase());
        const indexB = monthNames.indexOf(monthB.toLowerCase());

        if (yearA !== yearB) {
          return parseInt(yearA) - parseInt(yearB);
        }
        return indexA - indexB;
      });

      const historicalValues = historicalEntries.map(([_, value]) => value);
      const lastValue =
        historicalValues.length > 0
          ? historicalValues[historicalValues.length - 1]
          : 0;

      // Store account for later processing (we need to process revenue accounts first)
      const accountData = {
        account,
        historicalEntries,
        historicalValues,
        lastValue,
        periods,
      };

      // We'll generate forecasts after collecting all accounts
      entriesByCategory[account.category].push(accountData);
    });

    console.log("entriesByCategory", entriesByCategory);

    // Track original forecast periods before we start processing
    const originalForecastPeriods = new Set<string>();
    forecastData.entries.forEach((entry) => {
      Object.keys(entry.forecasted).forEach((period) => {
        originalForecastPeriods.add(period);
      });
    });
    console.log(
      "Original forecast periods:",
      Array.from(originalForecastPeriods)
    );

    // Now apply two-tier revenue-driven forecasting
    const finalEntries: ForecastEntry[] = [];

    // Step 1: Calculate historical ratios
    const totalRevenueByPeriod: Record<string, number> = {};
    const totalCogsByPeriod: Record<string, number> = {};

    const totalRevenueForecastUntilEditedCell: Record<string, number> = {};
    const totalCogsForecastByPeriodUntilEditedCell: Record<string, number> = {};

    // Calculate totals from forecast data entries for periods before the edited cell
    forecastData.entries.forEach((entry: any) => {
      Object.keys(entry.forecasted)
        .filter((period) => isPeriodBeforeOrEqual(period, lastPeriod))
        .forEach((period) => {
          const balance = Math.abs(entry.forecasted[period] || 0);
          const accountType = entry.accountType?.toLowerCase() || "";
          const accountName = entry.accountName?.toLowerCase() || "";

          if (
            accountType === "income" &&
            (accountName.includes("revenue") || accountName.includes("sales"))
          ) {
            totalRevenueForecastUntilEditedCell[period] =
              (totalRevenueForecastUntilEditedCell[period] || 0) + balance;
          } else if (
            accountType === "cogs" ||
            accountName.includes("cost of goods") ||
            accountName.includes("3rd party")
          ) {
            totalCogsForecastByPeriodUntilEditedCell[period] =
              (totalCogsForecastByPeriodUntilEditedCell[period] || 0) + balance;
          }
        });
    });

    // Calculate historical ratios from all collected data
    Object.values(allFinancialData).forEach((periodData: any) => {
      if (Array.isArray(periodData)) {
        let periodRevenue = 0;
        let periodCogs = 0;

        periodData.forEach((item: any) => {
          const balance = Math.abs(parseFloat(item.balance) || 0);
          const accountType = item.account_type?.toLowerCase() || "";
          const accountName = item.account_name?.toLowerCase() || "";

          if (
            accountType === "income" &&
            (accountName.includes("revenue") || accountName.includes("sales"))
          ) {
            periodRevenue += balance;
          } else if (
            accountType === "cogs" ||
            accountName.includes("cost of goods") ||
            accountName.includes("3rd party")
          ) {
            periodCogs += balance;
          }
        });

        // Store period totals for ratio calculation
        const periodKey = Object.keys(allFinancialData).find(
          (key) => allFinancialData[key] === periodData
        );
        console.log("periodKey", periodKey);
        if (periodKey) {
          totalRevenueByPeriod[periodKey] = periodRevenue;
          totalCogsByPeriod[periodKey] = periodCogs;
        }
      }
    });

    const combinedTotalRevenueByPeriod = {
      ...totalRevenueByPeriod,
      ...totalRevenueForecastUntilEditedCell,
    };
    const combinedTotalCogsByPeriod = {
      ...totalCogsByPeriod,
      ...totalCogsForecastByPeriodUntilEditedCell,
    };

    // Calculate average COGS to Revenue ratio
    const validPeriods = Object.keys(combinedTotalRevenueByPeriod).filter(
      (period) =>
        combinedTotalRevenueByPeriod[period] > 0 &&
        combinedTotalCogsByPeriod[period] > 0
    );
    const avgCogsRatio =
      validPeriods.length > 0
        ? validPeriods.reduce(
            (sum, period) =>
              sum +
              combinedTotalCogsByPeriod[period] /
                combinedTotalRevenueByPeriod[period],
            0
          ) / validPeriods.length
        : 0.42; // Default 42%

    // Step 2: First, forecast Revenue accounts (Tier 1)
    const forecastedRevenueByPeriod: Record<string, number> = {};

    Object.entries(entriesByCategory).forEach(([category, accountDataList]) => {
      accountDataList.forEach((accountData: any) => {
        const { account, lastValue, periods } = accountData;
        const classification = classifyAccountForForecasting(
          account.accountName,
          account.accountType
        );

        if (classification.forecastingCategory === "revenue-driver") {
          // Apply selected forecasting method to revenue accounts
          const defaultForecasted: Record<string, number> = {};

          if (currentForecastMethod === "growth") {
            // Growth rate method
            periods.forEach((period: string, index: number) => {
              const forecastValue =
                lastValue *
                Math.pow(1 + classification.defaultGrowthRate, index + 1);
              defaultForecasted[period] = forecastValue;
              forecastedRevenueByPeriod[period] =
                (forecastedRevenueByPeriod[period] || 0) + forecastValue;
            });
          } else if (currentForecastMethod === "moving_average") {
            // Moving average method
            const historicalValues = Object.values(account.values)
              .filter((val) => val !== 0)
              .map((val) => Number(val) || 0);
            const movingAvgValue = calculateMovingAverage(historicalValues, 3); // 3-period moving average
            periods.forEach((period: string) => {
              defaultForecasted[period] = movingAvgValue;
              forecastedRevenueByPeriod[period] =
                (forecastedRevenueByPeriod[period] || 0) + movingAvgValue;
            });
          } else if (currentForecastMethod === "linear_regression") {
            // Linear regression method
            const historicalValues = Object.values(account.values)
              .filter((val) => val !== 0)
              .map((val) => Number(val) || 0);
            if (historicalValues.length > 1) {
              const trend =
                (historicalValues[historicalValues.length - 1] -
                  historicalValues[0]) /
                (historicalValues.length - 1);
              periods.forEach((period: string, index: number) => {
                const forecastValue = lastValue + trend * (index + 1);
                defaultForecasted[period] = Math.max(forecastValue, 0); // Prevent negative values
                forecastedRevenueByPeriod[period] =
                  (forecastedRevenueByPeriod[period] || 0) +
                  Math.max(forecastValue, 0);
              });
            } else {
              // Fallback to growth rate if insufficient data
              periods.forEach((period: string, index: number) => {
                const forecastValue =
                  lastValue *
                  Math.pow(1 + classification.defaultGrowthRate, index + 1);
                defaultForecasted[period] = Math.max(forecastValue, 0);
                forecastedRevenueByPeriod[period] =
                  (forecastedRevenueByPeriod[period] || 0) +
                  Math.max(forecastValue, 0);
              });
            }
          } else if (currentForecastMethod === "seasonal") {
            // Seasonal method - use historical average with seasonal adjustment
            const historicalValues = Object.values(account.values)
              .filter((val) => val !== 0)
              .map((val) => Number(val) || 0);
            const avgValue =
              historicalValues.reduce(
                (sum: number, val: number) => sum + val,
                0
              ) / historicalValues.length;
            periods.forEach((period: string, index: number) => {
              // Simple seasonal adjustment: vary by ±10% based on period
              const seasonalFactor = 1 + Math.sin((index * Math.PI) / 6) * 0.1; // 6-month cycle
              const forecastValue = avgValue * seasonalFactor;
              defaultForecasted[period] = Math.max(forecastValue, 0);
              forecastedRevenueByPeriod[period] =
                (forecastedRevenueByPeriod[period] || 0) +
                Math.max(forecastValue, 0);
            });
          }

          // Move original forecast periods from historical back to forecasted
          const correctedHistorical = { ...account.values };
          const correctedForecasted = { ...defaultForecasted };

          finalEntries.push({
            accountName: account.accountName,
            accountType: account.accountType,
            category: account.category,
            historical: correctedHistorical,
            forecasted: correctedForecasted,
            forecastMethod: "growth",
            classCode: account.classCode,
            normalBalance: account.normalBalance,
          });
        }
      });
    });

    // Step 3: Forecast dependent accounts (Tier 2)
    Object.entries(entriesByCategory).forEach(([category, accountDataList]) => {
      accountDataList.forEach((accountData: any) => {
        const { account, lastValue, periods } = accountData;
        const classification = classifyAccountForForecasting(
          account.accountName,
          account.accountType
        );

        if (classification.forecastingCategory !== "revenue-driver") {
          let defaultForecasted: Record<string, number> = {};

          if (classification.forecastingCategory === "revenue-dependent") {
            // Revenue-dependent accounts: Use growth rate approach for individual accounts
            if (classification.ratioType === "cogs-to-revenue") {
              // Use growth rate approach instead of revenue ratio for individual COGS accounts
              periods.forEach((period: string, index: number) => {
                const forecastValue =
                  lastValue *
                  Math.pow(1 + classification.defaultGrowthRate, index + 1);
                defaultForecasted[period] = forecastValue;
              });
            } else if (classification.ratioType === "ar-to-revenue") {
              // Accounts Receivable: Use growth rate approach instead of revenue ratio
              periods.forEach((period: string, index: number) => {
                const forecastValue =
                  lastValue *
                  Math.pow(1 + classification.defaultGrowthRate, index + 1);
                defaultForecasted[period] = forecastValue;
              });
            } else if (classification.ratioType === "ap-to-cogs") {
              // Accounts Payable: Use A/P to COGS ratio
              periods.forEach((period: string) => {
                const forecastedRevenue =
                  forecastedRevenueByPeriod[period] || 0;
                const forecastedCogs = forecastedRevenue * avgCogsRatio;
                defaultForecasted[period] = forecastedCogs * 0.12; // Default 12% A/P to COGS
              });
            } else if (classification.ratioType === "inventory-to-cogs") {
              // Inventory: Use more realistic approach - maintain historical levels with gradual adjustment
              periods.forEach((period: string, index: number) => {
                const forecastedRevenue =
                  forecastedRevenueByPeriod[period] || 0;
                const forecastedCogs = forecastedRevenue * avgCogsRatio;

                // Calculate target inventory based on COGS ratio
                const targetInventory = forecastedCogs * 0.25; // 25% of COGS

                // Use gradual adjustment: start with historical level and gradually move toward target
                const adjustmentFactor = Math.min(0.1 * (index + 1), 1.0); // Max 10% adjustment per period
                const adjustedInventory =
                  lastValue + (targetInventory - lastValue) * adjustmentFactor;

                // Safeguard: Don't let inventory drop below 50% of historical level
                const minimumInventory = lastValue * 0.5;
                const finalInventory = Math.max(
                  adjustedInventory,
                  minimumInventory
                );

                defaultForecasted[period] = finalInventory;
              });
            } else if (classification.ratioType === "oca-to-revenue") {
              // Other Current Assets: Use OCA to Revenue ratio
              periods.forEach((period: string) => {
                const forecastedRevenue =
                  forecastedRevenueByPeriod[period] || 0;
                defaultForecasted[period] = forecastedRevenue * 0.08; // Default 8% OCA to Revenue
              });
            } else if (classification.ratioType === "cc-to-revenue") {
              // Credit Cards: Use CC to Revenue ratio
              periods.forEach((period: string) => {
                const forecastedRevenue =
                  forecastedRevenueByPeriod[period] || 0;
                defaultForecasted[period] = forecastedRevenue * 0.03; // Default 3% CC to Revenue
              });
            } else if (classification.ratioType === "ocl-to-revenue") {
              // Other Current Liabilities: Use OCL to Revenue ratio
              periods.forEach((period: string) => {
                const forecastedRevenue =
                  forecastedRevenueByPeriod[period] || 0;
                defaultForecasted[period] = forecastedRevenue * 0.05; // Default 5% OCL to Revenue
              });
            } else {
              // Fallback for other revenue-dependent accounts
              periods.forEach((period: string, index: number) => {
                const forecastValue =
                  lastValue *
                  Math.pow(1 + classification.defaultGrowthRate, index + 1);
                defaultForecasted[period] = forecastValue;
              });
            }
          } else {
            // Fixed cost accounts: Use classification-specific growth rate
            periods.forEach((period: string, index: number) => {
              const forecastValue =
                lastValue *
                Math.pow(1 + classification.defaultGrowthRate, index + 1);
              defaultForecasted[period] = forecastValue;
            });
          }

          // Move original forecast periods from historical back to forecasted
          const correctedHistorical = { ...account.values };
          const correctedForecasted = { ...defaultForecasted };

          finalEntries.push({
            accountName: account.accountName,
            accountType: account.accountType,
            category: account.category,
            historical: correctedHistorical,
            forecasted: correctedForecasted,
            forecastMethod: currentForecastMethod,
            classCode: account.classCode,
            normalBalance: account.normalBalance,
          });
        }
      });
    });

    // Step 4: Balance Sheet Balancing (Real-world feature)
    // Ensure Assets = Liabilities + Equity by adjusting Cash as a plug

    periods.forEach((period: string) => {
      let totalAssets = 0;
      let totalLiabilities = 0;
      let totalEquity = 0;
      let cashAccountIndex = -1;

      // Calculate totals for each balance sheet section
      finalEntries.forEach((entry, index) => {
        const classification = classifyAccountForForecasting(
          entry.accountName,
          entry.accountType
        );
        const forecastValue = entry.forecasted[period] || 0;

        if (
          classification.forecastingCategory === "balance-sheet" ||
          classification.forecastingCategory === "revenue-dependent" ||
          (classification.forecastingCategory === "fixed-cost" &&
            entry.category.includes("Asset"))
        ) {
          const category = getCategoryFromClassification(classification);

          if (category === "Assets" || category.includes("Asset")) {
            totalAssets += forecastValue;
            // Track cash account for balancing
            if (classification.classCode === "CASH") {
              cashAccountIndex = index;
            }
          } else if (category === "Liabilities" || category.includes("Liab")) {
            totalLiabilities += forecastValue;
          } else if (category === "Equity") {
            totalEquity += forecastValue;
          }
        }
      });

      // Calculate imbalance
      const liabilitiesAndEquity = totalLiabilities + totalEquity;
      const imbalance = totalAssets - liabilitiesAndEquity;

      // Adjust Cash to balance the sheet - but only use parent cash accounts, not child accounts
      if (cashAccountIndex !== -1 && Math.abs(imbalance) > 1) {
        const cashAccount = finalEntries[cashAccountIndex];
        const currentCash = cashAccount.forecasted[period] || 0;

        // Only use this account for balancing if it's a parent account (not a child)
        // Check if this account name suggests it's a parent account (no "Sub" in name)
        const isParentCashAccount =
          !cashAccount.accountName.toLowerCase().includes("sub") &&
          !cashAccount.accountName.toLowerCase().includes("child") &&
          !cashAccount.accountName.toLowerCase().includes("-");

        if (isParentCashAccount) {
          const adjustedCash = currentCash - imbalance;
          finalEntries[cashAccountIndex].forecasted[period] = adjustedCash;
        } else {
        }
      }
    });

    // Sort finalEntries for proper display order
    const categoryOrder = {
      Revenue: 1,
      "Cost of Goods Sold": 2,
      "Operating Expenses": 3,
      "Other Income": 4,
      "Other Expenses": 5,
      "Tax Expenses": 6,
      // Balance sheet categories
      "Cash & Cash Equivalents": 10,
      "Accounts Receivable": 11,
      Inventory: 12,
      "Other Current Assets": 13,
      "Fixed Assets": 14,
      "Accounts Payable": 20,
      "Credit Cards": 21,
      "Short Term Debt": 22,
      "Other Current Liabilities": 23,
      "Long Term Debt": 24,
      Equity: 30,
      Other: 99,
    };

    // Move original forecast periods from historical back to forecasted
    const correctedFinalEntries = finalEntries.map((data) => {
      const correctedHistorical = { ...data.historical };
      const correctedForecasted = { ...data.forecasted };

      originalForecastPeriods.forEach((period) => {
        // If this period is in historical but should be in forecasted, move it
        if (correctedHistorical[period] !== undefined) {
          correctedForecasted[period] = correctedHistorical[period];
          delete correctedHistorical[period];
        }
      });

      return {
        ...data,
        historical: correctedHistorical,
        forecasted: correctedForecasted,
      };
    });

    const sortedEntries = correctedFinalEntries.sort((a, b) => {
      const categoryOrderA =
        categoryOrder[a.category as keyof typeof categoryOrder] || 99;
      const categoryOrderB =
        categoryOrder[b.category as keyof typeof categoryOrder] || 99;

      if (categoryOrderA !== categoryOrderB) {
        return categoryOrderA - categoryOrderB;
      }

      return a.accountName.localeCompare(b.accountName);
    });

    // Show sample of each account type
    const revenueAccounts = sortedEntries.filter(
      (e) => e.category === "Revenue"
    );
    const revenueDrivenAccounts = sortedEntries.filter(
      (e) => e.forecastMethod === "revenue-driven"
    );
    const balanceSheetAccounts = sortedEntries.filter((e) =>
      ["Cash & Cash Equivalents", "Accounts Receivable", "Inventory"].includes(
        e.category
      )
    );

    if (revenueAccounts.length > 0) {
    }

    if (revenueDrivenAccounts.length > 0) {
    }

    if (balanceSheetAccounts.length > 0) {
    }

    console.log(
      `\n✅ ===== FORECAST INITIALIZATION COMPLETE [${activeTab?.toUpperCase()}] =====\n`
    );

    // Fix: Use functional update to get current forecastData state instead of stale closure
    setForecastData((currentForecastData) => {
      console.log("📊 Current forecastData in setForecastData:", {
        currentEntriesCount: currentForecastData.entries.length,
        currentForecastPeriods: currentForecastData.forecastPeriods,
      });

      return {
        entries: sortedEntries,
        forecastPeriods: currentForecastData.forecastPeriods,
      };
    });

    console.log("forecasted data", forecastData);
  }, [
    allFinancialData,
    isLoadingFromSavedForecast,
    reforecast,
    forecastData,
    currentForecastMethod,
  ]);

  // Toggle category expansion
  const toggleCategory = (category: string) => {
    setExpandedCategories((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(category)) {
        newSet.delete(category);
      } else {
        newSet.add(category);
      }
      return newSet;
    });
  };

  // Update forecast value
  const updateForecastValue = (
    accountName: string,
    accountType: string,
    period: string,
    value: number
  ) => {
    console.log("📝 === CELL UPDATED - TRIGGERING RE-FORECAST ===");
    console.log("📊 Cell update:", { accountName, accountType, period, value });
    // console.log("forecast data",  forecastData)

    // Update reforecast states to indicate cell has been modified
    setReforecast(true);

    // Find the entry to get forecast method and other details
    const foundEntry = forecastData.entries.find(
      (entry) =>
        entry.accountName === accountName && entry.accountType === accountType
    );

    // Update reforecastCellData with the specific cell information
    if (foundEntry) {
      setReforecastCellData({
        accountName,
        accountType,
        period,
        value,
        forecastMethod: foundEntry.forecastMethod,
        growthRate: foundEntry.growthRate,
        classCode: foundEntry.classCode,
        normalBalance: foundEntry.normalBalance,
      });
    } else {
      // Fallback if entry not found
      setReforecastCellData({
        accountName,
        accountType,
        period,
        value,
        forecastMethod: "manual",
        classCode: "OTHER",
        normalBalance: "Debit",
      });
    }

    setForecastData((prev) => {
      const newData = {
        ...prev,
        entries: prev.entries.map((entry) => {
          if (
            entry.accountName === accountName &&
            entry.accountType === accountType
          ) {
            const updatedEntry = {
              ...entry,
              forecasted: {
                ...entry.forecasted,
                [period]: value,
              },
            };

            // Real-world forecasting behavior: Re-forecast based on method
            if (entry.forecastMethod === "growth" && entry.growthRate) {
              // For growth-based forecasts, recalculate future periods from the updated period
              const updatedForecasted = { ...updatedEntry.forecasted };
              const periods = prev.forecastPeriods;
              const periodIndex = periods.indexOf(period);

              if (periodIndex !== -1) {
                let currentValue = value;
                // Recalculate all future periods after the updated period
                for (let i = periodIndex + 1; i < periods.length; i++) {
                  currentValue = currentValue * (1 + entry.growthRate / 100);
                  updatedForecasted[periods[i]] = currentValue;
                }
                updatedEntry.forecasted = updatedForecasted;
              }
            } else if (entry.forecastMethod === "moving_average") {
              // For moving average forecasts, recalculate based on new historical data
              const historicalValues = Object.values(entry.historical).filter(
                (val) => val !== 0
              );
              const newHistoricalValues = [...historicalValues, value];
              const average =
                newHistoricalValues.reduce((sum, val) => sum + val, 0) /
                newHistoricalValues.length;

              const updatedForecasted = { ...updatedEntry.forecasted };
              prev.forecastPeriods.forEach((forecastPeriod) => {
                if (forecastPeriod !== period) {
                  updatedForecasted[forecastPeriod] = average;
                }
              });
              updatedEntry.forecasted = updatedForecasted;
            } else if (entry.forecastMethod === "linear_regression") {
              // For linear regression forecasts, recalculate trend
              const historicalValues = Object.values(entry.historical).filter(
                (val) => val !== 0
              );
              const newHistoricalValues = [...historicalValues, value];
              if (newHistoricalValues.length >= 2) {
                const trend =
                  (newHistoricalValues[newHistoricalValues.length - 1] -
                    newHistoricalValues[0]) /
                  (newHistoricalValues.length - 1);

                const updatedForecasted = { ...updatedEntry.forecasted };
                prev.forecastPeriods.forEach((forecastPeriod, index) => {
                  if (forecastPeriod !== period) {
                    updatedForecasted[forecastPeriod] = Math.max(
                      value + trend * (index + 1),
                      0
                    );
                  }
                });
                updatedEntry.forecasted = updatedForecasted;
              }
            } else if (entry.forecastMethod === "seasonal") {
              // For seasonal forecasts, maintain seasonal pattern
              const updatedForecasted = { ...updatedEntry.forecasted };
              prev.forecastPeriods.forEach((forecastPeriod) => {
                if (forecastPeriod !== period) {
                  // Use the same seasonal pattern
                  updatedForecasted[forecastPeriod] = value;
                }
              });
              updatedEntry.forecasted = updatedForecasted;
            }
            // Manual forecasts remain unchanged (user override)

            return updatedEntry;
          }
          return entry;
        }),
      };

      // // Real-world behavior: Handle dependent account relationships
      // // Example: If revenue is updated, update COGS if using revenue-driven forecasting
      if (
        accountType === "Income" &&
        accountName.toLowerCase().includes("revenue")
      ) {
        newData.entries = newData.entries.map((entry) => {
          if (
            entry.forecastMethod === "revenue-driven" &&
            (entry.accountType === "COGS" ||
              entry.accountName.toLowerCase().includes("cost"))
          ) {
            // Update dependent accounts based on revenue ratio
            const revenueValue = value;
            const historicalRatio = calculateHistoricalRatio(
              entry,
              accountName,
              accountType
            );
            const newForecasted = { ...entry.forecasted };
            const periods = prev.forecastPeriods;
            const periodIndex = periods.indexOf(period);

            // Update the current period
            newForecasted[period] = revenueValue * historicalRatio;
            console.log(
              `Revenue-driven update for ${
                entry.accountName
              }: ${period} = ${revenueValue} * ${historicalRatio} = ${
                revenueValue * historicalRatio
              }`
            );

            // Re-forecast all future periods for revenue-driven accounts
            if (periodIndex !== -1) {
              let currentRevenueValue = revenueValue;
              for (let i = periodIndex + 1; i < periods.length; i++) {
                // Get the revenue value for this future period (from the updated revenue account)
                const futureRevenueEntry = newData.entries.find(
                  (e) =>
                    e.accountName === accountName &&
                    e.accountType === accountType
                );
                if (
                  futureRevenueEntry &&
                  futureRevenueEntry.forecasted[periods[i]] !== undefined
                ) {
                  currentRevenueValue =
                    futureRevenueEntry.forecasted[periods[i]];
                  newForecasted[periods[i]] =
                    currentRevenueValue * historicalRatio;
                  console.log(
                    `  ${
                      periods[i]
                    }: ${currentRevenueValue} * ${historicalRatio} = ${
                      currentRevenueValue * historicalRatio
                    }`
                  );
                }
              }
            }

            return {
              ...entry,
              forecasted: newForecasted,
            };
          }
          return entry;
        });
      }

      // Handle other revenue-dependent accounts (AR, AP, Inventory, etc.)
      if (
        accountType === "Income" &&
        accountName.toLowerCase().includes("revenue")
      ) {
        newData.entries = newData.entries.map((entry) => {
          const classification = classifyAccountForForecasting(
            entry.accountName,
            entry.accountType
          );

          if (classification.forecastingCategory === "revenue-dependent") {
            const newForecasted = { ...entry.forecasted };
            const periods = prev.forecastPeriods;
            const periodIndex = periods.indexOf(period);

            if (periodIndex !== -1) {
              // Update current period based on revenue ratio
              const revenueValue = value;
              let ratio = 0.6; // Default COGS ratio

              if (classification.ratioType === "cogs-to-revenue") {
                ratio = 0.6; // COGS to Revenue ratio
              } else if (classification.ratioType === "ar-to-revenue") {
                ratio = 0.15; // AR to Revenue ratio (15% of revenue)
              } else if (classification.ratioType === "ap-to-cogs") {
                ratio = 0.12; // AP to COGS ratio (12% of COGS)
              } else if (classification.ratioType === "inventory-to-cogs") {
                ratio = 0.25; // Inventory to COGS ratio (25% of COGS)
              } else if (classification.ratioType === "oca-to-revenue") {
                ratio = 0.08; // Other Current Assets to Revenue ratio
              } else if (classification.ratioType === "cc-to-revenue") {
                ratio = 0.03; // Credit Cards to Revenue ratio
              } else if (classification.ratioType === "ocl-to-revenue") {
                ratio = 0.05; // Other Current Liabilities to Revenue ratio
              }

              // Update current period
              newForecasted[period] = revenueValue * ratio;

              // Re-forecast all future periods
              for (let i = periodIndex + 1; i < periods.length; i++) {
                const futureRevenueEntry = newData.entries.find(
                  (e) =>
                    e.accountName === accountName &&
                    e.accountType === accountType
                );
                if (
                  futureRevenueEntry &&
                  futureRevenueEntry.forecasted[periods[i]] !== undefined
                ) {
                  const futureRevenueValue =
                    futureRevenueEntry.forecasted[periods[i]];
                  newForecasted[periods[i]] = futureRevenueValue * ratio;
                }
              }
            }

            return {
              ...entry,
              forecasted: newForecasted,
            };
          }
          return entry;
        });
      }

      // Auto-save after updating forecast values - use setTimeout to ensure state is updated first
      setTimeout(() => {
        saveForecastData(newData);
      }, 0);

      return newData;
    });
  };

  // Helper function to calculate historical ratio between dependent accounts
  const calculateHistoricalRatio = (
    dependentEntry: ForecastEntry,
    baseAccountName: string,
    baseAccountType: string
  ): number => {
    const baseEntry = forecastData.entries.find(
      (entry) =>
        entry.accountName === baseAccountName &&
        entry.accountType === baseAccountType
    );

    if (!baseEntry) return 0.6; // Default COGS ratio

    const baseValues = Object.values(baseEntry.historical).filter(
      (val) => val !== 0
    );
    const dependentValues = Object.values(dependentEntry.historical).filter(
      (val) => val !== 0
    );

    if (baseValues.length === 0 || dependentValues.length === 0) {
      return 0.6; // Default ratio
    }

    // Calculate average ratio
    const ratios = baseValues
      .map((baseVal, index) => {
        if (dependentValues[index] && baseVal !== 0) {
          return dependentValues[index] / baseVal;
        }
        return 0.6;
      })
      .filter((ratio) => ratio > 0);

    return ratios.length > 0
      ? ratios.reduce((sum, ratio) => sum + ratio, 0) / ratios.length
      : 0.6;
  };

  // Helper function to calculate Net Income for a specific period
  const calculateNetIncomeForPeriod = (
    period: string,
    entries: any[]
  ): number => {
    let netIncome = 0;

    entries.forEach((entry) => {
      let value = 0;

      if (entry.historical && entry.historical[period] !== undefined) {
        value = entry.historical[period];
      } else if (entry.forecasted && entry.forecasted[period] !== undefined) {
        value = entry.forecasted[period];
      }

      // Revenue accounts (negative for income statement)
      if (entry.accountType === "Income") {
        netIncome -= value;
      }
      // Expense accounts (positive for income statement)
      else if (
        entry.accountType === "Expense" ||
        entry.accountType === "COGS"
      ) {
        netIncome += value;
      }
    });

    return netIncome;
  };

  // Helper function to calculate Retained Earnings for a specific period
  const calculateRetainedEarningsForPeriod = (
    period: string,
    entries: any[],
    allPeriods: Set<string>
  ): number => {
    // For simplicity, we'll use a basic calculation
    // In a real implementation, this would be more complex
    const netIncome = calculateNetIncomeForPeriod(period, entries);

    // For now, return a simple calculation
    // This should be enhanced based on your business logic
    return netIncome * 0.8; // Assume 80% retention
  };

  // Apply growth rate to account
  const applyGrowthRate = (
    accountName: string,
    accountType: string,
    growthRate: number
  ) => {
    setForecastData((prev) => ({
      ...prev,
      entries: prev.entries.map((entry) => {
        if (
          entry.accountName === accountName &&
          entry.accountType === accountType
        ) {
          const newForecasted: Record<string, number> = {};
          const historicalValues = Object.values(entry.historical);
          const lastValue = historicalValues[historicalValues.length - 1] || 0;

          let currentValue = lastValue;
          prev.forecastPeriods.forEach((period) => {
            currentValue = currentValue * (1 + growthRate / 100);
            newForecasted[period] = currentValue;
          });

          return {
            ...entry,
            forecasted: newForecasted,
            forecastMethod: "growth",
            growthRate,
          };
        }
        return entry;
      }),
    }));
  };

  // Calculate moving average for forecasting
  const calculateMovingAverage = (
    historicalValues: number[],
    periods: number = 3
  ): number => {
    if (historicalValues.length === 0) return 0;

    // Use the last N periods, or all if less than N
    const recentValues = historicalValues.slice(
      -Math.min(periods, historicalValues.length)
    );
    return (
      recentValues.reduce((sum, val) => sum + val, 0) / recentValues.length
    );
  };

  // Apply statistical forecast to account
  const applyStatisticalForecast = (
    accountName: string,
    accountType: string
  ) => {
    setForecastData((prev) => ({
      ...prev,
      entries: prev.entries.map((entry) => {
        if (
          entry.accountName === accountName &&
          entry.accountType === accountType
        ) {
          const historicalValues = Object.values(entry.historical).filter(
            (val) => val !== 0
          );

          if (historicalValues.length === 0) {
            return entry;
          }

          // Simple moving average for statistical forecast
          const average =
            historicalValues.reduce((sum, val) => sum + val, 0) /
            historicalValues.length;

          const newForecasted: Record<string, number> = {};
          prev.forecastPeriods.forEach((period) => {
            newForecasted[period] = average;
          });

          return {
            ...entry,
            forecasted: newForecasted,
            forecastMethod: "statistical",
          };
        }
        return entry;
      }),
    }));
  };

  // Handle account selection
  const handleAccountSelect = (entry: ForecastEntry) => {
    const historicalValues = Object.values(entry.historical);
    const lastValue = historicalValues[historicalValues.length - 1] || 0;

    setSelectedAccount({
      name: entry.accountName,
      type: entry.accountType,
      category: entry.category,
      lastValue,
    });
    setShowForecastSidebar(true);
  };

  // Refresh data function (from financials component)
  const handleRefresh = async () => {
    setIsLoading(true);
    setDataSource("loading");
    try {
      if (userId) {
        // Try to load forecast data first
        // const forecastResponse = await fetch(`/api/forecast?userId=${userId}`);
        // const forecastData = await forecastResponse.json();
        // if (forecastData.success && forecastData.data) {
        //   // ... (parse and set forecasted data, set isLoadingFromSavedForecast = true)
        //   // (same as in your initial useEffect)
        //   return;
        // }
        // Fallback: load historical data
        setIsLoadingFromSavedForecast(false);
        const response = await fetch(
          `/api/financial-data?userId=${userId}&instanceId=${selectedInstance?.id}`
        );
        const userData = await response.json();
        if (userData.success && userData.data && userData.data.financial_data) {
          setAllFinancialData(userData.data.financial_data);
          setDataError(null);
          setDataSource("supabase");
        } else {
          setDataError("No financial data available");
          setDataSource("none");
        }
      }
    } catch (error) {
      setDataError("Failed to refresh financial data");
      setDataSource("none");
    } finally {
      setIsLoading(false);
    }
  };

  // Export forecast data to CSV
  const exportForecastData = () => {
    const allPeriods = [...historicalPeriods, ...forecastData.forecastPeriods];

    // Create CSV header
    const headers = ["Account", "Category", ...allPeriods];

    // Create CSV rows
    const rows = forecastData.entries.map((entry) => {
      const row = [entry.accountName, entry.category];

      allPeriods.forEach((period) => {
        const historicalValue = entry.historical[period];
        const forecastedValue = entry.forecasted[period];
        const value =
          historicalValue !== undefined
            ? historicalValue
            : forecastedValue || 0;
        row.push(value.toString());
      });

      return row;
    });

    // Convert to CSV string
    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
    ].join("\n");

    // Download CSV
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `forecast-${new Date().toISOString().split("T")[0]}.csv`
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Initialize forecast data when financial data or settings change
  useEffect(() => {
    if (Object.keys(allFinancialData).length > 0) {
      initializeForecastData();
    } else {
      console.log("📊 Financial data not yet loaded...");
    }
  }, [startPeriod, allFinancialData, isLoadingFromSavedForecast]);

  // Trigger re-forecasting when reforecast state changes
  useEffect(() => {
    console.log("🔍 Re-forecasting useEffect triggered with:", {
      reforecast,
      hasReforecastCellData: !!reforecastCellData,
      hasFinancialData: Object.keys(allFinancialData).length > 0,
    });

    if (
      reforecast &&
      reforecastCellData &&
      Object.keys(allFinancialData).length > 0
    ) {
      console.log("🔄 === TRIGGERING RE-FORECASTING ===");
      console.log("📊 Reforecast cell data:", reforecastCellData);

      // Set loading state
      setIsReforecasting(true);

      // Call the re-forecasting function
      reForecastingData();

      // Reset the reforecast flag after processing
      setReforecast(false);

      // Reset loading state after a short delay to allow UI to update
      setTimeout(() => {
        setIsReforecasting(false);
      }, 1000);
    } else {
      console.log("❌ Re-forecasting conditions not met:", {
        reforecast,
        hasReforecastCellData: !!reforecastCellData,
        hasFinancialData: Object.keys(allFinancialData).length > 0,
      });
    }
  }, [reforecast, reforecastCellData, allFinancialData, reForecastingData]);

  // Debug logging for reforecast state changes
  useEffect(() => {
    console.log("🔍 Reforecast state changed:", {
      reforecast,
      hasReforecastCellData: !!reforecastCellData,
      hasFinancialData: Object.keys(allFinancialData).length > 0,
    });

    // If reforecast is true, log the trigger conditions
    if (reforecast) {
      console.log("🎯 Reforecast is TRUE - checking conditions:");
      console.log("  - reforecastCellData exists:", !!reforecastCellData);
      console.log(
        "  - hasFinancialData:",
        Object.keys(allFinancialData).length > 0
      );
      console.log("  - reforecastCellData details:", reforecastCellData);
    }
  }, [reforecast, reforecastCellData, allFinancialData]);

  // Helper function to reset reforecast states
  const resetReforecastStates = () => {
    setReforecast(false);
    setReforecastCellData(null);
  };

  // Function to manually trigger re-forecasting
  const triggerReforecast = () => {
    if (Object.keys(allFinancialData).length > 0) {
      setReforecast(true);
      // Set a default cell data if none exists
      if (!reforecastCellData) {
        setReforecastCellData({
          accountName: "Manual Trigger",
          accountType: "Manual",
          period: "manual",
          value: 0,
          forecastMethod: "manual",
          classCode: "OTHER",
          normalBalance: "Debit",
        });
      }
    } else {
      console.log("❌ No financial data available for re-forecasting");
    }
  };

  const {
    historicalPeriods,
    forecastPeriods: dynamicForecastPeriods,
    allPeriods,
  } = getDataPeriods();

  // Use the forecast memo hook for building structures
  const { buildIncomeStatementStructure, buildBalanceSheetStructure } =
    useForecastMemo({
      forecastData,
      searchTerm,
      allPeriods,
      historicalPeriods,
      allFinancialData,
      isConvertingRef,
      setForecastData,
      convertFinancialDataToForecastData,
      isAccountPeriodHistorical,
    });

  // Use the save forecast data hook
  const { saveForecastData, isSaving } = useSaveForecastData({
    userId,
    allFinancialData,
    historicalPeriods,
    startDate,
    endDate,
    setDataSource,
  });

  // Helper function to extract account number from account name (for fallback logic)
  const extractAccountNumber = (accountName: string): number | null => {
    if (!accountName) return null;
    // Look for patterns like "1000 - Cash" or "1000-Cash" or "1000 Cash"
    const match = accountName.match(/^(\d{3,5})[\s\-]*/);
    if (match) {
      return parseInt(match[1]);
    }
    return null;
  };

  // Comprehensive logging function to trace data flow for any account
  const logAccountDataFlow = (
    targetAccountName: string,
    targetAccountType: string
  ) => {
    console.log(
      `\n🔍 ===== COMPLETE DATA FLOW ANALYSIS FOR: ${targetAccountName} (${targetAccountType}) =====`
    );

    // Step 1: Check raw database data
    console.log("\n📊 STEP 1: RAW DATABASE DATA");
    Object.entries(allFinancialData).forEach(([period, data]) => {
      if (Array.isArray(data)) {
        const matchingItems = data.filter(
          (item: any) =>
            item.account_name === targetAccountName &&
            item.account_type === targetAccountType
        );

        if (matchingItems.length > 0) {
          console.log(
            `📅 ${period}: Found ${matchingItems.length} matching items`
          );
        }
      }
    });

    // Step 2: Check forecast data entry
    console.log("\n📈 STEP 2: FORECAST DATA ENTRY");
    const forecastEntry = forecastData.entries.find(
      (e) =>
        e.accountName === targetAccountName &&
        e.accountType === targetAccountType
    );

    // Step 3: Check what getValue returns for each period
    allPeriods.forEach((period) => {
      const value = buildBalanceSheetStructure.getValue(
        targetAccountName,
        targetAccountType,
        period
      );
      const isHistorical = isAccountPeriodHistorical(
        targetAccountName,
        targetAccountType,
        period
      );
      console.log(
        `  ${period} (${
          isHistorical ? "HISTORICAL" : "FORECAST"
        }): $${value?.toLocaleString()}`
      );
    });

    // Step 4: Check for potential misalignments
    // Check if account exists in all periods
    const periodsWithData = Object.keys(allFinancialData).filter((period) => {
      const data = allFinancialData[period];
      if (Array.isArray(data)) {
        return data.some(
          (item: any) =>
            item.account_name === targetAccountName &&
            item.account_type === targetAccountType
        );
      }
      return false;
    });

    // Check for naming variations
    const allAccountNames = new Set<string>();
    Object.values(allFinancialData).forEach((periodData: any) => {
      if (Array.isArray(periodData)) {
        periodData.forEach((item: any) => {
          if (item.account_type === targetAccountType) {
            allAccountNames.add(item.account_name);
          }
        });
      }
    });

    const similarNames = Array.from(allAccountNames).filter(
      (name) =>
        name.toLowerCase().includes(targetAccountName.toLowerCase()) ||
        targetAccountName.toLowerCase().includes(name.toLowerCase())
    );
  };

  // Make the logging function available globally for debugging
  React.useEffect(() => {
    if (typeof window !== "undefined") {
      (window as any).logAccountDataFlow = logAccountDataFlow;
      console.log(
        "🔍 Debug function available: window.logAccountDataFlow(accountName, accountType)"
      );
    }
  }, [logAccountDataFlow]);

  // Handle forecast method change from settings drawer
  const handleForecastMethodChange = useCallback(
    (
      newMethod: "growth" | "moving_average" | "linear_regression" | "seasonal"
    ) => {
      console.log("🎯 === FORECAST METHOD CHANGE CALLBACK RECEIVED ===");
      console.log("🔄 Forecast method changed to:", newMethod);
      console.log("🔍 Current state before update:", {
        currentForecastMethod,
        reforecast,
        hasReforecastCellData: !!reforecastCellData,
      });

      setCurrentForecastMethod(newMethod);

      // Trigger re-forecasting with the new method
      console.log("🔄 Triggering re-forecasting with new method:", newMethod);
      setReforecast(true);

      // Set a default reforecast cell data to trigger the re-forecasting useEffect
      if (!reforecastCellData) {
        // Get the first forecast period to trigger re-forecasting for ALL periods
        const { forecastPeriods } = getDataPeriods();
        const firstForecastPeriod = forecastPeriods[0] || "january-2025";

        console.log(
          "🔍 Setting reforecastCellData with first forecast period:",
          firstForecastPeriod
        );
        setReforecastCellData({
          accountName: "Method Change Trigger",
          accountType: "Method Change",
          period: firstForecastPeriod,
          value: 0,
          forecastMethod: newMethod,
          classCode: "OTHER",
          normalBalance: "Debit",
        });
      } else {
        console.log(
          "🔍 reforecastCellData already exists, not setting new one"
        );
      }

      console.log("🎯 === FORECAST METHOD CHANGE CALLBACK COMPLETED ===");
    },
    [reforecastCellData, currentForecastMethod]
  );

  // Handle forecast generation from historical data
  const handleForecastGenerated = (forecastData: any) => {
    // Save the generated forecast data to the forecast endpoint
    saveForecastData(forecastData);
    // Update the forecast data state
    setForecastData(forecastData);

    // Update the current forecast method based on the generated forecast data
    if (forecastData.entries && forecastData.entries.length > 0) {
      const firstEntry = forecastData.entries[0];
      if (
        firstEntry.forecastMethod &&
        ["growth", "moving_average", "linear_regression", "seasonal"].includes(
          firstEntry.forecastMethod
        )
      ) {
        setCurrentForecastMethod(firstEntry.forecastMethod);
        console.log(
          "🔄 Updated current forecast method to:",
          firstEntry.forecastMethod
        );

        // Trigger re-forecasting with the new method
        console.log(
          "🔄 Triggering re-forecasting with new method:",
          firstEntry.forecastMethod
        );
        // Set a flag to indicate method change
        setReforecast(true);
      }
    }

    // Note: The saved data will be in the same format as financial_data,
    // so when it's loaded back, it will work directly with the tables
  };

  // Check if we have valid data to display
  const hasFinancialData = Boolean(forecastData.entries?.length);

  const [isSidebarExpanded, setIsSidebarExpanded] = useState(false);

  if (isLoading) {
    return <LoadingScreen />;
  }

  return (
    <div className="flex flex-col h-screen bg-muted">
      {/* <NetSuiteExpirationBar /> */}

      <BlurryFeature
        message="Forecast page under construction"
        subMessage="Forecast analysis feature is currently being developed"
        className={"hidden"}
      >
        <div className="flex flex-1 overflow-hidden">
          <Sidebar
            userId={userId}
            onForecastGenerated={handleForecastGenerated}
            onForecastMethodChange={handleForecastMethodChange}
            isLoading={isLoading}
            activeView={activeSidebarView}
            activeOverlay={activeOverlay}
            previousView={previousView}
            onViewChange={(view) => {
              // If opening an overlay, save the current view and set overlay
              if (view === "microforecast" || view === "generate-forecast") {
                // If the same overlay is already active, close it
                if (activeOverlay === view) {
                  // Don't immediately close - let the component handle its own animation
                  // The component will call onClose after animation completes
                  return;
                } else {
                  // Otherwise, open the new overlay
                  setPreviousView(activeSidebarView);
                  setActiveOverlay(view);
                }
              } else if (activeOverlay !== null) {
                // If we have an active overlay and the view is not an overlay, just close the overlay
                setActiveOverlay(null);
              } else {
                // Only change main content if no overlay is active
                setActiveSidebarView(view);
              }
            }}
            hasFinancialData={Object.keys(allFinancialData).length > 0}
            dataSource={dataSource}
            onSidebarExpandedChange={setIsSidebarExpanded}
          />

          <main className="flex-1 flex flex-col overflow-hidden">
            {activeSidebarView === "roadmap" ? (
              <Roadmap />
            ) : (
              // Forecast content
              <>
                <ForecastHeader
                  isLoading={isLoading}
                  onRefresh={handleRefresh}
                  onExport={() => setIsDownloadModalOpen(true)}
                  onScenarioSelect={handleScenarioSelect}
                  selectedScenario={selectedScenario}
                  onReforecast={triggerReforecast}
                  hasFinancialData={Object.keys(allFinancialData).length > 0}
                  isReforecasting={isReforecasting}
                />

                <ForecastTabs
                  activeTab={activeTab}
                  setActiveTab={setActiveTab}
                  rangeType={rangeType}
                  setRangeType={setRangeType}
                  handleRangeTypeChange={handleRangeTypeChange}
                  isFiscalRangePickerOpen={isFiscalRangePickerOpen}
                  setIsFiscalRangePickerOpen={setIsFiscalRangePickerOpen}
                  selectedFiscalYear={selectedFiscalYear}
                  selectedFiscalMonth={selectedFiscalMonth}
                  handleFiscalDateSelect={handleFiscalDateSelect}
                  buildIncomeStatementStructure={buildIncomeStatementStructure}
                  buildBalanceSheetStructure={buildBalanceSheetStructure}
                  allPeriods={allPeriods}
                  historicalPeriods={historicalPeriods}
                  filteredPeriods={getFilteredAndAggregatedPeriods()}
                  isLoading={isLoading}
                  dataError={dataError}
                  hasFinancialData={hasFinancialData}
                  updateForecastValue={updateForecastValue}
                  handleCellDrawerOpen={handleCellDrawerOpen}
                  accountsData={accountsData}
                  allFinancialData={allFinancialData}
                  forecastData={forecastData}
                />
              </>
            )}
          </main>

          {/* Cell Drawer - Now part of flex layout */}
          <ForecastDrawer
            isOpen={isCellDrawerOpen}
            onOpenChange={setIsCellDrawerOpen}
            selectedCellData={selectedCellData}
            chartData={
              selectedCellData
                ? generateChartData(
                    selectedCellData.accountName,
                    selectedCellData.accountType
                  )
                : []
            }
            tabType={activeTab}
            allPeriods={allPeriods}
            historicalPeriods={historicalPeriods}
          />
        </div>

        {/* Forecast Sidebar */}
        {showForecastSidebar && (
          <ForecastSidebar
            selectedAccount={selectedAccount || undefined}
            onApplyGrowthRate={applyGrowthRate}
            onApplyStatisticalForecast={applyStatisticalForecast}
            onClose={() => setShowForecastSidebar(false)}
            isSidebarExpanded={isSidebarExpanded}
          />
        )}

        {/* Download Modal */}
        <DownloadModal
          isOpen={isDownloadModalOpen}
          onClose={() => setIsDownloadModalOpen(false)}
          onDownload={handleDownload}
          allPeriods={(() => {
            // Extract all unique periods from forecast data
            if (
              !forecastData ||
              !forecastData.entries ||
              forecastData.entries.length === 0
            ) {
              return [];
            }

            const allPeriodsSet = new Set<string>();
            forecastData.entries.forEach((entry) => {
              Object.keys(entry.historical).forEach((period) =>
                allPeriodsSet.add(period)
              );
              Object.keys(entry.forecasted).forEach((period) =>
                allPeriodsSet.add(period)
              );
            });

            // Sort chronologically
            return Array.from(allPeriodsSet).sort((a, b) => {
              const [monthA, yearA] = a.split("-");
              const [monthB, yearB] = b.split("-");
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
              const indexA = monthNames.indexOf(monthA.toLowerCase());
              const indexB = monthNames.indexOf(monthB.toLowerCase());

              if (yearA !== yearB) {
                return parseInt(yearA) - parseInt(yearB);
              }
              return indexA - indexB;
            });
          })()}
        />
      </BlurryFeature>
    </div>
  );
}

// Default export with Suspense boundary
export default function ForecastPage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <ForecastPageWithSearchParams />
    </Suspense>
  );
}
