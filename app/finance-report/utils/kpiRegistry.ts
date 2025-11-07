import {
  calculateTotalIncomeBalance,
  calculateTotalCOGSBalance,
  calculateTotalExpenseBalance,
  calculateTotalAccountsReceivableBalance,
  calculateTotalAccountsPayableBalance,
  calculateTotalInventoryBalance,
  calculateTotalBankAccountBalance,
  calculateTotalFixedAssetsBalance,
  calculateTotalOtherCurrentAssetBalance,
  calculateTotalCreditCardBalance,
  calculateTotalDeferredRevenueBalance,
  calculateTotalTaxLiabilityBalance,
  calculateTotalOtherCurrentLiabilitiesBalance,
  calculateTotalLongTermDebtBalance,
  calculateTotalWorkInProgressBalance,
  calculateTotalOtherNonCurrentAssetsBalance,
  calculateTotalIntangibleAssetsBalance,
  calculateTotalOtherIncomeBalance,
} from "@/app/dashboard/utils/cashFlowUtils";

export type KpiFormat = "currency" | "percent" | "days" | "times" | "number";

export interface KpiDefinition {
  id: string;
  label: string;
  category:
    | "profitability"
    | "liquidity"
    | "efficiency"
    | "cash-flow"
    | "growth";
  format: KpiFormat;
  description?: string;
  calculate: (financialData: any[]) => number;
}

// Calculate helper functions
function calculateRevenue(data: any[]): number {
  return Math.abs(calculateTotalIncomeBalance(data));
}

function calculateGrossProfit(data: any[]): number {
  const revenue = calculateRevenue(data);
  const cogs = Math.abs(calculateTotalCOGSBalance(data));
  return revenue - cogs;
}

function calculateGrossProfitMargin(data: any[]): number {
  const revenue = calculateRevenue(data);
  const grossProfit = calculateGrossProfit(data);
  return revenue > 0 ? (grossProfit / revenue) * 100 : 0;
}

function calculateOperatingIncome(data: any[]): number {
  const grossProfit = calculateGrossProfit(data);
  const expenses = Math.abs(calculateTotalExpenseBalance(data));
  return grossProfit - expenses;
}

function calculateOperatingProfitMargin(data: any[]): number {
  const revenue = calculateRevenue(data);
  const operatingIncome = calculateOperatingIncome(data);
  return revenue > 0 ? (operatingIncome / revenue) * 100 : 0;
}

function calculateNetIncome(data: any[]): number {
  const operatingIncome = calculateOperatingIncome(data);
  const otherIncome = Math.abs(calculateTotalOtherIncomeBalance(data));
  return operatingIncome + otherIncome;
}

function calculateNetProfitMargin(data: any[]): number {
  const revenue = calculateRevenue(data);
  const netIncome = calculateNetIncome(data);
  return revenue > 0 ? (netIncome / revenue) * 100 : 0;
}

function calculateCashOnHand(data: any[]): number {
  return Math.abs(calculateTotalBankAccountBalance(data));
}

function calculateCurrentAssets(data: any[]): number {
  const cash = calculateCashOnHand(data);
  const ar = Math.abs(calculateTotalAccountsReceivableBalance(data));
  const inventory = Math.abs(calculateTotalInventoryBalance(data));
  const wip = Math.abs(calculateTotalWorkInProgressBalance(data));
  const otherCurrent = Math.abs(calculateTotalOtherCurrentAssetBalance(data));
  return cash + ar + inventory + wip + otherCurrent;
}

function calculateCurrentLiabilities(data: any[]): number {
  const ap = Math.abs(calculateTotalAccountsPayableBalance(data));
  const cc = Math.abs(calculateTotalCreditCardBalance(data));
  const deferred = Math.abs(calculateTotalDeferredRevenueBalance(data));
  const tax = Math.abs(calculateTotalTaxLiabilityBalance(data));
  const otherCurrent = Math.abs(
    calculateTotalOtherCurrentLiabilitiesBalance(data)
  );
  return ap + cc + deferred + tax + otherCurrent;
}

function calculateCurrentRatio(data: any[]): number {
  const currentAssets = calculateCurrentAssets(data);
  const currentLiabilities = calculateCurrentLiabilities(data);
  return currentLiabilities > 0 ? currentAssets / currentLiabilities : 0;
}

function calculateQuickRatio(data: any[]): number {
  const cash = calculateCashOnHand(data);
  const ar = Math.abs(calculateTotalAccountsReceivableBalance(data));
  const currentLiabilities = calculateCurrentLiabilities(data);
  return currentLiabilities > 0 ? (cash + ar) / currentLiabilities : 0;
}

function calculateCashRatio(data: any[]): number {
  const cash = calculateCashOnHand(data);
  const currentLiabilities = calculateCurrentLiabilities(data);
  return currentLiabilities > 0 ? cash / currentLiabilities : 0;
}

function calculateWorkingCapital(data: any[]): number {
  const currentAssets = calculateCurrentAssets(data);
  const currentLiabilities = calculateCurrentLiabilities(data);
  return currentAssets - currentLiabilities;
}

function calculateTotalAssets(data: any[]): number {
  const currentAssets = calculateCurrentAssets(data);
  const fixedAssets = Math.abs(calculateTotalFixedAssetsBalance(data));
  const intangible = Math.abs(calculateTotalIntangibleAssetsBalance(data));
  const otherNonCurrent = Math.abs(
    calculateTotalOtherNonCurrentAssetsBalance(data)
  );
  return currentAssets + fixedAssets + intangible + otherNonCurrent;
}

function calculateAssetTurnover(data: any[]): number {
  const revenue = calculateRevenue(data);
  const totalAssets = calculateTotalAssets(data);
  // Annualize monthly revenue
  const annualizedRevenue = revenue * 12;
  return totalAssets > 0 ? annualizedRevenue / totalAssets : 0;
}

function calculateAccountsReceivableDays(data: any[]): number {
  const ar = Math.abs(calculateTotalAccountsReceivableBalance(data));
  const revenue = calculateRevenue(data);
  // Monthly revenue * 30 = daily revenue estimate
  return revenue > 0 ? ar / (revenue / 30) : 0;
}

function calculateInventoryDays(data: any[]): number {
  const inventory = Math.abs(calculateTotalInventoryBalance(data));
  const cogs = Math.abs(calculateTotalCOGSBalance(data));
  // Monthly COGS * 30 = daily COGS estimate
  return cogs > 0 ? inventory / (cogs / 30) : 0;
}

function calculateAccountsPayableDays(data: any[]): number {
  const ap = Math.abs(calculateTotalAccountsPayableBalance(data));
  const cogs = Math.abs(calculateTotalCOGSBalance(data));
  // Monthly COGS * 30 = daily COGS estimate
  return cogs > 0 ? ap / (cogs / 30) : 0;
}

function calculateNetCashFlow(data: any[], previousData: any[]): number {
  const currentCash = calculateCashOnHand(data);
  const previousCash = previousData ? calculateCashOnHand(previousData) : 0;
  return currentCash - previousCash;
}

function calculateRevenueGrowth(data: any[], previousData: any[]): number {
  const currentRevenue = calculateRevenue(data);
  const previousRevenue = previousData ? calculateRevenue(previousData) : 0;
  return previousRevenue > 0
    ? ((currentRevenue - previousRevenue) / previousRevenue) * 100
    : 0;
}

// KPI Registry
export const KPI_REGISTRY: KpiDefinition[] = [
  // Profitability KPIs
  {
    id: "revenue",
    label: "Revenue",
    category: "profitability",
    format: "currency",
    description: "Total revenue from all sources",
    calculate: calculateRevenue,
  },
  {
    id: "gross-profit",
    label: "Gross Profit",
    category: "profitability",
    format: "currency",
    description: "Revenue minus cost of goods sold",
    calculate: calculateGrossProfit,
  },
  {
    id: "gross-profit-margin",
    label: "Gross Profit Margin",
    category: "profitability",
    format: "percent",
    description: "Gross profit as a percentage of revenue",
    calculate: calculateGrossProfitMargin,
  },
  {
    id: "operating-income",
    label: "Operating Income",
    category: "profitability",
    format: "currency",
    description: "Gross profit minus operating expenses",
    calculate: calculateOperatingIncome,
  },
  {
    id: "operating-profit-margin",
    label: "Operating Profit Margin",
    category: "profitability",
    format: "percent",
    description: "Operating income as a percentage of revenue",
    calculate: calculateOperatingProfitMargin,
  },
  {
    id: "net-income",
    label: "Net Income",
    category: "profitability",
    format: "currency",
    description: "Operating income plus other income",
    calculate: calculateNetIncome,
  },
  {
    id: "net-profit-margin",
    label: "Net Profit Margin",
    category: "profitability",
    format: "percent",
    description: "Net income as a percentage of revenue",
    calculate: calculateNetProfitMargin,
  },
  // Liquidity KPIs
  {
    id: "cash-on-hand",
    label: "Cash on Hand",
    category: "liquidity",
    format: "currency",
    description: "Total cash and cash equivalents",
    calculate: calculateCashOnHand,
  },
  {
    id: "current-ratio",
    label: "Current Ratio",
    category: "liquidity",
    format: "number",
    description: "Current assets divided by current liabilities",
    calculate: calculateCurrentRatio,
  },
  {
    id: "quick-ratio",
    label: "Quick Ratio",
    category: "liquidity",
    format: "number",
    description: "Cash and accounts receivable divided by current liabilities",
    calculate: calculateQuickRatio,
  },
  {
    id: "cash-ratio",
    label: "Cash Ratio",
    category: "liquidity",
    format: "number",
    description: "Cash divided by current liabilities",
    calculate: calculateCashRatio,
  },
  {
    id: "working-capital",
    label: "Working Capital",
    category: "liquidity",
    format: "currency",
    description: "Current assets minus current liabilities",
    calculate: calculateWorkingCapital,
  },
  // Efficiency KPIs
  {
    id: "asset-turnover",
    label: "Asset Turnover",
    category: "efficiency",
    format: "times",
    description: "Annualized revenue divided by total assets",
    calculate: calculateAssetTurnover,
  },
  {
    id: "accounts-receivable-days",
    label: "Accounts Receivable Days",
    category: "efficiency",
    format: "days",
    description: "Average number of days to collect receivables",
    calculate: calculateAccountsReceivableDays,
  },
  {
    id: "inventory-days",
    label: "Inventory Days",
    category: "efficiency",
    format: "days",
    description: "Average number of days inventory is held",
    calculate: calculateInventoryDays,
  },
  {
    id: "accounts-payable-days",
    label: "Accounts Payable Days",
    category: "efficiency",
    format: "days",
    description: "Average number of days to pay suppliers",
    calculate: calculateAccountsPayableDays,
  },
  // Cash Flow KPIs (require previous period data)
  {
    id: "net-cash-flow",
    label: "Net Cash Flow",
    category: "cash-flow",
    format: "currency",
    description: "Change in cash from previous period",
    calculate: (data: any[]) => {
      // This will be handled specially in the component with previous period data
      return 0;
    },
  },
  // Growth KPIs (require previous period data)
  {
    id: "revenue-growth",
    label: "Revenue Growth",
    category: "growth",
    format: "percent",
    description: "Percentage change in revenue from previous period",
    calculate: (data: any[]) => {
      // This will be handled specially in the component with previous period data
      return 0;
    },
  },
];

/**
 * Get KPI by ID
 */
export function getKpiById(id: string): KpiDefinition | undefined {
  return KPI_REGISTRY.find((kpi) => kpi.id === id);
}

/**
 * Get KPIs by category
 */
export function getKpisByCategory(
  category: KpiDefinition["category"]
): KpiDefinition[] {
  return KPI_REGISTRY.filter((kpi) => kpi.category === category);
}

/**
 * Get all categories
 */
export function getKpiCategories(): Array<{
  value: KpiDefinition["category"];
  label: string;
}> {
  return [
    { value: "profitability", label: "Profitability" },
    { value: "liquidity", label: "Liquidity" },
    { value: "efficiency", label: "Efficiency" },
    { value: "cash-flow", label: "Cash Flow" },
    { value: "growth", label: "Growth" },
  ];
}
