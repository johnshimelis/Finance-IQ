import { type ViewMode } from '../components/DatePicker'
import { format } from 'date-fns'


// Types for financial data
export interface FinancialData {
  cashFlow: CashFlowData[]
  incomeStatement: IncomeStatementData[]
  balanceSheet: BalanceSheetData[]
  period: {
    startDate: string
    endDate: string
    type: ViewMode
  }
}

export interface CashFlowData {
  id: string
  account: string
  amount: number
  type: 'operating' | 'investing' | 'financing'
  date: string
}

export interface IncomeStatementData {
  id: string
  account: string
  account_name: string
  amount: number
  type: 'revenue' | 'expense' | 'cost_of_goods_sold'
  date: string
}

export interface BalanceSheetData {
  id: string
  account: string
  amount: number
  type: 'asset' | 'liability' | 'equity'
  date: string
}

// Period utilities
export interface SelectedPeriod {
  viewMode: ViewMode
  month: string
  year: string
  endMonth: string
  activeQuarter: 1 | 2 | 3 | 4
  startMonth: string
}

// Performance optimizations
const dataCache = new Map<string, FinancialData>()
const transformationCache = new Map<string, any>()
let debounceTimer: NodeJS.Timeout | null = null

// Create cache key for period
function createCacheKey(period: SelectedPeriod): string {
  return `${period.viewMode}-${period.year}-${period.month}-${period.endMonth}-${period.activeQuarter}`
}

// Clear old cache entries (keep last 5 periods)
function pruneCache() {
  if (dataCache.size > 5) {
    const keys = Array.from(dataCache.keys())
    if (keys.length > 0) {
      dataCache.delete(keys[0])
    }
  }
  if (transformationCache.size > 20) {
    const keys = Array.from(transformationCache.keys())
    if (keys.length > 0) {
      transformationCache.delete(keys[0])
    }
  }
}

// Get the latest feasible period for initial load
export function getLatestFeasiblePeriod(): SelectedPeriod {
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth() + 1 // JavaScript months are 0-based
  
  // Use the previous month as the latest feasible period
  // This ensures we're looking at completed periods with data
  let latestMonth = currentMonth - 1
  let latestYear = currentYear
  
  if (latestMonth <= 0) {
    latestMonth = 12
    latestYear = currentYear - 1
  }
  
  // Determine which quarter the latest month falls into
  const latestQuarter = Math.ceil(latestMonth / 3) as 1 | 2 | 3 | 4
  
  return {
    viewMode: "monthly" as ViewMode,
    month: latestMonth.toString().padStart(2, '0'),
    year: latestYear.toString(),
    endMonth: "12",
    activeQuarter: latestQuarter,
    startMonth: latestMonth.toString().padStart(2, '0')
  }
}

// Validate if a selected period is feasible
export function validateSelectedPeriod(period: SelectedPeriod): { isValid: boolean; errorMessage?: string } {
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth() + 1
  
  const selectedYear = parseInt(period.year)
  const selectedMonth = parseInt(period.month)
  
  // Don't allow future dates
  if (selectedYear > currentYear) {
    return { 
      isValid: false, 
      errorMessage: `Year ${selectedYear} is in the future. Please select a past or current period.` 
    }
  }
  
  if (selectedYear === currentYear && selectedMonth >= currentMonth) {
    return { 
      isValid: false, 
      errorMessage: `${getMonthName(selectedMonth)} ${selectedYear} is not yet complete. Please select a previous period.` 
    }
  }
  
  // Don't allow dates too far in the past (e.g., more than 5 years)
  if (selectedYear < currentYear - 5) {
    return { 
      isValid: false, 
      errorMessage: `Year ${selectedYear} is too far in the past. Please select a more recent period.` 
    }
  }
  
  // For quarterly view, validate quarter
  if (period.viewMode === 'quarterly') {
    const quarterEndMonth = period.activeQuarter * 3
    if (selectedYear === currentYear && quarterEndMonth >= currentMonth) {
      return { 
        isValid: false, 
        errorMessage: `Q${period.activeQuarter} ${selectedYear} is not yet complete. Please select a previous quarter.` 
      }
    }
  }
  
  // For yearly view, validate end month
  if (period.viewMode === 'yearly') {
    const endMonth = parseInt(period.endMonth)
    if (selectedYear === currentYear && endMonth >= currentMonth) {
      return { 
        isValid: false, 
        errorMessage: `Year ${selectedYear} up to ${getMonthName(endMonth)} is not yet complete. Please select a previous period.` 
      }
    }
  }
  
  return { isValid: true }
}

// Get valid date ranges for date picker constraints (memoized)
let cachedConstraints: any = null
export function getValidDateConstraints() {
  if (cachedConstraints) return cachedConstraints
  
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth() + 1
  
  cachedConstraints = {
    minYear: currentYear - 5,
    maxYear: currentYear,
    maxMonth: currentMonth - 1, // Previous month is the latest feasible
    maxQuarter: Math.ceil((currentMonth - 1) / 3) as 1 | 2 | 3 | 4
  }
  
  return cachedConstraints
}

// Helper function to get month name
function getMonthName(monthNumber: number): string {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]
  return months[monthNumber - 1] || 'Invalid Month'
}

// Debounced period change handler with caching
export async function handlePeriodChange(
  newPeriod: Partial<SelectedPeriod>,
  currentPeriod: SelectedPeriod,
  onSuccess: (data: FinancialData, period: SelectedPeriod) => void,
  onError: (error: string) => void,
  onLoadingChange: (loading: boolean) => void
): Promise<void> {
  const updatedPeriod = { ...currentPeriod, ...newPeriod }
  const cacheKey = createCacheKey(updatedPeriod)
  
  // Validate the new period
  const validation = validateSelectedPeriod(updatedPeriod)
  if (!validation.isValid) {
    onError(validation.errorMessage || 'Invalid date selection')
    return
  }
  
  // Check cache first - immediate response for cached data
  if (dataCache.has(cacheKey)) {
    const cachedData = dataCache.get(cacheKey)!
    onSuccess(cachedData, updatedPeriod)
    return
  }
  
  // Clear any existing debounce timer
  if (debounceTimer) {
    clearTimeout(debounceTimer)
  }
  
  // Debounce only for non-cached data
  return new Promise(( resolve) => {
    debounceTimer = setTimeout(async () => {
      try {
        onLoadingChange(true)
        
        const data = await fetchAllFinancialData(
          updatedPeriod.viewMode,
          updatedPeriod.month,
          updatedPeriod.year,
          updatedPeriod.endMonth,
          updatedPeriod.activeQuarter
        )
        
        // Cache the result
        dataCache.set(cacheKey, data)
        pruneCache()
        
        onSuccess(data, updatedPeriod)
      } catch (error) {
        console.error('Error fetching financial data:', error)
        onError('Failed to fetch financial data. Please try again.')
      } finally {
        onLoadingChange(false)
      }
      
      resolve()
    }, 150) // Reduced debounce time for better responsiveness
  })
}

// Optimized data transformation with caching
export function transformDataWithCache<T>(
  cacheKey: string,
  data: any[],
  transformFn: (data: any[]) => T
): T {
  if (transformationCache.has(cacheKey)) {
    return transformationCache.get(cacheKey)
  }
  
  const result = transformFn(data)
  transformationCache.set(cacheKey, result)
  pruneCache()
  
  return result
}

// Internal API service functions - Updated to use internal routes
export async function fetchCashFlowData(
  viewMode: ViewMode,
  month: string,
  year: string,
  endMonth: string,
  activeQuarter: number
): Promise<CashFlowData[]> {
  try {
    const params = new URLSearchParams({
      viewMode,
      month,
      year,
      endMonth,
      activeQuarter: activeQuarter.toString(),
      statementType: 'cashFlow'
    })
    
    const response = await fetch(`/api/financial-statements?${params}`)
    
    if (!response.ok) {
      throw new Error(`API request failed: ${response.status}`)
    }
    
    const result = await response.json()
    
    if (!result.success) {
      throw new Error(result.error || 'API request failed')
    }
    
    const dataArray = Array.isArray(result.data) ? result.data : []
    
    return transformCashFlowData(dataArray, result.period?.startDate, result.period?.endDate)
  } catch (error) {
    console.error('Error fetching cash flow data:', error)
    return []
  }
}

export async function fetchIncomeStatementData(
  viewMode: ViewMode,
  month: string,
  year: string,
  endMonth: string,
  activeQuarter: number
): Promise<IncomeStatementData[]> {
  try {
    const params = new URLSearchParams({
      viewMode,
      month,
      year,
      endMonth,
      activeQuarter: activeQuarter.toString(),
      statementType: 'incomeStatement'
    })
    
    const response = await fetch(`/api/financial-statements?${params}`)
    
    if (!response.ok) {
      throw new Error(`API request failed: ${response.status}`)
    }
    
    const result = await response.json()
    
    if (!result.success) {
      throw new Error(result.error || 'API request failed')
    }
    
    const dataArray = Array.isArray(result.data) ? result.data : []
    
    return transformIncomeStatementData(dataArray, result.period?.startDate, result.period?.endDate)
  } catch (error) {
    console.error('Error fetching income statement data:', error)
    return []
  }
}

export async function fetchBalanceSheetData(
  viewMode: ViewMode,
  month: string,
  year: string,
  endMonth: string,
  activeQuarter: number
): Promise<BalanceSheetData[]> {
  try {
    const params = new URLSearchParams({
      viewMode,
      month,
      year,
      endMonth,
      activeQuarter: activeQuarter.toString(),
      statementType: 'balanceSheet'
    })
    
    const response = await fetch(`/api/financial-statements?${params}`)
    
    if (!response.ok) {
      throw new Error(`API request failed: ${response.status}`)
    }
    
    const result = await response.json()
    
    if (!result.success) {
      throw new Error(result.error || 'API request failed')
    }
    
    const dataArray = Array.isArray(result.data) ? result.data : []
    
    return transformBalanceSheetData(dataArray)
  } catch (error) {
    console.error('Error fetching balance sheet data:', error)
    return []
  }
}

export async function fetchAllFinancialData(
  viewMode: ViewMode,
  month: string,
  year: string,
  endMonth: string,
  activeQuarter: number
): Promise<FinancialData> {
  try {
    // Fetch all data in parallel
    const [cashFlow, incomeStatement, balanceSheet] = await Promise.all([
      fetchCashFlowData(viewMode, month, year, endMonth, activeQuarter),
      fetchIncomeStatementData(viewMode, month, year, endMonth, activeQuarter),
      fetchBalanceSheetData(viewMode, month, year, endMonth, activeQuarter)
    ])
    
    // Calculate date range for the period object
    const dateRange = getDateRange(viewMode, month, year, endMonth, activeQuarter)
    
    return {
      cashFlow,
      incomeStatement,
      balanceSheet,
      period: {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        type: viewMode
      }
    }
  } catch (error) {
    console.error('Error fetching financial data:', error)
    
    // Return empty data structure on error
    const dateRange = getDateRange(viewMode, month, year, endMonth, activeQuarter)
    
    return {
      cashFlow: [],
      incomeStatement: [],
      balanceSheet: [],
      period: {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        type: viewMode
      }
    }
  }
}

// Utility functions
const formatDateForNetSuite = (date: Date): string => {
  return date.toISOString().split('T')[0] // YYYY-MM-DD format
}

const getDateRange = (viewMode: ViewMode, month: string, year: string, endMonth: string, activeQuarter: number) => {
  const yearNum = parseInt(year)
  
  switch (viewMode) {
    case 'monthly':
      const monthNum = parseInt(month)
      const startDate = new Date(yearNum, monthNum - 1, 1)
      const endDate = new Date(yearNum, monthNum, 0) // Last day of month
      
      return {
        startDate: formatDateForNetSuite(startDate),
        endDate: formatDateForNetSuite(endDate)
      }
    
    case 'quarterly':
      const quarterStartMonth = (activeQuarter - 1) * 3
      const quarterEndMonth = quarterStartMonth + 2
      const qStartDate = new Date(yearNum, quarterStartMonth, 1)
      const qEndDate = new Date(yearNum, quarterEndMonth + 1, 0) // Last day of quarter
      
      return {
        startDate: formatDateForNetSuite(qStartDate),
        endDate: formatDateForNetSuite(qEndDate)
      }
    
    case 'yearly':
      const endMonthNum = parseInt(endMonth)
      const yStartDate = new Date(yearNum, 0, 1) // January 1st
      const yEndDate = new Date(yearNum, endMonthNum, 0) // Last day of selected end month
      
      return {
        startDate: formatDateForNetSuite(yStartDate),
        endDate: formatDateForNetSuite(yEndDate)
      }
    
    default:
      throw new Error(`Unsupported view mode: ${viewMode}`)
  }
}

// Generate realistic sample data for client-side transformation
const generateSampleAmount = (accountType: string, baseAmount: number = 10000): number => {
  const multipliers = {
    'Bank': Math.random() * 0.8 + 0.5, // 0.5-1.3
    'AcctRec': Math.random() * 1.5 + 0.3, // 0.3-1.8
    'AcctPay': Math.random() * 1.2 + 0.2, // 0.2-1.4
    'Income': Math.random() * 2 + 1, // 1-3
    'Expense': Math.random() * 1.5 + 0.2, // 0.2-1.7
    'COGS': Math.random() * 1.8 + 0.4, // 0.4-2.2
    'FixedAsset': Math.random() * 5 + 2, // 2-7
    'Equity': Math.random() * 10 + 5, // 5-15
  }
  
  const multiplier = multipliers[accountType as keyof typeof multipliers] || 1
  return Math.round(baseAmount * multiplier)
}

const generateSampleDate = (startDate?: string, endDate?: string): string => {
  if (!startDate || !endDate) {
    return new Date().toISOString().split('T')[0]
  }
  
  const start = new Date(startDate)
  const end = new Date(endDate)
  const timeDiff = end.getTime() - start.getTime()
  const randomTime = Math.random() * timeDiff
  const randomDate = new Date(start.getTime() + randomTime)
  return randomDate.toISOString().split('T')[0]
}

// Data transformation utilities
const transformCashFlowData = (rawData: any[], startDate?: string, endDate?: string): CashFlowData[] => {
  return rawData.map(item => ({
    id: item.id?.toString() || '',
    account: item.account || '',
    amount: generateSampleAmount(item.accttype, 15000),
    type: getCashFlowType(item.accttype),
    date: generateSampleDate(startDate, endDate)
  }))
}

const transformIncomeStatementData = (rawData: any[], startDate?: string, endDate?: string): IncomeStatementData[] => {
  return rawData.map(item => ({
    id: item.id?.toString() || '',
    account: item.account || '',
    account_name: item.account || item.accountsearchdisplaynamecopy || 'Gas',
    amount: generateSampleAmount(item.accttype, 25000),
    type: getIncomeStatementType(item.accttype),
    date: generateSampleDate(startDate, endDate)
  }))
}

const transformBalanceSheetData = (rawData: any[]): BalanceSheetData[] => {
  return rawData.map(item => ({
    id: item.id?.toString() || '',
    account: item.account || '',
    amount: generateSampleAmount(item.accttype, 50000),
    type: getBalanceSheetType(item.accttype),
    date: new Date().toISOString().split('T')[0]
  }))
}

// Account type categorization helpers
const getCashFlowType = (acctType: string): 'operating' | 'investing' | 'financing' => {
  switch (acctType) {
    case 'Bank':
    case 'AcctRec':
    case 'AcctPay':
      return 'operating'
    case 'FixedAsset':
    case 'OthCurrAsset':
      return 'investing'
    case 'CreditCard':
    case 'LongTermLiab':
      return 'financing'
    default:
      return 'operating'
  }
}

const getIncomeStatementType = (acctType: string): 'revenue' | 'expense' | 'cost_of_goods_sold' => {
  switch (acctType) {
    case 'Income':
    case 'OtherIncome':
      return 'revenue'
    case 'COGS':
      return 'cost_of_goods_sold'
    case 'Expense':
    case 'OtherExpense':
      return 'expense'
    default:
      return 'expense'
  }
}

const getBalanceSheetType = (acctType: string): 'asset' | 'liability' | 'equity' => {
  switch (acctType) {
    case 'Bank':
    case 'AcctRec':
    case 'OthCurrAsset':
    case 'FixedAsset':
      return 'asset'
    case 'AcctPay':
    case 'CreditCard':
    case 'LongTermLiab':
      return 'liability'
    case 'Equity':
      return 'equity'
    default:
      return 'asset'
  }
}

// Add a utility function to standardize financial data types
export function standardizeFinancialType(originalType: string): string {
  const typeMap: Record<string, string> = {
    // Revenue types
    'revenue': 'revenue',
    'income': 'revenue',
    'sales': 'revenue',
    
    // Cost of Goods Sold types
    'cost_of_goods_sold': 'cost_of_goods_sold',
    'cogs': 'cost_of_goods_sold',
    'cost of sales': 'cost_of_goods_sold',
    
    // Expense types
    'expense': 'expense',
    'opex': 'expense',
    'operating expense': 'expense',
    'operating expenses': 'expense',
    'general expense': 'expense',
    'administrative expense': 'expense',
    
    // Other Income types
    'other_income': 'other_income',
    'otherIncome': 'other_income',
    'interest income': 'other_income',
    'investment income': 'other_income',
    
    // Other Expense types
    'other_expense': 'other_expense',
    'otherExpense': 'other_expense',
    'interest expense': 'other_expense',
    
    // Tax types
    'tax_expense': 'tax_expense',
    'tax': 'tax_expense',
    'income tax': 'tax_expense'
  };
  
  const lowerType = originalType.toLowerCase();
  return typeMap[lowerType] || originalType;
}

// Update the mapFinancialData function to use the standardized types
export function mapFinancialData(apiData: any[]): FinancialData {
  if (!apiData || !Array.isArray(apiData)) {
    return {
      incomeStatement: [],
      balanceSheet: [],
      cashFlow: [],
      period: { startDate: '', endDate: '', type: 'monthly' }
    };
  }
  
  // Map data to our format
  return {
    incomeStatement: apiData
      .filter(item => item.statement === 'income')
      .map(item => ({
        ...item,
        // Standardize the type for consistent filtering
        type: standardizeFinancialType(item.type)
      })),
    balanceSheet: apiData
      .filter(item => item.statement === 'balance')
      .map(item => ({
        ...item,
        type: standardizeFinancialType(item.type)
      })),
    cashFlow: apiData
      .filter(item => item.statement === 'cashflow')
      .map(item => ({
        ...item,
        type: standardizeFinancialType(item.type)
      })),
    period: {
      startDate: '',  // Will be set by the parent component
      endDate: '',    // Will be set by the parent component
      type: 'monthly' // Default to monthly view
    }
  };
}

export function getChronologicalMonths(financialData: any) {
  if (!financialData) return []

  return Object.keys(financialData)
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
      const displayMonth = monthName.charAt(0).toUpperCase() + monthName.slice(1)
      return {
        key,
        value: key,
        label: `${displayMonth} ${year}`,
        date,
        year: parseInt(year),
        month: monthIndex + 1
      }
    })
    .filter(item => item !== null)
    .sort((a, b) => a!.date.getTime() - b!.date.getTime())
}

// Get the latest available period from preloaded data
export function getLatestAvailablePeriod(financialData: any): SelectedPeriod {
  const months = getChronologicalMonths(financialData)

  if (months.length === 0) {
    // Fallback to current month - 1
    return getLatestFeasiblePeriod()
  }

  // Get the latest month
  const latestMonth = months[months.length - 1]!
  const latestQuarter = Math.ceil(latestMonth.month / 3) as 1 | 2 | 3 | 4

  return {
    viewMode: "monthly" as ViewMode,
    month: latestMonth.month.toString().padStart(2, '0'),
    year: latestMonth.year.toString(),
    endMonth: "12",
    activeQuarter: latestQuarter,
    startMonth: latestMonth.month.toString().padStart(2, '0')
  }
} 