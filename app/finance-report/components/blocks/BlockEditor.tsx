import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Responsive, WidthProvider } from 'react-grid-layout';
import {
  Block,
  TextBlock,
  MetricsBlock,
  ExecutiveSummaryBlock,
  FinancialAnalysisBlock,
  QuarterlyTableBlock,
  IncomeStatementBlock,
  BalanceSheetBlock,
  CashFlowBlock,
  RevenueChartBlock,
  COGSChartBlock,
  ExpensesChartBlock,
  GLAccountChartBlock,
  GLAccountComparisonBlock,
  ProfitabilityGraphBlock,
  KPIProfitabilityChartBlock,
  KPIProfitabilityTableBlock,
  FutureOutlookBlock,
  FooterBlock,
  ColumnWrapper,
  BannerBlock,
  MediaBlock,
  PageBreakBlock,
  GridMediaBlock,
  IndividualMetricBlock,
  GroupedMetricsBlock,
  KPILiquidityChartBlock,
  KPILiquidityTableBlock,
  KPIEfficiencyChartBlock,
  KPIEfficiencyTableBlock,
  KpiResultsBlock,
} from '../../types/blocks'
import { type SelectedPeriod } from '../../utils/financialDataService'
import BlockSelector from './BlockSelector'
import { Plus, Move, Edit3, Trash2 } from 'lucide-react';
import KpiResultsBlockComponent from './KpiResultsBlockComponent';
import ExecutiveSummaryBlockComponent from './ExecutiveSummaryBlockComponent';
import MetricsBlockComponent from './MetricsBlockComponent';
import TextBlockComponent from './TextBlockComponent';
import { Permissions } from "../../types/permissions";
import ProfitabilityGraphBlockComponent from './ProfitabilityGraphBlockComponent';
import KPIEfficiencyTableBlockComponent from './KPIEfficiencyTableBlockComponent';
import KPIEfficiencyChartBlockComponent from './KPIEfficiencyChartBlockComponent';
import KPILiquidityTableBlockComponent from './KPILiquidityTableBlockComponent';
import KPILiquidityChartBlockComponent from './KPILiquidityChartBlockComponent';
import GridFinancialAnalysisBlockComponent from './GridFinancialAnalysisBlockComponent';
import GridMediaBlockComponent from './GridMediaBlockComponent';
import { Button } from '@/components/ui/button';
import ResizableBlockWrapper from './ResizableBlockWrapper';
import PageBreakBlockComponent from './PageBreakBlockComponent';
import MediaBlockComponent from './MediaBlockComponent';
import BannerBlockComponent from './BannerBlockComponent';
import ColumnWrapperComponent from './ColumnWrapperComponent';
import FooterBlockComponent from './FooterBlockComponent';
import FutureOutlookBlockComponent from './FutureOutlookBlockComponent';
import KPIProfitabilityTableBlockComponent from './KPIProfitabilityTableBlockComponent';
import KPIProfitabilityChartBlockComponent from './KPIProfitabilityChartBlockComponent';
import GLAccountComparisonBlockComponent from './GLAccountComparisonBlockComponent';
import GLAccountChartBlockComponent from './GLAccountChartBlockComponent';
import ExpensesChartBlockComponent from './ExpensesChartBlockComponent';
import COGSChartBlockComponent from './COGSChartBlockComponent';
import RevenueChartBlockComponent from './RevenueChartBlockComponent';
import CashFlowBlockComponent from './CashFlowBlockComponent';
import BalanceSheetBlockComponent from './BalanceSheetBlockComponent';
import IncomeStatementBlockComponent from './IncomeStatementBlockComponent';
import QuarterlyTableBlockComponent from './QuarterlyTableBlockComponent';
import FinancialAnalysisBlockComponent from './FinancialAnalysisBlockComponent';
import GroupedMetricsBlockComponent from './GroupedMetricsBlockComponent';
import IndividualMetricBlockComponent from './IndividualMetricBlockComponent';

// Block options matching board.tsx exactly (grid units only)
const blockOptions = [
  {
    type: "executiveSummary",
    label: "Executive Summary",
    description: "Key highlights and performance overview",
    icon: "Briefcase",
    category: "content",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 6,
  },
  {
    type: "text",
    label: "Text",
    description: "Add a paragraph or heading",
    icon: "Type",
    category: "content",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 2,
    maxWidth: 12,
    minHeight: 1,
    maxHeight: 6,
  },
  {
    type: "metrics",
    label: "Metrics Cards",
    description: "Display key financial metrics",
    icon: "Calculator",
    category: "financial",
    defaultWidth: 12,
    defaultHeight: 3,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 8,
  },
  {
    type: "kpiResults",
    label: "KPI Results",
    description: "KPI metrics with sparklines and trends",
    icon: "BarChart3",
    category: "kpi",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 3,
    maxWidth: 12,
    minHeight: 2,
    maxHeight: 10,
  },
  {
    type: "incomeStatement",
    label: "Income Statement",
    description: "Income statement table",
    icon: "Table",
    category: "financial",
    defaultWidth: 12,
    defaultHeight: 4,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 12,
  },
  {
    type: "balanceSheet",
    label: "Balance Sheet",
    description: "Balance sheet table",
    icon: "Table",
    category: "financial",
    defaultWidth: 12,
    defaultHeight: 3,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 12,
  },
  {
    type: "cashFlow",
    label: "Cash Flow",
    description: "Cash flow table",
    icon: "Table",
    category: "financial",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 12,
  },
  {
    type: "futureOutlook",
    label: "Future Outlook",
    description: "Future outlook and projections",
    icon: "TrendingUp",
    category: "content",
    defaultWidth: 12,
    defaultHeight: 3,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 8,
  },
];

// Function to validate and constrain block dimensions
const validateBlockDimensions = (block: Block): Block => {
  const blockOption = blockOptions.find(opt => opt.type === block.type);
  if (!blockOption) return block;

  // Ensure the block has the required grid properties
  const w = Math.max(blockOption.minWidth, Math.min(blockOption.maxWidth, block.w || blockOption.defaultWidth));
  const h = Math.max(blockOption.minHeight, Math.min(blockOption.maxHeight, block.h || blockOption.defaultHeight));

  return {
    ...block,
    w,
    h,
  };
};

// Define default heights for different block types using blockOptions
const getBlockDefaultHeight = (blockType: string): number => {
  const blockOption = blockOptions.find(opt => opt.type === blockType);
  return blockOption?.defaultHeight || 4; // Default to 4 grid units if not found
};

// Define default widths for different block types using blockOptions
const getBlockDefaultWidth = (blockType: string): number => {
  const blockOption = blockOptions.find(opt => opt.type === blockType);
  return blockOption?.defaultWidth || 6; // Default to 6 grid units if not found
};

// Default layout configuration constants
const defaultBreakpoints = { lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 };
const defaultCols = { lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 };
const defaultRowHeight = 100;

interface BlockEditorProps {
  permissions: any;
  blocks: Block[]
  onChange: (blocks: Block[]) => void
  reportData: any
  onContentChange: (field: string, value: string) => void
  onTableDataChange: (data: any[]) => void
  onTableHeaderChange: (headers: any) => void
  financialData: any
  chartData: any[]
  selectedPeriod: SelectedPeriod
  onSetClickPosition?: (position: number) => void
  loggedIn?: boolean
}

export default function BlockEditor({
  permissions,
  blocks,
  onChange,
  reportData,
  onContentChange,
  onTableDataChange,
  onTableHeaderChange,
  financialData,
  chartData,
  selectedPeriod,
  onSetClickPosition,
  loggedIn = true
}: BlockEditorProps) {
  // React Grid Layout configuration with useMemo to prevent re-rendering issues
  const ResponsiveGridLayout = useMemo(() => WidthProvider(Responsive), []);

  // Layout configuration state - matching board.tsx
  const [breakpoints, setBreakpoints] = useState(defaultBreakpoints);
  const [cols, setCols] = useState(defaultCols);
  const [rowHeight, setRowHeight] = useState(defaultRowHeight);

  const [showBlockSelector, setShowBlockSelector] = useState(false)
  const [selectorPosition, setSelectorPosition] = useState({ top: 0, left: 0 })
  const [openEditSidebar, setOpenEditSidebar] = useState<string | null>(null)
  const [deleteConfirmation, setDeleteConfirmation] = useState<{
    isOpen: boolean;
    blockId: string | null;
    blockTitle: string | null;
  }>({
    isOpen: false,
    blockId: null,
    blockTitle: null,
  });
  const [layouts, setLayouts] = useState<any>({})
  const [gridKey, setGridKey] = useState(0)
  const editorRef = useRef<HTMLDivElement>(null)
  const blockRefsMap = useRef<Map<string, HTMLDivElement>>(new Map())
  const isManualUpdate = useRef(false);

  // Validate and fix blocks that don't meet current constraints
  useEffect(() => {
    const validatedBlocks = blocks.map(block => {
      const blockOption = blockOptions.find(opt => opt.type === block.type);
      if (!blockOption) return block;

      // Check if current dimensions violate constraints
      const currentW = block.w || blockOption.defaultWidth;
      const currentH = block.h || blockOption.defaultHeight;

      const needsUpdate =
        currentW < blockOption.minWidth ||
        currentW > blockOption.maxWidth ||
        currentH < blockOption.minHeight ||
        currentH > blockOption.maxHeight ||
        (!block.w || !block.h); // Also update blocks without explicit dimensions

      if (needsUpdate) {
        const newW = Math.max(blockOption.minWidth, Math.min(blockOption.maxWidth, blockOption.defaultWidth));
        const newH = Math.max(blockOption.minHeight, Math.min(blockOption.maxHeight, blockOption.defaultHeight));

        console.log(`🔧 Fixing block ${block.id} (${block.type}): ${currentW}×${currentH} → ${newW}×${newH}`);
        console.log(`📋 Block constraints: min ${blockOption.minWidth}×${blockOption.minHeight}, max ${blockOption.maxWidth}×${blockOption.maxHeight}, default ${blockOption.defaultWidth}×${blockOption.defaultHeight}`);

        return { ...block, w: newW, h: newH };
      }

      return block;
    });

    // Update blocks if any needed fixing
    const hasChanges = validatedBlocks.some((block, index) =>
      block.w !== blocks[index].w || block.h !== blocks[index].h
    );

    if (hasChanges) {
      onChange(validatedBlocks);
    }
  }, [blocks, onChange]); // Run when blocks change or constraints change

  // Initialize layouts when blocks change to ensure proper dimensions
  useEffect(() => {
    if (blocks.length > 0) {
      console.log('🔄 Initializing layouts from blocks:', blocks.map(b => `${b.type}: ${b.w}×${b.h}`));

      const generatedLayout = blocks.map((block) => {
        // Always use block dimensions if they exist, otherwise use defaults
        const width = block.w || getBlockDefaultWidth(block.type);
        const height = block.h || getBlockDefaultHeight(block.type);

        return {
          i: block.id,
          x: block.x || 0,
          y: block.y || 0,
          w: width,
          h: height,
        };
      });

      // Create responsive layouts that scale naturally
      const lgLayout = generatedLayout;
      const mdLayout = generatedLayout.map(item => ({
        ...item,
        w: Math.min(item.w, 10), // Constrain to md cols (10)
      }));
      const smLayout = generatedLayout.map(item => ({
        ...item,
        w: Math.min(item.w, 6), // Constrain to sm cols (6)
      }));
      const xsLayout = generatedLayout.map(item => ({
        ...item,
        w: Math.min(item.w, 4), // Constrain to xs cols (4)
      }));
      const xxsLayout = generatedLayout.map(item => ({
        ...item,
        w: Math.min(item.w, 2), // Constrain to xxs cols (2)
      }));

      setLayouts({
        lg: lgLayout,
        md: mdLayout,
        sm: smLayout,
        xs: xsLayout,
        xxs: xxsLayout,
      });

      console.log('📐 Generated responsive layouts');
    }
  }, [blocks.length]); // Only update layouts when number of blocks changes


  // Add CSS styles for responsive grid behavior matching board.tsx
  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = `
      .react-grid-layout {
        transition: height 200ms ease;
      }
      .react-grid-item {
        transition: all 200ms ease;
        transition-property: left, top, width, height;
      }
      .react-grid-item.resizing {
        z-index: 1;
        will-change: width, height;
      }
      .react-grid-item.react-draggable-dragging {
        transition: none;
        z-index: 3;
        will-change: transform;
      }
      .react-grid-item.react-grid-placeholder {
        background: #f0f0f0;
        border: 2px dashed #ccc;
        transition-duration: 100ms;
        z-index: 2;
        border-radius: 4px;
        opacity: 0.8;
      }
      .react-grid-item > .react-resizable-handle {
        position: absolute;
        width: 20px;
        height: 20px;
        bottom: 0;
        right: 0;
        cursor: se-resize;
        z-index: 10;
      }
      .react-grid-item > .react-resizable-handle::after {
        content: "";
        position: absolute;
        right: 3px;
        bottom: 3px;
        width: 5px;
        height: 5px;
        border-right: 2px solid rgba(0, 0, 0, 0.4);
        border-bottom: 2px solid rgba(0, 0, 0, 0.4);
      }
    `;
    document.head.appendChild(style);

    return () => {
      document.head.removeChild(style);
    };
  }, []);

  // Quick resize functionality matching board.tsx
  const quickResizeBlock = (blockId: string, size: 'small' | 'medium' | 'large' | 'wide' | 'tall') => {
    console.log(`🎯 Quick resize ${blockId} to ${size}`);
    isManualUpdate.current = true;

    const sizeMap = {
      small: { w: 3, h: 2 },
      medium: { w: 6, h: 4 },
      large: { w: 8, h: 6 },
      wide: { w: 10, h: 3 },
      tall: { w: 4, h: 8 }
    };

    const newSize = sizeMap[size];
    const updatedBlocks = blocks.map(block => {
      if (block.id === blockId) {
        const blockOption = blockOptions.find(opt => opt.type === block.type);
        if (!blockOption) return block;

        const w = Math.max(blockOption.minWidth, Math.min(blockOption.maxWidth, newSize.w));
        const h = Math.max(blockOption.minHeight, Math.min(blockOption.maxHeight, newSize.h));

        console.log(`📐 Resizing block ${blockId} to ${w}×${h}`);
        return { ...block, w, h };
      }
      return block;
    });

    // Update blocks state
    onChange(updatedBlocks);

    // Update layouts state to match the new dimensions
    setLayouts((prevLayouts: any) => {
      const updatedLayouts = { ...prevLayouts };

      Object.keys(updatedLayouts).forEach(breakpoint => {
        if (updatedLayouts[breakpoint]) {
          updatedLayouts[breakpoint] = updatedLayouts[breakpoint].map((item: any) => {
            if (item.i === blockId) {
              const updatedBlock = updatedBlocks.find(b => b.id === blockId);
              if (updatedBlock) {
                return {
                  ...item,
                  w: updatedBlock.w,
                  h: updatedBlock.h
                };
              }
            }
            return item;
          });
        }
      });

      return updatedLayouts;
    });

    // Force grid layout to update by incrementing gridKey
    setGridKey(prev => prev + 1);
  };

  // Enhanced resize handlers with visual feedback (from board.tsx)
  const handleResizeStart = (layout: any, oldItem: any, newItem: any, placeholder: any, e: any, element: any) => {
    // Add resizing class to the grid container
    const gridContainer = document.querySelector(".react-grid-layout");
    if (gridContainer) {
      gridContainer.classList.add("resizing");
    }
    console.log(`Resizing block: ${newItem.i} to ${newItem.w}×${newItem.h}`);
  };

  const handleResizeWithSnap = (layout: any, oldItem: any, newItem: any, placeholder: any, e: any, element: any) => {
    // Snap to grid (ensure dimensions are multiples of 1)
    const snappedWidth = Math.round(newItem.w);
    const snappedHeight = Math.round(newItem.h);

    // Find the current block to get its specific constraints
    const currentBlock = blocks.find((block) => block.id === newItem.i);
    const blockOption = blockOptions.find(
      (opt) => opt.type === currentBlock?.type
    );

    if (blockOption) {
      // Apply block-specific constraints using blockOptions (matching board.tsx)
      const constrainedWidth = Math.max(blockOption.minWidth, Math.min(blockOption.maxWidth, snappedWidth));
      const constrainedHeight = Math.max(blockOption.minHeight, Math.min(blockOption.maxHeight, snappedHeight));

      // Update placeholder with constrained dimensions
      if (placeholder) {
        placeholder.w = constrainedWidth;
        placeholder.h = constrainedHeight;
      }

      // Update the block in real-time
      onChange(blocks.map(block =>
        block.id === newItem.i
          ? { ...block, w: constrainedWidth, h: constrainedHeight }
          : block
      ));
    }
  };

  const handleResizeStop = (layout: any, oldItem: any, newItem: any, placeholder: any, e: any, element: any) => {
    // Remove resizing class from the grid container
    const gridContainer = document.querySelector(".react-grid-layout");
    if (gridContainer) {
      gridContainer.classList.remove("resizing");
    }
    console.log(`Resize completed: ${newItem.i} final size ${newItem.w}×${newItem.h}`);
  };

  const handleDragStart = (layout: any, oldItem: any, newItem: any, placeholder: any, e: any, element: any) => {
    // Add dragging class to the grid container
    const gridContainer = document.querySelector(".react-grid-layout");
    if (gridContainer) {
      gridContainer.classList.add("dragging");
    }
    console.log(`Dragging block: ${newItem.i} - live rearrangement enabled`);
  };

  const handleDragStop = (layout: any, oldItem: any, newItem: any, placeholder: any, e: any, element: any) => {
    // Remove dragging class from the grid container
    const gridContainer = document.querySelector(".react-grid-layout");
    if (gridContainer) {
      gridContainer.classList.remove("dragging");
    }
    console.log(`Drag completed: ${newItem.i} final position (${newItem.x}, ${newItem.y})`);
  };

  // Handle drop functionality
  const handleDrop = useCallback(
    (layout: any, item: any, e: any) => {
      // Handle drop logic here
      console.log("Drop handled:", { layout, item, e });
    },
    []
  );

  const handleDropDragOver = useCallback((e: any) => {
    // Handle drop drag over logic here
    e.preventDefault();
    return false;
  }, []);

  const handleLayoutChange = (layout: any, allLayouts: any) => {
    setLayouts(allLayouts);

    // Update blocks with new layout positions and sizes
    const updatedBlocks = blocks.map(block => {
      const layoutItem = layout.find((item: any) => item.i === block.id);
      if (layoutItem) {
        return {
          ...block,
          x: layoutItem.x,
          y: layoutItem.y,
          w: layoutItem.w,
          h: layoutItem.h,
        };
      }
      return block;
    });

    onChange(updatedBlocks);
  };


  // Calculate next available position for new blocks
  const getNextPosition = () => {
    if (blocks.length === 0) return { x: 0, y: 0 };

    // Find the maximum y position and calculate next position
    const maxY = Math.max(...blocks.map(block => (block.y || 0) + (block.h || getBlockDefaultHeight(block.type))));
    return { x: 0, y: maxY };
  };

  // Generate unique ID for new blocks
  const generateId = () => `block-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  // Create blocks with proper grid layout properties
  const createBlockWithGridLayout = (blockType: string, partialBlock: Partial<Block> = {}): Block => {
    const { y } = getNextPosition();
    const width = getBlockDefaultWidth(blockType);
    const height = getBlockDefaultHeight(blockType);

    const baseBlock: Block = {
      id: generateId(),
      type: blockType,
      position: blocks.length,
      x: 0,
      y: y,
      w: width,
      h: height,
      ...partialBlock
    } as Block;

    // Create specific block types with proper defaults
    switch (blockType) {
      case 'text':
        return {
          ...baseBlock,
          content: '',
          style: 'paragraph'
        } as TextBlock;

      case 'metrics':
        return {
          ...baseBlock,
          metrics: {
            q4Revenue: '$0K',
            profitMargin: '0%',
            yoyGrowth: '0%',
            roi: '0%'
          }
        } as MetricsBlock;

      case 'executiveSummary':
        return {
          ...baseBlock,
          title: 'Executive Summary',
          description: 'Key highlights and performance overview',
          content: '',
          items: []
        } as ExecutiveSummaryBlock;

      case 'kpiResults':
        return {
          ...baseBlock,
          title: 'KPI Results',
          description: 'Key performance indicators with trends and sparklines',
          items: [],
          kpiConfig: {
            showSummary: true,
            showSparklines: true,
            showDeltas: true,
            metricsToShow: ['total-revenue', 'revenue-growth', 'gross-margin', 'npatm'],
            dateRange: { startMonth: '', endMonth: '' }
          }
        } as KpiResultsBlock;

      default:
        return baseBlock;
    }
  };


  // Handle block selection from selector
  const handleSelectBlock = (blockType: string) => {
    const newBlock = createBlockWithGridLayout(blockType);
    const updatedBlocks = [...blocks, newBlock];
    onChange(updatedBlocks);
    setShowBlockSelector(false);
  };

  // Handle block update
  const handleBlockUpdate = (updatedBlock: Block) => {
    const updatedBlocks = blocks.map(block =>
      block.id === updatedBlock.id ? updatedBlock : block
    );
    onChange(updatedBlocks);
  };

  // Handle block deletion
  const handleBlockDelete = (blockId: string) => {
    const filteredBlocks = blocks.filter(block => block.id !== blockId);
    onChange(filteredBlocks);
  };

  // Function to validate and constrain element dimensions (from board.tsx)
  const validateElementDimensions = (block: Block): Block => {
    const blockOption = blockOptions.find(opt => opt.type === block.type);
    if (!blockOption) return block;

    // Always prioritize blockOptions constraints
    const minW = blockOption.minWidth || 2;
    const maxW = blockOption.maxWidth || 12;
    const minH = blockOption.minHeight || 2;
    const maxH = blockOption.maxHeight || 8;

    // Constrain dimensions
    const constrainedWidth = Math.max(minW, Math.min(maxW, block.w || blockOption.defaultWidth || 6));
    const constrainedHeight = Math.max(minH, Math.min(maxH, block.h || blockOption.defaultHeight || 4));

    return {
      ...block,
      w: constrainedWidth,
      h: constrainedHeight,
    };
  };

  // Function to refresh all elements with latest constraints from blockOptions
  const refreshAllBlockConstraints = () => {
    const updatedBlocks = blocks.map(validateElementDimensions);
    onChange(updatedBlocks);
    console.log("🔄 Refreshed all block constraints from latest blockOptions");
  };

  // Function to reset all elements to their new default dimensions from blockOptions
  const resetAllBlocksToDefaults = () => {
    const updatedBlocks = blocks.map((block) => {
      const blockOption = blockOptions.find(opt => opt.type === block.type);
      if (!blockOption) return block;

      return {
        ...block,
        w: blockOption.defaultWidth,
        h: blockOption.defaultHeight,
      };
    });
    onChange(updatedBlocks);
    console.log("🔄 Reset all blocks to new default dimensions from blockOptions");
  };

  // Quick resize handlers for standard grid units (1x1, 2x2, 3x3, 4x4)

  // Handle edit sidebar
  const handleEditSidebarChange = (blockId: string, isOpen: boolean) => {
    setOpenEditSidebar(isOpen ? blockId : null);
  };

  // Render individual block with proper grid wrapper
  // Pure block content renderer for grid layout
  const renderBlockContent = (block: Block) => {
    const commonProps = {
      onDelete: handleBlockDelete,
      isSelected: false,
      onSelect: () => {},
      isInColumn: false,
      isDropTarget: false,
    };

    switch (block.type) {
        case 'text':
          return (
            <TextBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as TextBlock}
              onUpdate={handleBlockUpdate}
              {...commonProps}
            />
          );

        case 'metrics':
          return (
            <MetricsBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as MetricsBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              {...commonProps}
            />
          );

        case 'executiveSummary':
          return (
            <ExecutiveSummaryBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as ExecutiveSummaryBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              selectedPeriod={selectedPeriod}
              {...commonProps}
            />
          );

        case 'kpiResults':
          return (
            <KpiResultsBlockComponent
              loggedIn={loggedIn}
              permissions={permissions}
              key={block.id}
              block={block as KpiResultsBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              {...commonProps}
            />
          );

          case 'futureOutlook':
            return (
              <FutureOutlookBlockComponent
              loggedIn={loggedIn}
              permissions={permissions}
                key={block.id}
                block={block as FutureOutlookBlock}
                onUpdate={handleBlockUpdate}
                reportData={reportData}
                onContentChange={onContentChange}
                financialData={financialData}
                {...commonProps}
              />
            )
          case 'footer':
            return (
              <FooterBlockComponent
              loggedIn={loggedIn}
              permissions={permissions}
                key={block.id}
                block={block as FooterBlock}
                onUpdate={handleBlockUpdate}
                {...commonProps}
              />
            )
          case 'columnWrapper':
            return (
              <ColumnWrapperComponent
              loggedIn={loggedIn}
              permissions={permissions}
              key={block.id}
              block={block as ColumnWrapper}
              onUpdate={handleBlockUpdate}
              onDelete={handleBlockDelete}
              isSelected={false}
              onSelect={() => {}}
              renderChildBlock={(childBlock, columnIndex) => renderBlockContent(childBlock)}
              showColumnDropZones={true}
              />
            )
        case 'banner':
          return (
            <BannerBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as BannerBlock}
              onUpdate={handleBlockUpdate}
              {...commonProps}
            />
          )

        case 'media':
          return (
            <MediaBlockComponent
              loggedIn={loggedIn}
              permissions={permissions}
              key={block.id}
              block={block as MediaBlock}
              onUpdate={handleBlockUpdate}
              {...commonProps}
            />
          )
        case 'pageBreak':
          return (
            <PageBreakBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as PageBreakBlock}
              onUpdate={handleBlockUpdate}
              {...commonProps}
            />
          )

        case 'gridMedia':
          return (
            <GridMediaBlockComponent
            loggedIn={loggedIn}
            permissions={permissions}
            key={block.id}
            block={block as GridMediaBlock}
            onUpdate={handleBlockUpdate}
            onDelete={handleBlockDelete}
            isSelected={false}
            onSelect={() => {}}
            />
          )

        case 'incomeStatement':
          return (
            <IncomeStatementBlockComponent
              loggedIn={loggedIn}
              key={block.id}
              block={block as IncomeStatementBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              {...commonProps}
            />
          );

        case 'balanceSheet':
          return (
            <BalanceSheetBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as BalanceSheetBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              {...commonProps}
            />
          );

        case 'cashFlow':
          return (
            <CashFlowBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as CashFlowBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              {...commonProps}
            />
          );

        case 'quarterlyTable':
          return (
            <QuarterlyTableBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as QuarterlyTableBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              {...commonProps}
            />
          );

        case 'financialAnalysis':
          return (
            <FinancialAnalysisBlockComponent
              key={block.id}
              block={block as FinancialAnalysisBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              {...commonProps}
            />
          );

        case 'revenueChart':
          return (
            <RevenueChartBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as RevenueChartBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              {...commonProps}
            />
          );

        case 'cogsChart':
          return (
            <COGSChartBlockComponent
              loggedIn={loggedIn}
              key={block.id}
              block={block as COGSChartBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              {...commonProps}
            />
          );

        case 'expensesChart':
          return (
            <ExpensesChartBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as ExpensesChartBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              {...commonProps}
            />
          );

        case 'glAccountChart':
          return (
            <GLAccountChartBlockComponent
              loggedIn={loggedIn}
              key={block.id}
              block={block as GLAccountChartBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen) => handleEditSidebarChange(block.id, isOpen)}
              {...commonProps}
            />
          );

        case 'glAccountComparison':
          return (
            <GLAccountComparisonBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as GLAccountComparisonBlock}
              onUpdate={(updatedBlock) => handleBlockUpdate(updatedBlock as Block)}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              {...commonProps}
            />
          );

        case 'profitabilityGraph':
          return (
            <ProfitabilityGraphBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as ProfitabilityGraphBlock}
              onUpdate={(updatedBlock) => handleBlockUpdate(updatedBlock as Block)}
              selectedPeriod={selectedPeriod}
              {...commonProps}
            />
          );

        case 'kpiProfitabilityChart':
          return (
            <KPIProfitabilityChartBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as KPIProfitabilityChartBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              {...commonProps}
            />
          );

        case 'kpiProfitabilityTable':
          return (
            <KPIProfitabilityTableBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as KPIProfitabilityTableBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              {...commonProps}
            />
          );

        case 'kpiLiquidityChart':
          return (
            <KPILiquidityChartBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as KPILiquidityChartBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              {...commonProps}
            />
          );

        case 'kpiLiquidityTable':
          return (
            <KPILiquidityTableBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as KPILiquidityTableBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              {...commonProps}
            />
          );

        case 'kpiEfficiencyChart':
          return (
            <KPIEfficiencyChartBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as KPIEfficiencyChartBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              {...commonProps}
            />
          );

        case 'kpiEfficiencyTable':
          return (
            <KPIEfficiencyTableBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as KPIEfficiencyTableBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              {...commonProps}
            />
          );

        case 'individualMetric':
          return (
            <IndividualMetricBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as IndividualMetricBlock}
              onUpdate={handleBlockUpdate}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              {...commonProps}
            />
          );

        case 'groupedMetrics':
          return (
            <GroupedMetricsBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as GroupedMetricsBlock}
              onUpdate={handleBlockUpdate}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              {...commonProps}
            />
          );

        // Add other cases as needed...
        default:
          return <div>Unsupported block type: {block.type}</div>;
      }
    };

  // Show delete confirmation
  const showDeleteConfirmation = (blockId: string, blockTitle: string) => {
    setDeleteConfirmation({
      isOpen: true,
      blockId,
      blockTitle,
    });
  };

  // Handle delete block
  const handleDeleteBlock = (blockId: string) => {
    const updatedBlocks = blocks.filter((block: Block) => block.id !== blockId);
    onChange(updatedBlocks);
    // Close the confirmation modal
    setDeleteConfirmation({
      isOpen: false,
      blockId: null,
      blockTitle: null,
    });
  };

  // Handle add block
  const handleAddBlock = () => {
    if (editorRef.current) {
      const rect = editorRef.current.getBoundingClientRect();
      setSelectorPosition({
        top: rect.top + 50,
        left: rect.left + rect.width / 2 - 160
      });
      setShowBlockSelector(true);
    }
  };

  return (
    <div ref={editorRef} className="block-editor p-4 min-h-screen bg-gray-50">
      {/* Block Selector */}
      {showBlockSelector && (
        <BlockSelector
          onSelectBlock={handleSelectBlock}
          onClose={() => setShowBlockSelector(false)}
          position={selectorPosition}
          query=""
        />
      )}


      {/* Grid Layout Container */}
      <div className="grid-container">
        <ResponsiveGridLayout
          className="layout"
          layouts={layouts}
          breakpoints={breakpoints}
          cols={cols}
          rowHeight={rowHeight}
          onLayoutChange={(layout, allLayouts) => {
            console.log('📐 Layout changed - items:', layout?.length || 0);
            setLayouts(allLayouts);

            // Skip syncing back to blocks if this was a manual update to prevent conflicts
            if (isManualUpdate.current) {
              console.log('⏭️ Skipping layout sync - manual update in progress');
              return;
            }

            // Sync layout changes back to blocks state
            if (layout && layout.length > 0) {
              const updatedBlocks = blocks.map(block => {
                const layoutItem = layout.find((item: any) => item.i === block.id);
                if (layoutItem) {
                  return {
                    ...block,
                    x: layoutItem.x,
                    y: layoutItem.y,
                    w: layoutItem.w,
                    h: layoutItem.h,
                  };
                }
                return block;
              });

              // Only update if there are actual changes
              const hasChanges = updatedBlocks.some((block, index) => {
                const original = blocks[index];
                return block.x !== original.x || block.y !== original.y ||
                       block.w !== original.w || block.h !== original.h;
              });

              if (hasChanges) {
                console.log('🔄 Syncing layout changes back to blocks');
                onChange(updatedBlocks);
              }
            }
          }}

          onResizeStart={handleResizeStart}
          onResize={handleResizeWithSnap}
          onResizeStop={handleResizeStop}
          onDragStart={handleDragStart}
          onDragStop={handleDragStop}
          isDraggable={true}
          isResizable={true}
          draggableHandle=".drag-handle"
          resizeHandles={['se', 'sw', 'ne', 'nw', 's', 'n', 'e', 'w']}
          margin={[16, 16]}
          containerPadding={[0, 0]}
          useCSSTransforms={true}
          preventCollision={false}
          compactType="vertical"
          allowOverlap={false}
          onDrop={handleDrop}
          onDropDragOver={handleDropDragOver}
          droppingItem={{
            i: "__dropping-elem__",
            h: 4,
            w: 6,
          }}
          key={`grid-${blocks.length}-${gridKey}`}
        >
          {blocks.map((block) => (
            <div
              key={block.id}
              ref={(el) => {
                if (el) {
                  blockRefsMap.current.set(block.id, el);
                } else {
                  blockRefsMap.current.delete(block.id);
                }
              }}
              className="group relative bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden"
              data-element-id={block.id}
              data-testid={`element-${block.id}`}
              data-block-id={block.id}
            >
              {/* Block Controls Header */}
              <div className="absolute top-2 right-2 z-50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 react-grid-no-drag">
                <div className="flex items-center space-x-1 bg-white/90 backdrop-blur-sm rounded-lg p-1 shadow-sm border border-gray-200">
                  {/* Edit and Delete Controls */}
                  <div className="flex items-center space-x-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        e.nativeEvent.stopImmediatePropagation();
                        handleEditSidebarChange(block.id, !openEditSidebar || openEditSidebar !== block.id);
                      }}
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                      }}
                      className="h-6 w-6 p-0 text-xs hover:bg-blue-50 hover:text-blue-600 transition-colors"
                      title="Edit"
                    >
                      <Edit3 className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        e.nativeEvent.stopImmediatePropagation();
                        showDeleteConfirmation(block.id, block.type);
                      }}
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                      }}
                      className="h-6 w-6 p-0 text-xs hover:bg-red-50 hover:text-red-600 transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>

                  {/* Size Controls */}
                  <div className="flex items-center space-x-1 border-l border-gray-200 pl-1 react-grid-no-drag">
                    <div className="text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded text-center">
                      {block.w || blockOptions.find(opt => opt.type === block.type)?.defaultWidth || 6}×{block.h || blockOptions.find(opt => opt.type === block.type)?.defaultHeight || 4}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          e.nativeEvent.stopImmediatePropagation();
                          quickResizeBlock(block.id, 'small');
                        }}
                        onMouseDown={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                        }}
                        className="h-6 w-6 p-0 text-xs hover:bg-blue-50 hover:text-blue-600 transition-colors"
                        title="Small (3×2)"
                      >
                        S
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          e.nativeEvent.stopImmediatePropagation();
                          quickResizeBlock(block.id, 'medium');
                        }}
                        onMouseDown={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                        }}
                        className="h-6 w-6 p-0 text-xs hover:bg-blue-50 hover:text-blue-600 transition-colors"
                        title="Medium (6×4)"
                      >
                        M
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          e.nativeEvent.stopImmediatePropagation();
                          quickResizeBlock(block.id, 'large');
                        }}
                        onMouseDown={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                        }}
                        className="h-6 w-6 p-0 text-xs hover:bg-blue-50 hover:text-blue-600 transition-colors"
                        title="Large (8×6)"
                      >
                        L
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          e.nativeEvent.stopImmediatePropagation();
                          quickResizeBlock(block.id, 'wide');
                        }}
                        onMouseDown={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                        }}
                        className="h-6 w-6 p-0 text-xs hover:bg-blue-50 hover:text-blue-600 transition-colors"
                        title="Wide (10×3)"
                      >
                        W
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          e.nativeEvent.stopImmediatePropagation();
                          quickResizeBlock(block.id, 'tall');
                        }}
                        onMouseDown={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                        }}
                        className="h-6 w-6 p-0 text-xs hover:bg-blue-50 hover:text-blue-600 transition-colors"
                        title="Tall (4×8)"
                      >
                        T
                      </Button>
                    </div>
                  </div>

                  {/* Constraints Info Panel (from board.tsx) */}
                  <div className="flex items-center space-x-1 border-l border-gray-200 pl-1 react-grid-no-drag">
                    <div className="text-xs text-gray-500 bg-gray-50 px-2 py-1 rounded">
                      <span className="font-medium">Constraints:</span>
                      <div className="text-[10px]">
                        Min: {blockOptions.find(opt => opt.type === block.type)?.minWidth || 2}×{blockOptions.find(opt => opt.type === block.type)?.minHeight || 2}
                      </div>
                      <div className="text-[10px]">
                        Max: {blockOptions.find(opt => opt.type === block.type)?.maxWidth || 12}×{blockOptions.find(opt => opt.type === block.type)?.maxHeight || 8}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Drag Handle */}
              <div className="absolute top-2 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all duration-200 z-10 cursor-move drag-handle">
                <div className="bg-white/90 backdrop-blur-sm rounded-lg p-1 shadow-sm border border-gray-200">
                  <Move className="h-4 w-4 text-gray-400 hover:text-blue-600" />
                </div>
              </div>

              <div
                className="block-content-wrapper w-full relative p-2 h-full overflow-hidden"
              >
                {renderBlockContent(block)}
              </div>
            </div>
          ))}
        </ResponsiveGridLayout>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirmation.isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 shadow-xl border border-gray-200">
            <div className="flex items-center space-x-3 mb-4">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                  <Trash2 className="h-5 w-5 text-red-600" />
                </div>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  Delete Block
                </h3>
                <p className="text-sm text-gray-600">
                  This action cannot be undone
                </p>
              </div>
            </div>

            <div className="mb-6">
              <p className="text-gray-700">
                Are you sure you want to delete{" "}
                <span className="font-medium text-gray-900">
                  "{deleteConfirmation.blockTitle}"
                </span>{" "}
                block?
              </p>
            </div>

            <div className="flex justify-end space-x-3">
              <Button
                variant="outline"
                onClick={() => {
                  setDeleteConfirmation({
                    isOpen: false,
                    blockId: null,
                    blockTitle: null,
                  });
                }}
                className="border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  if (deleteConfirmation.blockId) {
                    handleDeleteBlock(deleteConfirmation.blockId);
                  }
                }}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
