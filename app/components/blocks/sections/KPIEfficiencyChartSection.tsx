import React from 'react'
import { KPIEfficiencyChartBlock } from '@/app/components/blocks/types/blocks'
import KPIEfficiencyChartBlockComponent from '@/app/finance-report/components/blocks/KPIEfficiencyChartBlockComponent'
import { type SelectedPeriod } from '@/app/components/blocks/utils/financialDataService'

interface KPIEfficiencyChartSectionProps {
  block: KPIEfficiencyChartBlock
  onUpdate: (block: KPIEfficiencyChartBlock) => void
  onDelete: (blockId: string) => void
  reportData?: any
  onContentChange?: (field: string, value: string) => void
  financialData?: any
  selectedPeriod?: SelectedPeriod
}

export default function KPIEfficiencyChartSection({
  block,
  onUpdate,
  onDelete,
  reportData,
  onContentChange,
  financialData,
  selectedPeriod
}: KPIEfficiencyChartSectionProps) {
  // Create a dummy block if one wasn't provided
  const effectiveBlock = block || {
    id: 'temp-id',
    type: 'kpiEfficiencyChart' as const,
    position: 0,
    title: 'KPI Efficiency Chart',
    description: 'Efficiency metrics chart visualization',
    chartConfig: {
      chartType: 'line',
      chartColor: '#10b981',
      showLegend: true,
      showGrid: true,
      showSummary: true,
      metricsToShow: ['assetTurnover', 'returnOnEquity'],
      dateRange: {
        startMonth: '',
        endMonth: ''
      },
      metricsConfig: {
        assetTurnover: { chartType: 'line', color: '#3b82f6' },
        returnOnEquity: { chartType: 'line', color: '#10b981' }
      }
    }
  };

  return (
    <div className="mb-8">
      <KPIEfficiencyChartBlockComponent
        permissions={{ canEdit: true }}
        block={effectiveBlock}
        onUpdate={onUpdate}
        onDelete={onDelete}
        isSelected={false}
        onSelect={() => {}}
        onDragStart={() => {}}
        onDragOver={() => {}}
        onDragEnter={() => {}}
        onDragLeave={() => {}}
        onDrop={() => {}}
        isDragging={false}
        isDropTarget={false}
        reportData={reportData || {}}
        onContentChange={onContentChange || (() => {})}
        financialData={financialData || {}}
        selectedPeriod={selectedPeriod || {}}
        isEditSidebarOpen={false}
        onEditSidebarChange={() => {}}
        loggedIn={true}
      />
    </div>
  )
} 