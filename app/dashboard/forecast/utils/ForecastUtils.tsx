import { ForecastEntry, ForecastData } from '../components/ForecastTypes'
import { MAP } from '../components/ForecastConstants'
import { classifyAccountForForecasting } from './accountClassification'
import { useCallback } from 'react'

// Utility functions for forecasting

export const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

export const formatPeriodForDisplay = (period: string): string => {
  const [month, year] = period.split(' ')
  return `${month} ${year}`
}

export const parseDateString = (dateString: string) => {
  const months = [
    'january', 'february', 'march', 'april', 'may', 'june',
    'july', 'august', 'september', 'october', 'november', 'december'
  ]
  
  const parts = dateString.toLowerCase().split(' ')
  const month = parts[0]
  const year = parts[1]
  
  const monthIndex = months.indexOf(month)
  if (monthIndex === -1 || !year) {
    throw new Error(`Invalid date format: ${dateString}`)
  }
  
  return {
    month: monthIndex,
    year: parseInt(year),
    monthName: month
  }
}

export const categorizeAccount = (accountType: string, accountName: string): string => {
  const type = accountType.toLowerCase()
  const name = accountName.toLowerCase()
  
  if (type.includes('revenue') || name.includes('revenue')) return 'Revenue'
  if (type.includes('cogs') || name.includes('cost') || name.includes('cogs')) return 'COGS'
  if (type.includes('expense') || name.includes('expense')) return 'OPEX'
  if (type.includes('income') || name.includes('income')) return 'Other Income'
  if (type.includes('asset') || name.includes('asset')) return 'Assets'
  if (type.includes('liability') || name.includes('liability')) return 'Liabilities'
  if (type.includes('equity') || name.includes('equity')) return 'Equity'
  
  return 'Other'
}

export const getCategoryFromStatement = (statement: string, accountType?: string, accountName?: string): string => {
  if (!statement) return 'Unknown'
  
  const statementLower = statement.toLowerCase()
  const type = accountType?.toLowerCase() || ''
  const name = accountName?.toLowerCase() || ''
  
  if (statementLower.includes('income statement')) {
    if (type.includes('revenue') || name.includes('revenue')) return 'Revenue'
    if (type.includes('cogs') || name.includes('cost') || name.includes('cogs')) return 'COGS'
    if (type.includes('expense') || name.includes('expense')) return 'OPEX'
    if (type.includes('income') || name.includes('income')) return 'Other Income'
    return 'Other'
  }
  
  if (statementLower.includes('balance sheet')) {
    if (type.includes('asset') || name.includes('asset')) return 'Assets'
    if (type.includes('liability') || name.includes('liability')) return 'Liabilities'
    if (type.includes('equity') || name.includes('equity')) return 'Equity'
    return 'Other'
  }
  
  return 'Unknown'
}



export const getStatementFromCategory = (category: string): string => {
  // Income Statement categories
  if (category === 'Revenue' || category === 'Cost of Goods Sold' || 
      category === 'Operating Expenses' || category === 'Other Income' || 
      category === 'Other Expenses' || category === 'Tax Expenses') {
    return 'Income Statement';
  }
  
  // Balance Sheet categories
  if (category === 'Cash & Cash Equivalents' || category === 'Accounts Receivable' || 
      category === 'Inventory' || category === 'Other Current Assets' || 
      category === 'Fixed Assets' || category === 'Accounts Payable' || 
      category === 'Credit Cards' || category === 'Short Term Debt' || 
      category === 'Other Current Liabilities' || category === 'Long Term Debt' || 
      category === 'Equity' || category === 'Assets' || category === 'Liabilities') {
    return 'Balance Sheet';
  }
  
  // Default based on account type patterns
  if (category.toLowerCase().includes('revenue') || category.toLowerCase().includes('income') || 
      category.toLowerCase().includes('expense') || category.toLowerCase().includes('cogs')) {
    return 'Income Statement';
  }
  
  // Default to Balance Sheet for everything else
  return 'Balance Sheet';
};

export const getClassCodeFromAccountType = (accountType: string): string => {
  if (!accountType) return ''
  
  const type = accountType.toLowerCase()
  if (type.includes('revenue')) return 'REV'
  if (type.includes('cogs') || type.includes('cost')) return 'COGS'
  if (type.includes('expense')) return 'EXP'
  if (type.includes('asset')) return 'ASSET'
  if (type.includes('liability')) return 'LIAB'
  if (type.includes('equity')) return 'EQUITY'
  
  return ''
}

export const getNormalBalanceFromAccountType = (accountType: string): string => {
  if (!accountType) return ''
  
  const type = accountType.toLowerCase()
  if (type.includes('revenue')) return 'Credit'
  if (type.includes('cogs') || type.includes('cost') || type.includes('expense')) return 'Debit'
  if (type.includes('asset')) return 'Debit'
  if (type.includes('liability') || type.includes('equity')) return 'Credit'
  
  return ''
}

export const isAccountPeriodHistorical = (
  accountName: string, 
  accountType: string, 
  period: string,
  allFinancialData: Record<string, any[]>,
  historicalPeriods: string[]
): boolean => {
  // First check if the specific account/period has is_historical field
  const periodData = allFinancialData[period]
  if (Array.isArray(periodData)) {
    const accountData = periodData.find(item => 
      item.account_name === accountName && item.account_type === accountType
    )
    if (accountData && accountData.hasOwnProperty('is_historical')) {
      return accountData.is_historical === true
    }
  }
  
  // Fallback to period-based check
  return historicalPeriods.includes(period)
}

export const calculateNetIncomeForPeriod = (period: string, entries: any[]): number => {
  const revenue = entries
    .filter(entry => entry.category === 'Revenue')
    .reduce((sum, entry) => sum + (entry.historical[period] || entry.forecasted[period] || 0), 0)
  
  const cogs = entries
    .filter(entry => entry.category === 'COGS')
    .reduce((sum, entry) => sum + (entry.historical[period] || entry.forecasted[period] || 0), 0)
  
  const expenses = entries
    .filter(entry => entry.category === 'OPEX')
    .reduce((sum, entry) => sum + (entry.historical[period] || entry.forecasted[period] || 0), 0)
  
  const otherIncome = entries
    .filter(entry => entry.category === 'Other Income')
    .reduce((sum, entry) => sum + (entry.historical[period] || entry.forecasted[period] || 0), 0)
  
  return revenue - cogs - expenses + otherIncome
}

export const calculateRetainedEarningsForPeriod = (
  period: string, 
  entries: any[], 
  allPeriods: Set<string>
): number => {
  let retainedEarnings = 0
  
  // Get all periods up to current period
  const periodsUpToCurrent = Array.from(allPeriods)
    .sort()
    .filter(p => p <= period)
  
  // Calculate cumulative net income
  periodsUpToCurrent.forEach(p => {
    retainedEarnings += calculateNetIncomeForPeriod(p, entries)
  })
  
  return retainedEarnings
}

export const extractAccountNumber = (accountName?: string | null): number | null => {
  if (!accountName) return null
  const match = String(accountName).match(/\d+/)
  return match ? parseInt(match[0]) : null
}

export const generateChartData = (
  accountName: string, 
  accountType: string,
  allPeriods: string[],
  forecastData: ForecastData
): Array<{ period: string; value: number; isHistorical: boolean }> => {
  if (!accountName || !accountType || !allPeriods || !forecastData) {
    console.warn('⚠️ Missing required parameters for generateChartData')
    return []
  }

  const entry = forecastData.entries.find(e => 
    e.accountName === accountName && e.accountType === accountType
  )
  
  if (!entry) {
    console.warn(`⚠️ No entry found for ${accountName} (${accountType})`)
    return []
  }

  return allPeriods.map(period => {
    const historicalValue = entry.historical[period] || 0
    const forecastedValue = entry.forecasted[period] || 0
    const value = historicalValue || forecastedValue
    const isHistorical = historicalValue > 0
    
    return {
      period: formatPeriodForDisplay(period),
      value,
      isHistorical
    }
  }).filter(item => item.value > 0) // Only include periods with data
}

export const logAccountDataFlow = (
  targetAccountName: string, 
  targetAccountType: string,
  allFinancialData: Record<string, any[]>,
  forecastData: ForecastData,
  historicalPeriods: string[]
) => {
  console.log(`\n🔍 ===== ACCOUNT DATA FLOW ANALYSIS: ${targetAccountName} (${targetAccountType}) =====`)
  
  // Check in allFinancialData
  const allFinancialDataEntries: any[] = []
  Object.entries(allFinancialData).forEach(([period, periodData]) => {
    if (Array.isArray(periodData)) {
      const accountData = periodData.find(item => 
        item.account_name === targetAccountName && item.account_type === targetAccountType
      )
      if (accountData) {
        allFinancialDataEntries.push({
          period,
          value: accountData.value,
          is_historical: accountData.is_historical,
          raw: accountData
        })
      }
    }
  })
  
  console.log('📊 All Financial Data Entries:', allFinancialDataEntries)
  
  // Check in forecastData
  const forecastEntry = forecastData.entries.find(entry => 
    entry.accountName === targetAccountName && entry.accountType === targetAccountType
  )
  
  if (forecastEntry) {
    console.log('📊 Forecast Data Entry:', {
      accountName: forecastEntry.accountName,
      accountType: forecastEntry.accountType,
      historical: forecastEntry.historical,
      forecasted: forecastEntry.forecasted,
      historicalPeriods: Object.keys(forecastEntry.historical),
      forecastedPeriods: Object.keys(forecastEntry.forecasted)
    })
  } else {
    console.log('❌ No forecast entry found')
  }
  
  console.log('📊 Historical Periods Array:', historicalPeriods)
} 




// const reinitializeForecastData = useCallback(() => {
//   if (Object.keys(allFinancialData).length === 0) return;

//   // Don't initialize if we're loading from saved forecast data
//   if (isLoadingFromSavedForecast) {
//     console.log('🚫 Skipping forecast initialization - loading from saved forecast data');
//     return;
//   }
  
//   const entries: ForecastEntry[] = []
//   // Use the correct period format that matches historical data
//   const { forecastPeriods: futurePeriods, historicalPeriods, allPeriods } = getDataPeriods()
//   const periods = futurePeriods
  

//   // Get all unique accounts from historical data with proper classification
//   const accountMap = new Map<string, {
//     accountName: string
//     accountType: string
//     category: string
//     values: Record<string, number>
//     classCode: string
//     normalBalance: string
//   }>()
  
//   // Track data processing statistics
//   let totalItems = 0;
//   let incomeStatementItems = 0;
//   let balanceSheetItems = 0;
//   let includedItems = 0;
//   let excludedItems = 0;
  
//   Object.entries(allFinancialData).forEach(([period, data]) => {
//     if (Array.isArray(data)) {

//       data.forEach((item: any) => {
//         totalItems++;
//         const accountName = item.account_name || item.accountsearchdisplaynamecopy || 'Unknown Account'
//         const accountType = item.account_type || 'Other'
//         const rawBalance = parseFloat(item.balance) || 0
//         const statement = item.statement || 'Unknown'
        
//         // Track statement types
//         if (statement === 'Income Statement') incomeStatementItems++;
//         if (statement === 'Balance Sheet') balanceSheetItems++;
        
//         // Load all relevant data - we need both Income Statement and Balance Sheet data for calculations
//         let includeInTab = true
        
//         if (includeInTab) {
//           includedItems++;
//         } else {
//           excludedItems++;
//           console.log(`Excluded item: ${accountName} (${accountType}) - Statement: ${statement}`);
//         }
        
//         if (!includeInTab) {
//           return
//         }
                  
//         // Apply generic classification system
//         const classification = classifyAccountForForecasting(accountName, accountType)
        
//         // Calculate signed value based on normal balance (same as financials)
//         let signedValue = rawBalance
//         if (classification && item.statement === 'Income Statement') {
//           // Only apply sign corrections to Income Statement accounts
//           signedValue = classification.normalBalance === 'Credit' ? -rawBalance : rawBalance
//         }
//         // Balance Sheet accounts keep their raw balance values (exactly like original balance-sheet-table.tsx)

//         const category = categorizeAccount(accountType, accountName)
//         const key = `${accountName}-${accountType}`
        
//         if (!accountMap.has(key)) {
//           accountMap.set(key, {
//           accountName,
//           accountType,
//           category,
//           values: {},
//           classCode: classification.classCode || 'OTHER',
//           normalBalance: classification.normalBalance || 'Debit'
//         })
//         }
        
//         // Keep period in original format (march-2024) for consistency
//         accountMap.get(key)!.values[period] = signedValue
//       })
//     }
//   })
  
//   // Terminal logging for processing statistics
//   if (accountMap.size === 0) {
//     console.log(`🚨 CRITICAL ERROR [${activeTab?.toUpperCase()}]: No accounts in accountMap! Forecasting will fail completely.`);
//     return;
//   }

//   console.log("accountMap",accountMap)
  
//   // Convert to forecast entries, collect by category for processing
//   const entriesByCategory: Record<string, any[]> = {}
  
//   accountMap.forEach((account) => {
//     if (!entriesByCategory[account.category]) {
//       entriesByCategory[account.category] = []
//     }
    
//     // Generate default forecasts using two-tier revenue-driven approach
//     // Sort historical values chronologically to get the actual last value
//     const historicalEntries = Object.entries(account.values).sort((a, b) => {
//       const [monthA, yearA] = a[0].split('-')
//       const [monthB, yearB] = b[0].split('-')
//       const monthNames = ['january', 'february', 'march', 'april', 'may', 'june',
//                          'july', 'august', 'september', 'october', 'november', 'december']
//       const indexA = monthNames.indexOf(monthA.toLowerCase())
//       const indexB = monthNames.indexOf(monthB.toLowerCase())
      
//       if (yearA !== yearB) {
//         return parseInt(yearA) - parseInt(yearB)
//       }
//       return indexA - indexB
//     })
    
//     const historicalValues = historicalEntries.map(([_, value]) => value)
//     const lastValue = historicalValues.length > 0 ? historicalValues[historicalValues.length - 1] : 0
    
//     // Store account for later processing (we need to process revenue accounts first)
//     const accountData = {
//       account,
//       historicalEntries,
//       historicalValues,
//       lastValue,
//       periods
//     }
    
//     // We'll generate forecasts after collecting all accounts
//     entriesByCategory[account.category].push(accountData)
//   })


//   console.log("entriesByCategory",entriesByCategory)
  
//   // Now apply two-tier revenue-driven forecasting
//   const finalEntries: ForecastEntry[] = []
  
//   // Step 1: Calculate historical ratios
//   const totalRevenueByPeriod: Record<string, number> = {}
//   const totalCogsByPeriod: Record<string, number> = {}
  
//   // Calculate historical ratios from all collected data
//   Object.values(allFinancialData).forEach((periodData: any) => {
//     if (Array.isArray(periodData)) {
//       let periodRevenue = 0
//       let periodCogs = 0
      
//       periodData.forEach((item: any) => {
//         const balance = Math.abs(parseFloat(item.balance) || 0)
//         const accountType = item.account_type?.toLowerCase() || ''
//         const accountName = item.account_name?.toLowerCase() || ''
        
//         if (accountType === 'income' && (accountName.includes('revenue') || accountName.includes('sales'))) {
//           periodRevenue += balance
//         } else if (accountType === 'cogs' || accountName.includes('cost of goods') || accountName.includes('3rd party')) {
//           periodCogs += balance
//         }
//       })
      
//       // Store period totals for ratio calculation
//       const periodKey = Object.keys(allFinancialData).find(key => allFinancialData[key] === periodData)
//       console.log("periodKey",periodKey)
//       if (periodKey) {
//         totalRevenueByPeriod[periodKey] = periodRevenue
//         totalCogsByPeriod[periodKey] = periodCogs
//       }
//     }
//   })
  
//   // Calculate average COGS to Revenue ratio
//   const validPeriods = Object.keys(totalRevenueByPeriod).filter(period => 
//     totalRevenueByPeriod[period] > 0 && totalCogsByPeriod[period] > 0
//   )
//   const avgCogsRatio = validPeriods.length > 0 
//     ? validPeriods.reduce((sum, period) => sum + (totalCogsByPeriod[period] / totalRevenueByPeriod[period]), 0) / validPeriods.length
//     : 0.42 // Default 42%

  
//   // Step 2: First, forecast Revenue accounts (Tier 1)
//   const forecastedRevenueByPeriod: Record<string, number> = {}
  
//   Object.entries(entriesByCategory).forEach(([category, accountDataList]) => {
//     accountDataList.forEach((accountData: any) => {
//       const { account, lastValue, periods } = accountData
//       const classification = classifyAccountForForecasting(account.accountName, account.accountType)
      
//       if (classification.forecastingCategory === 'revenue-driver') {
//         // Apply default growth rate to revenue accounts
//         const defaultForecasted: Record<string, number> = {}
//         periods.forEach((period: string, index: number) => {
//           const forecastValue = lastValue * Math.pow(1 + classification.defaultGrowthRate, index + 1)
//           defaultForecasted[period] = forecastValue
          
//           // Accumulate total forecasted revenue
//           forecastedRevenueByPeriod[period] = (forecastedRevenueByPeriod[period] || 0) + forecastValue
//         })
        
//         finalEntries.push({
//           accountName: account.accountName,
//           accountType: account.accountType,
//           category: account.category,
//           historical: account.values,
//           forecasted: defaultForecasted,
//           forecastMethod: 'growth',
//           classCode: account.classCode,
//           normalBalance: account.normalBalance
//         })
//       }
//     })
//   })
  
//   // Step 3: Forecast dependent accounts (Tier 2)
//   Object.entries(entriesByCategory).forEach(([category, accountDataList]) => {
//     accountDataList.forEach((accountData: any) => {
//       const { account, lastValue, periods } = accountData
//       const classification = classifyAccountForForecasting(account.accountName, account.accountType)
      
//       if (classification.forecastingCategory !== 'revenue-driver') {
//         let defaultForecasted: Record<string, number> = {}
        
//         if (classification.forecastingCategory === 'revenue-dependent') {
//           // Revenue-dependent accounts: Use growth rate approach for individual accounts
//           if (classification.ratioType === 'cogs-to-revenue') {
//             // Use growth rate approach instead of revenue ratio for individual COGS accounts
//             periods.forEach((period: string, index: number) => {
//               const forecastValue = lastValue * Math.pow(1 + classification.defaultGrowthRate, index + 1)
//               defaultForecasted[period] = forecastValue
//             })
    
//           } else if (classification.ratioType === 'ar-to-revenue') {
//             // Accounts Receivable: Use growth rate approach instead of revenue ratio
//             periods.forEach((period: string, index: number) => {
//               const forecastValue = lastValue * Math.pow(1 + classification.defaultGrowthRate, index + 1)
//               defaultForecasted[period] = forecastValue
//             })
//           } else if (classification.ratioType === 'ap-to-cogs') {
//             // Accounts Payable: Use A/P to COGS ratio  
//             periods.forEach((period: string) => {
//               const forecastedRevenue = forecastedRevenueByPeriod[period] || 0
//               const forecastedCogs = forecastedRevenue * avgCogsRatio
//               defaultForecasted[period] = forecastedCogs * 0.12 // Default 12% A/P to COGS
//             })
//           } else if (classification.ratioType === 'inventory-to-cogs') {
//             // Inventory: Use more realistic approach - maintain historical levels with gradual adjustment
//             periods.forEach((period: string, index: number) => {
//               const forecastedRevenue = forecastedRevenueByPeriod[period] || 0
//               const forecastedCogs = forecastedRevenue * avgCogsRatio
              
//               // Calculate target inventory based on COGS ratio
//               const targetInventory = forecastedCogs * 0.25 // 25% of COGS
              
//               // Use gradual adjustment: start with historical level and gradually move toward target
//               const adjustmentFactor = Math.min(0.1 * (index + 1), 1.0) // Max 10% adjustment per period
//               const adjustedInventory = lastValue + (targetInventory - lastValue) * adjustmentFactor
              
//               // Safeguard: Don't let inventory drop below 50% of historical level
//               const minimumInventory = lastValue * 0.5
//               const finalInventory = Math.max(adjustedInventory, minimumInventory)
              
//               defaultForecasted[period] = finalInventory
//             })
           
//           } else if (classification.ratioType === 'oca-to-revenue') {
//             // Other Current Assets: Use OCA to Revenue ratio
//             periods.forEach((period: string) => {
//               const forecastedRevenue = forecastedRevenueByPeriod[period] || 0
//               defaultForecasted[period] = forecastedRevenue * 0.08 // Default 8% OCA to Revenue
//             })
           
//           } else if (classification.ratioType === 'cc-to-revenue') {
//             // Credit Cards: Use CC to Revenue ratio
//             periods.forEach((period: string) => {
//               const forecastedRevenue = forecastedRevenueByPeriod[period] || 0
//               defaultForecasted[period] = forecastedRevenue * 0.03 // Default 3% CC to Revenue
//             })
           
//           } else if (classification.ratioType === 'ocl-to-revenue') {
//             // Other Current Liabilities: Use OCL to Revenue ratio
//             periods.forEach((period: string) => {
//               const forecastedRevenue = forecastedRevenueByPeriod[period] || 0
//               defaultForecasted[period] = forecastedRevenue * 0.05 // Default 5% OCL to Revenue
//             })
           
//           } else {
//             // Fallback for other revenue-dependent accounts
//             periods.forEach((period: string, index: number) => {
//               const forecastValue = lastValue * Math.pow(1 + classification.defaultGrowthRate, index + 1)
//               defaultForecasted[period] = forecastValue
//             })
          
//           }
//         } else {
//           // Fixed cost accounts: Use classification-specific growth rate
//           periods.forEach((period: string, index: number) => {
//             const forecastValue = lastValue * Math.pow(1 + classification.defaultGrowthRate, index + 1)
//             defaultForecasted[period] = forecastValue
//           })
         
//         }
        
//         finalEntries.push({
//           accountName: account.accountName,
//           accountType: account.accountType,
//           category: account.category,
//           historical: account.values,
//           forecasted: defaultForecasted,
//           forecastMethod: classification.forecastingCategory === 'revenue-dependent' ? 'revenue-driven' : 'growth',
//           classCode: account.classCode,
//           normalBalance: account.normalBalance
//         })
//       }
//     })
//   })
  
//   // Step 4: Balance Sheet Balancing (Real-world feature)
//   // Ensure Assets = Liabilities + Equity by adjusting Cash as a plug
  
//   periods.forEach((period: string) => {
//     let totalAssets = 0
//     let totalLiabilities = 0 
//     let totalEquity = 0
//     let cashAccountIndex = -1
    
//     // Calculate totals for each balance sheet section
//     finalEntries.forEach((entry, index) => {
//       const classification = classifyAccountForForecasting(entry.accountName, entry.accountType)
//       const forecastValue = entry.forecasted[period] || 0
      
//       if (classification.forecastingCategory === 'balance-sheet' || 
//           classification.forecastingCategory === 'revenue-dependent' ||
//           (classification.forecastingCategory === 'fixed-cost' && entry.category.includes('Asset'))) {
        
//         const category = getCategoryFromClassification(classification)
        
//         if (category === 'Assets' || category.includes('Asset')) {
//           totalAssets += forecastValue
//           // Track cash account for balancing
//           if (classification.classCode === 'CASH') {
//             cashAccountIndex = index
//           }
//         } else if (category === 'Liabilities' || category.includes('Liab')) {
//           totalLiabilities += forecastValue
//         } else if (category === 'Equity') {
//           totalEquity += forecastValue
//         }
//       }
//     })
    
//     // Calculate imbalance
//     const liabilitiesAndEquity = totalLiabilities + totalEquity
//     const imbalance = totalAssets - liabilitiesAndEquity
    
//     // Adjust Cash to balance the sheet - but only use parent cash accounts, not child accounts
//     if (cashAccountIndex !== -1 && Math.abs(imbalance) > 1) {
//       const cashAccount = finalEntries[cashAccountIndex]
//       const currentCash = cashAccount.forecasted[period] || 0
      
//       // Only use this account for balancing if it's a parent account (not a child)
//       // Check if this account name suggests it's a parent account (no "Sub" in name)
//       const isParentCashAccount = !cashAccount.accountName.toLowerCase().includes('sub') && 
//                                  !cashAccount.accountName.toLowerCase().includes('child') &&
//                                  !cashAccount.accountName.toLowerCase().includes('-')
      
//       if (isParentCashAccount) {
//         const adjustedCash = currentCash - imbalance
//         finalEntries[cashAccountIndex].forecasted[period] = adjustedCash
//       } else {
//       }
//     }
//   })
  
//   // Sort finalEntries for proper display order
//   const categoryOrder = {
//     'Revenue': 1,
//     'Cost of Goods Sold': 2, 
//     'Operating Expenses': 3,
//     'Other Income': 4,
//     'Other Expenses': 5,
//     'Tax Expenses': 6,
//     // Balance sheet categories
//     'Cash & Cash Equivalents': 10,
//     'Accounts Receivable': 11,
//     'Inventory': 12,
//     'Other Current Assets': 13,
//     'Fixed Assets': 14,
//     'Accounts Payable': 20,
//     'Credit Cards': 21,
//     'Short Term Debt': 22,
//     'Other Current Liabilities': 23,
//     'Long Term Debt': 24,
//     'Equity': 30,
//     'Other': 99
//   }
  
//   const sortedEntries = finalEntries.sort((a, b) => {
//     const categoryOrderA = categoryOrder[a.category as keyof typeof categoryOrder] || 99
//     const categoryOrderB = categoryOrder[b.category as keyof typeof categoryOrder] || 99
    
//     if (categoryOrderA !== categoryOrderB) {
//       return categoryOrderA - categoryOrderB
//     }
    
//     return a.accountName.localeCompare(b.accountName)
//   })

//   // Show sample of each account type
//   const revenueAccounts = sortedEntries.filter(e => e.category === 'Revenue');
//   const revenueDrivenAccounts = sortedEntries.filter(e => e.forecastMethod === 'revenue-driven');
//   const balanceSheetAccounts = sortedEntries.filter(e => ['Cash & Cash Equivalents', 'Accounts Receivable', 'Inventory'].includes(e.category));
  
//   if (revenueAccounts.length > 0) {
//   }
  
//   if (revenueDrivenAccounts.length > 0) {
//   }
  
//   if (balanceSheetAccounts.length > 0) {
//   }
  
//   console.log(`\n✅ ===== FORECAST INITIALIZATION COMPLETE [${activeTab?.toUpperCase()}] =====\n`);
  
//   setForecastData({ entries: sortedEntries, forecastPeriods: periods })
// }, [allFinancialData, activeTab, isLoadingFromSavedForecast])

// function setForecastData(arg0: { entries: ForecastEntry[]; forecastPeriods: any }) {
//   throw new Error('Function not implemented.')
// }
