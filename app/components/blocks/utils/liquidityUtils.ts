// Utility functions for liquidity metrics calculation

import { formatCurrency } from '@/lib/utils';
import { 
  calculateTotalBankAccountBalance,
  calculateTotalAccountsReceivableBalance
} from './cashFlowUtils';

/**
 * Calculate total bank account balance (Cash & Equivalents)
 * This extends the cashFlowUtils function to also include accounts with 'cash' in the name
 * @param data Financial data array
 * @returns Total bank account balance
 */
export function calculateTotalCashBalance(data: any[]): number {
  // Use the existing bank account balance calculation
  const bankBalance = calculateTotalBankAccountBalance(data);
  
  // Also find any other cash accounts not categorized as 'Bank'
  const additionalCashAccounts = data
    .filter(item => 
      // Only include items that are not already categorized as 'Bank'
      item.account_type !== 'Bank' && 
      // But have 'cash' in their name and start with a 1 (asset)
      item.account_number && 
      item.account_number.toString().startsWith('1') && 
      item.account_name?.toLowerCase().includes('cash'))
    .reduce((sum, item) => sum + parseFloat(item.balance || '0'), 0);
  
  return bankBalance + additionalCashAccounts;
}

/**
 * Calculate total current assets
 * @param data Financial data array
 * @returns Total current assets balance
 */
export function calculateTotalCurrentAssets(data: any[]): number {
  return data
    .filter(item => {
      // Include all accounts that are current assets
      const isBankAccount = item.account_type === 'Bank';
      const isAccountsReceivable = item.account_type === 'AcctRec';
      const isOtherCurrentAsset = item.account_type === 'OthCurrAsset';
      const isInventory = item.account_type === 'INV';
      const isWorkInProgress = item.account_type === 'WIP';
      
      // Or accounts that start with 1 and are below 2000 (typical current asset numbering)
      const isNumberedCurrentAsset = item.account_number && 
                                    item.account_number.toString().startsWith('1') && 
                                    parseInt(item.account_number) < 2000;
                                    
      return isBankAccount || isAccountsReceivable || isOtherCurrentAsset || 
             isInventory || isWorkInProgress || isNumberedCurrentAsset;
    })
    .reduce((sum, item) => sum + parseFloat(item.balance || '0'), 0);
}

/**
 * Calculate total current liabilities
 * @param data Financial data array
 * @returns Total current liabilities balance (absolute value)
 */
export function calculateTotalCurrentLiabilities(data: any[]): number {
  const liabilities = data
    .filter(item => {
      // Include all accounts that are current liabilities
      const isAccountsPayable = item.account_type === 'AcctPay';
      const isCreditCard = item.account_type === 'CC';
      const isOtherCurrentLiability = item.account_type === 'OthCurrLiab';
      const isDeferredRevenue = item.account_type === 'DeferRevenue';
      
      // Or accounts that start with 2 and are below 3000 (typical current liability numbering)
      const isNumberedCurrentLiability = item.account_number && 
                                      item.account_number.toString().startsWith('2') && 
                                      parseInt(item.account_number) < 3000;
                                      
      return isAccountsPayable || isCreditCard || isOtherCurrentLiability || 
             isDeferredRevenue || isNumberedCurrentLiability;
    })
    .reduce((sum, item) => sum + parseFloat(item.balance || '0'), 0);
    
  // Return the absolute value to ensure positive values for ratio calculations
  return Math.abs(liabilities);
}

/**
 * Calculate liquidity ratios
 * @param data Financial data array
 * @returns Object containing liquidity metrics
 */
export function calculateLiquidityMetrics(data: any[]): any {
  // Calculate base values
  const cashBalance = calculateTotalCashBalance(data);
  const accountsReceivable = calculateTotalAccountsReceivableBalance(data);
  const currentAssets = calculateTotalCurrentAssets(data);
  const currentLiabilities = calculateTotalCurrentLiabilities(data);

  // Calculate inventory
  const inventory = data
    .filter(item =>
      item.account_type === 'INV' ||
      item.account_type === 'WIP' ||
      (item.account_type === 'OthCurrAsset' && item.account_name?.toLowerCase().includes('inventory'))
    )
    .reduce((sum, item) => sum + parseFloat(item.balance || '0'), 0);

  // Calculate accounts payable
  const accountsPayable = Math.abs(data
    .filter(item => item.account_type === 'AcctPay')
    .reduce((sum, item) => sum + parseFloat(item.balance || '0'), 0));

  // Calculate revenue
  const revenue = Math.abs(data
    .filter(item => item.account_type === 'Income')
    .reduce((sum, item) => sum + parseFloat(item.balance || '0'), 0));

  // Ensure liabilities are positive values for ratio calculations
  const absoluteLiabilities = Math.abs(currentLiabilities);

  // Guard against division by zero
  const safeCurrentLiabilities = absoluteLiabilities !== 0 ? absoluteLiabilities : 1;
  const safeRevenue = revenue !== 0 ? revenue : 1;

  // Calculate ratios
  const cashRatio = cashBalance / safeCurrentLiabilities;
  const quickRatio = (cashBalance + accountsReceivable) / safeCurrentLiabilities;
  const currentRatio = currentAssets / safeCurrentLiabilities;

  // Calculate additional metrics
  const workingCapital = currentAssets - absoluteLiabilities;
  const daysInventory = (inventory / safeRevenue) * 365;
  const daysReceivable = (accountsReceivable / safeRevenue) * 365;
  const daysPayable = (accountsPayable / safeRevenue) * 365;
  const cashConversionCycle = daysInventory + daysReceivable - daysPayable;
  const daysSalesOutstanding = daysReceivable;

  return {
    cashBalance,
    accountsReceivable,
    currentAssets,
    currentLiabilities: absoluteLiabilities,
    inventory,
    accountsPayable,
    revenue,
    cashRatio,
    quickRatio,
    currentRatio,
    workingCapital,
    cashConversionCycle,
    daysSalesOutstanding,
    // Format for display
    cashOnHand: formatCurrency(cashBalance),
    cashRatioFormatted: `${cashRatio.toFixed(2)}:1`,
    quickRatioFormatted: `${quickRatio.toFixed(2)}:1`,
    currentRatioFormatted: `${currentRatio.toFixed(2)}:1`,
    workingCapitalFormatted: formatCurrency(workingCapital),
    cashConversionCycleFormatted: `${cashConversionCycle.toFixed(1)} days`,
    daysSalesOutstandingFormatted: `${daysSalesOutstanding.toFixed(1)} days`,
  };
}

/**
 * Format percentage for display
 * @param value Percentage value
 * @returns Formatted percentage string
 */
export function formatPercentage(value: number): string {
  return `${value.toFixed(2)}%`;
} 