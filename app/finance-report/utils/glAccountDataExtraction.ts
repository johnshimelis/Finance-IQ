import { extractGLAccountValue as extractGLAccountValueFromClassification } from './glAccountClassification'

// Helper function to format currency values
const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}


// Classification rules matching the IncomeStatementSection
const classificationRules = [
  { name: 'Income', abbreviation: 'INC', netSuiteType: 'Income', isDefault: true, normalBalance: 'Credit' },
  { name: 'Cost of Goods Sold', abbreviation: 'COGS', netSuiteType: 'COGS', isDefault: true, normalBalance: 'Debit' },
  { name: 'COGS Depreciation', abbreviation: 'CDEP', netSuiteType: 'Cost of Goods Sold', isDefault: false, normalBalance: 'Debit' },
  { name: 'Operating Expenses', abbreviation: 'OPEX', netSuiteType: 'Expense', isDefault: true, normalBalance: 'Debit' },
  { name: 'General Depreciation', abbreviation: 'EDEP', netSuiteType: 'Expense', isDefault: false, normalBalance: 'Debit' },
  { name: 'Amortisation', abbreviation: 'AMT', netSuiteType: 'Expense', isDefault: false, normalBalance: 'Debit' },
  { name: 'Interest Income', abbreviation: 'IINC', netSuiteType: 'Other Income', isDefault: false, normalBalance: 'Credit' },
  { name: 'Other Income', abbreviation: 'OINC', netSuiteType: 'Other Income', isDefault: true, normalBalance: 'Credit' },
  { name: 'Interest Expenses', abbreviation: 'IEXP', netSuiteType: 'Other Expense', isDefault: false, normalBalance: 'Debit' },
  { name: 'Other Expenses', abbreviation: 'OEXP', netSuiteType: 'Other Expense', isDefault: true, normalBalance: 'Debit' },
  { name: 'Tax Expenses', abbreviation: 'TEXP', netSuiteType: 'Other Expense', isDefault: false, normalBalance: 'Debit' },
]

// Balance sheet mapping from BalanceSheetSection
type Bucket = { section: 'Assets' | 'Liabilities' | 'Equity'; sub: string; abbrev: string; notation: '+' | '-' }

const BALANCE_SHEET_MAP: Record<string, Bucket> = {
  Bank:         { section: 'Assets',      sub: 'Current Assets',       abbrev: 'CASH', notation: '+' },
  AcctRec:      { section: 'Assets',      sub: 'Current Assets',       abbrev: 'AR',   notation: '-' },
  OthCurrAsset: { section: 'Assets',      sub: 'Current Assets',       abbrev: 'OCA',  notation: '+' },
  UBR:          { section: 'Assets',      sub: 'Current Assets',       abbrev: 'UBR',  notation: '+' },
  INV:          { section: 'Assets',      sub: 'Current Assets',       abbrev: 'INV',  notation: '+' },
  WIP:          { section: 'Assets',      sub: 'Current Assets',       abbrev: 'WIP',  notation: '+' },
  FixedAsset:   { section: 'Assets',      sub: 'Non-current Assets',   abbrev: 'FA',   notation: '+' },
  IA:           { section: 'Assets',      sub: 'Non-current Assets',   abbrev: 'IA',   notation: '+' },
  ONCA:         { section: 'Assets',      sub: 'Non-current Assets',   abbrev: 'ONCA', notation: '+' },

  AcctPay:      { section: 'Liabilities', sub: 'Current Liabilities',  abbrev: 'AP',   notation: '-' },
  CC:           { section: 'Liabilities', sub: 'Current Liabilities',  abbrev: 'CC',   notation: '-' },
  STD:          { section: 'Liabilities', sub: 'Current Liabilities',  abbrev: 'STD',  notation: '-' },
  TL:           { section: 'Liabilities', sub: 'Current Liabilities',  abbrev: 'TL',   notation: '-' },
  DeferRevenue: { section: 'Liabilities', sub: 'Current Liabilities',  abbrev: 'DR',   notation: '-' },
  OthCurrLiab:  { section: 'Liabilities', sub: 'Current Liabilities',  abbrev: 'OCL',  notation: '-' },

  LTD:          { section: 'Liabilities', sub: 'Non-current Liabilities',abbrev: 'LTD',  notation: '-' },
  DTAX:         { section: 'Liabilities', sub: 'Non-current Liabilities',abbrev: 'DTAX', notation: '-' },
  ONCL:         { section: 'Liabilities', sub: 'Non-current Liabilities',abbrev: 'ONCL', notation: '-' },

  Equity:       { section: 'Equity',      sub: 'Equity',               abbrev: 'OEQ',  notation: '-' },
}

const EXCLUDE_TYPES = ['COGS']

// Interface for account information
interface Account {
  id: string
  accountsearchdisplaynamecopy: string
  acctnumber: string
  accttype: string
  parent?: string
  parent_account?: string
}

// Main extraction function
export function extractGLAccountValue(
  financialData: any[], 
  groupId: string, 
  category: 'incomeStatement' | 'balanceSheet' | 'chartOfAccounts',
  accountsData?: Account[]
): number {
  if (!financialData || !Array.isArray(financialData)) return 0

  try {
    switch (category) {
      case 'incomeStatement':
        return extractIncomeStatementValue(financialData, groupId, accountsData)
      case 'balanceSheet':
        return extractBalanceSheetValue(financialData, groupId, accountsData)
      case 'chartOfAccounts':
        return extractChartOfAccountsValue(financialData, groupId, accountsData)
      default:
        return 0
    }
  } catch (error) {
    console.warn(`Error extracting GL account value for ${groupId}:`, error)
    return 0
  }
}

// Extract Income Statement values using exact logic from IncomeStatementSection
export function extractIncomeStatementValue(financialData: any[], groupId: string, accountsData?: Account[]): number {
  // Use the new extraction method with explicit 'incomeStatement' context
  return extractGLAccountValueFromClassification(financialData, groupId, 'incomeStatement', accountsData)
}

// Extract Balance Sheet values using exact logic from BalanceSheetSection
export function extractBalanceSheetValue(financialData: any[], groupId: string, accountsData?: Account[]): number {
  // Use the new extraction method with explicit 'balanceSheet' context
  return extractGLAccountValueFromClassification(financialData, groupId, 'balanceSheet', accountsData)
}

// Extract Chart of Accounts values using account parent relationships
function extractChartOfAccountsValue(financialData: any[], groupId: string, accountsData?: Account[]): number {
  console.log(`\n=== Chart of Accounts Extraction for groupId: ${groupId} ===`);
  console.log('Financial data count:', financialData?.length || 0);
  console.log('Accounts data count:', accountsData?.length || 0);
  
  if (!accountsData || !accountsData.length) {
    console.warn('No accounts data available for chart of accounts extraction')
    return 0
  }

  // Create account maps like in Income Statement
  const accountParentMap: Record<string, any> = {};
  const accountNameMap: Record<string, any> = {};
  
  // Build the mapping of account names to parent account info - matching IncomeStatementSection.tsx exactly
  accountsData.forEach(account => {
    const name = account.accountsearchdisplaynamecopy || '';
    const accountNumber = account.acctnumber || '';
    
    // Store by name for easier lookup
    if (name) {
      accountNameMap[name.toLowerCase()] = {
        id: account.id,
        name: name,
        parent: account.parent || null,
        parentName: account.parent_account || '',
        accountNumber: accountNumber,
        accountType: account.accttype || ''
      };
    }
    
    // Also store by ID for completeness
    if (account.id) {
      accountParentMap[account.id] = {
        id: account.id,
        name: name,
        parent: account.parent || null,
        parentName: account.parent_account || '',
        accountNumber: accountNumber,
        accountType: account.accttype || ''
      };
    }
  });

  // Get all child accounts for a parent (recursively)
  const getChildAccounts = (parentId: string): Account[] => {
    const children = accountsData.filter(account => account.parent === parentId);
    let allChildren = [...children];
    
    children.forEach(child => {
      allChildren = [...allChildren, ...getChildAccounts(child.id)];
    });
    
    return allChildren;
  };

  // Match financial data to accounts and calculate totals with proper balance rules
  const calculateTotalForAccounts = (accounts: Account[]): number => {
    let total = 0;
    
    accounts.forEach(account => {
      // Find matching financial data items using multiple matching strategies
      const matchingItems = financialData.filter(item => {
        // Try matching by account number first
        if ((item.account_number || item.acctnumber) && account.acctnumber) {
          return (item.account_number || item.acctnumber).toString() === account.acctnumber;
        }
        // Then try matching by name
        if ((item.account_name || item.accountsearchdisplaynamecopy) && account.accountsearchdisplaynamecopy) {
          return (item.account_name || item.accountsearchdisplaynamecopy).toLowerCase() === account.accountsearchdisplaynamecopy.toLowerCase();
        }
        // Finally try matching by ID
        return item.account_id === account.id || item.id === account.id;
      });
      
      matchingItems.forEach(item => {
        const value = parseFloat(item.balance || item.amount || '0');
        const accountType = account.accttype || item.account_type || item.accttype || '';
        
        // Apply proper balance rules based on account type
        if (accountType === 'Liability' || accountType === 'Equity' || accountType === 'Income') {
          // Credit accounts: negative becomes positive for display
          total += Math.abs(value);
        } else {
          // Debit accounts (Assets, Expenses): positive as is
          total += value;
        }
      });
    });
    
    return total;
  };

  // First try to find the account by name (exact or fuzzy match)
  const normalizedGroupId = groupId.toLowerCase();
  let matchedAccount: Account | null = null;
  let matchedName: string | null = null;
  
  // Try exact name match first
  if (accountNameMap[normalizedGroupId]) {
    const foundAccount = accountsData.find(a => 
      a.accountsearchdisplaynamecopy?.toLowerCase() === normalizedGroupId
    );
    if (foundAccount) {
      matchedAccount = foundAccount;
      matchedName = normalizedGroupId;
    }
  } else {
    // Try fuzzy matching
    const potentialMatches = Object.keys(accountNameMap).filter(key => 
      normalizedGroupId.includes(key) || key.includes(normalizedGroupId)
    );
    
    if (potentialMatches.length > 0) {
      // Sort by length of match (longer matches are likely more specific)
      potentialMatches.sort((a, b) => b.length - a.length);
      matchedName = potentialMatches[0];
      const foundAccount = accountsData.find(a => 
        a.accountsearchdisplaynamecopy?.toLowerCase() === matchedName
      );
      if (foundAccount) {
        matchedAccount = foundAccount;
      }
    }
  }

  if (matchedAccount) {
    console.log('Found matched account:', matchedAccount);
    // Get this account and all its children
    const childAccounts = getChildAccounts(matchedAccount.id);
    console.log('Child accounts found:', childAccounts.length);
    const total = calculateTotalForAccounts([matchedAccount, ...childAccounts]);
    console.log('Total calculated:', total);
    return total;
  }

  // If no direct match, try predefined groups
  switch (groupId) {
    case 'equity': {
      const equityAccounts = accountsData.filter(account => 
        account.accttype === 'Equity' && 
        (!account.parent || account.parent === '')
      );
      let allEquityAccounts = [...equityAccounts];
      equityAccounts.forEach(account => {
        allEquityAccounts = [...allEquityAccounts, ...getChildAccounts(account.id)];
      });
      return calculateTotalForAccounts(allEquityAccounts);
    }
    
    case 'expenses': {
      const expenseAccounts = accountsData.filter(account => 
        account.accttype === 'Expense' && 
        (!account.parent || account.parent === '')
      );
      let allExpenseAccounts = [...expenseAccounts];
      expenseAccounts.forEach(account => {
        allExpenseAccounts = [...allExpenseAccounts, ...getChildAccounts(account.id)];
      });
      return calculateTotalForAccounts(allExpenseAccounts);
    }
    
    case 'sales': {
      const incomeAccounts = accountsData.filter(account => 
        account.accttype === 'Income' && 
        (!account.parent || account.parent === '')
      );
      let allIncomeAccounts = [...incomeAccounts];
      incomeAccounts.forEach(account => {
        allIncomeAccounts = [...allIncomeAccounts, ...getChildAccounts(account.id)];
      });
      return calculateTotalForAccounts(allIncomeAccounts);
    }
    
    case 'opening-balance': {
      const openingBalanceAccounts = accountsData.filter(account => 
        account.accountsearchdisplaynamecopy?.toLowerCase().includes('opening balance')
      );
      return calculateTotalForAccounts(openingBalanceAccounts);
    }
    
    case 'retained-earnings': {
      const retainedEarningsAccounts = accountsData.filter(account => 
        account.accountsearchdisplaynamecopy?.toLowerCase().includes('retained earnings')
      );
      return calculateTotalForAccounts(retainedEarningsAccounts);
    }
    
    // For any other account ID, try to find by pattern matching
    default: {
      console.log('Trying pattern matching for groupId:', groupId);
      // Try to find accounts that match the pattern
      const matchingAccounts = accountsData.filter(account => {
        if (!account.acctnumber) return false;
        return account.acctnumber.startsWith(groupId);
      });
      
      console.log('Pattern matching found accounts:', matchingAccounts.length);
      
      if (matchingAccounts.length > 0) {
        let allMatchingAccounts = [...matchingAccounts];
        matchingAccounts.forEach(account => {
          allMatchingAccounts = [...allMatchingAccounts, ...getChildAccounts(account.id)];
        });
        const total = calculateTotalForAccounts(allMatchingAccounts);
        console.log('Pattern matching total:', total);
        return total;
      }
      console.log('No pattern matches found, returning 0');
      return 0;
    }
  }
}

// Get parent account options for Chart of Accounts category
export function getParentAccountOptions(accountsData: Account[] | null, financialData: any[] | null, category: 'incomeStatement' | 'balanceSheet' | 'chartOfAccounts'): Array<{ id: string; label: string; description: string }> {
  if (!accountsData || !accountsData.length) {
    // Return default options if no accounts data
    if (category === 'chartOfAccounts') {
      return [
        { id: 'equity', label: 'Equity', description: 'Equity accounts' },
        { id: 'income', label: 'Income', description: 'Income accounts' },
        { id: 'expenses', label: 'Expenses', description: 'Expense accounts' }
      ]
    }
    return []
  }

  if (category === 'chartOfAccounts') {
    // Use the exact same approach as IncomeStatementSection to get parent accounts
    const accountParentMap: Record<string, any> = {};
    const parentAccountsInUse: Record<string, boolean> = {};
    
    // First identify all parent accounts that are actually used in the financial data
    if (financialData && financialData.length) {
      financialData.forEach(item => {
        // Find the account in accountsData
        const matchingAccount = accountsData.find(acc => 
          acc.accountsearchdisplaynamecopy === item.account_name || 
          acc.id === item.account_id
        );
        
        if (matchingAccount && matchingAccount.parent) {
          // Mark this parent as being used
          parentAccountsInUse[matchingAccount.parent] = true;
        }
      });
    }
    
    // Build parent account map
    accountsData.forEach(account => {
      if (account.id) {
        accountParentMap[account.id] = {
          id: account.id,
          name: account.accountsearchdisplaynamecopy || '',
          parent: account.parent || null,
          parentName: account.parent_account || '',
          accountNumber: account.acctnumber || '',
          accountType: account.accttype || ''
        };
      }
    });
    
    // Get only the parent accounts that are actually used in the data
    const usedParentAccounts: Array<{ id: string; label: string; description: string }> = [];
    
    Object.keys(parentAccountsInUse).forEach(parentId => {
      const parentAccount = accountParentMap[parentId];
      if (parentAccount) {
        usedParentAccounts.push({
          id: parentId,
          label: parentAccount.name || parentId,
          description: `${parentAccount.accountType} account: ${parentAccount.accountNumber || ''}`
        });
      }
    });
    
    // If no parent accounts are found, fall back to the accounts directly in the data
    if (usedParentAccounts.length === 0 && financialData && financialData.length) {
      // Group by account type
      const accountsByType: Record<string, any[]> = {};
      
      financialData.forEach(item => {
        if (!item.account_type) return;
        
        if (!accountsByType[item.account_type]) {
          accountsByType[item.account_type] = [];
        }
        
        // Add if not already in the list
        const exists = accountsByType[item.account_type].some(acc => 
          acc.account_name === item.account_name || acc.id === item.account_id
        );
        
        if (!exists) {
          accountsByType[item.account_type].push(item);
        }
      });
      
      // Convert to options
      Object.entries(accountsByType).forEach(([type, accounts]) => {
        accounts.forEach(account => {
          usedParentAccounts.push({
            id: account.account_id || account.id || account.account_name,
            label: account.account_name || `${type} Account`,
            description: `${type} account`
          });
        });
      });
    }
    
    // Add the specific accounts from your screenshot as a fallback
    if (usedParentAccounts.length === 0) {
      return [
        { id: 'equity', label: 'Equity', description: 'Equity accounts' },
        { id: 'opening-balance', label: 'Opening Balance', description: 'Opening Balance accounts' },
        { id: 'cumulative-translation', label: 'Cumulative Translation Adjustment', description: 'Translation accounts' },
        { id: 'owners-capital', label: 'Owner\'s Capital', description: 'Owner\'s Capital accounts' },
        { id: 'owners-drawing', label: 'Owner\'s Drawing', description: 'Owner\'s Drawing accounts' },
        { id: 'partner1-capital', label: 'Partner #1 Capital', description: 'Partner #1 Capital accounts' },
        { id: 'partner1-drawing', label: 'Partner #1 Drawing', description: 'Partner #1 Drawing accounts' },
        { id: 'partner2-capital', label: 'Partner #2 Capital', description: 'Partner #2 Capital accounts' },
        { id: 'partner2-drawing', label: 'Partner #2 Drawing', description: 'Partner #2 Drawing accounts' },
        { id: 'capital-stock', label: 'Capital Stock', description: 'Capital Stock accounts' },
        { id: 'retained-earnings', label: 'Retained Earnings', description: 'Retained Earnings accounts' },
        { id: 'sales', label: 'Sales', description: 'Sales accounts' },
        { id: 'expenses', label: 'Expenses', description: 'Expense accounts' }
      ];
    }
    
    // Sort by account name
    usedParentAccounts.sort((a, b) => a.label.localeCompare(b.label));
    
    return usedParentAccounts;
  }

  return []
}

// Helper function to build chart data for multiple periods
export function buildGLAccountChartData(
  financialDataByPeriod: { [key: string]: any[] },
  groupsConfig: Record<string, { chartType: string; color: string; category: string }>,
  groupsToShow: string[],
  dateRange: { startMonth: string; endMonth: string },
  accountsData?: Account[]
): any[] {
  if (!financialDataByPeriod || Object.keys(financialDataByPeriod).length === 0) {
    return []
  }

  // Get all available periods sorted chronologically
  const allPeriods = Object.keys(financialDataByPeriod)
    .filter(key => {
      const parts = key.split('-')
      return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]))
    })
    .map(key => {
      const [monthName, year] = key.split('-')
      const monthNames = ['january', 'february', 'march', 'april', 'may', 'june', 
                         'july', 'august', 'september', 'october', 'november', 'december']
      const monthIndex = monthNames.indexOf(monthName.toLowerCase())
      
      if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
        return null
      }
      
      const date = new Date(parseInt(year), monthIndex)
      return { key, date, month: monthName, year: parseInt(year) }
    })
    .filter(item => item !== null)
    .sort((a, b) => a!.date.getTime() - b!.date.getTime())

  // Filter periods based on date range
  let periodsToInclude = allPeriods
  if (dateRange.startMonth && dateRange.endMonth) {
    const startIndex = allPeriods.findIndex(p => p!.key === dateRange.startMonth)
    const endIndex = allPeriods.findIndex(p => p!.key === dateRange.endMonth)
    
    if (startIndex !== -1 && endIndex !== -1 && startIndex <= endIndex) {
      periodsToInclude = allPeriods.slice(startIndex, endIndex + 1)
    }
  }

  // Build chart data
  const chartData = periodsToInclude.map(period => {
    const periodData = financialDataByPeriod[period!.key]
    const dataPoint: any = {
      period: period!.key,
      month: period!.month,
      year: period!.year,
      formattedPeriod: `${period!.month.charAt(0).toUpperCase() + period!.month.slice(1)} ${period!.year}`
    }

    // Extract values for each group
    groupsToShow.forEach(groupId => {
      const groupConfig = groupsConfig[groupId]
      if (groupConfig) {
        const value = extractGLAccountValue(
          periodData, 
          groupId, 
          groupConfig.category as 'incomeStatement' | 'balanceSheet' | 'chartOfAccounts',
          accountsData
        )
        dataPoint[groupId] = value
      }
    })

    return dataPoint
  })

  return chartData
}

// Enhanced safe parsing function
const safeParseFloat = (value: any, defaultValue: number = 0): number => {
  if (value === null || value === undefined) return defaultValue;
  
  // Handle string representations
  if (typeof value === 'string') {
    // Remove currency symbols, commas, and trim whitespace
    const cleanedValue = value.replace(/[$,]/g, '').trim();
    const parsed = parseFloat(cleanedValue);
    return isNaN(parsed) ? defaultValue : parsed;
  }
  
  // Handle numeric values
  if (typeof value === 'number') return value;
  
  return defaultValue;
}

// Enhanced classification and summing logic
const enhancedSum = (
  items: any[], 
  filterFn?: (item: any) => boolean
): number => {
  // If no filter function provided, use a default that includes all items
  const effectiveFilterFn = filterFn || (() => true);
  
  return items
    .filter(effectiveFilterFn)
    .reduce((sum, item) => {
      // Parse the balance value safely
      const rawValue = safeParseFloat(item.balance);
      return sum + rawValue;
    }, 0);
}

// Export the new classification utility for potential use elsewhere
export * from './glAccountClassification' 