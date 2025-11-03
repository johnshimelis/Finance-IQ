import React, { useState, useRef, useEffect } from "react";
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
  GLRevenueVsExpensesChartBlock,
  GLExpensesAnalysisBlock,
  ProfitabilityGraphBlock,
  KPIProfitabilityChartBlock,
  KPIProfitabilityTableBlock,
  FutureOutlookBlock,
  FooterBlock,
  ColumnWrapper,
  BannerBlock,
  MediaBlock,
  PageBreakBlock,
  BlockInsertOption,
  GridMediaBlock,
  IndividualMetricBlock,
  MetricGroupBlock,
  GroupedMetricsBlock,
  KPILiquidityChartBlock,
  KPILiquidityTableBlock,
  KPIEfficiencyChartBlock,
  KPIEfficiencyTableBlock,
  KpiResultsBlock,
} from "../../types/blocks";
import { type SelectedPeriod } from "../../utils/financialDataService";
import BlockSelector from "./BlockSelector";
import TextBlockComponent from "./TextBlockComponent";
import MetricsBlockComponent from "./MetricsBlockComponent";
import IndividualMetricBlockComponent from "./IndividualMetricBlockComponent";
import GroupedMetricsBlockComponent from "./GroupedMetricsBlockComponent";

import ExecutiveSummaryBlockComponent from "./ExecutiveSummaryBlockComponent";
import FinancialAnalysisBlockComponent from "./FinancialAnalysisBlockComponent";
import QuarterlyTableBlockComponent from "./QuarterlyTableBlockComponent";
import IncomeStatementBlockComponent from "./IncomeStatementBlockComponent";
import BalanceSheetBlockComponent from "./BalanceSheetBlockComponent";
import CashFlowBlockComponent from "./CashFlowBlockComponent";
import RevenueChartBlockComponent from "./RevenueChartBlockComponent";
import COGSChartBlockComponent from "./COGSChartBlockComponent";
import ExpensesChartBlockComponent from "./ExpensesChartBlockComponent";
import GLAccountChartBlockComponent from "./GLAccountChartBlockComponent";
import GLAccountComparisonBlockComponent from "./GLAccountComparisonBlockComponent";

import KPIProfitabilityChartBlockComponent from "./KPIProfitabilityChartBlockComponent";
import KPIProfitabilityTableBlockComponent from "./KPIProfitabilityTableBlockComponent";
import FutureOutlookBlockComponent from "./FutureOutlookBlockComponent";
import FooterBlockComponent from "./FooterBlockComponent";
import ColumnWrapperComponent from "./ColumnWrapperComponent";
import BannerBlockComponent from "./BannerBlockComponent";
import MediaBlockComponent from "./MediaBlockComponent";
import PageBreakBlockComponent from "./PageBreakBlockComponent";
import ResizableBlockWrapper from "./ResizableBlockWrapper";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import GridMediaBlockComponent from "./GridMediaBlockComponent";
import GridFinancialAnalysisBlockComponent from "./GridFinancialAnalysisBlockComponent";
import KPILiquidityChartBlockComponent from "./KPILiquidityChartBlockComponent";
import KPILiquidityTableBlockComponent from "./KPILiquidityTableBlockComponent";
import KPIEfficiencyChartBlockComponent from "./KPIEfficiencyChartBlockComponent";
import KPIEfficiencyTableBlockComponent from "./KPIEfficiencyTableBlockComponent";
import ProfitabilityGraphBlockComponent from "./ProfitabilityGraphBlockComponent";
import KpiResultsBlockComponent from "./KpiResultsBlockComponent";
import { Permissions } from "../../types/permissions";

// Import the CSS for ResizableBlockWrapper
import "./ResizableBlockWrapper.css";

// Block insert button component
interface BlockInsertButtonProps {
  onInsert: (event: React.MouseEvent) => void;
}

const BlockInsertButton: React.FC<BlockInsertButtonProps> = ({ onInsert }) => {
  return (
    <div className="block-insert-divider group relative py-1 -my-1">
      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="h-px w-full bg-secondary group-hover:bg-blue-200"></div>
        <div className="absolute flex items-center justify-center">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onInsert(e);
            }}
            className="flex items-center justify-center h-6 w-6 rounded-full bg-blue-50 dark:bg-blue-900/200 hover:bg-blue-600 text-white transition-colors"
            aria-label="Add block"
          >
            <Plus className="h-4 w-4" />
          </button>

          {/* Tooltip */}
          <div className="absolute top-full mt-1 bg-gray-800 text-white text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap">
            Add block
          </div>
        </div>
      </div>
    </div>
  );
};

// Block options array - keeping it in sync with BlockSelector
const blockOptions: BlockInsertOption[] = [
  // Content Blocks
  {
    type: "text",
    label: "Text",
    description: "Add a paragraph or heading",
    icon: "Type",
    category: "content",
  },
  {
    type: "executiveSummary",
    label: "Executive Summary",
    description: "Key highlights and performance overview",
    icon: "Briefcase",
    category: "content",
  },

  // Financial Analysis Blocks
  {
    type: "metrics",
    label: "Metrics Cards",
    description: "Display key financial metrics",
    icon: "Calculator",
    category: "financial",
  },
  {
    type: "financialAnalysis",
    label: "Financial Analysis",
    description: "Revenue and expense analysis",
    icon: "TrendingUp",
    category: "financial",
  },
  {
    type: "quarterlyTable",
    label: "Yearly Performance",
    description: "Yearly financial data table",
    icon: "Table",
    category: "financial",
  },
  {
    type: "incomeStatement",
    label: "Income Statement",
    description: "Revenue and expense breakdown",
    icon: "FileBarChart",
    category: "financial",
  },
  {
    type: "balanceSheet",
    label: "Balance Sheet",
    description: "Assets, liabilities and equity breakdown",
    icon: "FileBarChart2",
    category: "financial",
  },
  {
    type: "cashFlow",
    label: "Cash Flow Statement",
    description: "Operating, investing, and financing activities",
    icon: "CreditCard",
    category: "financial",
  },
  {
    type: "revenueChart",
    label: "Revenue Chart",
    description: "Visual revenue growth trends",
    icon: "LineChart",
    category: "analysis",
  },

  {
    type: "cogsChart",
    label: "COGS Chart",
    description: "Cost of goods sold trends and analysis",
    icon: "Package",
    category: "analysis",
  },
  {
    type: "expensesChart",
    label: "Expenses Chart",
    description: "Operating expenses trends and analysis",
    icon: "Receipt",
    category: "analysis",
  },

  {
    type: "kpiEfficiencyChart",
    label: "KPI Efficiency Chart",
    description: "Efficiency metrics and trends visualization",
    icon: "Activity",
    category: "kpi",
  },

  {
    type: "futureOutlook",
    label: "Future Outlook",
    description: "Projections and strategic outlook",
    icon: "Target",
    category: "analysis",
  },
  {
    type: "footer",
    label: "Report Footer",
    description: "Company information and copyright",
    icon: "FileSignature",
    category: "content",
  },
  {
    type: "columnWrapper",
    label: "Columns Layout",
    description: "Side-by-side column layout (max 3)",
    icon: "Columns",
    category: "content",
  },

  // Special Blocks
  {
    type: "pageBreak",
    label: "Page Break",
    description: "Force content below to start on a new page in PDF",
    icon: "Scissors",
    category: "content",
  },
  {
    type: "banner",
    label: "Banner",
    description: "Colored background with editable text",
    icon: "Palette",
    category: "content",
  },

  {
    type: "media",
    label: "Media",
    description: "Images, videos, or galleries",
    icon: "Image",
    category: "content",
  },
  {
    type: "gridMedia",
    label: "Grid Media Gallery",
    description: "Multiple images in a flexible grid layout",
    icon: "Images",
    category: "content",
  },
  {
    type: "kpiProfitabilityTable",
    label: "KPI Profitability Table",
    description: "Profitability metrics and data table",
    icon: "Table",
    category: "kpi",
  },
  {
    type: "kpiLiquidityChart",
    label: "KPI Liquidity Chart",
    description: "Liquidity metrics chart visualization",
    icon: "LineChart",
    category: "kpi",
  },
  {
    type: "kpiLiquidityTable",
    label: "KPI Liquidity Table",
    description: "Liquidity metrics and data table",
    icon: "Table",
    category: "kpi",
  },
  {
    type: "kpiEfficiencyTable",
    label: "KPI Efficiency Table",
    description: "Efficiency metrics and data table",
    icon: "Table",
    category: "kpi",
  },
  {
    type: "kpiResults",
    label: "KPI Results",
    description: "KPI metrics with sparklines and trends",
    icon: "BarChart3",
    category: "kpi",
  },
];

interface BlockEditorProps {
  permissions: Permissions | null;
  blocks: Block[];
  onChange: (blocks: Block[]) => void;
  // All the props needed for the original sections
  reportData: any;
  onContentChange: (field: string, value: string) => void;
  onTableDataChange: (data: any[]) => void;
  onTableHeaderChange: (headers: any) => void;
  financialData: any;
  chartData: any[];
  selectedPeriod: SelectedPeriod;
  onSetClickPosition?: (position: number) => void;
  loggedIn?: boolean;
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
  loggedIn = true,
}: BlockEditorProps) {
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [showBlockSelector, setShowBlockSelector] = useState(false);
  const [selectorPosition, setSelectorPosition] = useState({ top: 0, left: 0 });
  const [insertPosition, setInsertPosition] = useState<number>(0);
  const [isTyping, setIsTyping] = useState(false);
  const [currentContent, setCurrentContent] = useState("");
  const [draggedBlock, setDraggedBlock] = useState<string | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<string | null>(null);
  const [clickPosition, setClickPosition] = useState<number | null>(null);
  const typingAreaRef = useRef<HTMLDivElement>(null);
  const [openEditSidebar, setOpenEditSidebar] = useState<string | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const [blockSelectorQuery, setBlockSelectorQuery] = useState("");
  const [activeTypingAreaId, setActiveTypingAreaId] = useState<string | null>(
    null
  );
  const [activeTypingAreaPosition, setActiveTypingAreaPosition] =
    useState<number>(0);

  useEffect(() => {
    if (onSetClickPosition && clickPosition !== null) {
      onSetClickPosition(clickPosition);
    }
  }, [clickPosition, onSetClickPosition]);

  // Generate unique ID for new blocks
  const generateId = () =>
    `block-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  // Helper function to get filtered block options (same logic as in BlockSelector)
  const getFilteredBlockOptions = (query: string) => {
    return blockOptions.filter(
      (option) =>
        option.label.toLowerCase().includes(query.toLowerCase()) ||
        option.description.toLowerCase().includes(query.toLowerCase())
    );
  };

  // Column management functions
  const createColumnWrapper = (block1: Block, block2: Block): ColumnWrapper => {
    return {
      id: generateId(),
      type: "columnWrapper",
      position: Math.min(block1.position, block2.position),
      columns: [[block1], [block2]], // Each column is its own array
      columnCount: 2,
    };
  };

  const addBlockToColumn = (
    columnWrapperId: string,
    blockId: string,
    columnIndex: number
  ) => {
    console.log("Adding block to column:", {
      columnWrapperId,
      blockId,
      columnIndex,
    });

    try {
      // First, check if the block exists
      const draggedBlock = blocks.find((b) => b.id === blockId);
      if (!draggedBlock) {
        console.error("Block not found:", blockId);
        return;
      }

      // Make a copy of blocks to work with
      let updatedBlocks = [...blocks];

      // Check if the block is already in any column wrapper
      let blockFoundInColumn = false;
      updatedBlocks = updatedBlocks.map((block) => {
        if (block.type === "columnWrapper") {
          const columnWrapper = block as ColumnWrapper;
          let blockFound = false;

          // Check if block is in any column of this wrapper
          for (let i = 0; i < columnWrapper.columns.length; i++) {
            if (columnWrapper.columns[i]?.some((b) => b.id === blockId)) {
              blockFound = true;
              blockFoundInColumn = true;
              break;
            }
          }

          // If block is found in this wrapper, remove it
          if (blockFound) {
            const newColumns = columnWrapper.columns.map((column) =>
              column.filter((b) => b.id !== blockId)
            );

            return {
              ...columnWrapper,
              columns: newColumns,
            };
          }
        }
        return block;
      });

      // Now add the block to the target column
      updatedBlocks = updatedBlocks.map((block) => {
        if (block.type === "columnWrapper" && block.id === columnWrapperId) {
          const columnWrapper = block as ColumnWrapper;
          const newColumns = [...columnWrapper.columns];

          // Ensure we have enough columns
          while (newColumns.length <= columnIndex) {
            newColumns.push([]);
          }

          // Add block to the specified column (using a deep copy to avoid reference issues)
          const blockCopy = JSON.parse(JSON.stringify(draggedBlock));
          newColumns[columnIndex] = [...newColumns[columnIndex], blockCopy];

          return {
            ...columnWrapper,
            columns: newColumns,
          };
        }
        return block;
      });

      // If the block wasn't already in a column, remove it from the main flow
      if (!blockFoundInColumn) {
        updatedBlocks = updatedBlocks.filter((block) => block.id !== blockId);
      }

      onChange(updatedBlocks);
    } catch (error) {
      console.error("Error in addBlockToColumn:", error);
    }
  };

  const removeBlockFromColumn = (blockId: string) => {
    console.log("Removing block from column:", blockId);

    try {
      // Find the block in any column wrapper
      let removedBlock: Block | null = null;
      let updatedBlocks = [...blocks];

      // First pass: Find and remove the block from any column
      updatedBlocks = updatedBlocks
        .map((block) => {
          if (block.type === "columnWrapper") {
            const columnWrapper = block as ColumnWrapper;
            let blockFound = false;

            // Check all columns for the block
            const newColumns = columnWrapper.columns.map((column) => {
              const blockIndex = column.findIndex((b) => b.id === blockId);
              if (blockIndex !== -1) {
                blockFound = true;
                // Save a copy of the removed block
                removedBlock = JSON.parse(JSON.stringify(column[blockIndex]));
                // Return column without this block
                return column.filter((b) => b.id !== blockId);
              }
              return column;
            });

            if (blockFound) {
              // Check if the column wrapper should be kept
              const totalBlocks = newColumns.reduce(
                (sum, col) => sum + col.length,
                0
              );

              if (totalBlocks === 0) {
                // No blocks left - remove the wrapper entirely
                return null;
              } else {
                // Update the column wrapper with new columns
                return {
                  ...columnWrapper,
                  columns: newColumns,
                };
              }
            }
          }
          return block;
        })
        .filter((block) => block !== null) as Block[];

      // Add the removed block back to the main flow
      if (removedBlock) {
        // Find a good position to insert the block (before any footer)
        const insertIndex = updatedBlocks.findIndex((b) => b.type === "footer");
        if (insertIndex !== -1) {
          updatedBlocks.splice(insertIndex, 0, removedBlock);
        } else {
          updatedBlocks.push(removedBlock);
        }
      }

      onChange(updatedBlocks);
    } catch (error) {
      console.error("Error in removeBlockFromColumn:", error);
    }
  };

  // Get exact cursor position by creating a temporary element
  const getExactCursorPosition = () => {
    if (!typingAreaRef.current) return { top: 0, left: 0 };

    // Use typing area position as fallback - much simpler and more reliable
    const rect = typingAreaRef.current.getBoundingClientRect();
    return {
      top: rect.bottom + 4, // Use viewport coordinates, not adding scrollY
      left: rect.left,
    };
  };

  // Get position for a specific typing area
  const getTypingAreaPosition = (element: HTMLElement) => {
    const rect = element.getBoundingClientRect();
    return {
      top: rect.bottom + 8,
      left: rect.left,
    };
  };

  // Find the position to insert a block based on the typing area location
  const findTypingAreaSectionIndex = (typingAreaElement: HTMLElement) => {
    // Find the next block element after this typing area
    let nextBlock = typingAreaElement.nextElementSibling;

    // Look for the closest next block with data-block-id
    while (nextBlock && !nextBlock.hasAttribute("data-block-id")) {
      nextBlock = nextBlock.nextElementSibling;
    }

    if (nextBlock) {
      // Find this block in our blocks array
      const blockId = nextBlock.getAttribute("data-block-id");
      const blockIndex = blocks.findIndex((block) => block.id === blockId);
      if (blockIndex !== -1) {
        // Insert at this index, pushing the block down
        return blockIndex;
      }
    }

    // If no next block found, insert at the end (before footer)
    return blocks.filter((block) => block.type !== "footer").length;
  };

  // Handle input in the typing area
  const handleTypingAreaInput = (e: React.FormEvent<HTMLDivElement>) => {
    const content = e.currentTarget.textContent || "";

    // Check if content contains '/' and extract search query
    const lastSlashIndex = content.lastIndexOf("/");
    if (lastSlashIndex !== -1) {
      // Found a '/', extract the search query after it
      const searchQuery = content.substring(lastSlashIndex + 1);

      if (!showBlockSelector) {
        // First time showing selector - get position from the active typing area
        const position = getTypingAreaPosition(e.currentTarget);
        setSelectorPosition(position);

        // Find the position of this typing area by looking at the DOM structure
        const typingAreaElement = e.currentTarget;
        const sectionIndex = findTypingAreaSectionIndex(typingAreaElement);
        setInsertPosition(sectionIndex);
        setActiveTypingAreaPosition(sectionIndex);
        setShowBlockSelector(true);
      }

      // Update search query for filtering
      setBlockSelectorQuery(searchQuery);
    } else {
      // No '/' found, hide selector if it was showing
      if (showBlockSelector) {
        setShowBlockSelector(false);
        setBlockSelectorQuery("");
      }
    }

    setCurrentContent(content);

    if (!isTyping && content.length > 0) {
      setIsTyping(true);
    }
  };

  // Handle key down in typing area
  const handleTypingAreaKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();

      // If BlockSelector is showing and there are filtered options, select the first one
      if (showBlockSelector) {
        // We need to get the filtered options here - let's pass the query to a helper function
        const filteredOptions = getFilteredBlockOptions(blockSelectorQuery);
        if (filteredOptions.length > 0) {
          // Select the first filtered option
          handleSelectBlock(filteredOptions[0].type);
          return;
        }
      }

      // Otherwise, create text block with current content
      if (currentContent.trim()) {
        createTextBlock(currentContent);
      }
      // Reset typing area
      setCurrentContent("");
      setIsTyping(false);
      setBlockSelectorQuery("");
      if (typingAreaRef.current) {
        typingAreaRef.current.textContent = "";
      }
    } else if (e.key === "Escape") {
      // Close block selector if open
      if (showBlockSelector) {
        setShowBlockSelector(false);
        setBlockSelectorQuery("");
      }
    }
  };

  // Create a new text block
  const createTextBlock = (content: string) => {
    const nonFooterBlocks = blocks.filter((block) => block.type !== "footer");

    // Remove the slash and any search query from content
    let cleanContent = content;
    const lastSlashIndex = content.lastIndexOf("/");
    if (lastSlashIndex !== -1) {
      cleanContent = content.substring(0, lastSlashIndex);
    }

    const newBlock: TextBlock = {
      id: generateId(),
      type: "text",
      position: activeTypingAreaPosition,
      content: cleanContent,
      style: "paragraph",
    };

    // Insert at the active typing area position
    const newBlocks = [...blocks];
    const insertIndex = Math.min(
      activeTypingAreaPosition,
      nonFooterBlocks.length
    );
    newBlocks.splice(insertIndex, 0, newBlock);

    // Update positions
    const updatedBlocks = newBlocks.map((block, index) => ({
      ...block,
      position: index,
    }));

    onChange(updatedBlocks);
    setSelectedBlockId(newBlock.id);
  };

  // Handle block selection from selector
  const handleSelectBlock = (blockType: string) => {
    let newBlock: Block;

    const baseBlock = {
      id: generateId(),
      position: insertPosition,
    };

    // Create the block based on selected type
    switch (blockType) {
      case "text":
        newBlock = {
          ...baseBlock,
          type: "text",
          content: currentContent,
          style: "paragraph",
        } as TextBlock;
        break;
      case "metrics":
        newBlock = {
          ...baseBlock,
          type: "metrics",
          metrics: {
            q4Revenue: "$0K", // Will be populated dynamically
            profitMargin: "0%", // Will be populated dynamically
            yoyGrowth: "0%", // Will be populated dynamically
            roi: "0%", // Will be populated dynamically
          },
        } as MetricsBlock;
        break;
      case "executiveSummary":
        newBlock = {
          ...baseBlock,
          type: "executiveSummary",
          title: "Executive Summary",
          description: "Key highlights and performance overview",
          content: "",
          items: [], // Will be populated dynamically from financial data
        } as ExecutiveSummaryBlock;
        break;
      case "financialAnalysis":
        newBlock = {
          ...baseBlock,
          type: "financialAnalysis",
          layout: "grid",
          title: "Financial Analysis",
          description: "Drag to rearrange and choose layout",
          items: [
            {
              id: generateId(),
              title: "Revenue Analysis",
              description: "Detailed revenue breakdown",
              content: "",
              rowIndex: 0,
              columnIndex: 0,
            },
            {
              id: generateId(),
              title: "Expense Management",
              description: "Cost analysis and optimization",
              content: "",
              rowIndex: 0,
              columnIndex: 1,
            },
          ],
        } as FinancialAnalysisBlock;
        break;
      case "quarterlyTable":
        newBlock = {
          ...baseBlock,
          type: "quarterlyTable",
          title: "Financial Performance",
          description: "Quarterly financial data",
          headers: {},
          data: [], // Will be populated dynamically
        } as QuarterlyTableBlock;
        break;
      case "incomeStatement":
        newBlock = {
          ...baseBlock,
          type: "incomeStatement",
          title: "Income Statement Analysis",
          description: "Revenue and expense breakdown",
        } as IncomeStatementBlock;
        break;
      case "balanceSheet":
        newBlock = {
          ...baseBlock,
          type: "balanceSheet",
          title: "Balance Sheet Analysis",
          description: "Assets, liabilities and equity breakdown",
        } as BalanceSheetBlock;
        break;
      case "cashFlow":
        newBlock = {
          ...baseBlock,
          type: "cashFlow",
          title: "Cash Flow Statement",
          description: "Operating, investing, and financing activities",
        } as CashFlowBlock;
        break;
      case "revenueChart":
        newBlock = {
          ...baseBlock,
          type: "revenueChart",
          title: "Revenue Growth Trends",
          description: "Visual revenue growth analysis",
          chartType: "line",
          chartColor: "#3b82f6",
          showLegend: true,
          showGrid: true,
          showSummary: true,
          metricsToShow: ["revenue", "grossProfit", "netProfit"],
          metricsConfig: {
            revenue: {
              chartType: "line",
              color: "#10b981", // Green
            },
            grossProfit: {
              chartType: "line",
              color: "#8b5cf6", // Purple
            },
            netProfit: {
              chartType: "line",
              color: "#3b82f6", // Blue
            },
          },
        } as RevenueChartBlock;
        break;
      case "cogsChart":
        newBlock = {
          ...baseBlock,
          type: "cogsChart",
          title: "Cost of Goods Sold Analysis",
          description:
            "Track COGS trends, components, and efficiency over time",
          chartType: "line",
          chartColor: "#ef4444", // Red theme for COGS
          showLegend: true,
          showGrid: true,
          showSummary: true,
          metricsToShow: ["cogs", "cogsPercentage"],
          dateRange: {
            startMonth: "",
            endMonth: "",
          },
          metricsConfig: {
            cogs: {
              chartType: "line",
              color: "#ef4444", // Red
            },
            cogsPercentage: {
              chartType: "line",
              color: "#f97316", // Orange
            },
          },
        } as COGSChartBlock;
        break;
      case "expensesChart":
        newBlock = {
          ...baseBlock,
          type: "expensesChart",
          title: "Expenses Analysis",
          description:
            "Track operating expenses, cost management, and spending efficiency over time",
          chartConfig: {
            chartType: "line",
            chartColor: "#f59e0b", // Amber theme for Expenses
            showLegend: true,
            showGrid: true,
            showSummary: true,
            metricsToShow: ["expenses", "expensesPercentage"],
            dateRange: {
              startMonth: "",
              endMonth: "",
            },
            metricsConfig: {
              expenses: {
                chartType: "line",
                color: "#f59e0b", // Amber
              },
              expensesPercentage: {
                chartType: "line",
                color: "#f97316", // Orange
              },
            },
          },
        } as ExpensesChartBlock;
        break;

      case "glAccountChart":
        newBlock = {
          ...baseBlock,
          type: "glAccountChart",
          title: "GL Account Analysis",
          description: "Compare GL account groups and trends over time",
          chartConfig: {
            chartType: "line",
            chartColor: "#3b82f6", // Blue theme for GL Account Chart
            showLegend: true,
            showGrid: true,
            showSummary: true,
            groupsToShow: ["revenue", "cogs"],
            dateRange: {
              startMonth: "",
              endMonth: "",
            },
            groupsConfig: {
              revenue: {
                chartType: "line",
                color: "#3b82f6",
                category: "incomeStatement",
                enabled: true,
              },
              cogs: {
                chartType: "bar",
                color: "#ef4444",
                category: "incomeStatement",
                enabled: true,
              },
            },
          },
        } as GLAccountChartBlock;
        break;

      case "glAccountComparison":
        newBlock = {
          ...baseBlock,
          type: "glAccountComparison",
          title: "GL Account Comparison",
          comparisonMode: "previous",
          accounts: [],
          showValues: true,
          showPercentages: true,
          sortBy: "value",
          sortOrder: "desc",
          showGrid: true,
        } as GLAccountComparisonBlock;
        break;

      case "glRevenueVsExpensesChart":
        newBlock = {
          ...baseBlock,
          type: "glRevenueVsExpensesChart",
          title: "Revenue vs Expenses Analysis",
          description: "Compare revenue and expense trends over time",
          chartConfig: {
            chartType: "line",
            chartColor: "#10b981",
            showLegend: true,
            showGrid: true,
            showSummary: true,
            groupsToShow: ["revenue", "opex"],
            dateRange: {
              startMonth: "",
              endMonth: "",
            },
            groupsConfig: {
              revenue: {
                chartType: "line",
                color: "#10b981",
                category: "incomeStatement",
                enabled: true,
              },
              opex: {
                chartType: "line",
                color: "#ef4444",
                category: "incomeStatement",
                enabled: true,
              },
            },
          },
        } as GLRevenueVsExpensesChartBlock;
        break;

      case "glExpensesAnalysis":
        newBlock = {
          ...baseBlock,
          type: "glExpensesAnalysis",
          title: "Expenses Analysis",
          width: 98.67,
          comparisonMode: "next",
          accounts: [
            {
              id: "6000",
              color: "#3B82F6",
              label: "Expenses",
              enabled: true,
            },
            {
              id: "6650",
              color: "#10B981",
              label: "IT Expenses",
              enabled: true,
            },
            {
              id: "6100",
              color: "#F59E0B",
              label: "G&A Expenses",
              enabled: true,
            },
            {
              id: "6600",
              color: "#EF4444",
              label: "Facilities Related Expenses",
              enabled: true,
            },
            {
              id: "6400",
              color: "#06B6D4",
              label: "T&E Expenses",
              enabled: true,
            },
            {
              id: "6750",
              color: "#06B6D4",
              label: "Marketing Expenses",
              enabled: true,
            },
          ],
          showGrid: true,
          sortBy: "value",
          sortOrder: "desc",
          showValues: true,
          showPercentages: true,
        } as GLExpensesAnalysisBlock;
        break;

      case "profitabilityGraph":
        newBlock = {
          ...baseBlock,
          type: "profitabilityGraph",
          title: "Profitability Analysis",
          description: "Revenue vs costs breakeven analysis",
        } as ProfitabilityGraphBlock;
        break;

      case "kpiEfficiencyChart":
        newBlock = {
          ...baseBlock,
          type: "kpiEfficiencyChart",
          title: "KPI Efficiency Chart",
          description: "Efficiency metrics chart visualization",
          chartConfig: {
            chartType: "line",
            chartColor: "#0ea5e9", // Sky blue theme for KPI Efficiency
            showLegend: true,
            showGrid: true,
            showSummary: true,
            metricsToShow: [
              "assetTurnover",
              "inventoryTurnover",
              "receivablesTurnover",
              "payablesTurnover",
            ],
            dateRange: {
              startMonth: "",
              endMonth: "",
            },
            metricsConfig: {
              assetTurnover: {
                chartType: "line",
                color: "#0ea5e9", // Sky blue
              },
              inventoryTurnover: {
                chartType: "line",
                color: "#06b6d4", // Cyan
              },
              receivablesTurnover: {
                chartType: "line",
                color: "#0284c7", // Light blue
              },
              payablesTurnover: {
                chartType: "line",
                color: "#0369a1", // Dark blue
              },
            },
          },
        } as KPIEfficiencyChartBlock;
        break;

      case "kpiProfitabilityChart":
        newBlock = {
          ...baseBlock,
          type: "kpiProfitabilityChart",
          title: "KPI Profitability Chart",
          description: "Profitability metrics chart visualization",
          chartConfig: {
            chartType: "line",
            chartColor: "#22c55e", // Green theme for KPI Profitability
            showLegend: true,
            showGrid: true,
            metricsToShow: [
              "revenue",
              "grossProfit",
              "operatingProfit",
              "grossProfitMargin",
              "operatingProfitMargin",
            ],
            dateRange: {
              startMonth: "",
              endMonth: "",
            },
            metricsConfig: {
              revenue: {
                chartType: "line",
                color: "#22c55e", // Green
              },
              grossProfit: {
                chartType: "line",
                color: "#16a34a", // Green 600
              },
              operatingProfit: {
                chartType: "line",
                color: "#3b82f6", // Blue
              },
              grossProfitMargin: {
                chartType: "line",
                color: "#10b981", // Emerald
              },
              operatingProfitMargin: {
                chartType: "line",
                color: "#059669", // Emerald 600
              },
            },
          },
        } as KPIProfitabilityChartBlock;
        break;
      case "kpiProfitabilityTable":
        newBlock = {
          ...baseBlock,
          type: "kpiProfitabilityTable",
          title: "KPI Profitability Table",
          description: "Profitability metrics and data table",
          tableConfig: {
            showSummary: true,
            showTable: true,
            metricsToShow: [
              "revenue",
              "grossProfit",
              "operatingProfit",
              "grossProfitMargin",
              "operatingProfitMargin",
            ],
            dateRange: {
              startMonth: "",
              endMonth: "",
            },
          },
        } as KPIProfitabilityTableBlock;
        break;
      case "kpiLiquidityChart":
        newBlock = {
          ...baseBlock,
          type: "kpiLiquidityChart",
          title: "KPI Liquidity Chart",
          description: "Liquidity metrics chart visualization",
          chartConfig: {
            chartType: "line",
            chartColor: "#3b82f6", // Blue theme for KPI Liquidity
            showLegend: true,
            showGrid: true,
            metricsToShow: ["currentRatio", "quickRatio", "cashRatio"],
            dateRange: {
              startMonth: "",
              endMonth: "",
            },
            metricsConfig: {
              currentRatio: {
                chartType: "line",
                color: "#3b82f6", // Blue 500
              },
              quickRatio: {
                chartType: "line",
                color: "#2563eb", // Blue 600
              },
              cashRatio: {
                chartType: "line",
                color: "#0ea5e9", // Sky 500
              },
            },
          },
        } as KPILiquidityChartBlock;
        break;
      case "kpiLiquidityTable":
        newBlock = {
          ...baseBlock,
          type: "kpiLiquidityTable",
          title: "KPI Liquidity Table",
          description: "Liquidity metrics and data table",
          tableConfig: {
            showSummary: true,
            showTable: true,
            metricsToShow: ["currentRatio", "quickRatio", "cashRatio"],
            dateRange: {
              startMonth: "",
              endMonth: "",
            },
          },
        } as KPILiquidityTableBlock;
        break;
      case "kpiEfficiencyTable":
        newBlock = {
          ...baseBlock,
          type: "kpiEfficiencyTable",
          title: "KPI Efficiency Table",
          description: "Efficiency metrics and data table",
          tableConfig: {
            showSummary: true,
            showTable: true,
            metricsToShow: [
              "assetTurnover",
              "inventoryTurnover",
              "receivablesTurnover",
              "payablesTurnover",
              "operatingCycle",
            ],
            dateRange: {
              startMonth: "",
              endMonth: "",
            },
            metricsConfig: {
              assetTurnover: { chartType: "line", color: "#10b981" },
              inventoryTurnover: { chartType: "line", color: "#059669" },
              receivablesTurnover: { chartType: "line", color: "#047857" },
              payablesTurnover: { chartType: "line", color: "#065f46" },
              operatingCycle: { chartType: "line", color: "#34d399" },
            },
          },
        } as KPIEfficiencyTableBlock;
        break;
      case "kpiResults":
        newBlock = {
          ...baseBlock,
          type: "kpiResults",
          title: "KPI Results",
          description: "Key performance indicators with trends and sparklines",
          items: [], // Will be populated dynamically from financial data
          kpiConfig: {
            showSummary: true,
            showSparklines: true,
            showDeltas: true,
            metricsToShow: [
              "total-revenue",
              "revenue-growth",
              "gross-margin",
              "npatm",
              "marketing-efficiency",
              "inventory-days",
              "ap-days",
              "asset-turnover",
              "cash-on-hand",
              "nvcf",
              "expense-change",
              "ar-days",
            ],
            dateRange: {
              startMonth: "",
              endMonth: "",
            },
          },
        } as KpiResultsBlock;
        break;
      case "futureOutlook":
        newBlock = {
          ...baseBlock,
          type: "futureOutlook",
          title: "Future Outlook & Projections",
          description: "Strategic outlook and expectations",
          content: "",
        } as FutureOutlookBlock;
        break;
      case "footer":
        newBlock = {
          ...baseBlock,
          type: "footer",
          companyText:
            "This report was generated using FinanceIQ - Professional Financial Analytics Platform",
          copyrightText: "© 2024 FinanceIQ. All rights reserved.",
        } as FooterBlock;
        break;
      case "columnWrapper":
        newBlock = {
          ...baseBlock,
          type: "columnWrapper",
          columns: [[], []], // Two empty columns
          columnCount: 2,
        } as ColumnWrapper;
        break;
      case "banner":
        newBlock = {
          ...baseBlock,
          type: "banner",
          text: "Your banner text here",
          backgroundColor: "#3B82F6",
          textColor: "#FFFFFF",
          alignment: "center",
        } as BannerBlock;
        break;

      case "media":
        newBlock = {
          ...baseBlock,
          type: "media",
          mediaType: "image",
          title: "Media Block",
          caption: "",
          url: "",
          alt: "",
        } as MediaBlock;
        break;
      case "pageBreak":
        newBlock = {
          ...baseBlock,
          type: "pageBreak",
          label: "",
        } as PageBreakBlock;
        break;

      case "gridMedia":
        newBlock = {
          id: generateId(),
          type: "gridMedia",
          title: "Media Gallery",
          description: "Drag and drop images to rearrange",
          mediaItems: [],
          position: blocks.length,
        } as GridMediaBlock;
        break;
      case "revenue-metric":
        newBlock = {
          ...baseBlock,
          type: "individualMetric",
          metricType: "revenue",
          title: "Revenue",
        } as IndividualMetricBlock;
        break;
      case "gross-profit-metric":
        newBlock = {
          ...baseBlock,
          type: "individualMetric",
          metricType: "gross-profit",
          title: "Gross Profit",
        } as IndividualMetricBlock;
        break;
      case "operating-profit-metric":
        newBlock = {
          ...baseBlock,
          type: "individualMetric",
          metricType: "operating-profit",
          title: "Operating Profit",
        } as IndividualMetricBlock;
        break;
      case "profit-margin-metric":
        newBlock = {
          ...baseBlock,
          type: "individualMetric",
          metricType: "profit-margin",
          title: "Profit Margin",
        } as IndividualMetricBlock;
        break;
      case "expense-ratio-metric":
        newBlock = {
          ...baseBlock,
          type: "individualMetric",
          metricType: "expense-ratio",
          title: "Expense Ratio",
        } as IndividualMetricBlock;
        break;
      case "groupedMetrics":
        newBlock = {
          ...baseBlock,
          type: "groupedMetrics",
          title: "Financial Metrics",
          description: "Key performance indicators",
          metricsToShow: [
            "revenue",
            "profit-margin",
            "gross-profit",
            "expense-ratio",
          ],
        } as GroupedMetricsBlock;
        break;
      case "metricGroup":
        // For now, handle metricGroup creation with category parameter
        // This will be expanded when we add the full MetricGroupComponent
        return;
      default:
        return;
    }

    // Insert the block at the specified position (insertPosition)
    const newBlocks = [...blocks];

    // Insert the new block at the specified position
    newBlocks.splice(insertPosition, 0, newBlock);

    // Update all positions to maintain order
    const updatedBlocks = newBlocks.map((block, index) => ({
      ...block,
      position: index,
    }));

    onChange(updatedBlocks);
    setSelectedBlockId(newBlock.id);

    // Reset the typing area and hide the selector
    setCurrentContent("");
    setIsTyping(false);
    setShowBlockSelector(false);
    setBlockSelectorQuery("");

    // Clear all typing areas since we don't know which one was active
    const allTypingAreas =
      editorRef.current?.querySelectorAll("[contenteditable]");
    allTypingAreas?.forEach((area) => {
      if (area.textContent?.includes("/")) {
        (area as HTMLElement).textContent = "";
      }
    });
  };

  // Handle block update
  const handleBlockUpdate = (updatedBlock: Block) => {
    console.log("Main block update:", {
      blockId: updatedBlock.id,
      blockType: updatedBlock.type,
      hasItems:
        updatedBlock.type === "kpiResults"
          ? !!(updatedBlock as any).items
          : "N/A",
      itemsCount:
        updatedBlock.type === "kpiResults"
          ? (updatedBlock as any).items?.length || 0
          : "N/A",
    });

    const updatedBlocks = blocks.map((block) =>
      block.id === updatedBlock.id ? updatedBlock : block
    );

    console.log(
      "Updated blocks array:",
      updatedBlocks.map((b) => ({
        id: b.id,
        type: b.type,
        hasItems: b.type === "kpiResults" ? !!(b as any).items : "N/A",
        itemsCount:
          b.type === "kpiResults" ? (b as any).items?.length || 0 : "N/A",
      }))
    );

    onChange(updatedBlocks);
  };

  // Handle single block update (for individual block components)
  const handleSingleBlockUpdate = (updatedBlock: Block) => {
    console.log("Single block update:", {
      blockId: updatedBlock.id,
      blockType: updatedBlock.type,
      hasItems:
        updatedBlock.type === "kpiResults"
          ? !!(updatedBlock as any).items
          : "N/A",
      itemsCount:
        updatedBlock.type === "kpiResults"
          ? (updatedBlock as any).items?.length || 0
          : "N/A",
    });

    const updatedBlocks = blocks.map((block) =>
      block.id === updatedBlock.id ? updatedBlock : block
    );
    onChange(updatedBlocks);
  };

  // Handle block width update
  const handleBlockWidthUpdate = (blockId: string, width: number) => {
    const updatedBlocks = blocks.map((block) =>
      block.id === blockId ? { ...block, width } : block
    );
    onChange(updatedBlocks);
  };

  // Handle block deletion
  const handleBlockDelete = (blockId: string) => {
    const filteredBlocks = blocks.filter((block) => block.id !== blockId);
    const updatedBlocks = filteredBlocks.map((block, index) => ({
      ...block,
      position: index,
    }));
    onChange(updatedBlocks);
    setSelectedBlockId(null);
  };

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, blockId: string) => {
    console.log("Drag start:", blockId);
    setDraggedBlock(blockId);
    e.dataTransfer.effectAllowed = "move";
    try {
      e.dataTransfer.setData("text/plain", blockId);
    } catch (error) {
      console.error("Error setting drag data:", error);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDragEnter = (e: React.DragEvent, targetBlockId: string) => {
    e.preventDefault();
    setDragOverTarget(targetBlockId);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOverTarget(null);
  };

  const handleDrop = (e: React.DragEvent, targetBlockId: string) => {
    e.preventDefault();
    setDragOverTarget(null);

    console.log("Drop event:", { draggedBlock, targetBlockId });

    if (!draggedBlock || draggedBlock === targetBlockId) {
      console.log("No dragged block or same as target, aborting");
      setDraggedBlock(null);
      return;
    }

    // Check if the dragged block is in a column
    const draggedBlockInColumn = blocks.find(
      (block) =>
        block.type === "columnWrapper" &&
        (block as ColumnWrapper).columns.some((column) =>
          column.some((col) => col.id === draggedBlock)
        )
    );

    let draggedBlockData: Block | null = null;
    let draggedIndex = -1;

    if (draggedBlockInColumn) {
      // Block is being dragged from a column
      const columnWrapper = draggedBlockInColumn as ColumnWrapper;
      draggedBlockData =
        columnWrapper.columns.flat().find((col) => col.id === draggedBlock) ||
        null;

      if (!draggedBlockData) {
        setDraggedBlock(null);
        return;
      }
    } else {
      // Block is in main flow
      draggedIndex = blocks.findIndex((block) => block.id === draggedBlock);
      if (draggedIndex === -1) {
        setDraggedBlock(null);
        return;
      }
      draggedBlockData = blocks[draggedIndex];
    }

    const targetIndex = blocks.findIndex((block) => block.id === targetBlockId);
    const targetBlockData = blocks[targetIndex];

    if (targetIndex === -1 || !draggedBlockData) {
      setDraggedBlock(null);
      return;
    }

    // Prevent dropping non-footer blocks after footer blocks
    if (
      draggedBlockData.type !== "footer" &&
      targetBlockData.type === "footer"
    ) {
      setDraggedBlock(null);
      return;
    }

    // Check if this is a "drop onto" action (for column creation)
    const rect = (e.target as HTMLElement).getBoundingClientRect();
    const dropY = e.clientY;
    const targetMiddle = rect.top + rect.height / 2;
    const isDropOnto = Math.abs(dropY - targetMiddle) < 20; // 20px threshold for "onto"

    if (isDropOnto && targetBlockData.type !== "columnWrapper") {
      // Create a column wrapper with both blocks
      const columnWrapper = createColumnWrapper(
        targetBlockData,
        draggedBlockData
      );

      let newBlocks = [...blocks];

      // Remove target block from main flow
      newBlocks = newBlocks.filter((block) => block.id !== targetBlockId);

      // If dragged block was in a column, remove it from there
      if (draggedBlockInColumn) {
        newBlocks = newBlocks
          .map((block) => {
            if (
              block.type === "columnWrapper" &&
              block.id === draggedBlockInColumn.id
            ) {
              const columnWrapper = block as ColumnWrapper;
              const newColumns = columnWrapper.columns.map((column) =>
                column.filter((col) => col.id !== draggedBlock)
              );

              // Check if we should unwrap the column
              const totalBlocks = newColumns.reduce(
                (sum, col) => sum + col.length,
                0
              );

              if (totalBlocks === 1) {
                // Only one block left - unwrap it
                const lastBlock = newColumns.find((col) => col.length > 0)?.[0];
                return lastBlock || block;
              } else if (totalBlocks === 0) {
                // No blocks left - this shouldn't happen but handle it
                return null;
              }

              return {
                ...columnWrapper,
                columns: newColumns,
              } as ColumnWrapper;
            }
            return block;
          })
          .filter((block) => block !== null) as Block[];
      } else {
        // Remove from main flow
        newBlocks = newBlocks.filter((block) => block.id !== draggedBlock);
      }

      // Insert the new column wrapper
      const insertIndex = draggedBlockInColumn
        ? targetIndex
        : targetIndex < draggedIndex
        ? targetIndex
        : targetIndex - 1;
      newBlocks.splice(insertIndex, 0, columnWrapper);

      // Update positions
      const nonFooters = newBlocks.filter((block) => block.type !== "footer");
      const footers = newBlocks.filter((block) => block.type === "footer");
      const reorderedBlocks = [...nonFooters, ...footers];

      const updatedBlocks = reorderedBlocks.map((block, index) => ({
        ...block,
        position: index,
      }));

      onChange(updatedBlocks);
    } else {
      // Regular reordering (drop between blocks)
      let newBlocks = [...blocks];

      // If dragged block was in a column, remove it from there and add to main flow
      if (draggedBlockInColumn) {
        newBlocks = newBlocks
          .map((block) => {
            if (
              block.type === "columnWrapper" &&
              block.id === draggedBlockInColumn.id
            ) {
              const columnWrapper = block as ColumnWrapper;
              const newColumns = columnWrapper.columns.map((column) =>
                column.filter((col) => col.id !== draggedBlock)
              );

              // Check if we should unwrap the column
              const totalBlocks = newColumns.reduce(
                (sum, col) => sum + col.length,
                0
              );

              if (totalBlocks === 1) {
                // Only one block left - unwrap it
                const lastBlock = newColumns.find((col) => col.length > 0)?.[0];
                return lastBlock || block;
              } else if (totalBlocks === 0) {
                // No blocks left - this shouldn't happen but handle it
                return null;
              }

              return {
                ...columnWrapper,
                columns: newColumns,
              } as ColumnWrapper;
            }
            return block;
          })
          .filter((block) => block !== null) as Block[];

        // Insert the dragged block at target position
        newBlocks.splice(targetIndex, 0, draggedBlockData);
      } else {
        // Normal reordering within main flow
        const [movedBlock] = newBlocks.splice(draggedIndex, 1);
        newBlocks.splice(targetIndex, 0, movedBlock);
      }

      // Update positions to maintain footer blocks at the end
      const nonFooters = newBlocks.filter((block) => block.type !== "footer");
      const footers = newBlocks.filter((block) => block.type === "footer");
      const reorderedBlocks = [...nonFooters, ...footers];

      const updatedBlocks = reorderedBlocks.map((block, index) => ({
        ...block,
        position: index,
      }));

      onChange(updatedBlocks);
    }

    setDraggedBlock(null);
  };

  // Handle insert block at specific position
  const handleInsertBlockAt = (position: number, event?: React.MouseEvent) => {
    if (event) {
      // Use the exact click position
      const buttonRect = (event.target as HTMLElement).getBoundingClientRect();
      setSelectorPosition({
        top: buttonRect.bottom + 8, // Show popup just below the button
        left: buttonRect.left - 160 + buttonRect.width / 2, // Center popup on button
      });
    } else if (editorRef.current) {
      // Fallback positioning if no event
      const rect = editorRef.current.getBoundingClientRect();
      setSelectorPosition({
        top: rect.top + 50,
        left: rect.left + rect.width / 2 - 160,
      });
    }

    // Notify parent component about the click position
    if (onSetClickPosition) {
      onSetClickPosition(position);
    }

    setInsertPosition(position);
    setShowBlockSelector(true);
  };

  // Add new block at the end
  const handleAddBlock = () => {
    if (editorRef.current) {
      const rect = editorRef.current.getBoundingClientRect();
      setSelectorPosition({
        top: rect.top + 50,
        left: rect.left + rect.width / 2 - 160,
      });
      setInsertPosition(blocks.length);
      setShowBlockSelector(true);
    }
  };

  // Render individual block components
  const renderBlock = (block: Block) => {
    const commonProps = {
      onDelete: handleBlockDelete,
      isSelected: selectedBlockId === block.id,
      onSelect: () => setSelectedBlockId(block.id),
      onDragStart: (e: React.DragEvent) => handleDragStart(e, block.id),
      onDragOver: handleDragOver,
      onDragEnter: (e: React.DragEvent) => handleDragEnter(e, block.id),
      onDragLeave: handleDragLeave,
      onDrop: (e: React.DragEvent) => handleDrop(e, block.id),
      isDragging: draggedBlock === block.id,
      isDropTarget: dragOverTarget === block.id,
      isInColumn: false,
    };

    // Render the actual block component
    const renderBlockContent = () => {
      switch (block.type) {
        case "text":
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
        case "metrics":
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
        case "individualMetric":
          return (
            <IndividualMetricBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as any}
              onUpdate={handleBlockUpdate}
              onDelete={handleBlockDelete}
              isSelected={selectedBlockId === block.id}
              onSelect={() => setSelectedBlockId(block.id)}
              onDragStart={(e) => handleDragStart(e, block.id)}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, block.id)}
              isDragging={draggedBlock === block.id}
              selectedPeriod={selectedPeriod}
              financialData={financialData}
            />
          );
        case "groupedMetrics":
          return (
            <GroupedMetricsBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as GroupedMetricsBlock}
              onUpdate={handleBlockUpdate}
              onDelete={handleBlockDelete}
              isSelected={selectedBlockId === block.id}
              onSelect={() => setSelectedBlockId(block.id)}
              onDragStart={(e) => handleDragStart(e, block.id)}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, block.id)}
              isDragging={draggedBlock === block.id}
              selectedPeriod={selectedPeriod}
              financialData={financialData}
            />
          );

        case "executiveSummary":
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
        case "financialAnalysis":
          return (
            <GridFinancialAnalysisBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as FinancialAnalysisBlock}
              onUpdate={handleBlockUpdate}
              onDelete={handleBlockDelete}
              isSelected={selectedBlockId === block.id}
              onSelect={() => setSelectedBlockId(block.id)}
              reportData={reportData}
            />
          );
        case "quarterlyTable":
          return (
            <QuarterlyTableBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as QuarterlyTableBlock}
              onUpdate={handleBlockUpdate}
              onDelete={handleBlockDelete}
              isSelected={selectedBlockId === block.id}
              onSelect={() => setSelectedBlockId(block.id)}
              onDragStart={(e) => handleDragStart(e, block.id)}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, block.id)}
              isDragging={draggedBlock === block.id}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
            />
          );
        case "incomeStatement":
          return (
            <IncomeStatementBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as IncomeStatementBlock}
              onUpdate={handleBlockUpdate}
              onDelete={handleBlockDelete}
              isSelected={selectedBlockId === block.id}
              onSelect={() => setSelectedBlockId(block.id)}
              onDragStart={(e) => handleDragStart(e, block.id)}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, block.id)}
              isDragging={draggedBlock === block.id}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
            />
          );
        case "balanceSheet":
          return (
            <BalanceSheetBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as BalanceSheetBlock}
              onUpdate={handleBlockUpdate}
              onDelete={handleBlockDelete}
              isSelected={selectedBlockId === block.id}
              onSelect={() => setSelectedBlockId(block.id)}
              onDragStart={(e) => handleDragStart(e, block.id)}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, block.id)}
              isDragging={draggedBlock === block.id}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
            />
          );
        case "cashFlow":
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
        case "revenueChart":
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
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen: boolean) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );
        case "cogsChart":
          return (
            <COGSChartBlockComponent
              loggedIn={loggedIn}
              permissions={permissions}
              key={block.id}
              block={block as COGSChartBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen: boolean) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );
        case "expensesChart":
          return (
            <ExpensesChartBlockComponent
              loggedIn={loggedIn}
              permissions={permissions}
              key={block.id}
              block={block as ExpensesChartBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen: boolean) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );

        case "glAccountChart":
          return (
            <GLAccountChartBlockComponent
              loggedIn={loggedIn}
              permissions={permissions}
              key={block.id}
              block={block as GLAccountChartBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen: boolean) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );

        case "glAccountComparison":
          return (
            <GLAccountComparisonBlockComponent
              key={block.id}
              loggedIn={loggedIn}
              permissions={permissions}
              block={block as GLAccountComparisonBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen: boolean) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );

        case "glRevenueVsExpensesChart":
          return (
            <GLAccountChartBlockComponent
              loggedIn={loggedIn}
              permissions={permissions}
              key={block.id}
              block={block as unknown as GLAccountChartBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen: boolean) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );

        case "glExpensesAnalysis":
          return (
            <GLAccountComparisonBlockComponent
              loggedIn={loggedIn}
              permissions={permissions}
              key={block.id}
              block={block as unknown as GLAccountComparisonBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen: boolean) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );

        case "profitabilityGraph":
          return (
            <ProfitabilityGraphBlockComponent
              loggedIn={loggedIn}
              permissions={permissions}
              key={block.id}
              block={block as ProfitabilityGraphBlock}
              onUpdate={(updatedBlock) =>
                handleBlockUpdate(updatedBlock as Block)
              }
              onDelete={handleBlockDelete}
              isSelected={selectedBlockId === block.id}
              onSelect={() => setSelectedBlockId(block.id)}
              onDragStart={(e) => handleDragStart(e, block.id)}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, block.id)}
              isDragging={draggedBlock === block.id}
              // financialData={financialData}
              selectedPeriod={selectedPeriod}
            />
          );

        case "kpiEfficiencyChart":
          return (
            <KPIEfficiencyChartBlockComponent
              loggedIn={loggedIn}
              permissions={permissions}
              key={block.id}
              block={block as KPIEfficiencyChartBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen: boolean) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );

        case "kpiProfitabilityChart":
          return (
            <KPIProfitabilityChartBlockComponent
              loggedIn={loggedIn}
              permissions={permissions}
              key={block.id}
              block={block as KPIProfitabilityChartBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen: boolean) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );
        case "kpiProfitabilityTable":
          return (
            <KPIProfitabilityTableBlockComponent
              key={block.id}
              loggedIn={loggedIn}
              permissions={permissions}
              block={block as KPIProfitabilityTableBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen: boolean) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );
        case "kpiLiquidityChart":
          return (
            <KPILiquidityChartBlockComponent
              permissions={permissions}
              key={block.id}
              loggedIn={loggedIn}
              block={block as KPILiquidityChartBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen: boolean) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );
        case "kpiLiquidityTable":
          return (
            <KPILiquidityTableBlockComponent
              key={block.id}
              loggedIn={loggedIn}
              permissions={permissions}
              block={block as KPILiquidityTableBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen: boolean) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );
        case "kpiEfficiencyTable":
          return (
            <KPIEfficiencyTableBlockComponent
              loggedIn={loggedIn}
              permissions={permissions}
              key={block.id}
              block={block as KPIEfficiencyTableBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen: boolean) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );
        case "kpiResults":
          return (
            <KpiResultsBlockComponent
              loggedIn={loggedIn}
              permissions={permissions}
              key={block.id}
              block={block as KpiResultsBlock}
              onUpdate={handleSingleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              {...commonProps}
            />
          );
        case "futureOutlook":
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
          );
        case "footer":
          return (
            <FooterBlockComponent
              loggedIn={loggedIn}
              permissions={permissions}
              key={block.id}
              block={block as FooterBlock}
              onUpdate={handleBlockUpdate}
              {...commonProps}
            />
          );
        case "columnWrapper":
          return (
            <ColumnWrapperComponent
              loggedIn={loggedIn}
              permissions={permissions}
              key={block.id}
              block={block as ColumnWrapper}
              onUpdate={handleBlockUpdate}
              onDelete={handleBlockDelete}
              isSelected={selectedBlockId === block.id}
              onSelect={() => setSelectedBlockId(block.id)}
              onDragStart={(e) => handleDragStart(e, block.id)}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, block.id)}
              isDragging={draggedBlock === block.id}
              renderChildBlock={(childBlock, columnIndex) =>
                renderBlock(childBlock)
              }
              onDropIntoColumn={(targetColumnIndex, droppedBlockId) =>
                addBlockToColumn(block.id, droppedBlockId, targetColumnIndex)
              }
              onRemoveFromColumn={removeBlockFromColumn}
              showColumnDropZones={true}
            />
          );
        case "banner":
          return (
            <BannerBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as BannerBlock}
              onUpdate={handleBlockUpdate}
              {...commonProps}
            />
          );

        case "media":
          return (
            <MediaBlockComponent
              loggedIn={loggedIn}
              permissions={permissions}
              key={block.id}
              block={block as MediaBlock}
              onUpdate={handleBlockUpdate}
              {...commonProps}
            />
          );
        case "pageBreak":
          return (
            <PageBreakBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as PageBreakBlock}
              onUpdate={handleBlockUpdate}
              {...commonProps}
            />
          );

        case "gridMedia":
          return (
            <GridMediaBlockComponent
              loggedIn={loggedIn}
              permissions={permissions}
              key={block.id}
              block={block as GridMediaBlock}
              onUpdate={handleBlockUpdate}
              {...commonProps}
            />
          );
        default:
          return null;
      }
    };

    // Return the block content wrapped in ResizableBlockWrapper for non-column blocks
    // Column wrapper blocks, footer blocks, and page break blocks handle their own layout, so don't wrap them
    if (
      block.type === "columnWrapper" ||
      block.type === "footer" ||
      block.type === "pageBreak"
    ) {
      return renderBlockContent();
    }

    return (
      <ResizableBlockWrapper
        loggedIn={loggedIn}
        permissions={permissions}
        key={block.id}
        block={block}
        onUpdateWidth={handleBlockWidthUpdate}
        onDelete={handleBlockDelete}
        isSelected={selectedBlockId === block.id}
        onSelect={() => setSelectedBlockId(block.id)}
        onDragStart={(e: React.DragEvent) => handleDragStart(e, block.id)}
        isDragging={draggedBlock === block.id}
      >
        {renderBlockContent()}
      </ResizableBlockWrapper>
    );
  };

  // Sort blocks by position and separate footer blocks
  const sortedBlocks = [...blocks].sort((a, b) => a.position - b.position);
  const nonFooterBlocks = sortedBlocks.filter(
    (block) => block.type !== "footer"
  );
  const footerBlocks = sortedBlocks.filter((block) => block.type === "footer");

  const handleContentClick = (e: React.MouseEvent) => {
    // Only track clicks in empty spaces, not on blocks
    if (
      e.target === e.currentTarget ||
      (e.target as HTMLElement).classList.contains("content-area")
    ) {
      const rect = editorRef.current?.getBoundingClientRect();
      if (rect) {
        const clickY = e.clientY - rect.top;

        // Find the closest insertion point based on click position
        let closestPosition = 0;
        const blockElements =
          editorRef.current?.querySelectorAll("[data-block-id]");

        if (blockElements) {
          for (let i = 0; i < blockElements.length; i++) {
            const blockRect = blockElements[i].getBoundingClientRect();
            const blockY = blockRect.top - rect.top + blockRect.height / 2;

            if (clickY < blockY) {
              closestPosition = i;
              break;
            } else {
              closestPosition = i + 1;
            }
          }
        }

        if (onSetClickPosition) {
          onSetClickPosition(closestPosition);
        }
      }
    }
    setSelectedBlockId(null);
  };

  // Handle opening/closing edit sidebars - only one can be open at a time
  const handleEditSidebarChange = (blockId: string, isOpen: boolean) => {
    if (isOpen) {
      setOpenEditSidebar(blockId);
    } else if (openEditSidebar === blockId) {
      setOpenEditSidebar(null);
    }
  };

  useEffect(() => {
    console.log("footerblocks", footerBlocks);
  }, [footerBlocks]);

  return (
    <div
      ref={editorRef}
      className="relative min-h-[400px] space-y-0 content-area"
      onClick={handleContentClick}
      onDragOver={handleDragOver}
      onDrop={(e) => {
        e.preventDefault();

        setDragOverTarget(null);

        if (!draggedBlock) return;

        // Check if the dragged block is in a column and move it to main flow
        const draggedBlockInColumn = blocks.find(
          (block) =>
            block.type === "columnWrapper" &&
            (block as ColumnWrapper).columns.some((column) =>
              column.some((col) => col.id === draggedBlock)
            )
        );

        if (draggedBlockInColumn) {
          // Remove from column and add to main flow
          removeBlockFromColumn(draggedBlock);
        }

        setDraggedBlock(null);
      }}
    >
      {/* Insert button at the very top */}
      {loggedIn && (
        <BlockInsertButton onInsert={(e) => handleInsertBlockAt(0, e)} />
      )}

      {/* Render blocks in sections based on their width */}
      <div className="space-y-6">
        {(() => {
          const sections: Array<Block[]> = [];
          let currentSection: Block[] = [];
          console.log("nonFooterBlocks", nonFooterBlocks);
          console.log("blocks", blocks);
          console.log("reportData.blocks", reportData);

          nonFooterBlocks.forEach((block, index) => {
            const blockWidth = block.width || 100;

            if (blockWidth < 100) {
              // This block can be grouped with others
              currentSection.push(block);
            } else {
              // This block takes full width - flush current section first
              if (currentSection.length > 0) {
                sections.push([...currentSection]);
                currentSection = [];
              }
              sections.push([block]);
            }

            // If this is the last block and we have a pending section, add it
            if (
              index === nonFooterBlocks.length - 1 &&
              currentSection.length > 0
            ) {
              sections.push([...currentSection]);
            }
          });
          {
            console.log("sections", sections);
            console.log("currentSection", currentSection);
          }

          return sections.map((sectionBlocks, sectionIndex) => (
            <div key={`section-${sectionIndex}`} className="space-y-4">
              <div
                contentEditable
                className="outline-none cursor-text min-h-[2rem] text-base text-foreground mt-4"
                onInput={handleTypingAreaInput}
                onKeyDown={handleTypingAreaKeyDown}
                style={{
                  caretColor: "#000",
                }}
                data-placeholder={
                  !isTyping && !currentContent ? "Type / to add a block" : ""
                }
                suppressContentEditableWarning={true}
              />
              {sectionBlocks.length > 1 ||
              (sectionBlocks[0]?.width || 100) < 100 ? (
                // Multiple blocks or resized blocks - use flex container
                <div className="block-container">
                  {sectionBlocks.map((block) => (
                    <React.Fragment key={block.id}>
                      {renderBlock(block)}

                      <div
                        contentEditable
                        className="outline-none cursor-text min-h-[2rem] text-base text-foreground mt-4"
                        onInput={handleTypingAreaInput}
                        onKeyDown={handleTypingAreaKeyDown}
                        style={{
                          caretColor: "#000",
                        }}
                        data-placeholder={
                          !isTyping && !currentContent
                            ? "Type / to add a block"
                            : ""
                        }
                        suppressContentEditableWarning={true}
                      />
                    </React.Fragment>
                  ))}
                </div>
              ) : (
                // Single full-width block
                <React.Fragment key={sectionBlocks[0].id}>
                  {renderBlock(sectionBlocks[0])}

                  <div
                    contentEditable
                    className="outline-none cursor-text min-h-[2rem] text-base text-foreground mt-4"
                    onInput={handleTypingAreaInput}
                    onKeyDown={handleTypingAreaKeyDown}
                    style={{
                      caretColor: "#000",
                    }}
                    data-placeholder={
                      !isTyping && !currentContent ? "Type /adding a block" : ""
                    }
                    suppressContentEditableWarning={true}
                  />
                </React.Fragment>
              )}

              {/* Insert button after each section */}
              {loggedIn && (
                <BlockInsertButton
                  onInsert={(e) => {
                    const lastBlock = sectionBlocks[sectionBlocks.length - 1];
                    const insertIndex =
                      nonFooterBlocks.findIndex((b) => b.id === lastBlock.id) +
                      1;
                    handleInsertBlockAt(insertIndex, e);
                  }}
                />
              )}
            </div>
          ));
        })()}
      </div>

      {/* Typing area - shown after all non-footer blocks but before footer */}

      {loggedIn && (
        <div
          ref={typingAreaRef}
          contentEditable
          className="outline-none cursor-text min-h-[2rem] text-base text-foreground mt-4"
          onInput={handleTypingAreaInput}
          onKeyDown={handleTypingAreaKeyDown}
          style={{
            caretColor: "#000",
          }}
          data-placeholder={
            !isTyping && !currentContent ? "Type / to add a block" : ""
          }
          suppressContentEditableWarning={true}
        />
      )}

      {/* Footer blocks - always at the bottom */}
      {footerBlocks.map(renderBlock)}

      {loggedIn && (
        <div
          ref={typingAreaRef}
          contentEditable
          className="outline-none cursor-text min-h-[2rem] text-base text-foreground mt-4"
          onInput={handleTypingAreaInput}
          onKeyDown={handleTypingAreaKeyDown}
          style={{
            caretColor: "#000",
          }}
          data-placeholder={
            !isTyping && !currentContent ? "Type / to add a block" : ""
          }
          suppressContentEditableWarning={true}
        />
      )}

      {/* CSS for placeholder and blinking cursor */}
      {loggedIn && (
        <style jsx>{`
          [contenteditable][data-placeholder]:empty::before {
            content: attr(data-placeholder);
            color: #9ca3af;
            font-style: italic;
            pointer-events: none;
          }
          [contenteditable]:focus {
            outline: none;
          }
        `}</style>
      )}

      {/* Additional styles for insert buttons */}
      {loggedIn && (
        <style jsx global>{`
          .block-insert-divider {
            margin: 2px 0;
            transition: all 0.2s;
            z-index: 10;
          }

          .block-insert-divider:hover {
            margin: 8px 0;
          }
          .block-insert-divider .h-px {
            transition: all 0.2s;
          }

          .block-insert-divider:hover .h-px {
            height: 2px;
          }

          /* Ensure the insert button has a high z-index to appear above blocks */
          .block-insert-divider button {
            z-index: 20;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
            transform: scale(0.8);
            transition: transform 0.2s;
          }

          .block-insert-divider:hover button {
            transform: scale(1);
          }
        `}</style>
      )}

      {/* Block selector popup */}
      {loggedIn &&
        showBlockSelector &&
        (console.log("showBlockSelector", showBlockSelector),
        (
          <BlockSelector
            onSelectBlock={handleSelectBlock}
            onClose={() => setShowBlockSelector(false)}
            position={selectorPosition}
            query={blockSelectorQuery}
          />
        ))}
    </div>
  );
}
