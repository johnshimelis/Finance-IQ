import React, { useState, useRef, useCallback, useEffect } from 'react'
import { Block } from '../../types/blocks'

interface FlexibleGridContainerProps {
  children: React.ReactNode[]
  onReorder: (fromIndex: number, toIndex: number) => void
  itemsPerRow?: number
  gap?: number
  className?: string
  verticalOrdering?: boolean
  layout?: 'grid' | 'column' | 'row' | 'flexible'
}

export interface FlexibleGridItemProps {
  index: number
  isBeingDragged: boolean
  onDragStart: (index: number) => void
  onDragEnd: () => void
  onDragOver: (index: number) => void
  onDrop: (index: number) => void
  children: React.ReactNode
  className?: string
  isSingleItem?: boolean
}

export const FlexibleGridItem: React.FC<FlexibleGridItemProps> = ({
  index,
  isBeingDragged,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
  children,
  className = '',
  isSingleItem = false
}) => {
  return (
    <div
      className={`
        transition-all duration-200 
        ${isBeingDragged ? 'opacity-50 scale-95 border-2 border-dashed border-blue-300 z-50' : ''}
        ${isSingleItem ? 'w-full' : ''}
        ${className}
      `}
      draggable={true}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', index.toString());
        onDragStart(index);
      }}
      onDragEnd={(e) => {
        onDragEnd();
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'move';
        onDragOver(index);
      }}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onDrop(index);
      }}
    >
      {children}
    </div>
  );
}

interface StackingDropZoneProps {
  isActive: boolean
  onDrop: () => void
  position?: 'below' | 'above' | 'between'
  label?: string
}

const StackingDropZone: React.FC<StackingDropZoneProps> = ({ 
  isActive, 
  onDrop, 
  position = 'below',
  label = 'Drop here to stack cards'
}) => {
  const [isHovering, setIsHovering] = useState(false);
  
  return (
    <div 
      className={`w-full transition-all duration-200 flex items-center justify-center rounded-lg border-2 border-dashed
        ${isActive 
          ? isHovering 
            ? 'bg-blue-200 border-blue-400 h-24 my-4 scale-105' 
            : 'bg-blue-100 border-blue-300 h-20 my-3'
          : 'h-0 my-0 opacity-0 border-transparent'
        }
      `}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'move';
        setIsHovering(true);
      }}
      onDragLeave={() => {
        setIsHovering(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsHovering(false);
        onDrop();
      }}
    >
      {isActive && (
        <div className={`text-blue-600 dark:text-blue-400 font-semibold text-center transition-all ${isHovering ? 'scale-110' : ''}`}>
          <div className="text-lg">📚</div>
          <div className="text-sm">{label}</div>
        </div>
      )}
    </div>
  );
};

const SideBySideDropZone: React.FC<{ 
  isActive: boolean; 
  onDrop: () => void;
  position: 'left' | 'right'
}> = ({ isActive, onDrop, position }) => {
  const [isHovering, setIsHovering] = useState(false);
  
  return (
    <div 
      className={`h-full transition-all duration-200 flex items-center justify-center rounded-md border-2 border-dashed
        ${isActive 
          ? isHovering 
            ? 'bg-blue-200 border-blue-400 w-16 mx-3 scale-105' 
            : 'bg-blue-100 border-blue-300 w-12 mx-2'
          : 'w-0 mx-0 opacity-0 border-transparent'
        }
      `}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'move';
        setIsHovering(true);
      }}
      onDragLeave={() => {
        setIsHovering(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsHovering(false);
        onDrop();
      }}
    >
      {isActive && (
        <div className={`text-blue-600 dark:text-blue-400 font-bold text-center transition-all ${isHovering ? 'scale-110' : ''}`}>
          <div className="text-xs">Side</div>
          <div className="text-lg">↔</div>
        </div>
      )}
    </div>
  );
};

const FlexibleGridContainer: React.FC<FlexibleGridContainerProps> = ({
  children,
  onReorder,
  itemsPerRow = 2,
  gap = 4,
  className = '',
  verticalOrdering = true,
  layout = 'grid'
}) => {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [currentLayout, setCurrentLayout] = useState<'grid' | 'column'>(layout === 'column' ? 'column' : 'grid');
  
  const visibleItemCount = React.Children.count(children);
  const isSingleItem = visibleItemCount === 1;
  
  // Sync layout with props
  useEffect(() => {
    if (layout === 'column') {
      setCurrentLayout('column');
    } else {
      setCurrentLayout('grid');
    }
  }, [layout]);
  
  // Handle drag start
  const handleDragStart = useCallback((index: number) => {
    setDraggedIndex(index);
  }, []);
  
  // Handle drag end
  const handleDragEnd = useCallback(() => {
    setDraggedIndex(null);
  }, []);
  
  // Handle direct card drops (for reordering within same layout)
  const handleCardDrop = useCallback((targetIndex: number) => {
    if (draggedIndex !== null && draggedIndex !== targetIndex) {
      onReorder(draggedIndex, targetIndex);
    }
    handleDragEnd();
  }, [draggedIndex, onReorder, handleDragEnd]);
  
  // Handle stacking (converting to column layout)
  const handleStackBelow = useCallback(() => {
    if (draggedIndex !== null) {
      // Force column layout and put dragged item at bottom
      setCurrentLayout('column');
      const targetIndex = draggedIndex === 0 ? 1 : 0;
      onReorder(draggedIndex, targetIndex);
    }
    handleDragEnd();
  }, [draggedIndex, onReorder, handleDragEnd]);
  
  // Handle stacking above (for stacked layout)
  const handleStackAbove = useCallback(() => {
    if (draggedIndex !== null) {
      onReorder(draggedIndex, 0);
    }
    handleDragEnd();
  }, [draggedIndex, onReorder, handleDragEnd]);
  
  // Handle converting back to side-by-side
  const handleSideBySide = useCallback(() => {
    if (draggedIndex !== null) {
      setCurrentLayout('grid');
      // Keep the same order when converting to side-by-side
      const targetIndex = draggedIndex === 0 ? 1 : 0;
      onReorder(draggedIndex, targetIndex);
    }
    handleDragEnd();
  }, [draggedIndex, onReorder, handleDragEnd]);
  
  // Render stacked layout
  if (currentLayout === 'column' && visibleItemCount === 2) {
    return (
      <div className={`w-full space-y-4 ${className}`}>
        {/* Top drop zone for converting to side-by-side */}
        <StackingDropZone 
          isActive={draggedIndex !== null}
          onDrop={handleSideBySide}
          position="above"
          label="Drop here for side-by-side layout"
        />
        
        {/* Stacked cards */}
        {React.Children.map(children, (child, index) => (
          <div key={index} className="relative">
            {/* Drop zone above each card */}
            {index === 1 && (
              <StackingDropZone 
                isActive={draggedIndex !== null && draggedIndex !== 0}
                onDrop={handleStackAbove}
                position="between"
                label="Drop above to reorder"
              />
            )}
            
            {/* The card */}
            <div className="w-full">
              <FlexibleGridItem
                index={index}
                isBeingDragged={index === draggedIndex}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onDragOver={() => {}}
                onDrop={() => handleCardDrop(index)}
                className="h-full"
                isSingleItem={true}
              >
                {child}
              </FlexibleGridItem>
            </div>
            
            {/* Drop zone below each card */}
            {index === 0 && (
              <StackingDropZone 
                isActive={draggedIndex !== null && draggedIndex !== 1}
                onDrop={handleStackBelow}
                position="between"
                label="Drop below to reorder"
              />
            )}
          </div>
        ))}
      </div>
    );
  }
  
  // Render side-by-side layout
  if (currentLayout === 'grid' && visibleItemCount === 2) {
    return (
      <div className={`space-y-4 ${className}`}>
        {/* Main side-by-side layout */}
        <div className="flex items-stretch w-full">
          {/* Left side drop zone */}
          <SideBySideDropZone 
            isActive={draggedIndex !== null && draggedIndex !== 0}
            onDrop={() => handleCardDrop(0)}
            position="left"
          />
          
          {/* First card */}
          <div className="flex-1 h-full">
            <FlexibleGridItem
              index={0}
              isBeingDragged={0 === draggedIndex}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onDragOver={() => {}}
              onDrop={() => handleCardDrop(0)}
              className="h-full"
              isSingleItem={false}
            >
              {React.Children.toArray(children)[0]}
            </FlexibleGridItem>
          </div>
          
          {/* Center swap zone */}
          <SideBySideDropZone 
            isActive={draggedIndex !== null}
            onDrop={() => {
              if (draggedIndex !== null) {
                const targetIndex = draggedIndex === 0 ? 1 : 0;
                handleCardDrop(targetIndex);
              }
            }}
            position="right"
          />
          
          {/* Second card */}
          <div className="flex-1 h-full">
            <FlexibleGridItem
              index={1}
              isBeingDragged={1 === draggedIndex}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onDragOver={() => {}}
              onDrop={() => handleCardDrop(1)}
              className="h-full"
              isSingleItem={false}
            >
              {React.Children.toArray(children)[1]}
            </FlexibleGridItem>
          </div>
          
          {/* Right side drop zone */}
          <SideBySideDropZone 
            isActive={draggedIndex !== null && draggedIndex !== 1}
            onDrop={() => handleCardDrop(1)}
            position="right"
          />
        </div>
        
        {/* Bottom stacking drop zone */}
        <StackingDropZone 
          isActive={draggedIndex !== null}
          onDrop={handleStackBelow}
          position="below"
          label="Drop here to stack cards vertically"
        />
      </div>
    );
  }
  
  // Fallback for single item or other cases
  const gridItems = React.Children.toArray(children);
  const getWidthClass = (items: number) => {
    switch (items) {
      case 1: return 'w-full';
      case 2: return 'w-1/2';
      case 3: return 'w-1/3';
      case 4: return 'w-1/4';
      default: return 'w-full';
    }
  };
  
  const widthClass = isSingleItem ? 'w-full' : getWidthClass(Math.min(visibleItemCount, itemsPerRow));
  
  return (
    <div className={`flex flex-wrap -mx-${gap/2} ${className}`}>
      {gridItems.map((item, index) => (
        <div key={index} className={`px-${gap/2} mb-${gap} ${isSingleItem ? 'w-full' : widthClass}`}>
          <FlexibleGridItem
            index={index}
            isBeingDragged={index === draggedIndex}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDragOver={() => {}}
            onDrop={() => handleCardDrop(index)}
            className="h-full"
            isSingleItem={isSingleItem}
          >
            {item}
          </FlexibleGridItem>
        </div>
      ))}
    </div>
  );
}

export default FlexibleGridContainer; 