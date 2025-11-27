import { formatCurrency } from '@/lib/utils';


// Classification rules with normal balance for sign inference - exactly matching IncomeStatementSection.tsx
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
  { name: 'Tax Expenses', abbreviation: 'TEXP', netSuiteType: 'Other Expense', isDefault: false, normalBalance: 'Debit' },
];

// Section codes matching IncomeStatementSection.tsx exactly
export const sectionMap: Record<string, string[]> = {
  REVENUE: ['INC'],
  COGS: ['COGS', 'CDEP'],
  OPEX: ['OPEX', 'EDEP', 'AMT'],
  OTHER_INCOME: ['IINC', 'OINC'],
  OTHER_EXPENSES: ['IEXP', 'OEXP'],
  TAX: ['TEXP'],
};

// Constants for excluded account types
export const EXCLUDE_TYPES = ['Memo', 'Statistical', 'Non-Posting'];

// Safe parsing function
export const safeParseFloat = (value: any, defaultValue: number = 0): number => {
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

// Build categorized income statement - extracted from financials-table.tsx
function buildCategorizedIncomeStatement(items: any[], accounts?: any[]): any[] {
  // Create a map of account names to their parent account info when accounts data is available
  const accountParentMap: Record<string, any> = {};
  const accountNameMap: Record<string, any> = {};
  
  if (accounts && accounts.length) {
    console.log('Accounts data available:', accounts.length);
    
    // Build the mapping of account names to parent account info
    accounts.forEach(account => {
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
    
    console.log('Account name map created with', Object.keys(accountNameMap).length, 'entries');
  } else {
    console.log('No accounts data available for parent grouping');
  }
  
  // Classify and compute signed values
  const enriched = items
    .filter(i => i.statement === 'Income Statement')
    .map(i => {
      const ruleCandidates = classificationRules.filter(r => r.netSuiteType === i.account_type)
      let rule = ruleCandidates.find(r => !r.isDefault && i.account_name.toLowerCase().includes(r.name.toLowerCase()))
      if (!rule) rule = ruleCandidates.find(r => r.isDefault)
      if (!rule) return null

      // EXACTLY match how IncomeStatementSection.tsx handles balance values
      const raw = parseFloat(i.balance) || 0
      const value = rule.normalBalance === 'Credit' ? -raw : raw
      
      // Try to find parent account info using the account name
      let parentInfo = null;
      let matchedName = null;
      
      if (i.account_name) {
        const name = i.account_name.toLowerCase();
        
        // First try exact name match
        if (accountNameMap[name]) {
          parentInfo = accountNameMap[name];
          matchedName = name;
        } else {
          // Try to find partial matches
          const potentialMatches = Object.keys(accountNameMap).filter(key => 
            name.includes(key) || key.includes(name)
          );
          
          if (potentialMatches.length > 0) {
            // Sort by length of match (longer matches are likely more specific)
            potentialMatches.sort((a, b) => b.length - a.length);
            matchedName = potentialMatches[0];
            parentInfo = accountNameMap[matchedName];
          }
        }
      }
      
      // Ensure id and account_id are always present
      const id = i.id || i.account_id || i.account_number || i.account_name;
      const account_id = i.account_id || i.id || i.account_number || i.account_name;

      return { 
        ...i, 
        id,
        account_id,
        classCode: rule.abbreviation, 
        signedValue: value,
        parentInfo,
        matchedName
      }
    })
    .filter(Boolean) as Array<any>
  
  // Group by parent account if we have parent info
  const groupedByParent: Record<string, any[]> = {};
  
  // Group by parent when we have matches
  enriched.forEach(item => {
    if (item.parentInfo && item.parentInfo.parent) {
      const parentId = item.parentInfo.parent;
      if (!groupedByParent[parentId]) {
        groupedByParent[parentId] = [];
      }
      groupedByParent[parentId].push(item);
    }
  });

  // EXACTLY match how IncomeStatementSection.tsx sums values
  const sum = (codes: string[]) =>
    enriched.filter(i => codes.includes(i.classCode)).reduce((acc, i) => acc + i.signedValue, 0)

  // Calculate section totals EXACTLY like IncomeStatementSection.tsx
  const revenueTotal    = sum(sectionMap.REVENUE)
  const cogsTotal       = sum(sectionMap.COGS)
  const grossProfit     = revenueTotal - cogsTotal
  const opexTotal       = sum(sectionMap.OPEX)
  const operatingIncome = grossProfit - opexTotal
  const otherIncomeTotal     = sum(sectionMap.OTHER_INCOME)
  const otherExpensesTotal   = sum(sectionMap.OTHER_EXPENSES)
  const incomeBeforeTax      = operatingIncome + otherIncomeTotal - otherExpensesTotal
  const taxTotal         = sum(sectionMap.TAX)
  const netIncome        = incomeBeforeTax - taxTotal

  const rows: any[] = []

  const addSection = (title: string, codes: string[], total: number) => {
    // Add section header first
    rows.push({ 
      id: title, 
      label: title.replace(/_/g, ' '), 
      isSubheader: true, 
      level: 0,
      section: title,
      amount: total,
      formattedAmount: formatCurrency(total, 'USD'),
      accountType: ''
    })
    
    // Then add all the detail rows
    codes.forEach(code => {
      const itemsForCode = enriched.filter(i => i.classCode === code)
      
      if (itemsForCode.length > 0) {
        // Create a map to track parent totals
        const parentTotals: Record<string, number> = {};
        const itemsWithoutParent: any[] = [];
        
        // First pass: calculate parent totals and identify orphan items
        itemsForCode.forEach(item => {
          if (item.parentInfo && item.parentInfo.parent) {
            const parentId = item.parentInfo.parent;
            if (!parentTotals[parentId]) {
              parentTotals[parentId] = 0;
            }
            parentTotals[parentId] += item.signedValue;
          } else {
            itemsWithoutParent.push(item);
          }
        });
        
        // Add parent account rows first
        Object.entries(parentTotals).forEach(([parentId, totalValue], parentIdx) => {
          const parentAccount = accountParentMap[parentId];
          const parentSectionId = `${title}-parent-${parentId}`;
          
          // Add parent account as a subheader (collapsible)
          rows.push({
            id: `${title}-${code}-parent-${parentIdx}`,
            label: parentAccount?.name || `Account Group ${parentIdx + 1}`,
            accountType: parentAccount?.accountType || '',
            amount: totalValue,
            formattedAmount: formatCurrency(totalValue, 'USD'),
            isSubheader: true,
            level: 1,
            section: parentSectionId
          });
          
          // Add children accounts
          const childItems = groupedByParent[parentId] || [];
          childItems
            .filter(i => i.classCode === code)
            .forEach((item, idx) => {
              rows.push({
                id: `${title}-${code}-parent-${parentId}-child-${idx}`,
                label: item.account_name,
                accountType: item.account_type,
                amount: item.signedValue,
                formattedAmount: formatCurrency(item.signedValue, 'USD'),
                level: 2,
                section: parentSectionId
              });
            });
          
          // Add parent account total
          rows.push({
            id: `${title}-${code}-parent-${parentId}-total`,
            label: `TOTAL ${parentAccount?.name || `Account Group ${parentIdx + 1}`}`,
            amount: totalValue,
            formattedAmount: formatCurrency(totalValue, 'USD'),
            isTotal: true,
            level: 2,
            section: parentSectionId,
            accountType: ''
          });
        });
        
        // Add items without parent
        itemsWithoutParent.forEach((i, idx) => {
          rows.push({ 
            id: `${title}-${code}-noparent-${idx}`, 
            label: i.account_name, 
            accountType: i.account_type, 
            amount: i.signedValue,
            formattedAmount: formatCurrency(i.signedValue, 'USD'),
            level: 1,
            section: title
          });
        });
      } else {
        const rule = classificationRules.find(r => r.abbreviation === code)
        rows.push({ 
          id: `${title}-${code}`, 
          label: rule?.name ?? code, 
          accountType: rule?.netSuiteType ?? '', 
          amount: 0,
          formattedAmount: formatCurrency(0, 'USD'),
          level: 1,
          section: title
        });
      }
    })
    
    // Add the section total row last
    rows.push({ 
      id: `${title}-total`, 
      label: `TOTAL ${title.replace(/_/g, ' ')}`, 
      amount: total,
      formattedAmount: formatCurrency(total, 'USD'),
      isTotal: true, 
      level: 1,
      section: title,
      accountType: ''
    })
  }

  // Build in sequence with clean labels EXACTLY like IncomeStatementSection.tsx
  addSection('REVENUE', sectionMap.REVENUE, revenueTotal)
  addSection('COGS', sectionMap.COGS, cogsTotal)
  rows.push({ 
    id: 'gross-profit', 
    label: 'GROSS PROFIT', 
    amount: grossProfit, 
    formattedAmount: formatCurrency(grossProfit, 'USD'),
    isTotal: true, 
    level: 0, 
    accountType: '' 
  })
  addSection('OPEX', sectionMap.OPEX, opexTotal)
  rows.push({ 
    id: 'operating-income', 
    label: 'OPERATING INCOME', 
    amount: operatingIncome, 
    formattedAmount: formatCurrency(operatingIncome, 'USD'),
    isTotal: true, 
    level: 0, 
    accountType: '' 
  })
  addSection('OTHER_INCOME', sectionMap.OTHER_INCOME, otherIncomeTotal)
  addSection('OTHER_EXPENSES', sectionMap.OTHER_EXPENSES, otherExpensesTotal)
  rows.push({ 
    id: 'income-before-tax', 
    label: 'INCOME BEFORE TAX', 
    amount: incomeBeforeTax, 
    formattedAmount: formatCurrency(incomeBeforeTax, 'USD'),
    isTotal: true, 
    level: 0, 
    accountType: '' 
  })
  addSection('TAX', sectionMap.TAX, taxTotal)
  rows.push({ 
    id: 'net-income', 
    label: 'NET INCOME', 
    amount: netIncome, 
    formattedAmount: formatCurrency(netIncome, 'USD'),
    isNetTotal: true, 
    level: 0, 
    accountType: '' 
  })

  return rows;
}

// Function to extract GL account value based on group ID - EXACTLY matching IncomeStatementSection.tsx
export function extractGLAccountValue(
  financialData: any[], 
  groupId: string, 
  context?: 'incomeStatement' | 'balanceSheet', 
  accountsData?: any[]
): number {
  if (!financialData || !Array.isArray(financialData)) return 0;

  try {
    // Build the full income statement structure
    const rows = buildCategorizedIncomeStatement(financialData, accountsData);
    
    // Find the specific row that matches the groupId
    const targetRow = rows.find(row => {
      // Try to match by ID first
      if (row.id === groupId) return true;
      
      // Then try to match by label (case-insensitive)
      if (row.label && groupId) {
        const normalizedLabel = row.label.toLowerCase().replace(/\s+/g, ' ').trim();
        const normalizedGroupId = groupId.toLowerCase().replace(/\s+/g, ' ').trim();
        return normalizedLabel === normalizedGroupId;
      }
      
      return false;
    });

    if (targetRow) {
      return Math.abs(targetRow.amount);
    }

    // If no direct match found, try to find by section
    const sectionRow = rows.find(row => 
      row.section === groupId && row.isTotal
    );

    if (sectionRow) {
      return Math.abs(sectionRow.amount);
    }

    // If still no match, try to find any row that contains the groupId in its label
    const partialMatchRow = rows.find(row => 
      row.label && row.label.toLowerCase().includes(groupId.toLowerCase())
    );

    if (partialMatchRow) {
      return Math.abs(partialMatchRow.amount);
    }

    return 0;
  } catch (error) {
    console.error('Error extracting GL account value:', error);
    return 0;
  }
} 