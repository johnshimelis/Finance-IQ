// Generic Account Classification System for Forecasting
// Based on the same rule-based approach used in financial statements

export interface AccountClassificationRule {
  name: string
  abbreviation: string
  netSuiteType: string
  isDefault: boolean
  normalBalance: 'Credit' | 'Debit'
  // Forecasting-specific properties
  forecastingCategory: 'revenue-driver' | 'revenue-dependent' | 'fixed-cost' | 'balance-sheet'
  defaultGrowthRate: number
  keywords?: string[]
  dependsOnRevenue?: boolean
  ratioType?: 'cogs-to-revenue' | 'ar-to-revenue' | 'ap-to-cogs' | 'inventory-to-cogs' | 'oca-to-revenue' | 'cc-to-revenue' | 'ocl-to-revenue'
}

// Comprehensive classification rules that handle both existing and new account types
export const accountClassificationRules: AccountClassificationRule[] = [
  // REVENUE ACCOUNTS (Revenue Drivers)
  { 
    name: 'Income', 
    abbreviation: 'INC', 
    netSuiteType: 'Income', 
    isDefault: true, 
    normalBalance: 'Credit',
    forecastingCategory: 'revenue-driver',
    defaultGrowthRate: 0.05,
    keywords: ['revenue', 'income', 'sales']
  },
  
  // COST OF GOODS SOLD (Revenue Dependent)
  { 
    name: 'Cost of Goods Sold', 
    abbreviation: 'COGS', 
    netSuiteType: 'COGS', 
    isDefault: true, 
    normalBalance: 'Debit',
    forecastingCategory: 'revenue-dependent',
    defaultGrowthRate: 0.02, // Fallback if no revenue ratio available
    dependsOnRevenue: true,
    ratioType: 'cogs-to-revenue',
    keywords: ['cost of goods', 'cogs', '3rd party', 'direct cost']
  },
  { 
    name: 'COGS Depreciation', 
    abbreviation: 'CDEP', 
    netSuiteType: 'Cost of Goods Sold', 
    isDefault: false, 
    normalBalance: 'Debit',
    forecastingCategory: 'revenue-dependent',
    defaultGrowthRate: 0.02,
    dependsOnRevenue: true,
    ratioType: 'cogs-to-revenue',
    keywords: ['depreciation', 'amortization']
  },
  
  // OPERATING EXPENSES (Fixed Costs)
  { 
    name: 'Operating Expenses', 
    abbreviation: 'OPEX', 
    netSuiteType: 'Expense', 
    isDefault: true, 
    normalBalance: 'Debit',
    forecastingCategory: 'fixed-cost',
    defaultGrowthRate: 0.02,
    keywords: ['expense', 'operating']
  },
  { 
    name: 'General Depreciation', 
    abbreviation: 'EDEP', 
    netSuiteType: 'Expense', 
    isDefault: false, 
    normalBalance: 'Debit',
    forecastingCategory: 'fixed-cost',
    defaultGrowthRate: 0.02,
    keywords: ['depreciation', 'amortization']
  },
  { 
    name: 'Amortisation', 
    abbreviation: 'AMT', 
    netSuiteType: 'Expense', 
    isDefault: false, 
    normalBalance: 'Debit',
    forecastingCategory: 'fixed-cost',
    defaultGrowthRate: 0.01,
    keywords: ['amortisation', 'amortization']
  },
  
  // OTHER INCOME (Revenue Dependent - often correlated with main revenue)
  { 
    name: 'Interest Income', 
    abbreviation: 'IINC', 
    netSuiteType: 'Other Income', 
    isDefault: false, 
    normalBalance: 'Credit',
    forecastingCategory: 'fixed-cost', // Usually independent of main revenue
    defaultGrowthRate: 0.03,
    keywords: ['interest income', 'investment income']
  },
  { 
    name: 'Other Income', 
    abbreviation: 'OINC', 
    netSuiteType: 'Other Income', 
    isDefault: true, 
    normalBalance: 'Credit',
    forecastingCategory: 'fixed-cost',
    defaultGrowthRate: 0.03
  },
  
  // OTHER EXPENSES (Fixed Costs)
  { 
    name: 'Interest Expenses', 
    abbreviation: 'IEXP', 
    netSuiteType: 'Other Expense', 
    isDefault: false, 
    normalBalance: 'Debit',
    forecastingCategory: 'fixed-cost',
    defaultGrowthRate: 0.02,
    keywords: ['interest expense', 'loan interest']
  },
  { 
    name: 'Other Expenses', 
    abbreviation: 'OEXP', 
    netSuiteType: 'Other Expense', 
    isDefault: true, 
    normalBalance: 'Debit',
    forecastingCategory: 'fixed-cost',
    defaultGrowthRate: 0.02
  },
  { 
    name: 'Tax Expenses', 
    abbreviation: 'TEXP', 
    netSuiteType: 'Other Expense', 
    isDefault: false, 
    normalBalance: 'Debit',
    forecastingCategory: 'fixed-cost',
    defaultGrowthRate: 0.01,
    keywords: ['tax', 'taxes']
  },
  
  // BALANCE SHEET ACCOUNTS
  
  // Assets (Revenue Dependent for A/R, Fixed for others)
  { 
    name: 'Accounts Receivable', 
    abbreviation: 'AR', 
    netSuiteType: 'AcctRec', 
    isDefault: true, 
    normalBalance: 'Debit',
    forecastingCategory: 'revenue-dependent',
    defaultGrowthRate: 0.05,
    dependsOnRevenue: true,
    ratioType: 'ar-to-revenue',
    keywords: ['receivable', 'accounts receivable', 'trade receivable', 'other receivables']
  },
  { 
    name: 'Inventory', 
    abbreviation: 'INV', 
    netSuiteType: 'Inventory', 
    isDefault: true, 
    normalBalance: 'Debit',
    forecastingCategory: 'revenue-dependent',
    defaultGrowthRate: 0.03,
    dependsOnRevenue: true,
    ratioType: 'inventory-to-cogs',
    keywords: ['inventory', 'stock', 'inventory in stock']
  },
  { 
    name: 'Inventory Assets', 
    abbreviation: 'INV2', 
    netSuiteType: 'OthCurrAsset', 
    isDefault: false, 
    normalBalance: 'Debit',
    forecastingCategory: 'revenue-dependent',
    defaultGrowthRate: 0.03,
    dependsOnRevenue: true,
    ratioType: 'inventory-to-cogs',
    keywords: ['inventory in stock', 'raw materials', 'finished goods']
  },
  { 
    name: 'Other Current Assets', 
    abbreviation: 'OCA', 
    netSuiteType: 'OthCurrAsset', 
    isDefault: true, 
    normalBalance: 'Debit',
    forecastingCategory: 'revenue-dependent',
    defaultGrowthRate: 0.04,
    dependsOnRevenue: true,
    ratioType: 'oca-to-revenue',
    keywords: ['other current asset', 'prepaid', 'deposits']
  },
  { 
    name: 'Other Assets', 
    abbreviation: 'OA', 
    netSuiteType: 'Other Asset', 
    isDefault: true, 
    normalBalance: 'Debit',
    forecastingCategory: 'revenue-dependent',
    defaultGrowthRate: 0.04,
    dependsOnRevenue: true,
    ratioType: 'oca-to-revenue',
    keywords: ['other asset', 'prepaid', 'deposits']
  },
  { 
    name: 'Cash', 
    abbreviation: 'CASH', 
    netSuiteType: 'Bank', 
    isDefault: true, 
    normalBalance: 'Debit',
    forecastingCategory: 'balance-sheet', // Special handling as balancing plug
    defaultGrowthRate: 0.0, // Will be calculated as plug
    keywords: ['cash', 'bank', 'checking', 'savings']
  },
  { 
    name: 'Fixed Assets', 
    abbreviation: 'FA', 
    netSuiteType: 'FixedAsset', 
    isDefault: true, 
    normalBalance: 'Debit',
    forecastingCategory: 'fixed-cost',
    defaultGrowthRate: 0.02,
    keywords: ['fixed asset', 'equipment', 'property']
  },
  
  // Liabilities (Revenue Dependent for A/P, Fixed for others)
  { 
    name: 'Accounts Payable', 
    abbreviation: 'AP', 
    netSuiteType: 'AcctPay', 
    isDefault: true, 
    normalBalance: 'Credit',
    forecastingCategory: 'revenue-dependent',
    defaultGrowthRate: 0.03,
    dependsOnRevenue: true,
    ratioType: 'ap-to-cogs',
    keywords: ['payable', 'accounts payable', 'trade payable']
  },
  { 
    name: 'Credit Cards', 
    abbreviation: 'CC', 
    netSuiteType: 'CreditCard', 
    isDefault: true, 
    normalBalance: 'Credit',
    forecastingCategory: 'revenue-dependent',
    defaultGrowthRate: 0.03,
    dependsOnRevenue: true,
    ratioType: 'cc-to-revenue',
    keywords: ['credit card', 'corporate card']
  },
  { 
    name: 'Other Current Liabilities', 
    abbreviation: 'OCL', 
    netSuiteType: 'OthCurrLiab', 
    isDefault: true, 
    normalBalance: 'Credit',
    forecastingCategory: 'revenue-dependent',
    defaultGrowthRate: 0.02,
    dependsOnRevenue: true,
    ratioType: 'ocl-to-revenue',
    keywords: ['other current liability', 'accrued', 'payroll']
  },
  { 
    name: 'Other Current Liability', 
    abbreviation: 'OCL2', 
    netSuiteType: 'Other Current Liability', 
    isDefault: true, 
    normalBalance: 'Credit',
    forecastingCategory: 'revenue-dependent',
    defaultGrowthRate: 0.02,
    dependsOnRevenue: true,
    ratioType: 'ocl-to-revenue',
    keywords: ['other current liability', 'accrued', 'payroll']
  },
  { 
    name: 'Long Term Debt', 
    abbreviation: 'LTD', 
    netSuiteType: 'LongTermLiab', 
    isDefault: true, 
    normalBalance: 'Credit',
    forecastingCategory: 'fixed-cost',
    defaultGrowthRate: 0.0, // Usually managed separately
    keywords: ['long term', 'debt', 'loan', 'mortgage']
  },
  
  // Equity
  { 
    name: 'Retained Earnings', 
    abbreviation: 'RE', 
    netSuiteType: 'Equity', 
    isDefault: true, 
    normalBalance: 'Credit',
    forecastingCategory: 'balance-sheet', // Calculated from net income
    defaultGrowthRate: 0.0,
    keywords: ['retained earnings', 'accumulated earnings']
  },
  { 
    name: 'Capital Stock', 
    abbreviation: 'CS', 
    netSuiteType: 'Equity', 
    isDefault: false, 
    normalBalance: 'Credit',
    forecastingCategory: 'fixed-cost',
    defaultGrowthRate: 0.0, // Usually constant
    keywords: ['capital stock', 'common stock', 'share capital']
  }
]

export interface ClassifiedAccount {
  accountName: string
  accountType: string
  rule: AccountClassificationRule
  classCode: string
  normalBalance: 'Credit' | 'Debit'
  forecastingCategory: 'revenue-driver' | 'revenue-dependent' | 'fixed-cost' | 'balance-sheet'
  defaultGrowthRate: number
  dependsOnRevenue: boolean
  ratioType?: string
}

/**
 * Classify an account using the same intelligent matching logic as financial statements
 */
export function classifyAccountForForecasting(accountName: string, accountType: string): ClassifiedAccount {
  // Get all rules that match the NetSuite account type
  const ruleCandidates = accountClassificationRules.filter(r => r.netSuiteType === accountType)
  
  // First try to find a specific (non-default) rule with keyword matching
  let rule = ruleCandidates.find(r => 
    !r.isDefault && 
    r.keywords?.some(keyword => 
      accountName.toLowerCase().includes(keyword.toLowerCase())
    )
  )
  
  // If no specific rule found, use the default rule for this account type
  if (!rule) {
    rule = ruleCandidates.find(r => r.isDefault)
  }
  
  // Ultimate fallback - use a generic fixed cost rule
  if (!rule) {
    rule = {
      name: 'Other',
      abbreviation: 'OTHER',
      netSuiteType: accountType,
      isDefault: true,
      normalBalance: 'Debit',
      forecastingCategory: 'fixed-cost',
      defaultGrowthRate: 0.02
    }
  }
  
  return {
    accountName,
    accountType,
    rule,
    classCode: rule.abbreviation,
    normalBalance: rule.normalBalance,
    forecastingCategory: rule.forecastingCategory,
    defaultGrowthRate: rule.defaultGrowthRate,
    dependsOnRevenue: rule.dependsOnRevenue || false,
    ratioType: rule.ratioType
  }
}

/**
 * Get all revenue driver accounts
 */
export function getRevenueDriverAccounts(classifiedAccounts: ClassifiedAccount[]): ClassifiedAccount[] {
  return classifiedAccounts.filter(acc => acc.forecastingCategory === 'revenue-driver')
}

/**
 * Get all revenue dependent accounts
 */
export function getRevenueDependentAccounts(classifiedAccounts: ClassifiedAccount[]): ClassifiedAccount[] {
  return classifiedAccounts.filter(acc => acc.forecastingCategory === 'revenue-dependent')
}

/**
 * Get all fixed cost accounts
 */
export function getFixedCostAccounts(classifiedAccounts: ClassifiedAccount[]): ClassifiedAccount[] {
  return classifiedAccounts.filter(acc => acc.forecastingCategory === 'fixed-cost')
}

/**
 * Get all balance sheet accounts that need special handling
 */
export function getBalanceSheetAccounts(classifiedAccounts: ClassifiedAccount[]): ClassifiedAccount[] {
  return classifiedAccounts.filter(acc => acc.forecastingCategory === 'balance-sheet')
}

/**
 * Add a new classification rule (for extensibility)
 */
export function addClassificationRule(rule: AccountClassificationRule): void {
  accountClassificationRules.push(rule)
}

/**
 * Legacy category mapping for backward compatibility
 */
export function getCategoryFromClassification(classification: ClassifiedAccount): string {
  switch (classification.forecastingCategory) {
    case 'revenue-driver':
      return 'Revenue'
    case 'revenue-dependent':
      if (classification.ratioType === 'cogs-to-revenue') return 'Cost of Goods Sold'
      if (classification.ratioType === 'ar-to-revenue') return 'Assets'
      if (classification.ratioType === 'ap-to-cogs') return 'Liabilities'
      return 'Operating Expenses'
    case 'fixed-cost':
      if (classification.accountType === 'Other Income') return 'Other Income'
      if (classification.accountType === 'Other Expense') return 'Other Expenses'
      return 'Operating Expenses'
    case 'balance-sheet':
      if (classification.normalBalance === 'Debit') return 'Assets'
      return 'Liabilities'
    default:
      return 'Other'
  }
} 