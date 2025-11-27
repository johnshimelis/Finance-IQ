"use client"

import React, { useState } from 'react'
import { formatCurrency } from '@/lib/utils'
import ForecastDrawer from './ForecastDrawer'
import { ChevronDown, ChevronRight, Calculator, Edit3 } from 'lucide-react'
import { 
  calculateTotalIncomeBalance, 
  calculateTotalCOGSBalance,
  calculateTotalExpenseBalance,
  calculateTotalCOGSDepreciationBalance,
  calculateTotalGeneralDepreciationBalance,
  calculateTotalAmortizationBalance,
  calculateAccountsReceivableChange,
  calculateUnbilledReceivableChange,
  calculateInventoryChange,
  calculateWorkInProgressChange,
  calculateOtherCurrentAssetChange,
  calculateAccountsPayableChange,
  calculateCreditCardChange,
  calculateTaxLiabilityChange,
  calculateDeferredRevenueChange,
  calculateOtherCurrentLiabilitiesChange,
  calculateFixedAssetsChange,
  calculateIntangibleAssetsChange,
  calculateOtherIncomeChange,
  calculateOtherNonCurrentAssetsChange,
  calculateShortTermDebtChange,
  calculateLongTermDebtChange,
  calculateEquityChange,
  calculateBankAccountChange,
  getAllIncomeEntries,
  getCOGSEntries,
  getExpenseEntries
} from '@/app/dashboard/utils/cashFlowUtils'
import { 
  CashFlowForecastingEngine, 
  HistoricalRatioAnalyzer,
  CashFlowForecastConfig,
  CashFlowProjection 
} from '../utils/forecastingEngine'

interface CashFlowTableProps {
  buildIncomeStatementStructure: any
  buildBalanceSheetStructure: any
  allPeriods: string[]
  historicalPeriods: string[]
  isLoading: boolean
  dataError: string | null
  hasFinancialData: boolean
  onCellDrawerOpen?: (cellData: {
    accountName: string
    accountType: string
    period: string
    value: number
    isHistorical: boolean
  }) => void
  accountsData?: any[]
  allFinancialData?: Record<string, any[]> // Add this prop to access raw financial data
  aggregationType?: 'monthly' | 'quarterly' | 'yearly' // Add aggregation type prop
}

// Helper function to format currency exactly (no rounding) - no braces for negative values
const formatCurrencyExact = (value: number) => {
  if (value < 0) {
    return `-$${Math.abs(value).toLocaleString('en-US', { 
      minimumFractionDigits: 2, 
      maximumFractionDigits: 2 
    })}`
  }
  return `$${value.toLocaleString('en-US', { 
    minimumFractionDigits: 2, 
    maximumFractionDigits: 2 
  })}`
}

// Helper function to create sticky account name cells - matching professional spreadsheet styling
const createStickyAccountCell = (content: string, isSubsection: boolean = false, isCollapsible: boolean = false, isExpanded: boolean = false) => ({
  position: 'sticky' as const,
  left: '0px',
  textAlign: 'left' as const,
  fontSize: isSubsection ? '14px' : '16px',
  border: '1px solid #e1e5e9',
  padding: '15px',
  paddingTop: '10px',
  paddingBottom: '10px',
  paddingLeft: isSubsection ? '32px' : '24px',
  backgroundColor: '#f8f9fa', // Light neutral background for all account names
  fontWeight: isSubsection ? '600' : '600',
  color: '#2d3748',
  zIndex: 20,
  cursor: isCollapsible ? 'pointer' : 'default'
})

// Helper function to create regular data cells - matching professional spreadsheet styling
const createDataCell = (isHistorical: boolean, isClickable: boolean = true, isSubsection: boolean = false) => ({
  textAlign: 'center' as const,
  fontSize: isSubsection ? '14px' : '16px',
  border: '1px solid #e1e5e9',
  padding: '15px',
  paddingTop: '10px',
  paddingBottom: '10px',
  backgroundColor: isHistorical ? '#e9ecef' : '#ffffff', // Historical: darker, Forecast: white
  fontWeight: isSubsection ? '500' : '600',
  color: '#2d3748',
  cursor: isClickable ? 'pointer' : 'default'
})

export default function CashFlowTable({
  buildIncomeStatementStructure,
  buildBalanceSheetStructure,
  allPeriods,
  historicalPeriods,
  isLoading,
  dataError,
  hasFinancialData,
  onCellDrawerOpen,
  accountsData = [],
  allFinancialData = {},
  aggregationType = 'monthly'
}: CashFlowTableProps) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [selectedCellData, setSelectedCellData] = useState<{
    accountName: string
    accountType: string
    period: string
    value: number
    isHistorical: boolean
  } | null>(null)
  
  // Cash Flow Forecasting State
  const [forecastConfig, setForecastConfig] = useState<CashFlowForecastConfig | null>(null)
  const [cashFlowForecasts, setCashFlowForecasts] = useState<CashFlowProjection[]>([])
  const [isForecasting, setIsForecasting] = useState(false)
  
  console.log("all the periods data coming from parent page",allPeriods)
  // Add expand/collapse state management - like the original cash-flow.tsx
  const [expandedSections, setExpandedSections] = useState<{
    revenue: boolean;
    cogs: boolean;
    expenses: boolean;
    operating: boolean;
    investing: boolean;
    financing: boolean;
  }>({
    revenue: false,
    cogs: false,
    expenses: false,
    operating: false,
    investing: false,
    financing: false
  })

  // Initialize forecasting when component mounts
  React.useEffect(() => {
    if (hasFinancialData && buildIncomeStatementStructure?.allEntries) {
      initializeForecastingEngine()
    }
  }, [hasFinancialData, buildIncomeStatementStructure])

  // Comprehensive logging of all forecasted and historical data
  React.useEffect(() => {
    if (hasFinancialData && buildIncomeStatementStructure?.allEntries) {
      // Create clean, comparable structure for historical vs forecasted data
      const cashFlowDataComparison: any = {
        periods: {
          allPeriods,
          historicalPeriods,
          forecastPeriods: allPeriods.filter(p => !historicalPeriods.includes(p))
        },
        accounts: {}
      }
      
      // Collect Income Statement Structure data in clean format
      if (buildIncomeStatementStructure?.allEntries) {
        buildIncomeStatementStructure.allEntries.forEach((entry: any) => {
          const historicalData: any = {}
          const forecastedData: any = {}
          
          // Collect historical data
          historicalPeriods.forEach(period => {
            historicalData[period] = entry.historical[period] || 0
          })
          
          // Collect forecasted data
          allPeriods.filter(p => !historicalPeriods.includes(p)).forEach(period => {
            forecastedData[period] = entry.forecasted[period] || 0
          })
          
          cashFlowDataComparison.accounts[entry.accountName] = {
            accountType: entry.accountType,
            category: entry.category,
            historical: historicalData,
            forecasted: forecastedData
          }
        })
      }
      
      // Log the clean comparison structure
      console.log('\n🔍 ===== CASH FLOW FORECAST DATA COMPARISON =====', cashFlowDataComparison)
    }
  }, [hasFinancialData, buildIncomeStatementStructure, cashFlowForecasts, allPeriods, historicalPeriods])

  const initializeForecastingEngine = async () => {
    try {
      setIsForecasting(true)
      
      // Get historical data for ratio analysis
      const historicalData = getHistoricalDataForAnalysis()

      console.log("historicalData",historicalData)
      
      // Analyze historical ratios
      const ratios = HistoricalRatioAnalyzer.analyzeHistoricalRatios(historicalData)
      
      // Create default forecast configuration
      const defaultConfig: CashFlowForecastConfig = {
        revenueGrowthRates: generateDefaultGrowthRates(),
        cogsAsPercentOfRevenue: ratios.cogsAsPercentOfRevenue,
        opexAsPercentOfRevenue: ratios.opexAsPercentOfRevenue,
        accountsReceivableDays: ratios.accountsReceivableDays,
        inventoryTurnoverDays: ratios.inventoryTurnoverDays,
        accountsPayableDays: ratios.accountsPayableDays,
        depreciation: {},
        amortization: {},
        manualAdjustments: {}
      }
      
      setForecastConfig(defaultConfig)



      
      
      // Generate initial forecasts
      const engine = new CashFlowForecastingEngine(defaultConfig, historicalData)
      const forecastPeriods = allPeriods.filter(period => !historicalPeriods.includes(period))
      const forecasts = engine.generateForecasts(forecastPeriods)
      
      setCashFlowForecasts(forecasts)
      
    } catch (error) {
      console.error('Error initializing forecasting engine:', error)
    } finally {
      setIsForecasting(false)
    }
  }

  const getHistoricalDataForAnalysis = () => {
    // Extract historical data from existing structures
    const historicalData: any[] = []
    
    historicalPeriods.forEach(period => {
      const data = getCurrentPeriodData(period)
      if (data.length > 0) {
        historicalData.push({
          period,
          data
        })
      }
    })
    
    return historicalData
  }

  const generateDefaultGrowthRates = (): Record<string, number> => {
    const growthRates: Record<string, number> = {}
    const forecastPeriods = allPeriods.filter(period => !historicalPeriods.includes(period))
    
    // Default to 3% monthly growth - can be customized
    forecastPeriods.forEach(period => {
      growthRates[period] = 3.0
    })
    
    return growthRates
  }



  // Enhanced getCashFlowData with forecasting integration
  const getCashFlowDataEnhanced = (period: string) => {
    const isHistorical = historicalPeriods.includes(period)
    
    if (isHistorical) {
      // Use existing historical data logic
      return getCashFlowData(period)
    } else {
      // Use forecast data from main forecast engine
      if (buildIncomeStatementStructure?.allEntries) {
        // Calculate revenue from all revenue accounts
        let totalRevenue = 0
        let totalCogs = 0
        let totalOperatingExpenses = 0
        const revenueTransactions: any[] = []
        const cogsTransactions: any[] = []
        const expenseTransactions: any[] = []
        const allItems: any[] = []
        
        // Add Income Statement forecasted data
        buildIncomeStatementStructure.allEntries.forEach((entry: any) => {
          if (entry.forecasted && entry.forecasted[period] !== undefined) {
            const value = entry.forecasted[period]
            
            // Debug logging for specific accounts
            if (entry.accountName.toLowerCase().includes('ebit') || 
                entry.accountName.toLowerCase().includes('cost of sales') ||
                entry.accountName.toLowerCase().includes('cost of goods sold')) {
              console.log(`🔍 Cash Flow Processing: ${entry.accountName} (${entry.accountType}) = ${value} for period ${period}`);
            }
            
            // Add to all items for comprehensive cash flow calculation
            allItems.push({
              account_name: entry.accountName,
              account_type: entry.accountType,
              balance: value.toString(),
              statement: 'Income Statement',
              category: entry.category,
              is_historical: false // This is forecasted data
            })
            
            // Categorize based on account type and category
            if (entry.accountType === 'Income' || entry.category === 'Revenue') {
              totalRevenue += Math.abs(value)
              revenueTransactions.push({
                account_name: entry.accountName,
                account_type: entry.accountType,
                balance: value.toString(),
                statement: 'Income Statement',
                category: entry.category,
                is_historical: false
              })
            } else if (entry.accountType === 'COGS' || entry.category === 'Cost of Goods Sold') {
              totalCogs += Math.abs(value)
              cogsTransactions.push({
                account_name: entry.accountName,
                account_type: entry.accountType,
                balance: value.toString(),
                statement: 'Income Statement',
                category: entry.category,
                is_historical: false
              })
            } else if (entry.accountType === 'Expense' || entry.category === 'Operating Expenses') {
              totalOperatingExpenses += Math.abs(value)
              expenseTransactions.push({
                account_name: entry.accountName,
                account_type: entry.accountType,
                balance: value.toString(),
                statement: 'Income Statement',
                category: entry.category,
                is_historical: false
              })
            }
          }
        })
        
        // Add Balance Sheet forecasted data
        if (buildBalanceSheetStructure?.getBalanceSheetData) {
          try {
            const balanceSheetData = buildBalanceSheetStructure.getBalanceSheetData(period)
            if (balanceSheetData && (balanceSheetData.assets || balanceSheetData.liabilities || balanceSheetData.equity)) {
              // Process Assets
              if (balanceSheetData.assets) {
                balanceSheetData.assets.forEach((account: any) => {
                  allItems.push({
                    account_name: account.account_name,
                    account_type: account.account_type,
                    balance: account.balance.toString(),
                    statement: 'Balance Sheet',
                    category: 'Assets',
                    is_historical: account.is_historical !== undefined ? account.is_historical : false
                  })
                })
              }
              
              // Process Liabilities
              if (balanceSheetData.liabilities) {
                balanceSheetData.liabilities.forEach((account: any) => {
                  allItems.push({
                    account_name: account.account_name,
                    account_type: account.account_type,
                    balance: account.balance.toString(),
                    statement: 'Balance Sheet',
                    category: 'Liabilities',
                    is_historical: account.is_historical !== undefined ? account.is_historical : false
                  })
                })
              }
              
              // Process Equity
              if (balanceSheetData.equity) {
                balanceSheetData.equity.forEach((account: any) => {
                  allItems.push({
                    account_name: account.account_name,
                    account_type: account.account_type,
                    balance: account.balance.toString(),
                    statement: 'Balance Sheet',
                    category: 'Equity'
                  })
                })
              }
            }
          } catch (error) {
            console.error('Error getting balance sheet forecast data:', error)
          }
        }
        
        const grossProfit = totalRevenue - totalCogs
        const ebit = grossProfit - totalOperatingExpenses
        
        // Get previous month items for cash flow calculations
        const previousMonthItems = getPreviousPeriodData(period)
        
        // Calculate adjustments (depreciation, amortization)
        const cogsDep = calculateTotalCOGSDepreciationBalance(allItems)
        const genDep = calculateTotalGeneralDepreciationBalance(allItems)
        const amort = calculateTotalAmortizationBalance(allItems)
        
        // Working capital changes (only if we have previous period data)
        let workingCapitalChanges = 0
        let investingCashFlow = 0
        let financingCashFlow = 0
        
        // FIX: Improved working capital calculations for forecasted periods
        
        // Calculate working capital changes with better logic for forecasted periods
        const calculateWorkingCapitalChange = (accountType: string, accountName: string) => {
          const currentItem = allItems.find(item => 
            (item.account_type?.toLowerCase().includes(accountType.toLowerCase()) || 
             item.account_name?.toLowerCase().includes(accountName.toLowerCase())) &&
            item.statement === 'Balance Sheet'
          )
          const previousItem = previousMonthItems.find(item => 
            (item.account_type?.toLowerCase().includes(accountType.toLowerCase()) || 
             item.account_name?.toLowerCase().includes(accountName.toLowerCase())) &&
            item.statement === 'Balance Sheet'
          )
          
          const currentValue = currentItem ? parseFloat(currentItem.balance) || 0 : 0
          const previousValue = previousItem ? parseFloat(previousItem.balance) || 0 : 0
          
          // For assets: decrease in asset = positive cash flow
          // For liabilities: increase in liability = positive cash flow
          const isAsset = currentItem?.category === 'Assets' || 
                         accountType.toLowerCase().includes('receivable') ||
                         accountType.toLowerCase().includes('inventory') ||
                         accountType.toLowerCase().includes('asset')
          
          const change = currentValue - previousValue
          return isAsset ? -change : change // Assets: negative change = positive cash flow
        }
        
        if (previousMonthItems.length > 0) {
          
          // Calculate working capital changes
          const ar = calculateWorkingCapitalChange('acctrec', 'receivable')
          const ubr = calculateWorkingCapitalChange('unbilled', 'unbilled')
          const inv = calculateWorkingCapitalChange('inventory', 'inventory')
          const wip = calculateWorkingCapitalChange('wip', 'work in progress')
          const oca = calculateWorkingCapitalChange('oca', 'other current asset')
          const ap = calculateWorkingCapitalChange('acctpay', 'payable')
          const cc = calculateWorkingCapitalChange('creditcard', 'credit card')
          const tl = calculateWorkingCapitalChange('tax', 'tax liability')
          const dr = calculateWorkingCapitalChange('deferred', 'deferred revenue')
          const ocl = calculateWorkingCapitalChange('ocl', 'other current liability')
          
          workingCapitalChanges = ar + ubr + inv + wip + oca + ap + cc + tl + dr + ocl
          
          // FIX: Normalize working capital changes to prevent unrealistic spikes
          const maxWorkingCapitalChange = Math.abs(ebit) * 0.5 // Max 50% of EBIT
          if (Math.abs(workingCapitalChanges) > maxWorkingCapitalChange) {
            const sign = workingCapitalChanges > 0 ? 1 : -1
            workingCapitalChanges = sign * maxWorkingCapitalChange
            console.log(`🔧 Normalized working capital changes for ${period}: ${workingCapitalChanges} (capped at ${maxWorkingCapitalChange})`)
          }
          
          // FIX: Improved investing activities calculation
          const calculateInvestingChange = (accountType: string, accountName: string) => {
            const currentItem = allItems.find(item => 
              (item.account_type?.toLowerCase().includes(accountType.toLowerCase()) || 
               item.account_name?.toLowerCase().includes(accountName.toLowerCase())) &&
              item.statement === 'Balance Sheet'
            )
            const previousItem = previousMonthItems.find(item => 
              (item.account_type?.toLowerCase().includes(accountType.toLowerCase()) || 
               item.account_name?.toLowerCase().includes(accountName.toLowerCase())) &&
              item.statement === 'Balance Sheet'
            )
            
            const currentValue = currentItem ? parseFloat(currentItem.balance) || 0 : 0
            const previousValue = previousItem ? parseFloat(previousItem.balance) || 0 : 0
            
            // For fixed assets: increase = negative cash flow (purchase)
            const change = currentValue - previousValue
            return -change // Negative because purchase = cash outflow
          }
          
          const fa = calculateInvestingChange('fixedasset', 'fixed asset')
          const ia = calculateInvestingChange('intangible', 'intangible')
          const onca = calculateInvestingChange('othernoncurrent', 'other non current')
          
          // For forecasted periods, assume minimal investing activities
          const investingCashFlow = isHistorical ? (fa + ia + onca) : (ebit * -0.1) // Assume 10% of EBIT for investing
          
          // FIX: Improved financing activities calculation
          const calculateFinancingChange = (accountType: string, accountName: string) => {
            const currentItem = allItems.find(item => 
              (item.account_type?.toLowerCase().includes(accountType.toLowerCase()) || 
               item.account_name?.toLowerCase().includes(accountName.toLowerCase())) &&
              item.statement === 'Balance Sheet'
            )
            const previousItem = previousMonthItems.find(item => 
              (item.account_type?.toLowerCase().includes(accountType.toLowerCase()) || 
               item.account_name?.toLowerCase().includes(accountName.toLowerCase())) &&
              item.statement === 'Balance Sheet'
            )
            
            const currentValue = currentItem ? parseFloat(currentItem.balance) || 0 : 0
            const previousValue = previousItem ? parseFloat(previousItem.balance) || 0 : 0
            
            // For debt: increase = positive cash flow (borrowing)
            // For equity: increase = positive cash flow (issuance)
            const change = currentValue - previousValue
            return change
          }
          
          const stdProceeds = calculateFinancingChange('shorttermdebt', 'short term debt')
          const ltdProceeds = calculateFinancingChange('longtermdebt', 'long term debt')
          const div = calculateFinancingChange('equity', 'equity')
          
          // For forecasted periods, assume minimal financing activities
          const financingCashFlow = isHistorical ? (stdProceeds + ltdProceeds + div) : 0
        }
        
        // Calculate operating cash flow
        const operatingCashFlow = ebit + cogsDep + genDep + amort + workingCapitalChanges
        
        // Calculate free cash flow and net cash flow
        const freeCashFlow = operatingCashFlow + investingCashFlow
        const netCashFlow = freeCashFlow + financingCashFlow
        
        console.log(`✅ FIXED getCashFlowDataEnhanced: Forecast data for ${period}:`, {
          revenue: totalRevenue,
          cogs: totalCogs,
          operatingExpenses: totalOperatingExpenses,
          grossProfit,
          ebit,
          cogsDep,
          genDep,
          amort,
          workingCapitalChanges,
          operatingCashFlow,
          investingCashFlow,
          financingCashFlow,
          freeCashFlow,
          netCashFlow,
          revenueTransactions: revenueTransactions.length,
          cogsTransactions: cogsTransactions.length,
          expenseTransactions: expenseTransactions.length,
          totalItems: allItems.length,
          balanceSheetItems: allItems.filter(item => item.statement === 'Balance Sheet').length,
          previousMonthItems: previousMonthItems.length,
          fixesApplied: {
            workingCapitalNormalized: Math.abs(workingCapitalChanges) <= Math.abs(ebit) * 0.5,
            investingSimplified: !isHistorical,
            financingSimplified: !isHistorical
          }
        })
        
        // Debug EBIT calculation
        console.log(`🔍 EBIT Calculation for ${period}:`, {
          totalRevenue,
          totalCogs,
          totalOperatingExpenses,
          grossProfit: totalRevenue - totalCogs,
          ebit: (totalRevenue - totalCogs) - totalOperatingExpenses
        })
        
        // Debug Working Capital Changes
        if (previousMonthItems.length > 0) {
          console.log(`💰 FIXED Working Capital Changes for ${period}:`, {
            ar: calculateWorkingCapitalChange('acctrec', 'receivable'),
            ubr: calculateWorkingCapitalChange('unbilled', 'unbilled'),
            inv: calculateWorkingCapitalChange('inventory', 'inventory'),
            wip: calculateWorkingCapitalChange('wip', 'work in progress'),
            oca: calculateWorkingCapitalChange('oca', 'other current asset'),
            ap: calculateWorkingCapitalChange('acctpay', 'payable'),
            cc: calculateWorkingCapitalChange('creditcard', 'credit card'),
            tl: calculateWorkingCapitalChange('tax', 'tax liability'),
            dr: calculateWorkingCapitalChange('deferred', 'deferred revenue'),
            ocl: calculateWorkingCapitalChange('ocl', 'other current liability'),
            total: workingCapitalChanges,
            maxAllowed: Math.abs(ebit) * 0.5,
            isNormalized: Math.abs(workingCapitalChanges) > Math.abs(ebit) * 0.5
          })
        }
        
        return {
          revenue: totalRevenue,
          cogs: totalCogs,
          grossProfit,
          operatingExpenses: totalOperatingExpenses,
          ebit,
          operatingCashFlow,
          investingCashFlow,
          financingCashFlow,
          freeCashFlow,
          netCashFlow,
          items: allItems,
          previousMonthItems,
          revenueTransactions,
          cogsTransactions,
          expenseTransactions
        }
      }
      
      // Fallback to legacy cash flow forecasts
      const forecast = cashFlowForecasts.find(f => f.period === period)
      if (forecast) {
        console.log(`🔄 getCashFlowDataEnhanced: Using legacy forecast for ${period}`)
        return {
          revenue: forecast.revenue,
          cogs: forecast.cogs,
          grossProfit: forecast.grossProfit,
          operatingExpenses: forecast.operatingExpenses,
          ebit: forecast.ebit,
          operatingCashFlow: forecast.operatingCashFlow,
          investingCashFlow: forecast.investingCashFlow,
          financingCashFlow: forecast.financingCashFlow,
          netCashFlow: forecast.netCashFlow,
          items: [],
          previousMonthItems: [],
          revenueTransactions: [],
          cogsTransactions: [],
          expenseTransactions: []
        }
      }
      
      // Final fallback to existing logic
      console.log(`❌ getCashFlowDataEnhanced: No forecast data found for ${period}`)
      return getCashFlowData(period)
    }
  }

  // Get current period data for a specific period
  const getCurrentPeriodData = (period: string) => {
    // First, try to use the raw financial data (same as analysis page)
    if (allFinancialData && allFinancialData[period]) {
      console.log(`🔍 getCurrentPeriodData(${period}) - Using raw financial data:`, {
        totalItems: allFinancialData[period].length,
        sampleItems: allFinancialData[period].slice(0, 5),
        historicalItems: allFinancialData[period].filter((item: any) => item.is_historical === true).length,
        forecastedItems: allFinancialData[period].filter((item: any) => item.is_historical === false).length,
        itemsWithIsHistorical: allFinancialData[period].filter((item: any) => item.is_historical !== undefined).length
      })
      return allFinancialData[period]
    }
    
    console.log(`🔍 getCurrentPeriodData(${period}) - No raw financial data, falling back to buildIncomeStatementStructure`);
    
    // Fallback: Use the same data source as the main forecast page
    // This should contain ALL accounts (both Income Statement and Balance Sheet) in a flat array
    const periodData: any[] = []
    
    // Add Income Statement data from buildIncomeStatementStructure
    if (buildIncomeStatementStructure?.allEntries) {
      console.log(`🔍 getCurrentPeriodData(${period}) - Using buildIncomeStatementStructure:`, {
        totalEntries: buildIncomeStatementStructure.allEntries.length,
        sampleEntries: buildIncomeStatementStructure.allEntries.slice(0, 3),
        entriesWithHistorical: buildIncomeStatementStructure.allEntries.filter((entry: any) => 
          entry.historical && entry.historical[period] !== undefined
        ).length,
        entriesWithForecasted: buildIncomeStatementStructure.allEntries.filter((entry: any) => 
          entry.forecasted && entry.forecasted[period] !== undefined
        ).length
      })
      
      buildIncomeStatementStructure.allEntries.forEach((entry: any) => {
        // Determine if this period should use historical or forecasted data
        let value = 0;
        let isHistorical = false;
        
        // Check if this period is in historical periods
        const isPeriodHistorical = historicalPeriods.includes(period);
        
        if (isPeriodHistorical) {
          // For historical periods, prioritize historical data
          if (entry.historical && entry.historical[period] !== undefined) {
            value = entry.historical[period];
            isHistorical = true;
          } else if (entry.forecasted && entry.forecasted[period] !== undefined) {
            // Fallback to forecasted data if historical not available
            value = entry.forecasted[period];
            isHistorical = false;
          } else {
            // No data available for this period
            return;
          }
        } else {
          // For forecasted periods, use forecasted data
          if (entry.forecasted && entry.forecasted[period] !== undefined) {
            value = entry.forecasted[period];
            isHistorical = false;
          } else if (entry.historical && entry.historical[period] !== undefined) {
            // Fallback to historical data if forecasted not available
            value = entry.historical[period];
            isHistorical = true;
          } else {
            // No data available for this period
            return;
          }
        }
        
        periodData.push({
          account_name: entry.accountName,
          account_type: entry.accountType,
          balance: value.toString(),
          statement: 'Income Statement',
          category: entry.category,
          is_historical: isHistorical
        })
      })
    }
    
    // Add Balance Sheet data from buildBalanceSheetStructure
    if (buildBalanceSheetStructure?.getBalanceSheetData) {
      try {
        const balanceSheetData = buildBalanceSheetStructure.getBalanceSheetData(period)
        console.log(`🔍 getCurrentPeriodData(${period}) - Balance Sheet Data:`, {
          hasBalanceSheetData: !!balanceSheetData,
          assetsCount: balanceSheetData?.assets?.length || 0,
          liabilitiesCount: balanceSheetData?.liabilities?.length || 0,
          equityCount: balanceSheetData?.equity?.length || 0,
          sampleAssets: balanceSheetData?.assets?.slice(0, 3) || [],
          sampleLiabilities: balanceSheetData?.liabilities?.slice(0, 3) || [],
          sampleEquity: balanceSheetData?.equity?.slice(0, 3) || []
        })
        
        if (balanceSheetData && (balanceSheetData.assets || balanceSheetData.liabilities || balanceSheetData.equity)) {
          // Process Assets
          if (balanceSheetData.assets) {
            balanceSheetData.assets.forEach((account: any) => {
              // Determine if this is historical data based on the is_historical field
              const isHistorical = account.is_historical !== undefined ? account.is_historical : historicalPeriods.includes(period);
              
              periodData.push({
                account_name: account.account_name,
                account_type: account.account_type,
                balance: account.balance.toString(),
                statement: 'Balance Sheet',
                category: 'Assets',
                is_historical: isHistorical
              })
            })
          }
          
          // Process Liabilities
          if (balanceSheetData.liabilities) {
            balanceSheetData.liabilities.forEach((account: any) => {
              // Determine if this is historical data based on the is_historical field
              const isHistorical = account.is_historical !== undefined ? account.is_historical : historicalPeriods.includes(period);
              
              periodData.push({
                account_name: account.account_name,
                account_type: account.account_type,
                balance: account.balance.toString(),
                statement: 'Balance Sheet',
                category: 'Liabilities',
                is_historical: isHistorical
              })
            })
          }
          
          // Process Equity
          if (balanceSheetData.equity) {
            balanceSheetData.equity.forEach((account: any) => {
              // Determine if this is historical data based on the is_historical field
              const isHistorical = account.is_historical !== undefined ? account.is_historical : historicalPeriods.includes(period);
              
              periodData.push({
                account_name: account.account_name,
                account_type: account.account_type,
                balance: account.balance.toString(),
                statement: 'Balance Sheet',
                category: 'Equity',
                is_historical: isHistorical
              })
            })
          }
        }
      } catch (error) {
        console.error('Error getting balance sheet data:', error)
      }
    }
    
    console.log(`🔍 getCurrentPeriodData(${period}) - Final Data:`, {
      totalItems: periodData.length,
      incomeStatementItems: periodData.filter(item => item.statement === 'Income Statement').length,
      balanceSheetItems: periodData.filter(item => item.statement === 'Balance Sheet').length,
      historicalItems: periodData.filter(item => item.is_historical === true).length,
      forecastedItems: periodData.filter(item => item.is_historical === false).length,
      sampleItems: periodData.slice(0, 5)
    })
    
    return periodData
  }

  // Get previous period data
  const getPreviousPeriodData = (period: string) => {
    const periodIndex = allPeriods.indexOf(period)
    
    if (periodIndex <= 0) {
      return []
    }
    
    const previousPeriod = allPeriods[periodIndex - 1]
    const previousData = getCurrentPeriodData(previousPeriod)
    return previousData
  }

  // Cash flow calculations using the working pattern from cash-flow.tsx
  const getCashFlowData = (period: string) => {
    const items = getCurrentPeriodData(period)
    const previousMonthItems = getPreviousPeriodData(period)
    
    if (items.length === 0) {
      return null
    }
    
    // Calculate P&L components
    const revenue = Math.abs(calculateTotalIncomeBalance(items))
    const cogs = calculateTotalCOGSBalance(items)
    const grossProfit = revenue - cogs
    const operatingExpenses = calculateTotalExpenseBalance(items)
    const ebit = grossProfit - operatingExpenses
    
    // Debug EBIT calculation for historical periods
    if (historicalPeriods.includes(period)) {
      console.log(`🔍 EBIT Calculation for Historical Period ${period}:`, {
        revenue,
        cogs,
        grossProfit,
        operatingExpenses,
        ebit,
        totalItems: items.length,
        historicalItems: items.filter(item => item.is_historical === true).length,
        forecastedItems: items.filter(item => item.is_historical === false).length
      })
    } else {
      console.log(`🔍 EBIT Calculation for Forecasted Period ${period}:`, {
        revenue,
        cogs,
        grossProfit,
        operatingExpenses,
        ebit,
        totalItems: items.length,
        historicalItems: items.filter(item => item.is_historical === true).length,
        forecastedItems: items.filter(item => item.is_historical === false).length
      })
    }
    
    // Debug historical periods array
    console.log(`🔍 Historical Periods Debug:`, {
      currentPeriod: period,
      isHistorical: historicalPeriods.includes(period),
      allHistoricalPeriods: historicalPeriods,
      allPeriods: allPeriods
    })
    
    // Get detailed transactions - following the original pattern
    const revenueTransactions = getAllIncomeEntries(items)
    const cogsTransactions = getCOGSEntries(items)
    const expenseTransactions = getExpenseEntries(items)
    
    // Adjustments
    const cogsDep = calculateTotalCOGSDepreciationBalance(items)
    const genDep = calculateTotalGeneralDepreciationBalance(items)
    const amort = calculateTotalAmortizationBalance(items)
    
    // Working capital changes (only if we have previous period data)
    let workingCapitalChanges = 0
    if (previousMonthItems.length > 0) {
      const ar = calculateAccountsReceivableChange(previousMonthItems, items).value || 0
      const ubr = calculateUnbilledReceivableChange(previousMonthItems, items).value || 0
      const inv = calculateInventoryChange(previousMonthItems, items).value || 0
      const wip = calculateWorkInProgressChange(previousMonthItems, items).value || 0
      const oca = calculateOtherCurrentAssetChange(previousMonthItems, items).value || 0
      const ap = calculateAccountsPayableChange(items, previousMonthItems).value || 0
      const cc = calculateCreditCardChange(items, previousMonthItems).value || 0
      const tl = calculateTaxLiabilityChange(previousMonthItems, items).value || 0
      const dr = calculateDeferredRevenueChange(items, previousMonthItems).value || 0
      const ocl = calculateOtherCurrentLiabilitiesChange(items, previousMonthItems).value || 0
      workingCapitalChanges = ar + ubr + inv + wip + oca + ap + cc + tl + dr + ocl
    }
    
    // Calculate operating cash flow
    const operatingCashFlow = ebit + cogsDep + genDep + amort + workingCapitalChanges
    
    // Investing activities
    let investingCashFlow = 0
    if (previousMonthItems.length > 0) {
      const fa = calculateFixedAssetsChange(previousMonthItems, items).value || 0
      const ia = calculateIntangibleAssetsChange(previousMonthItems, items).value || 0
      const proceeds = calculateOtherIncomeChange(previousMonthItems, items).value || 0
      const onca = calculateOtherNonCurrentAssetsChange(previousMonthItems, items).value || 0
      
      investingCashFlow = fa + ia + proceeds + onca
    }
    
    // Financing activities
    let financingCashFlow = 0
    if (previousMonthItems.length > 0) {
      const stdProceeds = calculateShortTermDebtChange(previousMonthItems, items).value || 0
      const ltdProceeds = calculateLongTermDebtChange(previousMonthItems, items).value || 0
      const div = calculateEquityChange(previousMonthItems, items).value || 0
      
      financingCashFlow = stdProceeds + ltdProceeds + div
    }
    
    // Free cash flow and net cash flow
    const freeCashFlow = operatingCashFlow + investingCashFlow
    const netCashFlow = freeCashFlow + financingCashFlow
    
    return {
      revenue,
      cogs,
      grossProfit,
      operatingExpenses,
      ebit,
      operatingCashFlow,
      investingCashFlow,
      financingCashFlow,
      freeCashFlow,
      netCashFlow,
      items,
      previousMonthItems,
      revenueTransactions,
      cogsTransactions,
      expenseTransactions
    }
  }

  // Get Operating Cash Flow
  const getOperatingCashFlow = (period: string) => {
    const data = getCashFlowDataEnhanced(period)
    const result = data?.operatingCashFlow || 0
    console.log(`🔍 getOperatingCashFlow(${period}):`, {
      ebit: data?.ebit || 0,
      operatingCashFlow: result
    })
    return result
  }

  // Get Investing Cash Flow
  const getInvestingCashFlow = (period: string) => {
    const data = getCashFlowDataEnhanced(period)
    const result = data?.investingCashFlow || 0
    console.log(`🔍 getInvestingCashFlow(${period}):`, result)
    return result
  }

  // Get Financing Cash Flow
  const getFinancingCashFlow = (period: string) => {
    const data = getCashFlowDataEnhanced(period)
    const result = data?.financingCashFlow || 0
    console.log(`🔍 getFinancingCashFlow(${period}):`, result)
    return result
  }

  // Get Net Cash Flow
  const getNetCashFlow = (period: string) => {
    const data = getCashFlowDataEnhanced(period)
    const result = data?.netCashFlow || 0
    console.log(`🔍 getNetCashFlow(${period}):`, {
      operatingCashFlow: data?.operatingCashFlow || 0,
      investingCashFlow: data?.investingCashFlow || 0,
      financingCashFlow: data?.financingCashFlow || 0,
      netCashFlow: result
    })
    return result
  }

  // Get Net Income (EBIT for cash flow purposes)
  const getNetIncome = (period: string) => {
    const data = getCashFlowDataEnhanced(period)
    return data?.ebit || 0
  }

  // Get beginning and ending cash balances
  const getBeginningCash = (period: string) => {
    const data = getCashFlowDataEnhanced(period)
    if (!data || data.previousMonthItems.length === 0) return 0
    return calculateBankAccountChange(data.previousMonthItems, data.items).previousMonthTotal || 0
  }

  const getEndingCash = (period: string) => {
    const data = getCashFlowDataEnhanced(period)
    if (!data) return 0
    return calculateBankAccountChange(data.previousMonthItems, data.items).currentMonthTotal || 0
  }

  // Helper function to render transaction details - following the original pattern
  const renderTransactionDetails = (transactions: any[], period: string, type: string) => {
    return transactions.map((transaction: any, idx: number) => (
      <tr key={`${type}-${period}-${idx}`} className="text-slate-200 dark:text-slate-400">
        <td style={createStickyAccountCell(transaction.account_name || 'Unnamed Account', true)}>
          <span className="text-xs">{transaction.account_name || 'Unnamed Account'}</span>
        </td>
        {allPeriods.map((p: string) => {
          // For each period, get the same account's balance
          const periodData = getCashFlowDataEnhanced(p)
          let periodTransactions: any[] = []
          if (type === 'revenue') {
            periodTransactions = periodData?.revenueTransactions || []
          } else if (type === 'cogs') {
            periodTransactions = periodData?.cogsTransactions || []
          } else if (type === 'expenses') {
            periodTransactions = periodData?.expenseTransactions || []
          }
          
          const periodTransaction = periodTransactions.find((t: any) => t.account_name === transaction.account_name)
          const value = periodTransaction ? parseFloat(periodTransaction.balance || '0') : 0
          const isHistorical = historicalPeriods.includes(p)
          
          return (
            <td 
              key={p} 
              style={createDataCell(isHistorical, true, true)}
              onClick={() => handleCellDrawerClick(transaction.account_name, transaction.account_type || type, p, value)}
            >
              {formatCurrencyExact(value)}
            </td>
          )
        })}
      </tr>
    ))
  }

  // Build cash movements rows following the working cash-flow.tsx pattern
  const buildCashMovementsRows = (period: string) => {
    const data = getCashFlowDataEnhanced(period)
    if (!data) return []
    
    console.log(`🔍 buildCashMovementsRows: Building rows for ${period}`, {
      totalItems: data.items?.length || 0,
      balanceSheetItems: data.items?.filter((item: any) => item.statement === 'Balance Sheet').length || 0,
      previousMonthItems: data.previousMonthItems?.length || 0,
      hasPreviousData: data.previousMonthItems?.length > 0
    })
    

    
    // Log some sample balance sheet items
    const balanceSheetItems = data.items?.filter((item: any) => item.statement === 'Balance Sheet') || []
    if (balanceSheetItems.length > 0) {
      console.log(`📊 Sample Balance Sheet items for ${period}:`, balanceSheetItems.slice(0, 5))
    }
    
    // Following the exact structure from cash-flow.tsx
    const cashMovementsRows = [
      // Adjustments for operating cash flow
      { label: 'Depreciation – COGS', value: calculateTotalCOGSDepreciationBalance(data.items), type: "regular" },
      { label: 'Depreciation – General', value: calculateTotalGeneralDepreciationBalance(data.items), type: "regular" },
      { label: 'Amortisation', value: calculateTotalAmortizationBalance(data.items), type: "regular" },
    ]
    
    // Add working capital changes - only include accounts with non-zero values
    const workingCapitalAccounts = [
      { label: 'Accounts Receivable', value: data.previousMonthItems.length > 0 ? calculateAccountsReceivableChange(data.previousMonthItems, data.items).value || 0 : 0 },
      { label: 'Unbilled Receivable', value: data.previousMonthItems.length > 0 ? calculateUnbilledReceivableChange(data.previousMonthItems, data.items).value || 0 : 0 },
      { label: 'Inventory', value: data.previousMonthItems.length > 0 ? calculateInventoryChange(data.previousMonthItems, data.items).value || 0 : 0 },
      { label: 'Work in Progress', value: data.previousMonthItems.length > 0 ? calculateWorkInProgressChange(data.previousMonthItems, data.items).value || 0 : 0 },
      { label: 'Other Current Assets', value: data.previousMonthItems.length > 0 ? calculateOtherCurrentAssetChange(data.previousMonthItems, data.items).value || 0 : 0 },
      { label: 'Accounts Payable', value: data.previousMonthItems.length > 0 ? calculateAccountsPayableChange(data.items, data.previousMonthItems).value || 0 : 0 },
      { label: 'Credit Card Liabilities', value: data.previousMonthItems.length > 0 ? calculateCreditCardChange(data.items, data.previousMonthItems).value || 0 : 0 },
      { label: 'Tax Liability', value: data.previousMonthItems.length > 0 ? calculateTaxLiabilityChange(data.previousMonthItems, data.items).value || 0 : 0 },
      { label: 'Deferred Revenue', value: data.previousMonthItems.length > 0 ? calculateDeferredRevenueChange(data.items, data.previousMonthItems).value || 0 : 0 },
      { label: 'Other Current Liabilities', value: data.previousMonthItems.length > 0 ? calculateOtherCurrentLiabilitiesChange(data.items, data.previousMonthItems).value || 0 : 0 }
    ]
    
    // Only add accounts with non-zero values
    workingCapitalAccounts.forEach(account => {
      if (Math.abs(account.value) > 0.01) { // Small threshold to avoid floating point issues
        cashMovementsRows.push({ ...account, type: "regular" })
      }
    })
    
    // Investing Activities - only include accounts with non-zero values
    const investingAccounts = [
      { label: 'Fixed Assets', value: data.previousMonthItems.length > 0 ? calculateFixedAssetsChange(data.previousMonthItems, data.items).value || 0 : 0 },
      { label: 'Intangible Assets', value: data.previousMonthItems.length > 0 ? calculateIntangibleAssetsChange(data.previousMonthItems, data.items).value || 0 : 0 },
      { label: 'Other Non-Current Assets', value: data.previousMonthItems.length > 0 ? calculateOtherNonCurrentAssetsChange(data.previousMonthItems, data.items).value || 0 : 0 }
    ]
    
    investingAccounts.forEach(account => {
      if (Math.abs(account.value) > 0.01) {
        cashMovementsRows.push({ ...account, type: "regular" })
      }
    })
    
    // Financing Activities - only include accounts with non-zero values
    const financingAccounts = [
      { label: 'Short Term Debt', value: data.previousMonthItems.length > 0 ? calculateShortTermDebtChange(data.previousMonthItems, data.items).value || 0 : 0 },
      { label: 'Long Term Debt', value: data.previousMonthItems.length > 0 ? calculateLongTermDebtChange(data.previousMonthItems, data.items).value || 0 : 0 },
      { label: 'Dividends', value: data.previousMonthItems.length > 0 ? calculateEquityChange(data.previousMonthItems, data.items).value || 0 : 0 }
    ]
    
    financingAccounts.forEach(account => {
      if (Math.abs(account.value) > 0.01) {
        cashMovementsRows.push({ ...account, type: "regular" })
      }
    })
    
    return cashMovementsRows
  }

  const toggleSection = (section: 'revenue' | 'cogs' | 'expenses' | 'operating' | 'investing' | 'financing') => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }))
  }

  // Helper function to format period for display
  const formatPeriodForDisplay = (period: string) => {
    const [month, year] = period.split('-')
    const monthNames = {
      'january': 'Jan', 'february': 'Feb', 'march': 'Mar', 'april': 'Apr',
      'may': 'May', 'june': 'Jun', 'july': 'Jul', 'august': 'Aug', 
      'september': 'Sep', 'october': 'Oct', 'november': 'Nov', 'december': 'Dec'
    }
    return `${monthNames[month.toLowerCase() as keyof typeof monthNames]} ${year}`
  }

  // Handle cell click to open drawer
  const handleCellDrawerClick = (accountName: string, accountType: string, period: string, currentValue: number) => {
    const isHistorical = historicalPeriods.includes(period)
    const cellData = {
      accountName,
      accountType,
      period,
      value: currentValue,
      isHistorical
    }
    
    // Use prop function if available, otherwise use local state
    if (onCellDrawerOpen) {
      onCellDrawerOpen(cellData)
    } else {
      setSelectedCellData(cellData)
      setIsDrawerOpen(true)
    }
  }

  // Generate chart data for the selected account
  const generateChartData = (accountName: string, accountType: string) => {
    return allPeriods.map(period => {
      let value = 0
      
      // Get value based on account type and section
      if (accountName === 'NET CASH FLOW') {
        value = getNetCashFlow(period)
      } else if (accountName === 'OPERATING CASH FLOW') {
        value = getOperatingCashFlow(period)
      } else if (accountName === 'INVESTING CASH FLOW') {
        value = getInvestingCashFlow(period)
      } else if (accountName === 'FINANCING CASH FLOW') {
        value = getFinancingCashFlow(period)
      } else if (accountName === 'NET INCOME') {
        value = getNetIncome(period)
      } else {
        // For individual accounts, try to get from balance sheet structure
        if (buildBalanceSheetStructure?.getValue) {
          value = buildBalanceSheetStructure.getValue(accountName, accountType, period)
        }
      }
      
      return {
        period: formatPeriodForDisplay(period),
        value: Math.abs(value) // Use absolute value for chart
      }
    })
  }


  if (isLoading) {
    return (
      <div className="flex justify-center items-center p-10">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#0074C7]"></div>
      </div>
    )
  }
  
  if (dataError) {
    return (
      <div>
      </div>
    )
  }
  
  if (!hasFinancialData) {
    return (
      <div className="bg-[#FFC615]/10 border border-[#FFC615]/20 text-[#FFC615] px-4 py-3 rounded">
        <p className="font-medium">No financial data available</p>
        <p className="text-sm">There are no financial records available for cash flow forecasting.</p>
      </div>
    )
  }

  return (
    <div className="bg-white border border-border h-full flex flex-col overflow-hidden shadow-sm">
      {/* Statement Header */}
      <div className="px-6 py-4 bg-muted flex-shrink-0">
        <h2 className="text-lg font-semibold text-foreground mb-1">CASH FLOW STATEMENT</h2>
        <p className="text-sm text-muted-foreground">Cash flow projections with actual account data following the proven financial statements pattern.</p>
      </div>
      
      <div className="flex-1 p-4">
        <div className="outer-wrapper" style={{
          margin: '10px',
          maxWidth: 'fit-content',
          height: 'calc(100vh - 320px)',
          display: 'flex',
          flexDirection: 'column',
          marginBottom: '40px'
        }}>
          <div className="table-wrapper" style={{
            overflowY: 'auto',
            overflowX: 'auto',
            flex: '1',
            minHeight: '0',
            paddingBottom: '31px'
          }}>
            <table style={{
              minWidth: 'max-content',
              borderCollapse: 'separate',
              borderSpacing: '0px'
            }}>
              <thead>
                <tr>
                  <th style={{
                    position: 'sticky',
                    top: '0px',
                    left: '0px',
                    backgroundColor: '#f8f9fa',
                    color: '#2d3748',
                    textAlign: 'left',
                    fontWeight: '600',
                    fontSize: '16px',
                    border: '1px solid #e1e5e9',
                    padding: '15px',
                    paddingTop: '10px',
                    paddingBottom: '10px',
                    paddingLeft: '20px',
                    minWidth: '250px',
                    zIndex: 30
                  }}>
                    Account
                  </th>
                  {allPeriods.map((period: string) => {
                    const isHistorical = historicalPeriods.includes(period)
                    return (
                      <th 
                        key={period} 
                        style={{
                          position: 'sticky',
                          top: '0px',
                          backgroundColor: isHistorical ? '#e9ecef' : '#ffffff',
                          color: '#2d3748',
                          textAlign: 'center',
                          fontWeight: '600',
                          fontSize: '14px',
                          border: '1px solid #e1e5e9',
                          padding: '15px',
                          paddingTop: '10px',
                          paddingBottom: '10px',
                          minWidth: '150px',
                          zIndex: 20
                        }}
                      >
                        {formatPeriodForDisplay(period)}
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {/* Opening Balance */}
                

                {/* REVENUE SECTION - with actual transaction details */}
                <tr className="cursor-pointer hover:bg-muted transition-colors" onClick={() => toggleSection('revenue')}>
                  <td style={{
                    ...createStickyAccountCell('Revenue', false, true, expandedSections.revenue),
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}>
                    <span>Revenue</span>
                    {expandedSections.revenue ? (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    )}
                  </td>
                  {allPeriods.map((period: string) => {
                    const data = getCashFlowDataEnhanced(period)
                    const revenue = data ? Math.abs(data.revenue) : 0
                    const isHistorical = historicalPeriods.includes(period)
                    return (
                      <td 
                        key={period} 
                        style={createDataCell(isHistorical, true, false)}
                        onClick={() => handleCellDrawerClick('Revenue', 'Revenue', period, revenue)}
                      >
                        {!expandedSections.revenue && formatCurrencyExact(revenue)}
                      </td>
                    )
                  })}
                </tr>
                
                {/* Expanded Revenue Details - showing actual account names */}
                {expandedSections.revenue && allPeriods.length > 0 && (() => {
                  const firstPeriodData = getCashFlowDataEnhanced(allPeriods[0])
                  const revenueTransactions = firstPeriodData?.revenueTransactions || []
                  return (
                    <>
                      {revenueTransactions.map((transaction: any, idx: number) => (
                        <tr key={`revenue-${allPeriods[0]}-${idx}`} className="hover:bg-muted transition-colors">
                          <td style={createStickyAccountCell(transaction.account_name || 'Unnamed Account', true)}>
                            {transaction.account_name || 'Unnamed Account'}
                          </td>
                          {allPeriods.map((p: string) => {
                            const periodData = getCashFlowDataEnhanced(p)
                            const periodTransactions: any[] = periodData?.revenueTransactions || []
                            const periodTransaction = periodTransactions.find((t: any) => t.account_name === transaction.account_name)
                            const value = periodTransaction ? parseFloat(periodTransaction.balance || '0') : 0
                            const isHistorical = historicalPeriods.includes(p)
                            
                            return (
                              <td 
                                key={p} 
                                style={createDataCell(isHistorical, true, true)}
                                onClick={() => handleCellDrawerClick(transaction.account_name, transaction.account_type || 'Revenue', p, value)}
                              >
                                {formatCurrencyExact(value)}
                              </td>
                            )
                          })}
                        </tr>
                      ))}
                      {/* Total Revenue Row */}
                      <tr className="font-semibold">
                        <td style={{...createStickyAccountCell('Total Revenue', true), fontWeight: '700'}}>
                          <span className="text-xs uppercase tracking-wide">Total Revenue</span>
                        </td>
                        {allPeriods.map((period: string) => {
                          const data = getCashFlowDataEnhanced(period)
                          const revenue = data ? Math.abs(data.revenue) : 0
                          const isHistorical = historicalPeriods.includes(period)
                          return (
                            <td 
                              key={period} 
                              style={{...createDataCell(isHistorical, true, true), fontWeight: '700'}}
                            >
                              {formatCurrencyExact(revenue)}
                            </td>
                          )
                        })}
                      </tr>
                    </>
                  )
                })()}

                {/* COST OF GOODS SOLD SECTION */}
                <tr className="cursor-pointer hover:bg-muted transition-colors" onClick={() => toggleSection('cogs')}>
                  <td style={{
                    ...createStickyAccountCell('Cost of Goods Sold', false, true, expandedSections.cogs),
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}>
                    <span>Cost of Goods Sold</span>
                    {expandedSections.cogs ? (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    )}
                  </td>
                  {allPeriods.map((period: string) => {
                    const data = getCashFlowDataEnhanced(period)
                    const cogs = data ? data.cogs : 0
                    const isHistorical = historicalPeriods.includes(period)
                    return (
                      <td 
                        key={period} 
                        style={createDataCell(isHistorical, true, false)}
                        onClick={() => handleCellDrawerClick('Cost of Goods Sold', 'COGS', period, -cogs)}
                      >
                        {!expandedSections.cogs && formatCurrencyExact(-cogs)}
                      </td>
                    )
                  })}
                </tr>

                {/* Expanded COGS Details */}
                {expandedSections.cogs && allPeriods.length > 0 && (() => {
                  const firstPeriodData = getCashFlowDataEnhanced(allPeriods[0])
                  const cogsTransactions = firstPeriodData?.cogsTransactions || []
                  return (
                    <>
                      {cogsTransactions.map((transaction: any, idx: number) => (
                        <tr key={`cogs-${allPeriods[0]}-${idx}`} className="hover:bg-muted transition-colors">
                          <td style={createStickyAccountCell(transaction.account_name || 'Unnamed Account', true)}>
                            {transaction.account_name || 'Unnamed Account'}
                          </td>
                          {allPeriods.map((p: string) => {
                            const periodData = getCashFlowDataEnhanced(p)
                            const periodTransactions: any[] = periodData?.cogsTransactions || []
                            const periodTransaction = periodTransactions.find((t: any) => t.account_name === transaction.account_name)
                            const value = periodTransaction ? parseFloat(periodTransaction.balance || '0') : 0
                            const isHistorical = historicalPeriods.includes(p)
                            
                            return (
                              <td 
                                key={p} 
                                style={createDataCell(isHistorical, true, true)}
                                onClick={() => handleCellDrawerClick(transaction.account_name, transaction.account_type || 'COGS', p, value)}
                              >
                                {formatCurrencyExact(value)}
                              </td>
                            )
                          })}
                        </tr>
                      ))}
                      {/* Total COGS Row */}
                      <tr className="font-semibold">
                        <td style={{...createStickyAccountCell('Total Cost of Goods Sold', true), fontWeight: '700'}}>
                          <span className="text-xs uppercase tracking-wide">Total Cost of Goods Sold</span>
                        </td>
                        {allPeriods.map((period: string) => {
                          const data = getCashFlowDataEnhanced(period)
                          const cogs = data ? data.cogs : 0
                          const isHistorical = historicalPeriods.includes(period)
                          return (
                            <td 
                              key={period} 
                              style={{...createDataCell(isHistorical, true, true), fontWeight: '700'}}
                            >
                              {formatCurrencyExact(-cogs)}
                            </td>
                          )
                        })}
                      </tr>
                    </>



                  )
                })()}

                {/* Gross Profit Row */}
                <tr className="font-semibold">
                  <td style={{...createStickyAccountCell('Gross Profit', false, false, false), fontWeight: '700'}}>
                    <span>Gross Profit</span>
                  </td>
                  {allPeriods.map((period: string) => {
                    const data = getCashFlowDataEnhanced(period)
                    const grossProfit = data ? data.grossProfit : 0
                    const isHistorical = historicalPeriods.includes(period)
                    return (
                      <td 
                        key={period} 
                        style={{...createDataCell(isHistorical, true, false), fontWeight: '700'}}
                        onClick={() => handleCellDrawerClick('Gross Profit', 'GrossProfit', period, grossProfit)}
                      >
                        {formatCurrencyExact(grossProfit)}
                      </td>
                    )
                  })}
                </tr>

                {/* OPERATING EXPENSES SECTION */}
                <tr className="cursor-pointer hover:bg-muted transition-colors" onClick={() => toggleSection('expenses')}>
                  <td style={{
                    ...createStickyAccountCell('Operating Expenses', false, true, expandedSections.expenses),
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}>
                    <span>Operating Expenses</span>
                    {expandedSections.expenses ? (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    )}
                  </td>
                  {allPeriods.map((period: string) => {
                    const data = getCashFlowDataEnhanced(period)
                    const operatingExpenses = data ? data.operatingExpenses : 0
                    const isHistorical = historicalPeriods.includes(period)
                    return (
                      <td 
                        key={period} 
                        style={createDataCell(isHistorical, true, false)}
                        onClick={() => handleCellDrawerClick('Operating Expenses', 'Expenses', period, -operatingExpenses)}
                      >
                        {!expandedSections.expenses && formatCurrencyExact(-operatingExpenses)}
                      </td>
                    )
                  })}
                </tr>

                {/* Expanded Expenses Details */}
                {expandedSections.expenses && allPeriods.length > 0 && (() => {
                  const firstPeriodData = getCashFlowDataEnhanced(allPeriods[0])
                  const expenseTransactions = firstPeriodData?.expenseTransactions || []
                  return (
                    <>
                      {expenseTransactions.map((transaction: any, idx: number) => (
                        <tr key={`expenses-${allPeriods[0]}-${idx}`} className="hover:bg-muted transition-colors">
                          <td style={createStickyAccountCell(transaction.account_name || 'Unnamed Account', true)}>
                            {transaction.account_name || 'Unnamed Account'}
                          </td>
                          {allPeriods.map((p: string) => {
                            const periodData = getCashFlowDataEnhanced(p)
                            const periodTransactions: any[] = periodData?.expenseTransactions || []
                            const periodTransaction = periodTransactions.find((t: any) => t.account_name === transaction.account_name)
                            const value = periodTransaction ? parseFloat(periodTransaction.balance || '0') : 0
                            const isHistorical = historicalPeriods.includes(p)
                            
                            return (
                              <td 
                                key={p} 
                                style={createDataCell(isHistorical, true, true)}
                                onClick={() => handleCellDrawerClick(transaction.account_name, transaction.account_type || 'Expenses', p, value)}
                              >
                                {formatCurrencyExact(value)}
                              </td>
                            )
                          })}
                        </tr>
                      ))}
                      {/* Total Expenses Row */}
                      <tr className="font-semibold">
                        <td style={{...createStickyAccountCell('Total Operating Expenses', true), fontWeight: '700'}}>
                          <span className="text-xs uppercase tracking-wide">Total Operating Expenses</span>
                        </td>
                        {allPeriods.map((period: string) => {
                          const data = getCashFlowDataEnhanced(period)
                          const operatingExpenses = data ? data.operatingExpenses : 0
                          const isHistorical = historicalPeriods.includes(period)
                          return (
                            <td 
                              key={period} 
                              style={{...createDataCell(isHistorical, true, true), fontWeight: '700'}}
                            >
                              {formatCurrencyExact(-operatingExpenses)}
                            </td>
                          )
                        })}
                      </tr>
                    </>
                  )
                })()
                }

                {/* EBIT Row */}
                <tr className="font-semibold">
                  <td style={{...createStickyAccountCell('EBIT', false, false, false), fontWeight: '700'}}>
                    <span>EBIT</span>
                  </td>
                  {allPeriods.map((period: string) => {
                    const ebit = getNetIncome(period)
                    const isHistorical = historicalPeriods.includes(period)
                    console.log('EBIT historicla data', ebit,isHistorical)
                    return (
                      <td 
                        key={period} 
                        style={{...createDataCell(isHistorical, true, false), fontWeight: '700'}}
                        onClick={() => handleCellDrawerClick('EBIT', 'EBIT', period, ebit)}
                      >
                        {formatCurrencyExact(ebit)}
                      </td>
                    )
                  })}
                </tr>

                {/* Cash flow adjustments and other sections */}
                {allPeriods.length > 0 && buildCashMovementsRows(allPeriods[0]).map((row: any, idx: number) => (
                  <tr key={idx} className="hover:bg-muted transition-colors">
                    <td style={createStickyAccountCell(row.label, false, false, false)}>
                      <span className={`${row.type === "summary" ? 'font-bold' : ''}`}>
                        {row.label}
                      </span>
                    </td>
                    {allPeriods.map((period: string) => {
                      const periodRows = buildCashMovementsRows(period)
                      const periodRow = periodRows[idx]
                      const value = periodRow ? periodRow.value : 0
                      const isHistorical = historicalPeriods.includes(period)
                      return (
                        <td 
                          key={period} 
                          style={createDataCell(isHistorical, true, false)}
                          onClick={() => handleCellDrawerClick(row.label, 'CashFlowItem', period, value)}
                        >
                          {formatCurrencyExact(value)}
                        </td>
                      )
                    })}
                  </tr>
                ))}

                {/* OPERATING CASH FLOW */}
                <tr className="font-semibold border-t-2 border-gray-400">
                  <td style={{...createStickyAccountCell('OPERATING CASH FLOW', false, false, false), fontWeight: '700', borderTop: '2px solid #9ca3af'}}>
                    <span>OPERATING CASH FLOW</span>
                  </td>
                  {allPeriods.map((period: string) => {
                    const operatingCashFlow = getOperatingCashFlow(period)
                    const isHistorical = historicalPeriods.includes(period)
                    return (
                      <td 
                        key={period} 
                        style={{...createDataCell(isHistorical, true, false), fontWeight: '700', borderTop: '2px solid #9ca3af'}}
                        onClick={() => handleCellDrawerClick('OPERATING CASH FLOW', 'OperatingCashFlow', period, operatingCashFlow)}
                      >
                        {formatCurrencyExact(operatingCashFlow)}
                      </td>
                    )
                  })}
                </tr>

                {/* NET CASH FLOW */}
                <tr className="font-semibold border-t-2 border-gray-400">
                  <td style={{...createStickyAccountCell('NET CASH FLOW', false, false, false), fontWeight: '700', borderTop: '2px solid #9ca3af'}}>
                    <span>NET CASH FLOW</span>
                  </td>
                  {allPeriods.map((period: string) => {
                    const netCashFlow = getNetCashFlow(period)
                    const isHistorical = historicalPeriods.includes(period)
                    return (
                      <td 
                        key={period} 
                        style={{...createDataCell(isHistorical, true, false), fontWeight: '700', borderTop: '2px solid #9ca3af'}}
                        onClick={() => handleCellDrawerClick('NET CASH FLOW', 'NetCashFlow', period, netCashFlow)}
                      >
                        {formatCurrencyExact(netCashFlow)}
                      </td>
                    )
                  })}
                </tr>


              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Local drawer fallback - only used if no onCellDrawerOpen handler provided */}
      {!onCellDrawerOpen && (
        <ForecastDrawer
          isOpen={isDrawerOpen}
          onOpenChange={setIsDrawerOpen}
          selectedCellData={selectedCellData}
          chartData={selectedCellData ? generateChartData(selectedCellData.accountName, selectedCellData.accountType) : []}
          tabType="cash-flow"
          allPeriods={allPeriods}
          historicalPeriods={historicalPeriods}
        />
      )}
    </div>
  )
} 