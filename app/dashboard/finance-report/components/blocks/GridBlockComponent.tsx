import React, { useState, useRef, useCallback, useEffect } from 'react'
import { Block } from '../../types/blocks'
import { Button } from '@/components/ui/button'
import { 
  Trash2, 
  GripVertical,
  Grid3X3,
  Columns,
  LayoutList
} from 'lucide-react'
import FlexibleGridContainer from './FlexibleGridContainer'

interface GridBlockProps {
  blockId: string
  items: any[]
  onUpdateItems: (items: any[]) => void
  renderItem: (item: any, index: number, isSingleItem: boolean) => React.ReactNode
  maxItemsPerRow?: number
  className?: string
  title?: string
  description?: string
  isSelected?: boolean
  onSelect?: () => void
  onDelete?: (blockId: string) => void
  isDragging?: boolean
  onDragStart?: (e: React.DragEvent) => void
  onDragOver?: (e: React.DragEvent) => void
  onDrop?: (e: React.DragEvent) => void
  layout?: 'grid' | 'column' | 'row' | 'flexible'
}

export default function GridBlockComponent({
  blockId,
  items,
  onUpdateItems,
  renderItem,
  maxItemsPerRow = 2,
  className = '',
  title,
  description,
  isSelected = false,
  onSelect,
  onDelete,
  isDragging = false,
  onDragStart,
  onDragOver,
  onDrop,
  layout = 'grid',
  children
}: GridBlockProps & { children?: React.ReactNode }) {
  const [internalLayout, setInternalLayout] = useState<'grid' | 'columns' | 'vertical'>('columns')
  const [itemsPerRow, setItemsPerRow] = useState(layout === 'column' ? 1 : 2)
  
  // Safety check for undefined items
  const safeItems = items || []
  
  // Auto-switch to vertical mode for 2 or fewer items
  useEffect(() => {
    if (safeItems.length <= 2) {
      if (layout === 'column') {
        setInternalLayout('vertical');
        setItemsPerRow(1);
      } else if (layout === 'grid') {
        setInternalLayout('columns');
        setItemsPerRow(2);
      }
    }
  }, [safeItems.length, layout]);
  
  // Handle reordering items
  const handleReorder = useCallback((fromIndex: number, toIndex: number) => {
    const newItems = [...safeItems]
    const [movedItem] = newItems.splice(fromIndex, 1)
    newItems.splice(toIndex, 0, movedItem)
    
    // When in vertical mode and we have exactly 2 items,
    // ensure the first item is full width (columnIndex = 0)
    // and the second item may be half width (columnIndex = 1)
    if (layout === 'column' && newItems.length === 2) {
      if (newItems[0].columnIndex !== undefined) {
        newItems[0] = { ...newItems[0], columnIndex: 0 };
      }
    }
    
    onUpdateItems(newItems)
  }, [safeItems, onUpdateItems, layout])
  
  // Handle item deletion
  const handleDeleteItem = useCallback((index: number) => {
    const newItems = [...safeItems]
    newItems.splice(index, 1)
    onUpdateItems(newItems)
  }, [safeItems, onUpdateItems])
  
  // Toggle layout between columns, grid, and vertical
  const toggleLayout = useCallback(() => {
    let newLayout: 'grid' | 'columns' | 'vertical';
    
    if (internalLayout === 'columns') {
      newLayout = 'grid';
      setItemsPerRow(4);
    } else if (internalLayout === 'grid') {
      newLayout = 'vertical';
      setItemsPerRow(1);
    } else {
      newLayout = 'columns';
      setItemsPerRow(2);
    }
    
    setInternalLayout(newLayout);
  }, [internalLayout])
  
  // Check if we have a single item
  const isSingleItem = safeItems.length === 1;
  
  // Determine if we should show the layout toggle
  // Don't show for 2 or fewer items since we'll force vertical mode
  const shouldShowLayoutToggle = safeItems.length > 2;
  
  return (
    <div
      className={`group relative p-4 rounded-lg border-2 transition-all ${
        isSelected 
          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
          : 'border-transparent hover:border-border hover:bg-muted'
      } ${isDragging ? 'opacity-50 transform scale-95' : ''} ${className}`}
      onClick={onSelect}
      draggable={true}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <div className="flex items-start gap-3">
        <div 
          className="flex-shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <GripVertical className="w-4 h-4 text-muted-foreground" />
        </div>
        
        <div className="flex-1">
          {/* Header with title and controls */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex-1">
              {title && (
                <h3 className="text-lg font-semibold text-foreground">{title}</h3>
              )}
              {description && (
                <p className="text-sm text-muted-foreground mt-1">{description}</p>
              )}
            </div>
            
            {!isSingleItem && shouldShowLayoutToggle && (
              <Button
                size="sm"
                variant="ghost"
                onClick={(e) => {
                  e.stopPropagation()
                  toggleLayout()
                }}
                className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1"
                title={
                  internalLayout === 'columns' ? 'Switch to grid layout' : 
                  internalLayout === 'grid' ? 'Switch to vertical layout' : 
                  'Switch to columns layout'
                }
              >
                {internalLayout === 'columns' ? 
                  <><Grid3X3 className="w-4 h-4" /><span className="text-xs ml-1">Grid</span></> : 
                  internalLayout === 'grid' ?
                  <><LayoutList className="w-4 h-4" /><span className="text-xs ml-1">Vertical</span></> :
                  <><Columns className="w-4 h-4" /><span className="text-xs ml-1">Columns</span></>
                }
              </Button>
            )}
          </div>

          {/* Grid Layout */}
          <FlexibleGridContainer
            children={safeItems.map((item, index) => renderItem(item, index, isSingleItem || (index === 0 && layout === 'column')))}
            onReorder={handleReorder}
            itemsPerRow={itemsPerRow}
            gap={4}
            verticalOrdering={internalLayout === 'columns' || internalLayout === 'vertical'}
            layout={layout}
          />
        </div>
        
        {/* Delete button */}
        {onDelete && (
          <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              size="sm"
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation()
                onDelete(blockId)
              }}
              className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50 dark:bg-red-900/20"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        )}
      </div>
      
      {/* Add children at the end of the component */}
      {children}
    </div>
  )
} 