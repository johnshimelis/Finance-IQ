import React, { useState, useRef, useEffect } from 'react'
import { Block } from '../../types/blocks'
import { Button } from '@/components/ui/button'
import { RotateCcw, Trash2, GripVertical } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Permissions } from '../../types/permissions'

interface ResizableBlockWrapperProps {
  permissions: Permissions | null;
  loggedIn?: boolean
  block: Block
  onUpdateWidth: (blockId: string, width: number) => void
  onUpdatePosition?: (blockId: string, x: number, y: number) => void
  onDelete: (blockId: string) => void
  children: React.ReactNode
  isSelected?: boolean
  onSelect?: () => void
  onDragStart?: (e: React.DragEvent) => void
  isDragging?: boolean
}

export default function ResizableBlockWrapper({
  permissions,
  loggedIn = true,
  block,
  onUpdateWidth,
  onUpdatePosition,
  onDelete,
  children,
  isSelected = false,
  onSelect,
  onDragStart,
  isDragging = false
}: ResizableBlockWrapperProps) {
  const [isResizing, setIsResizing] = useState(false)
  const [resizeDirection, setResizeDirection] = useState<'left' | 'right' | null>(null)
  const [width, setWidth] = useState(block.width || 100)
  const [isHovered, setIsHovered] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const startXRef = useRef<number>(0)
  const startWidthRef = useRef<number>(0)
  const currentWidthRef = useRef<number>(block.width || 100)
  const resizeDirectionRef = useRef<'left' | 'right' | null>(null)
  const canEdit = permissions?.canEdit;



  // Update local width when block width changes
  useEffect(() => {
    const newWidth = block.width || 100

    // Only update if the width actually changed to prevent unnecessary re-renders
    if (currentWidthRef.current !== newWidth) {
      setWidth(newWidth)
      currentWidthRef.current = newWidth
    }
  }, [block.width, block.id])

  const handleMouseDown = (e: React.MouseEvent, direction: 'left' | 'right') => {
    e.preventDefault()
    e.stopPropagation()

    console.log('🔵 Resize handle clicked:', direction)

    if (!wrapperRef.current) {
      console.log('❌ No wrapper ref')
      return
    }

    setIsResizing(true)
    setResizeDirection(direction)
    resizeDirectionRef.current = direction // Set the ref immediately
    startXRef.current = e.clientX
    startWidthRef.current = currentWidthRef.current

    console.log('📊 Starting resize:', { direction, startX: startXRef.current, startWidth: startWidthRef.current })

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
    document.body.style.cursor = 'ew-resize'
    document.body.style.userSelect = 'none'
  }

  const handleMouseMove = (e: MouseEvent) => {
    const currentDirection = resizeDirectionRef.current
    if (!wrapperRef.current || !currentDirection) {
      console.log('❌ Mouse move: missing ref or direction', { hasRef: !!wrapperRef.current, direction: currentDirection })
      return
    }

    const deltaX = e.clientX - startXRef.current

    // Find the container
    let container = wrapperRef.current.parentElement
    while (container && !container.classList.contains('block-container')) {
      container = container.parentElement
    }

    if (!container) {
      container = wrapperRef.current.parentElement
    }

    if (!container) {
      console.log('❌ No container found')
      return
    }

    const containerWidth = container.offsetWidth
    const deltaPercent = (deltaX / containerWidth) * 100

    let newWidth: number
    
    if (currentDirection === 'right') {
      // Right resize: increase width when dragging right, decrease when dragging left
      newWidth = startWidthRef.current + deltaPercent
    } else {
      // Left resize: we want to anchor to the right edge and move the left edge
      // When dragging right, we're moving the left edge right (making block narrower)
      // When dragging left, we're moving the left edge left (making block wider)
      // The logic is the same as right resize, but the visual effect is different
      newWidth = startWidthRef.current - deltaPercent
    }
    
    // Constrain width between 50% and 100%
    newWidth = Math.max(50, Math.min(100, newWidth))
    newWidth = Math.round(newWidth * 100) / 100
    
    console.log('🔄 Resizing:', { 
      direction: currentDirection, 
      deltaX, 
      deltaPercent, 
      startWidth: startWidthRef.current,
      newWidth,
      containerWidth,
      calculation: currentDirection === 'right' ? 
        `${startWidthRef.current} + ${deltaPercent} = ${newWidth}` :
        `${startWidthRef.current} - ${deltaPercent} = ${newWidth}`
    })
    
    setWidth(newWidth)
    currentWidthRef.current = newWidth
  }

  const handleMouseUp = () => {
    console.log('🟢 Mouse up - finalizing resize')
    
    document.removeEventListener('mousemove', handleMouseMove)
    document.removeEventListener('mouseup', handleMouseUp)
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
    
    // Update the block width using the current width ref to ensure we have the latest value
    const finalWidth = currentWidthRef.current
    console.log('💾 Saving final width:', finalWidth)
    onUpdateWidth(block.id, finalWidth)
    
    // Small delay to ensure the width update is processed before removing resizing state
    setTimeout(() => {
      setIsResizing(false)
      setResizeDirection(null)
      resizeDirectionRef.current = null // Reset the ref
      console.log('✅ Resize complete')
    }, 50)
  }

  const handleResetToFullWidth = () => {
    setWidth(100)
    currentWidthRef.current = 100
    onUpdateWidth(block.id, 100)
  }

  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    onDelete(block.id)
  }

  const handleSelect = (e: React.MouseEvent) => {
    e.stopPropagation()
    onSelect?.()
  }

  return (
    <div
      ref={wrapperRef}
      className={cn(
        "resizable-block relative group transition-all duration-200",
        isResizing && "z-50 resizing",
        isDragging && "opacity-50"
      )}
      style={{ 
        '--block-width': `${width}%`,
        width: `${width}%`,
        minWidth: '50%',
        maxWidth: '100%',
        flexBasis: `${width}%`,
        flexGrow: 0, // Never grow to fill space
        flexShrink: 0, // Never shrink from set size
        // For left resize, use transform to move the block to the right
        transform: resizeDirectionRef.current === 'left' && isResizing ? 
          `translateX(${100 - width}%)` : undefined
      } as React.CSSProperties}
      data-block-id={block.id}
      onClick={handleSelect}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Block controls - shown on hover or when selected */}
      {(isHovered || isSelected) && (
        <div className="block-controls absolute -top-8 left-0 right-0 flex items-center justify-between z-40">
          <div className="flex items-center gap-1">
            {/* Width indicator */}
            <span className="bg-white dark:bg-gray-800 px-2 py-1 text-xs font-medium rounded shadow-sm border">
              {Math.round(width)}%
            </span>
          </div>
          
          <div className="flex items-center gap-1">
            {/* Reset width button */}
            {width < 100 && (
              <Button
                size="sm"
                variant="ghost"
                className="h-6 px-2 text-xs bg-card shadow-sm border hover:bg-muted"
                onClick={handleResetToFullWidth}
                title="Reset to full width"
              >
                <RotateCcw className="w-3 h-3 mr-1" />
                100%
              </Button>
            )}
            
            {/* Delete button */}
            <Button
              size="sm"
              variant="ghost"
              className="h-6 w-6 p-0 bg-card shadow-sm border hover:bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400"
              onClick={handleDelete}
              title="Delete block"
            >
              <Trash2 className="w-3 h-3" />
            </Button>
          </div>
        </div>
      )}
      
      {/* Block content */}
      <div className="relative">
        {children}
      </div>
      
      {/* Right resize handle */}
      {(isHovered || isSelected) && (
        <div
          className={cn(
            "absolute top-0 right-0 h-full w-3 cursor-ew-resize z-40",
            "bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors",
            "flex items-center justify-center"
          )}
          onMouseDown={(e) => handleMouseDown(e, 'right')}
          title="Drag to resize width from right"
        >
          <div className="w-1 h-8 bg-blue-100 dark:bg-blue-900/20 rounded opacity-90"></div>
        </div>
      )}
      
      {/* Left resize handle */}
      {(isHovered || isSelected) && (
        <div
          className={cn(
            "absolute top-0 left-0 h-full w-3 cursor-ew-resize z-40",
            "bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors",
            "flex items-center justify-center"
          )}
          onMouseDown={(e) => handleMouseDown(e, 'left')}
          title="Drag to resize width from left"
        >
          <div className="w-1 h-8 bg-blue-100 dark:bg-blue-900/20 rounded opacity-90"></div>
        </div>
      )}
      
      {/* Visual feedback during resize */}
      {isResizing && (
        <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 bg-blue-600 text-white px-3 py-1 rounded text-sm font-medium z-50 shadow-lg">
          {Math.round(width)}%
        </div>
      )}
    </div>
  )
} 