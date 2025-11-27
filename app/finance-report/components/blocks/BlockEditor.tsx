// @ts-nocheck
import React, {
  useState,
  useRef,
  useEffect,
  useMemo,
  useCallback,
  forwardRef,
  useImperativeHandle,
} from "react";
import { Responsive, WidthProvider } from "react-grid-layout";
import { useAutoHeight } from "../../hooks/useAutoHeight";
import { AutoHeightBlockWrapper } from "./AutoHeightBlockWrapper";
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
  RevenueAnalysisBlock,
} from "@/app/components/blocks/types/blocks";
import { type SelectedPeriod } from "../../utils/financialDataService";
import BlockSelector from "./BlockSelector";
import {
  Plus,
  Move,
  Edit3,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import KpiResultsBlockComponent from "./KpiResultsBlockComponent";
import ExecutiveSummaryBlockComponent from "./ExecutiveSummaryBlockComponent";
import MetricsBlockComponent from "./MetricsBlockComponent";
import TextBlockComponent from "./TextBlockComponent";
import { Permissions } from "../../types/permissions";
import ProfitabilityGraphBlockComponent from "@/app/components/blocks/ProfitabilityGraphBlockComponent";
import KPIEfficiencyTableBlockComponent from "./KPIEfficiencyTableBlockComponent";
import KPIEfficiencyChartBlockComponent from "./KPIEfficiencyChartBlockComponent";
import KPILiquidityTableBlockComponent from "./KPILiquidityTableBlockComponent";
import KPILiquidityChartBlockComponent from "./KPILiquidityChartBlockComponent";
import GridFinancialAnalysisBlockComponent from "./GridFinancialAnalysisBlockComponent";
import GridMediaBlockComponent from "./GridMediaBlockComponent";
import { Button } from "@/components/ui/button";
import { FeedbackButton } from "@/components/ui/feedback-button";
import { Settings, X } from "lucide-react";
import ReportColumnConfigDrawer from "../ReportColumnConfigDrawer";
import { createPortal } from "react-dom";
import ResizableBlockWrapper from "./ResizableBlockWrapper";
import PageBreakBlockComponent from "./PageBreakBlockComponent";
import MediaBlockComponent from "./MediaBlockComponent";
import BannerBlockComponent from "./BannerBlockComponent";
import ColumnWrapperComponent from "./ColumnWrapperComponent";
import FooterBlockComponent from "./FooterBlockComponent";
import FutureOutlookBlockComponent from "./FutureOutlookBlockComponent";
import KPIProfitabilityTableBlockComponent from "./KPIProfitabilityTableBlockComponent";
import KPIProfitabilityChartBlockComponent from "./KPIProfitabilityChartBlockComponent";
import GLAccountComparisonBlockComponent from "./GLAccountComparisonBlockComponent";
import GLAccountChartBlockComponent from "./GLAccountChartBlockComponent";
import ExpensesChartBlockComponent from "@/app/components/blocks/ExpensesChartBlockComponent";
import COGSChartBlockComponent from "@/app/components/blocks/COGSChartBlockComponent";
import RevenueChartBlockComponent from "@/app/components/blocks/RevenueChartBlockComponent";
import RevenueAnalysisBlockComponent from "./RevenueAnalysisBlockComponent";
import CashFlowBlockComponent from "./CashFlowBlockComponent";
import BalanceSheetBlockComponent from "./BalanceSheetBlockComponent";
import IncomeStatementBlockComponent from "./IncomeStatementBlockComponent";
import QuarterlyTableBlockComponent from "./QuarterlyTableBlockComponent";
import FinancialAnalysisBlockComponent from "./FinancialAnalysisBlockComponent";
import GroupedMetricsBlockComponent from "./GroupedMetricsBlockComponent";
import TopRevenueAccounts from "@/app/components/analytics/TopRevenueAccounts";
import TopExpenseAccounts from "@/app/components/analytics/TopExpenseAccounts";
import TopAccountsBlockComponent from "./TopAccountsBlockComponent";
import TopAccountsEditDrawer from "./TopAccountsEditDrawer";
import MetricsSettingsDrawer from "./MetricsSettingsDrawer";
import {
  processRevenueMix,
  processExpenseMix,
} from "@/app/components/blocks/sections/utils/revenueAnalysisUtils";
import IndividualMetricBlockComponent from "./IndividualMetricBlockComponent";
import { useFinanceData } from "../../contexts/FinanceDataContext";

// Block options matching BlockSelector exactly (grid units only)
const blockOptions = [
  {
    type: "text",
    label: "Text",
    description: "Add a paragraph or heading",
    icon: "Type",
    category: "content",
    defaultWidth: 3,
    defaultHeight: 2,
    minWidth: 2,
    maxWidth: 12,
    minHeight: 1,
    maxHeight: 10,
    hasEditCapability: false, // Text blocks use inline editing
  },
  {
    type: "executiveSummary",
    label: "Executive Summary",
    description: "Key highlights and performance overview",
    icon: "Briefcase",
    category: "content",
    defaultWidth: 12,
    defaultHeight: 12,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 18,
    hasEditCapability: false, // Simple content block
  },
  {
    type: "individualMetric",
    label: "Metric Card",
    description: "Single financial metric in a clean card",
    icon: "Calculator",
    category: "financial",
    defaultWidth: 3,
    defaultHeight: 2,
    minWidth: 2,
    maxWidth: 6,
    minHeight: 2,
    maxHeight: 6,
    hasEditCapability: false, // Simple metric display
  },
  {
    type: "groupedMetrics",
    label: "Metrics Group",
    description: "Multiple metrics in a simple grid",
    icon: "BarChart3",
    category: "financial",
    defaultWidth: 12,
    defaultHeight: 4,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 12,
    hasEditCapability: false, // Simple metrics display
  },
  {
    type: "metrics",
    label: "Metrics Cards",
    description: "Display key financial metrics",
    icon: "Calculator",
    category: "financial",
    defaultWidth: 12,
    defaultHeight: 3,
    minWidth: 2, // Allow smaller width for flexible metric card layouts
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 24,
    hasEditCapability: false, // Simple metrics display
  },
  {
    type: "financialAnalysis",
    label: "Financial Analysis",
    description: "Revenue and expense analysis",
    icon: "TrendingUp",
    category: "financial",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 15,
    hasEditCapability: false, // Simple analysis display
  },
  {
    type: "quarterlyTable",
    label: "Yearly Performance",
    description: "Yearly financial data table",
    icon: "Table",
    category: "financial",
    defaultWidth: 12,
    defaultHeight: 8,
    minWidth: 8,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 15,
    hasEditCapability: false, // Simple table display
  },
  {
    type: "incomeStatement",
    label: "Income Statement",
    description: "Revenue and expense breakdown",
    icon: "FileBarChart",
    category: "financial",
    defaultWidth: 12,
    defaultHeight: 7,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 18,
    hasEditCapability: false, // Financial statement display
  },
  {
    type: "balanceSheet",
    label: "Balance Sheet",
    description: "Assets, liabilities and equity breakdown",
    icon: "FileBarChart",
    category: "financial",
    defaultWidth: 12,
    defaultHeight: 8,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 18,
    hasEditCapability: false, // Financial statement display
  },
  {
    type: "cashFlow",
    label: "Cash Flow Statement",
    description: "Operating, investing, and financing activities",
    icon: "CreditCard",
    category: "financial",
    defaultWidth: 12,
    defaultHeight: 16,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 23,
    hasEditCapability: false, // Financial statement display
  },
  {
    type: "revenueChart",
    label: "Revenue Chart",
    description: "Visual revenue growth trends",
    icon: "LineChart",
    category: "analysis",
    defaultWidth: 4,
    defaultHeight: 4,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 12,
    hasEditCapability: true, // Has chart settings sidebar
  },
  {
    type: "cogsChart",
    label: "COGS Chart",
    description: "Cost of goods sold trends and analysis",
    icon: "Package",
    category: "analysis",
    defaultWidth: 4,
    defaultHeight: 4,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 12,
    hasEditCapability: true, // Has chart settings sidebar
  },
  {
    type: "expensesChart",
    label: "Expenses Chart",
    description: "Operating expenses trends and analysis",
    icon: "Receipt",
    category: "analysis",
    defaultWidth: 4,
    defaultHeight: 4,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 12,
    hasEditCapability: true, // Has chart settings sidebar
  },
  {
    type: "glAccountChart",
    label: "GL Account Chart",
    description:
      "Compare GL account groups from income statement, balance sheet, and chart of accounts",
    icon: "Folder",
    category: "gl-accounts",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 12,
    hasEditCapability: true, // Has chart settings sidebar
  },
  {
    type: "topRevenueAccounts",
    label: "Top Revenue Accounts",
    description: "Ranked list of revenue accounts",
    icon: "BarChart3",
    category: "gl-accounts",
    defaultWidth: 6,
    defaultHeight: 6,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 10,
    hasEditCapability: true,
  },
  {
    type: "topExpenseAccounts",
    label: "Top Expense Accounts",
    description: "Ranked list of expense accounts",
    icon: "Receipt",
    category: "gl-accounts",
    defaultWidth: 6,
    defaultHeight: 6,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 10,
    hasEditCapability: true,
  },
  {
    type: "glAccountComparison",
    label: "GL Account Comparison",
    description:
      "Compare chart of accounts metrics between periods with horizontal bar charts",
    icon: "BarChart3",
    category: "gl-accounts",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 18,
    hasEditCapability: true, // Has editing sidebar
  },
  {
    type: "profitabilityGraph",
    label: "Profitability Graph",
    description: "Revenue vs costs breakeven analysis",
    icon: "TrendingUp",
    category: "analysis",
    defaultWidth: 6,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 12,
    hasEditCapability: true, // Has chart settings sidebar
  },
  {
    type: "revenueAnalysis",
    label: "Revenue Analysis",
    description: "Revenue analysis with KPIs, charts, and account breakdown",
    icon: "TrendingUp",
    category: "charts",
    defaultWidth: 6,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 6,
    maxHeight: 15,
    hasEditCapability: true, // Has edit sidebar
  },
  {
    type: "classificationChart",
    label: "Classification Chart",
    description: "Visualize data by classification",
    icon: "PieChart",
    category: "analysis",
    defaultWidth: 6,
    defaultHeight: 4,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 12,
    hasEditCapability: false, // Simple chart display
  },
  {
    type: "pieChart",
    label: "Pie Chart",
    description: "Display data as a pie chart",
    icon: "PieChart",
    category: "analysis",
    defaultWidth: 6,
    defaultHeight: 4,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 12,
    hasEditCapability: false, // Simple chart display
  },
  {
    type: "graph",
    label: "Graph",
    description: "A generic graph block",
    icon: "LineChart",
    category: "analysis",
    defaultWidth: 8,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 12,
    hasEditCapability: false, // Simple graph display
  },
  {
    type: "futureOutlook",
    label: "Future Outlook",
    description: "Projections and strategic outlook",
    icon: "Target",
    category: "analysis",
    defaultWidth: 12,
    defaultHeight: 3,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 15,
    hasEditCapability: false, // Simple content block
  },
  {
    type: "kpiResults",
    label: "KPI Results",
    description: "Comprehensive KPI metrics with sparklines and trends",
    icon: "Target",
    category: "kpi",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 3,
    maxWidth: 12,
    minHeight: 2,
    maxHeight: 15,
    hasEditCapability: false, // Simple KPI display
  },
  {
    type: "kpiProfitabilityChart",
    label: "KPI Profitability Chart",
    description: "Profitability metrics chart visualization only",
    icon: "BarChart3",
    category: "kpi",
    defaultWidth: 4,
    defaultHeight: 4,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 12,
    hasEditCapability: true, // Has chart settings sidebar
  },
  {
    type: "kpiProfitabilityTable",
    label: "KPI Profitability Table",
    description: "Profitability KPI cards and data table only",
    icon: "Table",
    category: "kpi",
    defaultWidth: 12,
    defaultHeight: 12,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 36,
    hasEditCapability: true, // Has table settings sidebar
  },
  {
    type: "kpiLiquidityChart",
    label: "KPI Liquidity Chart",
    description: "Liquidity metrics chart visualization only",
    icon: "BarChart3",
    category: "kpi",
    defaultWidth: 4,
    defaultHeight: 5,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 12,
    hasEditCapability: true, // Has chart settings sidebar
  },
  {
    type: "kpiLiquidityTable",
    label: "KPI Liquidity Table",
    description: "Liquidity KPI cards and data table only",
    icon: "Table",
    category: "kpi",
    defaultWidth: 12,
    defaultHeight: 8,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 36,
    hasEditCapability: true, // Has table settings sidebar
  },
  {
    type: "kpiEfficiencyChart",
    label: "KPI Efficiency Chart",
    description: "Efficiency metrics chart visualization only",
    icon: "BarChart3",
    category: "kpi",
    defaultWidth: 4,
    defaultHeight: 5,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 12,
    hasEditCapability: true, // Has chart settings sidebar
  },
  {
    type: "kpiEfficiencyTable",
    label: "KPI Efficiency Table",
    description: "Efficiency KPI cards and data table only",
    icon: "Table",
    category: "kpi",
    defaultWidth: 12,
    defaultHeight: 8,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 36,
    hasEditCapability: true, // Has table settings sidebar
  },
  {
    type: "goalAchievement",
    label: "Goal Achievement",
    description: "Profitability metrics goal tracking chart",
    icon: "Target",
    category: "kpi",
    defaultWidth: 6,
    defaultHeight: 6,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 12,
    hasEditCapability: true, // Has chart settings sidebar
  },
  {
    type: "kpiScorecard",
    label: "KPI Scorecard",
    description: "Performance metrics scorecard table",
    icon: "ClipboardList",
    category: "kpi",
    defaultWidth: 12,
    defaultHeight: 9,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 14,
    hasEditCapability: true, // Has table settings sidebar
  },
  {
    type: "footer",
    label: "Report Footer",
    description: "Company information and copyright",
    icon: "FileSignature",
    category: "content",
    defaultWidth: 12,
    defaultHeight: 2,
    minWidth: 8,
    maxWidth: 12,
    minHeight: 1,
    maxHeight: 3,
    hasEditCapability: false, // Simple footer content
  },
  {
    type: "columnWrapper",
    label: "Columns Layout",
    description: "Side-by-side column layout (max 3)",
    icon: "Columns",
    category: "content",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 8,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 12,
    hasEditCapability: false, // Layout container
  },
  {
    type: "pageBreak",
    label: "Page Break",
    description: "Force content below to start on a new page in PDF",
    icon: "Scissors",
    category: "content",
    defaultWidth: 12,
    defaultHeight: 1,
    minWidth: 12,
    maxWidth: 12,
    minHeight: 1,
    maxHeight: 1,
    hasEditCapability: false, // Simple page break
  },
  {
    type: "banner",
    label: "Banner",
    description: "Colored background with editable text",
    icon: "Palette",
    category: "content",
    defaultWidth: 12,
    defaultHeight: 2,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 1,
    maxHeight: 6,
    hasEditCapability: false, // Simple banner content
  },
  {
    type: "media",
    label: "Media",
    description: "Images, videos, or galleries",
    icon: "Image",
    category: "content",
    defaultWidth: 6,
    defaultHeight: 4,
    minWidth: 3,
    maxWidth: 12,
    minHeight: 2,
    maxHeight: 8,
    hasEditCapability: false, // Simple media display
  },
  {
    type: "gridMedia",
    label: "Media Grid",
    description: "Multiple images in a grid layout",
    icon: "Image",
    category: "content",
    defaultWidth: 8,
    defaultHeight: 6,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 10,
    hasEditCapability: false, // Simple media grid
  },
  {
    type: "glRevenueVsExpensesChart",
    label: "Revenue vs Expenses",
    description: "Compare revenue and expense trends over time",
    icon: "TrendingUp",
    category: "gl-accounts",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 10,
    hasEditCapability: true, // Simple chart display
  },
  {
    type: "glExpensesAnalysis",
    label: "Expenses Analysis",
    description: "Detailed analysis of expense categories",
    icon: "Receipt",
    category: "gl-accounts",
    defaultWidth: 12,
    defaultHeight: 8,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 12,
    hasEditCapability: true, // Simple analysis display
  },
];

// Function to validate and constrain block dimensions
const validateBlockDimensions = (block: Block): Block => {
  const blockOption = blockOptions.find((opt) => opt.type === block.type);
  if (!blockOption) return block;

  // Ensure the block has the required grid properties
  const w = Math.max(
    blockOption.minWidth,
    Math.min(blockOption.maxWidth, block.w || blockOption.defaultWidth)
  );
  const h = Math.max(
    blockOption.minHeight,
    Math.min(blockOption.maxHeight, block.h || blockOption.defaultHeight)
  );

  return {
    ...block,
    w,
    h,
  };
};

// Define default heights for different block types using blockOptions
const getBlockDefaultHeight = (blockType: string): number => {
  const blockOption = blockOptions.find((opt) => opt.type === blockType);
  return blockOption?.defaultHeight || 4; // Default to 4 grid units if not found
};

// Define default widths for different block types using blockOptions
const getBlockDefaultWidth = (blockType: string): number => {
  const blockOption = blockOptions.find((opt) => opt.type === blockType);
  return blockOption?.defaultWidth || 6; // Default to 6 grid units if not found
};

// Check if a block type has edit capability
const hasBlockEditCapability = (blockType: string): boolean => {
  const blockOption = blockOptions.find((opt) => opt.type === blockType);
  return blockOption?.hasEditCapability || false;
};

// Default layout configuration constants
const defaultBreakpoints = { lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 };
const defaultCols = { lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 };
const defaultRowHeight = 100;

interface BlockEditorProps {
  permissions: any;
  blocks: Block[];
  onChange: (blocks: Block[]) => void;
  onChangeFn?: (updateFn: (prevBlocks: Block[]) => Block[]) => void;
  reportData: any;
  onContentChange: (field: string, value: string) => void;
  onTableDataChange: (data: any[]) => void;
  onTableHeaderChange: (headers: any) => void;
  financialData: any;
  chartData: any[];
  selectedPeriod: SelectedPeriod;
  onSetClickPosition?: (position: number) => void;
  loggedIn?: boolean;
  selectedFinancialStatement?: "both" | "income" | "balance" | "cashflow" | "snippet";
  onFinancialStatementChange?: (value: "both" | "income" | "balance" | "cashflow" | "snippet") => void;
}

export interface BlockEditorMethods {
  handleSelectBlock: (blockType: string, metricType?: string) => void;
}

const BlockEditor = forwardRef<BlockEditorMethods, BlockEditorProps>(
  (props, ref) => {
    const {
      permissions,
      blocks,
      onChange,
      onChangeFn,
      reportData,
      onContentChange,
      onTableDataChange,
      onTableHeaderChange,
      financialData,
      chartData,
      selectedPeriod,
      onSetClickPosition,
      loggedIn = true,
      selectedFinancialStatement = "both",
      onFinancialStatementChange,
    } = props;

    // React Grid Layout configuration with useMemo to prevent re-rendering issues
    const ResponsiveGridLayout = useMemo(() => WidthProvider(Responsive), []);

    const canEdit = permissions?.canEdit;
    const { financialData: contextFinancialData } = useFinanceData();
    // Layout configuration state - matching board.tsx
    const [breakpoints, setBreakpoints] = useState(defaultBreakpoints);
    const [cols, setCols] = useState(defaultCols);
    const [rowHeight, setRowHeight] = useState(defaultRowHeight);

    const [showBlockSelector, setShowBlockSelector] = useState(false);
    const [selectorPosition, setSelectorPosition] = useState({
      top: 0,
      left: 0,
    });
    const [openEditSidebar, setOpenEditSidebar] = useState<string | null>(null);
    const [openColumnConfigDrawer, setOpenColumnConfigDrawer] = useState<
      string | null
    >(null);
    const [openMetricsSettingsDrawer, setOpenMetricsSettingsDrawer] = useState<
      string | null
    >(null);
    const [showResizeTools, setShowResizeTools] = useState(true);
    const [deleteConfirmation, setDeleteConfirmation] = useState<{
      isOpen: boolean;
      blockId: string | null;
      blockTitle: string | null;
    }>({
      isOpen: false,
      blockId: null,
      blockTitle: null,
    });
    const [gridKey, setGridKey] = useState(0);
    const [storedLayouts, setStoredLayouts] = useState({});
    const editorRef = useRef<HTMLDivElement>(null);
    const blockRefsMap = useRef<Map<string, HTMLDivElement>>(new Map());
    const autoHeightEnabled = useRef<Map<string, boolean>>(new Map());
    const isAutoHeightUpdating = useRef<boolean>(false);
    const gridUpdateTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const lastGridUpdateRef = useRef<number>(0);
    const currentLayoutRef = useRef<any[]>([]);

    // Generate layout directly from blocks prop to ensure sync

    // Filter blocks based on selectedFinancialStatement
    // IMPORTANT: Always show Income Statement and Balance Sheet blocks when filter is "both"
    // This prevents blocks from disappearing on hover or when drawer opens
    const filteredBlocks = useMemo(() => {
      console.log(`🔍 [BlockEditor] Filtering blocks with selectedFinancialStatement: ${selectedFinancialStatement}, total blocks: ${blocks.length}`);
      
      if (selectedFinancialStatement === "both") {
        console.log(`✅ [BlockEditor] Showing all ${blocks.length} blocks`);
        // When filter is "both", show all blocks including Income Statement, Balance Sheet, and Cash Flow
        return blocks;
      }
      
      const filtered = blocks.filter((block) => {
        if (selectedFinancialStatement === "income") {
          return block.type === "incomeStatement";
        }
        if (selectedFinancialStatement === "balance") {
          return block.type === "balanceSheet";
        }
        if (selectedFinancialStatement === "cashflow") {
          return block.type === "cashFlow";
        }
        if (selectedFinancialStatement === "snippet") {
          // For snippet, we might want to show a different view or all blocks
          // For now, show all blocks
          return true;
        }
        return true;
      });
      
      console.log(`✅ [BlockEditor] Filtered to ${filtered.length} blocks (filter: ${selectedFinancialStatement})`);
      filtered.forEach(block => {
        console.log(`  - Block: ${block.type} (id: ${block.id})`);
      });
      return filtered;
    }, [blocks, selectedFinancialStatement]);

    const sortedBlocks = [...filteredBlocks].sort((a, b) => {
      const aY = a.y !== undefined ? a.y : 0;
      const bY = b.y !== undefined ? b.y : 0;
      return aY - bY;
    });

    const generatedLayout = sortedBlocks.map((block) => {
      const width = block.w || getBlockDefaultWidth(block.type);
      const height = block.h || getBlockDefaultHeight(block.type);
      const blockOption = blockOptions.find((opt) => opt.type === block.type);

      return {
        i: block.id,
        x: block.x !== undefined ? block.x : 0,
        y: block.y !== undefined ? block.y : 0,
        w: width,
        h: height,
        minW: blockOption?.minWidth || 1,
        minH: blockOption?.minHeight || 1,
        maxW: blockOption?.maxWidth || 12,
        maxH: blockOption?.maxHeight || 20,
        static: block.static || false,
      };
    });

    const layouts = {
      lg: generatedLayout,
      md: generatedLayout.map((item) => ({ ...item, w: Math.min(item.w, 10) })),
      sm: generatedLayout.map((item) => ({ ...item, w: Math.min(item.w, 6) })),
      xs: generatedLayout.map((item) => ({ ...item, w: Math.min(item.w, 4) })),
      xxs: generatedLayout.map((item) => ({ ...item, w: Math.min(item.w, 2) })),
    };

    // Memoize the check for overlapping blocks to prevent re-calculating on every render
    const hasOverlappingBlocks = useMemo(() => {
      if (filteredBlocks.length <= 1) return false;
      // Check if multiple blocks have a y-position of 0
      const overlapping =
        filteredBlocks.filter((block) => (block.y || 0) === 0).length > 1;
      if (overlapping) {
        // Overlapping blocks detected
      }
      return overlapping;
    }, [filteredBlocks]);

    // Effect to fix overlapping blocks by redistributing them vertically
    useEffect(() => {
      // Only run if overlapping blocks are detected AND we're not doing auto-height updates
      if (hasOverlappingBlocks && !isAutoHeightUpdating.current) {
        let currentY = 0;
        const fixedBlocks = blocks.map((block) => {
          // PRESERVE existing height if it exists (from auto-height calculations)
          const height = block.h || getBlockDefaultHeight(block.type);
          const fixedBlock = {
            ...block,
            x: block.x !== undefined ? block.x : 0,
            y: currentY,
            w: block.w || getBlockDefaultWidth(block.type),
            h: height, // Keep the existing height (auto-calculated or manual)
          };
          currentY += height; // Stack them directly, grid layout will add margin
          return fixedBlock;
        });

        onChange(fixedBlocks);
      }
    }, [hasOverlappingBlocks, onChange, blocks]);

    useEffect(() => {
      const style = document.createElement("style");
      style.textContent = `
      .react-grid-layout {
        transition: height 300ms cubic-bezier(0.2, 0.0, 0.13, 1.0);
      }
      .react-grid-item {
        transition: all 600ms cubic-bezier(0.4, 0.0, 0.2, 1.0);
        transition-property: left, top, width, height, transform;
      }
      .react-grid-item.auto-height-updating {
        transition: all 800ms cubic-bezier(0.4, 0.0, 0.2, 1.0);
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
        .height-updating {
          border: 2px solid #3b82f6 !important;
          box-shadow: 0 0 10px rgba(59, 130, 246, 0.3) !important;
        }
      .react-grid-item.react-grid-placeholder {
        background: #f0f0f0;
        border: 2px dashed #ccc;
        transition-duration: 100ms;
        z-index: 2;
        border-radius: 4px;
        opacity: 0.8;
      }
      .dark .react-grid-item.react-grid-placeholder {
        background: hsl(var(--muted));
        border: 2px dashed hsl(var(--border));
      }
      .react-grid-item > .react-resizable-handle {
        position: absolute;
        z-index: 25;
        pointer-events: auto;
        background: transparent;
      }
      .react-grid-item > .react-resizable-handle::after {
        content: "";
        position: absolute;
        inset: 0;
        border-radius: 999px;
        background: rgba(59, 130, 246, 0.18);
        opacity: 0;
        transition: opacity 150ms ease;
      }
      .react-grid-item > .react-resizable-handle::before {
        content: "";
        position: absolute;
        inset: 0;
        border: 1px dashed rgba(59, 130, 246, 0.35);
        opacity: 0;
        transition: opacity 150ms ease;
      }
      .react-grid-item > .react-resizable-handle:hover::after,
      .react-grid-item > .react-resizable-handle:focus-visible::after,
      .react-grid-item > .react-resizable-handle:hover::before,
      .react-grid-item > .react-resizable-handle:focus-visible::before,
      .react-grid-item.resizing > .react-resizable-handle::after,
      .react-grid-item.resizing > .react-resizable-handle::before {
        opacity: 1;
      }

      /* Corner handles */
      .react-grid-item > .react-resizable-handle.react-resizable-handle-se,
      .react-grid-item > .react-resizable-handle.react-resizable-handle-sw,
      .react-grid-item > .react-resizable-handle.react-resizable-handle-ne,
      .react-grid-item > .react-resizable-handle.react-resizable-handle-nw {
        width: 18px;
        height: 18px;
      }

      .react-grid-item > .react-resizable-handle.react-resizable-handle-se {
        bottom: -4px;
        right: -4px;
        cursor: se-resize;
      }
      .react-grid-item > .react-resizable-handle.react-resizable-handle-sw {
        bottom: -4px;
        left: -4px;
        cursor: sw-resize;
      }
      .react-grid-item > .react-resizable-handle.react-resizable-handle-ne {
        top: -4px;
        right: -4px;
        cursor: ne-resize;
      }
      .react-grid-item > .react-resizable-handle.react-resizable-handle-nw {
        top: -4px;
        left: -4px;
        cursor: nw-resize;
      }

      /* Edge handles stretch across the full edge for easier resizing */
      .react-grid-item > .react-resizable-handle.react-resizable-handle-n,
      .react-grid-item > .react-resizable-handle.react-resizable-handle-s {
        width: calc(100% + 16px);
        height: 24px;
        left: -8px;
      }
      .react-grid-item > .react-resizable-handle.react-resizable-handle-n {
        top: -10px;
        cursor: ns-resize;
      }
      .react-grid-item > .react-resizable-handle.react-resizable-handle-s {
        bottom: -10px;
        cursor: ns-resize;
      }

      .react-grid-item > .react-resizable-handle.react-resizable-handle-e,
      .react-grid-item > .react-resizable-handle.react-resizable-handle-w {
        height: calc(100% + 16px);
        width: 24px;
        top: -8px;
      }
      .react-grid-item > .react-resizable-handle.react-resizable-handle-e {
        right: -10px;
        cursor: ew-resize;
      }
      .react-grid-item > .react-resizable-handle.react-resizable-handle-w {
        left: -10px;
        cursor: ew-resize;
      }
    `;
      document.head.appendChild(style);

      return () => {
        document.head.removeChild(style);
      };
    }, []);

    // Expose methods to parent component
    useImperativeHandle(
      ref,
      () => ({
        handleSelectBlock,
      }),
      []
    );

    // Normalize incoming blocks to guarantee unique, stable ids
    useEffect(() => {
      if (!blocks || blocks.length === 0) return;
      const seen = new Set<string>();
      let changed = false;
      const normalized = blocks.map((b) => {
        let id = b.id as string | undefined;
        if (!id || seen.has(id)) {
          id = `block-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
          changed = true;
        }
        seen.add(id);
        return id === b.id ? b : ({ ...b, id } as Block);
      });
      if (changed) {
        onChange(normalized);
      }
    }, [blocks, onChange]);

    // Quick resize functionality matching board.tsx
    const quickResizeBlock = (
      blockId: string,
      size: "small" | "medium" | "large" | "wide" | "tall"
    ) => {
      const sizeMap = {
        small: { w: 3, h: 2 },
        medium: { w: 6, h: 4 },
        large: { w: 8, h: 6 },
        wide: { w: 10, h: 3 },
        tall: { w: 4, h: 8 },
      };

      const newSize = sizeMap[size];
      const targetBlock = blocks.find((b) => b.id === blockId);
      if (!targetBlock) return;

      const updatedBlocks = blocks.map((block) => {
        if (block.id === blockId) {
          const blockOption = blockOptions.find(
            (opt) => opt.type === block.type
          );
          if (!blockOption) return block;

          const w = Math.max(
            blockOption.minWidth,
            Math.min(blockOption.maxWidth, newSize.w)
          );
          const h = Math.max(
            blockOption.minHeight,
            Math.min(blockOption.maxHeight, newSize.h)
          );

          return { ...block, w, h };
        }
        return block;
      });

      // Update stored layouts to preserve current positions but change the resized block
      if (Object.keys(storedLayouts).length > 0) {
        const newStoredLayouts = { ...storedLayouts };
        Object.keys(newStoredLayouts).forEach((breakpoint) => {
          if (newStoredLayouts[breakpoint]) {
            newStoredLayouts[breakpoint] = newStoredLayouts[breakpoint].map(
              (item: any) => {
                if (item.i === blockId) {
                  const blockOption = blockOptions.find(
                    (opt) => opt.type === targetBlock.type
                  );
                  if (blockOption) {
                    const w = Math.max(
                      blockOption.minWidth,
                      Math.min(blockOption.maxWidth, newSize.w)
                    );
                    const h = Math.max(
                      blockOption.minHeight,
                      Math.min(blockOption.maxHeight, newSize.h)
                    );
                    return { ...item, w, h };
                  }
                }
                return item;
              }
            );
          }
        });
        setStoredLayouts(newStoredLayouts);
      }
      onChange(updatedBlocks);
    };

    // Enable auto-height for new blocks
    useEffect(() => {
      blocks.forEach((block) => {
        if (!autoHeightEnabled.current.has(block.id)) {
          autoHeightEnabled.current.set(block.id, true);
        }
      });

      // Trigger autoheight for all blocks after they're rendered (mimics resize behavior)
      const triggerAutoHeight = () => {
        let successCount = 0;
        blocks.forEach((block) => {
          // Find the actual AutoHeightBlockWrapper div (child of grid item)
          const gridItem = document.querySelector(
            `[data-block-id="${block.id}"]`
          );
          const wrapperElement = gridItem?.querySelector("div[data-block-id]"); // AutoHeightBlockWrapper
          const isEnabled = autoHeightEnabled.current.get(block.id);

          if (wrapperElement && isEnabled) {
            const customEvent = new CustomEvent("force-remeasure", {
              detail: {
                blockId: block.id,
                reason: "initial-load",
                oldWidth: block.w - 1,
                newWidth: block.w,
              },
            });
            wrapperElement.dispatchEvent(customEvent);
            successCount++;
          }
        });
      };
      setTimeout(triggerAutoHeight, 2000);
    }, [blocks]);

    // Cleanup timeout on unmount
    useEffect(() => {
      return () => {
        if (gridUpdateTimeoutRef.current) {
          clearTimeout(gridUpdateTimeoutRef.current);
        }
      };
    }, []);

    // Auto-height update function for blocks
    const updateBlockHeight = useCallback(
      (blockId: string, newGridUnits: number) => {
        // Set flag to prevent overlapping blocks system from interfering
        isAutoHeightUpdating.current = true;

        // Check if auto-height is enabled for this block
        if (autoHeightEnabled.current.get(blockId) === false) {
          isAutoHeightUpdating.current = false;
          return;
        }

        const block = blocks.find((b) => b.id === blockId);
        if (!block) {
          isAutoHeightUpdating.current = false;
          return;
        }

        if (block.h === newGridUnits) {
          isAutoHeightUpdating.current = false;
          return;
        }

        // Updating block height

        // Add visual feedback class
        const blockElement = blockRefsMap.current.get(blockId);
        if (blockElement) {
          blockElement.classList.add("auto-height-updating");
          setTimeout(() => {
            blockElement.classList.remove("auto-height-updating");
          }, 400);
        }

        // Update stored layouts to reflect the new height
        if (Object.keys(storedLayouts).length > 0) {
          const newStoredLayouts = { ...storedLayouts };
          Object.keys(newStoredLayouts).forEach((breakpoint) => {
            if (newStoredLayouts[breakpoint]) {
              newStoredLayouts[breakpoint] = newStoredLayouts[breakpoint].map(
                (item: any) => {
                  if (item.i === blockId) {
                    return { ...item, h: newGridUnits };
                  }
                  return item;
                }
              );
            }
          });
          setStoredLayouts(newStoredLayouts);
        } else {
          // If no stored layouts, create them from current layout to preserve manual changes
          const baseLayout =
            currentLayoutRef.current.length > 0
              ? currentLayoutRef.current
              : generatedLayout;
          // Creating new stored layouts
          const newLayouts = {
            lg: baseLayout.map((item) =>
              item.i === blockId ? { ...item, h: newGridUnits } : item
            ),
            md: baseLayout.map((item) =>
              item.i === blockId ? { ...item, h: newGridUnits } : item
            ),
            sm: baseLayout.map((item) =>
              item.i === blockId ? { ...item, h: newGridUnits } : item
            ),
            xs: baseLayout.map((item) =>
              item.i === blockId ? { ...item, h: newGridUnits } : item
            ),
            xxs: baseLayout.map((item) =>
              item.i === blockId ? { ...item, h: newGridUnits } : item
            ),
          };
          setStoredLayouts(newLayouts);
        }

        // Update block dimensions
        const updatedBlocks = blocks.map((b) =>
          b.id === blockId ? { ...b, h: newGridUnits } : b
        );
        onChange(updatedBlocks);

        // Force immediate visual update by updating the block element directly
        const targetBlockElement = blockRefsMap.current.get(blockId);
        if (targetBlockElement) {
          // Force immediate style update with exact pixel height
          const exactHeight = newGridUnits * (rowHeight + 16);

          // Remove any existing height constraints
          targetBlockElement.style.height = "";
          targetBlockElement.style.minHeight = "";
          targetBlockElement.style.maxHeight = "";

          // Force a reflow
          targetBlockElement.offsetHeight;

          // Set new height with !important to override React Grid Layout
          targetBlockElement.style.setProperty(
            "height",
            `${exactHeight}px`,
            "important"
          );
          targetBlockElement.style.setProperty(
            "min-height",
            `${exactHeight}px`,
            "important"
          );
          targetBlockElement.style.setProperty(
            "max-height",
            `${exactHeight}px`,
            "important"
          );
          targetBlockElement.style.setProperty(
            "transition",
            "height 0.3s ease-out",
            "important"
          );

          // Force immediate reflow
          targetBlockElement.offsetHeight;

          // Add visual feedback class
          targetBlockElement.classList.add("height-updating");
          // Applied height to block

          // Remove class immediately to prevent visual lag
          setTimeout(() => {
            targetBlockElement.classList.remove("height-updating");
          }, 100);
        }

        lastGridUpdateRef.current = Date.now();

        // Reset flag immediately after update
        isAutoHeightUpdating.current = false;
      },
      [blocks, onChange, storedLayouts]
    );

    // Enhanced resize handlers with visual feedback (from board.tsx)
    const handleResizeStart = (
      layout: any,
      oldItem: any,
      newItem: any,
      placeholder: any,
      e: any,
      element: any
    ) => {
      // Add resizing class to the grid container for visual feedback
      const gridContainer = document.querySelector(".react-grid-layout");
      if (gridContainer) {
        gridContainer.classList.add("resizing");
      }
    };

    // Removed onResize handler to test pure React Grid Layout behavior

    const handleResizeStop = (
      layout: any,
      oldItem: any,
      newItem: any,
      placeholder: any,
      e: any,
      element: any
    ) => {
      // Resize stop for block

      // Remove resizing class from the grid container
      const gridContainer = document.querySelector(".react-grid-layout");
      if (gridContainer) {
        gridContainer.classList.remove("resizing");
      }

      // Trigger auto-height recalculation only if width actually changed - WITH DELAY
      const widthChanged = oldItem.w !== newItem.w;
      if (widthChanged) {
        // Width changed for block - scheduling auto-height

        // Clear any existing timeout for this block to prevent double triggers
        const existingTimeout = gridUpdateTimeoutRef.current;
        if (existingTimeout) {
          clearTimeout(existingTimeout);
        }

        // Wait longer to ensure user is completely done resizing
        gridUpdateTimeoutRef.current = setTimeout(() => {
          // Double-check we're not still resizing
          if (!document.querySelector(".react-grid-layout.resizing")) {
            // Triggering auto-height after resize complete
            const blockElement = blockRefsMap.current.get(oldItem.i);
            if (blockElement) {
              const customEvent = new CustomEvent("force-remeasure", {
                detail: {
                  blockId: oldItem.i,
                  reason: "resize-complete",
                  oldWidth: oldItem.w,
                  newWidth: newItem.w,
                },
              });
              blockElement.dispatchEvent(customEvent);
            }
          } else {
            // Skipping auto-height - still resizing
          }
          gridUpdateTimeoutRef.current = null;
        }, 1000); // Wait 1 second to ensure user is done
      } else {
        // No width change for block - skipping auto-height trigger
      }
    };

    const handleDragStart = (
      layout: any,
      oldItem: any,
      newItem: any,
      placeholder: any,
      e: any,
      element: any
    ) => {
      // Add dragging class to the grid container
      const gridContainer = document.querySelector(".react-grid-layout");
      if (gridContainer) {
        gridContainer.classList.add("dragging");
      }
    };

    const handleDragStop = (
      layout: any,
      oldItem: any,
      newItem: any,
      placeholder: any,
      e: any,
      element: any
    ) => {
      // Remove dragging class from the grid container
      const gridContainer = document.querySelector(".react-grid-layout");
      if (gridContainer) {
        gridContainer.classList.remove("dragging");
      }
    };

    // Handle drop functionality
    const handleDrop = useCallback((layout: any, item: any, e: any) => {
      // Handle drop logic here
    }, []);

    const handleDropDragOver = useCallback((e: any) => {
      // Handle drop drag over logic here
      e.preventDefault();
      return false;
    }, []);

    const findOptimalPosition = (
      newWidth: number,
      newHeight: number,
      existingBlocks: Block[]
    ): { x: number; y: number } => {
      if (existingBlocks.length === 0) {
        return { x: 0, y: 0 };
      }

      const maxY = Math.max(
        ...existingBlocks.map(
          (block) =>
            (block.y || 0) + (block.h || getBlockDefaultHeight(block.type))
        )
      );

      const gridRowsUsed = Math.max(
        ...existingBlocks.map(
          (block) =>
            (block.y || 0) + (block.h || getBlockDefaultHeight(block.type))
        )
      );

      const actualBottom = Math.max(maxY, gridRowsUsed);
      const safeBottomY = actualBottom + 1; // Small buffer to prevent overlap

      return { x: 0, y: safeBottomY };
    };

    const generateId = () =>
      `block-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const createBlockWithGridLayoutFromBlocks = (
      blockType: string,
      existingBlocks: Block[],
      partialBlock: Partial<Block> = {},
      metricType?: string
    ): Block => {
      const width = getBlockDefaultWidth(blockType);
      const height = getBlockDefaultHeight(blockType);

      // Dashboard approach: Don't pre-position, let React Grid Layout handle it
      // Use dashboard's optimal positioning algorithm ONLY for our collision detection
      const position = findOptimalPosition(width, height, existingBlocks);
      const baseBlock: Block = {
        id: generateId(),
        type: blockType,
        position: existingBlocks.length,
        // Use calculated position from findOptimalPosition
        x: position.x,
        y: position.y,
        w: width,
        h: height,
        static: false, // Allow dragging and resizing immediately
        // Merge any specific properties for this block type
        ...partialBlock,
      };
      // Handle specific block types with default data
      switch (blockType) {
        case "text":
          return {
            ...baseBlock,
            content: "",
            style: "paragraph",
          } as TextBlock;

        case "metrics":
          const metricsBlock: MetricsBlock = {
            ...baseBlock,
            type: "metrics",
            title: "Metrics Cards",
            description: "Display key financial metrics",
            layout: "grid",
            cardsPerRow: 4,
            cardSize: "medium",
            availableCards: [
              {
                id: "revenue",
                type: "revenue",
                label: "Q4 Revenue",
                value: "$0K",
                icon: "DollarSign",
                color: "#10B981",
                isVisible: true,
                rowIndex: 0,
                columnIndex: 0,
              },
              {
                id: "profitMargin",
                type: "profitMargin",
                label: "Profit Margin",
                value: "0%",
                icon: "TrendingUp",
                color: "#3B82F6",
                isVisible: true,
                rowIndex: 0,
                columnIndex: 1,
              },
              {
                id: "yoyGrowth",
                type: "yoyGrowth",
                label: "YoY Growth",
                value: "0%",
                icon: "ArrowUp",
                color: "#8B5CF6",
                isVisible: true,
                rowIndex: 0,
                columnIndex: 2,
              },
              {
                id: "roi",
                type: "roi",
                label: "ROI",
                value: "0%",
                icon: "Target",
                color: "#F59E0B",
                isVisible: true,
                rowIndex: 0,
                columnIndex: 3,
              },
            ],
            metrics: {
              q4Revenue: "$0K",
              profitMargin: "0%",
              yoyGrowth: "0%",
              roi: "0%",
            },
          };
          return metricsBlock;

        case "executiveSummary":
          return {
            ...baseBlock,
            title: "Executive Summary",
            description: "Key highlights and performance overview",
            content: "",
            items: [],
          } as ExecutiveSummaryBlock;

        case "kpiResults":
          return {
            ...baseBlock,
            title: "KPI Results",
            description:
              "Key performance indicators with trends and sparklines",
            items: [],
            kpiConfig: {
              showSummary: true,
              showSparklines: true,
              showDeltas: true,
              metricsToShow: [
                "total-revenue",
                "revenue-growth",
                "gross-margin",
                "npatm",
              ],
              dateRange: { startMonth: "", endMonth: "" },
            },
          } as KpiResultsBlock;

        case "incomeStatement":
          return {
            ...baseBlock,
            title: "Income Statement",
            description: "Income statement table",
            tableData: [],
          } as IncomeStatementBlock;

        case "balanceSheet":
          // CRITICAL: Set comparisonPeriodKey to "last-month" if metricType is "lastMonth"
          // This enables the "This month vs Last month" comparison view with 4 columns:
          // Current Period, Previous Period, Variance ($), Variance (%)
          const comparisonKey = metricType === "lastMonth" ? "last-month" : undefined;
          console.log("🔍🔍🔍 BlockEditor createBlockWithGridLayoutFromBlocks: balanceSheet case", {
            metricType,
            comparisonKey,
            metricTypeIsLastMonth: metricType === "lastMonth",
            willSetComparison: !!comparisonKey,
            metricTypeType: typeof metricType,
            metricTypeValue: String(metricType || "UNDEFINED")
          });
          const balanceSheetBlock: BalanceSheetBlock = {
            ...baseBlock,
            title: "Balance Sheet",
            description: "Balance sheet table",
            tableData: [],
            // Set comparisonPeriodKey to "last-month" if metricType is "lastMonth"
            // This will trigger the comparison columns in BalanceSheetSection
            comparisonPeriodKey: comparisonKey,
          } as BalanceSheetBlock;
          console.log("🔍🔍🔍 BlockEditor createBlockWithGridLayoutFromBlocks: Created balanceSheet block", {
            blockId: balanceSheetBlock.id,
            metricType,
            comparisonPeriodKey: balanceSheetBlock.comparisonPeriodKey,
            hasComparisonPeriodKey: !!balanceSheetBlock.comparisonPeriodKey,
            fullBlock: balanceSheetBlock
          });
          if (!comparisonKey && metricType !== "lastMonth") {
            console.warn("⚠️⚠️⚠️ BlockEditor: Balance Sheet block created WITHOUT comparisonPeriodKey. metricType was:", metricType);
          }
          return balanceSheetBlock;

        case "cashFlow":
          return {
            ...baseBlock,
            title: "Cash Flow",
            description: "Cash flow table",
            tableData: [],
            cashFlowData: {},
          } as CashFlowBlock;

        case "futureOutlook":
          return {
            ...baseBlock,
            title: "Future Outlook",
            description: "Future outlook and projections",
            content: "",
          } as FutureOutlookBlock;

        case "individualMetric":
          return {
            ...baseBlock,
            metricType: "revenue",
            title: "Revenue",
            description: "Total revenue metric",
            category: "profitability",
          } as IndividualMetricBlock;

        case "groupedMetrics":
          return {
            ...baseBlock,
            title: "Grouped Metrics",
            description: "Multiple metrics in a grid",
            metricsToShow: ["total-revenue", "gross-profit"],
            layout: "grid",
          } as GroupedMetricsBlock;

        case "financialAnalysis":
          return {
            ...baseBlock,
            title: "Financial Analysis",
            description: "Revenue and expense analysis",
            layout: "grid",
            items: [],
          } as FinancialAnalysisBlock;

        case "quarterlyTable":
          return {
            ...baseBlock,
            title: "Quarterly Performance",
            description: "Quarterly financial data table",
            headers: {},
            data: [],
          } as QuarterlyTableBlock;

        case "revenueChart":
          return {
            ...baseBlock,
            title: "Revenue Chart",
            description: "Visual revenue growth trends",
            chartConfig: {
              chartType: "line",
              chartColor: "#10B981",
              showLegend: true,
              showGrid: true,
              showSummary: true,
            },
          } as RevenueChartBlock;

        case "cogsChart":
          return {
            ...baseBlock,
            title: "COGS Chart",
            description: "Cost of goods sold trends",
            chartConfig: {
              chartType: "bar",
              chartColor: "#F59E0B",
              showLegend: true,
              showGrid: true,
              showSummary: true,
            },
          } as COGSChartBlock;

        case "expensesChart":
          return {
            ...baseBlock,
            title: "Expenses Chart",
            description: "Operating expenses trends",
            chartConfig: {
              chartType: "line",
              chartColor: "#EF4444",
              showLegend: true,
              showGrid: true,
              showSummary: true,
            },
          } as ExpensesChartBlock;

        case "glAccountChart":
          return {
            ...baseBlock,
            title: "GL Account Chart",
            description: "Compare GL account groups and trends over time",
            chartConfig: {
              chartType: "line",
              chartColor: "#f59e0b", // Amber theme for GL Account Chart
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

        case "glAccountComparison":
          return {
            ...baseBlock,
            title: "GL Account Comparison",
            comparisonMode: "previous",
            accounts: [],
            showValues: true,
            showPercentages: true,
            sortBy: "value",
            sortOrder: "desc",
            showGrid: true,
          } as GLAccountComparisonBlock;

        case "profitabilityGraph":
          return {
            ...baseBlock,
            title: "Profitability Graph",
            description: "Revenue vs costs analysis",
          } as ProfitabilityGraphBlock;

        case "revenueAnalysis":
          return {
            ...baseBlock,
            title: "Revenue Analysis",
            description:
              "Revenue analysis with KPIs, charts, and account breakdown",
            chartTitle: "Last 6 months vs Budget",
            listTitle: "Revenue Mix - Top 10 Accounts",
            maxListItems: 10,
            monthsToShow: 6,
          } as RevenueAnalysisBlock;

        case "kpiProfitabilityChart":
          return {
            ...baseBlock,
            title: "KPI Profitability Chart",
            description: "Profitability metrics chart visualization",
            chartConfig: {
              chartType: "line",
              chartColor: "#22c55e",
              showLegend: true,
              showGrid: true,
              metricsToShow: [
                "revenue",
                "grossProfit",
                "operatingProfit",
                "grossProfitMargin",
                "operatingProfitMargin",
              ],
            },
          } as KPIProfitabilityChartBlock;

        case "kpiProfitabilityTable":
          return {
            ...baseBlock,
            title: "KPI Profitability Table",
            description: "Profitability KPI cards and data table",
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
            },
          } as KPIProfitabilityTableBlock;

        case "kpiLiquidityChart":
          return {
            ...baseBlock,
            title: "KPI Liquidity Chart",
            description: "Liquidity metrics chart visualization",
            chartConfig: {
              chartType: "line",
              chartColor: "#3b82f6",
              showLegend: true,
              showGrid: true,
              metricsToShow: [
                "currentRatio",
                "quickRatio",
                "cashRatio",
                "workingCapital",
              ],
            },
          } as KPILiquidityChartBlock;

        case "kpiLiquidityTable":
          return {
            ...baseBlock,
            title: "KPI Liquidity Table",
            description: "Liquidity KPI cards and data table",
            tableConfig: {
              showSummary: true,
              showTable: true,
              metricsToShow: [
                "currentRatio",
                "quickRatio",
                "cashRatio",
                "workingCapital",
              ],
            },
          } as KPILiquidityTableBlock;

        case "kpiEfficiencyChart":
          return {
            ...baseBlock,
            title: "KPI Efficiency Chart",
            description: "Efficiency metrics chart visualization",
            chartConfig: {
              chartType: "line",
              chartColor: "#f59e0b",
              showLegend: true,
              showGrid: true,
              metricsToShow: [
                "assetTurnover",
                "inventoryTurnover",
                "receivablesTurnover",
                "payablesTurnover",
              ],
            },
          } as KPIEfficiencyChartBlock;

        case "kpiEfficiencyTable":
          return {
            ...baseBlock,
            title: "KPI Efficiency Table",
            description: "Efficiency KPI cards and data table",
            tableConfig: {
              showSummary: true,
              showTable: true,
              metricsToShow: [
                "assetTurnover",
                "inventoryTurnover",
                "receivablesTurnover",
                "payablesTurnover",
              ],
            },
          } as KPIEfficiencyTableBlock;

        case "goalAchievement":
          return {
            ...baseBlock,
            title: "Goal Achievement",
            description: "Profitability metrics goal tracking chart",
            chartConfig: {
              chartType: "line",
              chartColor: "#10b981",
              showLegend: true,
              showGrid: true,
              metricsToShow: [
                "grossProfitMargin",
                "operatingProfitMargin",
                "netIncomeMargin",
              ],
              metricsConfig: {
                grossProfitMargin: { chartType: "line", color: "#10b981" },
                operatingProfitMargin: { chartType: "line", color: "#3b82f6" },
                netIncomeMargin: { chartType: "line", color: "#8b5cf6" },
              },
            },
          } as KPIProfitabilityChartBlock;

        case "kpiScorecard":
          return {
            ...baseBlock,
            title: "KPI Scorecard",
            description: "Performance metrics scorecard table",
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
            },
          } as KPIProfitabilityTableBlock;

        case "footer":
          return {
            ...baseBlock,
            companyText: "Your Company Name",
            copyrightText: `© ${new Date().getFullYear()} All rights reserved.`,
          } as FooterBlock;

        case "columnWrapper":
          return {
            ...baseBlock,
            columns: [[], []],
            columnCount: 2,
          } as ColumnWrapper;

        case "pageBreak":
          return {
            ...baseBlock,
            label: "Page Break",
          } as PageBreakBlock;

        case "banner":
          return {
            ...baseBlock,
            text: "Banner Text",
            backgroundColor: "#3B82F6",
            textColor: "#FFFFFF",
            alignment: "center",
          } as BannerBlock;

        case "media":
          return {
            ...baseBlock,
            mediaType: "image",
            title: "Media Block",
            caption: "Add your media here",
            url: "",
            alt: "Media content",
          } as MediaBlock;

        case "gridMedia":
          return {
            ...baseBlock,
            title: "Media Grid",
            description: "Multiple images in a grid",
            mediaItems: [],
          } as GridMediaBlock;

        case "glRevenueVsExpensesChart":
          return {
            ...baseBlock,
            title: "Revenue vs Expenses Analysis",
            description: "Compare revenue and expense trends over time",
            chartConfig: {
              chartType: "line",
              chartColor: "#10b981", // Emerald theme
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
                  color: "#10b981", // Emerald for revenue
                  category: "incomeStatement",
                  enabled: true,
                },
                opex: {
                  chartType: "line",
                  color: "#ef4444", // Red for expenses
                  category: "incomeStatement",
                  enabled: true,
                },
              },
            },
          } as any; // Will need proper type definition

        case "glExpensesAnalysis":
          return {
            ...baseBlock,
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
          } as any; // Will need proper type definition

        default:
          return baseBlock;
      }
    };

    const createBlockWithGridLayout = (
      blockType: string,
      partialBlock: Partial<Block> = {},
      metricType?: string
    ): Block => {
      const width = getBlockDefaultWidth(blockType);
      const height = getBlockDefaultHeight(blockType);

      const position = findOptimalPosition(width, height, blocks);
      const baseBlock: Block = {
        id: generateId(),
        type: blockType,
        position: blocks.length,

        x: position.x,
        y: position.y,
        w: width,
        h: height,
        static: false, // Allow dragging and resizing immediately
        ...partialBlock,
      } as Block;

      switch (blockType) {
        case "text":
          return {
            ...baseBlock,
            content: "",
            style: "paragraph",
          } as TextBlock;

        case "metrics":
          const metricsBlock: MetricsBlock = {
            ...baseBlock,
            type: "metrics",
            title: "Metrics Cards",
            description: "Display key financial metrics",
            layout: "grid",
            cardsPerRow: 4,
            cardSize: "medium",
            availableCards: [
              {
                id: "revenue",
                type: "revenue",
                label: "Q4 Revenue",
                value: "$0K",
                icon: "DollarSign",
                color: "#10B981",
                isVisible: true,
                rowIndex: 0,
                columnIndex: 0,
              },
              {
                id: "profitMargin",
                type: "profitMargin",
                label: "Profit Margin",
                value: "0%",
                icon: "TrendingUp",
                color: "#3B82F6",
                isVisible: true,
                rowIndex: 0,
                columnIndex: 1,
              },
              {
                id: "yoyGrowth",
                type: "yoyGrowth",
                label: "YoY Growth",
                value: "0%",
                icon: "ArrowUp",
                color: "#8B5CF6",
                isVisible: true,
                rowIndex: 0,
                columnIndex: 2,
              },
              {
                id: "roi",
                type: "roi",
                label: "ROI",
                value: "0%",
                icon: "Target",
                color: "#F59E0B",
                isVisible: true,
                rowIndex: 0,
                columnIndex: 3,
              },
            ],
            metrics: {
              q4Revenue: "$0K",
              profitMargin: "0%",
              yoyGrowth: "0%",
              roi: "0%",
            },
          };
          return metricsBlock;

        case "executiveSummary":
          return {
            ...baseBlock,
            title: "Executive Summary",
            description: "Key highlights and performance overview",
            content: "",
            items: [],
          } as ExecutiveSummaryBlock;

        case "kpiResults":
          return {
            ...baseBlock,
            title: "KPI Results",
            description:
              "Key performance indicators with trends and sparklines",
            items: [],
            kpiConfig: {
              showSummary: true,
              showSparklines: true,
              showDeltas: true,
              metricsToShow: [
                "total-revenue",
                "revenue-growth",
                "gross-margin",
                "npatm",
              ],
              dateRange: { startMonth: "", endMonth: "" },
            },
          } as KpiResultsBlock;

        case "incomeStatement":
          return {
            ...baseBlock,
            title: "Income Statement",
            description: "Income statement table",
            tableData: [],
          } as IncomeStatementBlock;

        case "balanceSheet":
          // CRITICAL: Set comparisonPeriodKey to "last-month" if metricType is "lastMonth"
          // This enables the "This month vs Last month" comparison view with 4 columns:
          // Current Period, Previous Period, Variance ($), Variance (%)
          const comparisonKey = metricType === "lastMonth" ? "last-month" : undefined;
          console.log("🔍🔍🔍 BlockEditor createBlockWithGridLayoutFromBlocks: balanceSheet case", {
            metricType,
            comparisonKey,
            metricTypeIsLastMonth: metricType === "lastMonth",
            willSetComparison: !!comparisonKey,
            metricTypeType: typeof metricType,
            metricTypeValue: String(metricType || "UNDEFINED")
          });
          const balanceSheetBlock: BalanceSheetBlock = {
            ...baseBlock,
            title: "Balance Sheet",
            description: "Balance sheet table",
            tableData: [],
            // Set comparisonPeriodKey to "last-month" if metricType is "lastMonth"
            // This will trigger the comparison columns in BalanceSheetSection
            comparisonPeriodKey: comparisonKey,
          } as BalanceSheetBlock;
          console.log("🔍🔍🔍 BlockEditor createBlockWithGridLayoutFromBlocks: Created balanceSheet block", {
            blockId: balanceSheetBlock.id,
            metricType,
            comparisonPeriodKey: balanceSheetBlock.comparisonPeriodKey,
            hasComparisonPeriodKey: !!balanceSheetBlock.comparisonPeriodKey,
            fullBlock: balanceSheetBlock
          });
          if (!comparisonKey && metricType !== "lastMonth") {
            console.warn("⚠️⚠️⚠️ BlockEditor: Balance Sheet block created WITHOUT comparisonPeriodKey. metricType was:", metricType);
          }
          return balanceSheetBlock;

        case "cashFlow":
          return {
            ...baseBlock,
            title: "Cash Flow",
            description: "Cash flow table",
            tableData: [],
            cashFlowData: {},
          } as CashFlowBlock;

        case "futureOutlook":
          return {
            ...baseBlock,
            title: "Future Outlook",
            description: "Future outlook and projections",
            content: "",
          } as FutureOutlookBlock;

        case "individualMetric":
          return {
            ...baseBlock,
            metricType: "revenue",
            title: "Revenue",
            description: "Total revenue metric",
            category: "profitability",
          } as IndividualMetricBlock;

        case "groupedMetrics":
          return {
            ...baseBlock,
            title: "Grouped Metrics",
            description: "Multiple metrics in a grid",
            metricsToShow: ["total-revenue", "gross-profit"],
            layout: "grid",
          } as GroupedMetricsBlock;

        case "financialAnalysis":
          return {
            ...baseBlock,
            title: "Financial Analysis",
            description: "Revenue and expense analysis",
            layout: "grid",
            items: [],
          } as FinancialAnalysisBlock;

        case "quarterlyTable":
          return {
            ...baseBlock,
            title: "Quarterly Performance",
            description: "Quarterly financial data table",
            headers: {},
            data: [],
          } as QuarterlyTableBlock;

        case "revenueChart":
          return {
            ...baseBlock,
            title: "Revenue Chart",
            description: "Visual revenue growth trends",
            chartConfig: {
              chartType: "line",
              chartColor: "#10B981",
              showLegend: true,
              showGrid: true,
              showSummary: true,
            },
          } as RevenueChartBlock;

        case "cogsChart":
          return {
            ...baseBlock,
            title: "COGS Chart",
            description: "Cost of goods sold trends",
            chartConfig: {
              chartType: "bar",
              chartColor: "#F59E0B",
              showLegend: true,
              showGrid: true,
              showSummary: true,
            },
          } as COGSChartBlock;

        case "expensesChart":
          return {
            ...baseBlock,
            title: "Expenses Chart",
            description: "Operating expenses trends",
            chartConfig: {
              chartType: "line",
              chartColor: "#EF4444",
              showLegend: true,
              showGrid: true,
              showSummary: true,
            },
          } as ExpensesChartBlock;

        case "glAccountChart":
          return {
            ...baseBlock,
            title: "GL Account Chart",
            description: "Compare GL account groups and trends over time",
            chartConfig: {
              chartType: "line",
              chartColor: "#f59e0b", // Amber theme for GL Account Chart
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

        case "glAccountComparison":
          return {
            ...baseBlock,
            title: "GL Account Comparison",
            comparisonMode: "previous",
            accounts: [],
            showValues: true,
            showPercentages: true,
            sortBy: "value",
            sortOrder: "desc",
            showGrid: true,
          } as GLAccountComparisonBlock;

        case "profitabilityGraph":
          return {
            ...baseBlock,
            title: "Profitability Graph",
            description: "Revenue vs costs analysis",
          } as ProfitabilityGraphBlock;

        case "revenueAnalysis":
          return {
            ...baseBlock,
            title: "Revenue Analysis",
            description:
              "Revenue analysis with KPIs, charts, and account breakdown",
            chartTitle: "Last 6 months vs Budget",
            listTitle: "Revenue Mix - Top 10 Accounts",
            maxListItems: 10,
            monthsToShow: 6,
          } as RevenueAnalysisBlock;

        case "kpiProfitabilityChart":
          return {
            ...baseBlock,
            title: "KPI Profitability Chart",
            description: "Profitability metrics chart visualization",
            chartConfig: {
              chartType: "line",
              chartColor: "#22c55e",
              showLegend: true,
              showGrid: true,
              metricsToShow: [
                "revenue",
                "grossProfit",
                "operatingProfit",
                "grossProfitMargin",
                "operatingProfitMargin",
              ],
            },
          } as KPIProfitabilityChartBlock;

        case "kpiProfitabilityTable":
          return {
            ...baseBlock,
            title: "KPI Profitability Table",
            description: "Profitability KPI cards and data table",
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
            },
          } as KPIProfitabilityTableBlock;

        case "kpiLiquidityChart":
          return {
            ...baseBlock,
            title: "KPI Liquidity Chart",
            description: "Liquidity metrics chart visualization",
            chartConfig: {
              chartType: "line",
              chartColor: "#3b82f6",
              showLegend: true,
              showGrid: true,
              metricsToShow: [
                "currentRatio",
                "quickRatio",
                "cashRatio",
                "workingCapital",
              ],
            },
          } as KPILiquidityChartBlock;

        case "kpiLiquidityTable":
          return {
            ...baseBlock,
            title: "KPI Liquidity Table",
            description: "Liquidity KPI cards and data table",
            tableConfig: {
              showSummary: true,
              showTable: true,
              metricsToShow: [
                "currentRatio",
                "quickRatio",
                "cashRatio",
                "workingCapital",
              ],
            },
          } as KPILiquidityTableBlock;

        case "kpiEfficiencyChart":
          return {
            ...baseBlock,
            title: "KPI Efficiency Chart",
            description: "Efficiency metrics chart visualization",
            chartConfig: {
              chartType: "line",
              chartColor: "#f59e0b",
              showLegend: true,
              showGrid: true,
              metricsToShow: [
                "assetTurnover",
                "inventoryTurnover",
                "receivablesTurnover",
                "payablesTurnover",
              ],
            },
          } as KPIEfficiencyChartBlock;

        case "kpiEfficiencyTable":
          return {
            ...baseBlock,
            title: "KPI Efficiency Table",
            description: "Efficiency KPI cards and data table",
            tableConfig: {
              showSummary: true,
              showTable: true,
              metricsToShow: [
                "assetTurnover",
                "inventoryTurnover",
                "receivablesTurnover",
                "payablesTurnover",
              ],
            },
          } as KPIEfficiencyTableBlock;

        case "goalAchievement":
          return {
            ...baseBlock,
            title: "Goal Achievement",
            description: "Profitability metrics goal tracking chart",
            chartConfig: {
              chartType: "line",
              chartColor: "#10b981",
              showLegend: true,
              showGrid: true,
              metricsToShow: [
                "grossProfitMargin",
                "operatingProfitMargin",
                "netIncomeMargin",
              ],
              metricsConfig: {
                grossProfitMargin: { chartType: "line", color: "#10b981" },
                operatingProfitMargin: { chartType: "line", color: "#3b82f6" },
                netIncomeMargin: { chartType: "line", color: "#8b5cf6" },
              },
            },
          } as KPIProfitabilityChartBlock;

        case "kpiScorecard":
          return {
            ...baseBlock,
            title: "KPI Scorecard",
            description: "Performance metrics scorecard table",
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
            },
          } as KPIProfitabilityTableBlock;

        case "footer":
          return {
            ...baseBlock,
            companyText: "Your Company Name",
            copyrightText: `© ${new Date().getFullYear()} All rights reserved.`,
          } as FooterBlock;

        case "columnWrapper":
          return {
            ...baseBlock,
            columns: [[], []],
            columnCount: 2,
          } as ColumnWrapper;

        case "pageBreak":
          return {
            ...baseBlock,
            label: "Page Break",
          } as PageBreakBlock;

        case "banner":
          return {
            ...baseBlock,
            text: "Banner Text",
            backgroundColor: "#3B82F6",
            textColor: "#FFFFFF",
            alignment: "center",
          } as BannerBlock;

        case "media":
          return {
            ...baseBlock,
            mediaType: "image",
            title: "Media Block",
            caption: "Add your media here",
            url: "",
            alt: "Media content",
          } as MediaBlock;

        case "gridMedia":
          return {
            ...baseBlock,
            title: "Media Grid",
            description: "Multiple images in a grid",
            mediaItems: [],
          } as GridMediaBlock;

        case "glRevenueVsExpensesChart":
          return {
            ...baseBlock,
            title: "Revenue vs Expenses Analysis",
            description: "Compare revenue and expense trends over time",
            chartConfig: {
              chartType: "line",
              chartColor: "#10b981", // Emerald theme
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
                  color: "#10b981", // Emerald for revenue
                  category: "incomeStatement",
                  enabled: true,
                },
                opex: {
                  chartType: "line",
                  color: "#ef4444", // Red for expenses
                  category: "incomeStatement",
                  enabled: true,
                },
              },
            },
          } as any; // Will need proper type definition

        case "glExpensesAnalysis":
          return {
            ...baseBlock,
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
          } as any; // Will need proper type definition

        default:
          return baseBlock;
      }
    };

    const handleSelectBlock = (blockType: string, metricType?: string) => {
      console.log("🔍🔍🔍 BlockEditor handleSelectBlock CALLED: blockType:", blockType, "metricType:", metricType, "metricType type:", typeof metricType);
      console.log("🔍🔍🔍 BlockEditor handleSelectBlock: onChangeFn exists:", !!onChangeFn, "blocks.length:", blocks.length);
      
      // CRITICAL: Log when cashFlow is being created
      if (blockType === "cashFlow") {
        console.log("💰💰💰 CASH FLOW BLOCK CREATION REQUESTED - blockType:", blockType, "onChangeFn:", !!onChangeFn);
      }
      
      // CRITICAL FIX: If metricType is missing but blockType is balanceSheet and we're creating from "This month vs Last month",
      // we need to ensure comparisonPeriodKey is set. However, we can't infer this here, so we rely on metricType being passed correctly.
      // The issue is that metricType is undefined, which means it's not being passed from FinanceReportView.handleAddBlock
      // Use functional update if available (like dashboard), otherwise use direct approach
      if (onChangeFn) {
        onChangeFn((prevBlocks) => {
          const newBlock = createBlockWithGridLayoutFromBlocks(
            blockType,
            prevBlocks,
            {}, // partialBlock - empty object
            metricType // metricType as fourth parameter
          );
          console.log("🔍🔍🔍 BlockEditor: New block created in handleSelectBlock:", {
            blockId: newBlock.id,
            blockType: newBlock.type,
            metricType: metricType,
            comparisonPeriodKey: (newBlock as any).comparisonPeriodKey,
            hasComparisonPeriodKey: !!(newBlock as any).comparisonPeriodKey,
            prevBlocksCount: prevBlocks.length
          });
          
          // CRITICAL: Log when cashFlow block is created
          if (newBlock.type === "cashFlow") {
            console.log("💰💰💰 CASH FLOW BLOCK CREATED SUCCESSFULLY:", {
              blockId: newBlock.id,
              blockType: newBlock.type,
              title: (newBlock as any).title,
              totalBlocksAfter: prevBlocks.length + 1
            });
          }
          autoHeightEnabled.current.set(newBlock.id, false);

          const updatedBlocks = [...prevBlocks, newBlock];
          console.log("🔍🔍🔍 BlockEditor: Updated blocks array:", {
            totalBlocks: updatedBlocks.length,
            newBlockId: newBlock.id,
            newBlockComparisonPeriodKey: (updatedBlocks.find(b => b.id === newBlock.id) as any)?.comparisonPeriodKey
          });
          setTimeout(() => {
            autoHeightEnabled.current.set(newBlock.id, true);
            if (onChangeFn) {
              // Update storedLayouts FIRST to lock position
              setStoredLayouts((prev) => {
                const updated = { ...prev };
                Object.keys(updated).forEach((breakpoint) => {
                  if (updated[breakpoint]) {
                    updated[breakpoint] = updated[breakpoint].map((item) =>
                      item.i === newBlock.id ? { ...item, static: false } : item
                    );
                  }
                });
                return updated;
              });
              // Then update block state after small delay
              // IMPORTANT: Preserve all block properties including comparisonPeriodKey
              setTimeout(() => {
                onChangeFn((prevBlocks) => {
                  const updated = prevBlocks.map((b) => {
                    if (b.id === newBlock.id) {
                      // Preserve all properties from newBlock, only update static
                      return { ...newBlock, static: false };
                    }
                    return b;
                  });
                  console.log("🔍 BlockEditor: Preserving block properties after static update, comparisonPeriodKey:", updated.find(b => b.id === newBlock.id)?.comparisonPeriodKey);
                  return updated;
                });
              }, 50);
            }
          }, 1000);

          return updatedBlocks;
        });
      } else {
        const newBlock = createBlockWithGridLayout(blockType, {}, metricType);
        console.log("🔍 BlockEditor: New block created (non-functional):", newBlock.id, "type:", newBlock.type, "comparisonPeriodKey:", (newBlock as any).comparisonPeriodKey);

        autoHeightEnabled.current.set(newBlock.id, false);
        // Dashboard's approach: Single state update, let React Grid Layout handle the rest
        const updatedBlocks = [...blocks, newBlock];
        onChange(updatedBlocks);
        setTimeout(() => {
          autoHeightEnabled.current.set(newBlock.id, true);
          // Update storedLayouts FIRST to lock position
          setStoredLayouts((prev) => {
            const updated = { ...prev };
            Object.keys(updated).forEach((breakpoint) => {
              if (updated[breakpoint]) {
                updated[breakpoint] = updated[breakpoint].map((item) =>
                  item.i === newBlock.id ? { ...item, static: false } : item
                );
              }
            });
            return updated;
          });
          // Then update block state after small delay
          setTimeout(() => {
            const updatedBlocks = blocks.map((b) =>
              b.id === newBlock.id ? { ...b, static: false } : b
            );
            onChange(updatedBlocks);
          }, 50);
        }, 1000);
      }
      setShowBlockSelector(false);
    };

    // Handle block update
    const handleBlockUpdate = (updatedBlock: Block) => {
      console.log("[BlockEditor] handleBlockUpdate called:", updatedBlock.id, {
        financialsTitle: (updatedBlock as any).financialsTitle,
        hideDefaultTitles: (updatedBlock as any).hideDefaultTitles,
        aggregationMode: (updatedBlock as any).aggregationMode,
        selectedColor: (updatedBlock as any).selectedColor,
        comparisonPeriodKey: (updatedBlock as any).comparisonPeriodKey,
        fullBlock: updatedBlock
      });
      
      // IMPORTANT: Preserve comparisonPeriodKey for balanceSheet blocks
      if (updatedBlock.type === "balanceSheet") {
        const oldBlock = blocks.find(b => b.id === updatedBlock.id);
        if (oldBlock && (oldBlock as any).comparisonPeriodKey && !(updatedBlock as any).comparisonPeriodKey) {
          console.log("⚠️ BlockEditor: Preserving comparisonPeriodKey from old block:", (oldBlock as any).comparisonPeriodKey);
          (updatedBlock as any).comparisonPeriodKey = (oldBlock as any).comparisonPeriodKey;
        }
      }
      
      // If aggregationMode changed on a financial statement block, sync it to all three
      const isFinancialStatementBlock = 
        updatedBlock.type === "incomeStatement" || 
        updatedBlock.type === "balanceSheet" || 
        updatedBlock.type === "cashFlow";
      
      const newAggregationMode = (updatedBlock as any).aggregationMode;
      const oldBlock = blocks.find(b => b.id === updatedBlock.id);
      const aggregationModeChanged = isFinancialStatementBlock && 
        oldBlock && 
        (oldBlock as any).aggregationMode !== newAggregationMode;
      
      // Create a new blocks array with the updated block
      let updatedBlocks = blocks.map((block) => {
        if (block.id === updatedBlock.id) {
          // Create a completely new object to ensure React detects the change
          return { ...updatedBlock };
        }
        // If aggregationMode changed, sync it to all financial statement blocks
        if (aggregationModeChanged && 
            (block.type === "incomeStatement" || 
             block.type === "balanceSheet" || 
             block.type === "cashFlow")) {
          return { ...block, aggregationMode: newAggregationMode };
        }
        return block;
      });
      
      console.log("[BlockEditor] Updated blocks array, calling onChange with", updatedBlocks.length, "blocks");
      if (aggregationModeChanged) {
        console.log("[BlockEditor] Synced aggregationMode to all financial statement blocks:", newAggregationMode);
      }
      
      // Log the selectedColor for the updated block
      const updatedBlockWithColor = updatedBlocks.find(b => b.id === updatedBlock.id);
      if (updatedBlockWithColor && (updatedBlockWithColor as any).selectedColor) {
        console.log("🎨 [BlockEditor] Block updated with selectedColor:", (updatedBlockWithColor as any).selectedColor, "for block:", updatedBlock.id);
      }
      
      onChange(updatedBlocks);
    };

    // Handle block deletion
    const handleBlockDelete = (blockId: string) => {
      const filteredBlocks = blocks.filter((block) => block.id !== blockId);
      onChange(filteredBlocks);
    };

    // Function to validate and constrain element dimensions (from board.tsx)
    const validateElementDimensions = (block: Block): Block => {
      const blockOption = blockOptions.find((opt) => opt.type === block.type);
      if (!blockOption) return block;

      // Apply blockOptions constraints
      const constrainedWidth = Math.max(
        blockOption.minWidth,
        Math.min(blockOption.maxWidth, block.w || blockOption.defaultWidth)
      );
      const constrainedHeight = Math.max(
        blockOption.minHeight,
        Math.min(blockOption.maxHeight, block.h || blockOption.defaultHeight)
      );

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
    };

    // Function to reset all elements to their new default dimensions from blockOptions
    const resetAllBlocksToDefaults = () => {
      const updatedBlocks = blocks.map((block) => {
        const blockOption = blockOptions.find((opt) => opt.type === block.type);
        if (!blockOption) return block;

        return {
          ...block,
          w: blockOption.defaultWidth,
          h: blockOption.defaultHeight,
        };
      });
      onChange(updatedBlocks);
    };

    // Quick resize handlers for standard grid units (1x1, 2x2, 3x3, 4x4)

    // Handle edit sidebar
    const handleEditSidebarChange = (blockId: string, isOpen: boolean) => {
      setOpenEditSidebar(isOpen ? blockId : null);
    };

    // Handle column config drawer
    const handleColumnConfigDrawerChange = (
      blockId: string,
      isOpen: boolean
    ) => {
      setOpenColumnConfigDrawer(isOpen ? blockId : null);
    };

    // Handle metrics settings drawer
    const handleMetricsSettingsDrawerChange = (
      blockId: string,
      isOpen: boolean
    ) => {
      setOpenMetricsSettingsDrawer(isOpen ? blockId : null);
    };

    // Function to render column config drawer
    const renderColumnConfigDrawer = () => {
      if (!openColumnConfigDrawer) return null;

      const block = blocks.find((b) => b.id === openColumnConfigDrawer);
      if (
        !block ||
        (block.type !== "incomeStatement" && block.type !== "balanceSheet")
      )
        return null;

      // Log block state for debugging
      console.log("[BlockEditor] renderColumnConfigDrawer - block:", {
        id: block.id,
        financialsTitle: (block as any).financialsTitle,
        hideDefaultTitles: (block as any).hideDefaultTitles,
      });

      return createPortal(
        <>
          {/* Backdrop Overlay - Only render when drawer is open */}
          <div
            className="fixed inset-0 bg-black/20 z-[60]"
            onClick={() => {
              handleColumnConfigDrawerChange(block.id, false);
            }}
          />
          {/* Right Drawer - Full height of the page */}
          <div
            className="fixed top-0 right-0 h-full w-[400px] shadow-2xl z-[70] flex flex-col border-l border-gray-100 bg-white"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            <ReportColumnConfigDrawer
              key={`drawer-${block.id}-${(block as any).financialsTitle || ''}-${(block as any).hideDefaultTitles || false}-${(block as any).selectedColor || ''}`}
              tableType={
                block.type === "incomeStatement"
                  ? "incomeStatement"
                  : "balanceSheet"
              }
              className="w-full h-full"
              forceOpen={true}
              onApply={() => {
                // Immediately close the wrapper to prevent white space
                handleColumnConfigDrawerChange(block.id, false);
              }}
              block={block}
              onBlockUpdate={(updated) => {
                console.log("[BlockEditor] onBlockUpdate from drawer:", updated);
                handleBlockUpdate(updated);
              }}
              selectedPeriod={selectedPeriod}
              selectedFinancialStatement={selectedFinancialStatement}
              onFinancialStatementChange={onFinancialStatementChange}
            />
          </div>
        </>,
        document.body
      );
    };

    // Function to render metrics settings drawer
    const renderMetricsSettingsDrawer = () => {
      if (!openMetricsSettingsDrawer) return null;

      const block = blocks.find((b) => b.id === openMetricsSettingsDrawer);
      if (!block || block.type !== "metrics") return null;

      return createPortal(
        <>
          {/* Backdrop overlay */}
          <div
            className="fixed inset-0 bg-black bg-opacity-25 z-40"
            onClick={() => handleMetricsSettingsDrawerChange(block.id, false)}
          />

          {/* Right Drawer - Full height of the page */}
          <div
            className="fixed top-0 right-0 h-full w-[400px] bg-card shadow-2xl z-50 flex flex-col border-l border-gray-100"
            onMouseDown={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="text-base font-semibold text-foreground">
                Metrics Settings
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  handleMetricsSettingsDrawerChange(block.id, false)
                }
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              <MetricsSettingsDrawer
                block={block as MetricsBlock}
                onUpdate={(updated) => handleBlockUpdate(updated)}
                onClose={() =>
                  handleMetricsSettingsDrawerChange(block.id, false)
                }
              />
            </div>
          </div>
        </>,
        document.body
      );
    };

    // Render Top Accounts edit drawer using the same portal pattern
    const renderTopAccountsEditDrawer = () => {
      if (!openEditSidebar) return null;
      const block = blocks.find((b) => b.id === openEditSidebar);
      if (!block) return null;
      if (
        block.type !== "topRevenueAccounts" &&
        block.type !== "topExpenseAccounts"
      )
        return null;

      const current = block as any;

      return createPortal(
        <TopAccountsEditDrawer
          isOpen={true}
          blockType={block.type as "topRevenueAccounts" | "topExpenseAccounts"}
          onClose={() => handleEditSidebarChange(block.id, false)}
          value={{
            periodKey: current.periodKey,
            comparisonEnabled: !!current.comparisonPeriodKey,
            comparisonPeriodKey: current.comparisonPeriodKey || null,
            listMode: current.listMode || "top", // For backward compatibility
            dimensionType: current.dimensionType || "accounts",
            chartTitle: current.chartTitle,
            aggregationMode: current.aggregationMode || "month",
            breakdownColor: current.breakdownColor,
            accountClassification: current.accountClassification,
            classificationColor: current.classificationColor,
            sortBy: current.sortBy || "value",
            displayDirection:
              current.displayDirection || current.listMode || "top",
            maxItems: current.maxItems || 10,
          }}
          onApply={(next) =>
            handleBlockUpdate({
              ...(block as any),
              periodKey: next.periodKey ?? current.periodKey,
              comparisonPeriodKey: next.comparisonPeriodKey || null,
              listMode:
                next.displayDirection ||
                next.listMode ||
                current.listMode ||
                "top", // Keep for backward compatibility
              dimensionType:
                next.dimensionType || current.dimensionType || "accounts",
              chartTitle: next.chartTitle,
              aggregationMode: next.aggregationMode || "month",
              breakdownColor: next.breakdownColor,
              accountClassification: next.accountClassification,
              classificationColor: next.classificationColor,
              sortBy: next.sortBy || "value",
              displayDirection: next.displayDirection || next.listMode || "top",
              maxItems: next.maxItems || 10,
            } as any)
          }
        />,
        document.body
      );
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

        case "kpiResults":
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
              isSelected={false}
              onSelect={() => {}}
              renderChildBlock={(childBlock, columnIndex) =>
                renderBlockContent(childBlock)
              }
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
              onDelete={handleBlockDelete}
              isSelected={false}
              onSelect={() => {}}
            />
          );

        case "incomeStatement":
          return (
            <IncomeStatementBlockComponent
              loggedIn={loggedIn}
              key={`income-${block.id}-${(block as IncomeStatementBlock).selectedColor || ''}`}
              block={block as IncomeStatementBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              {...commonProps}
            />
          );

        case "balanceSheet":
          return (
            <BalanceSheetBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={`balance-${block.id}-${(block as BalanceSheetBlock).selectedColor || ''}`}
              block={block as BalanceSheetBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              {...commonProps}
            />
          );

        case "cashFlow":
          return (
            <CashFlowBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={`cashflow-${block.id}-${(block as CashFlowBlock).selectedColor || ''}`}
              block={block as CashFlowBlock}
              onUpdate={handleBlockUpdate}
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              {...commonProps}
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
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              {...commonProps}
            />
          );

        case "financialAnalysis":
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
              onEditSidebarChange={(isOpen) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );

        case "cogsChart":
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
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );

        case "expensesChart":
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
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );

        case "glAccountChart":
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
              onEditSidebarChange={(isOpen) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );

        case "glAccountComparison":
          return (
            <GLAccountComparisonBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as GLAccountComparisonBlock}
              onUpdate={(updatedBlock) =>
                handleBlockUpdate(updatedBlock as Block)
              }
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );

        case "profitabilityGraph":
          return (
            <ProfitabilityGraphBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as ProfitabilityGraphBlock}
              onUpdate={(updatedBlock) =>
                handleBlockUpdate(updatedBlock as Block)
              }
              selectedPeriod={selectedPeriod}
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );

        case "revenueAnalysis":
          return (
            <RevenueAnalysisBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as RevenueAnalysisBlock}
              onUpdate={(updatedBlock) =>
                handleBlockUpdate(updatedBlock as Block)
              }
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );

        case "kpiProfitabilityChart":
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
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );

        case "kpiProfitabilityTable":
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
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );

        case "kpiLiquidityChart":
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
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );

        case "kpiLiquidityTable":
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
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );

        case "kpiEfficiencyChart":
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
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );

        case "kpiEfficiencyTable":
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
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );

        case "goalAchievement":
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
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );

        case "kpiScorecard":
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
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );

        case "individualMetric":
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

        case "groupedMetrics":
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

        case "glRevenueVsExpensesChart":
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
              onEditSidebarChange={(isOpen) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );

        case "glExpensesAnalysis":
          return (
            <GLAccountComparisonBlockComponent
              permissions={permissions}
              loggedIn={loggedIn}
              key={block.id}
              block={block as GLAccountComparisonBlock}
              onUpdate={(updatedBlock) =>
                handleBlockUpdate(updatedBlock as Block)
              }
              reportData={reportData}
              onContentChange={onContentChange}
              financialData={financialData}
              selectedPeriod={selectedPeriod}
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              {...commonProps}
            />
          );

        case "topRevenueAccounts": {
          return (
            <TopAccountsBlockComponent
              type="revenue"
              block={block}
              financialData={contextFinancialData as any}
              title={
                (block as any).chartTitle ||
                (block as any).title ||
                "Top 10 Revenue Accounts"
              }
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              onUpdate={(updated) => handleBlockUpdate(updated as Block)}
            />
          );
        }

        case "topExpenseAccounts": {
          return (
            <TopAccountsBlockComponent
              type="expense"
              block={block}
              financialData={contextFinancialData as any}
              title={
                (block as any).chartTitle ||
                (block as any).title ||
                "Top 10 Expense Accounts"
              }
              isEditSidebarOpen={openEditSidebar === block.id}
              onEditSidebarChange={(isOpen) =>
                handleEditSidebarChange(block.id, isOpen)
              }
              onUpdate={(updated) => handleBlockUpdate(updated as Block)}
            />
          );
        }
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
      const updatedBlocks = blocks.filter(
        (block: Block) => block.id !== blockId
      );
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
          left: rect.left + rect.width / 2 - 160,
        });
        setShowBlockSelector(true);
      }
    };

    return (
      <div ref={editorRef} className="block-editor min-h-screen">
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
          {renderTopAccountsEditDrawer()}
          {hasOverlappingBlocks ? (
            <div className="flex items-center justify-center h-96">
              <p className="text-muted-foreground">
                Initializing and validating layout...
              </p>
            </div>
          ) : (
            <ResponsiveGridLayout
              key={gridKey}
              className="layout"
              layouts={
                Object.keys(storedLayouts).length > 0
                  ? {
                      ...storedLayouts,
                      // Merge with current layouts to ensure new blocks get proper defaults
                      lg: [
                        ...layouts.lg.filter(
                          (item) =>
                            !storedLayouts.lg?.find(
                              (stored) => stored.i === item.i
                            )
                        ),
                        ...(storedLayouts.lg || []),
                      ],
                      md: [
                        ...layouts.md.filter(
                          (item) =>
                            !storedLayouts.md?.find(
                              (stored) => stored.i === item.i
                            )
                        ),
                        ...(storedLayouts.md || []),
                      ],
                      sm: [
                        ...layouts.sm.filter(
                          (item) =>
                            !storedLayouts.sm?.find(
                              (stored) => stored.i === item.i
                            )
                        ),
                        ...(storedLayouts.sm || []),
                      ],
                      xs: [
                        ...layouts.xs.filter(
                          (item) =>
                            !storedLayouts.xs?.find(
                              (stored) => stored.i === item.i
                            )
                        ),
                        ...(storedLayouts.xs || []),
                      ],
                      xxs: [
                        ...layouts.xxs.filter(
                          (item) =>
                            !storedLayouts.xxs?.find(
                              (stored) => stored.i === item.i
                            )
                        ),
                        ...(storedLayouts.xxs || []),
                      ],
                    }
                  : layouts
              }
              breakpoints={breakpoints}
              cols={cols}
              rowHeight={rowHeight}
              onLayoutChange={(layout, allLayouts) => {
                // Layout change detected

                // Add updating class to prevent auto-height interference
                const gridElement =
                  document.querySelector(".react-grid-layout");
                if (gridElement) {
                  gridElement.classList.add("updating");
                }

                // Store current layout to preserve manual changes
                currentLayoutRef.current = layout;

                // Temporarily disable auto-height during layout changes to prevent loops
                isAutoHeightUpdating.current = true;

                const sortedLayouts = {
                  ...allLayouts,
                  lg: allLayouts.lg?.sort((a, b) => a.y - b.y) || [],
                  md: allLayouts.md?.sort((a, b) => a.y - b.y) || [],
                  sm: allLayouts.sm?.sort((a, b) => a.y - b.y) || [],
                  xs: allLayouts.xs?.sort((a, b) => a.y - b.y) || [],
                  xxs: allLayouts.xxs?.sort((a, b) => a.y - b.y) || [],
                };
                setStoredLayouts(sortedLayouts);

                // Re-enable auto-height after layout stabilizes
                setTimeout(() => {
                  isAutoHeightUpdating.current = false;
                  if (gridElement) {
                    gridElement.classList.remove("updating");
                  }
                }, 100);
              }}
              // Remove live onResize updates to avoid racing with parent state; update only on stop
              onResizeStart={handleResizeStart}
              onResizeStop={handleResizeStop}
              onDragStart={handleDragStart}
              onDragStop={handleDragStop}
              isDraggable={true}
              isResizable={true}
              resizeHandles={["se", "sw", "ne", "nw", "s", "n", "e", "w"]}
              margin={[16, 16]}
              containerPadding={[0, 0]}
              useCSSTransforms={true}
              preventCollision={false}
              compactType="vertical"
              allowOverlap={false}
              autoSize={true}
              verticalCompact={true}
              maxRows={Infinity}
              onDrop={handleDrop}
              onDropDragOver={handleDropDragOver}
              droppingItem={{
                i: "__dropping-elem__",
                h: 4,
                w: 6,
              }}
              key={`grid-${blocks.length}-${gridKey}`}
            >
              {sortedBlocks.map((block) => (
                <div
                  key={block.id}
                  ref={(el) => {
                    if (el) {
                      blockRefsMap.current.set(block.id, el);
                    } else {
                      blockRefsMap.current.delete(block.id);
                    }
                  }}
                  className="group relative bg-card border-2 border-border rounded-lg shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden"
                  data-element-id={block.id}
                  data-testid={`element-${block.id}`}
                  data-block-id={block.id}
                >
                  {/* Block Controls Header */}
                  <div className="absolute top-2 right-2 z-50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 react-grid-no-drag">
                    <div className="flex items-center space-x-1 bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-lg p-1 shadow-sm border border-border">
                      {/* Feedback Control */}
                      <div className="flex items-center space-x-1 react-grid-no-drag">
                        <div
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            e.nativeEvent.stopImmediatePropagation();
                          }}
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                          }}
                          className="react-grid-no-drag"
                        >
                          <FeedbackButton
                            feedbackType="component"
                            targetId={`${block.type}-${block.id}`}
                            targetName={block.type
                              .replace(/([A-Z])/g, " $1")
                              .replace(/^./, (str) => str.toUpperCase())
                              .replace(" Block", "")}
                            variant="ghost"
                            size="sm"
                            iconOnly={true}
                            className="h-6 w-6 p-0 text-xs hover:bg-blue-50 hover:text-blue-600 transition-colors"
                          />
                        </div>
                      </div>

                      {/* Edit and Delete Controls */}
                      {loggedIn && canEdit && (
                        <div className="flex items-center space-x-1 border-l border-border pl-1">
                          {hasBlockEditCapability(block.type) && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                e.preventDefault();
                                e.nativeEvent.stopImmediatePropagation();
                                handleEditSidebarChange(
                                  block.id,
                                  !openEditSidebar ||
                                    openEditSidebar !== block.id
                                );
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
                          )}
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
                      )}

                      {/* Column Config for Income Statement and Balance Sheet */}
                      {(block.type === "incomeStatement" ||
                        block.type === "balanceSheet") && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            e.nativeEvent.stopImmediatePropagation();
                            handleColumnConfigDrawerChange(
                              block.id,
                              !openColumnConfigDrawer ||
                                openColumnConfigDrawer !== block.id
                            );
                          }}
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                          }}
                          className="h-6 w-6 p-0 text-xs hover:bg-blue-50 hover:text-blue-600 transition-colors"
                          title="Column Configuration"
                        >
                          <Settings className="h-3 w-3" />
                        </Button>
                      )}

                      {/* Settings for Metrics Block */}
                      {block.type === "metrics" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            e.nativeEvent.stopImmediatePropagation();
                            handleMetricsSettingsDrawerChange(
                              block.id,
                              !openMetricsSettingsDrawer ||
                                openMetricsSettingsDrawer !== block.id
                            );
                          }}
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                          }}
                          className="h-6 w-6 p-0 text-xs hover:bg-blue-50 hover:text-blue-600 transition-colors"
                          title="Metrics Settings"
                        >
                          <Settings className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Drag Handle - Hidden since entire component is draggable */}

                  <AutoHeightBlockWrapper
                    block={block}
                    onHeightChange={updateBlockHeight}
                    rowHeight={rowHeight}
                    marginY={16}
                    enabled={true} // Force enable auto-height for all blocks
                    className={`block-content-wrapper w-full relative transition-all duration-300 ease-out p-6 ${
                      [
                        "futureOutlook",
                        "text",
                        "executiveSummary",
                        "banner",
                        "financialAnalysis",
                        "columnWrapper",
                        "footer",
                        "incomeStatement",
                        "balanceSheet",
                        "cashFlow",
                        "kpiResults",
                        "metrics",
                        "individualMetric",
                        "groupedMetrics",
                        "revenueChart",
                        "expensesChart",
                        "cogsChart",
                        "glAccountChart",
                        "kpiProfitabilityChart",
                        "kpiLiquidityChart",
                        "kpiEfficiencyChart",
                        "profitabilityGraph",
                        "quarterlyTable",
                        "kpiLiquidityTable",
                        "kpiProfitabilityTable",
                        "kpiEfficiencyTable",
                        "glAccountComparison",
                      ].includes(block.type)
                        ? "overflow-visible"
                        : "h-full overflow-hidden"
                    }`}
                  >
                    {renderBlockContent(block)}
                  </AutoHeightBlockWrapper>
                </div>
              ))}
            </ResponsiveGridLayout>
          )}
        </div>

        {/* Delete Confirmation Modal */}
        {deleteConfirmation.isOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-card rounded-lg p-6 max-w-md w-full mx-4 shadow-xl border border-border">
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

        {/* Column Config Drawer */}
        {renderColumnConfigDrawer()}

        {/* Metrics Settings Drawer */}
        {renderMetricsSettingsDrawer()}
      </div>
    );
  }
);
BlockEditor.displayName = "BlockEditor";
export default BlockEditor;
