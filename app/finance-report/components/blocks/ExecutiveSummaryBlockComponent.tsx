import React from 'react'
import { ExecutiveSummaryBlock } from '../../types/blocks'
import { Button } from '@/components/ui/button'
import { Trash2, GripVertical } from 'lucide-react'
import ExecutiveSummarySection from '../sections/ExecutiveSummarySection'
import { Permissions } from '../../types/permissions'

interface ExecutiveSummaryBlockComponentProps {
  permissions: Permissions | null;
  block: ExecutiveSummaryBlock
  onUpdate: (block: ExecutiveSummaryBlock) => void
  onDelete: (blockId: string) => void
  isSelected?: boolean
  onSelect?: () => void
  onDragStart?: (e: React.DragEvent) => void
  onDragOver?: (e: React.DragEvent) => void
  onDrop?: (e: React.DragEvent) => void
  isDragging?: boolean
  reportData: any
  onContentChange: (field: string, value: string) => void
  isInColumn?: boolean
  selectedPeriod?: any
  loggedIn?: boolean
}

export default function ExecutiveSummaryBlockComponent({
  permissions,
  block,
  onUpdate,
  onDelete,
  isSelected = false,
  onSelect,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging = false,
  reportData,
  onContentChange,
  isInColumn = false,
  selectedPeriod,
  loggedIn = true
}: ExecutiveSummaryBlockComponentProps) {

  console.log("reportData", reportData)
  const canEdit = permissions?.canEdit;

  const handleItemsChange = React.useCallback((items: any[]) => {
    const prev = block.items ?? []
    try {
      if (JSON.stringify(prev) === JSON.stringify(items)) return
    } catch {}
    // Always update the block when items change to ensure they are saved
    onUpdate({ ...block, items })
  }, [block, onUpdate])

  return (
    <div
      data-block-id={block.id}
      className={`group relative rounded-lg border-transparent transition-all ${
        isSelected
          ? 'border-blue-500 bg-blue-50'
          : 'border-transparent'
      } ${isDragging ? 'opacity-50 transform scale-95' : ''}`}
      onClick={onSelect}
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <div className="w-full">

          {/* Wrap the original ExecutiveSummarySection */}
          <ExecutiveSummarySection
            loggedIn={loggedIn}
            canEdit={canEdit}
            reportData={reportData}
            onContentChange={onContentChange as any}
            isInColumn={isInColumn}
            selectedPeriod={selectedPeriod}
            initialItems={block.items as any}
            onItemsChange={handleItemsChange}
            permissions={permissions}
          />
        </div>
      </div>
  )
}