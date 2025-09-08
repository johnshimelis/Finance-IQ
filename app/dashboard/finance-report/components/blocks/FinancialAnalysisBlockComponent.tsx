import React, { useState, useRef, useEffect } from 'react'
import { FinancialAnalysisBlock } from '../../types/blocks'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  Trash2, 
  GripVertical, 
  Settings, 
  Grid3X3,
  LayoutGrid,
  Rows,
  Columns
} from 'lucide-react'
import EditableContent from '../EditableContent'
import { nanoid } from 'nanoid'

interface FinancialAnalysisBlockComponentProps {
  block: FinancialAnalysisBlock
  onUpdate: (block: FinancialAnalysisBlock) => void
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
}

export default function FinancialAnalysisBlockComponent({
  block,
  onUpdate,
  onDelete,
  isSelected = false,
  onSelect,
  onDragStart: blockDragStart,
  onDragOver: blockDragOver,
  onDrop: blockDrop,
  isDragging = false,
  reportData,
  onContentChange,
  isInColumn = false
}: FinancialAnalysisBlockComponentProps) {
  const [showSettings, setShowSettings] = useState(false)
  const [layout, setLayout] = useState<'grid' | 'row' | 'column'>('grid')
  
  // Use refs for drag state management to avoid React rendering issues
  const draggedCardRef = useRef<string | null>(null)
  const [draggedCardId, setDraggedCardId] = useState<string | null>(null)
  const isDraggingRef = useRef(false)
  const lastDraggedCardIdRef = useRef<string | null>(null)
  
  // Initialize block with default structure if needed
  const currentBlock = React.useMemo((): FinancialAnalysisBlock => {
    if (!block.items || block.items.length === 0) {
      return {
        ...block,
        title: block.title || 'Financial Analysis',
        description: block.description || 'Analysis breakdown',
        layout: block.layout || 'grid',
        items: [
          {
            id: nanoid(),
            title: reportData.revenueAnalysisTitle || 'Revenue Analysis',
            description: reportData.revenueAnalysisDescription || 'Detailed revenue breakdown',
            content: reportData.revenueAnalysis || '',
            rowIndex: 0,
            columnIndex: 0
          },
          {
            id: nanoid(),
            title: reportData.expenseManagementTitle || 'Expense Analysis',
            description: reportData.expenseManagementDescription || 'Cost analysis and optimization',
            content: reportData.expenseBreakdown || '',
            rowIndex: 0,
            columnIndex: 1
          }
        ]
      }
    }
    return block
  }, [block, reportData])

  // Clear drag state when component unmounts
  useEffect(() => {
    return () => {
      draggedCardRef.current = null
      isDraggingRef.current = false
      lastDraggedCardIdRef.current = null
    }
  }, [])

  // Organize cards into rows and columns
  const grid = React.useMemo(() => {
    const items = currentBlock.items;
    const grid: (typeof items[0] | null)[][] = [];
    
    items.forEach(item => {
      // Ensure the row exists
      if (!grid[item.rowIndex]) {
        grid[item.rowIndex] = [];
      }
      grid[item.rowIndex][item.columnIndex] = item;
    });
    
    return grid;
  }, [currentBlock.items]);

  // Handle card drag start
  const handleCardDragStart = React.useCallback((e: React.DragEvent, cardId: string) => {
    e.stopPropagation();
    
    // Store card ID explicitly in dataTransfer
    e.dataTransfer.setData("text/plain", cardId);
    
    try {
      // Set other formats for maximum compatibility
      e.dataTransfer.setData("application/json", JSON.stringify({ cardId }));
    } catch (err) {
      // Some browsers might restrict multiple formats
      console.log("Couldn't set additional data formats:", err);
    }
    
    e.dataTransfer.effectAllowed = 'move';
    
    // Set opacity on the dragged element for visual feedback
    const target = e.currentTarget as HTMLElement;
    if (target) {
      target.style.opacity = '0.5';
    }
    
    // Store in our backup ref
    lastDraggedCardIdRef.current = cardId;
    
    // Use both ref and state but with delay to avoid rendering issues
    isDraggingRef.current = true;
    draggedCardRef.current = cardId;
    
    // Delay state update to avoid React re-render during drag start
    requestAnimationFrame(() => {
      setDraggedCardId(cardId);
    });
  }, []);

  // Handle card drag end
  const handleDragEnd = React.useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Restore opacity
    const target = e.currentTarget as HTMLElement;
    if (target) {
      target.style.opacity = '1';
    }
    
    // Clear drag state
    clearDragState();
  }, []);

  // Clear all drag state
  const clearDragState = React.useCallback(() => {
    isDraggingRef.current = false;
    draggedCardRef.current = null;
    lastDraggedCardIdRef.current = null;
    setDraggedCardId(null);
  }, []);
  
  // Update layout
  const updateLayout = React.useCallback((newLayout: 'grid' | 'row' | 'column') => {
    setLayout(newLayout);
    
    const items = [...currentBlock.items];
    
    // Rearrange items based on the layout
    let updatedItems = items;
    
    if (newLayout === 'row') {
      // Single row: place items side by side
      updatedItems = items.map((item, index) => ({
        ...item,
        rowIndex: 0,
        columnIndex: index
      }));
    } else if (newLayout === 'column') {
      // Single column: stack items vertically
      updatedItems = items.map((item, index) => ({
        ...item,
        rowIndex: index,
        columnIndex: 0
      }));
    } else if (newLayout === 'grid') {
      // Grid: try to create a balanced 2x2 grid if possible
      if (items.length === 2) {
        updatedItems = [
          { ...items[0], rowIndex: 0, columnIndex: 0 },
          { ...items[1], rowIndex: 0, columnIndex: 1 }
        ];
      }
    }
    
    onUpdate({
      ...currentBlock,
      layout: newLayout,
      items: updatedItems
    });
  }, [currentBlock, onUpdate]);

  // Render analysis cards
  const renderCards = React.useMemo(() => {
    return (
      <div className="flex flex-col space-y-4">
        {grid.map((row, rowIndex) => {
          // Filter out empty positions
          const cardsInRow = row.filter(Boolean);
          
          // Skip empty rows
          if (cardsInRow.length === 0) return null;
          
          // For single column layout, use full width cards
          const isSingleColumn = layout === 'column';
          
          return (
            <div 
              key={`row-${rowIndex}`} 
              className="flex flex-wrap gap-4"
            >
              {row.map((card, columnIndex) => {
                if (card) {
                  const isDraggedCard = draggedCardId === card.id;
                  
                  return (
                    <Card
                      key={card.id}
                      className={`
                        group/card relative flex-1 transition-all duration-150 
                        ${isDraggedCard ? 'opacity-50 scale-95 cursor-grabbing' : 'cursor-grab hover:cursor-grab'} 
                        hover:shadow-md hover:border-border
                        ${isSingleColumn ? 'w-full' : 'min-w-[300px]'}
                      `}
                      draggable={true}
                      onDragStart={(e) => {
                        e.stopPropagation();
                        handleCardDragStart(e, card.id);
                      }}
                      onDragEnd={(e) => {
                        e.stopPropagation();
                        handleDragEnd(e);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        
                        // Handle the card drop
                        const draggedId = e.dataTransfer.getData("text/plain") || lastDraggedCardIdRef.current;
                        if (!draggedId || draggedId === card.id) {
                          clearDragState();
                          return;
                        }
                        
                        // Find the dragged card
                        const draggedCard = currentBlock.items.find(c => c.id === draggedId);
                        if (!draggedCard) {
                          clearDragState();
                          return;
                        }
                        
                        // Swap positions
                        const updatedCards = currentBlock.items.map(c => {
                          if (c.id === draggedId) {
                            return { ...c, rowIndex: card.rowIndex, columnIndex: card.columnIndex };
                          } else if (c.id === card.id) {
                            return { ...c, rowIndex: draggedCard.rowIndex, columnIndex: draggedCard.columnIndex };
                          }
                          return c;
                        });
                        
                        // Update the block
                        onUpdate({
                          ...currentBlock,
                          items: updatedCards
                        });
                        
                        // Clear drag state
                        clearDragState();
                      }}
                    >
                      {/* Drag handle in top-left */}
                      <div className="absolute top-2 left-2 z-10 opacity-0 group-hover/card:opacity-100 transition-opacity">
                        <div className="flex items-center justify-center h-6 w-6 rounded-full bg-secondary hover:bg-secondary cursor-grab active:cursor-grabbing">
                          <GripVertical className="w-3 h-3 text-muted-foreground" />
                        </div>
                      </div>
                      
                      <CardHeader className="pb-2 pt-8">
                        <CardTitle>
                          <EditableContent
                            initialValue={card.title}
                            onSave={(value) => {
                              const updatedCards = currentBlock.items.map(c =>
                                c.id === card.id ? { ...c, title: value } : c
                              );
                              onUpdate({ ...currentBlock, items: updatedCards });
                            }}
                            className="text-lg font-semibold"
                            isTitle={true}
                            richText={true}
                          />
                        </CardTitle>
                        <div className="mt-1">
                          <EditableContent
                            initialValue={card.description}
                            onSave={(value) => {
                              const updatedCards = currentBlock.items.map(c =>
                                c.id === card.id ? { ...c, description: value } : c
                              );
                              onUpdate({ ...currentBlock, items: updatedCards });
                            }}
                            className="text-sm text-muted-foreground"
                            isTitle={true}
                            richText={true}
                          />
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <EditableContent
                          initialValue={card.content}
                          onSave={(value) => {
                            const updatedCards = currentBlock.items.map(c =>
                              c.id === card.id ? { ...c, content: value } : c
                            );
                            onUpdate({ ...currentBlock, items: updatedCards });
                          }}
                          multiline
                          richText
                          className="text-base leading-relaxed"
                        />
                      </CardContent>
                    </Card>
                  );
                }
                return null;
              })}
            </div>
          );
        })}
      </div>
    );
  }, [grid, draggedCardId, handleCardDragStart, handleDragEnd, currentBlock, onUpdate, clearDragState, lastDraggedCardIdRef, layout]);

  return (
    <div
      className={`group relative p-4 rounded-lg border-2 transition-all ${
        isSelected 
          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
          : 'border-transparent hover:border-border hover:bg-muted'
      } ${isDragging ? 'opacity-50 transform scale-95' : ''}`}
      onClick={onSelect}
      draggable
      onDragStart={blockDragStart}
      onDragOver={(e) => {
        e.preventDefault();
        if (blockDragOver) blockDragOver(e);
      }}
      onDrop={(e) => {
        e.preventDefault();
        // Only call parent drop handler if we're not handling card drops internally
        if (!isDraggingRef.current && blockDrop) {
          blockDrop(e);
        }
      }}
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
              <EditableContent
                initialValue={currentBlock.title || 'Financial Analysis'}
                onSave={(value) => onUpdate({ ...currentBlock, title: value })}
                className={isInColumn ? "text-lg font-semibold text-foreground" : "text-xl font-semibold text-foreground"}
                isTitle={true}
                richText={false}
              />
              {currentBlock.description && (
                <EditableContent
                  initialValue={currentBlock.description}
                  onSave={(value) => onUpdate({ ...currentBlock, description: value })}
                  className="text-sm text-muted-foreground mt-1"
                  richText={false}
                />
              )}
            </div>
            
            <div className="flex space-x-1">
              <Button
                size="sm"
                variant={layout === 'grid' ? 'default' : 'ghost'}
                onClick={(e) => {
                  e.stopPropagation();
                  updateLayout('grid');
                }}
                className="h-8 w-8 p-0"
                title="Grid layout"
              >
                <Grid3X3 className="w-4 h-4" />
              </Button>
              
              <Button
                size="sm"
                variant={layout === 'row' ? 'default' : 'ghost'}
                onClick={(e) => {
                  e.stopPropagation();
                  updateLayout('row');
                }}
                className="h-8 w-8 p-0"
                title="Row layout"
              >
                <LayoutGrid className="w-4 h-4" />
              </Button>
              
              <Button
                size="sm"
                variant={layout === 'column' ? 'default' : 'ghost'}
                onClick={(e) => {
                  e.stopPropagation();
                  updateLayout('column');
                }}
                className="h-8 w-8 p-0"
                title="Column layout"
              >
                <Rows className="w-4 h-4" />
              </Button>
            </div>
          </div>
          
          {/* Content */}
          {renderCards}
        </div>
        
        {/* Delete button */}
        <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(currentBlock.id);
            }}
            className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50 dark:bg-red-900/20"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
} 