import React from 'react'
import { PageBreakBlock } from '../../types/blocks'
import { Button } from '@/components/ui/button'
import { Trash2, GripVertical } from 'lucide-react'
import { Permissions } from '../../types/permissions'

interface PageBreakBlockComponentProps {
  permissions: Permissions | null;
  loggedIn?: boolean
  block: PageBreakBlock
  onUpdate: (block: PageBreakBlock) => void
  onDelete: (blockId: string) => void
  isSelected?: boolean
  onSelect?: () => void
  onDragStart?: (e: React.DragEvent) => void
  onDragOver?: (e: React.DragEvent) => void
  onDrop?: (e: React.DragEvent) => void
  isDragging?: boolean
  isInColumn?: boolean
}

export default function PageBreakBlockComponent({
  permissions,
  loggedIn = true,
  block,
  onUpdate,
  onDelete,
  isSelected,
  onSelect,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging,
  isInColumn = false
}: PageBreakBlockComponentProps) {
  const canEdit = permissions?.canEdit;
  const handleLabelChange = (newLabel: string) => {
    onUpdate({
      ...block,
      label: newLabel
    })
  }

  return (
    <div
      className={`group relative py-2 transition-all duration-200 cursor-pointer ${
        isSelected ? 'bg-blue-50 dark:bg-blue-900/20 rounded' : 'hover:bg-muted rounded'
      } ${isDragging ? 'opacity-50' : ''} ${isInColumn ? 'mx-2' : ''}`}
      onClick={onSelect}
      onDragOver={onDragOver}
      onDrop={onDrop}
      data-page-break="true"
    >
      {/* Control buttons */}
      <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 z-10">
        {loggedIn && canEdit && (
          <>
            <Button
              variant="ghost"
              size="sm"
              className="h-5 w-5 p-0 hover:bg-secondary"
              draggable
              onDragStart={onDragStart}
            >
              <GripVertical className="h-3 w-3 text-muted-foreground" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                onDelete(block.id)
              }}
              className="h-5 w-5 p-0 hover:bg-red-100"
            >
              <Trash2 className="h-3 w-3 text-red-400" />
            </Button>
          </>
        )}
      </div>

      {/* Simple line with centered text */}
      <div className="flex items-center justify-center py-3">
        <div className="flex items-center w-full">
          <div className="flex-1 border-t border-border"></div>
          <div className="px-4">
            <span className="text-xs italic text-muted-foreground font-light">page break</span>
          </div>
          <div className="flex-1 border-t border-border"></div>
        </div>
      </div>

      {/* Optional label input - only show if there's a label or on hover/selection */}
      {loggedIn && canEdit && (block.label || isSelected) && (
        <div className="mt-1 px-4">
          <input
            type="text"
            placeholder="Optional label..."
            value={block.label || ''}
            onChange={(e) => handleLabelChange(e.target.value)}
            className="w-full text-xs text-muted-foreground bg-transparent border-none outline-none placeholder-gray-300 text-center italic"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  )
} 