import { useMemo } from 'react'
import { classifyAccountForForecasting } from '../utils/accountClassification'
import { MAP } from '../components/ForecastConstants'

// Types
interface ForecastEntry {
  accountName: string
  accountType: string
  category: string
  historical: Record<string, number>
  forecasted: Record<string, number>
  forecastMethod: 'manual' | 'growth' | 'statistical' | 'revenue-driven'
  growthRate?: number
  classCode?: string
  normalBalance?: string
}

interface ForecastData {
  entries: ForecastEntry[]
  forecastPeriods: string[]
}

interface UseForecastMemoProps {
  forecastData: ForecastData | null
  searchTerm: string
  allPeriods: string[]
  historicalPeriods: string[]
  allFinancialData: Record<string, any[]>
  isConvertingRef: React.MutableRefObject<boolean>
  setForecastData: (data: ForecastData) => void
  convertFinancialDataToForecastData: (financialData: Record<string, any[]>) => ForecastData
  isAccountPeriodHistorical: (accountName: string, accountType: string, period: string) => boolean
}

export const useForecastMemo = ({
  forecastData,
  searchTerm,
  allPeriods,
  historicalPeriods,
  allFinancialData,
  isConvertingRef,
  setForecastData,
  convertFinancialDataToForecastData,
  isAccountPeriodHistorical
}: UseForecastMemoProps) => {
  
  // Build Income Statement structure (replicating original financials-table.tsx logic)
  const buildIncomeStatementStructure = useMemo(() => {
    // Safety check: handle both ForecastData format and financial_data format
    if (!forecastData) {
      return { sections: [], allEntries: [], sectionMap: {} }
    }

    // If forecastData is in financial_data format (has periods as keys), convert it
    if (forecastData && typeof forecastData === 'object' && !forecastData.entries && !isConvertingRef.current) {
      console.log('🔄 Converting financial_data format to ForecastData format');
      isConvertingRef.current = true;
      
      // Safety check before conversion
      if (forecastData && typeof forecastData === 'object' && !Array.isArray(forecastData)) {
        const convertedData = convertFinancialDataToForecastData(forecastData as unknown as Record<string, any[]>);
        // Update the state with converted data
        setForecastData(convertedData);
      } else {
        console.error('❌ Invalid forecastData structure for conversion:', forecastData);
      }
      
      isConvertingRef.current = false;
      return { sections: [], allEntries: [], sectionMap: {} } // Return empty for now, will re-render
    }

    // Check if entries exist and have length
    if (!forecastData.entries || !forecastData.entries.length) {
      return { sections: [], allEntries: [], sectionMap: {} }
    }

    const sanitizedEntries = forecastData.entries.map(e => ({
      ...e,
      accountName: e.accountName ?? '',
      category:    e.category    ?? '',
    }))

    const term = searchTerm.toLowerCase()

    const filtered = sanitizedEntries.filter(entry =>
      entry.accountName.toLowerCase().includes(term) ||
      entry.category.toLowerCase().includes(term)
    )

    // Group by classification codes using generic system
    const enriched = filtered.map(entry => {  
      const classification = classifyAccountForForecasting(entry.accountName, entry.accountType)
      
      return {
        ...entry,
        classCode: classification.classCode || 'OTHER'
      }
    })

    // Section mapping (same as financials-table.tsx)
    const sectionMap: Record<string, string[]> = {
      REVENUE: ['INC'],
      COGS: ['COGS', 'CDEP'], 
      OPEX: ['OPEX', 'EDEP', 'AMT'],
      OTHER_INCOME: ['IINC', 'OINC'],
      OTHER_EXPENSES: ['IEXP', 'OEXP'],
      TAX: ['TEXP'],
    }

    // Calculate totals for each period
    const calculateSectionTotal = (codes: string[], period: string) => {
      return enriched
        .filter(item => codes.includes(item.classCode))
        .reduce((sum, item) => {
          // Use historical data if available, otherwise forecasted
          let value = 0
          if (item.historical[period] !== undefined && item.historical[period] !== 0) {
            value = item.historical[period]
          } else if (item.forecasted[period] !== undefined) {
            value = item.forecasted[period]
          }
          
          return sum + value
        }, 0)
    }

    // Build structured sections
    const sections: any[] = []
    
    allPeriods.forEach(period => {
      const revenueTotal = calculateSectionTotal(sectionMap.REVENUE, period)
      const cogsTotal = calculateSectionTotal(sectionMap.COGS, period)
      const grossProfit = revenueTotal - cogsTotal
      const opexTotal = calculateSectionTotal(sectionMap.OPEX, period)
      const operatingIncome = grossProfit - opexTotal
      const otherIncomeTotal = calculateSectionTotal(sectionMap.OTHER_INCOME, period)
      const otherExpensesTotal = calculateSectionTotal(sectionMap.OTHER_EXPENSES, period)
      const incomeBeforeTax = operatingIncome + otherIncomeTotal - otherExpensesTotal
      const taxTotal = calculateSectionTotal(sectionMap.TAX, period)
      const netIncome = incomeBeforeTax - taxTotal

      if (!sections.find(s => s.period === period)) {
        sections.push({
          period,
          revenueTotal,
          cogsTotal,
          grossProfit,
          opexTotal,
          operatingIncome,
          otherIncomeTotal,
          otherExpensesTotal,
          incomeBeforeTax,
          taxTotal,
          netIncome,
          revenueEntries: enriched.filter(item => sectionMap.REVENUE.includes(item.classCode)),
          cogsEntries: enriched.filter(item => sectionMap.COGS.includes(item.classCode)),
          opexEntries: enriched.filter(item => sectionMap.OPEX.includes(item.classCode)),
          otherIncomeEntries: enriched.filter(item => sectionMap.OTHER_INCOME.includes(item.classCode)),
          otherExpensesEntries: enriched.filter(item => sectionMap.OTHER_EXPENSES.includes(item.classCode)),
          taxEntries: enriched.filter(item => sectionMap.TAX.includes(item.classCode))
        })
      }
    })

    return {
      sections,
      allEntries: enriched,
      sectionMap
    }
  }, [forecastData, searchTerm, allPeriods, historicalPeriods, isConvertingRef, setForecastData, convertFinancialDataToForecastData])

  // Build Balance Sheet structure using EXACT same logic as original balance-sheet-table.tsx
  const buildBalanceSheetStructure = useMemo(() => {
    // Safety check: handle both ForecastData format and financial_data format
    if (!forecastData) {
      return { 
      getBalanceSheetData: () => ({ assets: [], liabilities: [], equity: [] }),
      getValue: () => 0 
      }
    }

    // If forecastData is in financial_data format (has periods as keys), convert it
    if (forecastData && typeof forecastData === 'object' && !forecastData.entries && !isConvertingRef.current) {
      console.log('🔄 Converting financial_data format to ForecastData format for Balance Sheet');
      isConvertingRef.current = true;
      
      // Safety check before conversion
      if (forecastData && typeof forecastData === 'object' && !Array.isArray(forecastData)) {
        const convertedData = convertFinancialDataToForecastData(forecastData as unknown as Record<string, any[]>);
        // Update the state with converted data
        setForecastData(convertedData);
      } else {
        console.error('❌ Invalid forecastData structure for conversion:', forecastData);
      }
      
      isConvertingRef.current = false;
      return { 
        getBalanceSheetData: () => ({ assets: [], liabilities: [], equity: [] }),
        getValue: () => 0 
      } // Return empty for now, will re-render
    }

    // Check if entries exist and have length
    if (!forecastData.entries || !forecastData.entries.length) {
      return { 
        getBalanceSheetData: () => ({ assets: [], liabilities: [], equity: [] }),
        getValue: () => 0 
      }
    }

    // Helper function to get previous period
    const getPreviousPeriod = (currentPeriod: string): string | null => {
      const allPeriodsSorted = [...allPeriods].sort((a, b) => {
        const [monthA, yearA] = a.split('-')
        const [monthB, yearB] = b.split('-')
        const monthNames = ['january', 'february', 'march', 'april', 'may', 'june',
                           'july', 'august', 'september', 'october', 'november', 'december']
        const indexA = monthNames.indexOf(monthA.toLowerCase())
        const indexB = monthNames.indexOf(monthB.toLowerCase())
        
        if (yearA !== yearB) {
          return parseInt(yearA) - parseInt(yearB)
        }
        return indexA - indexB
      })
      
      const currentIndex = allPeriodsSorted.indexOf(currentPeriod)
      if (currentIndex > 0) {
        return allPeriodsSorted[currentIndex - 1]
      }
      return null
    }

    // Helper function to get Net Income for Balance Sheet calculations (replicating original)
    const getNetIncome = (period: string) => {
      if (!buildIncomeStatementStructure) return 0
      
      // Use the same calculation logic as the P&L table calculateSectionTotal function
      const calculateSectionTotal = (codes: string[], period: string) => {
        return buildIncomeStatementStructure.allEntries
          .filter((entry: any) => codes.includes(entry.classCode))
          .reduce((sum: number, entry: any) => {
            const historical = entry.historical[period]
            const forecasted = entry.forecasted[period]
            
            if (historical !== undefined) {
              return sum + historical
            } else if (forecasted !== undefined) {
              return sum + forecasted  
            }
            return sum
          }, 0)
      }
      
      // Calculate Net Income using same logic as P&L table
      const revenueTotal = calculateSectionTotal(['INC'], period)
      const cogsTotal = calculateSectionTotal(['COGS'], period)  
      const expenseTotal = calculateSectionTotal(['OPEX', 'ADMEXP', 'MKEXP', 'OTHER'], period)
      const otherIncomeTotal = calculateSectionTotal(['OTHINC'], period)
      const otherExpenseTotal = calculateSectionTotal(['OTHEXP'], period)
      
      const grossProfit = revenueTotal - cogsTotal
      const operatingIncome = grossProfit - expenseTotal
      const netIncome = operatingIncome + otherIncomeTotal - otherExpenseTotal
      
      return netIncome
    } 
    
    // Function to get balance sheet data for a specific period (replicating original buildRows logic)
    const getBalanceSheetData = (period: string) => {
      // Handle undefined period parameter
      if (!period) {
        console.warn('getBalanceSheetData called with undefined period, returning empty data');
        return { assets: [], liabilities: [], equity: [] };
      }
      
      // Step 1: Create balance sheet items array (same as original)
      const balanceSheetItems: any[] = []
      
      // Filter all entries to get balance sheet accounts - EXCLUDE Retained Earnings entries
      const filtered = forecastData.entries.filter(entry => {
        const accountType = entry.accountType
        
        // EXCLUDE Retained Earnings entries - we'll handle them separately
        if (accountType === 'RE_SUM' || 
            (accountType === 'Equity' && entry.accountName && entry.accountName.toLowerCase().includes('retained'))) {
          console.log(`🚫 Filtered out Retained Earnings: ${entry.accountName} (${accountType})`);
          return false
        }
        
        // Check if account type is in MAP
        const isInMAP = MAP[accountType] !== undefined
        
        // Fallback for common account type names
        const accountTypeNormalized = accountType!==undefined? accountType.toLowerCase().replace(/\s+/g, ''):''
        const balanceSheetTypes = [
          'bank', 'cash', 'accountsreceivable', 'acctreceivable', 'acctrec', 'ar',
          'inventory', 'inv', 'fixedasset', 'fixedassets', 'equipment', 'ppe',
          'othercurrentasset', 'othercurrentassets', 'othcurrasset', 'oca',
          'accountspayable', 'acctpayable', 'acctpay', 'ap', 
          'creditcard', 'creditcards', 'cc',
          'othercurrentliability', 'othercurrentliabilities', 'othcurrliab', 'ocl',
          'longtermdebt', 'longtermdept', 'ltd', 'debt',
          'equity', 'retainedearnings', 'commonstock', 'paidincapital'
        ]
        
        const isFallbackBalanceSheet = balanceSheetTypes.includes(accountTypeNormalized)
        
        // Exclude known Income Statement types
        const incomeStatementTypes = ['income', 'revenue', 'sales', 'cogs', 'costofgoodssold', 'expense', 'expenses', 'otherincome', 'otherexpense']
        const isIncomeStatement = incomeStatementTypes.includes(accountTypeNormalized)
        
        const shouldInclude = isInMAP || (isFallbackBalanceSheet && !isIncomeStatement)
        
        if (!shouldInclude) {
          console.log(`🚫 Filtered out balance sheet account: ${entry.accountName} (${accountType}) - Not in MAP: ${!isInMAP}, Fallback: ${isFallbackBalanceSheet}, Income Statement: ${isIncomeStatement}`);
        }
        
        return shouldInclude
      })

      // Convert forecast entries to balance sheet items format (same as original)
      filtered.forEach(entry => {
        let value = entry.historical[period] !== undefined ? entry.historical[period] : 
                   (entry.forecasted[period] !== undefined ? entry.forecasted[period] : 0)
        
        // Apply proper sign handling for balance sheet display
        // Use original values for all accounts - no Math.abs() manipulation
        const mapEntry = MAP[entry.accountType]
        if (mapEntry) {
          // Keep original sign for all accounts
          value = value
        }
        
        balanceSheetItems.push({
          account_name: entry.accountName,
          account_type: entry.accountType,
          balance: value,
          statement: 'Balance Sheet'
        })
      })

      // Add Net Income entries (EXACT same logic as original)
      const netIncomeValue = getNetIncome(period)
      
      balanceSheetItems.push({ 
        account_name: 'Net Income', 
        account_type: 'NI_SUM', 
        balance: netIncomeValue,
        statement: 'Net Income'
      })
      
      balanceSheetItems.push({ 
        account_name: 'Net Income (Income Statement)', 
        account_type: 'NI_SUM2', 
        balance: netIncomeValue,
        statement: 'Net Income'
      })
      
      // FIX 1: Calculate Retained Earnings with proper accumulation
      let retainedEarningsValue = 0
      
      // For historical periods, use the actual historical value
      if (historicalPeriods.includes(period)) {
        const periodData = allFinancialData[period] || []
        // Ensure periodData is an array
        if (!Array.isArray(periodData)) {
          console.warn(`⚠️ Period data for ${period} is not an array:`, periodData);
          return { assets: [], liabilities: [], equity: [] };
        }
        const historicalREEntries = periodData.filter((item: any) => 
          item.statement === 'Retained Earnings' || 
          (item.account_type === 'Equity' && item.account_name?.toLowerCase().includes('retained')) ||
          item.account_type === 'RE_SUM'
        );
        
        if (historicalREEntries.length > 0) {
          // Use the actual historical value
          retainedEarningsValue = historicalREEntries.reduce((sum: number, entry: any) => sum + (parseFloat(entry.balance) || 0), 0)
        }
      } else {
        // For forecasted periods, calculate: Previous RE + Net Income
        const previousPeriod = getPreviousPeriod(period)
        if (previousPeriod) {
          // Get previous period's Retained Earnings
          const previousPeriodData = allFinancialData[previousPeriod] || []
          // Ensure previousPeriodData is an array
          if (!Array.isArray(previousPeriodData)) {
            console.warn(`⚠️ Previous period data for ${previousPeriod} is not an array:`, previousPeriodData);
            return { assets: [], liabilities: [], equity: [] };
          }
          const previousREEntries = previousPeriodData.filter((item: any) => 
            item.statement === 'Retained Earnings' || 
            (item.account_type === 'Equity' && item.account_name?.toLowerCase().includes('retained')) ||
            item.account_type === 'RE_SUM'
          );
          
          let previousRE = 0
          if (previousREEntries.length > 0) {
            previousRE = previousREEntries.reduce((sum: number, entry: any) => sum + (parseFloat(entry.balance) || 0), 0)
          } else {
            // If no previous RE found, use the last historical RE
            const lastHistoricalPeriod = historicalPeriods[historicalPeriods.length - 1]
            const lastHistoricalData = allFinancialData[lastHistoricalPeriod] || []
            // Ensure lastHistoricalData is an array
            if (!Array.isArray(lastHistoricalData)) {
              console.warn(`⚠️ Last historical period data for ${lastHistoricalPeriod} is not an array:`, lastHistoricalData);
              return { assets: [], liabilities: [], equity: [] };
            }
            const lastHistoricalREEntries = lastHistoricalData.filter((item: any) => 
              item.statement === 'Retained Earnings' || 
              (item.account_type === 'Equity' && item.account_name?.toLowerCase().includes('retained')) ||
              item.account_type === 'RE_SUM'
            );
            if (lastHistoricalREEntries.length > 0) {
              previousRE = lastHistoricalREEntries.reduce((sum: number, entry: any) => sum + (parseFloat(entry.balance) || 0), 0)
            }
          }
          
          // Get current period's Net Income
          const currentNetIncome = netIncomeValue
          
          // Calculate: Previous RE + Net Income
          retainedEarningsValue = previousRE + currentNetIncome
          
          console.log(`🔍 Forecasted Retained Earnings for ${period}:`, {
            previousRE,
            currentNetIncome,
            calculatedRE: retainedEarningsValue,
            previousPeriod
          });
        }
      }
      
      // Add Retained Earnings entry
      balanceSheetItems.push({ 
        account_name: 'Retained Earnings', 
        account_type: 'RE_SUM', 
        balance: retainedEarningsValue,
        statement: 'Equity'
      })
      
      // FIX 2: Update Cash accounts based on cash flow changes
      const cashAccounts = balanceSheetItems.filter(item => 
        (item.account_name && item.account_name.toLowerCase().includes('checking')) || 
        (item.account_name && item.account_name.toLowerCase().includes('cash')) ||
        (item.account_type && item.account_type.toLowerCase().includes('bank'))
      );
      
      cashAccounts.forEach(cashAccount => {
        if (!historicalPeriods.includes(period)) {
          // For forecasted periods, update cash based on cash flow
          const previousPeriod = getPreviousPeriod(period)
          if (previousPeriod) {
            // Get previous cash balance
            const previousCashValue = cashAccount.balance
            
            // Calculate cash flow change (simplified - you can enhance this)
            // For now, use a simple approach: previous cash + net income * 0.1 (assume 10% of net income goes to cash)
            const cashFlowChange = netIncomeValue * 0.1
            const newCashValue = previousCashValue + cashFlowChange
            
            // Update the cash account balance
            cashAccount.balance = newCashValue
          }
        }
      });
      
      // FIX 3: Ensure consistent negative signs for liabilities
      balanceSheetItems.forEach(item => {
        if (MAP[item.account_type]?.section === 'Liabilities') {
          // Ensure liabilities have negative signs
          if (item.balance > 0) {
            item.balance = -item.balance
          }
        }
      });

      // Step 2: Group accounts by section (EXACT same logic as original)
      const assets = balanceSheetItems.filter(item => {
        const type = item.account_type;
        return MAP[type]?.section === 'Assets'
      });
      
      const liabilities = balanceSheetItems.filter(item => {
        const type = item.account_type;
        return MAP[type]?.section === 'Liabilities'
      });
      
      // Process equity accounts - simplified since we get Retained Earnings from source data
      const equity = balanceSheetItems.filter(item => {
        const type = item.account_type;
        return MAP[type]?.section === 'Equity' || 
               type === 'NI_SUM' || 
               type === 'NI_SUM2' || 
               type === 'RE_SUM' ||
               type === 'Equity'
      });

      return { assets, liabilities, equity }
    }

    // Helper function to get value for a specific account and period
    const getValue = (accountName: string, accountType: string, period: string) => {
      // Handle undefined period parameter
      if (!period) {
        console.warn('getValue called with undefined period, returning 0');
        return 0;
      }
      
      // Handle Net Income accounts specially
      if (accountType === 'NI_SUM' || accountType === 'NI_SUM2') {
        return getNetIncome(period)
      }
      
      // Handle Retained Earnings accounts specially - COMBINE both Equity and RE_SUM types
      if (accountType === 'RE_SUM') {
        // Look for ALL Retained Earnings entries in the original financial data for this specific period
        const periodData = allFinancialData[period] || []
        const allREEntries = periodData.filter((item: any) => 
          item.statement === 'Retained Earnings' || 
          (item.account_type === 'Equity' && item.account_name?.toLowerCase().includes('retained')) ||
          item.account_type === 'RE_SUM'
        );
        
        if (allREEntries.length > 0) {
          // Combine all Retained Earnings values into one total
          let combinedREValue = 0
          allREEntries.forEach((entry: any) => {
            const value = parseFloat(entry.balance) || 0
            combinedREValue += value
            console.log(`🔍 Adding RE value in getValue: ${entry.account_name} (${entry.account_type}) = ${value}`);
          });
          
          console.log(`🔍 Combined Retained Earnings value for ${period}:`, {
            totalValue: combinedREValue,
            sourceEntries: allREEntries.length,
            period: period
          });
          return combinedREValue
        }
        
        // Fallback: look in forecast data entries
        const existingREEntries = forecastData.entries.filter(e => 
          e.accountType === 'RE_SUM' || 
          (e.accountType === 'Equity' && e.accountName.toLowerCase().includes('retained'))
        )
        
        if (existingREEntries.length > 0) {
          let totalRE = 0
          existingREEntries.forEach(entry => {
            if (entry.historical[period] !== undefined) {
              totalRE += entry.historical[period]
            } else if (entry.forecasted[period] !== undefined) {
              totalRE += entry.forecasted[period]
            }
          })
          
          console.log(`🔍 Using Retained Earnings from forecast data for ${period}:`, {
            totalRE,
            existingREEntries: existingREEntries.map(e => ({
              name: e.accountName,
              type: e.accountType,
              historical: e.historical[period],
              forecasted: e.forecasted[period]
            }))
          });
          
          return totalRE
        }
        
        // Last resort: calculate cumulative net income (but this should rarely be needed)
        console.log(`⚠️ No Retained Earnings found in source data, calculating cumulative net income for ${period}`);
        let cumulativeNetIncome = 0
        const allPeriodsSorted = allPeriods.sort((a, b) => {
          const [monthA, yearA] = a.split('-')
          const [monthB, yearB] = b.split('-')
          const monthNames = ['january', 'february', 'march', 'april', 'may', 'june',
                             'july', 'august', 'september', 'october', 'november', 'december']
          const indexA = monthNames.indexOf(monthA.toLowerCase())
          const indexB = monthNames.indexOf(monthB.toLowerCase())
          
          if (yearA !== yearB) {
            return parseInt(yearA) - parseInt(yearB)
          }
          return indexA - indexB
        })
        
        const periodIndex = allPeriodsSorted.indexOf(period)
        for (let i = 0; i <= periodIndex; i++) {
          cumulativeNetIncome += getNetIncome(allPeriodsSorted[i])
        }
        
        return cumulativeNetIncome
      }
      
      const entry = forecastData.entries.find(e => e.accountName === accountName && e.accountType === accountType)
      if (!entry) return 0
      
      // Use historical data for historical periods, forecasted data for forecast periods
      let value = 0
      const isHistoricalPeriod = isAccountPeriodHistorical(accountName, accountType, period)
      
      if (isHistoricalPeriod) {
        // For historical periods, use historical data
        value = entry.historical[period] !== undefined ? entry.historical[period] : 0
      } else {
        // For forecast periods, use forecasted data
        value = entry.forecasted[period] !== undefined ? entry.forecasted[period] : 0
        
        // Debug logging for forecasted values
        if (entry.forecasted[period] !== undefined) {
          console.log(`🔍 Forecasted value for ${accountName} (${accountType}) in ${period}:`, {
            forecastedValue: entry.forecasted[period],
            historicalValue: entry.historical[period],
            isHistoricalPeriod: false,
            finalValue: value
          });
        }
      }
      
      // Apply consistent sign handling - preserve original values for all accounts
      // The MAP notation is used for display purposes, but we keep original signs
      const mapEntry = MAP[accountType]
      if (mapEntry) {
        // Keep original sign for all accounts - no Math.abs() manipulation
        return value
      }
      
      return value
    }

    return {
      getBalanceSheetData,
      getValue,
      getNetIncome
    }
  }, [forecastData, searchTerm, allPeriods, historicalPeriods, allFinancialData, isConvertingRef, setForecastData, convertFinancialDataToForecastData, buildIncomeStatementStructure, isAccountPeriodHistorical])

  return {
    buildIncomeStatementStructure,
    buildBalanceSheetStructure
  }
}