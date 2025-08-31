import React, { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Edit, Trash2, X, TrendingUp, BarChart3, ChevronDown, ChevronRight, Plus, Search, ArrowLeft, GripVertical, ThumbsUp, ThumbsDown, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'

import { useFinanceData } from '../../contexts/FinanceDataContext'
import { 
  calculateAccountComparisonData, 
  formatAccountValue, 
  formatPercentage, 
  getAccountDisplayName,
  getAccountNumber,
  getAvailableAccounts as getAvailableAccountsUtil
} from '../../utils/glAccountComparisonUtils'
import { formatCurrency } from '@/lib/utils'
import OverlappedBarChart from './OverlappedBarChart'
import { Permissions } from '../../types/permissions'

interface GLAccountComparisonBlock {
  id: string
  type: 'glAccountComparison'
  position: number
  title: string
  comparisonMode: 'previous' | 'next' | 'none'
  accounts: Array<{
    id: string
    label: string
    enabled: boolean
    color: string
  }>
  showValues: boolean
  showPercentages: boolean
  sortBy: 'value' | 'name' | 'change'
  sortOrder: 'asc' | 'desc'
  showGrid: boolean
}

interface GLAccountComparisonBlockComponentProps {
  permissions: Permissions | null;
  block: GLAccountComparisonBlock
  onUpdate: (block: GLAccountComparisonBlock) => void
  onDelete: (blockId: string) => void
  isSelected?: boolean
  onSelect?: () => void
  onDragStart?: (e: React.DragEvent) => void
  onDragOver?: (e: React.DragEvent) => void
  onDrop?: (e: React.DragEvent) => void
  isDragging?: boolean
  reportData: any
  onContentChange: (field: string, value: string) => void
  financialData: any
  selectedPeriod: any
  isEditSidebarOpen?: boolean
  onEditSidebarChange?: (isOpen: boolean) => void
  onDragEnter?: (e: React.DragEvent) => void
  onDragLeave?: (e: React.DragEvent) => void
  isDropTarget?: boolean
  loggedIn?: boolean
}

interface ComparisonData {
  id: string
  label: string
  currentValue: number
  previousValue: number
  change: number
  changePercent: number
  color: string
}

const defaultColors = [
  '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', 
  '#06B6D4', '#F97316', '#84CC16', '#EC4899', '#6B7280'
]



export default function GLAccountComparisonBlockComponent({
  permissions,  
  block,
  onUpdate,
  onDelete,
  isSelected = false,
  onSelect,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging = false,
  reportData,
  onContentChange,
  financialData,
  selectedPeriod,
  isEditSidebarOpen = false,
  onEditSidebarChange,
  onDragEnter,
  onDragLeave,
  isDropTarget,
  loggedIn = true
}: GLAccountComparisonBlockComponentProps) {
  const { financialData: contextFinancialData, accountsData, loadingFinancialData, loadingAccountsData } = useFinanceData()
  const [isEditing, setIsEditing] = useState(false)
  const [previewData, setPreviewData] = useState<GLAccountComparisonBlock>(() => ({
    ...block,
    showGrid: block.showGrid !== false, // Default to true
    comparisonMode: block.comparisonMode || 'previous'
  }))
  const [searchQuery, setSearchQuery] = useState('')
  const [showAccountsView, setShowAccountsView] = useState(false)
  const canEdit = permissions?.canEdit;

  // Check if data is loading
  const isLoading = loadingFinancialData || loadingAccountsData

  useEffect(() => {
    setPreviewData(prev => ({
      ...prev,
      ...block,
      showGrid: block.showGrid !== false,
      comparisonMode: block.comparisonMode || 'previous'
    }))
  }, [block])

  // Get available periods from financial data
  const getAvailablePeriods = () => {
    if (!contextFinancialData) return []
    
    return Object.keys(contextFinancialData)
      .filter(key => {
        const parts = key.split('-')
        return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]))
      })
      .map(key => {
        const [monthName, year] = key.split('-')
        const monthNames = ['january', 'february', 'march', 'april', 'may', 'june', 
                           'july', 'august', 'september', 'october', 'november', 'december']
        const monthIndex = monthNames.indexOf(monthName.toLowerCase())
        
        if (monthIndex === -1 || !year || isNaN(parseInt(year))) return null
        
        const date = new Date(parseInt(year), monthIndex)
        return { 
          value: key, 
          label: `${monthName.charAt(0).toUpperCase() + monthName.slice(1)} ${year}`,
          date,
          month: monthName,
          year: parseInt(year)
        }
      })
      .filter(item => item !== null)
      .sort((a, b) => b!.date.getTime() - a!.date.getTime()) // Most recent first
  }

  // Get available GL accounts from accountsData
  const getAvailableAccounts = () => {
    if (!accountsData || !accountsData.length) return []
    
    return accountsData
      .filter(account => account.acctnumber && account.accountsearchdisplaynamecopy)
      .map(account => ({
        id: account.acctnumber || account.id,
        label: account.accountsearchdisplaynamecopy,
        description: `Account ${account.acctnumber} - ${account.accttype}`,
        type: account.accttype
      }))
      .sort((a, b) => a.label.localeCompare(b.label))
  }

  // Filter accounts based on search query
  const getFilteredAccounts = () => {
    const accounts = getAvailableAccounts()
    if (!searchQuery.trim()) return accounts
    
    const query = searchQuery.toLowerCase()
    return accounts.filter(account => 
      account.label.toLowerCase().includes(query) ||
      account.id.toLowerCase().includes(query) ||
      account.type?.toLowerCase().includes(query)
    )
  }

  // Get current period from selectedPeriod prop
  const getCurrentPeriod = () => {
    console.log('selectedPeriod:', selectedPeriod)
    
    if (!selectedPeriod) {
      console.log('❌ No selectedPeriod provided')
      return ''
    }

    // Convert selectedPeriod to the correct format used in financial data
    const monthNames = [
      'january', 'february', 'march', 'april', 'may', 'june',
      'july', 'august', 'september', 'october', 'november', 'december'
    ]
    
    let month: string
    let year: string = selectedPeriod.year
    
    if (selectedPeriod.viewMode === 'quarterly') {
      // For quarterly view, use the first month of the quarter
      const quarterStartMonths = {
        1: 0,  // January (Q1)
        2: 3,  // April (Q2)
        3: 6,  // July (Q3)
        4: 9   // October (Q4)
      }
      month = monthNames[quarterStartMonths[selectedPeriod.activeQuarter as 1 | 2 | 3 | 4]]
    } else {
      // For monthly view, use the selected month
      const monthIndex = parseInt(selectedPeriod.month) - 1 // Convert 1-based to 0-based
      if (monthIndex >= 0 && monthIndex < monthNames.length) {
        month = monthNames[monthIndex]
      } else {
        console.warn(`Invalid month index: ${monthIndex}, using january as fallback`)
        month = 'january'
      }
    }
    
    const periodKey = `${month}-${year}`
    console.log(`✅ Converted selectedPeriod to: ${periodKey} (month: ${selectedPeriod.month}, year: ${year})`)
    return periodKey
  }

  // Get comparison period based on mode
  const getComparisonPeriod = (currentPeriod: string, mode: 'previous' | 'next' | 'none') => {
    if (mode === 'none' || !contextFinancialData) return ''
    
    console.log(`Getting comparison period for: ${currentPeriod} (mode: ${mode})`)
    
    const availablePeriods = Object.keys(contextFinancialData)
      .filter(key => {
        const parts = key.split('-')
        return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]))
      })
      .map(key => {
        const [monthName, year] = key.split('-')
        const monthNames = ['january', 'february', 'march', 'april', 'may', 'june', 
                           'july', 'august', 'september', 'october', 'november', 'december']
        const monthIndex = monthNames.indexOf(monthName.toLowerCase())
        
        if (monthIndex === -1 || !year || isNaN(parseInt(year))) return null
        
        const date = new Date(parseInt(year), monthIndex)
        return { key, date }
      })
      .filter(item => item !== null)
      .sort((a, b) => a!.date.getTime() - b!.date.getTime()) // Chronological order
      .map(item => item!.key)

    console.log('Available periods (chronological):', availablePeriods)

    const currentIndex = availablePeriods.indexOf(currentPeriod)
    console.log(`Current period index: ${currentIndex}`)
    
    if (currentIndex === -1) {
      console.log('Current period not found in available periods')
      return ''
    }

    let comparisonPeriod = ''
    if (mode === 'previous') {
      comparisonPeriod = currentIndex > 0 ? availablePeriods[currentIndex - 1] : ''
    } else if (mode === 'next') {
      comparisonPeriod = currentIndex < availablePeriods.length - 1 ? availablePeriods[currentIndex + 1] : ''
    }

    console.log(`Comparison period: ${comparisonPeriod}`)
    return comparisonPeriod
  }

  // Calculate comparison data
  const getComparisonData = (): ComparisonData[] => {
    if (!contextFinancialData) return []
    
    console.log('=== COMPARISON DATA DEBUG ===')
    console.log('Preview Data Accounts:', previewData.accounts)
    console.log('Accounts Length:', previewData.accounts.length)
    console.log('Enabled Accounts:', previewData.accounts.filter(acc => acc.enabled))
    
    if (!previewData.accounts.length) {
      console.log('❌ No accounts in previewData')
      return []
    }

    const currentPeriod = getCurrentPeriod()
    const comparisonPeriod = getComparisonPeriod(currentPeriod, previewData.comparisonMode)

    console.log('=== GL ACCOUNT COMPARISON DEBUG ===')
    console.log('Current Period:', currentPeriod)
    console.log('Comparison Period:', comparisonPeriod)
    console.log('Comparison Mode:', previewData.comparisonMode)
    console.log('Available periods:', Object.keys(contextFinancialData))
    console.log('Selected Accounts:', previewData.accounts)
    
    // Check if current period exists
    if (!currentPeriod) {
      console.log('❌ Current period not found')
      return []
    }

    // Check if current period data exists, if not we'll use 0 values
    if (!contextFinancialData[currentPeriod]) {
      console.log('⚠️ Current period data not found, will use 0 values:', currentPeriod)
    }

    // Get the account IDs to compare
    const accountIds = previewData.accounts
      .filter(account => account.enabled)
      .map(account => account.id)
    
    console.log('Account IDs to compare:', accountIds)
    
    if (!accountIds.length) {
      console.log('❌ No enabled accounts found')
      return []
    }

    // If no comparison mode, just show current period data
    if (previewData.comparisonMode === 'none' || !comparisonPeriod) {
      return accountIds.map((accountId, index) => {
        const accountConfig = previewData.accounts.find(acc => acc.id === accountId)
        const availableAccount = getAvailableAccounts().find(acc => acc.id === accountId)
        
        // Get current value or use 0 if data doesn't exist
        let currentValue = 0
        if (contextFinancialData[currentPeriod]) {
          try {
            const comparisonResults = calculateAccountComparisonData(
              contextFinancialData,
              [accountId],
              { current: currentPeriod, previous: currentPeriod },
              accountsData || undefined
            )
            if (comparisonResults.length > 0) {
              currentValue = comparisonResults[0].currentValue
            }
          } catch (error) {
            console.log('Error calculating account data, using 0:', error)
            currentValue = 0
          }
        }
        
        return {
          id: accountId,
          label: accountConfig?.label || availableAccount?.label || accountId,
          currentValue: currentValue,
          previousValue: 0,
          change: 0,
          changePercent: 0,
          color: accountConfig?.color || defaultColors[index % defaultColors.length]
        }
      })
    }

    // Calculate comparison data with fallback to 0 values for missing periods
    console.log('Calculating comparison data for periods:', {
      current: currentPeriod,
      comparison: comparisonPeriod,
      currentExists: !!contextFinancialData[currentPeriod],
      comparisonExists: !!contextFinancialData[comparisonPeriod]
    })
    
    const chartData = accountIds.map((accountId, index) => {
      const accountConfig = previewData.accounts.find(acc => acc.id === accountId)
      const availableAccount = getAvailableAccounts().find(acc => acc.id === accountId)
      
      let currentValue = 0
      let previousValue = 0
      
      // Get current period value
      if (contextFinancialData[currentPeriod]) {
        try {
          const currentResults = calculateAccountComparisonData(
            contextFinancialData,
            [accountId],
            { current: currentPeriod, previous: currentPeriod },
            accountsData || undefined
          )
          if (currentResults.length > 0) {
            currentValue = currentResults[0].currentValue
          }
        } catch (error) {
          console.log('Error calculating current period data, using 0:', error)
          currentValue = 0
        }
      } else {
        console.log('Current period data not found, using 0 for:', currentPeriod)
        currentValue = 0
      }
      
      // Get comparison period value
      if (contextFinancialData[comparisonPeriod]) {
        try {
          const previousResults = calculateAccountComparisonData(
            contextFinancialData,
            [accountId],
            { current: comparisonPeriod, previous: comparisonPeriod },
            accountsData || undefined
          )
          if (previousResults.length > 0) {
            previousValue = previousResults[0].currentValue
          }
        } catch (error) {
          console.log('Error calculating comparison period data, using 0:', error)
          previousValue = 0
        }
      } else {
        console.log('Comparison period data not found, using 0 for:', comparisonPeriod)
        previousValue = 0
      }
      
      // Calculate change and change percent
      const change = currentValue - previousValue
      const changePercent = previousValue !== 0 ? (change / Math.abs(previousValue)) * 100 : 0
      
      return {
        id: accountId,
        label: accountConfig?.label || availableAccount?.label || accountId,
        currentValue: currentValue,
        previousValue: previousValue,
        change: change,
        changePercent: changePercent,
        color: accountConfig?.color || defaultColors[index % defaultColors.length]
      }
    })

    // Sort the data
    return chartData.sort((a, b) => {
      switch (previewData.sortBy) {
        case 'value':
          return previewData.sortOrder === 'desc' 
            ? b.currentValue - a.currentValue 
            : a.currentValue - b.currentValue
        case 'change':
          return previewData.sortOrder === 'desc' 
            ? b.change - a.change 
            : a.change - b.change
        case 'name':
        default:
          return previewData.sortOrder === 'desc' 
            ? b.label.localeCompare(a.label)
            : a.label.localeCompare(b.label)
      }
    })
  }

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation()
    setIsEditing(true)
    onEditSidebarChange?.(true)
  }

  const handleSaveEdit = () => {
    onUpdate(previewData)
    setIsEditing(false)
    onEditSidebarChange?.(false)
  }

  const handleCancelEdit = () => {
    setPreviewData(prev => ({
      ...prev,
      ...block,
      showGrid: block.showGrid !== false
    }))
    setIsEditing(false)
    onEditSidebarChange?.(false)
  }

  const updatePreviewData = (field: string, value: any) => {
    setPreviewData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const addAccount = (accountId: string) => {
    const availableAccounts = getAvailableAccounts()
    const account = availableAccounts.find(acc => acc.id === accountId)
    if (!account) {
      console.log('❌ Account not found in available accounts:', accountId)
      return
    }

    const colorIndex = previewData.accounts.length % defaultColors.length
    const newAccount = {
      id: accountId,
      label: account.label,
      enabled: true,
      color: defaultColors[colorIndex]
    }

    console.log('✅ Adding account:', newAccount)

    setPreviewData(prev => {
      const updated = {
        ...prev,
        accounts: [...prev.accounts, newAccount]
      }
      console.log('Updated previewData accounts:', updated.accounts)
      return updated
    })
  }

  const removeAccount = (accountId: string) => {
    setPreviewData(prev => ({
      ...prev,
      accounts: prev.accounts.filter(acc => acc.id !== accountId)
    }))
  }

  const updateAccount = (accountId: string, updates: Partial<typeof previewData.accounts[0]>) => {
    setPreviewData(prev => ({
      ...prev,
      accounts: prev.accounts.map(acc => 
        acc.id === accountId ? { ...acc, ...updates } : acc
      )
    }))
  }

  // Render the comparison chart
  const renderComparisonChart = () => {
    const comparisonData = getComparisonData()
    if (!comparisonData.length) {
      return (
        <Card className="bg-card shadow-sm">
          <CardContent className="flex items-center justify-center h-64">
            <div className="text-center">
              <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No accounts selected for comparison</p>
              <p className="text-sm text-muted-foreground mt-1">Add accounts to see the comparison chart</p>
            </div>
          </CardContent>
        </Card>
      )
    }

    // Prepare data for the custom chart
    const chartData = comparisonData.map(item => ({
      ...item,
      name: item.label.length > 25 ? item.label.substring(0, 25) + '...' : item.label
    }))

    return (
      <Card className="bg-card shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg font-semibold text-foreground">
            {previewData.title}
          </CardTitle>

          <div className="mt-3 flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Current Period:</span>
              <span className="font-medium text-foreground">
                {getCurrentPeriod() ? getCurrentPeriod().replace('-', ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()) : 'Not selected'}
              </span>
            </div>
            {previewData.comparisonMode !== 'none' && (
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">vs</span>
                <span className="font-medium text-foreground">
                  {(() => {
                    const currentPeriod = getCurrentPeriod()
                    const comparisonPeriod = getComparisonPeriod(currentPeriod, previewData.comparisonMode)
                    return comparisonPeriod ? comparisonPeriod.replace('-', ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()) : 'Not available'
                  })()}
                </span>
                <span className="text-xs text-muted-foreground bg-secondary px-2 py-1 rounded">
                  {previewData.comparisonMode}
                </span>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-6">
          {/* Chart Legend */}
          <div className="flex items-center justify-center gap-6 mb-4 flex-wrap">
            {comparisonData.map((item) => (
              <div key={item.id} className="flex items-center gap-2">
                <div 
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-xs text-muted-foreground font-medium">{item.label}</span>
              </div>
            ))}
          </div>
          
          {/* Chart Container - Main Focus - Full Width Responsive */}
          <div className="w-full bg-white rounded-lg border border-gray-100 p-4 mb-6">
            <OverlappedBarChart
              data={chartData}
              height={400}
              showGrid={previewData.showGrid}
              comparisonMode={previewData.comparisonMode}
              showXAxisLabels={false}
            />
          </div>
          
          {/* Compact Summary Cards - Responsive Grid */}
          {previewData.showValues && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              {comparisonData.map((item) => (
                <div key={item.id} className={`bg-muted rounded-lg p-3 text-center relative ${
                  previewData.comparisonMode !== 'none' ? 'pt-6' : ''
                }`}>
                  {/* Thumbs up/down icon in top right corner */}
                  {previewData.comparisonMode !== 'none' && (
                    <div className="absolute top-2 right-2">
                      {item.changePercent > 0 ? (
                        <ThumbsUp className="h-4 w-4 text-green-600 dark:text-green-400" />
                      ) : item.changePercent < 0 ? (
                        <ThumbsDown className="h-4 w-4 text-red-600 dark:text-red-400" />
                      ) : (
                        <div className="h-4 w-4 rounded-full bg-gray-400" />
                      )}
                    </div>
                  )}
                  
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <div 
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-xs font-medium text-foreground truncate">{item.label}</span>
                  </div>
                  <div className="text-sm font-semibold text-foreground">
                    {formatCurrency(item.currentValue)}
                  </div>
                  {previewData.comparisonMode !== 'none' && (
                    <div className="flex items-center justify-center gap-1 mt-1">
                      <span className="text-xs text-muted-foreground">vs {formatCurrency(item.previousValue)}</span>
                      {previewData.showPercentages && (
                        <span className={`text-xs px-1 py-0.5 rounded font-medium ${
                          item.changePercent > 0 ? 'bg-green-100 text-green-700' :
                          item.changePercent < 0 ? 'bg-red-100 text-red-700' :
                          'bg-secondary text-foreground'
                        }`}>
                          {item.changePercent > 0 ? '+' : ''}{item.changePercent.toFixed(1)}%
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    )
  }

  // Render the edit sidebar
  const renderSidebar = () => {
    if (!isEditing) return null

    const availablePeriods = getAvailablePeriods()
    const filteredAccounts = getFilteredAccounts()
    const usedAccountIds = previewData.accounts.map(acc => acc.id)
    const unusedAccounts = filteredAccounts.filter(acc => !usedAccountIds.includes(acc.id))

    const sidebarContent = (
      <>
        {/* Backdrop overlay */}
        <div 
          className="fixed inset-0 bg-black bg-opacity-25 z-40"
          onClick={handleCancelEdit}
        />
        
        {/* Right Sidebar */}
        <div className="fixed top-0 right-0 h-full w-80 bg-card shadow-2xl z-50 flex flex-col border-l border-gray-100">
          {showAccountsView ? (
            // Accounts Selection View
            <div className="flex flex-col h-full">
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowAccountsView(false)}
                    className="h-8 w-8 p-0 mr-2 text-muted-foreground hover:text-foreground hover:bg-muted"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                  <h2 className="text-base font-semibold text-foreground">Add Accounts</h2>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCancelEdit}
                  className="h-8 w-8 p-0 text-muted-foreground hover:text-muted-foreground hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Accounts Content */}
              <div className="flex-1 overflow-hidden flex flex-col">
                <div className="p-6 pb-4">
                  {/* Search Bar */}
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Search className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <Input
                      type="text"
                      placeholder="Search accounts..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 h-9 text-sm border-border focus:border-blue-500 focus:ring-1 focus:ring-blue-500 w-full"
                    />
                  </div>
                </div>

                {/* Available Accounts - Full Height */}
                <div className="flex-1 overflow-y-auto px-6 pb-6">
                  <div className="space-y-1">
                    {filteredAccounts.slice(0, 100).map((account) => {
                      const isAlreadyAdded = previewData.accounts.some(acc => acc.id === account.id)
                      return (
                        <button
                          key={account.id}
                          onClick={() => {
                            if (isAlreadyAdded) {
                              const accountToRemove = previewData.accounts.find(acc => acc.id === account.id)
                              if (accountToRemove) {
                                removeAccount(accountToRemove.id)
                              }
                            } else {
                              addAccount(account.id)
                            }
                          }}
                          className={`text-left w-full px-3 py-2 text-sm rounded-lg transition-colors ${
                            isAlreadyAdded 
                              ? 'text-blue-600 dark:text-blue-400 cursor-pointer bg-blue-50 dark:bg-blue-900/20/50' 
                              : 'text-muted-foreground hover:bg-muted hover:text-blue-600 dark:text-blue-400 cursor-pointer'
                          }`}
                          title={isAlreadyAdded ? 'Click to remove' : 'Click to add'}
                        >
                          <div className="flex items-center justify-between">
                            <span>{account.label}</span>
                            {isAlreadyAdded ? (
                              <X className="h-4 w-4 text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:text-blue-300" />
                            ) : (
                              <Plus className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                            )}
                          </div>
                        </button>
                      )
                    })}

                    {/* No Results Message */}
                    {searchQuery.trim() && filteredAccounts.length === 0 && (
                      <div className="text-center py-8 text-muted-foreground">
                        <p>No accounts found matching "{searchQuery}"</p>
                      </div>
                    )}

                    {/* No Accounts Available Message */}
                    {!searchQuery.trim() && filteredAccounts.length === 0 && (
                      <div className="text-center py-8 text-muted-foreground">
                        <p>No accounts available</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            // Main Settings View
            <>
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  <h2 className="text-base font-semibold text-foreground">GL Account Comparison Settings</h2>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCancelEdit}
                  className="h-8 w-8 p-0 text-muted-foreground hover:text-muted-foreground hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            <div className="p-6 space-y-8">
              {/* Chart Title */}
              <div className="space-y-3">
                <Label className="text-sm font-medium text-foreground">Title</Label>
                <Input
                  value={previewData.title}
                  onChange={(e) => updatePreviewData('title', e.target.value)}
                  placeholder="GL Account comparison title"
                  className="h-9 text-sm border-border focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Comparison Mode */}
              <div className="space-y-3">
                <Label className="text-sm font-medium text-foreground">Comparison Mode</Label>
                <Select
                  value={previewData.comparisonMode}
                  onValueChange={(value: 'previous' | 'next' | 'none') => updatePreviewData('comparisonMode', value)}
                >
                  <SelectTrigger className="h-9 text-sm border-border bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                    <SelectValue placeholder="Select comparison mode" />
                  </SelectTrigger>
                  <SelectContent className="bg-white border border-border shadow-lg">
                    <SelectItem value="previous">Previous Period</SelectItem>
                    <SelectItem value="next">Next Period</SelectItem>
                    <SelectItem value="none">No Comparison</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Selected Accounts */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium text-foreground">Selected Accounts</Label>
                  <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded">
                    {previewData.accounts.filter(acc => acc.enabled).length} selected
                  </span>
                </div>
                
                <div className="space-y-4">
                  {previewData.accounts.map((account) => (
                    <div key={account.id} className={`p-4 border rounded-lg transition-all ${
                      account.enabled 
                        ? 'border-blue-200 dark:border-blue-800 bg-white' 
                        : 'border-gray-100 bg-muted/50'
                    }`}>
                      {/* Account Header */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div
                            className="w-6 h-6 rounded border border-border hover:border-gray-400 transition-colors cursor-pointer"
                            style={{ backgroundColor: account.enabled ? account.color : '#e5e7eb' }}
                            onClick={() => {
                              // Color picker logic would go here
                            }}
                          />
                          <div>
                            <div className="text-sm font-medium text-foreground">
                              {account.label}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {/* Toggle */}
                          <button
                            onClick={() => updateAccount(account.id, { enabled: !account.enabled })}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                              account.enabled 
                                ? 'bg-blue-50 dark:bg-blue-900/200' 
                                : 'bg-gray-400'
                            }`}
                          >
                            <span
                              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                account.enabled ? 'translate-x-6' : 'translate-x-1'
                              }`}
                            />
                          </button>
                          {/* Remove button */}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => removeAccount(account.id)}
                            className="h-6 w-6 p-0 text-red-500 hover:text-red-700 hover:bg-red-50 dark:bg-red-900/20"
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add Accounts Button */}
                <Button 
                  variant="outline" 
                  className="w-full border-dashed border-border hover:border-blue-500 hover:bg-blue-50 dark:bg-blue-900/20 text-muted-foreground hover:text-blue-600 dark:text-blue-400"
                  onClick={() => setShowAccountsView(true)}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Accounts
                </Button>
              </div>

              <div className="h-px bg-secondary" />

              {/* Display Options */}
              <div className="space-y-4">
                <Label className="text-sm font-medium text-foreground">Display Options</Label>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Show Values</span>
                    <button
                      onClick={() => updatePreviewData('showValues', !previewData.showValues)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                        previewData.showValues 
                          ? 'bg-blue-50 dark:bg-blue-900/200' 
                          : 'bg-gray-400'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          previewData.showValues ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Show Percentages</span>
                    <button
                      onClick={() => updatePreviewData('showPercentages', !previewData.showPercentages)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                        previewData.showPercentages 
                          ? 'bg-blue-50 dark:bg-blue-900/200' 
                          : 'bg-gray-400'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          previewData.showPercentages ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>





                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground uppercase tracking-wide">Sort By</Label>
                      <Select
                        value={previewData.sortBy}
                        onValueChange={(value: 'value' | 'name' | 'change') => updatePreviewData('sortBy', value)}
                      >
                        <SelectTrigger className="h-9 text-sm border-border bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-white border border-border shadow-lg">
                          <SelectItem value="value">Value</SelectItem>
                          <SelectItem value="change">Change</SelectItem>
                          <SelectItem value="name">Name</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground uppercase tracking-wide">Order</Label>
                      <Select
                        value={previewData.sortOrder}
                        onValueChange={(value: 'asc' | 'desc') => updatePreviewData('sortOrder', value)}
                      >
                        <SelectTrigger className="h-9 text-sm border-border bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-white border border-border shadow-lg">
                          <SelectItem value="desc">High to Low</SelectItem>
                          <SelectItem value="asc">Low to High</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex justify-between gap-3 px-6 py-4 border-t border-gray-100 bg-muted">
            <Button
              variant="outline"
              onClick={handleCancelEdit}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveEdit}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
            >
              Save Changes
            </Button>
          </div>
          </>
          )}
        </div>
      </>
    )

    return createPortal(sidebarContent, document.body)
  }

  return (
    <div
      className={`group relative p-4 rounded-lg border-2 transition-all ${
        isSelected 
          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
          : isDropTarget
          ? 'border-green-400 bg-green-50 dark:bg-green-900/20 border-dashed'
          : 'border-transparent hover:border-border hover:bg-muted'
      } ${isDragging ? 'opacity-50 transform scale-95' : ''}`}
      onClick={onSelect}
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnter={onDragEnter}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      {/* Drag handle */}
      <div className="absolute top-2 left-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="flex-shrink-0 cursor-grab active:cursor-grabbing">
          {loggedIn && canEdit &&
          <GripVertical className="w-4 h-4 text-muted-foreground" />
          }
        </div>
      </div>

      {/* Edit and Delete buttons - appear on hover */}
      <div className="absolute top-2 right-2 z-10 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
        {loggedIn && canEdit &&
        <div>
          <Button
          variant="ghost"
          size="sm"
          onClick={handleEdit}
          className="h-8 w-8 p-0 hover:bg-secondary bg-white/80 backdrop-blur-sm"
        >
          <Edit className="h-4 w-4 text-muted-foreground" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onDelete(block.id)}
          className="h-8 w-8 p-0 hover:bg-red-50 dark:bg-red-900/20 bg-white/80 backdrop-blur-sm text-red-600 dark:text-red-400"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
        </div>

        }


      </div>

      {/* Chart */}
      <div className="min-h-[300px]">
        {isLoading ? (
          <div className="flex items-center justify-center h-[300px] bg-muted rounded-lg">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
              <p className="text-sm text-muted-foreground">Loading GL account data...</p>
            </div>
          </div>
        ) : (
          renderComparisonChart()
        )}
      </div>

      {/* Edit Sidebar */}
      {renderSidebar()}
    </div>
  )
} 