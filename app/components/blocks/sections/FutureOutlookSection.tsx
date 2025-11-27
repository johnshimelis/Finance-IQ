import React from 'react'
import EditableCard from '../EditableCard'
import { defaultReportData } from '@/app/components/blocks/constants/reportTemplate'
import { type FinancialData } from '@/app/finance-report/utils/financialDataService'
import EditableContent from '../EditableContent'

interface FutureOutlookSectionProps {
  canEdit: boolean
  reportData?: typeof defaultReportData
  onContentChange?: (field: keyof typeof defaultReportData, value: string) => void
  financialData?: FinancialData | null
  loggedIn?: boolean
  title?: string
  description?: string
}

export default function FutureOutlookSection({
  canEdit,
  loggedIn = true,
  reportData = defaultReportData,
  onContentChange = () => {},
  financialData,
  title,
  description
}: FutureOutlookSectionProps) {
  // Generate dynamic outlook based on financial data
  const dynamicOutlook = React.useMemo(() => {
    if (!financialData) {
      return reportData.futureOutlook
    }

    // Calculate key metrics for insights
    const totalRevenue = financialData.incomeStatement
      .filter(item => item.type === 'revenue')
      .reduce((sum, item) => sum + item.amount, 0)

    const totalExpenses = financialData.incomeStatement
      .filter(item => item.type === 'expense' || item.type === 'cost_of_goods_sold')
      .reduce((sum, item) => sum + Math.abs(item.amount), 0)

    const netIncome = totalRevenue - totalExpenses
    const profitMargin = totalRevenue > 0 ? (netIncome / totalRevenue) * 100 : 0

    const totalAssets = financialData.balanceSheet
      .filter(item => item.type === 'asset')
      .reduce((sum, item) => sum + item.amount, 0)

    const totalLiabilities = financialData.balanceSheet
      .filter(item => item.type === 'liability')
      .reduce((sum, item) => sum + Math.abs(item.amount), 0)

    const debtToAssetRatio = totalAssets > 0 ? (totalLiabilities / totalAssets) * 100 : 0

    // Generate insights based on metrics
    let insights = []
    
    if (profitMargin > 15) {
      insights.push("Strong profitability indicates excellent operational efficiency and market positioning.")
    } else if (profitMargin > 5) {
      insights.push("Moderate profitability suggests room for operational improvements and cost optimization.")
    } else {
      insights.push("Lower profitability indicates need for strategic review of operations and cost structure.")
    }

    if (debtToAssetRatio < 30) {
      insights.push("Conservative debt levels provide financial stability and growth flexibility.")
    } else if (debtToAssetRatio < 60) {
      insights.push("Moderate leverage suggests balanced approach to financing growth opportunities.")
    } else {
      insights.push("Higher debt levels require careful monitoring and potential deleveraging strategies.")
    }

    if (totalRevenue > 500000) {
      insights.push("Strong revenue base provides foundation for sustained growth and market expansion.")
    }

    return insights.join(" ")
  }, [financialData, reportData.futureOutlook])

  return (
    <div className="report-section">
      <EditableCard
        loggedIn={loggedIn}
        title={title || reportData.futureOutlookTitle}
        description={description || reportData.futureOutlookDescription}
        onTitleChange={(value) => onContentChange('futureOutlookTitle', value)}
        onDescriptionChange={(value) => onContentChange('futureOutlookDescription', value)}
        className="h-auto"
      >
        <div className="future-outlook-content">
          <EditableContent
            loggedIn={loggedIn}
            initialValue={dynamicOutlook}
            onSave={(value) => onContentChange('futureOutlook', value)}
            multiline
            richText
            className="text-lg leading-normal"
            key={`outlook-${financialData?.period.startDate || 'default'}`}
          />
          {financialData && (
            <div className="mt-2 text-xs text-muted-foreground">
              Analysis based on financial data from {financialData.period.startDate} to {financialData.period.endDate}
            </div>
          )}
        </div>
      </EditableCard>
    </div>
  )
} 