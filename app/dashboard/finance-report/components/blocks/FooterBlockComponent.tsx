import React from 'react'
import { FooterBlock } from '../../types/blocks'
import { Button } from '@/components/ui/button'
import { Trash2, GripVertical } from 'lucide-react'
import EditableCard from '../EditableCard'
import EditableContent from '../EditableContent'
import { Permissions } from '../../types/permissions'

interface FooterBlockComponentProps {
  permissions: Permissions | null;
  loggedIn?: boolean
  block: FooterBlock
  onUpdate: (block: FooterBlock) => void
  onDelete: (blockId: string) => void
  isSelected?: boolean
  onSelect?: () => void
  onDragStart?: (e: React.DragEvent) => void
  onDragOver?: (e: React.DragEvent) => void
  onDrop?: (e: React.DragEvent) => void
  isDragging?: boolean
}

export default function FooterBlockComponent({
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
  isDragging = false
}: FooterBlockComponentProps) {
  const canEdit = permissions?.canEdit;
  const handleContentChange = (field: keyof FooterBlock, value: string) => {
    onUpdate({
      ...block,
      [field]: value
    })
  }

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
        {loggedIn &&  canEdit &&
        <div 
          className="flex-shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <GripVertical className="w-4 h-4 text-muted-foreground" />
        </div>
        }
        
        <div className="flex-1">
          <div className="report-footer-web-only">
            <EditableCard
              loggedIn={loggedIn}
              canEdit={canEdit}
              title=""
              description=""
              onTitleChange={() => {}} // Non-editable title
              onDescriptionChange={() => {}} // Non-editable description
            >
              <div className="text-center space-y-2">
                <EditableContent
                  canEdit={canEdit}
                  loggedIn={loggedIn}
                  initialValue={block.companyText}
                  onSave={(value) => handleContentChange('companyText', value)}
                  className="text-base text-muted-foreground"
                  richText={true}
                />
                <EditableContent
                  canEdit={canEdit}
                  loggedIn={loggedIn}
                  initialValue={block.copyrightText}
                  onSave={(value) => handleContentChange('copyrightText', value)}
                  className="text-base text-muted-foreground"
                  richText={true}
                />
              </div>
            </EditableCard>
          </div>
        </div>
        
        {loggedIn && canEdit &&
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