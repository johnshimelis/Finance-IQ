import React, { useState, useMemo } from 'react'
import EditableContent from '../EditableContent'
import { useFinanceData } from '@/app/finance-report/contexts/FinanceDataContext'
import { type SelectedPeriod } from '@/app/components/blocks/utils/financialDataService'
import { calculateProfitabilityMetrics, formatCurrency, formatPercentage } from '@/app/dashboard/utils/profitabilityUtils'
import { TrendingUp, BarChart3 } from 'lucide-react'
// Render chart directly without Card to match Liquidity styling
import { LineChart, Line, BarChart, Bar, AreaChart, Area, ComposedChart, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { useNetSuiteInstance } from '@/app/context/NetSuiteInstanceContext'

interface KPIProfitabilityChartSectionProps {
  canEdit: boolean
  loggedIn: boolean
  title: string
  description: string
  reportData: any
  onContentChange: (field: string, value: string) => void
  financialData: any
  chartData: any[]
  selectedPeriod: SelectedPeriod
  chartConfig?: {
    metricsToShow?: string[]
    metricsConfig?: Record<string, { chartType: 'line' | 'bar' | 'area'; color: string }>
    showLegend?: boolean
    showGrid?: boolean
    dateRange?: {
      startMonth?: string
      endMonth?: string
    }
  }
  onDataUpdate?: (chartData: any[]) => void
  savedChartData?: any[]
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

export default function KPIProfitabilityChartSection({
  canEdit,
  loggedIn = true,
  title,
  description,
  reportData,
  onContentChange,
  financialData,
  chartData,
  selectedPeriod,
  chartConfig = {},
  onDataUpdate,
  savedChartData
}: KPIProfitabilityChartSectionProps) {
  const { financialData: contextFinancialDataFromHook } = useFinanceData()
  const { selectedInstance } = useNetSuiteInstance()

  const isDemoMode = selectedInstance?.id === "demo-instance"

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

    const allMonthKeys = Object.keys(contextFinancialData)
      .filter(key => {
        const parts = key.split('-')
        return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]))
      })
      .sort()

    // If no date range specified, use all available months
    const startMonth = chartConfig.dateRange?.startMonth || allMonthKeys[0]
    const endMonth = chartConfig.dateRange?.endMonth || allMonthKeys[allMonthKeys.length - 1]

    if (!startMonth || !endMonth || allMonthKeys.length === 0) return []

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
  }, [contextFinancialData, chartConfig.dateRange])

  // Data persistence logic - capture chart data for persistence
  React.useEffect(() => {
    if (chartDataPoints && chartDataPoints.length > 0 && onDataUpdate) {
      onDataUpdate(chartDataPoints)
    }
  }, [chartDataPoints, onDataUpdate])

  // If we have saved data, use it instead of calculating
  const dataToUse = savedChartData && savedChartData.length > 0 ? savedChartData : chartDataPoints;

  // Get enabled metrics from config - default to margin percentages only for better chart proportions
  const enabledMetrics = (chartConfig.metricsToShow && chartConfig.metricsToShow.length > 0)
    ? chartConfig.metricsToShow
    : ['grossProfitMargin', 'operatingProfitMargin', 'netIncomeMargin']
  const metricsConfig = chartConfig.metricsConfig || {}

  // Metric label mapping
  const metricLabels = {
    revenue: 'Revenue',
    grossProfit: 'Gross Profit',
    operatingProfit: 'Operating Profit',
    grossProfitMargin: 'Gross Profit Margin (%)',
    operatingProfitMargin: 'Operating Profit Margin (%)',
    netIncomeMargin: 'Net Income Margin (%)'
  }

  // Custom tooltip for the chart
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-background dark:bg-background p-3 rounded-lg shadow-lg">
          <p className="font-medium text-foreground mb-2">{label}</p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center space-x-2 text-sm">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <span className="text-muted-foreground">{entry.name}:</span>
              <span className="font-medium text-foreground">
                {entry.dataKey.includes('Margin') || entry.dataKey.includes('margin')
                  ? formatPercentage(entry.value)
                  : formatCurrency(entry.value)
                }
              </span>
            </div>
          ))}
        </div>
      )
    }
    return null
  }

  // Use saved chart data or calculated data
  const finalDataToUse = dataToUse;


  // Render the appropriate chart based on metric configuration
  const renderChart = () => {

    // Determine if we have mixed chart types (different chart types for different metrics)
    const chartTypes = enabledMetrics.map(metricId =>
      metricsConfig[metricId]?.chartType || 'line'
    )
    const hasMixedTypes = new Set(chartTypes).size > 1
    const defaultChartType = chartTypes[0] || 'line'

    if (hasMixedTypes) {
      // Render a combination chart with different elements using ComposedChart
      return (
        <ResponsiveContainer width="100%" height={350}>
          <ComposedChart data={finalDataToUse} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
            {chartConfig.showGrid !== false && <CartesianGrid strokeDasharray="3 3" />}
            <XAxis dataKey="period" tick={{ fontSize: 12 }} padding={{ left: 10, right: 10 }} />
            <YAxis tick={{ fontSize: 12 }} tickCount={5} />
            <Tooltip content={<CustomTooltip />} />
            {chartConfig.showLegend !== false && <Legend />}

            {enabledMetrics.map(metricId => {
              const config = metricsConfig[metricId] || { chartType: 'line', color: '#22c55e' }
              const metricName = metricLabels[metricId as keyof typeof metricLabels] || metricId

              if (config.chartType === 'bar') {
                return (
                  <Bar
                    key={metricId}
                    dataKey={metricId}
                    fill={config.color}
                    name={metricName}
                  />
                )
              } else if (config.chartType === 'area') {
                return (
                  <Area
                    key={metricId}
                    type="monotone"
                    dataKey={metricId}
                    stroke={config.color}
                    fill={config.color}
                    fillOpacity={0.3}
                    name={metricName}
                  />
                )
              } else {
                return (
                  <Line
                    key={metricId}
                    type="monotone"
                    dataKey={metricId}
                    stroke={config.color}
                    strokeWidth={2}
                    name={metricName}
                  />
                )
              }
            })}
          </ComposedChart>
        </ResponsiveContainer>
      )
    }

    // Render uniform chart type
    if (defaultChartType === 'bar') {
      return (
        <ResponsiveContainer width="100%" height={350}>
          <BarChart data={finalDataToUse} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
            {chartConfig.showGrid !== false && <CartesianGrid strokeDasharray="3 3" />}
            <XAxis dataKey="period" tick={{ fontSize: 12 }} padding={{ left: 10, right: 10 }} />
            <YAxis tick={{ fontSize: 12 }} tickCount={5} />
            <Tooltip content={<CustomTooltip />} />
            {chartConfig.showLegend !== false && <Legend />}

            {enabledMetrics.map(metricId => {
              const config = metricsConfig[metricId] || { chartType: 'bar', color: '#22c55e' }
              const metricName = metricLabels[metricId as keyof typeof metricLabels] || metricId

              return (
                <Bar
                  key={metricId}
                  dataKey={metricId}
                  fill={config.color}
                  name={metricName}
                />
              )
            })}
          </BarChart>
        </ResponsiveContainer>
      )
    } else if (defaultChartType === 'area') {
      return (
        <ResponsiveContainer width="100%" height={350}>
          <AreaChart data={finalDataToUse} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
            {chartConfig.showGrid !== false && <CartesianGrid strokeDasharray="3 3" />}
            <XAxis dataKey="period" tick={{ fontSize: 12 }} padding={{ left: 10, right: 10 }} />
            <YAxis tick={{ fontSize: 12 }} tickCount={5} />
            <Tooltip content={<CustomTooltip />} />
            {chartConfig.showLegend !== false && <Legend />}

            {enabledMetrics.map(metricId => {
              const config = metricsConfig[metricId] || { chartType: 'area', color: '#22c55e' }
              const metricName = metricLabels[metricId as keyof typeof metricLabels] || metricId

              return (
                <Area
                  key={metricId}
                  type="monotone"
                  dataKey={metricId}
                  stroke={config.color}
                  fill={config.color}
                  fillOpacity={0.3}
                  name={metricName}
                />
              )
            })}
          </AreaChart>
        </ResponsiveContainer>
      )
    }

    // Default to line chart
    return (
      <ResponsiveContainer width="100%" height={350}>
        <LineChart data={finalDataToUse} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
          {chartConfig.showGrid !== false && <CartesianGrid strokeDasharray="3 3" />}
          <XAxis dataKey="period" tick={{ fontSize: 12 }} padding={{ left: 10, right: 10 }} />
          <YAxis tick={{ fontSize: 12 }} tickCount={5} />
          <Tooltip content={<CustomTooltip />} />
          {chartConfig.showLegend !== false && <Legend />}

          {enabledMetrics.map(metricId => {
            const config = metricsConfig[metricId] || { chartType: 'line', color: '#22c55e' }
            const metricName = metricLabels[metricId as keyof typeof metricLabels] || metricId

            return (
              <Line
                key={metricId}
                type="monotone"
                dataKey={metricId}
                stroke={config.color}
                strokeWidth={2}
                name={metricName}
              />
            )
          })}
        </LineChart>
      </ResponsiveContainer>
    )
  }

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
              onSave={(value: string) => onContentChange('kpiProfitabilityChartTitle', value)}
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
                onSave={(value: string) => onContentChange('kpiProfitabilityChartDescription', value)}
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

      {/* Chart Section: render directly without Card to match Liquidity */}
      {renderChart()}
    </div>
  )
}
