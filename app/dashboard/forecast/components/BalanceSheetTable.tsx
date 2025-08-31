"use client"

import React, { useState } from 'react'
import ForecastDrawer from './ForecastDrawer'
import { ChevronDown, ChevronRight, Calculator, Edit3 } from 'lucide-react'
import { classifyAccountForForecasting, getCategoryFromClassification } from '../utils/accountClassification'

interface BalanceSheetTableProps {
  buildBalanceSheetStructure: any
  allPeriods: string[]
  historicalPeriods: string[]
  isLoading: boolean
  dataError: string | null
  hasFinancialData: boolean
  onUpdateForecastValue?: (accountName: string, accountType: string, period: string, value: number) => void
  onCellDrawerOpen?: (cellData: {
    accountName: string
    accountType: string
    period: string
    value: number
    isHistorical: boolean
  }) => void
  accountsData?: any[]
  aggregationType?: 'monthly' | 'quarterly' | 'yearly' // Add aggregation type prop
}


// Balance Sheet MAP - Enhanced with Revenue-Driven Forecasting
// Now uses generic classification system with realistic business ratios
const MAP: Record<string, { section: 'Assets' | 'Liabilities' | 'Equity'; sub: string; abbrev: string; notation: '+' | '-' }> = {
  Bank:         { section: 'Assets',      sub: 'Current Assets',       abbrev: 'CASH', notation: '+' },
  AcctRec:      { section: 'Assets',      sub: 'Current Assets',       abbrev: 'AR',   notation: '-' },
  'Accounts Receivable': { section: 'Assets', sub: 'Current Assets', abbrev: 'AR', notation: '-' },
  'Trade Receivables': { section: 'Assets', sub: 'Current Assets', abbrev: 'TR', notation: '-' },
  OthCurrAsset: { section: 'Assets',      sub: 'Current Assets',       abbrev: 'OCA',  notation: '+' },
  'Other Asset': { section: 'Assets',     sub: 'Current Assets',       abbrev: 'OCA',  notation: '+' },
  'Other Current Asset': { section: 'Assets', sub: 'Current Assets', abbrev: 'OCA', notation: '+' },
  FixedAsset:   { section: 'Assets',      sub: 'Non-current Assets',   abbrev: 'FA',   notation: '+' },
  'Fixed Asset': { section: 'Assets',     sub: 'Non-current Assets',   abbrev: 'FA',   notation: '+' },
  AcctPay:      { section: 'Liabilities', sub: 'Current Liabilities',  abbrev: 'AP',   notation: '-' },
  'Accounts Payable': { section: 'Liabilities', sub: 'Current Liabilities', abbrev: 'AP', notation: '-' },
  CreditCard:   { section: 'Liabilities', sub: 'Current Liabilities',  abbrev: 'CC',   notation: '-' },
  'Credit Card': { section: 'Liabilities', sub: 'Current Liabilities', abbrev: 'CC', notation: '-' },
  OthCurrLiab:  { section: 'Liabilities', sub: 'Current Liabilities',  abbrev: 'OCL',  notation: '-' },
  'Other Current Liability': { section: 'Liabilities', sub: 'Current Liabilities', abbrev: 'OCL', notation: '-' },
  LongTermLiab: { section: 'Liabilities', sub: 'Non-current Liabilities',abbrev: 'LTD',  notation: '-' },
  'Long Term Liability': { section: 'Liabilities', sub: 'Non-current Liabilities',abbrev: 'LTD', notation: '-' },
  Equity:       { section: 'Equity',      sub: 'Equity',               abbrev: 'OEQ',  notation: '-' },
  NI_SUM:       { section: 'Equity',      sub: 'Equity',               abbrev: 'NI',   notation: '-' },
  NI_SUM2:      { section: 'Equity',      sub: 'Equity',               abbrev: 'NI2',  notation: '-' },
  RE_SUM:       { section: 'Equity',      sub: 'Equity',               abbrev: 'RE',   notation: '-' },
}

const EXCLUDE_TYPES = ['COGS'] // Show all balance sheet accounts including Equity, NI_SUM, NI_SUM2, RE_SUM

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
  cursor: isCollapsible ? 'pointer' : 'default',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between'
})

// Helper function to create regular data cells - matching professional spreadsheet styling
const createDataCell = (isHistorical: boolean, isClickable: boolean = true) => ({
  textAlign: 'center' as const,
  fontSize: '16px',
  border: '1px solid #e1e5e9',
  padding: '15px',
  paddingTop: '10px',
  paddingBottom: '10px',
  backgroundColor: isHistorical ? '#e9ecef' : '#ffffff', // Historical: darker, Forecast: white
  fontWeight: '600',
  color: '#2d3748',
  cursor: isClickable ? 'pointer' : 'default'
})

export default function BalanceSheetTable({
  buildBalanceSheetStructure,
  allPeriods,
  historicalPeriods,
  isLoading,
  dataError,
  hasFinancialData,
  onUpdateForecastValue,
  onCellDrawerOpen,
  accountsData = [],
  aggregationType = 'monthly'
}: BalanceSheetTableProps) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [selectedCellData, setSelectedCellData] = useState<{
    accountName: string
    accountType: string
    period: string
    value: number
    isHistorical: boolean
  } | null>(null)



  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['ASSETS', 'LIABILITIES', 'EQUITY']))
  const [expandedSubsections, setExpandedSubsections] = useState<Set<string>>(new Set(['Current Assets', 'Non-current Assets', 'Current Liabilities', 'Non-current Liabilities']))
  
  const toggleSection = (sectionName: string) => {
    setExpandedSections(prev => {
      const newSet = new Set(prev)
      if (newSet.has(sectionName)) {
        newSet.delete(sectionName)
      } else {
        newSet.add(sectionName)
      }
      return newSet
    })
  }
  
  const toggleSubsection = (subsectionName: string) => {
    setExpandedSubsections(prev => {
      const newSet = new Set(prev)
      if (newSet.has(subsectionName)) {
        newSet.delete(subsectionName)
      } else {
        newSet.add(subsectionName)
      }
      return newSet
    })
  }

  const getFilteredBalanceSheetData = (period: string) => {
    if (!buildBalanceSheetStructure?.getBalanceSheetData) return { assets: [], liabilities: [], equity: [] }
    
    const rawData = buildBalanceSheetStructure.getBalanceSheetData(period)
    // console.log("raw data fetched from balance sheet build",rawData , period)
    let { assets, liabilities, equity } = rawData
    
    const shouldExclude = (item: any) => {
      if (EXCLUDE_TYPES.includes(item.account_type)) return true
      const accountName = item.account_name?.toLowerCase() || ''
      return EXCLUDE_TYPES.some(type => accountName === type.toLowerCase())
    }
    
    const filteredAssets = assets.filter((item: any) => !shouldExclude(item))
    const filteredLiabilities = liabilities.filter((item: any) => !shouldExclude(item))
    const filteredEquity = equity.filter((item: any) => !shouldExclude(item))
    
    return { assets: filteredAssets, liabilities: filteredLiabilities, equity: filteredEquity }
  }

  const getSectionTotal = (sectionType: 'Assets' | 'Liabilities' | 'Equity', period: string) => {
    const { assets, liabilities, equity } = getFilteredBalanceSheetData(period)
    
    if (sectionType === 'Assets') {
      // Calculate assets total by summing the actual asset items with proper sign handling
      let calculatedTotal = 0;
      const assetsBreakdown: any[] = [];
      
      assets.forEach((item: any) => {
        let value = parseFloat(item.balance)
        let originalValue = value;
        let signHandling = 'original';
        
        // For assets, use the original value without any Math.abs() manipulation
        // All asset accounts should keep their original signs
        value = value;
        signHandling = 'original value (no Math.abs)';
        
        calculatedTotal += value;
        assetsBreakdown.push({
          name: item.account_name,
          type: item.account_type,
          originalValue: originalValue,
          calculatedValue: value,
          signHandling: signHandling
        });
      });
      
      // Debug logging for assets calculation
      console.log(`🔍 BalanceSheetTable - Assets calculation for ${period}:`, {
        totalAssetsItems: assets.length,
        calculatedTotal: calculatedTotal,
        breakdown: assetsBreakdown
      });
      
      return calculatedTotal;
    } else if (sectionType === 'Liabilities') {
      const totalLiabilities = liabilities.reduce((sum: number, item: any) => sum + Math.abs(parseFloat(item.balance)), 0)
      return -totalLiabilities
    } else if (sectionType === 'Equity') {
      // Calculate equity total by summing the actual equity items - ALL AS NEGATIVE for parent row total
      let calculatedTotal = 0;
      const equityBreakdown: any[] = [];
      
      equity.forEach((item: any) => {
        let value = parseFloat(item.balance)
        let originalValue = value;
        let signHandling = 'negative for parent total';
        
        // For parent row total calculation, treat ALL equity items as negative
        // This is because equity accounts have credit balances and appear negative in balance sheet equation
        if (item.account_type === 'NI_SUM' || item.account_type === 'NI_SUM2') {
          // Net Income: use absolute value but make it negative for parent total
          value = -Math.abs(value)
          signHandling = 'negative abs (Net Income credit balance)';
        } else if (item.account_type === 'RE_SUM') {
          // Retained Earnings: keep original sign but ensure it's negative for parent total
          value = value < 0 ? value : -value
          signHandling = 'negative (Retained Earnings)';
        } else if (item.account_type === 'Equity') {
          // Other equity accounts: use absolute value but make it negative for parent total
          value = -Math.abs(value)
          signHandling = 'negative abs (Equity credit balance)';
        }
        
        calculatedTotal += value;
        equityBreakdown.push({
          name: item.account_name,
          type: item.account_type,
          originalValue: originalValue,
          calculatedValue: value,
          signHandling: signHandling
        });
      });
      
      // Debug logging for equity calculation
      console.log(`🔍 BalanceSheetTable - Equity calculation for ${period}:`, {
        totalEquityItems: equity.length,
        calculatedTotal: calculatedTotal,
        breakdown: equityBreakdown
      });
      
      return calculatedTotal;
    }
    return 0
  }

  const formatPeriodForDisplay = (period: string) => {
    const [month, year] = period.split('-')
    const monthNames = {
      'january': 'Jan', 'february': 'Feb', 'march': 'Mar', 'april': 'Apr',
      'may': 'May', 'june': 'Jun', 'july': 'Jul', 'august': 'Aug', 
      'september': 'Sep', 'october': 'Oct', 'november': 'Nov', 'december': 'Dec'
    }
    return `${monthNames[month.toLowerCase() as keyof typeof monthNames]} ${year}`
  }

  const handleCellDrawerClick = (accountName: string, accountType: string, period: string, currentValue: number) => {
    const isHistorical = historicalPeriods.includes(period)
    const cellData = {
      accountName,
      accountType,
      period,
      value: currentValue,
      isHistorical
    }
    
    if (onCellDrawerOpen) {
      onCellDrawerOpen(cellData)
    } else {
      setSelectedCellData(cellData)
      setIsDrawerOpen(true)
    }
  }

  const generateChartData = (accountName: string, accountType: string) => {
    return allPeriods.map(period => {
      let value = 0
      
      if (accountName === 'TOTAL ASSETS') {
        value = getSectionTotal('Assets', period)
      } else if (accountName === 'TOTAL LIABILITIES') {
        value = getSectionTotal('Liabilities', period)
      } else if (accountName === 'TOTAL EQUITY') {
        value = getSectionTotal('Equity', period)
      } else if (buildBalanceSheetStructure?.getValue) {
        value = buildBalanceSheetStructure.getValue(accountName, accountType, period)
      }
      
      return {
        period: formatPeriodForDisplay(period),
        value: Math.abs(value)
      }
    })
  }


  const getSubsectionTotal = (section: 'Assets' | 'Liabilities', subsection: 'Current' | 'Non-current', period: string) => {
    const { assets, liabilities } = getFilteredBalanceSheetData(period)
    
    let sectionItems = section === 'Assets' ? assets : liabilities
    
    const subsectionItems = sectionItems.filter((item: any) => {
      const accountType = item.account_type
      
      if (subsection === 'Current') {
        if (section === 'Assets') {
          return MAP[accountType]?.sub === 'Current Assets' || 
                 (item.account_number && item.account_number >= 1000 && item.account_number < 2000)
        } else {
          return MAP[accountType]?.sub === 'Current Liabilities' || 
                 (item.account_number && item.account_number >= 3000 && item.account_number < 4000)
        }
      } else {
        if (section === 'Assets') {
          return MAP[accountType]?.sub === 'Non-current Assets' || 
                 (item.account_number && item.account_number >= 2000 && item.account_number < 3000)
        } else {
          return MAP[accountType]?.sub === 'Non-current Liabilities' || 
                 (item.account_number && item.account_number >= 4000 && item.account_number < 5000)
        }
      }
    })
    
    // Debug logging for subsection calculation
    if (section === 'Assets') {
      console.log(`🔍 BalanceSheetTable - ${subsection} Assets calculation for ${period}:`, {
        totalItems: sectionItems.length,
        subsectionItems: subsectionItems.length,
        subsectionItemsList: subsectionItems.map((item: any) => ({
          name: item.account_name,
          type: item.account_type,
          sub: MAP[item.account_type]?.sub,
          balance: item.balance,
          notation: MAP[item.account_type]?.notation
        }))
      });
      
      // Check for uncategorized accounts
      const uncategorizedItems = sectionItems.filter((item: any) => !MAP[item.account_type]);
      if (uncategorizedItems.length > 0) {
        console.log(`⚠️ Uncategorized Assets for ${period}:`, uncategorizedItems.map((item: any) => ({
          name: item.account_name,
          type: item.account_type,
          balance: item.balance
        })));
      }
    }
    
    if (section === 'Assets') {
      // Use the same sign handling logic as the main assets calculation
      return subsectionItems.reduce((sum: number, item: any) => {
        let value = parseFloat(item.balance)
        
        // For assets, use the original value without any Math.abs() manipulation
        // All asset accounts should keep their original signs
        return sum + value;
      }, 0)
    } else {
      const total = subsectionItems.reduce((sum: number, item: any) => sum + Math.abs(parseFloat(item.balance)), 0)
      return -total
    }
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
      <div >
        {/* <p className="font-medium">Error loading balance sheet data</p>
        <p className="text-sm">{dataError}</p> */}
      </div>
    )
  }

  if (!hasFinancialData) {
    return (
      <div className="bg-[#FFC615]/10 border border-[#FFC615]/20 text-[#FFC615] px-4 py-3 rounded">
        <p className="font-medium">No financial data available</p>
        <p className="text-sm">There are no financial records available for balance sheet forecasting.</p>
      </div>
    )
  }

  return (
    <div className="bg-white border border-border h-full flex flex-col overflow-hidden shadow-sm">
      <div className="px-6 py-4 bg-muted flex-shrink-0">
        <h2 className="text-lg font-semibold text-foreground mb-1">BALANCE SHEET</h2>
        <p className="text-sm text-muted-foreground">Financial statement showing historical actuals vs forecasted projections by account category.</p>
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
                <tr style={{ borderBottom: '1px solid #d1d5db' }}>
                  <td 
                    style={createStickyAccountCell('ASSETS', false, true, expandedSections.has('ASSETS'))}
                    onClick={() => toggleSection('ASSETS')}
                  >
                    <span>ASSETS</span>
                    {expandedSections.has('ASSETS') ? (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    )}
                  </td>
                  {allPeriods.map((period: string) => {
                    const assetTotal = getSectionTotal('Assets', period)
                    const isHistorical = historicalPeriods.includes(period)
                    return (
                      <td 
                        key={period} 
                        style={createDataCell(isHistorical)}
                        onClick={() => handleCellDrawerClick('ASSETS', 'Assets', period, assetTotal)}
                      >
                        {formatCurrencyExact(assetTotal)}
                      </td>
                    )
                  })}
                </tr>

                {expandedSections.has('ASSETS') && (
                  <>
                    <tr className="border-b border-border">
                      <td 
                        style={{
                          ...createStickyAccountCell('Current Assets', false, true, expandedSubsections.has('Current Assets')),
                          cursor: 'pointer'
                        }}
                        onClick={() => toggleSubsection('Current Assets')}
                      >
                        <span>Current Assets</span>
                        {expandedSubsections.has('Current Assets') ? (
                          <ChevronDown className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        )}
                      </td>
                      {allPeriods.map((period: string) => {
                        const currentAssetsTotal = getSubsectionTotal('Assets', 'Current', period)
                        const isHistorical = historicalPeriods.includes(period)
                        return (
                          <td 
                            key={period} 
                            style={{
                              ...createDataCell(isHistorical),
                              cursor: 'pointer'
                            }}
                            onClick={() => handleCellDrawerClick('Current Assets', 'CurrentAssets', period, currentAssetsTotal)}
                          >
                            {formatCurrencyExact(currentAssetsTotal)}
                          </td>
                        )
                      })}
                    </tr>

                    {expandedSubsections.has('Current Assets') && (() => {
                      const { assets } = getFilteredBalanceSheetData(allPeriods[0] || '')
                      const currentAssets = assets.filter((item: any) => MAP[item.account_type]?.section === 'Assets' || MAP[item.account_type]?.sub === 'Current Assets')
                      
                      return currentAssets.map((asset: any) => (
                        <tr key={asset.account_name} className="border-b border-border">
                          <td style={createStickyAccountCell(asset.account_name, true)}>
                            {asset.account_name}
                          </td>
                          {allPeriods.map((period: string) => {
                            const value = buildBalanceSheetStructure?.getValue ? 
                              buildBalanceSheetStructure.getValue(asset.account_name, asset.account_type, period) : 0
                            const isHistorical = historicalPeriods.includes(period)
                            
                            // Debug logging for specific accounts
                            if (asset.account_name.includes('Checking') || 
                                asset.account_name.includes('Inventory') ||
                                asset.account_name.includes('Retained')) {
                              console.log(`🔍 Balance Sheet Display Debug - ${asset.account_name} (${asset.account_type}) for ${period}:`, {
                                rawValue: value,
                                formattedValue: formatCurrencyExact(value),
                                isHistorical,
                                accountType: asset.account_type
                              });
                            }
                            
                            return (
                              <td 
                                key={period} 
                                style={{
                                  ...createDataCell(isHistorical),
                                  fontSize: '14px',
                                  fontWeight: '500'
                                }}
                                onClick={() => handleCellDrawerClick(asset.account_name, asset.account_type, period, value)}
                              >
                                {formatCurrencyExact(value)}
                              </td>
                            )
                          })}
                        </tr>
                      ))
                    })()}
                  </>
                )}




                {/* LIABILITIES SECTION */}
                <tr style={{ borderBottom: '1px solid #d1d5db' }}>
                  <td 
                    style={createStickyAccountCell('LIABILITIES', false, true, expandedSections.has('LIABILITIES'))}
                    onClick={() => toggleSection('LIABILITIES')}
                  >
                    <span>LIABILITIES</span>
                    {expandedSections.has('LIABILITIES') ? (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    )}
                  </td>
                  {allPeriods.map((period: string) => {
                    const liabilityTotal = getSectionTotal('Liabilities', period)
                    const isHistorical = historicalPeriods.includes(period)
                    return (
                      <td 
                        key={period} 
                        style={createDataCell(isHistorical)}
                        onClick={() => handleCellDrawerClick('LIABILITIES', 'Liabilities', period, liabilityTotal)}
                      >
                        {formatCurrencyExact(liabilityTotal)}
                      </td>
                    )
                  })}
                </tr>

                {expandedSections.has('LIABILITIES') && (
                  <>
                    <tr className="border-b border-border">
                      <td 
                        style={{
                          ...createStickyAccountCell('Current Liabilities', false, true, expandedSubsections.has('Current Liabilities')),
                          cursor: 'pointer'
                        }}
                        onClick={() => toggleSubsection('Current Liabilities')}
                      >
                        <span>Current Liabilities</span>
                        {expandedSubsections.has('Current Liabilities') ? (
                          <ChevronDown className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        )}
                      </td>
                      {allPeriods.map((period: string) => {
                        const currentLiabilitiesTotal = getSubsectionTotal('Liabilities', 'Current', period)
                        const isHistorical = historicalPeriods.includes(period)
                        return (
                          <td 
                            key={period} 
                            style={{
                              ...createDataCell(isHistorical),
                              cursor: 'pointer'
                            }}
                            onClick={() => handleCellDrawerClick('Current Liabilities', 'CurrentLiabilities', period, currentLiabilitiesTotal)}
                          >
                            {formatCurrencyExact(currentLiabilitiesTotal)}
                          </td>
                        )
                      })}
                    </tr>


                    {expandedSubsections.has('Current Liabilities') && (() => {
                      const { liabilities } = getFilteredBalanceSheetData(allPeriods[0] || '')
                      const currentLiabilities = liabilities.filter((item: any) => MAP[item.account_type]?.section === 'Liabilities' && MAP[item.account_type]?.sub === 'Current Liabilities')
                      
                      return currentLiabilities.map((liability: any) => (
                        <tr key={liability.account_name} className="border-b border-border">
                          <td style={createStickyAccountCell(liability.account_name, true)}>
                            {liability.account_name}
                          </td>
                          {allPeriods.map((period: string) => {
                            const value = buildBalanceSheetStructure?.getValue ? 
                              buildBalanceSheetStructure.getValue(liability.account_name, liability.account_type, period) : 0
                            const isHistorical = historicalPeriods.includes(period)
                            return (
                              <td 
                                key={period} 
                                style={{
                                  ...createDataCell(isHistorical),
                                  fontSize: '14px',
                                  fontWeight: '500'
                                }}
                                onClick={() => handleCellDrawerClick(liability.account_name, liability.account_type, period, value)}
                              >
                                {formatCurrencyExact(value)}
                              </td>
                            )
                          })}
                        </tr>
                      ))
                    })()}

                    <tr className="border-b border-border">
                      <td 
                        style={{
                          ...createStickyAccountCell('Non-current Liabilities', false, true, expandedSubsections.has('Non-current Liabilities')),
                          cursor: 'pointer'
                        }}
                        onClick={() => toggleSubsection('Non-current Liabilities')}
                      >
                        <span>Non-current Liabilities</span>
                        {expandedSubsections.has('Non-current Liabilities') ? (
                          <ChevronDown className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        )}
                      </td>
                      {allPeriods.map((period: string) => {
                        const nonCurrentLiabilitiesTotal = getSubsectionTotal('Liabilities', 'Non-current', period)
                        const isHistorical = historicalPeriods.includes(period)
                        return (
                          <td 
                            key={period} 
                            style={{
                              ...createDataCell(isHistorical),
                              cursor: 'pointer'
                            }}
                            onClick={() => handleCellDrawerClick('Non-current Liabilities', 'NonCurrentLiabilities', period, nonCurrentLiabilitiesTotal)}
                          >
                            {formatCurrencyExact(nonCurrentLiabilitiesTotal)}
                          </td>
                        )
                      })}
                    </tr>

                    {expandedSubsections.has('Non-current Liabilities') && (() => {
                      const { liabilities } = getFilteredBalanceSheetData(allPeriods[0] || '')
                      const nonCurrentLiabilities = liabilities.filter((item: any) => MAP[item.account_type]?.section === 'Liabilities' && MAP[item.account_type]?.sub === 'Non-current Liabilities')
                      
                      return nonCurrentLiabilities.map((liability: any) => (
                        <tr key={liability.account_name} className="border-b border-border">
                          <td style={createStickyAccountCell(liability.account_name, true)}>
                            {liability.account_name}
                          </td>
                          {allPeriods.map((period: string) => {
                            const value = buildBalanceSheetStructure?.getValue ? 
                              buildBalanceSheetStructure.getValue(liability.account_name, liability.account_type, period) : 0
                            const isHistorical = historicalPeriods.includes(period)
                            return (
                              <td 
                                key={period} 
                                style={{
                                  ...createDataCell(isHistorical),
                                  fontSize: '14px',
                                  fontWeight: '500'
                                }}
                                onClick={() => handleCellDrawerClick(liability.account_name, liability.account_type, period, value)}
                              >
                                {formatCurrencyExact(value)}
                              </td>
                            )
                          })}
                        </tr>
                      ))
                    })()}
                  </>
                )}

                {/* EQUITY SECTION */}
                <tr style={{ borderBottom: '1px solid #d1d5db' }}>
                  <td 
                    style={createStickyAccountCell('EQUITY', false, true, expandedSections.has('EQUITY'))}
                    onClick={() => toggleSection('EQUITY')}
                  >
                    <span>EQUITY</span>
                    {expandedSections.has('EQUITY') ? (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    )}
                  </td>
                  {allPeriods.map((period: string) => {
                    const equityTotal = getSectionTotal('Equity', period)
                    const isHistorical = historicalPeriods.includes(period)
                    return (
                      <td 
                        key={period} 
                        style={createDataCell(isHistorical)}
                        onClick={() => handleCellDrawerClick('EQUITY', 'Equity', period, equityTotal)}
                      >
                        {formatCurrencyExact(equityTotal)}
                      </td>
                    )
                  })}
                </tr>

                {expandedSections.has('EQUITY') && (() => {
                  const { equity } = getFilteredBalanceSheetData(allPeriods[0] || '')
                  
                  return equity.map((equityItem: any) => (
                    <tr key={equityItem.account_name} className="border-b border-border">
                      <td style={createStickyAccountCell(equityItem.account_name, true)}>
                        {equityItem.account_name}
                      </td>
                      {allPeriods.map((period: string) => {
                        const value = buildBalanceSheetStructure?.getValue ? 
                          buildBalanceSheetStructure.getValue(equityItem.account_name, equityItem.account_type, period) : 0
                        const isHistorical = historicalPeriods.includes(period)
                        return (
                          <td 
                            key={period} 
                            style={{
                              ...createDataCell(isHistorical),
                              fontSize: '14px',
                              fontWeight: '500'
                            }}
                            onClick={() => handleCellDrawerClick(equityItem.account_name, equityItem.account_type, period, value)}
                          >
                            {formatCurrencyExact(value)}
                          </td>
                        )
                      })}
                    </tr>
                  ))
                })()}

                {/* TOTAL BALANCE SHEET VERIFICATION */}
                <tr style={{ borderTop: '2px solid #374151', backgroundColor: '#f9fafb' }}>
                  <td 
                    style={createStickyAccountCell('TOTAL LIABILITIES AND EQUITY', false, false, false)}
                  >
                    <span style={{ fontWeight: 'bold' }}>TOTAL LIABILITIES AND EQUITY</span>
                  </td>
                  {allPeriods.map((period: string) => {
                    const liabilityTotal = getSectionTotal('Liabilities', period)
                    const equityTotal = getSectionTotal('Equity', period)
                    const totalLiabilitiesAndEquity = liabilityTotal + equityTotal
                    const isHistorical = historicalPeriods.includes(period)
                    return (
                      <td 
                        key={period} 
                        style={{...createDataCell(isHistorical), fontWeight: 'bold', backgroundColor: '#f9fafb'}}
                      >
                        {formatCurrencyExact(totalLiabilitiesAndEquity)}
                      </td>
                    )
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {!onCellDrawerOpen && (
        <ForecastDrawer
          isOpen={isDrawerOpen}
          onOpenChange={setIsDrawerOpen}
          selectedCellData={selectedCellData}
          chartData={selectedCellData ? generateChartData(selectedCellData.accountName, selectedCellData.accountType) : []}
          tabType="balance-sheet"
          allPeriods={allPeriods}
          historicalPeriods={historicalPeriods}
        />
      )}
    </div>
  )
} 