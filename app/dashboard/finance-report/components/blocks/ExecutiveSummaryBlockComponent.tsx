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
      className={`group relative p-4 rounded-lg border-2 transition-all ${
        isSelected
          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
          : 'border-transparent hover:border-border hover:bg-muted'
      } ${isDragging ? 'opacity-50 transform scale-95' : ''}`}
      onClick={onSelect}
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <div className="flex items-start gap-3">
        {
          loggedIn && canEdit &&

        <div
          className="flex-shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <GripVertical className="w-4 h-4 text-muted-foreground" />
        </div>

         }

        <div className="flex-1">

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



        { loggedIn && canEdit &&
          <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              size="sm"
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation()
                onDelete(block.id)
              }}
              className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50 dark:bg-red-900/20"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
        </div>

          }
      </div>
    </div>
  )
}