// Balance Sheet MAP from original component (same as in balance-sheet-table.tsx)
export const MAP: Record<string, { section: 'Assets' | 'Liabilities' | 'Equity'; sub: string; abbrev: string; notation: '+' | '-' }> = {
  // Asset accounts - using actual account types from financial data
  Bank:         { section: 'Assets',      sub: 'Current Assets',       abbrev: 'CASH', notation: '+' },
  AcctRec:      { section: 'Assets',      sub: 'Current Assets',       abbrev: 'AR',   notation: '-' },
  'Accounts Receivable': { section: 'Assets', sub: 'Current Assets', abbrev: 'AR', notation: '-' },
  'Trade Receivables': { section: 'Assets', sub: 'Current Assets', abbrev: 'TR', notation: '-' },
  OthCurrAsset: { section: 'Assets',      sub: 'Current Assets',       abbrev: 'OCA',  notation: '+' },
  'Other Asset': { section: 'Assets',     sub: 'Current Assets',       abbrev: 'OCA',  notation: '+' },
  'Other Current Asset': { section: 'Assets', sub: 'Current Assets', abbrev: 'OCA', notation: '+' },
  FixedAsset:   { section: 'Assets',      sub: 'Non-current Assets',   abbrev: 'FA',   notation: '+' },
  'Fixed Asset': { section: 'Assets',     sub: 'Non-current Assets',   abbrev: 'FA',   notation: '+' },

  // Liability accounts - using actual account types from financial data
  AcctPay:      { section: 'Liabilities', sub: 'Current Liabilities',  abbrev: 'AP',   notation: '-' },
  'Accounts Payable': { section: 'Liabilities', sub: 'Current Liabilities', abbrev: 'AP', notation: '-' },
  CreditCard:   { section: 'Liabilities', sub: 'Current Liabilities',  abbrev: 'CC',   notation: '-' },
  'Credit Card': { section: 'Liabilities', sub: 'Current Liabilities', abbrev: 'CC', notation: '-' },
  OthCurrLiab:  { section: 'Liabilities', sub: 'Current Liabilities',  abbrev: 'OCL',  notation: '-' },
  'Other Current Liability': { section: 'Liabilities', sub: 'Current Liabilities', abbrev: 'OCL', notation: '-' },
  LongTermLiab: { section: 'Liabilities', sub: 'Non-current Liabilities',abbrev: 'LTD',  notation: '-' },
  'Long Term Liability': { section: 'Liabilities', sub: 'Non-current Liabilities',abbrev: 'LTD', notation: '-' },

  // Equity accounts
  Equity:       { section: 'Equity',      sub: 'Equity',               abbrev: 'OEQ',  notation: '-' },
  
  // Special account types for calculations
  NI_SUM:       { section: 'Equity',      sub: 'Equity',               abbrev: 'NI',   notation: '-' },
  NI_SUM2:      { section: 'Equity',      sub: 'Equity',               abbrev: 'NI2',  notation: '-' },
  RE_SUM:       { section: 'Equity',      sub: 'Equity',               abbrev: 'RE',   notation: '-' },
}



// Default values
export const DEFAULT_FORECAST_PERIODS = 6
export const DEFAULT_START_PERIOD = 'May 2025'
export const DEFAULT_FISCAL_YEAR = '2024/2025'
export const DEFAULT_FISCAL_MONTH = 'Jul'
export const DEFAULT_RANGE_TYPE = 'monthly' as const

// Account categories for classification
export const ACCOUNT_CATEGORIES = {
  REVENUE: 'Revenue',
  COGS: 'Cost of Goods Sold',
  OPEX: 'Operating Expenses',
  OTHER_INCOME: 'Other Income',
  CURRENT_ASSETS: 'Current Assets',
  NON_CURRENT_ASSETS: 'Non-current Assets',
  CURRENT_LIABILITIES: 'Current Liabilities',
  NON_CURRENT_LIABILITIES: 'Non-current Liabilities',
  EQUITY: 'Equity',
} as const 