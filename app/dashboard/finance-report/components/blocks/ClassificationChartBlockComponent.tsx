import React from 'react'
import { BarChart, XAxis, YAxis, Tooltip, Bar, ResponsiveContainer, LabelList } from 'recharts'
import { ClassificationChartBlock } from '../../types/blocks'
import { type FinancialData, type SelectedPeriod } from '../../utils/financialDataService'
import { Button } from '@/components/ui/button'
import { GripVertical, Trash2, Edit, BarChart as BarChartIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import EditableContent from '../EditableContent'
import { useFinanceData } from '../../contexts/FinanceDataContext'

// Classification rules with normal balance for sign inference
const classificationRules = [
  { name: 'Income', abbreviation: 'INC', netSuiteType: 'Income', isDefault: true, normalBalance: 'Credit' },
  { name: 'Cost of Goods Sold', abbreviation: 'COGS', netSuiteType: 'COGS', isDefault: true, normalBalance: 'Debit' },
  { name: 'Operating Expenses', abbreviation: 'OPEX', netSuiteType: 'Expense', isDefault: true, normalBalance: 'Debit' }
]

interface ClassificationChartBlockComponentProps {
  block: ClassificationChartBlock
  onUpdate: (block: ClassificationChartBlock) => void
  onDelete: (blockId: string) => void
  isSelected?: boolean
  onSelect?: () => void
  onDragStart?: (e: React.DragEvent) => void
  onDragOver?: (e: React.DragEvent) => void
  onDrop?: (e: React.DragEvent) => void
  isDragging?: boolean
  financialData: any
  selectedPeriod: SelectedPeriod
  isInColumn?: boolean
}

export default function ClassificationChartBlockComponent({
  block,
  onUpdate,
  onDelete,
  isSelected = false,
  onSelect,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging = false,
  financialData: _financialData,
  selectedPeriod,
  isInColumn = false,
}: ClassificationChartBlockComponentProps) {
  // Get financial data from the context
  const { financialData } = useFinanceData()
  
  // Helper to get the current period key in the format stored in the data
  const getCurrentPeriodKey = (period: SelectedPeriod): string => {
    const monthNames = [
      'january', 'february', 'march', 'april', 'may', 'june',
      'july', 'august', 'september', 'october', 'november', 'december'
    ]
    
    // For quarterly view, use the first month of the quarter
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
      // For monthly view, use the selected month
      month = monthNames[parseInt(period.month) - 1]
    }
    
    return `${month}-${period.year}`
  }

  // Process the data for the chart
  const processChartData = () => {
    if (!financialData) return []

    const periodKey = getCurrentPeriodKey(selectedPeriod)
    const monthData = financialData[periodKey]

    if (!monthData || !Array.isArray(monthData) || monthData.length === 0) {
      console.log('No data available for period:', periodKey)
      return []
    }

    // Filter for income statement items and process them
    const relevantData = monthData
      .filter(item => item.statement === 'income' || item.statement === 'Income Statement')
      .map(item => {
        // Get account info
        const accountName = item.account_name || item.account || 'Unknown'
        const accountType = item.account_type || item.type || 'Expense'

        // Find the classification rule
        const ruleCandidates = classificationRules.filter(r => r.netSuiteType === accountType)
        let rule = ruleCandidates.find(r => !r.isDefault && accountName.toLowerCase().includes(r.name.toLowerCase()))
        if (!rule) rule = ruleCandidates.find(r => r.isDefault)
        if (!rule) return null

        // Parse the amount/balance value
        let rawValue: number
        if (typeof item.balance === 'string') {
          rawValue = parseFloat(item.balance.replace(/,/g, '')) || 0
        } else if (typeof item.balance === 'number') {
          rawValue = item.balance
        } else if (typeof item.amount === 'string') {
          rawValue = parseFloat(item.amount.replace(/,/g, '')) || 0
        } else if (typeof item.amount === 'number') {
          rawValue = item.amount
        } else {
          rawValue = 0
        }

        // Apply the correct sign based on normal balance
        const signedValue = rule.normalBalance === 'Credit' ? -rawValue : rawValue

        // Determine the type for filtering
        let itemType = ''
        if (accountType === 'Income') itemType = 'revenue'
        else if (accountType === 'COGS') itemType = 'cost_of_goods_sold'
        else if (accountType === 'Expense') itemType = 'expense'

        return {
          name: accountName,
          value: Math.abs(signedValue), // Use absolute value for display
          type: itemType
        }
      })
      .filter((item): item is NonNullable<typeof item> => {
        if (!item) return false
        if (!block.classification) return false
        return item.type === block.classification.toLowerCase()
      })

    // Group by account name and sum values
    const groupedData = relevantData.reduce((acc: Record<string, number>, item) => {
      acc[item.name] = (acc[item.name] || 0) + item.value
      return acc
    }, {})

    // Convert to array and sort by value
    return Object.entries(groupedData)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
  }

  const chartData = processChartData()

  const handleTitleChange = (newTitle: string) => {
    onUpdate({ ...block, title: newTitle })
  }
  
  const formatCurrencyLabel = (value: number) => {
    return `$${value.toLocaleString()}`
  }

  const formatValueForAxis = (value: number) => {
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`
    }
    if (value >= 1000) {
      return `$${(value / 1000).toFixed(0)}K`
    }
    return `$${value.toLocaleString()}`
  }

  if (!chartData || chartData.length === 0) {
    return (
      <div
        className={cn(
          'group relative p-4 rounded-lg border-2 transition-all',
          isSelected
            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
            : 'border-transparent hover:border-border hover:bg-muted',
          isDragging ? 'opacity-50' : ''
        )}
        onClick={onSelect}
        draggable
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDrop={onDrop}
      >
        <div className="flex items-start gap-3">
          <div
            className="flex-shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <GripVertical className="w-4 h-4 text-muted-foreground" />
          </div>

          <div className="flex-1">
            <div className="flex justify-between items-center mb-4">
              <EditableContent
                initialValue={block.title}
                onSave={handleTitleChange}
                className="text-base font-medium text-muted-foreground"
                isTitle={true}
              />
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button size="sm" variant="ghost" className="h-7 w-7 p-0">
                  <Edit className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={(e) => {
                    e.stopPropagation()
                    onDelete(block.id)
                  }}
                  className="h-7 w-7 p-0 text-red-500 hover:bg-red-50 dark:bg-red-900/20"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
            
            <div className="text-center py-10 px-4 bg-muted rounded-lg border border-dashed">
              <BarChartIcon className="mx-auto h-12 w-12 text-gray-300" />
              <p className="mt-4 text-sm text-muted-foreground">No data available for the selected period.</p>
              <p className="mt-1 text-xs text-muted-foreground">Please select a different period or check the classification settings.</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className={cn(
        'group relative p-4 rounded-lg border-2 transition-all',
        isSelected
          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
          : 'border-transparent hover:border-border hover:bg-muted',
        isDragging ? 'opacity-50' : ''
      )}
      onClick={onSelect}
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <div className="flex items-start gap-3">
        <div
          className="flex-shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <GripVertical className="w-4 h-4 text-muted-foreground" />
        </div>

        <div className="flex-1">
          <div className="flex justify-between items-center mb-4">
            <EditableContent
              initialValue={block.title}
              onSave={handleTitleChange}
              className="text-base font-medium text-muted-foreground"
              isTitle={true}
            />
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button size="sm" variant="ghost" className="h-7 w-7 p-0">
                <Edit className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={(e) => {
                  e.stopPropagation()
                  onDelete(block.id)
                }}
                className="h-7 w-7 p-0 text-red-500 hover:bg-red-50 dark:bg-red-900/20"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
          
          <div className="mt-2">
            <ResponsiveContainer width="100%" height={chartData.length * 50 + 40}>
              <BarChart
                layout="vertical"
                data={chartData}
                margin={{ top: 20, right: 120, left: 10, bottom: 5 }}
              >
                <XAxis 
                  type="number" 
                  tickFormatter={formatValueForAxis}
                  axisLine={false}
                  tickLine={false}
                  orientation="top"
                  tick={{ fontSize: 12, fill: '#6b7280' }}
                />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={180}
                  tick={{ fontSize: 14, fill: '#374151' }}
                  axisLine={false}
                  tickLine={false}
                  textAnchor="start"
                  dx={-185}
                />
                <Tooltip 
                  formatter={(value: number) => [`$${value.toLocaleString()}`, 'Amount']}
                  cursor={{ fill: 'rgba(239, 246, 255, 0.5)' }}
                />
                <Bar 
                  dataKey="value" 
                  fill="#60A5FA" 
                  barSize={30} 
                  radius={[0, 4, 4, 0]}
                >
                  <LabelList
                    dataKey="value"
                    position="right"
                    formatter={formatCurrencyLabel}
                    style={{ 
                      fontSize: '14px', 
                      fill: '#1f2937',
                      fontWeight: 500 
                    }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}
