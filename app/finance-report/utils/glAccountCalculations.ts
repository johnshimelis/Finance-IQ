import { formatCurrency } from '@/lib/utils'
import { extractGLAccountValue } from './glAccountDataExtraction'

// Classification rules matching IncomeStatementSection.tsx exactly
export const classificationRules = [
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
  { name: 'Tax Expenses', abbreviation: 'TEXP', netSuiteType: 'Other Expense', isDefault: false, normalBalance: 'Debit' }
]

// Section mapping matching IncomeStatementSection.tsx exactly
export const sectionMap = {
  REVENUE: ['INC'],
  COGS: ['COGS', 'CDEP'],
  OPEX: ['OPEX', 'EDEP', 'AMT'],
  OTHER_INCOME: ['IINC', 'OINC'],
  OTHER_EXPENSES: ['IEXP', 'OEXP'],
  TAX: ['TEXP']
}

// Helper function to calculate section values exactly like IncomeStatementSection.tsx
export function calculateSectionValue(data: any[], codes: string[]) {
  const enriched = data
    .map(enrichFinancialItem)
    .filter(i => i.statement === 'Income Statement')
    .map(i => {
      const ruleCandidates = classificationRules.filter(r => r.netSuiteType === i.account_type)
      let rule = ruleCandidates.find(r => !r.isDefault && i.account_name.toLowerCase().includes(r.name.toLowerCase()))
      if (!rule) rule = ruleCandidates.find(r => r.isDefault)
      if (!rule) return null

      const raw = parseFloat(i.balance) || 0
      const value = rule.normalBalance === 'Credit' ? -raw : raw
      
      return { 
        ...i, 
        classCode: rule.abbreviation, 
        signedValue: value
      }
    })
    .filter(Boolean)

  return enriched
    .filter(i => codes.includes(i.classCode))
    .reduce((acc, i) => acc + i.signedValue, 0)
}

// Calculate all income statement values for a period
export function calculateIncomeStatementValues(data: any[]) {
  // Enrich the data first
  const enrichedData = data.map(enrichFinancialItem);
  
  // Calculate base section values first
  const revenueTotal = calculateSectionValue(enrichedData, sectionMap.REVENUE)
  const cogsTotal = calculateSectionValue(enrichedData, sectionMap.COGS)
  const opexTotal = calculateSectionValue(enrichedData, sectionMap.OPEX)
  const otherIncomeTotal = calculateSectionValue(enrichedData, sectionMap.OTHER_INCOME)
  const otherExpensesTotal = calculateSectionValue(enrichedData, sectionMap.OTHER_EXPENSES)
  const taxTotal = calculateSectionValue(enrichedData, sectionMap.TAX)

  // Calculate derived values exactly like IncomeStatementSection.tsx
  const grossProfit = revenueTotal - cogsTotal
  const operatingIncome = grossProfit - opexTotal
  const incomeBeforeTax = operatingIncome + otherIncomeTotal - otherExpensesTotal
  const netIncome = incomeBeforeTax - taxTotal

  return {
    revenue: revenueTotal,
    cogs: cogsTotal,
    grossProfit,
    opex: opexTotal,
    operatingIncome,
    otherIncome: otherIncomeTotal,
    otherExpenses: otherExpensesTotal,
    incomeBeforeTax,
    tax: taxTotal,
    netIncome
  }
}

// Add helper functions for date handling
function enrichFinancialItem(item: any) {
  // Ensure every item has an id and account_id
  const id = item.id || item.account_id || item.account_number || item.account_name;
  const account_id = item.account_id || item.id || item.account_number || item.account_name;
  
  return {
    ...item,
    id,
    account_id
  };
}

function parseMonthYear(monthYearKey: string | undefined | null): any {
  // Handle undefined, null, or empty strings
  if (!monthYearKey || typeof monthYearKey !== 'string' || monthYearKey.trim() === '') {
    return null
  }
  
  const [monthName, year] = monthYearKey.split('-')
  
  // Check if we have both month and year parts
  if (!monthName || !year) {
    return null
  }
  
  const monthNames = ['january', 'february', 'march', 'april', 'may', 'june', 
                     'july', 'august', 'september', 'october', 'november', 'december']
  const monthIndex = monthNames.indexOf(monthName.toLowerCase())
  
  if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
    return null
  }
  
  return {
    date: new Date(parseInt(year), monthIndex),
    monthIndex,
    year: parseInt(year),
    monthName
  }
}

function getMonthYearKey(date: Date) {
  const monthNames = ['january', 'february', 'march', 'april', 'may', 'june', 
                     'july', 'august', 'september', 'october', 'november', 'december']
  return `${monthNames[date.getMonth()]}-${date.getFullYear()}`
}

function getAllMonthsBetween(startMonthYear: string | undefined | null, endMonthYear: string | undefined | null): string[] {
  const start = parseMonthYear(startMonthYear)
  const end = parseMonthYear(endMonthYear)
  
  if (!start || !end) return []
  
  const months: string[] = []
  const currentDate = new Date(start.date)
  
  while (currentDate <= end.date) {
    months.push(getMonthYearKey(currentDate))
    currentDate.setMonth(currentDate.getMonth() + 1)
  }
  
  return months
}

// Update the chart data calculation function to include balance sheet values
export function calculateChartData(
  financialDataByPeriod: { [key: string]: any[] },
  groupsToShow: string[],
  dateRange: { startMonth: string; endMonth: string },
  accountsData?: any[]
) {
  // Handle empty financial data
  if (!financialDataByPeriod || Object.keys(financialDataByPeriod).length === 0) {
    console.log('No financial data available, returning empty chart data')
    return []
  }
  
  // Get available periods and sort them chronologically
  const availablePeriods = Object.keys(financialDataByPeriod).filter(key => {
    const parts = key.split('-')
    return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]))
  }).sort((a, b) => {
    const aParsed = parseMonthYear(a)
    const bParsed = parseMonthYear(b)
    if (!aParsed || !bParsed) return 0
    return aParsed.date.getTime() - bParsed.date.getTime()
  })
  
  if (availablePeriods.length === 0) {
    console.log('No valid periods found in financial data')
    return []
  }
  
  // Get all months between start and end dates with proper fallbacks
  const startMonth = dateRange?.startMonth || availablePeriods[0]
  const endMonth = dateRange?.endMonth || availablePeriods[availablePeriods.length - 1]
  
  const allMonths = getAllMonthsBetween(startMonth, endMonth)
  
  // Helper to enrich financial items with additional data - matching IncomeStatementSection.tsx exactly
  const enrichFinancialItem = (item: any) => {
    // Get account info from the item - exactly like IncomeStatementSection.tsx
    const accountName = item.account_name || item.account || 'Unknown Account';
    const accountType = item.account_type || 'Expense';
    
    // Preserve the original balance value - exactly like IncomeStatementSection.tsx
    const balanceValue = item.balance || item.amount;
    
    return {
      ...item,
      statement: item.statement === 'income' ? 'Income Statement' : item.statement,
      account_name: accountName,
      account_type: accountType,
      account_id: item.id || item.account_id,
      balance: balanceValue,
      // Also preserve the account number fields for chart of accounts matching
      account_number: item.account_number || item.acctnumber || item.account_id || ''
    };
  }
  
  if (allMonths.length === 0) {
    console.log('No months found between start and end dates, using available periods')
    // Fallback to available periods if date range parsing fails
    return availablePeriods.map(period => {
      const periodData = (financialDataByPeriod[period] || []).map(enrichFinancialItem)
      return {
        period,
        data: periodData,
        // Add other required properties based on your chart needs
      }
    })
  }

  // Calculate values for each month
    return allMonths.map(period => {
      const periodData = (financialDataByPeriod[period] || []).map(enrichFinancialItem);
      console.log(`\n--- Processing period: ${period} ---`)
      console.log(`Period data count: ${periodData.length}`)
      
      // Show available account numbers for debugging
      const availableAccountNumbers = periodData
        .filter(item => item.account_number)
        .map(item => item.account_number)
        .sort();
      console.log(`Available account numbers (${availableAccountNumbers.length}):`, availableAccountNumbers.slice(0, 20));
      
      // Create account maps for this period
      const accountParentMap: Record<string, any> = {};
      const accountNameMap: Record<string, any> = {};
      const accountNumberMap: Record<string, any> = {};
    
    // Build the mapping of accounts - matching IncomeStatementSection.tsx exactly
    periodData.forEach(account => {
      const name = account.account_name || account.accountsearchdisplaynamecopy || '';
      const accountNumber = account.account_number || account.acctnumber || '';
      
      // Store by name for easier lookup
      if (name) {
        accountNameMap[name.toLowerCase()] = {
          id: account.id || account.account_id,
          name: name,
          parent: account.parent || null,
          parentName: account.parent_account || '',
          accountNumber: accountNumber,
          accountType: account.account_type || account.accttype || ''
        };
      }
      
      // Store by ID
      if (account.id || account.account_id) {
        accountParentMap[account.id || account.account_id] = {
          id: account.id || account.account_id,
          name: name,
          parent: account.parent || null,
          parentName: account.parent_account || '',
          accountNumber: accountNumber,
          accountType: account.account_type || account.accttype || ''
        };
      }

      // Store by account number
      if (accountNumber) {
        accountNumberMap[accountNumber] = {
          id: account.id || account.account_id,
          name: name,
          parent: account.parent || null,
          parentName: account.parent_account || '',
          accountNumber: accountNumber,
          accountType: account.account_type || account.accttype || ''
        };
      }
    });
    
    // Start with the period
    const result: any = { period }
    
    // Add requested group values
    groupsToShow.forEach(groupId => {
      // For chart of accounts data, use account numbers for matching
      if (groupId.match(/^\d+/)) {
        console.log(`\n--- Looking for account number: ${groupId} ---`);
        
        // Find all accounts that match - using same logic as IncomeStatementSection.tsx
        const groupIdStr = groupId.toString();
        
        // Build account name map like IncomeStatementSection.tsx does
        const accountNameMap: Record<string, any> = {};
        const accountParentMap: Record<string, any> = {};
        
        if (accountsData && accountsData.length > 0) {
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
        }
        
        // Find the target account by ID or account number
        let targetAccount = null;
        if (accountsData && accountsData.length > 0) {
          targetAccount = accountsData.find(acc => acc.acctnumber === groupIdStr || acc.id === groupIdStr);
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
        
        // Find matching accounts in financial data - exactly like IncomeStatementSection.tsx
        const matchingAccounts = periodData.filter(item => {
          let matches = false;
          
          // 1. If we have a target account, try name matching first (like IncomeStatementSection.tsx)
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
            
            if (itemNumber === groupIdStr) {
              matches = true;
            }
          }
          
          if (matches) {
            console.log(`✓ Found matching account: ${item.account_name} - Balance: ${item.balance}`);
          }
          return matches;
        });

        // Sum up the balances for matching accounts - exactly like IncomeStatementSection.tsx
        const total = matchingAccounts.reduce((sum, item) => {
          // Parse the balance exactly like IncomeStatementSection.tsx does
          const raw = parseFloat(item.balance) || 0;
          
          // console.log(`Adding balance: ${item.balance} -> ${raw} for account ${item.account_number} (${item.account_name})`);
          
          // For chart of accounts, we generally want the raw balance value
          // No need to apply credit/debit rules here since we're showing actual account balances
          return sum + raw;
        }, 0);

        result[groupId] = total;
        console.log(`Account ${groupId} for period ${period}:`, {
          matchingAccounts: matchingAccounts.length,
          total,
          accountNumbers: matchingAccounts.map(a => a.account_number || a.acctnumber),
          balances: matchingAccounts.map(a => a.balance || a.amount)
        });
      }
      // For income statement groups
      else if (sectionMap.REVENUE.includes(groupId) || 
          sectionMap.COGS.includes(groupId) || 
          sectionMap.OPEX.includes(groupId) || 
          sectionMap.OTHER_INCOME.includes(groupId) || 
          sectionMap.OTHER_EXPENSES.includes(groupId) || 
          sectionMap.TAX.includes(groupId)) {
        
        // Use the section calculation logic
        const enrichedData = periodData
          .filter(i => i.statement === 'Income Statement')
          .map(i => {
            const ruleCandidates = classificationRules.filter(r => r.netSuiteType === i.account_type)
            let rule = ruleCandidates.find(r => !r.isDefault && i.account_name?.toLowerCase().includes(r.name.toLowerCase()))
            if (!rule) rule = ruleCandidates.find(r => r.isDefault)
            
            const raw = parseFloat(i.balance || i.amount || '0')
            const value = rule?.normalBalance === 'Credit' ? -raw : raw
            
            return {
              ...i,
              classCode: rule?.abbreviation,
              signedValue: value
            }
          })
          .filter(Boolean)
        
        result[groupId] = enrichedData
          .filter(i => i.classCode === groupId)
          .reduce((sum, i) => sum + i.signedValue, 0)
      }
      // Check if it's a calculated income statement value
      else if (['revenue', 'cogs', 'grossProfit', 'opex', 'operatingIncome', 'otherIncome', 'otherExpenses', 'incomeBeforeTax', 'tax', 'netIncome'].includes(groupId)) {
        const incomeValues = calculateIncomeStatementValues(periodData)
        result[groupId] = incomeValues[groupId as keyof typeof incomeValues] || 0
      }
      // Check if it's a balance sheet value
      else if (['totalAssets', 'totalLiabilities', 'totalEquity', 'currentAssets', 'nonCurrentAssets', 'currentLiabilities', 'nonCurrentLiabilities'].includes(groupId)) {
        const balanceSheetValues = calculateBalanceSheetValues(periodData)
        result[groupId] = balanceSheetValues[groupId as keyof typeof balanceSheetValues] || 0
      }
      // For predefined chart of accounts groups (like 'equity', 'expenses', 'sales')
      else {
        // Use the existing chart of accounts extraction logic
        const value = extractGLAccountValue(
          periodData,
          groupId,
          'chartOfAccounts',
          periodData // Pass the period data as accounts data since it contains the necessary info
        );
        result[groupId] = value;
      }
    })
    
    return result
  })
}

// Add Balance Sheet account mapping from BalanceSheetSection.tsx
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

// Types to exclude entirely (from BalanceSheetSection.tsx)
const EXCLUDE_TYPES = ['COGS']

// Helper function to get a friendly name for account types (from BalanceSheetSection.tsx)
export function getBalanceSheetTypeName(type: string): string {
  switch(type) {
    case 'Bank': return 'Cash';
    case 'AcctRec': return 'Accounts Receivable';
    case 'OthCurrAsset': return 'Other Current Assets';
    case 'FixedAsset': return 'Fixed Assets';
    case 'INV': return 'Inventory';
    case 'WIP': return 'Work In Progress';
    case 'AcctPay': return 'Accounts Payable';
    case 'CC': return 'Credit Cards';
    case 'OthCurrLiab': return 'Other Current Liabilities';
    case 'LTD': return 'Long Term Debt';
    case 'ONCL': return 'Other Non-Current Liabilities';
    case 'NI_SUM': return 'Net Income';
    case 'NI_SUM2': return 'Net Income (Income Statement)';
    case 'RE_SUM': return 'Retained Earnings';
    default: return BALANCE_SHEET_MAP[type]?.abbrev || type;
  }
}

// Calculate balance sheet values
export function calculateBalanceSheetValues(data: any[]) {
  // Enrich the data first
  const enrichedData = data.map(enrichFinancialItem);

  // Filter to just balance sheet items
  const balanceSheetItems = enrichedData.filter(i => i.statement === 'Balance Sheet' && !EXCLUDE_TYPES.includes(i.account_type));

  // Include Net Income and Retained Earnings as equity
  const ni = enrichedData.find(x => x.statement === 'Net Income')
  if (ni) {
    balanceSheetItems.push({ ...ni, account_type: 'NI_SUM', account_name: 'Net Income', account_number: ni.account_number })
    // Add Net Income a second time with a different account type
    balanceSheetItems.push({ ...ni, account_type: 'NI_SUM2', account_name: 'Net Income (Income Statement)', account_number: ni.account_number })
  }
  
  const re = enrichedData.find(x => x.statement === 'Retained Earnings')
  if (re) {
    balanceSheetItems.push({ ...re, account_type: 'RE_SUM', account_name: 'Retained Earnings', account_number: re.account_number })
  }
  
  // Group accounts by section
  const assets = balanceSheetItems.filter(item => {
    const type = item.account_type;
    return BALANCE_SHEET_MAP[type]?.section === 'Assets' || (item.account_number && item.account_number.toString().startsWith('1'));
  });
  
  const liabilities = balanceSheetItems.filter(item => {
    const type = item.account_type;
    return BALANCE_SHEET_MAP[type]?.section === 'Liabilities' || (item.account_number && item.account_number.toString().startsWith('2'));
  });
  
  const equity = balanceSheetItems.filter(item => {
    const type = item.account_type;
    return BALANCE_SHEET_MAP[type]?.section === 'Equity' || 
           type === 'NI_SUM' || 
           type === 'NI_SUM2' || 
           type === 'RE_SUM' || 
           (item.account_number && item.account_number.toString().startsWith('3'));
  });

  // Calculate section totals
  const currentAssets = assets.filter(item => {
    const type = item.account_type;
    return BALANCE_SHEET_MAP[type]?.sub === 'Current Assets' || 
           (item.account_number && item.account_number >= 1000 && item.account_number < 2000);
  });
  
  const nonCurrentAssets = assets.filter(item => {
    const type = item.account_type;
    return BALANCE_SHEET_MAP[type]?.sub === 'Non-current Assets' || 
           (item.account_number && item.account_number >= 2000 && item.account_number < 3000);
  });

  const currentLiabilities = liabilities.filter(item => {
    const type = item.account_type;
    return BALANCE_SHEET_MAP[type]?.sub === 'Current Liabilities' || 
           (item.account_number && item.account_number >= 3000 && item.account_number < 4000);
  });
  
  const nonCurrentLiabilities = liabilities.filter(item => {
    const type = item.account_type;
    return BALANCE_SHEET_MAP[type]?.sub === 'Non-current Liabilities' || 
           (item.account_number && item.account_number >= 4000 && item.account_number < 5000);
  });

  // Calculate totals
  const currentAssetsTotal = currentAssets.reduce((sum, item) => sum + parseFloat(item.balance), 0);
  const nonCurrentAssetsTotal = nonCurrentAssets.reduce((sum, item) => sum + parseFloat(item.balance), 0);
  const assetsTotal = assets.reduce((sum, item) => sum + parseFloat(item.balance), 0);
  
  const currentLiabilitiesTotal = currentLiabilities.reduce((sum, item) => sum + parseFloat(item.balance), 0);
  const nonCurrentLiabilitiesTotal = nonCurrentLiabilities.reduce((sum, item) => sum + parseFloat(item.balance), 0);
  const liabilitiesTotal = liabilities.reduce((sum, item) => sum + parseFloat(item.balance), 0);
  
  const equityTotal = equity.reduce((sum, item) => sum + parseFloat(item.balance), 0);
  
  const liabilitiesAndEquityTotal = liabilitiesTotal + equityTotal;

  // Group by account type
  const groupByType = (items: any[]): Record<string, number> => {
    const result: Record<string, number> = {};
    
    items.forEach(item => {
      const type = item.account_type;
      if (!result[type]) {
        result[type] = 0;
      }
      result[type] += parseFloat(item.balance);
    });
    
    return result;
  };

  // Get totals by account type
  const currentAssetsByType = groupByType(currentAssets);
  const nonCurrentAssetsByType = groupByType(nonCurrentAssets);
  const currentLiabilitiesByType = groupByType(currentLiabilities);
  const nonCurrentLiabilitiesByType = groupByType(nonCurrentLiabilities);
  const equityByType = groupByType(equity);

  return {
    // Main sections
    totalAssets: assetsTotal,
    totalLiabilities: liabilitiesTotal,
    totalEquity: equityTotal,
    totalLiabilitiesAndEquity: liabilitiesAndEquityTotal,
    
    // Sub-sections
    currentAssets: currentAssetsTotal,
    nonCurrentAssets: nonCurrentAssetsTotal,
    currentLiabilities: currentLiabilitiesTotal,
    nonCurrentLiabilities: nonCurrentLiabilitiesTotal,
    
    // By account type
    currentAssetsByType,
    nonCurrentAssetsByType,
    currentLiabilitiesByType,
    nonCurrentLiabilitiesByType,
    equityByType,
  };
} 