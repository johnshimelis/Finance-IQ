import React, { useState, useEffect } from 'react'
import { FinancialAnalysisBlock, FinancialAnalysisItem } from '../../types/blocks'
import { withGridLayout } from './withGridLayout'
import FinancialAnalysisCard from './FinancialAnalysisCard'
import { nanoid } from 'nanoid'
import { Button } from '@/components/ui/button'
import { Plus, LayoutGrid, RowsIcon, ArrowUpDown, MoveHorizontal, ArrowLeftRight, MoveVertical } from 'lucide-react'
import { Permissions } from '../../types/permissions'
// Define available layout types
type LayoutType = 'sideBySide' | 'stacked' | 'reversed' | 'grid';

interface GridFinancialAnalysisBlockComponentProps {
  permissions: Permissions | null;
  block: FinancialAnalysisBlock
  onUpdate: (block: FinancialAnalysisBlock) => void
  onDelete: (blockId: string) => void
  isSelected?: boolean
  onSelect?: () => void
  reportData?: any
  loggedIn?: boolean
}

function GridFinancialAnalysisBlockComponent({
  permissions,
  block,
  onUpdate,
  onDelete,
  isSelected = false,
  onSelect,
  reportData,
  loggedIn = true
}: GridFinancialAnalysisBlockComponentProps) {
  const [addItemMode, setAddItemMode] = useState<'left' | 'right' | null>(null);
  const [currentLayout, setCurrentLayout] = useState<LayoutType>('sideBySide');
  const canEdit = permissions?.canEdit;

  // Auto-enable appropriate layout for 2 or fewer items
  useEffect(() => {
    if (block.items.length <= 2) {
      // Default to side-by-side layout initially
      if (!block.layout || block.layout === 'grid') {
        setCurrentLayout('sideBySide');
        onUpdate({
          ...block,
          layout: 'grid'
        });
      } else if (block.layout === 'column') {
        setCurrentLayout('stacked');
      } else if (block.layout === 'row') {
        setCurrentLayout('sideBySide');
      }
    }
  }, [block.items.length, block.layout, onUpdate]);

  const getMaxRowIndex = () => {
    if (!block.items.length) return 0;
    return Math.max(...block.items.map(item => item.rowIndex));
  };
  
  const handleAddItem = (column: 0 | 1) => {
    const newItem: FinancialAnalysisItem = {
      id: nanoid(),
      title: 'New Analysis',
      description: 'Add a description here',
      content: 'Add your financial analysis content here...',
      rowIndex: block.items.length, // Always add at the end
      columnIndex: block.items.length === 0 ? 0 : column // First item is always full width
    }

    onUpdate({
      ...block,
      items: [...block.items, newItem]
    });

    setAddItemMode(null);
  }

  const handleAddNewRow = () => {
    const itemCount = block.items.length;

    // For the first row, add a full-width item
    if (itemCount === 0) {
      const fullWidthItem: FinancialAnalysisItem = {
        id: nanoid(),
        title: 'New Analysis',
        description: 'Full width analysis',
        content: 'Add your financial analysis content here...',
        rowIndex: 0,
        columnIndex: 0
      };

      onUpdate({
        ...block,
        items: [fullWidthItem]
      });
    } else {
      // For subsequent rows, add a full-width item too when in vertical mode
      const newItem: FinancialAnalysisItem = {
        id: nanoid(),
        title: 'New Analysis',
        description: 'New analysis section',
        content: 'Add your financial analysis content here...',
        rowIndex: itemCount,
        columnIndex: 0
      };

      onUpdate({
        ...block,
        items: [...block.items, newItem]
      });
    }
  }

  const handleUpdateItem = (updatedItem: FinancialAnalysisItem) => {
    onUpdate({
      ...block,
      items: block.items.map(item => 
        item.id === updatedItem.id ? updatedItem : item
      )
    })
  }

  const handleDeleteItem = (itemId: string) => {
    const updatedItems = block.items.filter(item => item.id !== itemId);

    // If we're left with only one item, make it full width
    if (updatedItems.length === 1) {
      updatedItems[0] = {
        ...updatedItems[0],
        columnIndex: 0,
        rowIndex: 0
      };
    }

    // Normalize row indices to be sequential starting from 0
    const normalizedItems = updatedItems.map((item, index) => ({
      ...item,
      rowIndex: index
    }));

    onUpdate({
      ...block,
      items: normalizedItems
    });
  }

  // Change the layout of the cards
  const changeLayout = (layout: LayoutType) => {
    setCurrentLayout(layout);
    
    // Only apply to 2 items
    if (block.items.length !== 2) return;
    
    const updatedItems = [...block.items];
    
    switch (layout) {
      case 'sideBySide': 
        // Side by side (01): first in left column, second in right column
        updatedItems[0] = { ...updatedItems[0], rowIndex: 0, columnIndex: 0 };
        updatedItems[1] = { ...updatedItems[1], rowIndex: 0, columnIndex: 1 };
        onUpdate({
          ...block,
          layout: 'grid',
          items: updatedItems
        });
        break;
        
      case 'stacked':
        // Stacked (0/1): both in same column, different rows
        updatedItems[0] = { ...updatedItems[0], rowIndex: 0, columnIndex: 0 };
        updatedItems[1] = { ...updatedItems[1], rowIndex: 1, columnIndex: 0 };
        
        // It's important to set the layout to 'column' for proper stacking
        onUpdate({
          ...block,
          layout: 'column',
          items: updatedItems
        });
        break;
        
      case 'reversed':
        // Reversed (10): second in left column, first in right column
        updatedItems[0] = { ...updatedItems[0], rowIndex: 0, columnIndex: 1 };
        updatedItems[1] = { ...updatedItems[1], rowIndex: 0, columnIndex: 0 };
        onUpdate({
          ...block,
          layout: 'grid',
          items: updatedItems
        });
        break;
        
      default:
        break;
    }
  }

  // Show layout options only when we have exactly 2 items
  const showLayoutOptions = block.items.length === 2;
  
  // Calculate whether we're in stacked mode
  const isStackedMode = block.layout === 'column';

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-2">
        <div>
          <h3 className="text-lg font-semibold">{block.title || 'Financial Analysis'}</h3>
          <p className="text-sm text-muted-foreground">
            {block.description || 'Drag to rearrange • Use layout buttons to change organization'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {addItemMode ? (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleAddItem(0)}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                }}
                className="flex items-center gap-1"
              >
                <Plus className="w-4 h-4" />
                <span>Left</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleAddItem(1)}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                }}
                className="flex items-center gap-1"
              >
                <Plus className="w-4 h-4" />
                <span>Right</span>
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setAddItemMode(null)}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                }}
                className="h-8 w-8 p-0 text-muted-foreground"
              >
                ✕
              </Button>
            </>
          ) : (
            <>
              {block.items.length < 2 && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleAddNewRow()}
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                  }}
                  className="flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Card</span>
                </Button>
              )}
              
              {/* Layout controls */}
              {showLayoutOptions && (
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant={currentLayout === 'sideBySide' ? "secondary" : "outline"}
                    onClick={() => changeLayout('sideBySide')}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                    }}
                    className="flex items-center gap-1"
                    title="Side by side layout (01)"
                  >
                    <MoveHorizontal className="w-4 h-4" />
                  </Button>
                  
                  <Button
                    size="sm"
                    variant={currentLayout === 'stacked' || isStackedMode ? "secondary" : "outline"}
                    onClick={() => changeLayout('stacked')}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                    }}
                    className="flex items-center gap-1"
                    title="Stacked layout (0/1)"
                  >
                    <MoveVertical className="w-4 h-4" />
                  </Button>
                  
                  <Button
                    size="sm"
                    variant={currentLayout === 'reversed' ? "secondary" : "outline"}
                    onClick={() => changeLayout('reversed')}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                    }}
                    className="flex items-center gap-1"
                    title="Reversed layout (10)"
                  >
                    <ArrowLeftRight className="w-4 h-4" />
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

// Create a grid-enabled financial analysis component using the HOC
export default withGridLayout<GridFinancialAnalysisBlockComponentProps>(
  GridFinancialAnalysisBlockComponent,
  (props) => ({
    blockId: props.block.id,
    items: props.block.items,
    onUpdateItems: (newItems) => {
      props.onUpdate({
        ...props.block,
        items: newItems
      })
    },
    renderItem: (item, index, isSingleItem) => (
      <FinancialAnalysisCard
        key={item.id}
        item={item}
        onUpdate={(updatedItem) => {
          props.onUpdate({
            ...props.block,
            items: props.block.items.map(i => 
              i.id === updatedItem.id ? updatedItem : i
            )
          })
        }}
        onDelete={(itemId) => {
          const updatedItems = props.block.items.filter(i => i.id !== itemId);
          
          // If we're left with only one item, make it full width
          if (updatedItems.length === 1) {
            updatedItems[0] = {
              ...updatedItems[0],
              columnIndex: 0,
              rowIndex: 0
            };
          }
          
          // Normalize row indices to be sequential
          const normalizedItems = updatedItems.map((item, index) => ({
            ...item,
            rowIndex: index
          }));
          
          props.onUpdate({
            ...props.block,
            items: normalizedItems
          });
        }}
        isDragging={false}
        isSingleItem={isSingleItem || (index === 0 && props.block.layout === 'column')}
      />
    )
  })
) 