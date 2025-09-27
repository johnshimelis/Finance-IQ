import React, { useState } from 'react'
import { Settings, Trash2, Calculator, DollarSign, TrendingUp, Target, Activity, LayoutGrid, AlignHorizontalJustifyCenter } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn, formatCurrency } from '@/lib/utils'
import { IndividualMetricBlock, BaseBlock, GroupedMetricsBlock, MetricCategory } from '../../types/blocks'
import { type SelectedPeriod, type FinancialData } from '../../utils/financialDataService'
import { useFinanceData } from '../../contexts/FinanceDataContext'
import EditableContent from '../EditableContent'
import { Permissions } from '../../types/permissions'

interface GroupedMetricsBlockComponentProps {
  permissions: Permissions | null;
  block: GroupedMetricsBlock
  onUpdate: (block: GroupedMetricsBlock) => void
  onDelete: (blockId: string) => void
  isSelected?: boolean
  onSelect?: () => void
  onDragStart?: (e: React.DragEvent) => void
  onDragOver?: (e: React.DragEvent) => void
  onDrop?: (e: React.DragEvent) => void
  isDragging?: boolean
  selectedPeriod: SelectedPeriod
  financialData?: FinancialData | null
  isInColumn?: boolean
  loggedIn?: boolean
}

// Metric definitions for the grouped display
const metricDefinitions = {
  'revenue': {
    label: 'Revenue',
    icon: DollarSign,
    format: 'currency',
    color: 'text-green-600 dark:text-green-400',
    category: 'profitability' as MetricCategory
  },
  'gross-profit': {
    label: 'Gross Profit',
    icon: Calculator,
    format: 'currency',
    color: 'text-blue-600 dark:text-blue-400',
    category: 'profitability' as MetricCategory
  },
  'operating-profit': {
    label: 'Operating Profit',
    icon: TrendingUp,
    format: 'currency',
    color: 'text-purple-600',
    category: 'profitability' as MetricCategory
  },
  'profit-margin': {
    label: 'Profit Margin',
    icon: Target,
    format: 'percentage',
    color: 'text-orange-600',
    category: 'efficiency' as MetricCategory
  },
  'expense-ratio': {
    label: 'Expense Ratio',
    icon: Activity,
    format: 'percentage',
    color: 'text-red-600 dark:text-red-400',
    category: 'efficiency' as MetricCategory
  }
}

// Group metrics by category
const metricsByCategory: Record<string, [string, typeof metricDefinitions[keyof typeof metricDefinitions]][]> = {
  profitability: Object.entries(metricDefinitions).filter(([_, def]) => def.category === 'profitability'),
  efficiency: Object.entries(metricDefinitions).filter(([_, def]) => def.category === 'efficiency'),
  liquidity: Object.entries(metricDefinitions).filter(([_, def]) => def.category === 'liquidity'),
  growth: Object.entries(metricDefinitions).filter(([_, def]) => def.category === 'growth')
}

// Helper function to get metric category
const getMetricCategory = (metricType: string): MetricCategory => {
  return metricDefinitions[metricType as keyof typeof metricDefinitions]?.category || 'profitability'
}

// Same calculation logic as IndividualMetricBlockComponent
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

export default function GroupedMetricsBlockComponent({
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
  selectedPeriod,
  financialData,
  isInColumn = false,
  loggedIn = true
}: GroupedMetricsBlockComponentProps) {
  const [showSettings, setShowSettings] = useState(false)
  const { financialData: contextFinancialData } = useFinanceData()
  const canEdit = permissions?.canEdit;

  // Calculate metric values using the same logic as IndividualMetricBlockComponent
  const calculateMetricValue = (metricType: string): number => {
    const getCurrentPeriodKey = (period: SelectedPeriod): string => {
      const monthNames = [
        'january', 'february', 'march', 'april', 'may', 'june',
        'july', 'august', 'september', 'october', 'november', 'december'
      ]
      
      let month: string
      if (period.viewMode === 'quarterly') {
        const quarterStartMonths = {
          1: 0,  // January (Q1)
          2: 3,  // April (Q2) 
          3: 6,  // July (Q3)
          4: 9   // October (Q4)
        }
        month = monthNames[quarterStartMonths[period.activeQuarter]]
      } else {
        month = monthNames[parseInt(period.month) - 1]
      }
      
      return `${month}-${period.year}`
    }

    // Get current period data from context
    let currentPeriodData: any[] = []
    
    if (contextFinancialData) {
      const currentPeriodKey = getCurrentPeriodKey(selectedPeriod)
      const periodData = contextFinancialData[currentPeriodKey]
      
      if (periodData && periodData.length > 0) {
        currentPeriodData = periodData
          .filter(item => item.statement === 'Income Statement')
          .map(item => {
            const accountName = item.account_name || item.account || 'Unknown Account';
            const accountType = item.account_type || 'Expense';
            const balanceValue = item.balance || item.amount;
            
            return {
              ...item,
              account_name: accountName,
              account_type: accountType,
              balance: balanceValue
            };
          });
      } else {
        return 0
      }
    } else {
      return 0
    }

    if (currentPeriodData.length === 0) {
      return 0
    }

    // Apply classification rules
    const enriched = currentPeriodData
      .map(i => {
        const rule = classificationRules.find(r => 
          (r.isDefault && i.account_type === r.netSuiteType) ||
          (!r.isDefault && (
            i.account_name.toLowerCase().includes(r.name.toLowerCase()) ||
            i.account_name.toLowerCase().includes(r.abbreviation.toLowerCase()) ||
            (r.abbreviation === 'IINC' && i.account_name.toLowerCase().includes('interest income')) ||
            (r.abbreviation === 'IEXP' && i.account_name.toLowerCase().includes('interest expense')) ||
            (r.abbreviation === 'TEXP' && i.account_name.toLowerCase().includes('tax'))
          ))
        )
        
        if (!rule) return null

        const raw = parseFloat(i.balance) || 0
        const value = rule.normalBalance === 'Credit' ? -raw : raw
        
        return { 
          ...i, 
          classCode: rule.abbreviation, 
          signedValue: value
        }
      })
      .filter(Boolean) as Array<any>

    // Calculate totals
    const sum = (codes: string[]) =>
      enriched.filter(i => codes.includes(i.classCode)).reduce((acc, i) => acc + i.signedValue, 0)

    const sectionMap: Record<string, string[]> = {
      REVENUE: ['INC'],
      COGS: ['COGS', 'CDEP'],
      OPEX: ['OPEX', 'EDEP', 'AMT'],
      OTHER_INCOME: ['IINC', 'OINC'],
      OTHER_EXPENSES: ['IEXP', 'OEXP'],
      TAX: ['TEXP'],
    }

    const revenueTotal = sum(sectionMap.REVENUE)
    const cogsTotal = sum(sectionMap.COGS)
    const grossProfit = revenueTotal - cogsTotal
    const opexTotal = sum(sectionMap.OPEX)
    const operatingIncome = grossProfit - opexTotal
    const otherIncomeTotal = sum(sectionMap.OTHER_INCOME)
    const otherExpensesTotal = sum(sectionMap.OTHER_EXPENSES)
    const incomeBeforeTax = operatingIncome + otherIncomeTotal - otherExpensesTotal
    const taxTotal = sum(sectionMap.TAX)
    const netIncome = incomeBeforeTax - taxTotal

    // Return the appropriate metric
    switch (metricType) {
      case 'revenue':
        return revenueTotal
      case 'gross-profit':
        return grossProfit
      case 'operating-profit':
        return operatingIncome
      case 'profit-margin':
        return revenueTotal > 0 ? (netIncome / revenueTotal) * 100 : 0
      case 'expense-ratio':
        return revenueTotal > 0 ? (opexTotal / revenueTotal) * 100 : 0
      default:
        return 0
    }
  }

  const formatValue = (value: number, format: string) => {
    switch (format) {
      case 'currency':
        return new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD',
          minimumFractionDigits: 0,
          maximumFractionDigits: 0
        }).format(value)
      case 'percentage':
        return `${value.toFixed(1)}%`
      default:
        return value.toString()
    }
  }

    return (
    <div
      className={cn(
        "@container group relative",
        isSelected && "ring-2 ring-blue-500",
        isDragging && "opacity-50"
      )}
      onClick={onSelect}
      draggable={true}
      onDragStart={(e) => {
        console.log("Grouped metrics drag start:", block.id)
        if (onDragStart) onDragStart(e)
      }}
      onDragOver={(e) => {
        e.preventDefault()
        if (onDragOver) onDragOver(e)
      }}
      onDrop={(e) => {
        e.preventDefault()
        console.log("Grouped metrics drop:", block.id)
        if (onDrop) onDrop(e)
      }}
    >
      {/* Settings/Delete Controls */}
      {isSelected && loggedIn && (
        <div className="absolute -top-4 right-2 flex gap-1 z-10">
          <Button
            size="sm"
            variant="outline"
            className="h-8 w-8 p-0 bg-card shadow rounded-full"
            onClick={(e) => {
              e.stopPropagation()
              setShowSettings(!showSettings)
            }}
            onMouseDown={(e) => {
              e.stopPropagation()
              e.preventDefault()
            }}
          >
            <Settings className="h-4 w-4" />
          </Button>
          { canEdit &&
          <Button
            size="sm"
            variant="outline"
            className="h-8 w-8 p-0 bg-card shadow rounded-full"
            onClick={(e) => {
              e.stopPropagation()
              onDelete(block.id)
            }}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
          }
        </div>
      )}

      <div className="bg-card rounded-lg p-2">
        {/* Header */}
        <div className="mb-4 flex justify-between items-center">
          <h3 className="text-base @sm:text-lg font-semibold text-foreground">{block.title || "Financial Metrics"}</h3>

          {/* Layout Controls - Only show when selected */}
          {isSelected && (
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                className={cn(
                  "h-7 w-7 p-0",
                  block.layout === 'grid' && "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400"
                )}
                onClick={(e) => {
                  e.stopPropagation()
                  onUpdate({ ...block, layout: 'grid' })
                }}
                title="Grid layout"
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className={cn(
                  "h-7 w-7 p-0",
                  block.layout === 'row' && "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400"
                )}
                onClick={(e) => {
                  e.stopPropagation()
                  onUpdate({ ...block, layout: 'row' })
                }}
                title="Row layout"
              >
                <AlignHorizontalJustifyCenter className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
        
        {/* Auto-adjusting Metrics Grid */}
        <div className={cn(
          "grid gap-3",
          block.layout === 'row' ? "grid-cols-1" :
          (block.metricsToShow?.length || 0) === 1 ? "grid-cols-1" :
          (block.metricsToShow?.length || 0) === 2 ? "grid-cols-1 @sm:grid-cols-2" :
          (block.metricsToShow?.length || 0) === 3 ? "grid-cols-1 @sm:grid-cols-2 @lg:grid-cols-3" :
          "grid-cols-1 @sm:grid-cols-2 @lg:grid-cols-3 @xl:grid-cols-4"
        )}>
          
          {(block.metricsToShow || []).map((metricType) => {
            const metric = metricDefinitions[metricType as keyof typeof metricDefinitions]
            if (!metric) return null
            
            const IconComponent = metric.icon
            const value = calculateMetricValue(metricType)
            
            // Get category for styling
            const category = getMetricCategory(metricType)
            const categoryColors = {
              profitability: { bg: "bg-green-50 dark:bg-green-900/20", icon: "text-green-600 dark:text-green-400", iconBg: "bg-green-100" },
              efficiency: { bg: "bg-blue-50 dark:bg-blue-900/20", icon: "text-blue-600 dark:text-blue-400", iconBg: "bg-blue-100" },
              liquidity: { bg: "bg-purple-50 dark:bg-purple-900/20", icon: "text-purple-600 dark:text-purple-400", iconBg: "bg-purple-100" },
              growth: { bg: "bg-orange-50 dark:bg-orange-900/20", icon: "text-orange-600 dark:text-orange-400", iconBg: "bg-orange-100" },
              default: { bg: "bg-muted", icon: "text-muted-foreground", iconBg: "bg-secondary" }
            }
            
            const colors = categoryColors[category] || categoryColors.default
            
            return (
              <div 
                key={metricType} 
                className={cn(
                  "rounded-lg p-3", 
                  colors.bg,
                  block.layout === 'row' ? "flex items-center justify-between" : ""
                )}
              >
                <div className={cn(
                  "flex", 
                  block.layout === 'row' ? "items-center gap-3" : "flex-col"
                )}>
                  <div className="flex items-center gap-2 mb-1">
                    <div className={cn("p-2 rounded-full", colors.iconBg)}>
                      <IconComponent className={cn("h-4 w-4", colors.icon)} />
                    </div>
                    <div className="text-xs @sm:text-sm font-medium text-muted-foreground">{metric.label}</div>
                  </div>
                  
                  <div className={cn(
                    "font-bold text-foreground",
                    block.layout === 'row' ? "text-lg @sm:text-xl ml-auto" : "text-xl @sm:text-2xl mt-1"
                  )}>
                    {formatValue(value, metric.format)}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
        
        <div className="mt-3 text-xs text-muted-foreground text-right">
          {selectedPeriod.month}/{selectedPeriod.year}
        </div>
        
        {/* Settings Panel */}
        {showSettings && (
          <div className="mt-4 pt-4 border-t border-border">
            <div className="mb-3">
              <h4 className="text-xs @sm:text-sm font-medium mb-2">Select metrics to display:</h4>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(metricsByCategory).map(([category, metrics]) => (
                  <div key={category} className="space-y-1">
                    <h5 className="text-xs font-semibold text-muted-foreground uppercase">{category}</h5>
                    {metrics.map(([key, def]) => (
                      <label key={key} className="flex items-center gap-1 hover:bg-muted px-2 py-1 rounded">
                        <input
                          type="checkbox"
                          checked={(block.metricsToShow || []).includes(key)}
                          onChange={(e) => {
                            const currentMetrics = block.metricsToShow || []
                            const newMetrics = e.target.checked
                              ? [...currentMetrics, key]
                              : currentMetrics.filter(m => m !== key)
                            onUpdate({ ...block, metricsToShow: newMetrics })
                          }}
                          className="rounded"
                        />
                        <span className="text-xs @sm:text-sm">{def.label}</span>
                      </label>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
} 