/**
 * Example usage of the financial calculations utility
 */
import { 
  calculateFinancialMetrics,
  calculateAllMonthlyMetrics,
  calculateYearlyMetrics,
  generateAllDataPoints,
  MonthlyFinancialData,
  FinancialMetrics
} from './financialCalculations';

/**
 * Example function to calculate key metrics for all months
 */
export async function calculateMonthlyFinancialMetrics(userId: string, instanceId?: string): Promise<Record<string, FinancialMetrics>> {
  try {
    // 1. Fetch financial data from API
    const response = await fetch(`/api/financial-data?userId=${userId}${instanceId ? `&instanceId=${instanceId}` : ''}`);
    const userData = await response.json();
    
    if (!userData.success || !userData.data?.financial_data) {
      console.error('No financial data found');
      return {};
    }
    
    // 2. Use our utility to calculate metrics for all months
    const allFinancialData = userData.data.financial_data as MonthlyFinancialData;
    const monthlyMetrics = calculateAllMonthlyMetrics(allFinancialData);
    
    console.log('Successfully calculated metrics for', Object.keys(monthlyMetrics).length, 'months');
    return monthlyMetrics;
  } catch (error) {
    console.error('Error calculating financial metrics:', error);
    return {};
  }
}

/**
 * Example function to get data points for charting
 */
export async function getDataPointsForMetric(
  userId: string, 
  metricId: string, 
  includeYearly: boolean = true,
  instanceId?: string
): Promise<Array<{
  date: string;
  value: number;
  month: number;
  year: number;
  shortDate: string;
  isYearly?: boolean;
}>> {
  try {
    // 1. Fetch financial data from API
    const response = await fetch(`/api/financial-data?userId=${userId}${instanceId ? `&instanceId=${instanceId}` : ''}`);
    const userData = await response.json();
    
    if (!userData.success || !userData.data?.financial_data) {
      console.error('No financial data found');
      return [];
    }
    
    // 2. Use our utility to generate data points
    const allFinancialData = userData.data.financial_data as MonthlyFinancialData;
    const dataPoints = generateAllDataPoints(allFinancialData, metricId, includeYearly);
    
    console.log(`Generated ${dataPoints.length} data points for ${metricId}`);
    return dataPoints;
  } catch (error) {
    console.error('Error generating data points:', error);
    return [];
  }
}

/**
 * Example of calculating gross profit margin
 */
export function calculateGrossMarginFromRevenueAndCOGS(revenue: number, cogs: number): number {
  if (revenue <= 0) return 0;
  const grossProfit = revenue - cogs;
  return (grossProfit / revenue) * 100;
}

/**
 * Example of checking for profit calculation accuracy
 */
export function verifyProfitCalculationAccuracy(financialMetrics: FinancialMetrics): boolean {
  // Check if gross profit = revenue - cogs
  const calculatedGrossProfit = financialMetrics.revenue - financialMetrics.cogs;
  const grossProfitAccurate = Math.abs(calculatedGrossProfit - financialMetrics.grossProfit) < 0.01;
  
  // Check if operating profit = gross profit - expenses
  const calculatedOperatingProfit = financialMetrics.grossProfit - financialMetrics.expenses;
  const operatingProfitAccurate = Math.abs(calculatedOperatingProfit - financialMetrics.operatingProfit) < 0.01;
  
  // Check if net profit = operating profit + other income - other expenses
  const calculatedNetProfit = financialMetrics.operatingProfit + financialMetrics.otherIncome - financialMetrics.otherExpenses;
  const netProfitAccurate = Math.abs(calculatedNetProfit - financialMetrics.netProfit) < 0.01;
  
  // Check if profit margins are calculated correctly
  const calculatedGrossProfitMargin = financialMetrics.revenue > 0 ? 
    (financialMetrics.grossProfit / financialMetrics.revenue) * 100 : 0;
  const grossMarginAccurate = Math.abs(calculatedGrossProfitMargin - financialMetrics.grossProfitMargin) < 0.01;
  
  // Log verification results
  console.log('Profit Calculation Verification:');
  console.log(`- Gross Profit: ${grossProfitAccurate ? 'Accurate' : 'Inaccurate'}`);
  console.log(`- Operating Profit: ${operatingProfitAccurate ? 'Accurate' : 'Inaccurate'}`);
  console.log(`- Net Profit: ${netProfitAccurate ? 'Accurate' : 'Inaccurate'}`);
  console.log(`- Gross Margin: ${grossMarginAccurate ? 'Accurate' : 'Inaccurate'}`);
  
  return grossProfitAccurate && operatingProfitAccurate && netProfitAccurate && grossMarginAccurate;
} 