import React, { useState } from 'react'
import { BannerBlock } from '../../types/blocks'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Trash2, GripVertical } from 'lucide-react'
import { Permissions } from '../../types/permissions'

interface BannerBlockComponentProps {
  permissions: Permissions | null;
  loggedIn?: boolean
  block: BannerBlock
  onUpdate: (block: BannerBlock) => void
  onDelete: (blockId: string) => void
  isSelected?: boolean
  onSelect?: () => void
  onDragStart?: (e: React.DragEvent) => void
  onDragOver?: (e: React.DragEvent) => void
  onDragEnter?: (e: React.DragEvent) => void
  onDragLeave?: (e: React.DragEvent) => void
  onDrop?: (e: React.DragEvent) => void
  isDragging?: boolean
  isDropTarget?: boolean
  isInColumn?: boolean
}

const colorOptions = [
  { name: 'Light Yellow', color: '#FEF3C7' },
  { name: 'Light Blue', color: '#DBEAFE' },
  { name: 'Light Green', color: '#D1FAE5' },
  { name: 'Light Red', color: '#FEE2E2' },
  { name: 'Light Purple', color: '#E9D5FF' },
  { name: 'Light Orange', color: '#FED7AA' },
]

export default function BannerBlockComponent({
  permissions,
  loggedIn = true,
  block,
  onUpdate,
  onDelete,
  isSelected = false,
  onSelect,
  onDragStart,
  onDragOver,
  onDragEnter,
  onDragLeave,
  onDrop,
  isDragging = false,
  isDropTarget = false,
  isInColumn = false
}: BannerBlockComponentProps) {
  const [isEditing, setIsEditing] = useState(false)
  const canEdit = permissions?.canEdit;
  const [text, setText] = useState(block.text)
  const [backgroundColor, setBackgroundColor] = useState(block.backgroundColor)

  const handleSave = () => {
    onUpdate({
      ...block,
      text,
      backgroundColor,
      textColor: '#000000', // Always black text
      alignment: 'left' // Always left aligned
    })
    setIsEditing(false)
  }

  const handleCancel = () => {
    setText(block.text)
    setBackgroundColor(block.backgroundColor)
    setIsEditing(false)
  }

  const handleColorChange = (color: string) => {
    setBackgroundColor(color)
  }

  const getFontSize = () => {
    return isInColumn ? 'text-sm' : 'text-base'
  }

  return (
    <div
      className={`group relative p-4 rounded-lg border-2 transition-all ${
        isSelected 
          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
          : isDropTarget
          ? 'border-green-400 bg-green-50 dark:bg-green-900/20 border-dashed'
          : 'border-transparent hover:border-border hover:bg-muted'
      } ${isDragging ? 'opacity-50 transform scale-95' : ''}`}
      onClick={onSelect}
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnter={onDragEnter}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <div className="flex items-start gap-3">
        {loggedIn && 
        <div 
          className="flex-shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <GripVertical className="w-4 h-4 text-muted-foreground" />
        </div>
        }
        
        <div className="flex-1">
          { loggedIn && canEdit && isEditing ? (
            <div className="space-y-4">
              {/* Text Input */}
              <div>
                <label className="block text-sm font-medium mb-2">Banner Text</label>
                <Textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Enter banner text..."
                  className="w-full"
                  rows={3}
                />
              </div>

              {/* Color Options */}
              <div>
                <label className="block text-sm font-medium mb-2">Background Color</label>
                <div className="flex gap-2">
                  {colorOptions.map((option) => (
                    <button
                      key={option.name}
                      onClick={() => handleColorChange(option.color)}
                      className={`w-8 h-8 rounded-full border-2 transition-all hover:scale-110 ${
                        backgroundColor === option.color 
                          ? 'border-gray-800 ring-2 ring-gray-400' 
                          : 'border-border'
                      }`}
                      style={{ backgroundColor: option.color }}
                      title={option.name}
                    />
                  ))}
                </div>
              </div>
              
              <div className="flex gap-2">
                <Button size="sm" onClick={handleSave}>
                  Save
                </Button>
                <Button size="sm" variant="outline" onClick={handleCancel}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div
              className={`rounded-lg p-4 cursor-pointer transition-all ${getFontSize()} text-left ${
                text ? '' : 'border-2 border-dashed border-border text-muted-foreground'
              }`}
              style={{
                backgroundColor: text ? backgroundColor : 'transparent',
                color: text ? '#000000' : '#9CA3AF'
              }}
              onClick={(e) => {
                e.stopPropagation()
                setIsEditing(true)
              }}
            >
              {text || 'Click to add banner text...'}
            </div>
          )}
        </div>
        
        <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          {loggedIn &&  canEdit &&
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
          }
        </div>

      </div>
    </div>
  )
} 