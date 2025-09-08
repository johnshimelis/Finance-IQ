import React from 'react'
import EditableCard from '../EditableCard'
import EditableContent from '../EditableContent'
import { defaultReportData } from '../../constants/reportTemplate'

interface FinancialAnalysisSectionProps {
  reportData: typeof defaultReportData
  onContentChange: (field: keyof typeof defaultReportData, value: string) => void
}

export default function FinancialAnalysisSection({ reportData, onContentChange }: FinancialAnalysisSectionProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 report-section">
      <EditableCard
        title={reportData.revenueAnalysisTitle}
        description={reportData.revenueAnalysisDescription}
        onTitleChange={(value) => onContentChange('revenueAnalysisTitle', value)}
        onDescriptionChange={(value) => onContentChange('revenueAnalysisDescription', value)}
      >
        <EditableContent
          initialValue={reportData.revenueAnalysis}
          onSave={(value) => onContentChange('revenueAnalysis', value)}
          multiline
          richText
          className="text-base leading-relaxed"
        />
      </EditableCard>

      <EditableCard
        title={reportData.expenseManagementTitle}
        description={reportData.expenseManagementDescription}
        onTitleChange={(value) => onContentChange('expenseManagementTitle', value)}
        onDescriptionChange={(value) => onContentChange('expenseManagementDescription', value)}
      >
        <EditableContent
          initialValue={reportData.expenseBreakdown}
          onSave={(value) => onContentChange('expenseBreakdown', value)}
          multiline
          richText
          className="text-base leading-relaxed"
        />
      </EditableCard>
    </div>
  )
} 