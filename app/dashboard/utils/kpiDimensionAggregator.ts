/**
 * Utility functions for calculating KPIs for specific dimension values
 * Used to support dimension columns in KPI dashboard
 */

import { calculateProfitabilityMetrics } from "./profitabilityUtils";
import { calculateLiquidityMetrics } from "./liquidityUtils";
import { calculateEfficiencyMetrics } from "./efficiencyUtils";
import { calculateGrowthMetrics } from "./growthUtils";
import {
  calculateTotalIncomeBalance,
  calculateTotalCOGSBalance,
  calculateTotalExpenseBalance,
  calculateTotalAccountsReceivableBalance,
  calculateTotalBankAccountBalance,
  calculateNetCashFlow,
} from "./cashFlowUtils";

export interface KPIDimensionResult {
  profitability: any[];
  liquidity: any[];
  efficiency: any[];
  growth: any[];
  cashFlow: any[];
}

/**
 * Calculate KPIs for a specific dimension value
 */
export function calculateKPIsForDimension(
  allData: any[],
  dimensionType: string,
  dimensionValue: string
): KPIDimensionResult {
  // Filter data for this specific dimension value
  const fieldMapping: Record<string, string> = {
    accounts: "account_name",
    classes: "class_name",
    departments: "department_name",
    locations: "location_name",
    subsidiaries: "subsidiary_name",
  };

  const fieldName = fieldMapping[dimensionType];
  if (!fieldName) {
    // Return empty results if dimension type is not supported
    console.warn(
      `Unsupported dimension type: ${dimensionType}`,
      "Supported types:",
      Object.keys(fieldMapping)
    );
    return {
      profitability: [],
      liquidity: [],
      efficiency: [],
      growth: [],
      cashFlow: [],
    };
  }

  console.log(`Calculating KPIs for dimension: ${dimensionType}`, {
    dimensionValue,
    fieldName,
    totalDataCount: allData.length,
    sampleData: allData.slice(0, 3).map((item) => ({
      [fieldName]: item[fieldName],
      account_name: item.account_name,
    })),
  });

  const filteredData = allData.filter(
    (item) => item[fieldName] === dimensionValue
  );

  console.log(`Filtered data for ${dimensionValue}:`, {
    filteredCount: filteredData.length,
    dimensionValue,
    fieldName,
    uniqueValues: [
      ...new Set(allData.map((item) => item[fieldName]).filter(Boolean)),
    ].slice(0, 10),
  });

  // Calculate all KPI categories for this filtered data
  const profitabilityMetrics = calculateProfitabilityMetrics(filteredData);
  const liquidityMetrics = calculateLiquidityMetrics(filteredData);
  const efficiencyMetrics = calculateEfficiencyMetrics(filteredData, []);
  const growthMetrics = calculateGrowthMetrics(filteredData, []);

  // Calculate cash flow metrics
  const cashFlowMetrics = calculateCashFlowMetrics(filteredData, []);

  // Convert metrics to KPI format
  const profitability = convertProfitabilityToKPIs(profitabilityMetrics);
  const liquidity = convertLiquidityToKPIs(liquidityMetrics);
  const efficiency = convertEfficiencyToKPIs(efficiencyMetrics);
  const growth = convertGrowthToKPIs(growthMetrics);
  const cashFlow = cashFlowMetrics; // Already in KPI format

  console.log(`KPI results for ${dimensionValue}:`, {
    profitabilityCount: Array.isArray(profitability)
      ? profitability.length
      : "not array",
    liquidityCount: Array.isArray(liquidity) ? liquidity.length : "not array",
    efficiencyCount: Array.isArray(efficiency)
      ? efficiency.length
      : "not array",
    growthCount: Array.isArray(growth) ? growth.length : "not array",
    cashFlowCount: Array.isArray(cashFlow) ? cashFlow.length : "not array",
  });

  return {
    profitability,
    liquidity,
    efficiency,
    growth,
    cashFlow,
  };
}

/**
 * Calculate cash flow metrics for filtered data
 */
function calculateCashFlowMetrics(
  currentData: any[],
  previousData: any[] = []
): any[] {
  if (!currentData?.length) {
    return [];
  }

  try {
    // Calculate Net Cash Flow
    const netCashFlow = calculateNetCashFlow(currentData, previousData);
    const prevNetCashFlow =
      previousData?.length > 0 ? calculateNetCashFlow(previousData, []) : 0;

    // Calculate key balance totals
    const revenue = Math.abs(calculateTotalIncomeBalance(currentData));
    const cogs = Math.abs(calculateTotalCOGSBalance(currentData));
    const expenses = Math.abs(calculateTotalExpenseBalance(currentData));
    const cashBalance = Math.abs(calculateTotalBankAccountBalance(currentData));
    const accountsReceivable = Math.abs(
      calculateTotalAccountsReceivableBalance(currentData)
    );

    // For previous period comparisons
    const prevRevenue = previousData?.length
      ? Math.abs(calculateTotalIncomeBalance(previousData))
      : 0;
    const prevCogs = previousData?.length
      ? Math.abs(calculateTotalCOGSBalance(previousData))
      : 0;
    const prevExpenses = previousData?.length
      ? Math.abs(calculateTotalExpenseBalance(previousData))
      : 0;

    // Calculate basic cash flow metrics
    const grossProfit = revenue - cogs;
    const operatingIncome = grossProfit - expenses;
    const netIncome = operatingIncome; // Simplified

    // Previous period values
    const prevGrossProfit = prevRevenue - prevCogs;
    const prevOperatingIncome = prevGrossProfit - prevExpenses;

    // Helper function to determine direction and status
    const getDirectionAndStatus = (current: number, previous: number) => {
      const isIncreasing = current > previous;
      return {
        direction: isIncreasing ? "up" : "down",
        status: isIncreasing ? "positive" : "negative",
      };
    };

    // Create cash flow KPIs
    const cashFlowKPIs = [
      {
        name: "Net Cash Flow",
        result: `$${Math.abs(netCashFlow).toLocaleString(undefined, {
          maximumFractionDigits: 0,
        })}`,
        ...getDirectionAndStatus(netCashFlow, prevNetCashFlow),
        percentile: null,
        alert: false,
        comparisonValue: previousData?.length
          ? `$${Math.abs(prevNetCashFlow).toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}`
          : undefined,
        difference: previousData?.length
          ? `$${Math.abs(netCashFlow - prevNetCashFlow).toLocaleString(
              undefined,
              { maximumFractionDigits: 0 }
            )}`
          : undefined,
      },
      {
        name: "Cash Balance",
        result: `$${cashBalance.toLocaleString(undefined, {
          maximumFractionDigits: 0,
        })}`,
        ...getDirectionAndStatus(cashBalance, 0), // No previous comparison for balance
        percentile: null,
        alert: false,
      },
      {
        name: "Accounts Receivable",
        result: `$${accountsReceivable.toLocaleString(undefined, {
          maximumFractionDigits: 0,
        })}`,
        ...getDirectionAndStatus(accountsReceivable, 0),
        percentile: null,
        alert: false,
      },
    ];

    return cashFlowKPIs;
  } catch (error) {
    console.error("Error calculating cash flow metrics:", error);
    return [];
  }
}

/**
 * Calculate KPIs for multiple dimension values
 */
export function calculateKPIsForMultipleDimensions(
  allData: any[],
  dimensionType: string,
  dimensionValues: Array<{ id: string; name: string }>
): Record<string, KPIDimensionResult> {
  const results: Record<string, KPIDimensionResult> = {};

  dimensionValues.forEach((dimValue) => {
    results[dimValue.name] = calculateKPIsForDimension(
      allData,
      dimensionType,
      dimValue.name
    );
  });

  return results;
}

/**
 * Calculate consolidated KPIs across all selected dimension values
 * Returns KPIs calculated from the sum of KPI values across all dimensions
 */
export function calculateConsolidatedKPIs(
  allData: any[],
  dimensionType: string,
  selectedValues: Array<{ id: string; name: string }>
): KPIDimensionResult {
  // Calculate KPIs for each selected dimension value
  const dimensionKPIs = calculateKPIsForMultipleDimensions(
    allData,
    dimensionType,
    selectedValues
  );

  // Sum KPI values across all dimensions
  const consolidatedResult: KPIDimensionResult = {
    profitability: [],
    liquidity: [],
    efficiency: [],
    growth: [],
    cashFlow: [],
  };

  // For each KPI category, sum values from all dimensions
  const categories = [
    "profitability",
    "liquidity",
    "efficiency",
    "growth",
    "cashFlow",
  ];

  categories.forEach((category) => {
    // Get all KPIs for this category across all dimensions
    const allKPIs: any[] = [];
    Object.values(dimensionKPIs).forEach((dimResult) => {
      if (dimResult[category]) {
        allKPIs.push(...dimResult[category]);
      }
    });

    // Group by KPI name and sum
    const kpiMap = new Map();
    allKPIs.forEach((kpi) => {
      if (!kpiMap.has(kpi.name)) {
        kpiMap.set(kpi.name, { ...kpi, values: [] });
      }
      // Extract numeric value from result string
      const match = kpi.result.match(/[\d,.]+/);
      if (match) {
        const value = parseFloat(match[0].replace(/,/g, ""));
        kpiMap.get(kpi.name).values.push(value);
      }
    });

    // Calculate consolidated values
    consolidatedResult[category] = Array.from(kpiMap.values()).map((kpi) => {
      const sum = kpi.values.reduce((a, b) => a + b, 0);
      const isPercentage = kpi.result.includes("%");
      const isCurrency = kpi.result.includes("$");

      return {
        ...kpi,
        result: isPercentage
          ? `${sum.toFixed(1)}%`
          : isCurrency
          ? `$${Math.abs(sum).toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}`
          : sum.toFixed(1),
        direction: sum >= 0 ? "up" : "down",
        status: sum >= 0 ? "positive" : "negative",
      };
    });
  });

  return consolidatedResult;
}

/**
 * Convert profitability metrics to KPI format
 */
function convertProfitabilityToKPIs(metrics: any): any[] {
  if (!metrics) return [];

  return [
    {
      name: "Revenue",
      result: `$${Math.abs(metrics.revenue || 0).toLocaleString(undefined, {
        maximumFractionDigits: 0,
      })}`,
      direction: "up",
      status: "positive",
      percentile: null,
    },
    {
      name: "Gross Profit",
      result: `$${Math.abs(metrics.grossProfit || 0).toLocaleString(undefined, {
        maximumFractionDigits: 0,
      })}`,
      direction: metrics.grossProfit >= 0 ? "up" : "down",
      status: metrics.grossProfit >= 0 ? "positive" : "negative",
      percentile: null,
    },
    {
      name: "Gross Profit Margin (%)",
      result: `${(metrics.grossProfitMargin || 0).toFixed(1)}%`,
      direction: metrics.grossProfitMargin >= 0 ? "up" : "down",
      status: metrics.grossProfitMargin >= 0 ? "positive" : "negative",
      percentile: null,
    },
    {
      name: "Operating Income",
      result: `$${Math.abs(metrics.operatingProfit || 0).toLocaleString(
        undefined,
        { maximumFractionDigits: 0 }
      )}`,
      direction: metrics.operatingProfit >= 0 ? "up" : "down",
      status: metrics.operatingProfit >= 0 ? "positive" : "negative",
      percentile: null,
    },
    {
      name: "Operating Profit Margin (%)",
      result: `${(metrics.operatingProfitMargin || 0).toFixed(1)}%`,
      direction: metrics.operatingProfitMargin >= 0 ? "up" : "down",
      status: metrics.operatingProfitMargin >= 0 ? "positive" : "negative",
      percentile: null,
    },
  ];
}

/**
 * Convert liquidity metrics to KPI format
 */
function convertLiquidityToKPIs(metrics: any): any[] {
  if (!metrics) return [];

  return [
    {
      name: "Current Ratio",
      result: (metrics.currentRatio || 0).toFixed(2),
      direction: metrics.currentRatio >= 1 ? "up" : "down",
      status: metrics.currentRatio >= 1 ? "positive" : "negative",
      percentile: null,
    },
    {
      name: "Quick Ratio",
      result: (metrics.quickRatio || 0).toFixed(2),
      direction: metrics.quickRatio >= 1 ? "up" : "down",
      status: metrics.quickRatio >= 1 ? "positive" : "negative",
      percentile: null,
    },
    {
      name: "Cash Ratio",
      result: (metrics.cashRatio || 0).toFixed(2),
      direction: metrics.cashRatio >= 0.2 ? "up" : "down",
      status: metrics.cashRatio >= 0.2 ? "positive" : "negative",
      percentile: null,
    },
  ];
}

/**
 * Convert efficiency metrics to KPI format
 */
function convertEfficiencyToKPIs(metrics: any): any[] {
  if (!metrics) return [];

  return [
    {
      name: "Return on Assets (ROA)",
      result: `${(metrics.roa || 0).toFixed(2)}%`,
      direction: metrics.roa >= 0 ? "up" : "down",
      status: metrics.roa >= 0 ? "positive" : "negative",
      percentile: null,
    },
    {
      name: "Return on Equity (ROE)",
      result: `${(metrics.roe || 0).toFixed(2)}%`,
      direction: metrics.roe >= 0 ? "up" : "down",
      status: metrics.roe >= 0 ? "positive" : "negative",
      percentile: null,
    },
    {
      name: "Asset Turnover",
      result: (metrics.assetTurnover || 0).toFixed(2),
      direction: metrics.assetTurnover >= 1 ? "up" : "down",
      status: metrics.assetTurnover >= 1 ? "positive" : "negative",
      percentile: null,
    },
  ];
}

/**
 * Convert growth metrics to KPI format
 */
function convertGrowthToKPIs(metrics: any): any[] {
  if (!metrics) return [];

  return [
    {
      name: "Revenue Growth",
      result: `${(metrics.revenueGrowth || 0).toFixed(1)}%`,
      direction: metrics.revenueGrowth >= 0 ? "up" : "down",
      status: metrics.revenueGrowth >= 0 ? "positive" : "negative",
      percentile: null,
    },
    {
      name: "Profit Growth",
      result: `${(metrics.profitGrowth || 0).toFixed(1)}%`,
      direction: metrics.profitGrowth >= 0 ? "up" : "down",
      status: metrics.profitGrowth >= 0 ? "positive" : "negative",
      percentile: null,
    },
  ];
}

/**
 * Convert cash flow metrics to KPI format
 */
function convertCashFlowToKPIs(metrics: any): any[] {
  if (!metrics) return [];

  return [
    {
      name: "Operating Cash Flow",
      result: `$${Math.abs(metrics.operatingCashFlow || 0).toLocaleString(
        undefined,
        {
          maximumFractionDigits: 0,
        }
      )}`,
      direction: metrics.operatingCashFlow >= 0 ? "up" : "down",
      status: metrics.operatingCashFlow >= 0 ? "positive" : "negative",
      percentile: null,
    },
    {
      name: "Free Cash Flow",
      result: `$${Math.abs(metrics.freeCashFlow || 0).toLocaleString(
        undefined,
        {
          maximumFractionDigits: 0,
        }
      )}`,
      direction: metrics.freeCashFlow >= 0 ? "up" : "down",
      status: metrics.freeCashFlow >= 0 ? "positive" : "negative",
      percentile: null,
    },
    {
      name: "Cash Flow Margin (%)",
      result: `${(metrics.cashFlowMargin || 0).toFixed(1)}%`,
      direction: metrics.cashFlowMargin >= 0 ? "up" : "down",
      status: metrics.cashFlowMargin >= 0 ? "positive" : "negative",
      percentile: null,
    },
  ];
}
