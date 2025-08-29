import React from 'react'
import { KPIEfficiencyChartBlock } from '../../types/blocks'
import KPIEfficiencyChartBlockComponent from '../blocks/KPIEfficiencyChartBlockComponent'

interface KPIEfficiencySectionProps {
  block: KPIEfficiencyChartBlock
  onUpdate: (block: KPIEfficiencyChartBlock) => void
  onDelete: (blockId: string) => void
  reportData?: any
  onContentChange?: (field: string, value: string) => void
  financialData?: any
  selectedPeriod?: any
}

export default function KPIEfficiencySection({
  block,
  onUpdate,
  onDelete,
  reportData,
  onContentChange,
  financialData,
  selectedPeriod
}: KPIEfficiencySectionProps) {
  return (
    <div className="mb-8">
      <h2 className="text-xl font-semibold mb-4">Efficiency KPIs</h2>
      <KPIEfficiencyChartBlockComponent
        block={block}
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
        reportData={reportData}
        onContentChange={onContentChange}
        financialData={financialData}
        selectedPeriod={selectedPeriod}
        isEditSidebarOpen={false}
        onEditSidebarChange={() => {}}
      />
    </div>
  )
} 