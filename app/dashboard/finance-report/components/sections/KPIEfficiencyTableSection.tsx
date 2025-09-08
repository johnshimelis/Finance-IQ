import React from 'react'
import { KPIEfficiencyTableBlock } from '../../types/blocks'
import KPIEfficiencyTableBlockComponent from '../blocks/KPIEfficiencyTableBlockComponent'
import { type SelectedPeriod } from '../../utils/financialDataService'

interface KPIEfficiencyTableSectionProps {
  block?: KPIEfficiencyTableBlock
  onUpdate?: (block: KPIEfficiencyTableBlock) => void
  onDelete?: (blockId: string) => void
  reportData?: any
  onContentChange?: (field: string, value: string) => void
  financialData?: any
  selectedPeriod?: SelectedPeriod
  title?: string
  description?: string
  tableData?: any[]
  tableConfig?: any
}

export default function KPIEfficiencyTableSection({
  block,
  onUpdate,
  onDelete,
  reportData,
  onContentChange,
  financialData,
  selectedPeriod,
  title,
  description,
  tableData = [],
  tableConfig
}: KPIEfficiencyTableSectionProps) {
  // Create a dummy block if one wasn't provided
  const effectiveBlock = block || {
    id: 'temp-id',
    type: 'kpiEfficiencyTable' as const,
    position: 0,
    title: title || 'KPI Efficiency Table',
    description: description || 'Efficiency metrics and data table',
    tableConfig: tableConfig || {
      metricsToShow: ['assetTurnover', 'returnOnEquity'],
      dateRange: {
        startMonth: '',
        endMonth: ''
      },
      metricsConfig: {}
    }
  };

  // Use provided handlers or empty functions
  const handleUpdate = onUpdate || (() => {});
  const handleDelete = onDelete || (() => {});

  return (
    <div className="mb-8">
      <KPIEfficiencyTableBlockComponent
        block={effectiveBlock}
        onUpdate={handleUpdate}
        onDelete={handleDelete}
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
      />
    </div>
  )
} 