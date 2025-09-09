import React from 'react'
import { FutureOutlookBlock } from '../../types/blocks'
import { Button } from '@/components/ui/button'
import { Trash2, GripVertical } from 'lucide-react'
import FutureOutlookSection from '../sections/FutureOutlookSection'
import { Permissions } from '../../types/permissions'

interface FutureOutlookBlockComponentProps {
  permissions: Permissions | null;
  loggedIn?: boolean
  block: FutureOutlookBlock
  onUpdate: (block: FutureOutlookBlock) => void
  onDelete: (blockId: string) => void
  isSelected?: boolean
  onSelect?: () => void
  onDragStart?: (e: React.DragEvent) => void
  onDragOver?: (e: React.DragEvent) => void
  onDrop?: (e: React.DragEvent) => void
  isDragging?: boolean
  reportData: any
  onContentChange: (field: string, value: string) => void
  financialData: any
}

export default function FutureOutlookBlockComponent({
  permissions,
  loggedIn = true,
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
  financialData
}: FutureOutlookBlockComponentProps) {
  const canEdit = permissions?.canEdit;
  return (
    <div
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
        <div className="flex-1">
          {/* Wrap the original FutureOutlookSection with all its functionality */}
          <FutureOutlookSection
            canEdit={canEdit || false}
            loggedIn={loggedIn}
            reportData={reportData}
            onContentChange={onContentChange}
            financialData={financialData}
          />
        </div>

      </div>
    </div>
  )
} 