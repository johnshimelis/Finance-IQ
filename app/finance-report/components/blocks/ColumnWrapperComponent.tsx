import React from 'react'
import { ColumnWrapper, Block } from '../../types/blocks'
import { Button } from '@/components/ui/button'
import { Trash2, Minus, Plus } from 'lucide-react'
import { Permissions } from '../../types/permissions'

interface ColumnWrapperComponentProps {
  permissions: Permissions | null;
  loggedIn?: boolean
  block: ColumnWrapper
  onUpdate: (block: ColumnWrapper) => void
  onDelete: (blockId: string) => void
  isSelected?: boolean
  onSelect?: () => void
  onDragStart?: (e: React.DragEvent) => void
  onDragOver?: (e: React.DragEvent) => void
  onDrop?: (e: React.DragEvent) => void
  isDragging?: boolean
  renderChildBlock: (block: Block, columnIndex?: number) => React.ReactNode
  onDropIntoColumn?: (targetColumnIndex: number, droppedBlockId: string) => void
  onRemoveFromColumn?: (blockId: string) => void
  showColumnDropZones?: boolean
}

export default function ColumnWrapperComponent({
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
  renderChildBlock,
  onDropIntoColumn,
  onRemoveFromColumn,
  showColumnDropZones = false
}: ColumnWrapperComponentProps) {
  const canEdit = permissions?.canEdit;
  
  const handleColumnDrop = (e: React.DragEvent, columnIndex: number) => {
    e.preventDefault()
    e.stopPropagation()
    
    try {
      const draggedBlockId = e.dataTransfer.getData('text/plain')
      console.log("Dropping block with ID:", draggedBlockId, "into column", columnIndex)
      
      if (draggedBlockId && onDropIntoColumn) {
        onDropIntoColumn(columnIndex, draggedBlockId)
      }
    } catch (error) {
      console.error("Error handling column drop:", error)
    }
  }

  const handleColumnDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    try {
      e.dataTransfer.dropEffect = 'move'
      
      // Highlight the column to indicate it's a valid drop target
      const target = e.currentTarget as HTMLElement
      target.style.backgroundColor = 'rgba(59, 130, 246, 0.1)'
      
      // Reset the background after a short delay
      setTimeout(() => {
        target.style.backgroundColor = ''
      }, 100)
    } catch (error) {
      console.error("Error in handleColumnDragOver:", error)
    }
  }

  const addColumn = () => {
    if (block.columnCount < 3) {
      const newColumns = [...block.columns]
      // Add an empty column
      newColumns.push([])
      
      onUpdate({
        ...block,
        columnCount: (block.columnCount + 1) as 1 | 2 | 3,
        columns: newColumns
      })
    }
  }

  const removeColumn = () => {
    if (block.columnCount > 1) {
      const newColumns = [...block.columns]
      // Remove the last column and move its blocks to main flow (handled by parent)
      const removedColumn = newColumns.pop() || []
      
      onUpdate({
        ...block,
        columnCount: (block.columnCount - 1) as 1 | 2 | 3,
        columns: newColumns
      })
      
      // Move blocks from removed column back to main flow
      removedColumn.forEach(removedBlock => {
        if (onRemoveFromColumn) {
          onRemoveFromColumn(removedBlock.id)
        }
      })
    }
  }

  const getGridCols = () => {
    switch (block.columnCount) {
      case 1: return 'grid-cols-1'
      case 2: return 'grid-cols-1 @sm:grid-cols-2'
      case 3: return 'grid-cols-1 @sm:grid-cols-2 @lg:grid-cols-3'
      default: return 'grid-cols-1'
    }
  }

  return (
    <div
      className={`@container group relative p-4 rounded-lg border transition-all ${
        isSelected
          ? 'border-blue-500 bg-blue-50/20'
          : 'border-gray-200 hover:border-gray-300'
      } ${isDragging ? 'opacity-50 transform scale-95' : ''}`}
      onClick={onSelect}
      draggable={true}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      {/* Simple Controls */}
      {isSelected && canEdit && (
        <div className="absolute -top-4 right-2 flex gap-1 z-10 bg-white rounded-full shadow">
          {block.columnCount < 3 && (
            <Button
              size="sm"
              variant="outline"
              onClick={(e) => {
                e.stopPropagation()
                addColumn()
              }}
              onMouseDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
              }}
              className="h-8 w-8 p-0 rounded-full"
            >
              <Plus className="w-4 h-4" />
            </Button>
          )}
          {block.columnCount > 1 && (
            <Button
              size="sm"
              variant="outline"
              onClick={(e) => {
                e.stopPropagation()
                removeColumn()
              }}
              onMouseDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
              }}
              className="h-8 w-8 p-0 rounded-full"
            >
              <Minus className="w-4 h-4" />
            </Button>
          )}
        </div>
      )}

      {/* Column Grid */}
      <div className={`grid ${getGridCols()} gap-4`}>
        {Array.from({ length: block.columnCount }, (_, index) => (
          <div
            key={index}
            className={`min-h-[100px] rounded-lg p-2 transition-colors ${
              showColumnDropZones 
                ? 'border-2 border-dashed border-blue-300 bg-blue-50 dark:bg-blue-900/20/20' 
                : ''
            }`}
            onDrop={(e) => handleColumnDrop(e, index)}
            onDragOver={handleColumnDragOver}
          >
            <div className="space-y-3">
              {(block.columns[index] || []).map((childBlock) => (
                <div
                  key={childBlock.id}
                  className="relative"
                  onMouseDown={(e) => e.stopPropagation()}
                >
                  {renderChildBlock(childBlock, index)}

                  {/* Remove from column button */}
                  {isSelected && (
                    <button
                      className="absolute -top-2 -right-2 bg-card shadow border rounded-full w-5 h-5 flex items-center justify-center text-xs z-10"
                      onClick={(e) => {
                        e.stopPropagation()
                        if (onRemoveFromColumn) {
                          onRemoveFromColumn(childBlock.id)
                        }
                      }}
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                      }}
                      title="Remove from column"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}

              {/* Drop zone indicator */}
              {showColumnDropZones && (block.columns[index] || []).length === 0 && (
                <div className="text-center text-muted-foreground text-sm py-4">
                  Drop block here
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
} 