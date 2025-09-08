import React from 'react'
import { QuarterlyTableBlock } from '../../types/blocks'
import { Button } from '@/components/ui/button'
import { Trash2, GripVertical } from 'lucide-react'
import QuarterlyTableSection from '../sections/QuarterlyTableSection'
import { type SelectedPeriod } from '../../utils/financialDataService'
import { Permissions } from '../../types/permissions'

interface QuarterlyTableBlockComponentProps {
  permissions: Permissions | null;
  block: QuarterlyTableBlock
  onUpdate: (block: QuarterlyTableBlock) => void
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
  selectedPeriod: SelectedPeriod
  loggedIn?: boolean
}

export default function QuarterlyTableBlockComponent({
  permissions,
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
  financialData,
  selectedPeriod,
  loggedIn = true
}: QuarterlyTableBlockComponentProps) {


  console.log('QuarterlyTableBlockComponent - Block data:', {
    blockId: block.id,
    hasTableData: !!block.tableData,
    tableDataLength: block.tableData?.length || 0,
    hasData: !!block.data,
    dataLength: block.data?.length || 0,
    hasHeaders: !!block.headers,
    headersKeys: block.headers ? Object.keys(block.headers) : []
  });

  const canEdit = permissions?.canEdit;

  // Function to handle data updates from the section - same pattern as IncomeStatementBlockComponent
  const handleDataUpdate = React.useCallback((tableData: any[], headers: any) => {
    console.log('Quarterly Table Block: handleDataUpdate called with:', {
      tableDataLength: tableData?.length || 0,
      tableDataSample: tableData?.[0],
      headers,
      blockId: block.id,
      blockType: block.type
    });

    const prevData = block.tableData ?? block.data ?? []
    const prevHeaders = block.headers ?? {}
    
    console.log('Quarterly Table Block: Previous data comparison:', {
      prevDataLength: prevData?.length || 0,
      prevHeaders,
      hasTableData: !!block.tableData,
      hasData: !!block.data,
      hasHeaders: !!block.headers
    });
    
    try {
      if (JSON.stringify(prevData) === JSON.stringify(tableData) && 
          JSON.stringify(prevHeaders) === JSON.stringify(headers)) {
        console.log('Quarterly Table Block: Data unchanged, skipping update');
        return;
      }
    } catch (error) {
      console.log('Quarterly Table Block: Error comparing data:', error);
    }
    
    console.log('Quarterly Table Block: Updating block with new data');
    // Always update the block when data changes to ensure it is saved
    // Use tableData for consistency with other block types
    const updatedBlock = { ...block, tableData: tableData, data: tableData, headers };
    console.log('Quarterly Table Block: Calling onUpdate with:', {
      blockId: updatedBlock.id,
      hasTableData: !!updatedBlock.tableData,
      tableDataLength: updatedBlock.tableData?.length || 0,
      hasHeaders: !!updatedBlock.headers,
      headersKeys: updatedBlock.headers ? Object.keys(updatedBlock.headers) : []
    });
    
    // Verify the data structure before calling onUpdate
    if (!updatedBlock.tableData || updatedBlock.tableData.length === 0) {
      console.error('Quarterly Table Block: ERROR - No table data to save!');
      return;
    }
    
    onUpdate(updatedBlock);
    console.log('Quarterly Table Block: onUpdate called successfully');
  }, [block, onUpdate])

  // Determine which data to render - prioritize saved data over calculated data
  // This ensures shared reports show the correct saved data
  // For owners: shows new period data when available, falls back to saved data
  // For invited users: always shows saved data
  const dataToUse = React.useMemo(() => {
    const isOwner = permissions?.canEdit;
    // Check both tableData and data fields for backward compatibility
    const hasSavedData = (block.tableData && block.tableData.length > 0) || (block.data && block.data.length > 0);
    const hasFinancialData = !!financialData;
    
    // Get the saved data from either field
    const savedData = block.tableData || block.data;
    
    console.log('Quarterly Table Block: Debug info:', {
      isOwner,
      hasSavedData,
      hasFinancialData,
      savedDataLength: savedData?.length || 0,
      savedHeaders: block.headers,
      hasTableData: !!block.tableData,
      hasData: !!block.data
    });
    
    // For owners: use new data if available, otherwise fall back to saved data
    // For invited users: always use saved data since they don't have financial data access
    if (isOwner && hasFinancialData) {
      console.log('Quarterly Table: Using calculated data for new period');
      return null; // Let the section calculate new data
    } else if (hasSavedData) {
      console.log('Quarterly Table: Using saved data:', savedData);
      console.log('Quarterly Table: Saved data sample:', savedData[0]);
      console.log('Quarterly Table: Saved headers:', block.headers);
      return { data: savedData, headers: block.headers };
    } else {
      console.log('Quarterly Table: No data available');
      return null; // Let the section calculate new data
    }
  }, [block.tableData, block.data, block.headers, permissions, financialData]);

  // Ensure data is saved to the block when it's first created and has no saved data
  React.useEffect(() => {
    const savedData = block.tableData || block.data;
    if (savedData && savedData.length > 0) {
      console.log('Quarterly Table: Block already has saved data:', savedData.length, 'data points')
      return;
    }
    
    // If no saved data, trigger a data update to initialize the block
    if (financialData && Object.keys(financialData).length > 0) {
      console.log('Quarterly Table: Initializing block with calculated data')
      // The section will calculate and send data via handleDataUpdate
    }
  }, [block.tableData, block.data, financialData])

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
        { loggedIn && canEdit &&
        <div
          className="flex-shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <GripVertical className="w-4 h-4 text-muted-foreground" />
        </div>
        }
        <div className="flex-1">
          {/* Pass the selectedPeriod and data update handler to the QuarterlyTableSection */}
          <QuarterlyTableSection 
            canEdit={canEdit}
            loggedIn={loggedIn}
            reportData={reportData}
            onContentChange={onContentChange}
            selectedPeriod={selectedPeriod}
            onDataUpdate={handleDataUpdate}
            savedTableData={dataToUse?.data as any[]}
            savedHeaders={dataToUse?.headers as any}
            financialData={financialData}
          />
        </div>

        <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          { loggedIn && canEdit &&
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