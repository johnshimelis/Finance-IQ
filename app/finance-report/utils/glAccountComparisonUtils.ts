// GL Account Comparison Utilities
// This file mirrors the working calculateChartData approach from glAccountCalculations.ts
// specifically for account-level comparisons

import { formatCurrency } from '@/lib/utils'


// Helper function to enrich financial items - exactly like glAccountCalculations.ts
function enrichFinancialItem(item: any) {
  // Ensure every item has an id and account_id
  const id = item.id || item.account_id || item.account_number || item.account_name;
  const account_id = item.account_id || item.id || item.account_number || item.account_name;
  
  return {
    ...item,
    id,
    account_id,
    // Get account info from the item - exactly like IncomeStatementSection.tsx
    account_name: item.account_name || item.account || 'Unknown Account',
    account_type: item.account_type || 'Expense',
    balance: item.balance || item.amount,
    // Also preserve the account number fields for chart of accounts matching
    account_number: item.account_number || item.acctnumber || item.account_id || '',
    statement: item.statement === 'income' ? 'Income Statement' : item.statement
  };
}

// Calculate account values for comparison periods
export function calculateAccountComparisonData(
  financialDataByPeriod: { [key: string]: any[] },
  accountsToShow: string[],
  comparisonPeriods: { current: string; previous: string },
  accountsData?: any[]
) {
  console.log('\n=== GL Account Comparison Calculation ===');
  console.log('Periods:', comparisonPeriods);
  console.log('Accounts to show:', accountsToShow);
  console.log('Available periods:', Object.keys(financialDataByPeriod));

  const results: Array<{
    accountId: string;
    accountName: string;
    accountNumber: string;
    currentValue: number;
    previousValue: number;
    change: number;
    changePercent: number;
  }> = [];

  // Process each requested account
  accountsToShow.forEach(accountId => {
    console.log(`\n--- Processing account: ${accountId} ---`);
    
    // Calculate values for both periods
    const currentValue = calculateAccountValue(
      financialDataByPeriod[comparisonPeriods.current] || [],
      accountId,
      accountsData
    );
    
    const previousValue = calculateAccountValue(
      financialDataByPeriod[comparisonPeriods.previous] || [],
      accountId,
      accountsData
    );

    // Calculate change
    const change = currentValue - previousValue;
    const changePercent = previousValue !== 0 ? (change / Math.abs(previousValue)) * 100 : 0;

    // Find account details
    let accountName = accountId;
    let accountNumber = accountId;
    
    if (accountsData && accountsData.length > 0) {
      const accountInfo = accountsData.find(acc => 
        acc.acctnumber === accountId || 
        acc.id === accountId ||
        acc.account_number === accountId
      );
      
      if (accountInfo) {
        accountName = accountInfo.accountsearchdisplaynamecopy || accountInfo.account_name || accountId;
        accountNumber = accountInfo.acctnumber || accountInfo.account_number || accountId;
      }
    }

    results.push({
      accountId,
      accountName,
      accountNumber,
      currentValue,
      previousValue,
      change,
      changePercent
    });

    console.log(`Account ${accountId} results:`, {
      accountName,
      currentValue,
      previousValue,
      change,
      changePercent: changePercent.toFixed(2) + '%'
    });
  });

  return results;
}

// Calculate individual account value - mirrors the logic from calculateChartData
function calculateAccountValue(
  periodData: any[],
  accountId: string,
  accountsData?: any[]
): number {
  console.log(`\n--- Calculating value for account: ${accountId} ---`);
  console.log(`Period data count: ${periodData.length}`);

  // Enrich the period data
  const enrichedData = periodData.map(enrichFinancialItem);
  
  // Show available account numbers for debugging
  const availableAccountNumbers = enrichedData
    .filter(item => item.account_number)
    .map(item => item.account_number)
    .sort();
  console.log(`Available account numbers (${availableAccountNumbers.length}):`, availableAccountNumbers.slice(0, 10));

  // Find target account information
  let targetAccount = null;
  if (accountsData && accountsData.length > 0) {
    targetAccount = accountsData.find(acc => 
      acc.acctnumber === accountId || 
      acc.id === accountId ||
      acc.account_number === accountId
    );
    
    if (targetAccount) {
      console.log(`Found target account:`, {
        id: targetAccount.id,
        acctnumber: targetAccount.acctnumber,
        name: targetAccount.accountsearchdisplaynamecopy
      });
    }
  }

  // Get all child accounts for this parent account (if it's a parent)
  const getChildAccounts = (parentId: string): any[] => {
    if (!accountsData) return [];
    const children = accountsData.filter(account => account.parent === parentId);
    let allChildren = [...children];
    
    children.forEach(child => {
      allChildren = [...allChildren, ...getChildAccounts(child.id)];
    });
    
    return allChildren;
  };

  // Find matching accounts in financial data - exactly like calculateChartData
  const matchingAccounts = enrichedData.filter(item => {
    let matches = false;
    
    // 1. If we have a target account, try name matching first
    if (targetAccount) {
      const itemName = item.account_name || '';
      const targetName = targetAccount.accountsearchdisplaynamecopy || '';
      
      if (itemName.toLowerCase() === targetName.toLowerCase()) {
        matches = true;
      }
      
      // Also check if this item belongs to any child accounts of the target
      const childAccounts = getChildAccounts(targetAccount.id);
      childAccounts.forEach(childAccount => {
        const childName = childAccount.accountsearchdisplaynamecopy || '';
        if (itemName.toLowerCase() === childName.toLowerCase()) {
          matches = true;
        }
      });
    }
    
    // 2. Direct account number/ID matching as fallback
    if (!matches) {
      const itemNumber = item.account_number?.toString() || 
                         item.acctnumber?.toString() || 
                         item.account_id?.toString() || 
                         item.id?.toString() || '';
      
      if (itemNumber === accountId) {
        matches = true;
      }
    }
    
    if (matches) {
      console.log(`✓ Found matching account: ${item.account_name} - Balance: ${item.balance}`);
    }
    return matches;
  });

  // Sum up the balances for matching accounts - exactly like calculateChartData
  const total = matchingAccounts.reduce((sum, item) => {
    // Parse the balance exactly like calculateChartData does
    const raw = parseFloat(item.balance) || 0;
    
    console.log(`Adding balance: ${item.balance} -> ${raw} for account ${item.account_number} (${item.account_name})`);
    
    // For chart of accounts, we generally want the raw balance value
    // No need to apply credit/debit rules here since we're showing actual account balances
    return sum + raw;
  }, 0);

  console.log(`Account ${accountId} total:`, {
    matchingAccounts: matchingAccounts.length,
    total,
    accountNumbers: matchingAccounts.map(a => a.account_number || a.acctnumber),
    balances: matchingAccounts.map(a => a.balance || a.amount)
  });

  return total;
}

// Format currency for display
export function formatAccountValue(value: number): string {
  return formatCurrency(value);
}

// Format percentage for display
export function formatPercentage(value: number): string {
  return `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`;
}

// Get account display name
export function getAccountDisplayName(accountId: string, accountsData?: any[]): string {
  if (!accountsData || accountsData.length === 0) {
    return accountId;
  }

  const accountInfo = accountsData.find(acc => 
    acc.acctnumber === accountId || 
    acc.id === accountId ||
    acc.account_number === accountId
  );

  return accountInfo?.accountsearchdisplaynamecopy || accountInfo?.account_name || accountId;
}

// Get account number for display
export function getAccountNumber(accountId: string, accountsData?: any[]): string {
  if (!accountsData || accountsData.length === 0) {
    return accountId;
  }

  const accountInfo = accountsData.find(acc => 
    acc.acctnumber === accountId || 
    acc.id === accountId ||
    acc.account_number === accountId
  );

  return accountInfo?.acctnumber || accountInfo?.account_number || accountId;
}

// Get available accounts for selection
export function getAvailableAccounts(accountsData?: any[]): Array<{
  id: string;
  name: string;
  number: string;
  type: string;
}> {
  if (!accountsData || accountsData.length === 0) {
    return [];
  }

  return accountsData.map(account => ({
    id: account.id || account.acctnumber || account.account_number,
    name: account.accountsearchdisplaynamecopy || account.account_name || 'Unknown Account',
    number: account.acctnumber || account.account_number || '',
    type: account.accttype || account.account_type || 'Unknown'
  })).filter(account => account.id && account.name);
} 