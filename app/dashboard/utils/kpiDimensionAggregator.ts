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
    return {
      profitability: [],
      liquidity: [],
      efficiency: [],
      growth: [],
      cashFlow: [],
    };
  }

  const filteredData = allData.filter(
    (item) => item[fieldName] === dimensionValue
  );

  // Calculate all KPI categories for this filtered data
  const profitability = calculateProfitabilityMetrics(filteredData);
  const liquidity = calculateLiquidityMetrics(filteredData);
  const efficiency = calculateEfficiencyMetrics(filteredData, []);
  const growth = calculateGrowthMetrics(filteredData, []);

  // Calculate cash flow metrics
  const cashFlow = calculateCashFlowMetrics(filteredData, []);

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
        result: `$${Math.abs(netCashFlow).toLocaleString()}`,
        ...getDirectionAndStatus(netCashFlow, prevNetCashFlow),
        percentile: null,
        alert: false,
        comparisonValue: previousData?.length
          ? `$${Math.abs(prevNetCashFlow).toLocaleString()}`
          : undefined,
        difference: previousData?.length
          ? `$${Math.abs(netCashFlow - prevNetCashFlow).toLocaleString()}`
          : undefined,
      },
      {
        name: "Cash Balance",
        result: `$${cashBalance.toLocaleString()}`,
        ...getDirectionAndStatus(cashBalance, 0), // No previous comparison for balance
        percentile: null,
        alert: false,
      },
      {
        name: "Accounts Receivable",
        result: `$${accountsReceivable.toLocaleString()}`,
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
