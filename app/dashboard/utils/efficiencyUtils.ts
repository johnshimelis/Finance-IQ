/**
 * efficiencyUtils.ts
 * Utility functions for calculating efficiency metrics from financial data.
 */

// Import any required utilities or type definitions
import { 
  calculateTotalIncomeBalance, 
  calculateTotalCOGSBalance,
  calculateTotalExpenseBalance
} from "./cashFlowUtils";

// Interface for efficiency metrics
export interface EfficiencyMetrics {
  // Raw values
  totalAssets: number;
  totalEquity: number;
  netIncome: number;
  revenue: number;
  annualisedRevenue: number;
  
  // Calculated metrics
  assetTurnover: number;
  assetTurnoverFormatted: string;
  returnOnEquity: number;
  returnOnEquityFormatted: string;
}

/**
 * Calculate efficiency metrics from financial data
 * 
 * @param financialData Array of financial data entries
 * @returns EfficiencyMetrics object with calculated values
 */
export function calculateEfficiencyMetrics(financialData: any[], previousPeriodData: any[] = []): EfficiencyMetrics {
  // Calculate base values for metrics
  const revenue = Math.abs(calculateTotalIncomeBalance(financialData));
  const cogs = Math.abs(calculateTotalCOGSBalance(financialData));
  const expenses = Math.abs(calculateTotalExpenseBalance(financialData));
  
  // Calculate profit values
  const grossProfit = revenue - cogs;
  const operatingIncome = grossProfit - expenses;
  const netIncome = operatingIncome; // Simplified, assuming no other income/expenses/taxes
  
  console.log("=== ROE CALCULATION DEBUGGING ===");
  console.log("Net Income calculated:", netIncome);
  
  // Extract balance sheet data - use account types from balance-sheet-table.tsx
  const balanceSheetItems = financialData.filter(i => 
    i.statement === 'Balance Sheet' && 
    !['COGS'].includes(i.account_type)
  );

  // Add retained earnings and net income entries if found in the data
  const re = financialData.find(x => x.statement === 'Retained Earnings');
  if (re) {
    console.log("Found Retained Earnings entry, adding to balance sheet items");
    // Clone the RE entry and mark it with RE_SUM type (like in balance-sheet-table.tsx)
    balanceSheetItems.push({ 
      ...re, 
      account_type: 'RE_SUM', 
      account_name: 'Retained Earnings', 
      account_number: re.account_number 
    });
  }
  
  console.log("Balance sheet items count:", balanceSheetItems.length);

  // Group accounts by type
  const assets = balanceSheetItems.filter(item => {
    const type = item.account_type;
    const isAsset = ['Bank', 'AcctRec', 'OthCurrAsset', 'UBR', 'INV', 'WIP', 'FixedAsset', 'IA', 'ONCA'].includes(type);
    return isAsset || (item.account_number && item.account_number.toString().startsWith('1'));
  });
  
  // Calculate total assets
  const totalAssets = assets.reduce((sum, item) => sum + Math.abs(parseFloat(item.balance)), 0);
  console.log("Total Assets calculated from balance sheet:", totalAssets);

  // Get equity accounts - following balance-sheet-table.tsx logic but excluding net income
  const equityAccounts = balanceSheetItems.filter(item => {
    const type = item.account_type;
    const name = item.account_name || '';
    
    // Include equity accounts like in balance-sheet-table.tsx
    const isEquity = (type === 'Equity' || type === 'RE_SUM') || 
                     (item.account_number && item.account_number.toString().startsWith('3'));
    
    // Exclude only net income accounts
    const isNetIncome = type === 'NI_SUM' || 
                       type === 'NI_SUM2' || 
                       name.includes('Net Income');
    
    const shouldInclude = isEquity && !isNetIncome;
    
    if (shouldInclude) {
      console.log("Including equity account:", name, "type:", type, "balance:", item.balance);
    } else if (isEquity && isNetIncome) {
      console.log("Excluding net income account:", name, "type:", type, "balance:", item.balance);
    }
    
    return shouldInclude;
  });
  
  console.log("Equity accounts count (excluding Net Income):", equityAccounts.length);
  
  // Calculate opening equity (excluding Net Income)
  // Always use absolute values for the equity calculation
  const openingEquity = equityAccounts.reduce((sum, item) => sum + Math.abs(parseFloat(item.balance)), 0);
  console.log("Opening Equity calculated (positive):", openingEquity);
  
  // If we don't have balance sheet data, use estimates
  const finalTotalAssets = totalAssets > 0 ? totalAssets : revenue * 2;
  const finalOpeningEquity = openingEquity > 0 ? openingEquity : (finalTotalAssets * 0.4);
  console.log("Final Opening Equity (after fallback check):", finalOpeningEquity);
  
  // Annualize revenue (assume current period is monthly)
  const annualisedRevenue = revenue * 12;
  
  // Calculate efficiency ratios exactly as in the spreadsheet
  
  // 1. Asset Turnover = Annualised Revenue / Total Assets
  const assetTurnover = finalTotalAssets > 0 ? annualisedRevenue / finalTotalAssets : 0;
  
  // 2. Return on Equity (ROE) = Net Income / Opening Total Equity * 100
  // Ensure we're using a positive equity value for the calculation
  const returnOnEquity = finalOpeningEquity > 0 ? (netIncome / finalOpeningEquity) * 100 : 0;
  console.log("Return on Equity calculation:", netIncome, "/", finalOpeningEquity, "* 100 =", returnOnEquity);
  console.log("=== END ROE CALCULATION DEBUGGING ===");
  
  // Format the values for display
  // Asset turnover should be displayed as a ratio (not a percentage)
  const assetTurnoverFormatted = assetTurnover.toFixed(2);
  const returnOnEquityFormatted = returnOnEquity.toFixed(2) + "%";
  
  // Return the calculated metrics
  return {
    totalAssets: finalTotalAssets,
    totalEquity: finalOpeningEquity,
    netIncome,
    revenue,
    annualisedRevenue,
    assetTurnover,
    assetTurnoverFormatted,
    returnOnEquity,
    returnOnEquityFormatted
  };
}

/**
 * Format percentage value with 2 decimal places
 */
export function formatEfficiencyPercentage(value: number): string {
  return (value * 100).toFixed(2) + "%";
} 