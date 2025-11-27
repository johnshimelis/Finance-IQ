import React, { useState, useEffect } from 'react'
import { useFinanceData } from '@/app/finance-report/contexts/FinanceDataContext'
import { type SelectedPeriod } from '@/app/components/blocks/utils/financialDataService'
import { calculateEfficiencyMetrics } from '@/app/components/blocks/utils/efficiencyUtils'
import EditableContent from '../EditableContent'

interface MonthlyMetric {
  month: string;
  year: number;
  displayDate: string;
  assetTurnover: string;
  inventoryTurnover: string;
  receivablesTurnover: string;
  payablesTurnover: string;
  fixedAssetTurnover: string;
  totalAssetTurnover: string;
  returnOnEquity: string;
  grossMargin: string;
}

interface TableConfig {
  dateRange?: {
    startDate?: string
    endDate?: string
    startMonth?: string
    endMonth?: string
  }
  metricsToShow?: string[]
  showSummary?: boolean
}

interface KPIEfficiencyTableSectionProps {
  canEdit: boolean
  loggedIn: boolean
  title: string
  description: string
  reportData: any
  onContentChange: (field: string, value: string) => void
  financialData: any
  chartData: any[]
  selectedPeriod: SelectedPeriod
  tableConfig?: TableConfig
}

export default function KPIEfficiencyTableSection({
  canEdit,
  loggedIn = true,
  title,
  description,
  reportData,
  onContentChange,
  financialData,
  chartData,
  selectedPeriod,
  tableConfig = {}
}: KPIEfficiencyTableSectionProps) {
  const { financialData: contextFinancialDataFromHook } = useFinanceData()
  const [monthlyData, setMonthlyData] = useState<MonthlyMetric[]>([])

  // Use prop financialData if provided (from dashboard), otherwise use context (from report)
  const contextFinancialData = financialData || contextFinancialDataFromHook

  // Define available metrics with their display names
  const availableMetrics = [
    { id: 'assetTurnover', label: 'Asset Turnover', key: 'assetTurnover' },
    { id: 'inventoryTurnover', label: 'Inventory Turnover', key: 'inventoryTurnover' },
    { id: 'receivablesTurnover', label: 'Receivables Turnover', key: 'receivablesTurnover' },
    { id: 'payablesTurnover', label: 'Payables Turnover', key: 'payablesTurnover' },
    { id: 'fixedAssetTurnover', label: 'Fixed Asset Turnover', key: 'fixedAssetTurnover' },
    { id: 'totalAssetTurnover', label: 'Total Asset Turnover', key: 'totalAssetTurnover' },
    { id: 'returnOnEquity', label: 'Return on Equity', key: 'returnOnEquity' },
    { id: 'grossMargin', label: 'Gross Margin', key: 'grossMargin' }
  ]

  // Get enabled metrics based on tableConfig
  const enabledMetrics = availableMetrics.filter(metric =>
    !tableConfig?.metricsToShow || tableConfig.metricsToShow.includes(metric.id)
  )

  useEffect(() => {
    if (!contextFinancialData) return

    // Get all available months
    const monthlyMetrics = getMonthlyMetrics()
    setMonthlyData(monthlyMetrics)
  }, [contextFinancialData, tableConfig])

  // Helper to parse month-year keys
  const parseMonthYearKey = (key: string) => {
    const [monthName, yearStr] = key.split('-')
    const monthNames = [
      'january', 'february', 'march', 'april', 'may', 'june',
      'july', 'august', 'september', 'october', 'november', 'december'
    ]
    const monthIndex = monthNames.indexOf(monthName.toLowerCase())
    const year = parseInt(yearStr)

    if (monthIndex === -1 || isNaN(year)) {
      return null
    }

    return {
      monthName,
      monthIndex,
      year,
      date: new Date(year, monthIndex),
      displayDate: `${monthName.charAt(0).toUpperCase() + monthName.slice(1)} ${year}`
    }
  }

  // Get monthly metrics for all available months
  const getMonthlyMetrics = (): MonthlyMetric[] => {
    // Get all available months from financial data
    const availableMonths = Object.keys(contextFinancialData || {})
      .filter(key => {
        // Filter for month-year format keys like "january-2023"
        const parts = key.split('-')
        return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]))
      })
      .filter(key => {
        // Apply date range filter if specified in config
        if (!tableConfig?.dateRange?.startMonth && !tableConfig?.dateRange?.endMonth) {
          return true
        }

        const parsedMonth = parseMonthYearKey(key)
        if (!parsedMonth) return false

        let isInRange = true

        if (tableConfig?.dateRange?.startMonth) {
          const parsedStartMonth = parseMonthYearKey(tableConfig.dateRange.startMonth)
          if (parsedStartMonth) {
            isInRange = isInRange && (
              parsedMonth.date >= parsedStartMonth.date
            )
          }
        }

        if (tableConfig?.dateRange?.endMonth) {
          const parsedEndMonth = parseMonthYearKey(tableConfig.dateRange.endMonth)
          if (parsedEndMonth) {
            isInRange = isInRange && (
              parsedMonth.date <= parsedEndMonth.date
            )
          }
        }

        return isInRange
      })
      .sort((a, b) => {
        // Sort by date (most recent first)
        const parsedA = parseMonthYearKey(a)
        const parsedB = parseMonthYearKey(b)

        if (!parsedA || !parsedB) return 0

        return parsedB.date.getTime() - parsedA.date.getTime()
      })

    // Calculate metrics for each month
    return availableMonths.map(monthKey => {
      const parsedMonth = parseMonthYearKey(monthKey)
      if (!parsedMonth) {
        return {
          month: 'Unknown',
          year: 0,
          displayDate: 'Unknown',
          assetTurnover: 'N/A',
          inventoryTurnover: 'N/A',
          receivablesTurnover: 'N/A',
          payablesTurnover: 'N/A',
          fixedAssetTurnover: 'N/A',
          totalAssetTurnover: 'N/A',
          returnOnEquity: 'N/A',
          grossMargin: 'N/A'
        }
      }

      const monthData = contextFinancialData?.[monthKey] || []
      const metrics = calculateEfficiencyMetrics(monthData)

      return {
        month: parsedMonth.monthName,
        year: parsedMonth.year,
        displayDate: parsedMonth.displayDate,
        assetTurnover: metrics.assetTurnoverFormatted || 'N/A',
        inventoryTurnover: metrics.inventoryTurnoverFormatted || 'N/A',
        receivablesTurnover: metrics.receivablesTurnoverFormatted || 'N/A',
        payablesTurnover: metrics.payablesTurnoverFormatted || 'N/A',
        fixedAssetTurnover: metrics.fixedAssetTurnoverFormatted || 'N/A',
        totalAssetTurnover: metrics.totalAssetTurnoverFormatted || 'N/A',
        returnOnEquity: metrics.returnOnEquityFormatted || 'N/A',
        grossMargin: metrics.grossMarginFormatted || 'N/A'
      }
    })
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
              onSave={(value: string) => onContentChange('kpiEfficiencyTableTitle', value)}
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
                onSave={(value: string) => onContentChange('kpiEfficiencyTableDescription', value)}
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

      {/* Monthly Metrics Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-muted border-b border-border">
              <th className="py-3 px-4 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Month</th>
              {enabledMetrics.map(metric => (
                <th key={metric.id} className="py-3 px-4 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {metric.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-background dark:bg-background divide-y divide-border dark:divide-border">
            {monthlyData.map((monthData, index) => (
              <tr key={`${monthData.month}-${monthData.year}`} className={index % 2 === 0 ? 'bg-background dark:bg-background' : 'bg-muted dark:bg-muted'}>
                <td className="py-3 px-4 text-sm font-medium text-foreground">{monthData.displayDate}</td>
                {enabledMetrics.map(metric => (
                  <td key={metric.id} className="py-3 px-4 text-sm text-foreground">
                    {monthData[metric.key as keyof MonthlyMetric]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
