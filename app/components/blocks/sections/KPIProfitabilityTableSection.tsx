import React, { useState, useMemo } from 'react'
import EditableContent from '../EditableContent'
import { useFinanceData } from '@/app/finance-report/contexts/FinanceDataContext'
import { type SelectedPeriod } from '@/app/components/blocks/utils/financialDataService'
import { calculateProfitabilityMetrics, formatCurrency, formatPercentage } from '@/app/dashboard/utils/profitabilityUtils'
import { ArrowUp, ArrowDown, TrendingUp, DollarSign, Table } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface KPIProfitabilityTableSectionProps {
  canEdit: boolean
  loggedIn: boolean
  title: string
  description: string
  reportData: any
  onContentChange: (field: string, value: string) => void
  financialData: any
  chartData: any[]
  selectedPeriod: SelectedPeriod
  tableConfig?: {
    metricsToShow?: string[]
    showSummary?: boolean
    showTable?: boolean
    dateRange?: {
      startMonth?: string
      endMonth?: string
    }
  }
  onDataUpdate?: (tableData: any[]) => void
  savedTableData?: any[]
}

// KPI metric interface
interface KPIMetric {
  id: string
  name: string
  value: string
  change?: string
  direction?: 'up' | 'down'
  status?: 'positive' | 'negative'
  description: string
}

// Income entry interface to match profitability utils
interface IncomeEntry {
  balance: string;
  date: string;
  account_type: string;
  abbr?: string;
  statement?: string;
  [key: string]: any;
}

export default function KPIProfitabilityTableSection({
  canEdit,
  loggedIn = true,
  title,
  description,
  reportData,
  onContentChange,
  financialData,
  chartData,
  selectedPeriod,
  tableConfig = {},
  onDataUpdate,
  savedTableData
}: KPIProfitabilityTableSectionProps) {
  const { financialData: contextFinancialDataFromHook } = useFinanceData()
  const [hoveredMetric, setHoveredMetric] = useState<string | null>(null)

  // Use prop financialData if provided (from dashboard), otherwise use context (from report)
  const contextFinancialData = financialData || contextFinancialDataFromHook

  // Helper to parse month-year key format
  const parseMonthYearKey = (key: string) => {
    const [monthName, year] = key.split('-')
    const monthNames = ['january', 'february', 'march', 'april', 'may', 'june', 
                       'july', 'august', 'september', 'october', 'november', 'december']
    const monthIndex = monthNames.indexOf(monthName.toLowerCase())
    
    if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
      return null
    }
    
    return {
      monthName: monthName.charAt(0).toUpperCase() + monthName.slice(1),
      year: parseInt(year),
      date: new Date(parseInt(year), monthIndex)
    }
  }

  // Get data for the selected date range
  const getFilteredData = () => {
    if (!contextFinancialData) return []
    
    const startMonth = tableConfig.dateRange?.startMonth
    const endMonth = tableConfig.dateRange?.endMonth
    
    if (!startMonth || !endMonth) return []
    
    // Get all month keys and sort them chronologically
    const allMonths = Object.keys(contextFinancialData)
      .filter(key => {
        const parts = key.split('-')
        return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]))
      })
      .map(key => {
        const parsed = parseMonthYearKey(key)
        return parsed ? { key, ...parsed } : null
      })
      .filter(item => item !== null)
      .sort((a, b) => a!.date.getTime() - b!.date.getTime())
    
    // Find start and end indices
    const startIndex = allMonths.findIndex(item => item!.key === startMonth)
    const endIndex = allMonths.findIndex(item => item!.key === endMonth)
    
    if (startIndex === -1 || endIndex === -1) return []
    
    // Return the filtered range
    return allMonths.slice(startIndex, endIndex + 1).map(item => item!)
  }

  // Calculate profitability metrics for each month in the range
  const chartDataPoints = useMemo(() => {
    const filteredData = getFilteredData()
    
    return filteredData.map(monthInfo => {
      const monthData = contextFinancialData?.[monthInfo.key] || []
      // Convert to IncomeEntry format
      const formattedData: IncomeEntry[] = monthData
        .filter(item => item.balance !== undefined && item.account_type !== undefined)
        .map(item => ({
          balance: item.balance || '0',
          date: item.date || new Date().toISOString(),
          account_type: item.account_type || '',
          statement: item.statement,
          abbr: item.abbr
        }))
      
      const metrics = calculateProfitabilityMetrics(formattedData)
      
      return {
        month: monthInfo.monthName,
        year: monthInfo.year,
        period: `${monthInfo.monthName} ${monthInfo.year}`,
        revenue: metrics.revenue,
        grossProfit: metrics.grossProfit,
        operatingProfit: metrics.operatingProfit,
        grossProfitMargin: metrics.grossProfitMargin,
        operatingProfitMargin: metrics.operatingProfitMargin,
        netIncomeMargin: metrics.operatingProfitMargin, // Using operating profit margin as net income margin
      }
    })
  }, [contextFinancialData, tableConfig.dateRange])

  // Data persistence logic - capture table data for persistence
  React.useEffect(() => {
    if (chartDataPoints && chartDataPoints.length > 0 && onDataUpdate) {
      onDataUpdate(chartDataPoints)
    }
  }, [chartDataPoints, onDataUpdate])

  // If we have saved data, use it instead of calculating
  const dataToUse = savedTableData && savedTableData.length > 0 ? savedTableData : chartDataPoints;

  // Calculate current period metrics for KPI cards
  const currentPeriodMetrics = useMemo(() => {
    // If we have saved data, use it directly
    if (savedTableData && savedTableData.length > 0) {
      const latestPeriod = savedTableData[savedTableData.length - 1];
      const previousPeriod = savedTableData.length > 1 ? savedTableData[savedTableData.length - 2] : null;
      
      // Helper function to calculate change
      const calculateChange = (current: number, previous: number | null): {
        value: number;
        direction: 'up' | 'down';
        status: 'positive' | 'negative';
      } | null => {
        if (previous === null || previous === 0) return null
        const change = ((current - previous) / Math.abs(previous)) * 100
        return {
          value: Math.abs(change),
          direction: (change >= 0 ? 'up' : 'down') as 'up' | 'down',
          status: (change >= 0 ? 'positive' : 'negative') as 'positive' | 'negative'
        }
      }
      
      return {
        revenue: {
          id: 'revenue',
          name: 'Revenue',
          value: formatCurrency(latestPeriod.revenue),
          change: previousPeriod ? calculateChange(latestPeriod.revenue, previousPeriod.revenue) : null,
          description: 'Total revenue generated'
        },
        grossProfit: {
          id: 'grossProfit',
          name: 'Gross Profit',
          value: formatCurrency(latestPeriod.grossProfit),
          change: previousPeriod ? calculateChange(latestPeriod.grossProfit, previousPeriod.grossProfit) : null,
          description: 'Revenue minus cost of goods sold'
        },
        operatingProfit: {
          id: 'operatingProfit',
          name: 'Operating Profit',
          value: formatCurrency(latestPeriod.operatingProfit),
          change: previousPeriod ? calculateChange(latestPeriod.operatingProfit, previousPeriod.operatingProfit) : null,
          description: 'Gross profit minus operating expenses'
        },
        grossProfitMargin: {
          id: 'grossProfitMargin',
          name: 'Gross Profit Margin',
          value: formatPercentage(latestPeriod.grossProfitMargin),
          change: previousPeriod ? calculateChange(latestPeriod.grossProfitMargin, previousPeriod.grossProfitMargin) : null,
          description: 'Gross profit as percentage of revenue'
        },
        operatingProfitMargin: {
          id: 'operatingProfitMargin',
          name: 'Operating Profit Margin',
          value: formatPercentage(latestPeriod.operatingProfitMargin),
          change: previousPeriod ? calculateChange(latestPeriod.operatingProfitMargin, previousPeriod.operatingProfitMargin) : null,
          description: 'Operating profit as percentage of revenue'
        }
      };
    }
    
    const filteredData = getFilteredData()
    if (filteredData.length === 0) return null
    
    // Get the latest period's data
    const latestPeriod = filteredData[filteredData.length - 1]
    const currentData = contextFinancialData?.[latestPeriod.key] || []
    const currentFormattedData: IncomeEntry[] = currentData
      .filter(item => item.balance !== undefined && item.account_type !== undefined)
      .map(item => ({
        balance: item.balance || '0',
        date: item.date || new Date().toISOString(),
        account_type: item.account_type || '',
        statement: item.statement,
        abbr: item.abbr
      }))
    const currentMetrics = calculateProfitabilityMetrics(currentFormattedData)
    
    // Get previous period for comparison
    let previousMetrics = null
    if (filteredData.length > 1) {
      const previousPeriod = filteredData[filteredData.length - 2]
      const previousData = contextFinancialData?.[previousPeriod.key] || []
      const previousFormattedData: IncomeEntry[] = previousData
        .filter(item => item.balance !== undefined && item.account_type !== undefined)
        .map(item => ({
          balance: item.balance || '0',
          date: item.date || new Date().toISOString(),
          account_type: item.account_type || '',
          statement: item.statement,
          abbr: item.abbr
        }))
      previousMetrics = calculateProfitabilityMetrics(previousFormattedData)
    }
    
    // Helper function to calculate change
    const calculateChange = (current: number, previous: number | null): {
      value: number;
      direction: 'up' | 'down';
      status: 'positive' | 'negative';
    } | null => {
      if (previous === null || previous === 0) return null
      const change = ((current - previous) / Math.abs(previous)) * 100
      return {
        value: Math.abs(change),
        direction: (change >= 0 ? 'up' : 'down') as 'up' | 'down',
        status: (change >= 0 ? 'positive' : 'negative') as 'positive' | 'negative'
      }
    }
    
    const revenueChange = calculateChange(currentMetrics.revenue, previousMetrics?.revenue || null)
    const grossProfitChange = calculateChange(currentMetrics.grossProfit, previousMetrics?.grossProfit || null)
    const operatingProfitChange = calculateChange(currentMetrics.operatingProfit, previousMetrics?.operatingProfit || null)
    const grossMarginChange = calculateChange(currentMetrics.grossProfitMargin, previousMetrics?.grossProfitMargin || null)
    const operatingMarginChange = calculateChange(currentMetrics.operatingProfitMargin, previousMetrics?.operatingProfitMargin || null)
    
    return {
      revenue: {
        id: 'revenue',
        name: 'Revenue',
        value: formatCurrency(currentMetrics.revenue),
        change: revenueChange ? `${revenueChange.value.toFixed(1)}%` : undefined,
        direction: revenueChange?.direction,
        status: revenueChange?.status,
        description: 'Total revenue from all sources'
      },
      grossProfit: {
        id: 'grossProfit',
        name: 'Gross Profit',
        value: formatCurrency(currentMetrics.grossProfit),
        change: grossProfitChange ? `${grossProfitChange.value.toFixed(1)}%` : undefined,
        direction: grossProfitChange?.direction,
        status: grossProfitChange?.status,
        description: 'Revenue minus cost of goods sold'
      },
      operatingProfit: {
        id: 'operatingProfit',
        name: 'Operating Profit',
        value: formatCurrency(currentMetrics.operatingProfit),
        change: operatingProfitChange ? `${operatingProfitChange.value.toFixed(1)}%` : undefined,
        direction: operatingProfitChange?.direction,
        status: operatingProfitChange?.status,
        description: 'Gross profit minus operating expenses'
      },
      grossProfitMargin: {
        id: 'grossProfitMargin',
        name: 'Gross Profit Margin',
        value: formatPercentage(currentMetrics.grossProfitMargin),
        change: grossMarginChange ? `${grossMarginChange.value.toFixed(1)}%` : undefined,
        direction: grossMarginChange?.direction,
        status: grossMarginChange?.status,
        description: 'Gross profit as percentage of revenue'
      },
      operatingProfitMargin: {
        id: 'operatingProfitMargin',
        name: 'Operating Profit Margin',
        value: formatPercentage(currentMetrics.operatingProfitMargin),
        change: operatingMarginChange ? `${operatingMarginChange.value.toFixed(1)}%` : undefined,
        direction: operatingMarginChange?.direction,
        status: operatingMarginChange?.status,
        description: 'Operating profit as percentage of revenue'
      }
    }
  }, [contextFinancialData, tableConfig.dateRange])

  // Get enabled metrics from config
  const enabledMetrics = tableConfig.metricsToShow || ['revenue', 'grossProfit', 'operatingProfit', 'grossProfitMargin', 'operatingProfitMargin']

  return (
    <div className="space-y-2">
      {/* Header Section */}
      <div className="space-y-2">
        <div className="text-xl font-semibold text-foreground">
          {canEdit ? (
            <EditableContent
              loggedIn={loggedIn}
              canEdit={canEdit}
              initialValue={title}
              onSave={(value: string) => onContentChange('kpiProfitabilityTableTitle', value)}
              className="text-xl font-semibold text-foreground"
              isTitle={true}
              richText={false}
            />
          ) : (
            title
          )}
        </div>
        {description && (
          <div className="text-sm text-muted-foreground">
            {canEdit ? (
              <EditableContent
                canEdit={canEdit}
                loggedIn={loggedIn}
                initialValue={description}
                onSave={(value: string) => onContentChange('kpiProfitabilityTableDescription', value)}
                className="text-sm text-muted-foreground"
                isTitle={false}
                richText={false}
              />
            ) : (
              description
            )}
          </div>
        )}
      </div>

      {/* Data Table */}
      {tableConfig.showTable !== false && (
        <Card>
          <CardContent className="pt-0">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-muted">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Period
                    </th>
                    {enabledMetrics.includes('revenue') && (
                      <th className="px-6 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Revenue
                      </th>
                    )}
                    {enabledMetrics.includes('grossProfit') && (
                      <th className="px-6 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Gross Profit
                      </th>
                    )}
                    {enabledMetrics.includes('operatingProfit') && (
                      <th className="px-6 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Operating Profit
                      </th>
                    )}
                    {enabledMetrics.includes('grossProfitMargin') && (
                      <th className="px-6 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Gross Margin
                      </th>
                    )}
                    {enabledMetrics.includes('operatingProfitMargin') && (
                      <th className="px-6 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Operating Margin
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="bg-background dark:bg-background divide-y divide-border dark:divide-border">
                  {dataToUse.map((dataPoint, index) => (
                    <tr key={index} className="hover:bg-muted">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-foreground">
                        {dataPoint.period}
                      </td>
                      {enabledMetrics.includes('revenue') && (
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground text-right">
                          {formatCurrency(dataPoint.revenue)}
                        </td>
                      )}
                      {enabledMetrics.includes('grossProfit') && (
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground text-right">
                          {formatCurrency(dataPoint.grossProfit)}
                        </td>
                      )}
                      {enabledMetrics.includes('operatingProfit') && (
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground text-right">
                          {formatCurrency(dataPoint.operatingProfit)}
                        </td>
                      )}
                      {enabledMetrics.includes('grossProfitMargin') && (
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground text-right">
                          {formatPercentage(dataPoint.grossProfitMargin)}
                        </td>
                      )}
                      {enabledMetrics.includes('operatingProfitMargin') && (
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground text-right">
                          {formatPercentage(dataPoint.operatingProfitMargin)}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>

              {dataToUse.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <DollarSign className="h-12 w-12 mx-auto mb-2 text-muted-foreground" />
                  <p>No profitability data available for the selected period</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
} 
