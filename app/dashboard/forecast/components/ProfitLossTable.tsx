'use client'

import React, { useState, useRef, useEffect, useMemo } from 'react'
import ForecastDrawer from './ForecastDrawer'
import { ChevronDown, ChevronRight } from 'lucide-react'

interface ProfitLossTableProps {
  buildIncomeStatementStructure: any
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
  accountsData?: any[] // Add accounts data prop
  aggregationType?: 'monthly' | 'quarterly' | 'yearly' // Add aggregation type prop
}




// Classification rules for account types
const classificationRules = [
  { name: 'Income', abbreviation: 'INC', netSuiteType: 'Income', isDefault: true, normalBalance: 'Credit' },
  { name: 'Cost of Goods Sold', abbreviation: 'COGS', netSuiteType: 'COGS', isDefault: true, normalBalance: 'Debit' },
  { name: 'Operating Expenses', abbreviation: 'OPEX', netSuiteType: 'Expense', isDefault: true, normalBalance: 'Debit' },
  { name: 'Other Income', abbreviation: 'OINC', netSuiteType: 'Other Income', isDefault: true, normalBalance: 'Credit' },
  { name: 'Other Expenses', abbreviation: 'OEXP', netSuiteType: 'Other Expense', isDefault: true, normalBalance: 'Debit' },
  { name: 'Tax Expenses', abbreviation: 'TEXP', netSuiteType: 'Other Expense', isDefault: false, normalBalance: 'Debit' },
]

interface HierarchicalRow {
  id: string
  label: string
  accountName: string
  accountType: string
  level: number
  isParent: boolean
  isSection: boolean
  isTotal: boolean
  section: string
  parentId?: string
  children?: HierarchicalRow[]
  amounts: Record<string, number>
}

export default function ProfitLossTable({
  buildIncomeStatementStructure,
  allPeriods,
  historicalPeriods,
  isLoading,
  dataError,
  hasFinancialData,
  onUpdateForecastValue,
  onCellDrawerOpen,
  accountsData = [],
  aggregationType = 'monthly'
}: ProfitLossTableProps) {
  const [editingCell, setEditingCell] = useState<{accountName: string, accountType: string, period: string} | null>(null)
  const [editValue, setEditValue] = useState<string>('')
  const [localForecastValues, setLocalForecastValues] = useState<Record<string, number>>({})
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [selectedCellData, setSelectedCellData] = useState<{
    accountName: string
    accountType: string
    period: string
    value: number
    isHistorical: boolean
  } | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)


  
  // Add state for collapsible sections
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['REVENUE', 'COGS', 'OPEX', 'OTHER_INCOME', 'OTHER_EXPENSES', 'TAX']))
  const [expandedParents, setExpandedParents] = useState<Set<string>>(new Set())
  
  // Toggle section expansion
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

  // Toggle parent account expansion
  const toggleParent = (parentId: string) => {
    setExpandedParents(prev => {
      const newSet = new Set(prev)
      if (newSet.has(parentId)) {
        newSet.delete(parentId)
      } else {
        newSet.add(parentId)
      }
      return newSet
    })
  }

// Build hierarchical structure from forecast data
  const hierarchicalRows = useMemo(() => {
    if (!buildIncomeStatementStructure.allEntries?.length || !allPeriods.length) return []

    // Create account parent mapping
    const accountParentMap: Record<string, any> = {}
    const accountNameMap: Record<string, any> = {}
    
    if (accountsData && accountsData.length) {
      accountsData.forEach(account => {
        const name = account.accountsearchdisplaynamecopy || ''
        const accountNumber = account.acctnumber || ''
        
        if (name) {
          accountNameMap[name.toLowerCase()] = {
            id: account.id,
            name: name,
            parent: account.parent || null,
            parentName: account.parent_account || '',
            accountNumber: accountNumber,
            accountType: account.accttype || ''
          }
        }
        
        if (account.id) {
          accountParentMap[account.id] = {
            id: account.id,
            name: name,
            parent: account.parent || null,
            parentName: account.parent_account || '',
            accountNumber: accountNumber,
            accountType: account.accttype || ''
          }
        }
      })
    }

    // Enrich entries with parent info and classification
    const enrichedEntries = buildIncomeStatementStructure.allEntries.map((entry: any) => {
      const ruleCandidates = classificationRules.filter(r => r.netSuiteType === entry.accountType)
      let rule = ruleCandidates.find(r => !r.isDefault && entry.accountName.toLowerCase().includes(r.name.toLowerCase()))
      if (!rule) rule = ruleCandidates.find(r => r.isDefault)

      // Find parent info
      let parentInfo = null
      if (entry.accountName && accountNameMap) {
        const name = entry.accountName.toLowerCase()
        if (accountNameMap[name]) {
          parentInfo = accountNameMap[name]
        } else {
          const potentialMatches = Object.keys(accountNameMap).filter(key => 
            name.includes(key) || key.includes(name)
          )
          if (potentialMatches.length > 0) {
            potentialMatches.sort((a, b) => b.length - a.length)
            parentInfo = accountNameMap[potentialMatches[0]]
          }
        }
      }

      // Create amounts object for all periods
      const amounts: Record<string, number> = {}
      allPeriods.forEach(period => {
        amounts[period] = entry.historical[period] !== undefined ? entry.historical[period] : 
                         (entry.forecasted[period] !== undefined ? entry.forecasted[period] : 0)
      })
      
      // Debug first few entries (using entry index instead of enrichedEntries)
      const entryIndex = buildIncomeStatementStructure.allEntries.indexOf(entry)
      if (entryIndex < 3) {
        console.log(`Table processing for ${entry.accountName}:`, {
          historical: entry.historical,
          forecasted: entry.forecasted,
          amounts,
          allPeriods: allPeriods.slice(0, 3) // Show first 3 periods
        })
      }

      return {
        ...entry,
        classCode: rule?.abbreviation || 'OTHER',
        parentInfo,
        amounts
      }
    })
    // Debug enriched entries after creation
    console.log('=== ENRICHED ENTRIES DEBUG ===');
    console.log('Total enriched entries:', enrichedEntries.length);
    console.log('Sample enriched entry:', enrichedEntries[0]);
    if (enrichedEntries.length > 0) {
      console.log('Sample amounts:', enrichedEntries[0]?.amounts);
      console.log('Sample forecasted:', enrichedEntries[0]?.forecasted);
    }

    // Group by parent account
    const groupedByParent: Record<string, any[]> = {}
    enrichedEntries.forEach((item: any) => {
      if (item.parentInfo && item.parentInfo.parent) {
        const parentId = item.parentInfo.parent
        if (!groupedByParent[parentId]) {
          groupedByParent[parentId] = []
        }
        groupedByParent[parentId].push(item)
      }
    })

    const rows: HierarchicalRow[] = []

    // Section mapping
    const sectionMap: Record<string, string[]> = {
      REVENUE: ['INC'],
      COGS: ['COGS'],
      OPEX: ['OPEX'],
      OTHER_INCOME: ['OINC'],
      OTHER_EXPENSES: ['OEXP'],
      TAX: ['TEXP'],
    }

    // Helper function to calculate section totals
    const calculateSectionTotal = (codes: string[], period: string) => {
      return enrichedEntries
        .filter((entry: any) => codes.includes(entry.classCode))
        .reduce((sum: number, entry: any) => sum + (entry.amounts[period] || 0), 0)
    }

    // Add section with hierarchical structure
    const addSection = (title: string, codes: string[]) => {
      // Calculate section totals for all periods
      const sectionAmounts: Record<string, number> = {}
      allPeriods.forEach(period => {
        sectionAmounts[period] = calculateSectionTotal(codes, period)
      })

      // Add section header
      rows.push({
        id: title,
        label: title.replace(/_/g, ' '),
        accountName: title,
        accountType: 'Section',
        level: 0,
        isParent: false,
        isSection: true,
        isTotal: false,
        section: title,
        amounts: sectionAmounts
      })

      // Add accounts for each classification code
      codes.forEach(code => {
        const itemsForCode = enrichedEntries.filter((entry: any) => entry.classCode === code)
        
        if (itemsForCode.length > 0) {
          // Group by parent and handle hierarchically
          const parentTotals: Record<string, Record<string, number>> = {}
          const itemsWithoutParent: any[] = []

          // Calculate parent totals
          itemsForCode.forEach((item: any) => {
            if (item.parentInfo && item.parentInfo.parent) {
              const parentId = item.parentInfo.parent
              if (!parentTotals[parentId]) {
                parentTotals[parentId] = {}
                allPeriods.forEach(period => {
                  parentTotals[parentId][period] = 0
                })
              }
              allPeriods.forEach(period => {
                parentTotals[parentId][period] += item.amounts[period] || 0
              })
            } else {
              itemsWithoutParent.push(item)
            }
          })

          // Add parent accounts with children
          Object.entries(parentTotals).forEach(([parentId, amounts]) => {
            const parentAccount = accountParentMap[parentId]
            const parentRowId = `${title}-parent-${parentId}`
            
            // Add parent account row
            rows.push({
              id: parentRowId,
              label: parentAccount?.name || `Account Group`,
              accountName: parentAccount?.name || `Account Group`,
              accountType: parentAccount?.accountType || '',
              level: 1,
              isParent: true,
              isSection: false,
              isTotal: false,
              section: title,
              amounts: amounts
            })

            // Add children accounts
            const childItems = groupedByParent[parentId] || []
            childItems
              .filter((item: any) => item.classCode === code)
              .forEach((item: any, idx: number) => {
                rows.push({
                  id: `${parentRowId}-child-${idx}`,
                  label: item.accountName,
                  accountName: item.accountName,
                  accountType: item.accountType,
                  level: 2,
                  isParent: false,
                  isSection: false,
                  isTotal: false,
                  section: title,
                  parentId: parentRowId,
                  amounts: item.amounts
                })
              })
          })



          // Add items without parent
          itemsWithoutParent.forEach((item: any, idx: number) => {
            rows.push({
              id: `${title}-${code}-noparent-${idx}`,
              label: item.accountName,
              accountName: item.accountName,
              accountType: item.accountType,
              level: 1,
              isParent: false,
              isSection: false,
              isTotal: false,
              section: title,
              amounts: item.amounts
            })
          })
        }
      })

      // Add section total
      rows.push({
        id: `${title}-total`,
        label: `TOTAL ${title.replace(/_/g, ' ')}`,
        accountName: `TOTAL ${title.replace(/_/g, ' ')}`,
        accountType: 'Total',
        level: 1,
        isParent: false,
        isSection: false,
        isTotal: true,
        section: title,
        amounts: sectionAmounts
      })
    }

    // Build sections
    addSection('REVENUE', sectionMap.REVENUE)
    addSection('COGS', sectionMap.COGS)
    
    // Add Gross Profit
    const grossProfitAmounts: Record<string, number> = {}
    allPeriods.forEach(period => {
      const revenue = calculateSectionTotal(sectionMap.REVENUE, period)
      const cogs = calculateSectionTotal(sectionMap.COGS, period)
      grossProfitAmounts[period] = revenue - cogs
    })
    rows.push({
      id: 'gross-profit',
      label: 'GROSS PROFIT',
      accountName: 'GROSS PROFIT',
      accountType: 'Calculated',
      level: 0,
      isParent: false,
      isSection: false,
      isTotal: true,
      section: '',
      amounts: grossProfitAmounts
    })

    addSection('OPEX', sectionMap.OPEX)
    
    // Add Operating Income
    const operatingIncomeAmounts: Record<string, number> = {}
    allPeriods.forEach(period => {
      const grossProfit = grossProfitAmounts[period]
      const opex = calculateSectionTotal(sectionMap.OPEX, period)
      operatingIncomeAmounts[period] = grossProfit - opex
    })
    rows.push({
      id: 'operating-income',
      label: 'OPERATING INCOME',
      accountName: 'OPERATING INCOME',
      accountType: 'Calculated',
      level: 0,
      isParent: false,
      isSection: false,
      isTotal: true,
      section: '',
      amounts: operatingIncomeAmounts
    })

    // Always show OTHER_INCOME and OTHER_EXPENSES sections to match Financial Statements structure
    addSection('OTHER_INCOME', sectionMap.OTHER_INCOME)
    addSection('OTHER_EXPENSES', sectionMap.OTHER_EXPENSES)
    
    if (enrichedEntries.some((entry: any) => sectionMap.TAX.includes(entry.classCode))) {
      addSection('TAX', sectionMap.TAX)
    }

    // Add Net Income
    const netIncomeAmounts: Record<string, number> = {}
    allPeriods.forEach(period => {
      const operatingIncome = operatingIncomeAmounts[period]
      const otherIncome = calculateSectionTotal(sectionMap.OTHER_INCOME, period)
      const otherExpenses = calculateSectionTotal(sectionMap.OTHER_EXPENSES, period)
      const tax = calculateSectionTotal(sectionMap.TAX, period)
      netIncomeAmounts[period] = operatingIncome + otherIncome - otherExpenses - tax
    })
    rows.push({
      id: 'net-income',
      label: 'NET INCOME',
      accountName: 'NET INCOME',
      accountType: 'Calculated',
      level: 0,
      isParent: false,
      isSection: false,
      isTotal: true,
      section: '',
      amounts: netIncomeAmounts
    })

    return rows
  }, [buildIncomeStatementStructure, allPeriods, accountsData])

  // Helper function to format period for display
  const formatPeriodForDisplay = (period: string) => {
    const [month, year] = period.split('-')
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const monthIndex = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'].indexOf(month.toLowerCase())
    return `${monthNames[monthIndex] || month} ${year}`
  }





  // Helper function to format currency with exact amounts and commas
  const formatCurrencyExact = (amount: number, currency: string = 'USD') => {
    if (amount === 0) return '—'
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(Math.abs(amount))
  }

  // Helper function to parse currency input
  const parseCurrencyInput = (input: string): number => {
    const cleaned = input.replace(/[$,()]/g, '')
    const parsed = parseFloat(cleaned)
    return isNaN(parsed) ? 0 : parsed
  }

  // Get value for a specific cell (prioritize local edits, then original data)
  const getCellValue = (row: HierarchicalRow, period: string): number => {
    const key = `${row.accountName}-${row.accountType}-${period}`
    
    // If this is a parent account and it's expanded, calculate from children
    if (row.isParent && expandedParents.has(row.id)) {
      const children = hierarchicalRows.filter(r => r.parentId === row.id)
      return children.reduce((sum, child) => {
        const childKey = `${child.accountName}-${child.accountType}-${period}`
        const childValue = localForecastValues[childKey] !== undefined ? 
          localForecastValues[childKey] : (child.amounts[period] || 0)
        return sum + childValue
      }, 0)
    }
    
    // If this is a parent account and it's collapsed, use stored/edited value
    if (row.isParent && !expandedParents.has(row.id)) {
      return localForecastValues[key] !== undefined ? localForecastValues[key] : (row.amounts[period] || 0)
    }
    
    // If this is a section total, calculate from all non-parent accounts in the section
    if (row.isTotal && row.section) {
      const sectionAccounts = hierarchicalRows.filter(r => 
        r.section === row.section && !r.isSection && !r.isTotal && !r.isParent
      )
      return sectionAccounts.reduce((sum, account) => {
        const accountKey = `${account.accountName}-${account.accountType}-${period}`
        const accountValue = localForecastValues[accountKey] !== undefined ? 
          localForecastValues[accountKey] : (account.amounts[period] || 0)
        return sum + accountValue
      }, 0)
    }
    
    // For calculated totals (Gross Profit, Operating Income, Net Income)
    if (row.id === 'gross-profit') {
      const revenue = hierarchicalRows.find(r => r.id === 'REVENUE-total')
      const cogs = hierarchicalRows.find(r => r.id === 'COGS-total')
      const revenueValue = revenue ? getCellValue(revenue, period) : 0
      const cogsValue = cogs ? getCellValue(cogs, period) : 0
      return revenueValue - cogsValue
    }
    
    if (row.id === 'operating-income') {
      const grossProfit = hierarchicalRows.find(r => r.id === 'gross-profit')
      const opex = hierarchicalRows.find(r => r.id === 'OPEX-total')
      const grossProfitValue = grossProfit ? getCellValue(grossProfit, period) : 0
      const opexValue = opex ? getCellValue(opex, period) : 0
      return grossProfitValue - opexValue
    }
    
    if (row.id === 'net-income') {
      const operatingIncome = hierarchicalRows.find(r => r.id === 'operating-income')
      const otherIncome = hierarchicalRows.find(r => r.id === 'OTHER_INCOME-total')
      const otherExpenses = hierarchicalRows.find(r => r.id === 'OTHER_EXPENSES-total')
      const tax = hierarchicalRows.find(r => r.id === 'TAX-total')
      
      const operatingIncomeValue = operatingIncome ? getCellValue(operatingIncome, period) : 0
      const otherIncomeValue = otherIncome ? getCellValue(otherIncome, period) : 0
      const otherExpensesValue = otherExpenses ? getCellValue(otherExpenses, period) : 0
      const taxValue = tax ? getCellValue(tax, period) : 0
      
      return operatingIncomeValue + otherIncomeValue - otherExpensesValue - taxValue
    }
    
    // For regular accounts (including children), use local edits or original data
    return localForecastValues[key] !== undefined ? localForecastValues[key] : (row.amounts[period] || 0)
  }

  // Check if a row should be editable based on expansion state
  const isRowEditable = (row: HierarchicalRow): boolean => {
    if (row.isSection || row.isTotal) return false
    
    // If it's a parent account
    if (row.isParent) {
      // Parent is editable only when collapsed (not expanded)
      return !expandedParents.has(row.id)
    }
    
    // If it's a child account
    if (row.parentId) {
      // Child is editable only when parent is expanded
      return expandedParents.has(row.parentId)
    }
    
    // Regular accounts (without parent-child relationship) are always editable
    return true
  }

  // Check if a row should show calculated value (vs stored/editable value)
  const isRowCalculated = (row: HierarchicalRow): boolean => {
    // Section totals are always calculated
    if (row.isTotal && row.section) return true
    
    // Main calculation totals are always calculated
    if (['gross-profit', 'operating-income', 'net-income'].includes(row.id)) return true
    
    // Parent accounts are calculated when expanded
    if (row.isParent) {
      return expandedParents.has(row.id)
    }
    
    return false
  }

  // Handle cell click to start editing
  const handleCellClick = (row: HierarchicalRow, period: string, currentValue: number) => {
    const isHistorical = historicalPeriods.includes(period)
    if (isHistorical || !isRowEditable(row)) return
    
    setEditingCell({ accountName: row.accountName, accountType: row.accountType, period })
    setEditValue(currentValue !== 0 ? formatCurrencyExact(currentValue) : '')
  }

  // Handle cell click to open drawer
  const handleCellDrawerClick = (row: HierarchicalRow, period: string, currentValue: number) => {
    const isHistorical = historicalPeriods.includes(period)
    const cellData = {
      accountName: row.accountName,
      accountType: row.accountType,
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

  // Handle edit icon click (prevent drawer from opening)
  const handleEditIconClick = (e: React.MouseEvent, row: HierarchicalRow, period: string, currentValue: number) => {
    e.stopPropagation()
    const isHistorical = historicalPeriods.includes(period)
    if (isHistorical || !isRowEditable(row)) return
    
    setEditingCell({ accountName: row.accountName, accountType: row.accountType, period })
    setEditValue(currentValue !== 0 ? formatCurrencyExact(currentValue) : '')
  }

  // Handle input change
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEditValue(e.target.value)
  }

  // Handle input blur (save on blur)
  const handleInputBlur = () => {
    if (editingCell) {
      const parsedValue = parseCurrencyInput(editValue)
      console.log("parsed values  ",parsedValue)
      const key = `${editingCell.accountName}-${editingCell.accountType}-${editingCell.period}`
      
      // Save to local state
      setLocalForecastValues(prev => ({
        ...prev,
        [key]: parsedValue
      }))
      
      // Call backend callback if provided
      if (onUpdateForecastValue) {
        onUpdateForecastValue(editingCell.accountName, editingCell.accountType, editingCell.period, parsedValue)
      }
    }
    setEditingCell(null)
    setEditValue('')
  }

  // Handle input key press
  const handleInputKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleInputBlur()
    } else if (e.key === 'Escape') {
      setEditingCell(null)
      setEditValue('')
    }
  }

  // Focus input when editing starts
  useEffect(() => {
    if (editingCell && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [editingCell])

  // Render cell content (either display value or input field)
  const renderCellContent = (row: HierarchicalRow, period: string) => {
    const isHistorical = historicalPeriods.includes(period)
    const isEditing = editingCell?.accountName === row.accountName && 
                     editingCell?.accountType === row.accountType && 
                     editingCell?.period === period

    const currentValue = getCellValue(row, period)
    const canEdit = isRowEditable(row)
    const isCalculated = isRowCalculated(row)

    if (isEditing) {
      return (
        <input
          ref={inputRef}
          type="text"
          value={editValue}
          onChange={handleInputChange}
          onBlur={handleInputBlur}
          onKeyDown={handleInputKeyPress}
          className="w-20 text-center bg-white border border-[#0074C7] rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-[#0074C7]/20"
          placeholder=" "
        />
      )
    }

    const displayValue = currentValue !== 0 ? (currentValue < 0 ? `(${formatCurrencyExact(Math.abs(currentValue))})` : formatCurrencyExact(currentValue)) : '—'
    
    return (
      <div 
        className={`
          relative w-full h-full flex items-center justify-center cursor-pointer transition-all duration-200 group
          ${!isHistorical && canEdit 
            ? 'border border-dotted border-border hover:border-gray-400 hover:bg-blue-50 dark:bg-blue-900/20 rounded-sm' 
            : ''
          }
          ${isCalculated && !isHistorical ? 'bg-muted border border-border rounded-sm' : ''}
        `}
        onClick={() => handleCellDrawerClick(row, period, currentValue)}
        title={isCalculated ? 'Calculated value (sum of children or formula)' : canEdit && !isHistorical ? 'Click to edit forecast' : ''}
      >
        <span className="text-sm">
          {isCalculated ? (
            <span className="text-muted-foreground italic font-medium">{displayValue}</span>
          ) : (
            displayValue
          )}
        </span>
        
        {/* Edit icon - only show for editable cells on hover */}
        {!isHistorical && canEdit && !isCalculated && (
          <div 
            className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
            onClick={(e) => handleEditIconClick(e, row, period, currentValue)}
          >
            <svg 
              className="w-3 h-3 text-muted-foreground group-hover:text-[#0074C7] cursor-pointer" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" 
              />
            </svg>
          </div>
        )}
        



        {/* Calculator icon for calculated values */}
        {  isCalculated && !isHistorical && (
          <div className="absolute top-1 right-1 opacity-60">
            <svg 
              className="w-3 h-3 text-muted-foreground" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" 
              />
            </svg>
          </div>
        )}
      </div>
    )
  }

  // Filter visible rows based on expansion state
  const visibleRows = hierarchicalRows.filter(row => {
    // Always show section headers and main totals
    if (row.isSection || (row.isTotal && row.level === 0)) return true
    
    // Show section totals only when section is expanded
    if (row.isTotal && row.level === 1) {
      return expandedSections.has(row.section)
    }
    
    // Show parent accounts when section is expanded
    if (row.isParent) {
      return expandedSections.has(row.section)
    }
    
    // Show child accounts only when parent is expanded
    if (row.parentId ) {
      return expandedSections.has( row.section) && expandedParents.has( row.parentId )
    }
    
    // Show regular accounts when section is expanded
    return expandedSections.has(row.section )
  })

  

  if (isLoading) {
    return (
      <div className="flex justify-center items-center p-10">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#0074C7]">loading...</div>
      </div>
    )
  }

  if (dataError) {
    return (
      <div >

    
      </div>
    )
  }

  if (!hasFinancialData) {
    return (
      <div className="bg-[#FFC615]/10 border border-[#FFC615]/20 text-[#FFC615] px-4 py-3 rounded">
        <p className="font-medium">No financial data available</p>
        <p className="text-sm">There are no financial records available for forecasting.</p>
      </div>
    )
  }

  return (
    <div className="bg-white border border-border h-full flex flex-col overflow-hidden shadow-sm">
      {/* Statement Header */}
      <div className="px-6 py-4 bg-muted flex-shrink-0">
        <h2 className="text-lg font-semibold text-foreground mb-1">INCOME STATEMENT</h2>
        <p className="text-sm text-muted-foreground">Financial statement showing historical actuals vs forecasted projections by account category.</p>
      </div>
      
      {/* Table Container */}
      <div className="flex-1 p-4">
        <div className="table-outer-wrapper " style={{ 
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
                    minWidth: '300px',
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
                {visibleRows.map((row) => {
                  const isExpanded = row.isSection ? expandedSections.has(row.id) : 
                                   row.isParent ? expandedParents.has(row.id) : false
                  
                  return (
                    <tr key={row.id} style={{ borderBottom: '1px solid #e1e5e9' }}>
                      <td style={{
                        position: 'sticky',
                        left: '0px',
                        textAlign: 'left',
                        fontSize: row.isSection || row.isTotal ? '16px' : '14px',
                        border: '1px solid #e1e5e9',
                        padding: '15px',
                        paddingTop: '10px',
                        paddingBottom: '10px',
                        paddingLeft: `${20 + (row.level * 20)}px`,
                        backgroundColor: '#f8f9fa',
                        fontWeight: row.isSection || row.isTotal ? '600' : row.isParent ? '500' : '400',
                        color: '#2d3748',
                        zIndex: 20,
                        cursor: (row.isSection || row.isParent) ? 'pointer' : 'default',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }}
                      onClick={() => {
                        if (row.isSection) {
                          toggleSection(row.id)
                        } else if (row.isParent) {
                          toggleParent(row.id)
                        }
                      }}
                      >
                        <span>{row.label}</span>
                        {(row.isSection || row.isParent) && (
                          isExpanded ? (
                            <ChevronDown className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-muted-foreground" />
                          )
                        )}
                      </td>
                      {allPeriods.map(period => {
                        const isHistorical = historicalPeriods.includes(period)
                        return (
                          <td key={period} style={{ 
                            textAlign: 'center',
                            fontSize: '15px',
                            border: '1px solid #e1e5e9',
                            padding: '15px',
                            paddingTop: '10px',
                            paddingBottom: '10px',
                            backgroundColor: isHistorical ? '#e9ecef' : '#ffffff',
                            color: '#2d3748',
                            fontWeight: row.isSection || row.isTotal ? '600' : '400'
                          }}>
                            {renderCellContent(row, period)}
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Local drawer fallback */}
      {!onCellDrawerOpen && (
        <ForecastDrawer
          isOpen={isDrawerOpen}
          onOpenChange={setIsDrawerOpen}
          selectedCellData={selectedCellData}
          chartData={selectedCellData ? [] : []}
          tabType="profit-loss"
          allPeriods={allPeriods}
          historicalPeriods={historicalPeriods}
        />
      )}
    </div>
  )


} 