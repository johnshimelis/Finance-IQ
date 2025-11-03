"use client";
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
  DropdownMenuCheckboxItem,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Plus,
  Search,
  BarChart3,
  LineChart,
  AreaChart,
  Star,
  Sliders,
  Settings,
  Bookmark,
  FileText,
} from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import ChartComponent from "./chart-component";
import DataTable from "./data-table";
import SaveViewDialog from "./save-view-dialog";
import { createClient } from "@/utils/supabase/client";
import { acctClassData } from "./AccountReclassification";
import KPISelector from "./kpi-selector";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
// Import our new financial calculation utilities
import {
  calculateAllMonthlyMetrics,
  generateAllDataPoints,
  MonthlyFinancialData,
} from "@/utils/financialCalculations";
// Import utility functions from cashFlowUtils
import {
  calculateTotalIncomeBalance,
  calculateTotalCOGSBalance,
  calculateTotalExpenseBalance,
  calculateTotalAccountsReceivableBalance,
  calculateTotalAccountsPayableBalance,
  calculateTotalInventoryBalance,
  calculateTotalFixedAssetsBalance,
  calculateTotalOtherCurrentAssetBalance,
  calculateTotalBankAccountBalance,
  calculateTotalShortTermDebtBalance,
  calculateTotalLongTermDebtBalance,
  calculateTotalCreditCardBalance,
  calculateTotalDeferredRevenueBalance,
  calculateTotalTaxLiabilityBalance,
  calculateTotalOtherCurrentLiabilitiesBalance,
  calculateTotalOtherNonCurrentAssetsBalance,
  calculateTotalCOGSDepreciationBalance,
  calculateTotalGeneralDepreciationBalance,
  calculateTotalAmortizationBalance,
  calculateTotalWorkInProgressBalance,
  calculateTotalOtherIncomeBalance,
  calculateTotalDividendsBalance,
} from "@/app/dashboard/utils/cashFlowUtils";
// Add imports for the PDF export functionality
import { generatePDF } from "@/utils/pdfExport";
import { generateSimplePDF } from "@/utils/simplePdfExport";
import { FeedbackButton } from "@/components/ui/feedback-button";

// Types
interface DataPoint {
  date: string;
  value: number;
  month: number;
  year: number;
  shortDate: string;
  isYearly?: boolean;
  metricId?: string;
  metricLabel?: string;
  color?: string;
  currencyCode?: string;
}

interface MetricDefinition {
  id: string;
  label: string;
  description?: string;
  category?: string;
  unit?: string;
}

interface ChartTypeOption {
  id: "line" | "bar" | "area";
  label: string;
  icon: typeof LineChart | typeof BarChart3 | typeof AreaChart;
}

interface SelectedMetric {
  id: string;
  label: string;
  chartType: "line" | "bar" | "area";
  favorite?: boolean;
}

interface SavedView {
  id: string;
  name: string;
  metrics: SelectedMetric[];
  yearRange: string;
  timestamp: number;
}

interface MetricCategory {
  id: string;
  label: string;
  metrics: MetricDefinition[];
}

// Import the account classification data to align KPIs with classifications
const mapClassificationToMetric = (classificationType: string): string[] => {
  switch (classificationType) {
    case "Income":
      return ["revenue", "operatingProfit", "netProfit"];
    case "Cost of Goods Sold":
    case "COGS Depreciation":
      return ["cogs"];
    case "Operating Expenses":
    case "General Depreciation":
    case "Amortisation":
      return ["expenses", "operatingExpenses"];
    case "Interest Income":
    case "Other Income":
      return ["otherIncome"];
    case "Interest Expenses":
    case "Tax Expenses":
    case "Other Expenses":
      return ["otherExpenses"];
    case "Cash & Equivalents":
      return ["cashFlow", "cashAndEquivalents"];
    case "Accounts Receivable":
      return ["accountsReceivable", "arDays", "dso"];
    case "Inventory":
    case "Work in Progress":
      return ["inventory"];
    case "Fixed Assets":
      return ["fixedAssets"];
    case "Other Non-Current Assets":
      return ["otherNonCurrentAssets"];
    case "Credit Card":
    case "Accounts Payable":
      return ["accountsPayable"];
    case "Short Term Debt":
    case "Tax Liability":
    case "Deferred Revenue":
    case "Other Current Liabilities":
      return ["currentLiabilities"];
    case "Long Term Debt":
    case "Deferred Taxes":
    case "Other Non-Current Liabilities":
      return ["longTermLiabilities"];
    case "Other Equity":
    case "Dividends":
    case "Retained Earnings":
    case "Net Income":
      return ["equity"];
    default:
      return [];
  }
};

// Get reclassified account type
const getReclassifiedAccountType = (accountType: string): string => {
  const classification = acctClassData.find(
    (item) => item.NetSuiteType === accountType
  );
  return classification ? classification.Name : accountType;
};

// Financial metrics categories with detailed descriptions
const FINANCIAL_METRICS_CATEGORIES: MetricCategory[] = [
  {
    id: "kpis",
    label: "KPIs",
    metrics: [
      {
        id: "revenue",
        label: "Revenue",
        description: "Total income from sales before any deductions",
        unit: "currency",
        category: "Income",
      },
      {
        id: "arDays",
        label: "AR Days",
        description: "Average number of days to collect payment",
        unit: "days",
        category: "Accounts Receivable",
      },
      {
        id: "dso",
        label: "DSO",
        description: "Days Sales Outstanding - time to collect payment",
        unit: "days",
        category: "Accounts Receivable",
      },
      {
        id: "cashConversion",
        label: "Cash Conversion",
        description: "Time to convert sales to cash",
        unit: "days",
        category: "Bank",
      },
    ],
  },
  {
    id: "profitLoss",
    label: "Profit & Loss",
    metrics: [
      {
        id: "grossProfit",
        label: "Gross Profit",
        description: "Revenue minus cost of goods sold",
        unit: "currency",
        category: "Income",
      },
      {
        id: "operatingProfit",
        label: "Operating Profit",
        description: "Profit from operations before interest and tax",
        unit: "currency",
        category: "Income",
      },
      {
        id: "netProfit",
        label: "Net Profit",
        description: "Final profit after all expenses",
        unit: "currency",
        category: "Income",
      },
      {
        id: "expenses",
        label: "Expenses",
        description: "Total operational expenses",
        unit: "currency",
        category: "Expense",
      },
      {
        id: "cogs",
        label: "Cost of Goods Sold",
        description:
          "Direct costs attributable to the production of goods sold",
        unit: "currency",
        category: "Cost of Goods Sold",
      },
    ],
  },
  {
    id: "balanceSheet",
    label: "Balance Sheet",
    metrics: [
      {
        id: "assets",
        label: "Total Assets",
        description: "Total value of all owned assets",
        unit: "currency",
        category: "Assets",
      },
      {
        id: "liabilities",
        label: "Total Liabilities",
        description: "Total debts and obligations",
        unit: "currency",
        category: "Liabilities",
      },
      {
        id: "equity",
        label: "Equity",
        description: "Shareholder value in the company",
        unit: "currency",
        category: "Equity",
      },
      {
        id: "workingCapital",
        label: "Working Capital",
        description: "Short-term financial health indicator",
        unit: "currency",
        category: "Assets",
      },
    ],
  },
  {
    id: "chartOfAccounts",
    label: "Chart of Accounts",
    metrics: [
      {
        id: "cashFlow",
        label: "Cash Flow",
        description: "Movement of cash in and out of the business",
        unit: "currency",
        category: "Bank",
      },
      {
        id: "accountsReceivable",
        label: "Accounts Receivable",
        description: "Money owed to the company",
        unit: "currency",
        category: "Accounts Receivable",
      },
      {
        id: "accountsPayable",
        label: "Accounts Payable",
        description: "Money owed by the company",
        unit: "currency",
        category: "Accounts Payable",
      },
      {
        id: "inventory",
        label: "Inventory",
        description: "Value of goods in stock",
        unit: "currency",
        category: "Other Current Asset",
      },
      {
        id: "fixedAssets",
        label: "Fixed Assets",
        description: "Long-term tangible property",
        unit: "currency",
        category: "Fixed Asset",
      },
      {
        id: "currentLiabilities",
        label: "Current Liabilities",
        description: "Short-term financial obligations",
        unit: "currency",
        category: "Other Current Liabilities",
      },
      // { id: "longTermLiabilities", label: "Long Term Liabilities", description: "Long-term financial obligations", unit: "currency", category: "Long Term Debt" },
    ],
  },
];

// Chart type options
const CHART_TYPES: ChartTypeOption[] = [
  { id: "line", label: "Line Chart", icon: LineChart },
  { id: "bar", label: "Bar Chart", icon: BarChart3 },
  { id: "area", label: "Area Chart", icon: AreaChart },
];

// Year ranges
const YEAR_RANGES = [
  { id: "20/21", label: "20/21" },
  { id: "21/22", label: "21/22" },
  { id: "22/23", label: "22/23" },
  { id: "23/24", label: "23/24" },
  { id: "24/25", label: "24/25" },
  { id: "all", label: "All Years" },
];

// Predefined views
const PREDEFINED_VIEWS = [
  {
    id: "revenue-profit",
    name: "Revenue vs Profit",
    metrics: [
      { id: "revenue", label: "Revenue", chartType: "bar" as const },
      { id: "grossProfit", label: "Gross Profit", chartType: "line" as const },
      { id: "netProfit", label: "Net Profit", chartType: "line" as const },
    ],
    yearRange: "24/25",
  },
  {
    id: "expenses-breakdown",
    name: "Expenses Breakdown",
    metrics: [
      { id: "expenses", label: "Expenses", chartType: "bar" as const },
      {
        id: "operatingProfit",
        label: "Operating Profit",
        chartType: "line" as const,
      },
    ],
    yearRange: "24/25",
  },
  {
    id: "financial-health",
    name: "Financial Health",
    metrics: [
      { id: "cashFlow", label: "Cash Flow", chartType: "area" as const },
      {
        id: "workingCapital",
        label: "Working Capital",
        chartType: "line" as const,
      },
      { id: "arDays", label: "AR Days", chartType: "line" as const },
    ],
    yearRange: "24/25",
  },
];

// Generate sample data for each metric
const generateData = (
  metric: string,
  yearRange: string,
  allFinancialData: Record<string, any> = {}
) => {
  // Determine year range based on selection
  let baseYear = 2020;
  let endYear = 2025;

  if (yearRange !== "all") {
    const [startYr, endYr] = yearRange.split("/");
    baseYear = Number.parseInt(startYr) + 2000;
    endYear = Number.parseInt(endYr) + 2000;
  }
  // First, check if we can use our improved financial calculations
  if (Object.keys(allFinancialData).length > 0) {
    try {
      // Cast the data to the expected format for our utility
      const typedData = allFinancialData as MonthlyFinancialData;

      // Generate data points with our utility function
      const dataPoints = generateAllDataPoints(typedData, metric, true);

      // Filter by year range if needed
      return dataPoints.filter(
        (point) => point.year >= baseYear && point.year <= endYear
      );
    } catch (error) {
      console.error(
        "Error generating data with financial calculation utility:",
        error
      );
      // Fall back to the original method
    }
  }

  // If we can't use the utility or there's an error, create empty dataset with proper structure
  const months = [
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

  // Get all available data keys
  const availableDataKeys = Object.keys(allFinancialData);

  // Parse all available years from the data
  const availableYears = new Set<number>();
  availableDataKeys.forEach((key) => {
    const [, year] = key.split("-");
    if (year) {
      availableYears.add(parseInt(year));
    }
  });

  // If we have real data, adjust the year range to include it
  if (availableYears.size > 0) {
    const years = Array.from(availableYears).sort();
    // Only adjust if our preset range doesn't already cover the data
    if (years[0] < baseYear) baseYear = years[0];
    if (years[years.length - 1] > endYear) endYear = years[years.length - 1];
  }

  // Helper function to extract value from financial data
  const extractValueFromFinancialData = (
    financialData: any[],
    metric: string
  ): number => {
    if (!financialData || !Array.isArray(financialData)) return 0;

    // Log data structure for debugging
    console.log(`Calculating ${metric} from ${financialData.length} entries`);

    // Basic calculations for each metric type
    switch (metric) {
      case "revenue":
        // Sum all income entries
        return Math.abs(calculateTotalIncomeBalance(financialData));

      case "cogs":
        // Sum all COGS entries
        return Math.abs(calculateTotalCOGSBalance(financialData));

      case "expenses":
        // Sum all expense entries
        return Math.abs(calculateTotalExpenseBalance(financialData));

      case "grossProfit":
        // Simple formula: Revenue - COGS
        const revenue = Math.abs(calculateTotalIncomeBalance(financialData));
        const cogs = Math.abs(calculateTotalCOGSBalance(financialData));
        return revenue - cogs;

      case "operatingProfit":
        // Simple formula: Revenue - COGS - Expenses
        const revForOp = Math.abs(calculateTotalIncomeBalance(financialData));
        const cogsForOp = Math.abs(calculateTotalCOGSBalance(financialData));
        const expensesForOp = Math.abs(
          calculateTotalExpenseBalance(financialData)
        );
        return revForOp - cogsForOp - expensesForOp;

      case "netProfit":
        // Simple formula: Operating Profit + Other Income - Other Expenses
        // For prototype, just use operating profit as a base
        const operatingProfit = extractValueFromFinancialData(
          financialData,
          "operatingProfit"
        );
        const otherIncome = Math.abs(
          calculateTotalOtherIncomeBalance(financialData)
        );
        // Since we don't have a direct function for other expenses, use a placeholder or estimate
        const otherExpenses = 0;
        return operatingProfit + otherIncome - otherExpenses;

      case "accountsReceivable":
        return Math.abs(calculateTotalAccountsReceivableBalance(financialData));

      case "accountsPayable":
        return Math.abs(calculateTotalAccountsPayableBalance(financialData));

      case "cashFlow":
      case "cashAndEquivalents":
        return Math.abs(calculateTotalBankAccountBalance(financialData));

      case "inventory":
        return (
          Math.abs(calculateTotalInventoryBalance(financialData)) +
          Math.abs(calculateTotalWorkInProgressBalance(financialData))
        );

      case "fixedAssets":
        return Math.abs(calculateTotalFixedAssetsBalance(financialData));

      case "currentLiabilities":
        // Sum all current liabilities
        return (
          Math.abs(calculateTotalCreditCardBalance(financialData)) +
          Math.abs(calculateTotalAccountsPayableBalance(financialData)) +
          Math.abs(calculateTotalShortTermDebtBalance(financialData)) +
          Math.abs(calculateTotalTaxLiabilityBalance(financialData)) +
          Math.abs(calculateTotalDeferredRevenueBalance(financialData)) +
          Math.abs(calculateTotalOtherCurrentLiabilitiesBalance(financialData))
        );

      case "longTermLiabilities":
        return Math.abs(calculateTotalLongTermDebtBalance(financialData));

      case "assets":
        // Sum all assets
        const cashAndEquivalents = Math.abs(
          calculateTotalBankAccountBalance(financialData)
        );
        const accountsReceivable = Math.abs(
          calculateTotalAccountsReceivableBalance(financialData)
        );
        const inventory =
          Math.abs(calculateTotalInventoryBalance(financialData)) +
          Math.abs(calculateTotalWorkInProgressBalance(financialData));
        const fixedAssets = Math.abs(
          calculateTotalFixedAssetsBalance(financialData)
        );
        const otherAssets =
          Math.abs(calculateTotalOtherCurrentAssetBalance(financialData)) +
          Math.abs(calculateTotalOtherNonCurrentAssetsBalance(financialData));

        return (
          cashAndEquivalents +
          accountsReceivable +
          inventory +
          fixedAssets +
          otherAssets
        );

      case "liabilities":
        // Sum all liabilities
        const currentLiabilities = extractValueFromFinancialData(
          financialData,
          "currentLiabilities"
        );
        const longTermLiabilities = extractValueFromFinancialData(
          financialData,
          "longTermLiabilities"
        );
        return currentLiabilities + longTermLiabilities;

      case "equity":
        // Simple calculation: Assets - Liabilities
        const assets = extractValueFromFinancialData(financialData, "assets");
        const liabilities = extractValueFromFinancialData(
          financialData,
          "liabilities"
        );
        return assets - liabilities;

      case "workingCapital":
        // Simple calculation: Current Assets - Current Liabilities
        const currentAssets =
          Math.abs(calculateTotalBankAccountBalance(financialData)) +
          Math.abs(calculateTotalAccountsReceivableBalance(financialData)) +
          Math.abs(calculateTotalInventoryBalance(financialData)) +
          Math.abs(calculateTotalWorkInProgressBalance(financialData)) +
          Math.abs(calculateTotalOtherCurrentAssetBalance(financialData));

        const currLiabilities = extractValueFromFinancialData(
          financialData,
          "currentLiabilities"
        );
        return currentAssets - currLiabilities;

      case "arDays":
        // AR Days = (Accounts Receivable / (Revenue / 365))
        const ar = Math.abs(
          calculateTotalAccountsReceivableBalance(financialData)
        );
        const revForAR = Math.abs(calculateTotalIncomeBalance(financialData));

        // Avoid division by zero
        if (revForAR <= 0) return 0;
        return Math.round((ar / (revForAR / 365)) * 100) / 100; // Round to 2 decimal places

      case "dso":
        // DSO = (Accounts Receivable / (Revenue / 30))
        const arForDSO = Math.abs(
          calculateTotalAccountsReceivableBalance(financialData)
        );
        const revForDSO = Math.abs(calculateTotalIncomeBalance(financialData));

        // Avoid division by zero
        if (revForDSO <= 0) return 0;
        return Math.round((arForDSO / (revForDSO / 30)) * 100) / 100; // Round to 2 decimal places

      case "cashConversion":
        // Simple calculation: DIO + DSO - DPO
        // DIO = Days Inventory Outstanding = (Inventory / (COGS / 365))
        // DSO = Days Sales Outstanding = (AR / (Revenue / 30))
        // DPO = Days Payable Outstanding = (AP / (COGS / 365))

        const dso = extractValueFromFinancialData(financialData, "dso");

        const inventoryValue =
          Math.abs(calculateTotalInventoryBalance(financialData)) +
          Math.abs(calculateTotalWorkInProgressBalance(financialData));
        const cogsValue = Math.abs(calculateTotalCOGSBalance(financialData));

        // Calculate DIO with default
        const dio = cogsValue > 0 ? inventoryValue / (cogsValue / 365) : 0;

        // Calculate DPO with default
        const apValue = Math.abs(
          calculateTotalAccountsPayableBalance(financialData)
        );
        const dpo = cogsValue > 0 ? apValue / (cogsValue / 365) : 0;

        // Final calculation rounded to 2 decimal places
        return Math.round((dio + dso - dpo) * 100) / 100;

      default:
        // For any other metric, check if there's a direct match in the data
        const directMatch = financialData.find(
          (item) =>
            item.hasOwnProperty(metric) ||
            item.hasOwnProperty(metric.toLowerCase())
        );

        if (directMatch) {
          return parseFloat(
            directMatch[metric] || directMatch[metric.toLowerCase()] || 0
          );
        }

        // If no direct match, log and return zero
        console.log(
          `No calculation method found for metric: ${metric}, returning zero`
        );
        return 0;
    }
  };

  // Track data we've processed to avoid duplicates
  const processedData = new Map<string, boolean>();
  const monthlyData: DataPoint[] = [];
  const yearlyData: DataPoint[] = [];

  // Object to accumulate yearly totals
  const yearlyTotals: Record<number, number> = {};
  const yearlyCount: Record<number, number> = {};

  // First, process all real data we have within the year range
  for (const monthYearKey of Object.keys(allFinancialData)) {
    // Parse the month and year from the key (e.g., "january-2023")
    const [monthName, yearStr] = monthYearKey.split("-");
    if (!monthName || !yearStr) continue;

    const year = parseInt(yearStr);
    if (year < baseYear || year > endYear) continue; // Skip if outside our year range

    // Find the month index (0-11)
    const monthIndex = monthNames.findIndex(
      (m) => m === monthName.toLowerCase()
    );
    if (monthIndex === -1) continue; // Skip if invalid month

    // Get the data for this month/year
    const financialData = allFinancialData[monthYearKey];
    if (!financialData) continue;

    // Extract the value for this metric
    const value = extractValueFromFinancialData(financialData, metric);

    // Initialize yearly total if not exists
    if (!yearlyTotals[year]) {
      yearlyTotals[year] = 0;
      yearlyCount[year] = 0;
    }

    // Add to yearly total
    yearlyTotals[year] += value;
    yearlyCount[year]++;

    // Create a data point and add it to our array
    const dataPoint: DataPoint = {
      date: `${months[monthIndex]} ${year}`,
      value,
      month: monthIndex,
      year,
      shortDate: `${months[monthIndex].substring(0, 3)} ${year
        .toString()
        .substring(2, 4)}`,
      isYearly: false,
    };

    monthlyData.push(dataPoint);
    processedData.set(`${year}-${monthIndex}`, true);

    console.log(
      `Using real data for ${metric} in ${months[monthIndex]} ${year}:`,
      value
    );
  }

  // Fill in any missing months with empty data
  // We'll only do this for the current year and previous year to avoid excessive empty data
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth();

  for (let year = currentYear - 1; year <= currentYear; year++) {
    // Skip years outside our range
    if (year < baseYear || year > endYear) continue;

    for (let m = 0; m < 12; m++) {
      // Skip if we already have real data for this month/year
      if (processedData.has(`${year}-${m}`)) continue;

      // Skip future months for the current year
      if (year === currentYear && m > currentMonth) continue;

      // Add empty data point (value = 0)
      monthlyData.push({
        date: `${months[m]} ${year}`,
        value: 0, // Empty value
        month: m,
        year,
        shortDate: `${months[m].substring(0, 3)} ${year
          .toString()
          .substring(2, 4)}`,
        isYearly: false,
      });

      // Initialize yearly total if not exists
      if (!yearlyTotals[year]) {
        yearlyTotals[year] = 0;
        yearlyCount[year] = 0;
      }
    }
  }

  // Create yearly summary data points
  for (const year of Object.keys(yearlyTotals).map(Number)) {
    // Calculate yearly average or sum depending on the metric
    let yearlyValue = yearlyTotals[year];

    // For ratio-based metrics, use average instead of sum
    if (["arDays", "dso", "cashConversion"].includes(metric)) {
      yearlyValue = yearlyTotals[year] / yearlyCount[year];
    }

    yearlyData.push({
      date: `${year}`,
      value: yearlyValue,
      month: -1, // Special value to indicate yearly data
      year,
      shortDate: `${year}`,
      isYearly: true,
    });
  }

  // Combine monthly and yearly data
  const combinedData = [...monthlyData, ...yearlyData];

  // Sort data by year and month for consistent display
  // Yearly data (month = -1) comes before monthly data in the same year
  return combinedData.sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    if (a.month === -1) return -1; // Yearly data first
    if (b.month === -1) return 1;
    return a.month - b.month;
  });
};

// Get color based on metric
const getMetricColor = (metricId: string) => {
  switch (metricId) {
    case "revenue":
      return "#3b82f6"; // blue
    case "arDays":
      return "#8b5cf6"; // purple
    case "grossProfit":
      return "#10b981"; // green
    case "operatingProfit":
      return "#059669"; // emerald
    case "netProfit":
      return "#16a34a"; // green-600
    case "expenses":
      return "#ef4444"; // red
    case "assets":
      return "#f59e0b"; // amber
    case "liabilities":
      return "#6b7280"; // gray
    case "equity":
      return "#0ea5e9"; // sky
    case "cashFlow":
      return "#6366f1"; // indigo
    case "accountsReceivable":
      return "#ec4899"; // pink
    case "accountsPayable":
      return "#d946ef"; // fuchsia
    case "inventory":
      return "#14b8a6"; // teal
    case "dso":
      return "#8b5cf6"; // violet
    case "cashConversion":
      return "#a855f7"; // purple
    case "workingCapital":
      return "#06b6d4"; // cyan
    default:
      return "#3b82f6"; // blue
  }
};

// Get unit type for a metric
const getMetricUnit = (metricId: string): string => {
  for (const category of FINANCIAL_METRICS_CATEGORIES) {
    const metric = category.metrics.find((m) => m.id === metricId);
    if (metric?.unit) {
      return metric.unit;
    }
  }
  return "currency";
};

export default function FinancialDashboard() {
  const { selectedInstance } = useNetSuiteInstance();
  const [selectedYearRange, setSelectedYearRange] = useState<string>("24/25");
  const [selectedMetrics, setSelectedMetrics] = useState<SelectedMetric[]>([
    { id: "revenue", label: "Revenue", chartType: "line" },
  ]);
  const [currentMonth, setCurrentMonth] = useState<string>("Mar");
  const [currentYear, setCurrentYear] = useState<number>(2025);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [savedViews, setSavedViews] = useState<SavedView[]>([]);
  const [selectedView, setSelectedView] = useState<string>("custom");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [showTooltips, setShowTooltips] = useState<boolean>(true);
  const [isMetricSelectorOpen, setIsMetricSelectorOpen] =
    useState<boolean>(false);
  const [expandedCategories, setExpandedCategories] = useState<
    Record<string, boolean>
  >({
    kpis: true,
    profitLoss: false,
    balanceSheet: false,
    chartOfAccounts: false,
  });
  const [isSaveViewDialogOpen, setIsSaveViewDialogOpen] = useState(false);

  // State for date filtering
  const [year, setYear] = useState(new Date().getFullYear().toString());
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [userId, setUserId] = useState("");

  // State for Supabase financial data
  const [allFinancialData, setAllFinancialData] = useState<Record<string, any>>(
    {}
  );
  const [currentMonthData, setCurrentMonthData] = useState<any[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  // Add state for date range
  const [startDate, setStartDate] = useState<string | null>(null);
  const [endDate, setEndDate] = useState<string | null>(null);
  const [availableYears, setAvailableYears] = useState<number[]>([]);

  // Ref for the dropdown to detect clicks outside
  const metricSelectorRef = useRef<HTMLDivElement>(null);

  // State to control whether to show the data table
  const [showDataTable, setShowDataTable] = useState<boolean>(true);

  // Add a new state for showing all years
  const [showAllYears, setShowAllYears] = useState<boolean>(false);

  // Add refs for chart and table components
  const chartRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  // Add a new state for PDF generation loading
  const [isPdfLoading, setIsPdfLoading] = useState<boolean>(false);
  const [pdfStatus, setPdfStatus] = useState<string | null>(null);

  // Add state for page loading (not just data loading)
  const [isPageLoading, setIsPageLoading] = useState<boolean>(true);
  const [isMobileHeaderOpen, setIsMobileHeaderOpen] = useState<boolean>(false);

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
    if (!startDate || !endDate) return [new Date().getFullYear()];

    const start = parseDateString(startDate);
    const end = parseDateString(endDate);

    if (!start || !end) return [new Date().getFullYear()];

    const startYear = parseInt(start.year);
    const endYear = parseInt(end.year);

    const years = [];
    for (let year = startYear; year <= endYear; year++) {
      years.push(year);
    }

    return years;
  }, [startDate, endDate]);

  // Update the year change handler to focus on yearly data
  const handleYearChange = (value: string) => {
    console.log(`Year changed to ${value}`);
    setYear(value);

    // Log all available months for this year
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

    console.log(`Available data for year ${value}:`);
    monthNames.forEach((monthName) => {
      const monthYearKey = `${monthName}-${value}`;
      if (allFinancialData[monthYearKey]) {
        console.log(
          `  ${
            monthName.charAt(0).toUpperCase() + monthName.slice(1)
          } ${value}:`,
          allFinancialData[monthYearKey]
        );
      }
    });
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

  // Set page loading to false when component is mounted and data is loaded
  useEffect(() => {
    // Set page loading to false after a short delay to ensure DOM is ready
    const pageLoadTimer = setTimeout(() => {
      setIsPageLoading(false);
    }, 800);

    return () => clearTimeout(pageLoadTimer);
  }, []);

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
          console.log("User ID:", currentUserId);

          // Fetch financial data for this user
          try {
            const response = await fetch(
              `/api/financial-data?userId=${currentUserId}&instanceId=${selectedInstance?.id}`
            );
            const userData = await response.json();

            if (userData.success && userData.data) {
              console.log("Financial data for user:", userData.data);

              // Set date information from user preferences
              if (userData.data.start_date && userData.data.end_date) {
                // Set date range from user preferences
                console.log("Setting date range from user preferences:", {
                  startDate: userData.data.start_date,
                  endDate: userData.data.end_date,
                });

                setStartDate(userData.data.start_date);
                setEndDate(userData.data.end_date);

                // Initialize with a valid year from the range
                const start = parseDateString(userData.data.start_date);
                if (start) {
                  setYear(start.year);
                }
              }

              // Store all financial data
              if (userData.data.financial_data) {
                setAllFinancialData(userData.data.financial_data);
                console.log(
                  "All financial data loaded:",
                  userData.data.financial_data
                );
              }
            } else {
              console.log("No financial data found or error:", userData);
              setDataError("No financial data available");
            }
          } catch (error) {
            console.error("Error fetching financial data:", error);
            setDataError("Failed to load financial data");
          }
        } else {
          console.log("No active user session found");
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
  }, [selectedInstance]);

  // Update available years when date range changes
  useEffect(() => {
    setAvailableYears(generateAvailableYears());
  }, [startDate, endDate, generateAvailableYears]);

  // Get month and year from current selections
  const getCurrentMonthYear = useCallback(() => {
    // Simplified to just return the year
    return {
      year,
    };
  }, [year]);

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

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        metricSelectorRef.current &&
        !metricSelectorRef.current.contains(event.target as Node)
      ) {
        setIsMetricSelectorOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Load saved views from localStorage on initial render
  useEffect(() => {
    const storedViews = localStorage.getItem("savedDashboardViews");
    if (storedViews) {
      try {
        setSavedViews(JSON.parse(storedViews));
      } catch (e) {
        console.error("Error loading saved views:", e);
      }
    }
  }, []);

  // Load predefined view
  const loadView = useCallback(
    (viewId: string) => {
      setIsLoading(true);

      // Find view in predefined views or saved views
      const predefinedView = PREDEFINED_VIEWS.find((v) => v.id === viewId);
      const savedView = savedViews.find((v) => v.id === viewId);

      if (predefinedView) {
        setSelectedMetrics(predefinedView.metrics);
        setSelectedYearRange(predefinedView.yearRange);
        setSelectedView(viewId);
      } else if (savedView) {
        setSelectedMetrics(savedView.metrics);
        setSelectedYearRange(savedView.yearRange);
        setSelectedView(viewId);
      } else {
        setSelectedView("custom");
      }

      // Simulate loading for better UX
      setTimeout(() => {
        setIsLoading(false);
      }, 500);
    },
    [savedViews]
  );

  // Save current view
  const saveCurrentView = useCallback(
    (name: string) => {
      const newView: SavedView = {
        id: `saved-${Date.now()}`,
        name,
        metrics: [...selectedMetrics],
        yearRange: selectedYearRange,
        timestamp: Date.now(),
      };

      const updatedViews = [...savedViews, newView];
      setSavedViews(updatedViews);

      // Save to localStorage
      localStorage.setItem("savedDashboardViews", JSON.stringify(updatedViews));

      // Set as current view
      setSelectedView(newView.id);

      return newView.id;
    },
    [selectedMetrics, selectedYearRange, savedViews]
  );

  // Delete saved view
  const deleteSavedView = useCallback(
    (viewId: string) => {
      const updatedViews = savedViews.filter((v) => v.id !== viewId);
      setSavedViews(updatedViews);

      // Update localStorage
      localStorage.setItem("savedDashboardViews", JSON.stringify(updatedViews));

      // Reset to custom if the current view is deleted
      if (selectedView === viewId) {
        setSelectedView("custom");
      }
    },
    [savedViews, selectedView]
  );

  // Add a new metric to the dashboard
  const addMetric = useCallback(
    (metricId: string, metricLabel: string) => {
      if (!selectedMetrics.some((m) => m.id === metricId)) {
        setSelectedMetrics((prev) => [
          ...prev,
          { id: metricId, label: metricLabel, chartType: "line" },
        ]);
        // Mark as custom view
        setSelectedView("custom");
        // Close the metrics selector after adding a metric
        setIsMetricSelectorOpen(false);
      }
    },
    [selectedMetrics]
  );

  // Remove a metric from the dashboard
  const removeMetric = useCallback((metricId: string) => {
    setSelectedMetrics((prev) => prev.filter((m) => m.id !== metricId));
    // Mark as custom view
    setSelectedView("custom");
  }, []);

  // Toggle chart type between line, bar, and area
  const toggleChartType = useCallback((metricId: string) => {
    setSelectedMetrics((prev) =>
      prev.map((m) => {
        if (m.id === metricId) {
          // Cycle through chart types: line -> bar -> area -> line
          let newChartType: "line" | "bar" | "area" = "line";
          if (m.chartType === "line") newChartType = "bar";
          else if (m.chartType === "bar") newChartType = "area";
          else if (m.chartType === "area") newChartType = "line";

          return { ...m, chartType: newChartType };
        }
        return m;
      })
    );
    // Mark as custom view
    setSelectedView("custom");
  }, []);

  // Set chart type directly
  const setChartType = useCallback(
    (metricId: string, chartType: "line" | "bar" | "area") => {
      setSelectedMetrics((prev) =>
        prev.map((m) => (m.id === metricId ? { ...m, chartType } : m))
      );
      // Mark as custom view
      setSelectedView("custom");
    },
    []
  );

  // Toggle favorite status
  const toggleFavorite = useCallback((metricId: string) => {
    setSelectedMetrics((prev) =>
      prev.map((m) => {
        if (m.id === metricId) {
          return { ...m, favorite: !m.favorite };
        }
        return m;
      })
    );
    // Mark as custom view
    setSelectedView("custom");
  }, []);

  // Filter metrics based on search term
  const filteredCategories = useMemo(() => {
    return FINANCIAL_METRICS_CATEGORIES.map((category) => ({
      ...category,
      metrics: category.metrics.filter(
        (metric) =>
          metric.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
          metric.description
            ?.toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          metric.id.toLowerCase().includes(searchTerm.toLowerCase())
      ),
    })).filter((category) => category.metrics.length > 0);
  }, [searchTerm]);

  // Update the chartMetrics to handle the showAllYears toggle
  const chartMetrics = useMemo(() => {
    // We now only care about the selected year, unless showAllYears is true
    const selectedYear = parseInt(year);

    return selectedMetrics.map((metric) => {
      // Get all data for this metric
      const allData = generateData(
        metric.id,
        selectedYearRange,
        allFinancialData
      );

      // Filter data based on the showAllYears toggle
      const filteredData = showAllYears
        ? allData.filter((point) => !point.isYearly) // Show all years, just exclude yearly summary points
        : allData.filter(
            (point) => point.year === selectedYear && !point.isYearly
          ); // Only show selected year

      return {
        id: metric.id,
        label: metric.label,
        chartType: metric.chartType,
        data: filteredData,
        color: getMetricColor(metric.id),
        currencyCode: getMetricUnit(metric.id) === "days" ? "days" : "USD",
      };
    });
  }, [
    selectedMetrics,
    selectedYearRange,
    allFinancialData,
    year,
    showAllYears,
  ]);

  // Toggle category expansion
  const toggleCategory = useCallback((categoryId: string) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [categoryId]: !prev[categoryId],
    }));
  }, []);

  // Classification Guide Component
  const ClassificationGuide = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [tab, setTab] = useState<"mapping" | "calculations">("mapping");

    return (
      <div className="bg-white rounded-md border shadow-sm">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="w-full px-4 py-3 text-left flex items-center justify-between"
        >
          <div className="flex items-center">
            <Settings className="h-4 w-4 mr-2 text-blue-600 dark:text-blue-400" />
            <span className="font-medium">Account Classification Guide</span>
          </div>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`text-muted-foreground transition-transform ${
              isOpen ? "rotate-180" : ""
            }`}
          >
            <path d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {isOpen && (
          <div className="border-t">
            {/* Tabs */}
            <div className="flex border-b">
              <button
                className={`px-4 py-2 text-sm font-medium ${
                  tab === "mapping"
                    ? "text-blue-600 dark:text-blue-400 border-b-2 border-blue-600"
                    : "text-muted-foreground"
                }`}
                onClick={() => setTab("mapping")}
              >
                Classification Mapping
              </button>
              <button
                className={`px-4 py-2 text-sm font-medium ${
                  tab === "calculations"
                    ? "text-blue-600 dark:text-blue-400 border-b-2 border-blue-600"
                    : "text-muted-foreground"
                }`}
                onClick={() => setTab("calculations")}
              >
                KPI Calculations
              </button>
            </div>

            {tab === "mapping" && (
              <div className="px-4 py-3 text-sm">
                <p className="mb-2 text-muted-foreground">
                  The KPIs and metrics are based on your account classifications
                  from the Account Reclassification settings.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                  <div>
                    <h4 className="font-medium mb-1">
                      Income Statement Classifications
                    </h4>
                    <ul className="text-xs space-y-1 text-muted-foreground">
                      <li className="flex items-center">
                        <span className="w-2 h-2 bg-blue-600 rounded-full mr-2"></span>
                        <span>Income → Revenue, Gross Profit</span>
                      </li>
                      <li className="flex items-center">
                        <span className="w-2 h-2 bg-red-600 rounded-full mr-2"></span>
                        <span>Cost of Goods Sold → COGS</span>
                      </li>
                      <li className="flex items-center">
                        <span className="w-2 h-2 bg-orange-500 rounded-full mr-2"></span>
                        <span>Operating Expenses → Expenses</span>
                      </li>
                      <li className="flex items-center">
                        <span className="w-2 h-2 bg-indigo-500 rounded-full mr-2"></span>
                        <span>
                          Other Income/Expense → Other Income/Expenses
                        </span>
                      </li>
                    </ul>
                  </div>

                  <div>
                    <h4 className="font-medium mb-1">
                      Balance Sheet Classifications
                    </h4>
                    <ul className="text-xs space-y-1 text-muted-foreground">
                      <li className="flex items-center">
                        <span className="w-2 h-2 bg-green-600 rounded-full mr-2"></span>
                        <span>Cash & Equivalents → Cash Flow</span>
                      </li>
                      <li className="flex items-center">
                        <span className="w-2 h-2 bg-purple-600 rounded-full mr-2"></span>
                        <span>Accounts Receivable → AR Days, DSO</span>
                      </li>
                      <li className="flex items-center">
                        <span className="w-2 h-2 bg-blue-50 dark:bg-blue-900/200 rounded-full mr-2"></span>
                        <span>Current Assets → Inventory, Working Capital</span>
                      </li>
                      <li className="flex items-center">
                        <span className="w-2 h-2 bg-gray-600 rounded-full mr-2"></span>
                        <span>Liabilities → Accounts Payable, Debt</span>
                      </li>
                      <li className="flex items-center">
                        <span className="w-2 h-2 bg-cyan-500 rounded-full mr-2"></span>
                        <span>Equity → Equity, Retained Earnings</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {tab === "calculations" && (
              <div className="px-4 py-3 text-sm">
                <h4 className="font-medium mb-2">KPI Calculation Methods</h4>

                <div className="space-y-3">
                  <div className="p-2 bg-muted rounded">
                    <p className="font-medium">Gross Profit</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Revenue - Cost of Goods Sold
                    </p>
                  </div>

                  <div className="p-2 bg-muted rounded">
                    <p className="font-medium">Operating Profit</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Revenue - COGS - Operating Expenses
                    </p>
                  </div>

                  <div className="p-2 bg-muted rounded">
                    <p className="font-medium">Net Profit</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Operating Profit + Other Income - Other Expenses
                    </p>
                  </div>

                  <div className="p-2 bg-muted rounded">
                    <p className="font-medium">AR Days</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      (Accounts Receivable / Revenue) × 365
                    </p>
                  </div>

                  <div className="p-2 bg-muted rounded">
                    <p className="font-medium">Days Sales Outstanding (DSO)</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      (Accounts Receivable / (Revenue / 30))
                    </p>
                  </div>

                  <div className="p-2 bg-muted rounded">
                    <p className="font-medium">Cash Conversion Cycle</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Days Inventory Outstanding + DSO - Days Payable
                      Outstanding
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      • DIO = Inventory / (COGS / 365)
                    </p>
                    <p className="text-xs text-muted-foreground">
                      • DPO = Accounts Payable / (COGS / 365)
                    </p>
                  </div>

                  <div className="p-2 bg-muted rounded">
                    <p className="font-medium">Working Capital</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Current Assets - Current Liabilities
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="px-4 py-3 text-xs bg-muted border-t">
              <p className="font-medium text-foreground">How this works:</p>
              <p className="text-muted-foreground mt-1">
                When you change your account classifications in Account
                Reclassification, these KPIs will automatically update to
                reflect those changes in your financial dashboard.
              </p>
            </div>
          </div>
        )}
      </div>
    );
  };

  // Update the handlePDFExport function to use more descriptive and consistent status messages
  const handlePDFExport = async () => {
    try {
      setIsPdfLoading(true);
      setPdfStatus("Preparing your financial report...");

      // Verify references are available
      if (!chartRef || !chartRef.current) {
        console.warn("Chart reference is not available for PDF export");
      }

      if (!tableRef || !tableRef.current) {
        console.warn("Table reference is not available for PDF export");
      }

      // Generate title based on view and year
      const pdfTitle = showAllYears
        ? `Financial Dashboard - All Years`
        : `Financial Dashboard - ${year}`;

      // Generate subtitle with selected metrics
      const subtitle = `Selected metrics: ${selectedMetrics
        .map((m) => m.label)
        .join(", ")}`;

      console.log("Starting PDF generation with:", {
        metricsCount: chartMetrics.length,
        chartRef: !!chartRef.current,
        tableRef: !!tableRef.current,
        title: pdfTitle,
      });

      try {
        // Try the primary method first
        setPdfStatus("Generating charts and tables...");
        await generatePDF(chartMetrics, chartRef, tableRef, pdfTitle, subtitle);
        console.log(
          "PDF generation completed successfully using primary method"
        );
      } catch (primaryError) {
        console.error(
          "Primary PDF generation failed, trying fallback method:",
          primaryError
        );
        setPdfStatus("Using alternative export method...");

        // If primary method fails, try the fallback method
        await generateSimplePDF(chartRef, tableRef, pdfTitle);
        console.log(
          "PDF generation completed successfully using fallback method"
        );
      }

      setPdfStatus("Your financial report was exported successfully! ✓");

      // Clear status after 3 seconds
      setTimeout(() => {
        setPdfStatus(null);
      }, 3000);
    } catch (error) {
      console.error("All PDF generation methods failed:", error);
      setPdfStatus(
        `Error: Failed to generate PDF report. ${
          error instanceof Error ? error.message : "Please try again."
        }`
      );

      // Clear error after 5 seconds
      setTimeout(() => {
        setPdfStatus(null);
      }, 5000);
    } finally {
      setIsPdfLoading(false);
    }
  };

  // Render dashboard content
  return (
    <div className="min-h-screen bg-muted dark:bg-gray-900">
      {/* Page Loading Screen - Shows during initial page load */}
      {isPageLoading && (
        <div className="fixed inset-0 bg-white z-50 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-lg font-medium text-foreground">
              Loading Financial Dashboard
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              Please wait while we prepare your financial data...
            </p>
          </div>
        </div>
      )}

      {/* Data Loading Screen - Shows when fetching data */}
      {!isPageLoading && isLoadingData && (
        <div className="fixed inset-0 bg-white bg-opacity-80 flex items-center justify-center z-50">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading financial data...</p>
          </div>
        </div>
      )}

      {/* Dashboard Header */}
      <div className="border-b bg-white dark:bg-gray-800">
        <div className="flex h-16 items-center px-4 md:px-6 gap-4">
          {/* Mobile header options dropdown */}
          <div className="md:hidden">
            <DropdownMenu
              open={isMobileHeaderOpen}
              onOpenChange={setIsMobileHeaderOpen}
            >
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 text-xs">
                  Options
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="w-80 bg-white border shadow-lg"
              >
                <DropdownMenuLabel>Dashboard Options</DropdownMenuLabel>
                <DropdownMenuSeparator />

                {/* Selected Metrics Section */}
                <div className="p-3">
                  <div className="text-sm font-medium mb-2">
                    Selected Metrics
                  </div>
                  <div className="flex flex-col gap-2 max-h-32 overflow-y-auto">
                    {selectedMetrics.map((metric) => {
                      const { id, label, chartType } = metric;
                      const metricDef = FINANCIAL_METRICS_CATEGORIES.flatMap(
                        (category) => category.metrics
                      ).find((m) => m.id === id);
                      const classification = metricDef?.category || "";

                      return (
                        <div
                          key={id}
                          className="flex items-center gap-1 bg-secondary px-2 py-1 rounded-md border"
                          style={{
                            borderLeftColor: getMetricColor(id),
                            borderLeftWidth: "3px",
                          }}
                        >
                          <div className="flex flex-col">
                            <span className="text-sm font-medium">{label}</span>
                            {classification && (
                              <span className="text-xs text-muted-foreground">
                                {classification}
                              </span>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-5 w-5 p-0 text-muted-foreground hover:text-foreground ml-1"
                            onClick={() => removeMetric(id)}
                          >
                            ×
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 px-3 gap-1.5 mt-2"
                    onClick={() => setIsMetricSelectorOpen((prev) => !prev)}
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Metric</span>
                  </Button>
                </div>

                <DropdownMenuSeparator />

                {/* Year Controls */}
                <div className="p-3">
                  <div className="text-sm font-medium mb-2">Year Controls</div>
                  <div className="flex flex-col gap-2">
                    <div className="relative">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setIsDatePickerOpen(!isDatePickerOpen)}
                        className="h-8 min-w-[120px] justify-between text-xs w-full"
                        disabled={showAllYears}
                      >
                        <span>Year: {year}</span>
                        <svg
                          className="h-3 w-3 ml-2"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 9l-7 7-7-7"
                          />
                        </svg>
                      </Button>
                    </div>
                    <Button
                      variant={showAllYears ? "default" : "outline"}
                      size="sm"
                      onClick={() => setShowAllYears(!showAllYears)}
                      className="h-8 text-xs w-full"
                    >
                      {showAllYears ? "Showing All Years" : "Show All Years"}
                    </Button>
                  </div>
                </div>

                <DropdownMenuSeparator />

                {/* Actions */}
                <div className="p-3">
                  <div className="text-sm font-medium mb-2">Actions</div>
                  <div className="flex flex-col gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowDataTable((prev) => !prev)}
                      className="h-8 gap-1 w-full"
                    >
                      <span>
                        {showDataTable ? "Hide Details" : "Show Details"}
                      </span>
                    </Button>
                    {/* Views Dropdown (mobile) */}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 gap-1 w-full"
                        >
                          <Bookmark className="h-3.5 w-3.5" />
                          <span>Views</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="start"
                        className="w-64 bg-white border shadow-md"
                      >
                        <DropdownMenuLabel>Saved Views</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuGroup>
                          {PREDEFINED_VIEWS.map((view) => (
                            <DropdownMenuItem
                              key={view.id}
                              onClick={() => loadView(view.id)}
                              className={cn(
                                "flex items-center justify-between",
                                selectedView === view.id
                                  ? "font-medium bg-secondary"
                                  : ""
                              )}
                            >
                              <span>{view.name}</span>
                              {selectedView === view.id && (
                                <svg
                                  className="h-3 w-3 text-primary"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                  xmlns="http://www.w3.org/2000/svg"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M5 13l4 4L19 7"
                                  />
                                </svg>
                              )}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuGroup>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => setIsSaveViewDialogOpen(true)}
                        >
                          <span>Save Current View</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => setSelectedView("custom")}
                        >
                          <span>Clear Selected View</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          {/* Selected Metrics Section - Left */}
          <div className="hidden md:flex items-center flex-wrap gap-2 flex-1">
            {selectedMetrics.map((metric) => {
              const { id, label, chartType } = metric;
              // Find the metric definition to get its category
              const metricDef = FINANCIAL_METRICS_CATEGORIES.flatMap(
                (category) => category.metrics
              ).find((m) => m.id === id);

              // Get the classification category
              const classification = metricDef?.category || "";

              return (
                <div
                  key={id}
                  className="flex items-center gap-1 bg-secondary px-2 py-1 rounded-md border group relative hover:bg-muted"
                  style={{
                    borderLeftColor: getMetricColor(id),
                    borderLeftWidth: "3px",
                  }}
                >
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">{label}</span>
                    {classification && (
                      <span className="text-xs text-muted-foreground">
                        {classification}
                      </span>
                    )}
                  </div>

                  {/* Chart Type Indicator and Toggle */}
                  <div className="flex items-center ml-2">
                    <button
                      onClick={() => toggleChartType(id)}
                      className="p-1 rounded hover:bg-secondary"
                      title={`Current: ${chartType} chart - Click to change`}
                    >
                      {chartType === "line" && (
                        <LineChart className="h-3 w-3" />
                      )}
                      {chartType === "bar" && <BarChart3 className="h-3 w-3" />}
                      {chartType === "area" && (
                        <AreaChart className="h-3 w-3" />
                      )}
                    </button>

                    {/* Chart Type Dropdown */}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-5 w-5 p-0"
                        >
                          <svg
                            className="h-3 w-3"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M19 9l-7 7-7-7"
                            />
                          </svg>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        className="bg-white border shadow-md"
                      >
                        {CHART_TYPES.map((type) => (
                          <DropdownMenuItem
                            key={type.id}
                            onClick={() => setChartType(id, type.id)}
                            className={cn(
                              "flex items-center gap-2",
                              chartType === type.id
                                ? "font-medium bg-secondary"
                                : ""
                            )}
                          >
                            <type.icon className="h-4 w-4" />
                            <span>{type.label}</span>
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-5 w-5 p-0 text-muted-foreground hover:text-foreground ml-1"
                    onClick={() => removeMetric(id)}
                  >
                    ×
                  </Button>
                </div>
              );
            })}

            {/* Add Metrics Button */}
            <div className="relative" ref={metricSelectorRef}>
              <Button
                variant="outline"
                size="sm"
                className="h-8 px-3 gap-1.5"
                onClick={() => setIsMetricSelectorOpen((prev) => !prev)}
              >
                <Plus className="h-4 w-4" />
                <span>Add Metric</span>
              </Button>

              {/* Use the new KPI Selector Component */}
              {isMetricSelectorOpen && (
                <div className="absolute left-0 top-full mt-1 z-50 w-[450px]">
                  <KPISelector
                    metrics={FINANCIAL_METRICS_CATEGORIES.flatMap(
                      (category) => category.metrics
                    )}
                    selectedMetrics={selectedMetrics}
                    onAddMetric={addMetric}
                    onRemoveMetric={removeMetric}
                    searchTerm={searchTerm}
                    onSearchChange={setSearchTerm}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Middle Section - Year Controls */}
          <div className="hidden md:flex items-center space-x-4">
            <div className="relative date-picker-container">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsDatePickerOpen(!isDatePickerOpen)}
                className="h-8 min-w-[120px] justify-between text-xs"
                disabled={showAllYears}
              >
                <span>Year: {year}</span>
                <svg
                  className="h-3 w-3 ml-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </Button>

              {isDatePickerOpen && (
                <div className="absolute top-full left-0 mt-1 bg-white border rounded-md shadow-lg z-50 min-w-[250px]">
                  <div className="p-3">
                    <label className="text-xs font-medium text-foreground mb-2 block">
                      Select Year
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {availableYears.map((yearOption) => (
                        <div
                          key={yearOption}
                          onClick={() => {
                            handleYearChange(yearOption.toString());
                            setIsDatePickerOpen(false);
                          }}
                          className={cn(
                            "py-2 text-center text-xs cursor-pointer rounded",
                            year === yearOption.toString()
                              ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-medium"
                              : "hover:bg-muted"
                          )}
                        >
                          {yearOption}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* All Years Toggle */}
            <Button
              variant={showAllYears ? "default" : "outline"}
              size="sm"
              onClick={() => setShowAllYears(!showAllYears)}
              className="h-8 text-xs"
            >
              {showAllYears ? "Showing All Years" : "Show All Years"}
            </Button>
          </div>

          {/* Right Section - Action Buttons */}
          <div className="hidden md:flex items-center space-x-4">
            {/* Hide Details Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowDataTable((prev) => !prev)}
              className="h-8 gap-1"
            >
              <span>{showDataTable ? "Hide Details" : "Show Details"}</span>
            </Button>

            {/* Views Button */}
            <div className="flex items-center space-x-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1 text-xs md:text-sm"
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    <span className="hidden md:inline">Views</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-56 bg-white border shadow-md"
                >
                  <DropdownMenuLabel>Saved Views</DropdownMenuLabel>
                  <DropdownMenuSeparator />

                  {/* First show predefined views */}
                  <DropdownMenuGroup>
                    {PREDEFINED_VIEWS.map((view) => (
                      <DropdownMenuItem
                        key={view.id}
                        onClick={() => loadView(view.id)}
                        className={cn(
                          "flex items-center justify-between",
                          selectedView === view.id
                            ? "font-medium bg-secondary"
                            : ""
                        )}
                      >
                        <span>{view.name}</span>
                        {selectedView === view.id && (
                          <svg
                            className="h-3 w-3 text-primary"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                        )}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuGroup>

                  {/* Then show user saved views */}
                  {savedViews.length > 0 && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuGroup>
                        {savedViews.map((view) => (
                          <DropdownMenuItem
                            key={view.id}
                            onClick={() => loadView(view.id)}
                            className={cn(
                              "flex items-center justify-between group",
                              selectedView === view.id
                                ? "font-medium bg-secondary"
                                : ""
                            )}
                          >
                            <span>{view.name}</span>
                            <div className="flex items-center gap-1">
                              {selectedView === view.id && (
                                <svg
                                  className="h-3 w-3 text-primary"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                  xmlns="http://www.w3.org/2000/svg"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M5 13l4 4L19 7"
                                  />
                                </svg>
                              )}
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-5 w-5 opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteSavedView(view.id);
                                }}
                              >
                                <svg
                                  className="h-3 w-3 text-muted-foreground"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                  xmlns="http://www.w3.org/2000/svg"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M6 18L18 6M6 6l12 12"
                                  />
                                </svg>
                              </Button>
                            </div>
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuGroup>
                    </>
                  )}

                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => setIsSaveViewDialogOpen(true)}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    <span>Save Current View</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </div>

      {/* Main Dashboard Content */}
      <div className="flex flex-col">
        {/* Trends Section Header */}
        <div className="px-4 py-3 bg-white border-b">
          <div className="flex items-center gap-2">
            <h2 className="text-base md:text-lg font-semibold text-foreground">
              Trends
            </h2>
            <FeedbackButton
              feedbackType="component"
              targetId="trends-analysis-feature"
              targetName="trends analysis feature"
              variant="outline"
              size="sm"
              iconOnly
              className="hidden md:inline-flex"
            />
          </div>
          <div className="text-sm text-muted-foreground">
            {showAllYears
              ? "Monthly data across all available years"
              : `Monthly data for ${year}`}
          </div>
        </div>

        {/* Chart area */}
        <div
          className="relative h-[50vh] md:h-[60vh] w-full transition-all duration-300"
          ref={chartRef}
        >
          <ChartComponent
            metrics={chartMetrics}
            yearRange={selectedYearRange}
            isLoading={isLoading}
            showYearlySummary={false} // Set to false to only show monthly data
            loggedIn={true}
          />
        </div>

        {/* Data Table */}
        {showDataTable && (
          <div className="px-4 py-3" ref={tableRef}>
            <h3 className="text-md font-medium mb-2">
              {showAllYears ? "All Years Data" : `Data for ${year}`}
            </h3>
            <div className="overflow-x-auto rounded-md border bg-white">
              <div className="min-w-[640px] md:min-w-max">
                <DataTable metrics={chartMetrics} showYearlySummary={false} />
              </div>
            </div>
          </div>
        )}

        {/* Classification Guide */}
        <div className="px-4 py-3">
          <ClassificationGuide />
        </div>
      </div>

      {/* Add the SaveViewDialog at the end */}
      <SaveViewDialog
        open={isSaveViewDialogOpen}
        onOpenChange={setIsSaveViewDialogOpen}
        onSave={saveCurrentView}
      />

      {/* Add status message display */}
      {pdfStatus && (
        <div
          className={`fixed bottom-4 right-4 px-6 py-3 rounded-md shadow-lg z-50 flex items-center gap-2 ${
            pdfStatus.includes("Error")
              ? "bg-red-600 text-white"
              : pdfStatus.includes("success")
              ? "bg-green-600 text-white"
              : "bg-blue-600 text-white"
          }`}
        >
          {pdfStatus.includes("Error") ? (
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          ) : pdfStatus.includes("success") ? (
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          ) : (
            <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></div>
          )}
          {pdfStatus}
        </div>
      )}
    </div>
  );
}
