import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Trash2,
  Settings,
  DollarSign,
  Calculator,
  TrendingUp,
  Target,
  Activity,
  BarChart3,
  Users,
  CreditCard,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
} from "lucide-react";
import {
  type SelectedPeriod,
  type FinancialData,
} from "../../utils/financialDataService";
import { useFinanceData } from "../../contexts/FinanceDataContext";
import EditableContent from "../EditableContent";
import { cn, formatCurrency } from "@/lib/utils";
import { IndividualMetricBlock, MetricCategory } from "../../types/blocks";
import { Permissions } from "../../types/permissions";

interface IndividualMetricBlockComponentProps {
  permissions: Permissions | null;
  block: IndividualMetricBlock;
  onUpdate: (block: IndividualMetricBlock) => void;
  onDelete: (blockId: string) => void;
  isSelected?: boolean;
  onSelect?: () => void;
  onDragStart?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
  isDragging?: boolean;
  selectedPeriod: SelectedPeriod;
  financialData?: FinancialData | null;
  loggedIn?: boolean;
}

// Metric definitions - only keeping the 5 core metrics
const metricDefinitions = {
  revenue: {
    label: "Revenue",
    description: "Total revenue from all sources",
    icon: DollarSign,
    format: "currency",
    color: "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800",
  },
  "gross-profit": {
    label: "Gross Profit",
    description: "Revenue minus cost of goods sold",
    icon: Calculator,
    format: "currency",
    color: "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800",
  },
  "operating-profit": {
    label: "Operating Profit",
    description: "Gross profit minus operating expenses",
    icon: TrendingUp,
    format: "currency",
    color: "text-purple-600 bg-purple-50 border-purple-200",
  },
  "profit-margin": {
    label: "Profit Margin",
    description: "Net income as percentage of revenue",
    icon: Target,
    format: "percentage",
    color: "text-orange-600 bg-orange-50 border-orange-200",
  },
  "expense-ratio": {
    label: "Expense Ratio",
    description: "Operating expenses as percentage of revenue",
    icon: Activity,
    format: "percentage",
    color: "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800",
  },
};

// Classification rules with normal balance for sign inference - matching IncomeStatementSection.tsx
const classificationRules = [
  {
    name: "Income",
    abbreviation: "INC",
    netSuiteType: "Income",
    isDefault: true,
    normalBalance: "Credit",
  },
  {
    name: "Cost of Goods Sold",
    abbreviation: "COGS",
    netSuiteType: "COGS",
    isDefault: true,
    normalBalance: "Debit",
  },
  {
    name: "COGS Depreciation",
    abbreviation: "CDEP",
    netSuiteType: "Cost of Goods Sold",
    isDefault: false,
    normalBalance: "Debit",
  },
  {
    name: "Operating Expenses",
    abbreviation: "OPEX",
    netSuiteType: "Expense",
    isDefault: true,
    normalBalance: "Debit",
  },
  {
    name: "General Depreciation",
    abbreviation: "EDEP",
    netSuiteType: "Expense",
    isDefault: false,
    normalBalance: "Debit",
  },
  {
    name: "Amortisation",
    abbreviation: "AMT",
    netSuiteType: "Expense",
    isDefault: false,
    normalBalance: "Debit",
  },
  {
    name: "Interest Income",
    abbreviation: "IINC",
    netSuiteType: "Other Income",
    isDefault: false,
    normalBalance: "Credit",
  },
  {
    name: "Other Income",
    abbreviation: "OINC",
    netSuiteType: "Other Income",
    isDefault: true,
    normalBalance: "Credit",
  },
  {
    name: "Interest Expenses",
    abbreviation: "IEXP",
    netSuiteType: "Other Expense",
    isDefault: false,
    normalBalance: "Debit",
  },
  {
    name: "Other Expenses",
    abbreviation: "OEXP",
    netSuiteType: "Other Expense",
    isDefault: true,
    normalBalance: "Debit",
  },
  {
    name: "Tax Expenses",
    abbreviation: "TEXP",
    netSuiteType: "Other Expense",
    isDefault: false,
    normalBalance: "Debit",
  },
];

// Sample financial data for fallback
const sampleFinancialData: FinancialData = {
  incomeStatement: [
    {
      id: "1",
      account: "Sales",
      account_name: "Sales Revenue",
      amount: 1400000,
      type: "revenue",
      date: "2024-03-01",
    },
    {
      id: "2",
      account: "COGS",
      account_name: "Cost of Goods Sold",
      amount: 960000,
      type: "cost_of_goods_sold",
      date: "2024-03-01",
    },
    {
      id: "3",
      account: "Salaries",
      account_name: "Salaries and Wages",
      amount: 180000,
      type: "expense",
      date: "2024-03-01",
    },
    {
      id: "4",
      account: "Marketing",
      account_name: "Marketing Expense",
      amount: 35000,
      type: "expense",
      date: "2024-03-01",
    },
  ],
  balanceSheet: [
    {
      id: "1",
      account: "Cash",
      amount: 450000,
      type: "asset",
      date: "2024-03-31",
    },
    {
      id: "2",
      account: "Accounts Receivable",
      amount: 275000,
      type: "asset",
      date: "2024-03-31",
    },
    {
      id: "3",
      account: "Inventory",
      amount: 320000,
      type: "asset",
      date: "2024-03-31",
    },
    {
      id: "4",
      account: "Accounts Payable",
      amount: 165000,
      type: "liability",
      date: "2024-03-31",
    },
  ],
  cashFlow: [],
  period: { startDate: "2024-03-01", endDate: "2024-03-31", type: "monthly" },
};

export default function IndividualMetricBlockComponent({
  permissions,
  block,
  onUpdate,
  onDelete,
  isSelected = false,
  onSelect,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging = false,
  selectedPeriod,
  financialData,
  loggedIn = true,
}: IndividualMetricBlockComponentProps) {
  const [showSettings, setShowSettings] = useState(false);
  const { financialData: contextFinancialData } = useFinanceData();
  const canEdit = permissions?.canEdit;

  // Data persistence logic - save calculated metric value to block
  React.useEffect(() => {
    const calculatedValue = calculateMetricValue();

    // Only update if the value has changed and is not zero (to avoid saving zero values unnecessarily)
    if (calculatedValue !== 0 && calculatedValue !== block.metricValue) {
      console.log(
        `IndividualMetric: Saving new value for ${block.metricType}:`,
        calculatedValue
      );
      onUpdate({ ...block, metricValue: calculatedValue });
    }
  }, [
    contextFinancialData,
    selectedPeriod,
    block.metricType,
    block.metricValue,
    onUpdate,
  ]);

  // Ensure data is saved to the block when it's first created and has no saved data
  React.useEffect(() => {
    if (block.metricValue !== undefined && block.metricValue !== 0) {
      console.log(
        `IndividualMetric: Block already has saved value for ${block.metricType}:`,
        block.metricValue
      );
      return;
    }

    // If no saved data, trigger a data update to initialize the block
    if (contextFinancialData && Object.keys(contextFinancialData).length > 0) {
      const calculatedValue = calculateMetricValue();
      if (calculatedValue !== 0) {
        console.log(
          `IndividualMetric: Initializing block with calculated value for ${block.metricType}:`,
          calculatedValue
        );
        onUpdate({ ...block, metricValue: calculatedValue });
      }
    }
  }, [block.metricValue, contextFinancialData, block.metricType, onUpdate]);

  // Calculate the specific metric value using comprehensive financial calculations
  const calculateMetricValue = (): number => {
    // Helper to get the current period key for context data
    const getCurrentPeriodKey = (period: SelectedPeriod): string => {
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

      let month: string;
      if (period.viewMode === "quarterly") {
        const quarterStartMonths = {
          1: 0, // January (Q1)
          2: 3, // April (Q2)
          3: 6, // July (Q3)
          4: 9, // October (Q4)
        };
        month = monthNames[quarterStartMonths[period.activeQuarter]];
      } else {
        month = monthNames[parseInt(period.month) - 1];
      }

      return `${month}-${period.year}`;
    };

    // Get current period data from context
    let currentPeriodData: any[] = [];

    if (contextFinancialData) {
      const currentPeriodKey = getCurrentPeriodKey(selectedPeriod);
      const periodData = contextFinancialData[currentPeriodKey];

      if (periodData && periodData.length > 0) {
        console.log(
          `IndividualMetric: Found ${periodData.length} items for period ${currentPeriodKey}`
        );

        // Extract income statement items and preserve the original balance/amount
        currentPeriodData = periodData
          .filter((item) => item.statement === "Income Statement")
          .map((item) => {
            const accountName =
              item.account_name || item.account || "Unknown Account";
            const accountType = item.account_type || "Expense";
            const balanceValue = item.balance || item.amount;

            return {
              ...item,
              account_name: accountName,
              account_type: accountType,
              balance: balanceValue,
            };
          });

        console.log(
          `IndividualMetric: Using ${currentPeriodData.length} Income Statement items`
        );
      } else {
        console.log(
          `IndividualMetric: No data found for period ${currentPeriodKey}`
        );
        return 0;
      }
    } else {
      console.log("IndividualMetric: No context financial data available");
      return 0;
    }

    if (currentPeriodData.length === 0) {
      return 0;
    }

    // Classify and compute signed values using the same logic as IncomeStatementSection
    const enriched = currentPeriodData
      .map((i) => {
        const ruleCandidates = classificationRules.filter(
          (r) => r.netSuiteType === i.account_type
        );
        let rule = ruleCandidates.find(
          (r) =>
            !r.isDefault &&
            i.account_name.toLowerCase().includes(r.name.toLowerCase())
        );
        if (!rule) rule = ruleCandidates.find((r) => r.isDefault);
        if (!rule) return null;

        const raw = parseFloat(i.balance) || 0;
        const value = rule.normalBalance === "Credit" ? -raw : raw;

        return {
          ...i,
          classCode: rule.abbreviation,
          signedValue: value,
        };
      })
      .filter(Boolean) as Array<any>;

    // Calculate totals using the same section mapping as IncomeStatementSection
    const sum = (codes: string[]) =>
      enriched
        .filter((i) => codes.includes(i.classCode))
        .reduce((acc, i) => acc + i.signedValue, 0);

    // Section codes exactly matching IncomeStatementSection
    const sectionMap: Record<string, string[]> = {
      REVENUE: ["INC"],
      COGS: ["COGS", "CDEP"],
      OPEX: ["OPEX", "EDEP", "AMT"],
      OTHER_INCOME: ["IINC", "OINC"],
      OTHER_EXPENSES: ["IEXP", "OEXP"],
      TAX: ["TEXP"],
    };

    const revenueTotal = sum(sectionMap.REVENUE);
    const cogsTotal = sum(sectionMap.COGS);
    const grossProfit = revenueTotal - cogsTotal;
    const opexTotal = sum(sectionMap.OPEX);
    const operatingIncome = grossProfit - opexTotal;
    const otherIncomeTotal = sum(sectionMap.OTHER_INCOME);
    const otherExpensesTotal = sum(sectionMap.OTHER_EXPENSES);
    const incomeBeforeTax =
      operatingIncome + otherIncomeTotal - otherExpensesTotal;
    const taxTotal = sum(sectionMap.TAX);
    const netIncome = incomeBeforeTax - taxTotal;

    console.log(`IndividualMetric calculations for ${block.metricType}:`, {
      revenue: revenueTotal,
      cogs: cogsTotal,
      grossProfit,
      opex: opexTotal,
      operatingIncome,
      netIncome,
    });

    // Return the appropriate metric based on the block type
    switch (block.metricType) {
      case "revenue":
        return revenueTotal;
      case "gross-profit":
        return grossProfit;
      case "operating-profit":
        return operatingIncome;
      case "profit-margin":
        return revenueTotal > 0 ? (netIncome / revenueTotal) * 100 : 0;
      case "expense-ratio":
        return revenueTotal > 0 ? (opexTotal / revenueTotal) * 100 : 0;
      default:
        return 0;
    }
  };

  const formatValue = (value: number, format: string) => {
    switch (format) {
      case "currency":
        return new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "USD",
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        }).format(value);
      case "percentage":
        return `${value.toFixed(1)}%`;
      case "ratio":
        return value.toFixed(2);
      default:
        return value.toString();
    }
  };

  const getTrendIcon = (value: number, format: string) => {
    // Removed trend icons since revenue-growth was removed
    return null;
  };

  const metric =
    metricDefinitions[block.metricType as keyof typeof metricDefinitions];
  if (!metric) return null;

  const IconComponent = metric.icon;

  // Determine which value to display - prioritize saved data over calculated data
  // This ensures shared reports show the correct saved data
  // For owners: shows new period data when available, falls back to saved data
  // For invited users: always shows saved data
  const valueToDisplay = React.useMemo(() => {
    const isOwner = permissions?.canEdit;
    const hasSavedValue =
      block.metricValue !== undefined && block.metricValue !== 0;
    const hasFinancialData = !!contextFinancialData;

    // For owners: use new calculated data if available, otherwise fall back to saved data
    // For invited users: always use saved data since they don't have financial data access
    if (isOwner && hasFinancialData) {
      const calculatedValue = calculateMetricValue();
      if (calculatedValue !== 0) {
        console.log(
          `IndividualMetric: Using calculated value for ${block.metricType}:`,
          calculatedValue
        );
        return calculatedValue;
      } else if (hasSavedValue) {
        console.log(
          `IndividualMetric: No new data available, falling back to saved value for ${block.metricType}:`,
          block.metricValue
        );
        return block.metricValue;
      }
    } else if (hasSavedValue) {
      console.log(
        `IndividualMetric: Using saved value for ${block.metricType}:`,
        block.metricValue
      );
      return block.metricValue;
    }

    console.log(`IndividualMetric: No data available for ${block.metricType}`);
    return 0;
  }, [block.metricValue, permissions, contextFinancialData, block.metricType]);

  // Get category for styling
  const getMetricCategory = (): MetricCategory => {
    if (block.metricType.includes("profit") || block.metricType === "revenue") {
      return "profitability";
    }
    if (
      block.metricType.includes("ratio") ||
      block.metricType.includes("margin")
    ) {
      return "efficiency";
    }
    return "profitability";
  };

  const category = getMetricCategory();

  // Color mapping based on category
  const categoryColors = {
    profitability: {
      bg: "bg-green-50 dark:bg-green-900/20",
      icon: "text-green-600 dark:text-green-400",
      iconBg: "bg-green-100 dark:bg-green-800",
    },
    efficiency: {
      bg: "bg-blue-50 dark:bg-blue-900/20",
      icon: "text-blue-600 dark:text-blue-400",
      iconBg: "bg-blue-100 dark:bg-blue-800",
    },
    liquidity: {
      bg: "bg-purple-50 dark:bg-purple-900/20",
      icon: "text-purple-600",
      iconBg: "bg-purple-100 dark:bg-purple-800",
    },
    growth: {
      bg: "bg-orange-50 dark:bg-orange-900/20",
      icon: "text-orange-600",
      iconBg: "bg-orange-100 dark:bg-orange-800",
    },
  };

  const colors = categoryColors[category] || categoryColors.profitability;

  return (
    <div
      className={cn(
        "group relative",
        isSelected && "ring-2 ring-blue-500",
        isDragging && "opacity-50"
      )}
      onClick={onSelect}
      draggable={true}
      onDragStart={(e) => {
        console.log("Metric drag start:", block.id);
        if (onDragStart) onDragStart(e);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        if (onDragOver) onDragOver(e);
      }}
      onDrop={(e) => {
        e.preventDefault();
        console.log("Metric drop:", block.id);
        if (onDrop) onDrop(e);
      }}
    >
      {/* Settings/Delete Controls */}
      {loggedIn && isSelected && canEdit && (
        <div className="absolute -top-4 right-2 flex gap-1 z-10">
          <Button
            size="sm"
            variant="outline"
            className="h-8 w-8 p-0 bg-white dark:bg-gray-800 shadow rounded-full"
            onClick={(e) => {
              e.stopPropagation();
              setShowSettings(!showSettings);
            }}
          >
            <Settings className="h-4 w-4" />
          </Button>

          {loggedIn && canEdit && (
            <Button
              size="sm"
              variant="outline"
              className="h-8 w-8 p-0 bg-white dark:bg-gray-800 shadow rounded-full"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(block.id);
              }}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      )}

      <div
        className={cn(
          "rounded-lg border border-border shadow-sm p-5",
          colors.bg
        )}
      >
        <div className="flex flex-col">
          <div className="flex items-center gap-2 mb-3">
            {/* Icon with colored background */}
            <div className={cn("p-2 rounded-full", colors.iconBg)}>
              <IconComponent className={cn("h-5 w-5", colors.icon)} />
            </div>

            {/* Metric Name */}
            <div className="text-foreground font-medium">
              {block.title || metric.label}
            </div>
          </div>

          {/* Large Value */}
          <div className="text-3xl font-bold text-foreground mb-2">
            {formatValue(valueToDisplay || 0, metric.format)}
          </div>

          {/* Date Badge */}
          <div className="text-xs text-muted-foreground mt-1 text-right">
            {selectedPeriod.month}/{selectedPeriod.year}
          </div>
        </div>

        {/* Settings Panel */}
        {showSettings && (
          <div className="mt-3 pt-3 border-t border-border">
            <select
              value={block.metricType}
              onChange={(e) =>
                onUpdate({ ...block, metricType: e.target.value as any })
              }
              className="w-full p-2 border border-border rounded-md text-sm bg-white dark:bg-gray-800 text-foreground"
            >
              {Object.entries(metricDefinitions).map(([key, def]) => (
                <option key={key} value={key}>
                  {def.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  );
}
