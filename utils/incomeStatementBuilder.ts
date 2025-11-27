/*
  Utility: buildIncomeStatementRows
  ---------------------------------
  Re-implements the logic that existed inside components/financials-table.tsx (buildCategorizedIncomeStatement)
  but returns numeric amounts instead of formatted currency strings. This allows callers (e.g. the
  Forecast Profit & Loss table) to aggregate amounts across multiple periods without having to parse
  currency text.

  The implementation is mostly a copy of the original logic, with the following changes:
  1. The amount fields are stored as raw numbers (positive for debits, negative for credits).
  2. No formatting helpers are used inside the builder – formatting should be handled by the UI layer.
*/

export interface IncomeStatementRow {
  id: string;
  level: number;
  accountName: string;
  accountType: string;
  amount: number;
  isParent: boolean;
  isExpanded?: boolean;
  children?: IncomeStatementRow[];
  section: string;
  classCode: string;
}

// Classification rules with normal balance for sign inference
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
];

// Section mapping
const sectionMap: Record<string, string[]> = {
  REVENUE: ['INC'],
  COGS: ['COGS', 'CDEP'], 
  OPEX: ['OPEX', 'EDEP', 'AMT'],
  OTHER_INCOME: ['IINC', 'OINC'],
  OTHER_EXPENSES: ['IEXP', 'OEXP'],
  TAX: ['TEXP'],
};

export function buildIncomeStatementRows(items: any[], accounts: any[]): IncomeStatementRow[] {
  if (!items || items.length === 0) return [];

  const rows: IncomeStatementRow[] = [];
  let idCounter = 0;

  // Group items by classification
  const itemsBySection: Record<string, any[]> = {};

  items.forEach(item => {
    const accountType = item.account_type || 'Other';
    const accountName = item.account_name || 'Unknown Account';
    const rawBalance = parseFloat(item.balance) || 0;

    // Apply classification rules
    const ruleCandidates = classificationRules.filter(r => r.netSuiteType === accountType);
    let rule = ruleCandidates.find(r => !r.isDefault && accountName.toLowerCase().includes(r.name.toLowerCase()));
    if (!rule) rule = ruleCandidates.find(r => r.isDefault);

    const classCode = rule?.abbreviation || 'OTHER';
    
    // Find section for this class code
    let section = 'OTHER';
    for (const [sectionKey, codes] of Object.entries(sectionMap)) {
      if (codes.includes(classCode)) {
        section = sectionKey;
        break;
      }
    }

    if (!itemsBySection[section]) {
      itemsBySection[section] = [];
    }

    // Calculate signed value based on normal balance
    let signedValue = rawBalance;
    if (rule && item.statement === 'Income Statement') {
      signedValue = rule.normalBalance === 'Credit' ? -rawBalance : rawBalance;
    }

    itemsBySection[section].push({
      ...item,
      classCode,
      signedValue,
      section
    });
  });

  // Build rows for each section
  const sectionOrder = ['REVENUE', 'COGS', 'OPEX', 'OTHER_INCOME', 'OTHER_EXPENSES', 'TAX'];
  
  sectionOrder.forEach(sectionKey => {
    const sectionItems = itemsBySection[sectionKey] || [];
    if (sectionItems.length === 0) return;

    // Add section header
    const sectionTotal = sectionItems.reduce((sum, item) => sum + item.signedValue, 0);
    rows.push({
      id: `section-${sectionKey}-${idCounter++}`,
      level: 0,
      accountName: getSectionDisplayName(sectionKey),
      accountType: 'SECTION',
      amount: sectionTotal,
      isParent: true,
      isExpanded: true,
      section: sectionKey,
      classCode: sectionKey
    });

    // Add individual items
    sectionItems.forEach(item => {
      rows.push({
        id: `item-${item.account_name}-${idCounter++}`,
        level: 1,
        accountName: item.account_name,
        accountType: item.account_type,
        amount: item.signedValue,
        isParent: false,
        section: sectionKey,
        classCode: item.classCode
      });
    });
  });

  return rows;
}

function getSectionDisplayName(sectionKey: string): string {
  const displayNames: Record<string, string> = {
    REVENUE: 'Revenue',
    COGS: 'Cost of Goods Sold',
    OPEX: 'Operating Expenses',
    OTHER_INCOME: 'Other Income',
    OTHER_EXPENSES: 'Other Expenses',
    TAX: 'Tax Expenses'
  };
  return displayNames[sectionKey] || sectionKey;
} 