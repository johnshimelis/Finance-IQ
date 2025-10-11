import React, { useState, useEffect } from 'react'
import { useFinanceData } from '@/app/finance-report/contexts/FinanceDataContext'
import { SelectedPeriod } from '@/app/components/blocks/utils/financialDataService'
import { 
  AreaChart, 
  BarChart, 
  LineChart, 
  ComposedChart,
  Line, 
  Bar, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts'
import { calculateLiquidityMetrics } from '@/app/dashboard/utils/liquidityUtils'
import EditableContent from '../EditableContent'

interface MetricData {
  id: string
  label: string
  chartType: "line" | "bar" | "area"
  data: Array<{
    date: string
    value: number
    month: number
    year: number
    shortDate: string
    isYearly?: boolean
  }>
  color: string
}

interface ChartConfig {
  chartType?: 'line' | 'bar' | 'area'
  chartColor?: string
  showLegend?: boolean
  showGrid?: boolean
  metricsToShow?: string[]
  dateRange?: {
    startDate?: string
    endDate?: string
    startMonth?: string
    endMonth?: string
  }
  frequency?: string
  metricsConfig?: Record<string, { chartType: string; color: string }>
}

interface KPILiquidityChartSectionProps {
  canEdit: boolean
  loggedIn: boolean
  title: string
  description: string
  reportData: any
  onContentChange: (field: string, value: string) => void
  financialData: any
  chartData: any[]
  selectedPeriod: SelectedPeriod
  chartConfig?: ChartConfig
  onDataUpdate?: (chartData: any[]) => void
  savedChartData?: any[]
}

// Default color for metrics if not specified in config
const getMetricColor = (metricId: string) => {
  const colors: Record<string, string> = {
    currentRatio: '#3b82f6', // Blue 500
    quickRatio: '#2563eb',   // Blue 600
    cashRatio: '#0ea5e9',    // Sky 500
    default: '#60a5fa'       // Blue 400
  }
  
  return colors[metricId] || colors.default
}

export default function KPILiquidityChartSection({ 
  canEdit,
  loggedIn = true,
  title,
  description,
  reportData,
  onContentChange,
  financialData,
  chartData,
  selectedPeriod,
  chartConfig,
  onDataUpdate,
  savedChartData
}: KPILiquidityChartSectionProps) {
  const { financialData: contextFinancialDataFromHook } = useFinanceData()
  const [metricsData, setMetricsData] = useState<MetricData[]>([])

  // Use prop financialData if provided (from dashboard), otherwise use context (from report)
  const contextFinancialData = financialData || contextFinancialDataFromHook

  useEffect(() => {
    // If we have saved data, use it instead of calculating
    if (savedChartData && savedChartData.length > 0) {
      setMetricsData(savedChartData);
      return;
    }

    if (!contextFinancialData) return
    
    // Generate data for each metric
    const currentRatioData = generateMetricData('currentRatio')
    const quickRatioData = generateMetricData('quickRatio')
    const cashRatioData = generateMetricData('cashRatio')
    
    // Filter metrics based on config
    const filteredMetrics = [currentRatioData, quickRatioData, cashRatioData]
      .filter(metric => {
        if (!chartConfig?.metricsToShow) return true
        return chartConfig.metricsToShow.includes(metric.id)
      })
    
    setMetricsData(filteredMetrics)
  }, [contextFinancialData, chartConfig, selectedPeriod, savedChartData])

  // Data persistence logic - capture chart data for persistence
  useEffect(() => {
    if (metricsData && metricsData.length > 0 && onDataUpdate) {
      onDataUpdate(metricsData)
    }
  }, [metricsData, onDataUpdate])
  
  // Helper to get current period key for data lookup
  const getCurrentPeriodKey = (period: SelectedPeriod): string => {
    if (period.viewMode === 'quarterly') {
      return `Q${period.activeQuarter}-${period.year}`
    } else {
      // Convert month number to month name
      const monthNames = [
        'january', 'february', 'march', 'april', 'may', 'june',
        'july', 'august', 'september', 'october', 'november', 'december'
      ]
      const monthIndex = parseInt(period.month) - 1
      const monthName = monthNames[monthIndex]
      return `${monthName}-${period.year}`
    }
  }
  
  // Extract a specific metric value from financial data
  const extractMetricValue = (data: any[], metricId: string): number => {
    if (!data || !data.length) return 0
    
    try {
      // Calculate liquidity metrics
      const liquidityMetrics = calculateLiquidityMetrics(data)
      
      // Return the appropriate metric value
      switch (metricId) {
        case 'currentRatio':
          // Current ratio = Current Assets / Current Liabilities
          return liquidityMetrics.currentRatio || 0
        case 'quickRatio':
          // Quick ratio = (Cash + Accounts Receivable) / Current Liabilities
          return liquidityMetrics.quickRatio || 0
        case 'cashRatio':
          // Cash ratio = Cash / Current Liabilities
          return liquidityMetrics.cashRatio || 0
        default:
          console.warn(`Unknown metric ID: ${metricId}`)
          return 0
      }
    } catch (error) {
      console.error(`Error calculating ${metricId}:`, error)
      return 0
    }
  }
  
  // Generate data for a specific metric
  const generateMetricData = (metricId: string): MetricData => {
    // Get all available months from financial data 
    const availableMonths = Object.keys(contextFinancialData || {})
      .filter(key => {
        // Filter for month-year format keys like "january-2023"
        const parts = key.split('-')
        return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]))
      })
      .filter(key => {
        // Apply date range filter if specified in config
        if (!chartConfig?.dateRange?.startMonth && !chartConfig?.dateRange?.endMonth) {
          return true
        }
        
        const [monthName, yearStr] = key.split('-')
        const monthNames = [
          'january', 'february', 'march', 'april', 'may', 'june',
          'july', 'august', 'september', 'october', 'november', 'december'
        ]
        const monthIndex = monthNames.indexOf(monthName.toLowerCase())
        const year = parseInt(yearStr)
        
        // Create a date for comparison
        const date = new Date(year, monthIndex)
        
        let isInRange = true
        
        if (chartConfig?.dateRange?.startMonth) {
          const [startMonthName, startYearStr] = chartConfig.dateRange.startMonth.split('-')
          const startMonthIndex = monthNames.indexOf(startMonthName.toLowerCase())
          const startYear = parseInt(startYearStr)
          const startDate = new Date(startYear, startMonthIndex)
          
          isInRange = isInRange && date >= startDate
        }
        
        if (chartConfig?.dateRange?.endMonth) {
          const [endMonthName, endYearStr] = chartConfig.dateRange.endMonth.split('-')
          const endMonthIndex = monthNames.indexOf(endMonthName.toLowerCase())
          const endYear = parseInt(endYearStr)
          const endDate = new Date(endYear, endMonthIndex)
          
          isInRange = isInRange && date <= endDate
        }
        
        return isInRange
      })
      .sort((a, b) => {
        // Sort by date
        const [aMonthName, aYearStr] = a.split('-')
        const [bMonthName, bYearStr] = b.split('-')
        
        const monthNames = [
          'january', 'february', 'march', 'april', 'may', 'june',
          'july', 'august', 'september', 'october', 'november', 'december'
        ]
        
        const aMonthIndex = monthNames.indexOf(aMonthName.toLowerCase())
        const bMonthIndex = monthNames.indexOf(bMonthName.toLowerCase())
        
        const aYear = parseInt(aYearStr)
        const bYear = parseInt(bYearStr)
        
        if (aYear !== bYear) {
          return aYear - bYear
        }
        
        return aMonthIndex - bMonthIndex
      })
    
    // Generate data points for each month
    const data = availableMonths.map(monthKey => {
      const [monthName, yearStr] = monthKey.split('-')
      const monthNames = [
        'january', 'february', 'march', 'april', 'may', 'june',
        'july', 'august', 'september', 'october', 'november', 'december'
      ]
      const monthIndex = monthNames.indexOf(monthName.toLowerCase())
      const year = parseInt(yearStr)
      
      // Get month data
      const monthData = contextFinancialData?.[monthKey] || []
      
      // Extract metric value
      const value = extractMetricValue(monthData, metricId)
      
      // Format date for display
      const shortMonthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
      
      return {
        date: `${monthName} ${year}`,
        value,
        month: monthIndex + 1,
        year,
        shortDate: `${shortMonthNames[monthIndex]} ${year}`
      }
    })
    
    // Get label for the metric
    const getMetricLabel = (metricId: string): string => {
      switch (metricId) {
        case 'currentRatio':
          return 'Current Ratio'
        case 'quickRatio':
          return 'Quick Ratio'
        case 'cashRatio':
          return 'Cash Ratio'
        default:
          return metricId
      }
    }
    
    // Get chart type and color from config or defaults
    const chartType = chartConfig?.metricsConfig?.[metricId]?.chartType as 'line' | 'bar' | 'area' || 'line'
    const color = chartConfig?.metricsConfig?.[metricId]?.color || getMetricColor(metricId)
    
    return {
      id: metricId,
      label: getMetricLabel(metricId),
      chartType,
      data,
      color
    }
  }

  // Custom tooltip component
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-background dark:bg-background p-3 border border-border shadow-md rounded-md">
          <p className="font-medium text-sm">{label}</p>
          {payload.map((entry: any, index: number) => {
            // Get the value and format it with proper type checking
            const value = typeof entry.value === 'number' ? entry.value : 0;
            const formattedValue = `${value.toFixed(2)}:1`;
            
            return (
              <p key={`item-${index}`} className="text-sm" style={{ color: entry.color }}>
                {entry.name}: {formattedValue}
              </p>
            )
          })}
        </div>
      )
    }
    return null
  }

  // Render chart based on data
  const renderChart = () => {
    if (!metricsData.length) {
      return (
        <div className="flex items-center justify-center h-64 bg-muted rounded-md">
          <p className="text-muted-foreground">No data available</p>
        </div>
      )
    }
    
    // Combine data from all metrics into a single dataset
    // This ensures each metric has its own values in the chart
    const combinedData = metricsData[0].data.map(dataPoint => {
      // Create a combined data point with string indexing
      const combined: {
        date: string;
        shortDate: string;
        month: number;
        year: number;
        [key: string]: any; // Allow string indexing for metric values
      } = {
        ...dataPoint,
      }
      
      // Add values for each metric
      metricsData.forEach(metric => {
        const matchingDataPoint = metric.data.find(
          d => d.shortDate === dataPoint.shortDate
        )
        if (matchingDataPoint) {
          combined[metric.id] = matchingDataPoint.value
        }
      })
      
      return combined
    })

    // Determine if we need mixed chart types or can use a single chart type
    const chartTypes = metricsData.map(m => m.chartType)
    const uniqueChartTypes = [...new Set(chartTypes)]
    const hasMixedTypes = uniqueChartTypes.length > 1
    
    // If we have mixed types or any area charts, use a mixed chart (recharts ComposedChart)
    if (hasMixedTypes || uniqueChartTypes.includes('area')) {
      return (
        <ResponsiveContainer width="100%" height={350}>
          <ComposedChart
            data={combinedData}
            margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
          >
            {chartConfig?.showGrid !== false && <CartesianGrid strokeDasharray="3 3" />}
            <XAxis 
              dataKey="shortDate" 
              tick={{ fontSize: 12 }}
              padding={{ left: 10, right: 10 }}
            />
            <YAxis 
              tick={{ fontSize: 12 }}
              domain={[0, (dataMax: number) => Math.max(5, Math.ceil(dataMax * 1.2))]}
              tickFormatter={(value) => `${value.toFixed(1)}`}
              label={{ 
                value: 'Ratio Value', 
                angle: -90, 
                position: 'insideLeft',
                style: { textAnchor: 'middle', fontSize: 12 }
              }}
            />
            <Tooltip content={<CustomTooltip />} />
            {chartConfig?.showLegend !== false && <Legend />}
            
            {metricsData.map(metric => {
              const { id, label, chartType, color } = metric
              
              if (chartType === 'bar') {
                return (
                  <Bar 
                    key={id}
                    dataKey={id}
                    name={label}
                    fill={color}
                    barSize={20}
                  />
                )
              } else if (chartType === 'area') {
                return (
                  <Area
                    key={id}
                    type="monotone"
                    dataKey={id}
                    name={label}
                    stroke={color}
                    fill={`${color}33`} // Add transparency to fill
                    fillOpacity={0.3}
                  />
                )
              } else {
                return (
                  <Line
                    key={id}
                    type="monotone"
                    dataKey={id}
                    name={label}
                    stroke={color}
                    activeDot={{ r: 6 }}
                    strokeWidth={2}
                  />
                )
              }
            })}
          </ComposedChart>
        </ResponsiveContainer>
      )
    }
    
    // If all metrics use the same chart type, use the appropriate single chart type
    const primaryChartType = uniqueChartTypes[0]
    
    if (primaryChartType === 'bar') {
      return (
        <ResponsiveContainer width="100%" height={350}>
          <BarChart
            data={combinedData}
            margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
          >
            {chartConfig?.showGrid !== false && <CartesianGrid strokeDasharray="3 3" />}
            <XAxis 
              dataKey="shortDate" 
              tick={{ fontSize: 12 }}
              padding={{ left: 10, right: 10 }}
            />
            <YAxis 
              tick={{ fontSize: 12 }}
              domain={[0, (dataMax: number) => Math.max(5, Math.ceil(dataMax * 1.2))]}
              tickFormatter={(value) => `${value.toFixed(1)}`}
              label={{ 
                value: 'Ratio Value', 
                angle: -90, 
                position: 'insideLeft',
                style: { textAnchor: 'middle', fontSize: 12 }
              }}
            />
            <Tooltip content={<CustomTooltip />} />
            {chartConfig?.showLegend !== false && <Legend />}
            
            {metricsData.map(metric => (
              <Bar 
                key={metric.id}
                dataKey={metric.id}
                name={metric.label}
                fill={metric.color}
                barSize={20}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      )
    }
    
    if (primaryChartType === 'area') {
      return (
        <ResponsiveContainer width="100%" height={350}>
          <AreaChart
            data={combinedData}
            margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
          >
            {chartConfig?.showGrid !== false && <CartesianGrid strokeDasharray="3 3" />}
            <XAxis 
              dataKey="shortDate" 
              tick={{ fontSize: 12 }}
              padding={{ left: 10, right: 10 }}
            />
            <YAxis 
              tick={{ fontSize: 12 }}
              domain={[0, (dataMax: number) => Math.max(5, Math.ceil(dataMax * 1.2))]}
              tickFormatter={(value) => `${value.toFixed(1)}`}
              label={{ 
                value: 'Ratio Value', 
                angle: -90, 
                position: 'insideLeft',
                style: { textAnchor: 'middle', fontSize: 12 }
              }}
            />
            <Tooltip content={<CustomTooltip />} />
            {chartConfig?.showLegend !== false && <Legend />}
            
            {metricsData.map(metric => (
              <Area
                key={metric.id}
                type="monotone"
                dataKey={metric.id}
                name={metric.label}
                stroke={metric.color}
                fill={`${metric.color}33`} // Add transparency to fill
                fillOpacity={0.3}
                stackId="1"
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      )
    }
    
    // Default to line chart
    return (
      <ResponsiveContainer width="100%" height={350}>
        <LineChart
          data={combinedData}
          margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
        >
          {chartConfig?.showGrid !== false && <CartesianGrid strokeDasharray="3 3" />}
          <XAxis 
            dataKey="shortDate" 
            tick={{ fontSize: 12 }}
            padding={{ left: 10, right: 10 }}
          />
          <YAxis 
            tick={{ fontSize: 12 }}
            domain={[0, (dataMax: number) => Math.max(5, Math.ceil(dataMax * 1.2))]}
            tickFormatter={(value) => `${value.toFixed(1)}`}
            label={{ 
              value: 'Ratio Value', 
              angle: -90, 
              position: 'insideLeft',
              style: { textAnchor: 'middle', fontSize: 12 }
            }}
          />
          <Tooltip content={<CustomTooltip />} />
          {chartConfig?.showLegend !== false && <Legend />}
          
          {metricsData.map(metric => (
            <Line
              key={metric.id}
              type="monotone"
              dataKey={metric.id}
              name={metric.label}
              stroke={metric.color}
              activeDot={{ r: 6 }}
              strokeWidth={2}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="space-y-2">
        <div className="text-xl font-semibold text-foreground">
          {canEdit ? (
            <EditableContent
              loggedIn={loggedIn}
              canEdit={canEdit}
              initialValue={title}
              onSave={(value: string) => onContentChange('kpiLiquidityChartTitle', value)}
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
                loggedIn={loggedIn}
                canEdit={canEdit}
                initialValue={description}
                onSave={(value: string) => onContentChange('kpiLiquidityChartDescription', value)}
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

      {renderChart()}
    </div>
  )
} 
