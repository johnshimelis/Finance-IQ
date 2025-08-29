import React from 'react'
import GridBlockComponent from './GridBlockComponent'
import { Block } from '../../types/blocks'

// Define the necessary props for a component to be grid-compatible
interface GridCompatibleProps {
  blockId: string
  items: any[]
  onUpdateItems: (items: any[]) => void
  renderItem: (item: any, index: number, isSingleItem?: boolean) => React.ReactNode
  maxItemsPerRow?: number
}

// Higher order component to add grid layout capabilities to any block component
export function withGridLayout<P extends object>(
  Component: React.ComponentType<P>,
  extractGridProps: (props: P) => GridCompatibleProps
) {
  return function WithGridLayout(props: P) {
    const gridProps = extractGridProps(props)
    
    // Extract common block props if they exist in the original props
    const commonProps = props as any
    const blockProps = {
      isSelected: commonProps.isSelected,
      onSelect: commonProps.onSelect,
      onDelete: commonProps.onDelete,
      isDragging: commonProps.isDragging,
      onDragStart: commonProps.onDragStart,
      onDragOver: commonProps.onDragOver,
      onDrop: commonProps.onDrop,
      title: commonProps.title || commonProps.block?.title,
      description: commonProps.description || commonProps.block?.description,
      layout: commonProps.block?.layout || 'grid'
    }
    
    // Handle reordering with proper column and row indexes
    const handleUpdateItems = (newItems: any[]) => {
      // Get the layout from the component props if available
      const layout = commonProps.block?.layout || 'grid';
      
      // Update row/column indices based on new order
      const updatedItems = newItems.map((item, index) => {
        if (item.rowIndex !== undefined && item.columnIndex !== undefined) {
          // Special case for 2 items
          if (newItems.length === 2) {
            // For 2 items in a column layout (stacked)
            if (layout === 'column') {
              // Ensure the stacked layout is preserved
              return {
                ...item,
                rowIndex: index,
                columnIndex: 0 // Both items should be in the same column
              };
            }
            
            // For 2 items in a side-by-side layout
            if (layout === 'grid') {
              // Check if this is in reversed mode by examining the existing items
              const isReversed = newItems.some(i => 
                i.columnIndex !== undefined && 
                i.rowIndex !== undefined && 
                i.rowIndex === 0 && 
                i.columnIndex === 1 && 
                newItems.some(j => j.rowIndex === 0 && j.columnIndex === 0 && j !== i)
              );
              
              if (isReversed) {
                // Keep the reversed order (10)
                return {
                  ...item,
                  rowIndex: 0,
                  columnIndex: index === 0 ? 1 : 0
                };
              } else {
                // Normal side-by-side (01)
                return {
                  ...item,
                  rowIndex: 0,
                  columnIndex: index
                };
              }
            }
          }
          
          // For a single item, make it full width
          if (newItems.length === 1) {
            return {
              ...item,
              rowIndex: 0,
              columnIndex: 0
            };
          }
          
          // For more than 2 items
          const maxItemsPerRow = gridProps.maxItemsPerRow || 2;
          
          // Handle different layouts for multiple items
          if (layout === 'column') {
            // In column layout, items stack vertically with consistent indices
            return {
              ...item,
              rowIndex: index, // Sequential row indices for stacking
              columnIndex: 0    // All items in the same column
            };
          } else {
            // In grid layout, items flow left to right, then top to bottom
            return {
              ...item,
              rowIndex: Math.floor(index / maxItemsPerRow),
              columnIndex: index % maxItemsPerRow
            };
          }
        }
        return item;
      });
      
      // For column layout, we need to ensure items remain in the proper order
      if (layout === 'column') {
        // Check if we need to update the parent block's layout
        if (commonProps.onUpdate && commonProps.block) {
          // Ensure the parent knows we're in column layout
          const updatedBlock = {
            ...commonProps.block,
            items: updatedItems,
            layout: 'column'
          };
          
          // Update the parent component instead of just the items
          commonProps.onUpdate(updatedBlock);
          return; // Skip the normal update path
        }
      }
      
      // Normal update path for non-column layouts
      gridProps.onUpdateItems(updatedItems);
    };
    
    return (
      <GridBlockComponent
        blockId={gridProps.blockId}
        items={gridProps.items}
        onUpdateItems={handleUpdateItems}
        renderItem={gridProps.renderItem}
        maxItemsPerRow={gridProps.maxItemsPerRow}
        {...blockProps}
      />
    )
  }
}

// Example usage for a custom block component:
/*
// Define your item renderer
const renderMediaItem = (item, index) => (
  <div className="bg-white rounded-lg shadow-sm p-4 h-full">
    <img src={item.url} alt={item.alt} className="w-full h-auto" />
    <p className="mt-2">{item.caption}</p>
  </div>
)

// Create a grid-enabled version of your component
const GridEnabledMediaComponent = withGridLayout(MediaBlockComponent, (props) => ({
  blockId: props.block.id,
  items: props.block.mediaItems,
  onUpdateItems: (newItems) => {
    props.onUpdate({
      ...props.block,
      mediaItems: newItems
    })
  },
  renderItem: renderMediaItem
}))
*/

export default withGridLayout; 