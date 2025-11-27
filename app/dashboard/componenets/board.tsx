"use client";

import React, {
  useState,
  Suspense,
  useCallback,
  useMemo,
  useEffect,
  useRef,
} from "react";
import { useRouter } from "next/navigation";
import { Responsive, WidthProvider } from "react-grid-layout";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Plus,
  Edit3,
  Edit,
  Trash2,
  BarChart3,
  PieChart,
  LineChart,
  Table,
  Filter,
  Share2,
  Copy,
  Check,
  Move,
  Maximize2,
  Target,
  FileText,
  Image as ImageIcon,
  Eye,
  EyeOff,
  Type,
  Calculator,
  FileBarChart,
  Banknote,
  Activity,
  CreditCard,
  Briefcase,
  Crown,
  FileSignature,
  Columns,
  Palette,
  Scissors,
  Folder,
  TrendingUp,
  DollarSign,
  Package,
  Receipt,
  Grid3X3,
  Layout,
  Zap,
  X,
  Lock,
  Globe,
  Mail,
  Loader2,
  AlertCircle,
  Command,
  Users,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useBoardFinanceContext } from "./BoardFinanceContext";
import { useAnalysisFilter } from "../board/contexts/AnalysisFilterContext";
import CommandPalette from "./CommandPalette";
import { createClient } from "@/utils/supabase/client";
import BoardBlockRenderer from "./BoardBlockRenderer";
import { FeedbackButton } from "@/components/ui/feedback-button";
import TableValueSelector from "../board/components/TableValueSelector";
// const BoardBlockRenderer = React.lazy(() => import("./BoardBlockRenderer"));

// Types for board elements with improved positioning
interface BoardElement {
  id: string;
  type: string;
  title: string;
  description?: string;
  width: number; // Grid columns (1-12)
  height: number; // Grid rows (1-6)
  gridPosition: { x: number; y: number }; // Grid coordinates
  data?: any;
  category?: string;
  isVisible?: boolean;
  layout?: "compact" | "comfortable" | "spacious";
  // Size constraints for this specific element
  minWidth?: number;
  maxWidth?: number;
  minHeight?: number;
  maxHeight?: number;
}

// Props for the Board component
interface BoardProps {
  isPublicView?: boolean;
  publicBoardData?: any;
  elements?: BoardElement[];
  periodConfig?: any;
  layoutConfig?: any;
  onUnsavedChangesChange?: (hasChanges: boolean) => void;
  isTemplate?: boolean;
  templateData?: any;
  dashboardData?: any;
  originalDashboardState?: {
    elements: any[];
    periodConfig: any;
    layoutConfig: any;
  } | null;
  userPermissions?: {
    can_edit: boolean;
    can_view: boolean;
    can_duplicate: boolean;
    can_share: boolean;
  };
  isTemplatePreview?: boolean;
}

// Extended block option interface to include disabled state and size constraints
interface BlockOptionWithState {
  type: string;
  label: string;
  description: string;
  icon: string;
  category: string;
  defaultWidth: number;
  defaultHeight: number;
  // Size constraints for this block type
  minWidth: number;
  maxWidth: number;
  minHeight: number;
  maxHeight: number;
  isAlreadyAdded?: boolean;
}

// React Grid Layout configuration
// ResponsiveGridLayout is defined later in the component

// Block options matching the report editor

// Block options matching the report editor
const blockOptions = [
  // // Content Blocks
  // {
  //   type: "text",
  //   label: "Text",
  //   description: "Add a paragraph or heading",
  //   icon: "Type",
  //   category: "content",
  //   defaultWidth: 6,
  //   defaultHeight: 2,
  //   minWidth: 2,
  //   maxWidth: 12,
  //   minHeight: 1,
  //   maxHeight: 6,
  // },
  // {
  //   type: "executiveSummary",
  //   label: "Executive Summary",
  //   description: "Key highlights and performance overview",
  //   icon: "Briefcase",
  //   category: "content",
  //   defaultWidth: 12,
  //   defaultHeight: 3,
  //   minWidth: 6,
  //   maxWidth: 12,
  //   minHeight: 2,
  //   maxHeight: 6,
  // },
  // {
  //   type: "banner",
  //   label: "Banner",
  //   description: "Colored background with editable text",
  //   icon: "Palette",
  //   category: "content",
  //   defaultWidth: 12,
  //   defaultHeight: 2,
  //   minWidth: 6,
  //   maxWidth: 12,
  //   minHeight: 1,
  //   maxHeight: 4,
  // },
  // {
  //   type: "media",
  //   label: "Media",
  //   description: "Images, videos, or galleries",
  //   icon: "Image",
  //   category: "content",
  //   defaultWidth: 6,
  //   defaultHeight: 4,
  //   minWidth: 3,
  //   maxWidth: 12,
  //   minHeight: 2,
  //   maxHeight: 8,
  // },
  // {
  //   type: "columnWrapper",
  //   label: "Columns Layout",
  //   description: "Side-by-side column layout (max 3)",
  //   icon: "Columns",
  //   category: "content",
  //   defaultWidth: 12,
  //   defaultHeight: 3,
  //   minWidth: 6,
  //   maxWidth: 12,
  //   minHeight: 2,
  //   maxHeight: 6,
  // },

  // Financial Data Blocks
  {
    type: "individualMetric",
    label: "Metric Card",
    description: "Single financial metric in a clean card",
    icon: "Calculator",
    category: "financial",
    defaultWidth: 3,
    defaultHeight: 3,
    minWidth: 2,
    maxWidth: 5,
    minHeight: 1,
    maxHeight: 6,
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
    maxWidth: 10,
    minHeight: 3,
    maxHeight: 10,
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
    maxWidth: 10,
    minHeight: 3,
    maxHeight: 10,
  },
  {
    type: "metricsGroup",
    label: "Metrics Group",
    description: "Multiple metrics in a simple grid",
    icon: "BarChart3",
    category: "financial",
    defaultWidth: 8,
    defaultHeight: 9,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 16,
  },
  // {
  //   type: "yearlyPerformance",
  //   label: "Yearly Performance",
  //   description: "Yearly financial data table",
  //   icon: "Table",
  //   category: "financial",
  //   defaultWidth: 8,
  //   defaultHeight: 4,
  //   minWidth: 6,
  //   maxWidth: 12,
  //   minHeight: 3,
  //   maxHeight: 8,
  // },
  {
    type: "incomeStatement",
    label: "Income Statement",
    description: "Revenue and expense breakdown",
    icon: "FileBarChart",
    category: "financial",
    defaultWidth: 4,
    defaultHeight: 8,
    minWidth: 4,
    maxWidth: 8,
    minHeight: 4,
    maxHeight: 8,
  },
  {
    type: "balanceSheet",
    label: "Balance Sheet",
    description: "Assets, liabilities and equity breakdown",
    icon: "FileBarChart",
    category: "financial",
    defaultWidth: 4,
    defaultHeight: 8,
    minWidth: 4,
    maxWidth: 8,
    minHeight: 4,
    maxHeight: 8,
  },
  {
    type: "cashFlow",
    label: "Cash Flow Statement",
    description: "Operating, investing, and financing activities",
    icon: "CreditCard",
    category: "financial",
    defaultWidth: 4,
    defaultHeight: 10,
    minWidth: 4,
    maxWidth: 8,
    minHeight: 4,
    maxHeight: 16,
  },
  {
    type: "financialAnalysis",
    label: "Financial Analysis",
    description: "Comprehensive analysis of financial performance",
    icon: "BarChart3",
    category: "financial",
    defaultWidth: 4,
    defaultHeight: 5,
    minWidth: 3,
    maxWidth: 8,
    minHeight: 3,
    maxHeight: 8,
  },

  // Analysis & Charts
  {
    type: "revenueChart",
    label: "Revenue Chart",
    description: "Visual revenue growth trends",
    icon: "LineChart",
    category: "analytics",
    defaultWidth: 6,
    defaultHeight: 5,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 9,
    hasEditCapability: true, // Has chart settings sidebar
  },
  {
    type: "cogsChart",
    label: "COGS Chart",
    description: "Cost of goods sold trends and analysis",
    icon: "Package",
    category: "analytics",
    defaultWidth: 8,
    defaultHeight: 5,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 6,
    hasEditCapability: true, // Has chart settings sidebar
  },
  {
    type: "expensesChart",
    label: "Expenses Chart",
    description: "Operating expenses trends and analysis",
    icon: "Receipt",
    category: "analytics",
    defaultWidth: 6,
    defaultHeight: 5,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 6,
    hasEditCapability: true, // Has chart settings sidebar
  },
  {
    type: "revenueAnalysis",
    label: "Revenue Analysis",
    description: "KPIs, chart, and revenue mix",
    icon: "BarChart3",
    category: "analytics",
    defaultWidth: 9,
    defaultHeight: 9,
    minWidth: 9,
    maxWidth: 12,
    minHeight: 9,
    maxHeight: 12,
    hasEditCapability: true, // Has edit sidebar
  },
  {
    type: "profitabilityGraph",
    label: "Profitability Graph",
    description: "Revenue vs costs breakeven analysis",
    icon: "TrendingUp",
    category: "analytics",
    defaultWidth: 8,
    defaultHeight: 5,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 6,
    hasEditCapability: true, // Has chart settings sidebar
  },
  // {
  //   type: "futureOutlook",
  //   label: "Future Outlook",
  //   description: "Projections and strategic outlook",
  //   icon: "Target",
  //   category: "analysis",
  //   defaultWidth: 6,
  //   defaultHeight: 3,
  //   minWidth: 4,
  //   maxWidth: 12,
  //   minHeight: 2,
  //   maxHeight: 6,
  // },

  // GL Accounts
  {
    type: "glAccountChart",
    label: "GL Account Chart",
    description: "Compare GL account groups from financial statements",
    icon: "Folder",
    category: "gl-accounts",
    defaultWidth: 6,
    defaultHeight: 4,
    minWidth: 4,
    maxWidth: 10,
    minHeight: 3,
    maxHeight: 6,
    hasEditCapability: true, // Has chart settings sidebar
  },
  // {
  //   type: "glAccountComparison",
  //   label: "GL Account Comparison",
  //   description: "Compare chart of accounts metrics between periods",
  //   icon: "BarChart3",
  //   category: "gl-accounts",
  //   defaultWidth: 8,
  //   defaultHeight: 4,
  //   minWidth: 6,
  //   maxWidth: 12,
  //   minHeight: 3,
  //   maxHeight: 8,
  // },

  {
    type: "kpiProfitabilityChart",
    label: "KPI Profitability Chart",
    description: "Profitability metrics chart visualization",
    icon: "BarChart3",
    category: "kpi",
    defaultWidth: 6,
    defaultHeight: 5,
    minWidth: 4,
    maxWidth: 10,
    minHeight: 3,
    maxHeight: 6,
    hasEditCapability: true, // Has chart settings sidebar
  },
  {
    type: "kpiProfitabilityTable",
    label: "KPI Profitability Table",
    description: "Profitability KPI cards and data table",
    icon: "Table",
    category: "kpi",
    defaultWidth: 6,
    defaultHeight: 5,
    minWidth: 4,
    maxWidth: 10,
    minHeight: 4,
    maxHeight: 8,
    hasEditCapability: true, // Has table settings sidebar
  },
  {
    type: "kpiLiquidityChart",
    label: "KPI Liquidity Chart",
    description: "Liquidity metrics chart visualization",
    icon: "BarChart3",
    category: "kpi",
    defaultWidth: 6,
    defaultHeight: 5,
    minWidth: 4,
    maxWidth: 10,
    minHeight: 3,
    maxHeight: 6,
    hasEditCapability: true, // Has chart settings sidebar
  },
  {
    type: "kpiLiquidityTable",
    label: "KPI Liquidity Table",
    description: "Liquidity KPI cards and data table",
    icon: "Table",
    category: "kpi",
    defaultWidth: 6,
    defaultHeight: 5,
    minWidth: 4,
    maxWidth: 10,
    minHeight: 4,
    maxHeight: 8,
    hasEditCapability: true, // Has table settings sidebar
  },
  {
    type: "kpiEfficiencyChart",
    label: "KPI Efficiency Chart",
    description: "Efficiency metrics chart visualization",
    icon: "BarChart3",
    category: "kpi",
    defaultWidth: 6,
    defaultHeight: 5,
    minWidth: 4,
    maxWidth: 10,
    minHeight: 3,
    maxHeight: 6,
    hasEditCapability: true, // Has chart settings sidebar
  },
  {
    type: "kpiEfficiencyTable",
    label: "KPI Efficiency Table",
    description: "Efficiency KPI cards and data table",
    icon: "Table",
    category: "kpi",
    defaultWidth: 6,
    defaultHeight: 5,
    minWidth: 4,
    maxWidth: 10,
    minHeight: 4,
    maxHeight: 8,
    hasEditCapability: true, // Has table settings sidebar
  },
  {
    type: "quarterlyTable",
    label: "Quarterly Performance",
    description: "Quarterly financial summary and metrics",
    icon: "Table",
    category: "financial",
    defaultWidth: 8,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 10,
  },
  {
    type: "yearlyPerformance",
    label: "Yearly Performance",
    description: "Annual financial performance summary",
    icon: "BarChart3",
    category: "financial",
    defaultWidth: 8,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 10,
  },
  {
    type: "monthlyPerformance",
    label: "Monthly Performance",
    description:
      "Monthly breakdown of revenue, net income, and profitability metrics",
    icon: "Table",
    category: "financial",
    defaultWidth: 8,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 10,
  },
  {
    type: "futureOutlook",
    label: "Future Outlook",
    description: "Strategic projections and business outlook",
    icon: "TrendingUp",
    category: "content",
    defaultWidth: 6,
    defaultHeight: 4,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 10,
  },

  // Individual KPI Cards
  {
    type: "totalRevenueCard",
    label: "Total Revenue KPI",
    description: "Total revenue metric with sparkline and trends",
    icon: "DollarSign",
    category: "kpi-cards",
    defaultWidth: 3,
    defaultHeight: 5,
    minWidth: 2,
    maxWidth: 4,
    minHeight: 1,
    maxHeight: 6,
  },
  {
    type: "grossProfitMarginCard",
    label: "Gross Profit Margin KPI",
    description: "Gross profit margin metric with sparkline and trends",
    icon: "TrendingUp",
    category: "kpi-cards",
    defaultWidth: 3,
    defaultHeight: 2,
    minWidth: 2,
    maxWidth: 4,
    minHeight: 1,
    maxHeight: 3,
  },
  {
    type: "netProfitMarginCard",
    label: "Net Profit Margin KPI",
    description: "Net profit after tax margin metric with sparkline and trends",
    icon: "TrendingUp",
    category: "kpi-cards",
    defaultWidth: 3,
    defaultHeight: 2,
    minWidth: 2,
    maxWidth: 4,
    minHeight: 1,
    maxHeight: 3,
  },
  {
    type: "cashOnHandCard",
    label: "Cash on Hand KPI",
    description: "Cash on hand metric with sparkline and trends",
    icon: "Banknote",
    category: "kpi-cards",
    defaultWidth: 3,
    defaultHeight: 2,
    minWidth: 2,
    maxWidth: 4,
    minHeight: 1,
    maxHeight: 3,
  },
  {
    type: "accountsReceivableDays",
    label: "Accounts Receivable Days KPI",
    description: "Accounts receivable days metric with sparkline and trends",
    icon: "CreditCard",
    category: "kpi-cards",
    defaultWidth: 3,
    defaultHeight: 2,
    minWidth: 3,
    maxWidth: 5,
    minHeight: 2,
    maxHeight: 4,
  },
  {
    type: "inventoryDays",
    label: "Inventory Days KPI",
    description: "Inventory days metric with sparkline and trends",
    icon: "Package",
    category: "kpi-cards",
    defaultWidth: 3,
    defaultHeight: 2,
    minWidth: 3,
    maxWidth: 5,
    minHeight: 2,
    maxHeight: 4,
  },
  {
    type: "accountsPayableDays",
    label: "Accounts Payable Days KPI",
    description: "Accounts payable days metric with sparkline and trends",
    icon: "CreditCard",
    category: "kpi-cards",
    defaultWidth: 3,
    defaultHeight: 2,
    minWidth: 3,
    maxWidth: 5,
    minHeight: 2,
    maxHeight: 4,
  },
  {
    type: "assetTurnover",
    label: "Asset Turnover KPI",
    description: "Asset turnover metric with sparkline and trends",
    icon: "Activity",
    category: "kpi-cards",
    defaultWidth: 3,
    defaultHeight: 2,
    minWidth: 3,
    maxWidth: 5,
    minHeight: 2,
    maxHeight: 4,
  },

  // Footer
  {
    type: "footer",
    label: "Report Footer",
    description: "Company information and copyright",
    icon: "FileSignature",
    category: "content",
    defaultWidth: 12,
    defaultHeight: 2,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 1,
    maxHeight: 3,
  },
];

const iconComponents = {
  Type,
  Calculator,
  Table,
  LineChart,
  FileText,
  BarChart3,
  TrendingUp,
  DollarSign,
  Target,
  FileBarChart,
  PieChart,
  Banknote,
  Activity,
  CreditCard,
  Briefcase,
  Package,
  Receipt,
  FileSignature,
  Columns,
  Palette,
  ImageIcon,
  Scissors,
  Folder,
  Edit3,
  Edit,
  Trash2,
  Filter,
  Share2,
  Copy,
  Check,
  Crown,
  Move,
  Maximize2,
  Eye,
  EyeOff,
  Grid3X3,
  Layout,
  Zap,
};

// Find the best available position for a new element

// Check if a block type has edit capability
const hasBlockEditCapability = (blockType: string): boolean => {
  const blockOption = blockOptions.find((opt) => opt.type === blockType);
  return blockOption?.hasEditCapability || false;
};

// Default layout configuration constants
const defaultBreakpoints = { lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 };
const defaultCols = { lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 };
const defaultRowHeight = 100;

const defaultResizeConfig = {
  minW: 2,
  minH: 2,
  maxW: 12,
  maxH: 8,
  resizeHandles: ["se", "sw", "ne", "nw", "s", "n", "e", "w"] as const,
  resizeHandleClass: "custom-resize-handle",
  resizeHandleStyle: {
    se: { bottom: 0, right: 0, cursor: "se-resize" },
    sw: { bottom: 0, left: 0, cursor: "sw-resize" },
    ne: { top: 0, right: 0, cursor: "ne-resize" },
    nw: { top: 0, left: 0, cursor: "nw-resize" },
    s: {
      bottom: 0,
      left: "50%",
      transform: "translateX(-50%)",
      cursor: "s-resize",
    },
    n: {
      top: 0,
      left: "50%",
      transform: "translateY(-50%)",
      cursor: "n-resize",
    },
    e: {
      right: 0,
      top: "50%",
      transform: "translateY(-50%)",
      cursor: "e-resize",
    },
    w: {
      left: 0,
      top: "50%",
      transform: "translateY(-50%)",
      cursor: "e-resize",
    },
  },
};

export default function Board({
  elements: initialElements,
  periodConfig: initialPeriodConfig,
  layoutConfig: initialLayoutConfig,
  isPublicView = false,
  publicBoardData = null,
  onUnsavedChangesChange,
  isTemplate = false,
  templateData = null,
  dashboardData = null,
  originalDashboardState = null,
  userPermissions = {
    can_edit: true,
    can_view: true,
    can_duplicate: true,
    can_share: true,
  },
  isTemplatePreview = false,
}: BoardProps = {}) {
  const router = useRouter();
  const {
    financialData,
    selectedPeriod,
    loadingFinancialData,
    errorFinancialData,
    refreshFinancialData,
    setSelectedPeriod,
    selectedInstance,
  } = useBoardFinanceContext();

  // Get column selections from AnalysisFilterContext
  const { columnSelections, setColumnSelections: updateColumnSelections } =
    useAnalysisFilter();

  const [elements, setElements] = useState<BoardElement[]>([]);
  const [selectedElement, setSelectedElement] = useState<string | null>(null);
  const [isAddingElement, setIsAddingElement] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [layoutMode, setLayoutMode] = useState<
    "compact" | "comfortable" | "spacious"
  >("comfortable");
  const [showHiddenElements, setShowHiddenElements] = useState(false);
  const [shareMode, setShareMode] = useState<"restricted" | "public">(
    "restricted"
  );
  const [invitedUsers, setInvitedUsers] = useState<
    Array<{
      email: string;
      permission: "owner" | "editor" | "viewer";
      status: "pending" | "sent" | "accepted" | "declined";
    }>
  >([{ email: "", permission: "viewer", status: "pending" }]);
  const [isSendingInvites, setIsSendingInvites] = useState(false);
  const [boardMadePublic, setBoardMadePublic] = useState(false);
  const [invitesSent, setInvitesSent] = useState(false);
  const [isLinkCopied, setIsLinkCopied] = useState(false);
  const [commandPalettePosition, setCommandPalettePosition] = useState({
    x: 0,
    y: 0,
  });

  const [hasInitialized, setHasInitialized] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [gridKey, setGridKey] = useState(0); // Force grid re-render when needed
  const [deleteConfirmation, setDeleteConfirmation] = useState<{
    isOpen: boolean;
    elementId: string | null;
    elementTitle: string | null;
  }>({
    isOpen: false,
    elementId: null,
    elementTitle: null,
  });
  const [openEditSidebar, setOpenEditSidebar] = useState<string | null>(null);

  // Handle opening/closing edit sidebars - only one can be open at a time
  const handleEditSidebarChange = useCallback(
    (elementId: string, isOpen: boolean) => {
      console.log("[Board] handleEditSidebarChange called:", {
        elementId,
        isOpen,
        currentOpen: openEditSidebar,
      });
      setOpenEditSidebar((current) => {
        if (isOpen) {
          return elementId;
        } else if (current === elementId) {
          return null;
        }
        return current;
      });
    },
    [] // Remove openEditSidebar from deps to avoid stale closures
  );

  const [savedLayout, setSavedLayout] = useState<BoardElement[]>([]);
  const [boardData, setBoardData] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [publicLink, setPublicLink] = useState<string>("");

  // Initialize boardData from dashboardData prop
  useEffect(() => {
    if (dashboardData && !boardData) {
      console.log(
        "📋 Initializing boardData from dashboardData:",
        dashboardData
      );
      setBoardData(dashboardData);
    }
  }, [dashboardData, boardData]);

  // Unsaved changes tracking
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [lastSavedState, setLastSavedState] = useState<any>(null);
  const [isLoadingBoard, setIsLoadingBoard] = useState(true);
  const isLoadingRef = useRef(true);

  // Local state for public view toggle (overrides prop when toggled)
  const [localIsPublicView, setLocalIsPublicView] = useState(isPublicView);
  const [localPublicBoardData, setLocalPublicBoardData] =
    useState(publicBoardData);

  // Determine if user can edit based on permissions and view mode
  const canUserEdit =
    userPermissions.can_edit &&
    !localIsPublicView &&
    !isTemplate &&
    !isTemplatePreview;

  // Save modal state for templates
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveFormData, setSaveFormData] = useState({
    boardName: "",
    description: "",
    type: "",
    selectedValue: { id: "", name: "" },
  });
  const [nameValidation, setNameValidation] = useState<{
    isValidating: boolean;
    isDuplicate: boolean;
    isValid: boolean;
  }>({
    isValidating: false,
    isDuplicate: false,
    isValid: false,
  });

  // Layout configuration state - converted from constants for saved board loading
  const [breakpoints, setBreakpoints] = useState(defaultBreakpoints);
  const [cols, setCols] = useState(defaultCols);
  const [rowHeight, setRowHeight] = useState(defaultRowHeight);
  const [resizeConfig, setResizeConfig] = useState(defaultResizeConfig);
  const [layouts, setLayouts] = useState({});
  const [layout, setLayout] = useState({});

  // Auto-open save modal for templates on load
  useEffect(() => {
    if (isTemplate && templateData && !showSaveModal) {
      // Set the form data with template information
      setSaveFormData({
        boardName: templateData.template.name,
        description: templateData.template.description,
        type: templateData.templateType.id,
        selectedValue: { id: "", name: "" },
      });
      setShowSaveModal(true);
    }
  }, [isTemplate, templateData, showSaveModal]);

  // Debounced name validation for save modal
  useEffect(() => {
    const validateName = async () => {
      if (!saveFormData.boardName.trim()) {
        setNameValidation({
          isValidating: false,
          isDuplicate: false,
          isValid: false,
        });
        return;
      }

      // Skip validation in demo mode
      if (selectedInstance?.id === "demo-instance") {
        setNameValidation({
          isValidating: false,
          isDuplicate: false,
          isValid: true, // Always valid in demo mode
        });
        return;
      }

      // Get current user ID
      const supabase = createClient();
      const { data: sessionData } = await supabase.auth.getSession();

      if (!sessionData.session?.user?.id) {
        setNameValidation({
          isValidating: false,
          isDuplicate: false,
          isValid: false,
        });
        return;
      }

      setNameValidation((prev) => ({ ...prev, isValidating: true }));

      try {
        const response = await fetch("/api/saved-boards/check-name", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            boardName: saveFormData.boardName.trim(),
            excludeId: boardData?.id, // Exclude current board when updating
          }),
        });

        const result = await response.json();

        if (response.ok) {
          setNameValidation({
            isValidating: false,
            isDuplicate: result.isDuplicate,
            isValid: !result.isDuplicate,
          });
        } else {
          setNameValidation({
            isValidating: false,
            isDuplicate: false,
            isValid: false,
          });
        }
      } catch (error) {
        console.error("Error validating name:", error);
        setNameValidation({
          isValidating: false,
          isDuplicate: false,
          isValid: false,
        });
      }
    };

    const timeoutId = setTimeout(validateName, 500); // 500ms debounce
    return () => clearTimeout(timeoutId);
  }, [saveFormData.boardName, boardData?.id, selectedInstance?.id]);

  // Change detection function
  const detectChanges = useCallback(() => {
    if (!lastSavedState || isLoadingRef.current) {
      return false;
    }

    const currentState = {
      elements: elements,
      layouts: layouts,
      layoutMode: layoutMode,
      showHiddenElements: showHiddenElements,
      selectedCategory: selectedCategory,
      breakpoints: breakpoints,
      cols: cols,
      rowHeight: rowHeight,
      resizeConfig: resizeConfig,
    };

    return JSON.stringify(currentState) !== JSON.stringify(lastSavedState);
  }, [
    elements,
    layouts,
    layoutMode,
    showHiddenElements,
    selectedCategory,
    breakpoints,
    cols,
    rowHeight,
    resizeConfig,
    lastSavedState,
  ]);

  // Update unsaved changes state when any tracked state changes
  useEffect(() => {
    const hasChanges = detectChanges();
    setHasUnsavedChanges(hasChanges);
  }, [
    elements,
    layouts,
    layoutMode,
    showHiddenElements,
    selectedCategory,
    breakpoints,
    cols,
    rowHeight,
    resizeConfig,
    lastSavedState,
  ]);

  // Notify parent component of unsaved changes state
  useEffect(() => {
    if (onUnsavedChangesChange) {
      onUnsavedChangesChange(hasUnsavedChanges);
    }
  }, [hasUnsavedChanges, onUnsavedChangesChange]);

  // Convert BoardElement to react-grid-layout format with enhanced resize options
  const convertToGridLayout = (elements: BoardElement[]) => {
    return elements.map((element) => {
      const blockOption = blockOptions.find((opt) => opt.type === element.type);

      // Use element-specific constraints with fallbacks to global config
      const minW =
        element.minWidth || blockOption?.minWidth || resizeConfig.minW;
      const minH =
        element.minHeight || blockOption?.minHeight || resizeConfig.minH;
      const maxW =
        element.maxWidth || blockOption?.maxWidth || resizeConfig.maxW;
      const maxH =
        element.maxHeight || blockOption?.maxHeight || resizeConfig.maxH;

      // Fallbacks for missing gridPosition/size to avoid runtime crashes
      const fallbackX = 0;
      const fallbackY = Infinity as unknown as number;
      const gp =
        element.gridPosition || ({ x: fallbackX, y: fallbackY } as any);
      const width =
        element.width || blockOption?.defaultWidth || resizeConfig.minW;
      const height =
        element.height || blockOption?.defaultHeight || resizeConfig.minH;

      return {
        i: element.id,
        x: typeof gp.x === "number" ? gp.x : fallbackX,
        y: typeof gp.y === "number" ? gp.y : (fallbackY as number),
        w: width,
        h: height,
        minW,
        minH,
        maxW,
        maxH,
        isDraggable: canUserEdit && !(isTemplate && showSaveModal),
        isResizable: canUserEdit && !(isTemplate && showSaveModal),
        // Enhanced resize configuration
      };
    });
  };

  // Sync local public view state with props
  useEffect(() => {
    setLocalIsPublicView(isPublicView);
    setLocalPublicBoardData(publicBoardData);
  }, [isPublicView, publicBoardData]);

  // Keep layouts in sync with elements and their constraints
  useEffect(() => {
    if (elements.length > 0) {
      const updatedLayout = convertToGridLayout(elements);
      setLayouts({
        lg: updatedLayout,
        md: updatedLayout,
        sm: updatedLayout,
        xs: updatedLayout,
        xxs: updatedLayout,
      });
    }
  }, [elements, resizeConfig]);

  // Save board function
  const saveBoard = async () => {
    if (localIsPublicView || !canUserEdit) return; // Don't save in public view or if user can't edit

    // If this is a template, show save modal first
    if (isTemplate && templateData) {
      setSaveFormData({
        boardName: templateData.template.name,
        description: templateData.template.description,
        type: templateData.templateType.id,
        selectedValue: { id: "", name: "" },
      });
      setShowSaveModal(true);
      return;
    }

    setIsSaving(true);
    setSaveStatus("saving");

    try {
      // Handle regular dashboard save
      let boardPayload = {
        boardName: boardData?.board_name || "Dashboard Board",
        description: boardData?.description || "Financial dashboard board",
        elements: elements,
        periodConfig: selectedPeriod,
        layouts: layouts,
        boardConfig: {
          layoutMode,
          showHiddenElements,
          selectedCategory,
        },
        layoutConfig: {
          breakpoints,
          cols,
          rowHeight,
          resizeConfig,
        },
        instanceId: selectedInstance?.id || null,
        columns: columnSelections,
      };

      // Handle demo mode - redirect to existing demo board instead of creating new one
      if (selectedInstance?.id === "demo-instance") {
        console.log(
          "Demo mode: Redirecting to existing demo board instead of creating new one"
        );

        // Get available demo boards
        const { getDemoData } = await import("@/app/lib/demoDataRegistry");
        const demoBoards = getDemoData("boards");

        // Select the first demo board (Executive Dashboard)
        const targetBoard = demoBoards[0];

        if (targetBoard) {
          // Redirect to the existing demo board
          window.location.href = `/dashboard/board/${targetBoard.id}?demo=true`;
          return;
        } else {
          // Fallback: show error if no demo boards available
          setSaveStatus("error");
          setIsSaving(false);
          setTimeout(() => {
            setSaveStatus("idle");
          }, 3000);
          return;
        }
      }

      let response;
      if (boardData?.id && !isTemplate) {
        // Update existing board (only if not a template)
        response = await fetch(`/api/saved-boards`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            boardId: boardData.id,
            ...boardPayload,
          }),
        });
      } else {
        // Create new board (from template or manual creation)
        response = await fetch("/api/saved-boards", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(boardPayload),
        });
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error("❌ Save board API error:", {
          status: response.status,
          statusText: response.statusText,
          error: errorData,
        });
        throw new Error(
          `Failed to save board: ${response.status} ${response.statusText}`
        );
      }

      const result = await response.json();

      if (result.success) {
        setBoardData(result.data);
        setSaveStatus("saved");

        // Reset unsaved changes state and update last saved state
        const currentState = {
          elements: elements,
          layouts: layouts,
          layoutMode: layoutMode,
          showHiddenElements: showHiddenElements,
          selectedCategory: selectedCategory,
          breakpoints: breakpoints,
          cols: cols,
          rowHeight: rowHeight,
          resizeConfig: resizeConfig,
        };
        setLastSavedState(currentState);
        setHasUnsavedChanges(false);

        // If this was a template save, redirect to the new dashboard
        if (isTemplate && result.data?.id) {
          // Redirect to new dashboard URL
          window.location.href = `/dashboard/board/${result.data.id}`;
          return result.data;
        }

        // Show success message
        setTimeout(() => {
          setSaveStatus("idle");
        }, 2000);

        return result.data;
      } else {
        throw new Error(result.error || "Failed to save board");
      }
    } catch (error) {
      console.error("❌ Error saving board:", error);
      setSaveStatus("error");

      // Show error message
      setTimeout(() => {
        setSaveStatus("idle");
      }, 3000);

      throw error;
    } finally {
      setIsSaving(false);
    }
  };

  // Handle template save from modal
  const handleTemplateSave = async () => {
    if (
      !saveFormData.selectedValue.id ||
      !saveFormData.type ||
      !saveFormData.boardName
    ) {
      return;
    }

    // Skip validation checks in demo mode
    if (selectedInstance?.id !== "demo-instance") {
      if (nameValidation.isDuplicate) {
        setSaveStatus("error");
        setShowSaveModal(true); // Reopen modal on error
        return;
      }

      if (nameValidation.isValidating) {
        return;
      }

      if (!nameValidation.isValid) {
        setSaveStatus("error");
        setShowSaveModal(true); // Reopen modal on error
        return;
      }
    }

    setIsSaving(true);
    setSaveStatus("saving");
    setShowSaveModal(false);

    try {
      // Template save with user-selected value
      const boardPayload = {
        boardName: saveFormData.boardName,
        description: saveFormData.description,
        category: saveFormData.type,
        elements: elements,
        periodConfig: selectedPeriod,
        layouts: layouts,
        boardConfig: {
          selectedType: saveFormData.type,
          selectedValue: saveFormData.selectedValue.id,
          selectedValueName: saveFormData.selectedValue.name,
          layoutMode,
          showHiddenElements,
          selectedCategory,
        },
        layoutConfig: {
          breakpoints,
          cols,
          rowHeight,
          resizeConfig,
        },
        tags: [
          saveFormData.boardName,
          templateData.templateType.id,
          "template",
        ],
        instanceId: selectedInstance?.id || null,
      };

      // Handle demo mode - redirect to existing demo board instead of creating new one
      if (selectedInstance?.id === "demo-instance") {
        console.log(
          "Demo mode: Redirecting to existing demo board from template instead of creating new one"
        );

        // Get available demo boards
        const { getDemoData } = await import("@/app/lib/demoDataRegistry");
        const demoBoards = getDemoData("boards");

        // Select a demo board based on the template type or default to first one
        let targetBoard = demoBoards[0]; // Default to Executive Dashboard

        // Try to match board type if possible
        if (boardPayload.category && demoBoards.length > 1) {
          const matchingBoard = demoBoards.find(
            (board: any) =>
              board.category === boardPayload.category ||
              board.tags.includes(boardPayload.category)
          );
          if (matchingBoard) {
            targetBoard = matchingBoard;
          }
        }

        if (targetBoard) {
          // Redirect to the existing demo board
          window.location.href = `/dashboard/board/${targetBoard.id}?demo=true`;
          return;
        } else {
          // Fallback: show error if no demo boards available
          setSaveStatus("error");
          setIsSaving(false);
          setTimeout(() => {
            setSaveStatus("idle");
          }, 3000);
          return;
        }
      }

      const response = await fetch(`/api/saved-boards`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(boardPayload),
      });

      const result = await response.json();

      if (result.success) {
        setSaveStatus("saved");

        // Update state to reflect saved status
        const currentState = {
          elements: elements,
          layouts: layouts,
          layoutMode: layoutMode,
          showHiddenElements: showHiddenElements,
          selectedCategory: selectedCategory,
          breakpoints: breakpoints,
          cols: cols,
          rowHeight: rowHeight,
          resizeConfig: resizeConfig,
        };
        setLastSavedState(currentState);
        setHasUnsavedChanges(false);

        window.location.href = `/dashboard/board/${result.data.id}`;
        return result.data;
      } else {
        throw new Error(result.error || "Failed to save board");
      }
    } catch (error) {
      console.error("❌ Error saving template:", error);
      setSaveStatus("error");
      setShowSaveModal(true); // Reopen modal on error

      setTimeout(() => {
        setSaveStatus("idle");
      }, 3000);

      throw error;
    } finally {
      setIsSaving(false);
    }
  };
  // Handle drop functionality
  const handleDrop = useCallback((layout: any, item: any, e: any) => {
    // Auto-save removed - only save when Save Board is pressed
  }, []);

  const handleDropDragOver = useCallback((e: any) => {
    // Handle drop drag over logic here
    e.preventDefault();
    return false;
  }, []);

  // React Grid Layout configuration with useMemo to prevent re-rendering issues
  const ResponsiveGridLayout = useMemo(() => WidthProvider(Responsive), []);

  // Add CSS styles for responsive grid behavior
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
      }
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

  // Handle public view toggle
  const handleTogglePublicView = useCallback(() => {
    setLocalIsPublicView((prev) => !prev);
    // If toggling to public view, store current board state
    if (!localIsPublicView) {
      setLocalPublicBoardData({
        elements: elements,
        periodConfig: selectedPeriod,
        layoutConfig: {
          breakpoints,
          cols,
          rowHeight,
          resizeConfig,
        },
      });
    }
  }, [
    localIsPublicView,
    elements,
    selectedPeriod,
    breakpoints,
    cols,
    rowHeight,
    resizeConfig,
  ]);

  // Handle board reset to original positions
  const handleResetBoard = useCallback(() => {
    // Check if we have original state to restore
    if (!originalDashboardState) {
      console.warn("No original dashboard state available for reset");
      return;
    }

    // Restore original elements
    const originalElements = JSON.parse(
      JSON.stringify(originalDashboardState.elements)
    );
    const validatedElements = validateInitialLayout(originalElements);

    // Update elements with original positions and sizes
    setElements(validatedElements);

    // Restore original layouts if available, otherwise create from elements
    let newLayouts: any = {};

    if (
      originalDashboardState.layoutConfig &&
      originalDashboardState.layoutConfig.layouts
    ) {
      // Use original layouts if available
      newLayouts = JSON.parse(
        JSON.stringify(originalDashboardState.layoutConfig.layouts)
      );
    } else {
      // Fallback: create layouts from original elements
      ["lg", "md", "sm", "xs", "xxs"].forEach((breakpoint) => {
        newLayouts[breakpoint] = validatedElements.map((el: BoardElement) => ({
          i: el.id,
          x: el.gridPosition.x,
          y: el.gridPosition.y,
          w: el.width,
          h: el.height,
          minW: 2,
          minH: 2,
          maxW: 12,
          maxH: 20,
        }));
      });
    }
    setLayouts(newLayouts);

    // Restore original period config if available
    if (originalDashboardState.periodConfig) {
      setSelectedPeriod(originalDashboardState.periodConfig);
    }

    // Force grid re-render
    setGridKey((prev) => prev + 1);

    // Note: Reset does not auto-save - user must explicitly save to persist changes
  }, [
    originalDashboardState,
    setElements,
    setLayouts,
    setGridKey,
    setSelectedPeriod,
  ]);

  // Listen for header control events
  useEffect(() => {
    // const handleRefresh = () => {
    //   refreshFinancialData();
    // };

    const handleAddElement = () => {
      setIsAddingElement(true);
    };

    const handleShareBoard = () => {
      setIsSharing(true);
    };

    const handleSaveBoard = () => {
      saveBoard();
    };

    const handleAutoSaveBoard = async (event: any) => {
      const shareDetail = event.detail;

      if (shareDetail && boardData?.id) {
        try {
          if (
            shareDetail.shareMode === "restricted" &&
            Array.isArray(shareDetail.invitedUsers)
          ) {
            // Upsert each invitee to board permissions
            const results = await Promise.all(
              shareDetail.invitedUsers.map(async (u: any) => {
                console.log("🔐 Processing user permission:", u);
                const payload = {
                  board_id: boardData.id,
                  grantee_email: u.email,
                  role:
                    u.permission === "owner"
                      ? "owner"
                      : u.permission === "editor"
                      ? "editor"
                      : "viewer",
                  can_edit:
                    u.permission === "owner" || u.permission === "editor",
                  can_duplicate:
                    u.permission === "owner" || u.permission === "editor",
                };
                console.log("🔐 Permission payload:", payload);

                const response = await fetch("/api/board-permissions", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(payload),
                });

                const result = await response.json();
                return result;
              })
            );
          }
        } catch (permErr) {
          console.warn("[AutoSave] Board permission update failed", permErr);
        }
      } else {
        console.warn("[AutoSave] Missing shareDetail or boardData.id:", {
          shareDetail,
          boardData,
        });
      }
    };

    // window.addEventListener("refresh-dashboard", handleRefresh);
    window.addEventListener("add-element", handleAddElement);
    window.addEventListener("share-board", handleShareBoard);
    window.addEventListener("save-board", handleSaveBoard);
    window.addEventListener("reset-board", handleResetBoard);
    window.addEventListener("toggle-public-view", handleTogglePublicView);
    // window.addEventListener("autoSaveBoard", handleAutoSaveBoard);

    return () => {
      // window.removeEventListener("refresh-dashboard", handleRefresh);
      window.removeEventListener("add-element", handleAddElement);
      window.removeEventListener("share-board", handleShareBoard);
      window.removeEventListener("save-board", handleSaveBoard);
      window.removeEventListener("reset-board", handleResetBoard);
      window.removeEventListener("toggle-public-view", handleTogglePublicView);
      // window.removeEventListener("autoSaveBoard", handleAutoSaveBoard);
    };
  }, [
    refreshFinancialData,
    setIsAddingElement,
    saveBoard,
    handleResetBoard,
    handleTogglePublicView,
  ]);

  // Function to create default KPI cards (4 elements)
  const createDefaultKPICards = (): BoardElement[] => {
    const kpiCards: BoardElement[] = [
      {
        id: `total-revenue-card-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "totalRevenueCard",
        title: "Total Revenue KPI",
        description: "Total revenue metric with sparkline and trends",
        width: 4,
        height: 6,
        gridPosition: { x: 0, y: 0 },
        category: "kpi-cards",
        isVisible: true,
        layout: "comfortable",
      },
      {
        id: `gross-profit-margin-card-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "grossProfitMarginCard",
        title: "Gross Profit Margin KPI",
        description: "Gross profit margin metric with sparkline and trends",
        width: 4,
        height: 3,
        gridPosition: { x: 4, y: 0 },
        category: "kpi-cards",
        isVisible: true,
        layout: "comfortable",
      },
      {
        id: `net-profit-margin-card-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "netProfitMarginCard",
        title: "Net Profit Margin KPI",
        description:
          "Net profit after tax margin metric with sparkline and trends",
        width: 4,
        height: 3,
        gridPosition: { x: 8, y: 0 },
        category: "kpi-cards",
        isVisible: true,
        layout: "comfortable",
      },
      {
        id: `cash-on-hand-card-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "cashOnHandCard",
        title: "Cash on Hand KPI",
        description: "Cash on hand metric with sparkline and trends",
        width: 4,
        height: 3,
        gridPosition: { x: 0, y: 3 },
        category: "kpi-cards",
        isVisible: true,
        layout: "comfortable",
      },
    ];
    return kpiCards;
  };

  // Function to create default content elements (3 elements)
  const createDefaultContentElements = (): BoardElement[] => {
    const contentElements: BoardElement[] = [
      {
        id: `executive-summary-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "executiveSummary",
        title: "Executive Summary",
        description: "Key highlights and performance overview",
        width: 6,
        height: 3,
        gridPosition: { x: 0, y: 7 },
        category: "content",
        isVisible: true,
        layout: "comfortable",
      },
      {
        id: `financial-analysis-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "financialAnalysis",
        title: "Financial Analysis",
        description: "Comprehensive analysis of financial performance",
        width: 6,
        height: 4,
        gridPosition: { x: 6, y: 7 },
        category: "content",
        isVisible: true,
        layout: "comfortable",
      },
      {
        id: `banner-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        type: "banner",
        title: "Financial Performance Highlights",
        description: "Key performance highlights banner",
        width: 12,
        height: 2,
        gridPosition: { x: 0, y: 11 },
        category: "content",
        isVisible: true,
        layout: "comfortable",
      },
    ];
    return contentElements;
  };

  // Function to create default financial data elements (3 elements)
  const createDefaultFinancialElements = (): BoardElement[] => {
    const financialElements: BoardElement[] = [
      {
        id: `income-statement-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "incomeStatement",
        title: "Income Statement",
        description: "Revenue and expense breakdown for the current period",
        width: 6,
        height: 4,
        gridPosition: { x: 0, y: 13 },
        category: "financial",
        isVisible: true,
        layout: "comfortable",
      },
      {
        id: `balance-sheet-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "balanceSheet",
        title: "Balance Sheet",
        description: "Assets, liabilities and equity breakdown",
        width: 4,
        height: 8,
        gridPosition: { x: 6, y: 13 },
        category: "financial",
        isVisible: true,
        layout: "comfortable",
      },
      {
        id: `cash-flow-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "cashFlow",
        title: "Cash Flow Statement",
        description: "Operating, investing, and financing activities",
        width: 12,
        height: 4,
        gridPosition: { x: 0, y: 17 },
        category: "financial",
        isVisible: true,
        layout: "comfortable",
      },
    ];
    return financialElements;
  };

  // Function to create default analysis & charts elements (3 elements)
  const createDefaultAnalysisElements = (): BoardElement[] => {
    const analysisElements: BoardElement[] = [
      {
        id: `revenue-chart-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "revenueChart",
        title: "Revenue Chart",
        description: "Visual revenue growth trends",
        width: 6,
        height: 4,
        gridPosition: { x: 0, y: 21 },
        category: "analytics",
        isVisible: true,
        layout: "comfortable",
      },
      {
        id: `cogs-chart-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "cogsChart",
        title: "COGS Chart",
        description: "Cost of goods sold trends and analysis",
        width: 6,
        height: 4,
        gridPosition: { x: 6, y: 21 },
        category: "analytics",
        isVisible: true,
        layout: "comfortable",
      },
      {
        id: `expenses-chart-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "expensesChart",
        title: "Expenses Chart",
        description: "Operating expenses trends and analysis",
        width: 12,
        height: 4,
        gridPosition: { x: 0, y: 25 },
        category: "analytics",
        isVisible: true,
        layout: "comfortable",
      },
    ];
    return analysisElements;
  };

  // Function to create default GL accounts elements (1 element)
  const createDefaultGLAccountsElements = (): BoardElement[] => {
    const glAccountsElements: BoardElement[] = [
      {
        id: `gl-account-chart-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "glAccountChart",
        title: "GL Account Chart",
        description: "Compare GL account groups from financial statements",
        width: 12,
        height: 4,
        gridPosition: { x: 0, y: 29 },
        category: "gl-accounts",
        isVisible: true,
        layout: "comfortable",
      },
    ];
    return glAccountsElements;
  };

  // Function to create comprehensive dashboard elements with updated grid layout
  const createDefaultKPIAnalyticsElements = (): BoardElement[] => {
    const dashboardElements: BoardElement[] = [
      // Row 1: Individual Metric Cards (4 cards using real blockOptions)
      {
        id: `individual-metric-1-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "individualMetric",
        title: "Revenue Metric",
        description: "Total revenue metric with sparkline and trends",
        width: blockOptions.find((opt) => opt.type === "individualMetric")
          ?.defaultWidth!,
        height: blockOptions.find((opt) => opt.type === "individualMetric")
          ?.defaultHeight!,
        gridPosition: { x: 0, y: 0 },
        category: "financial",
        isVisible: true,
        layout: "comfortable",
      },
      {
        id: `individual-metric-2-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "individualMetric",
        title: "Cash Metric",
        description: "Cash on hand metric with sparkline and trends",
        width: blockOptions.find((opt) => opt.type === "individualMetric")
          ?.defaultWidth!,
        height: blockOptions.find((opt) => opt.type === "individualMetric")
          ?.defaultHeight!,
        gridPosition: { x: 3, y: 0 },
        category: "financial",
        isVisible: true,
        layout: "comfortable",
      },
      {
        id: `individual-metric-3-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "individualMetric",
        title: "Profit Metric",
        description: "Gross profit margin metric with sparkline and trends",
        width: blockOptions.find((opt) => opt.type === "individualMetric")
          ?.defaultWidth!,
        height: blockOptions.find((opt) => opt.type === "individualMetric")
          ?.defaultHeight!,
        gridPosition: { x: 6, y: 0 },
        category: "financial",
        isVisible: true,
        layout: "comfortable",
      },
      {
        id: `individual-metric-4-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "individualMetric",
        title: "Net Profit Metric",
        description:
          "Net profit after tax margin metric with sparkline and trends",
        width: blockOptions.find((opt) => opt.type === "individualMetric")
          ?.defaultWidth!,
        height: blockOptions.find((opt) => opt.type === "individualMetric")
          ?.defaultHeight!,
        gridPosition: { x: 9, y: 0 },
        category: "financial",
        isVisible: true,
        layout: "comfortable",
      },

      // Row 2: Metrics Group (large overview)
      {
        id: `metrics-group-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "metricsGroup",
        title: "Key Financial Metrics",
        description: "Multiple metrics in a comprehensive grid",
        width: blockOptions.find((opt) => opt.type === "metricsGroup")
          ?.defaultWidth!,
        height: blockOptions.find((opt) => opt.type === "metricsGroup")
          ?.defaultHeight!,
        gridPosition: { x: 0, y: 3 },
        category: "financial",
        isVisible: true,
        layout: "comfortable",
      },

      // Row 2: Revenue and Expenses Charts
      {
        id: `revenue-chart-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "revenueChart",
        title: "Revenue Chart",
        description: "Revenue growth trends over time",
        width: blockOptions.find((opt) => opt.type === "revenueChart")
          ?.defaultWidth!,
        height: blockOptions.find((opt) => opt.type === "revenueChart")
          ?.defaultHeight!,
        gridPosition: { x: 8, y: 3 },
        category: "analytics",
        isVisible: true,
        layout: "comfortable",
      },
      {
        id: `expenses-chart-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "expensesChart",
        title: "Expenses Chart",
        description: "Operating expenses trends and analysis",
        width: blockOptions.find((opt) => opt.type === "expensesChart")
          ?.defaultWidth!,
        height: blockOptions.find((opt) => opt.type === "expensesChart")
          ?.defaultHeight!,
        gridPosition: { x: 0, y: 4 },
        category: "analytics",
        isVisible: true,
        layout: "comfortable",
      },

      // Row 3: COGS Chart (8x4) and Financial Analysis (4x4)
      {
        id: `cogs-chart-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "cogsChart",
        title: "COGS Chart",
        description: "Cost of goods sold trends and analysis",
        width: blockOptions.find((opt) => opt.type === "cogsChart")
          ?.defaultWidth!,
        height: blockOptions.find((opt) => opt.type === "cogsChart")
          ?.defaultHeight!,
        gridPosition: { x: 6, y: 12 },
        category: "analytics",
        isVisible: true,
        layout: "comfortable",
      },
      {
        id: `financial-analysis-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "financialAnalysis",
        title: "Financial Analysis",
        description: "Comprehensive analysis of financial performance",
        width: blockOptions.find((opt) => opt.type === "financialAnalysis")
          ?.defaultWidth!,
        height: blockOptions.find((opt) => opt.type === "financialAnalysis")
          ?.defaultHeight!,
        gridPosition: { x: 8, y: 7 },
        category: "content",
        isVisible: true,
        layout: "comfortable",
      },

      // Row 4: Income Statement, Balance Sheet, Cash Flow (4x8 each)
      {
        id: `income-statement-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "incomeStatement",
        title: "Income Statement",
        description: "Revenue and expense breakdown",
        width: blockOptions.find((opt) => opt.type === "incomeStatement")
          ?.defaultWidth!,
        height: blockOptions.find((opt) => opt.type === "incomeStatement")
          ?.defaultHeight!,
        gridPosition: { x: 0, y: 16 },
        category: "financial",
        isVisible: true,
        layout: "comfortable",
      },
      {
        id: `balance-sheet-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "balanceSheet",
        title: "Balance Sheet",
        description:
          "This balance sheet presents the company's financial position at the end of the reporting period.",
        width: blockOptions.find((opt) => opt.type === "balanceSheet")
          ?.defaultWidth!,
        height: blockOptions.find((opt) => opt.type === "balanceSheet")
          ?.defaultHeight!,
        gridPosition: { x: 4, y: 16 },
        category: "financial",
        isVisible: true,
        layout: "comfortable",
      },
      {
        id: `cash-flow-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "cashFlow",
        title: "Cash Flow Statement Analysis",
        description: "Cash flow analysis by activity type",
        width: blockOptions.find((opt) => opt.type === "cashFlow")
          ?.defaultWidth!,
        height: blockOptions.find((opt) => opt.type === "cashFlow")
          ?.defaultHeight!,
        gridPosition: { x: 8, y: 10 },
        category: "financial",
        isVisible: true,
        layout: "comfortable",
      },

      // Row 5: Profitability KPI + Liquidity KPI (6x4 each)
      {
        id: `kpi-profitability-chart-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "kpiProfitabilityChart",
        title: "KPI Profitability Chart",
        description: "Profitability metrics visualization with trend analysis",
        width: blockOptions.find((opt) => opt.type === "kpiProfitabilityChart")
          ?.defaultWidth!,
        height: blockOptions.find((opt) => opt.type === "kpiProfitabilityChart")
          ?.defaultHeight!,
        gridPosition: { x: 0, y: 18 },
        category: "kpi",
        isVisible: true,
        layout: "comfortable",
      },
      {
        id: `kpi-liquidity-chart-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "kpiLiquidityChart",
        title: "KPI Liquidity Chart",
        description: "Liquidity metrics and trends",
        width: blockOptions.find((opt) => opt.type === "kpiLiquidityChart")
          ?.defaultWidth!,
        height: blockOptions.find((opt) => opt.type === "kpiLiquidityChart")
          ?.defaultHeight!,
        gridPosition: { x: 6, y: 18 },
        category: "kpi",
        isVisible: true,
        layout: "comfortable",
      },

      // Row 6: Efficiency KPI (6x4)
      {
        id: `kpi-efficiency-chart-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        type: "kpiEfficiencyChart",
        title: "KPI Efficiency Chart",
        description: "Efficiency metrics chart",
        width: blockOptions.find((opt) => opt.type === "kpiEfficiencyChart")
          ?.defaultWidth!,
        height: blockOptions.find((opt) => opt.type === "kpiEfficiencyChart")
          ?.defaultHeight!,
        gridPosition: { x: 0, y: 22 },
        category: "kpi",
        isVisible: true,
        layout: "comfortable",
      },
    ];
    return dashboardElements;
  };

  // Create default board layout when no saved board exists
  const createDefaultBoardLayout = useCallback(() => {
    const kpiAnalyticsElements = createDefaultKPIAnalyticsElements();
    const validatedElements = validateInitialLayout(kpiAnalyticsElements);

    setElements(validatedElements);

    // Generate and set the default layout using convertToGridLayout
    const generatedLayout = validatedElements.map((el) => ({
      i: el.id,
      x: el.gridPosition.x,
      y: el.gridPosition.y,
      w: el.width,
      h: el.height,
    }));
    setLayouts({
      lg: generatedLayout,
      md: generatedLayout,
      sm: generatedLayout,
      xs: generatedLayout,
      xxs: generatedLayout,
    });

    setHasInitialized(true);
  }, []);

  const setFinalBoardState = useCallback(
    (overrideState?: any) => {
      const currentState = overrideState || {
        elements: elements,
        layouts: layouts,
        layoutMode: layoutMode,
        showHiddenElements: showHiddenElements,
        selectedCategory: selectedCategory,
        breakpoints: breakpoints,
        cols: cols,
        rowHeight: rowHeight,
        resizeConfig: resizeConfig,
      };

      // Use originalDashboardState as the baseline if available, otherwise use current state
      const baselineState = originalDashboardState
        ? {
            elements: originalDashboardState.elements,
            layouts:
              originalDashboardState.layoutConfig?.layouts ||
              currentState.layouts,
            layoutMode: currentState.layoutMode,
            showHiddenElements: currentState.showHiddenElements,
            selectedCategory: currentState.selectedCategory,
            breakpoints:
              originalDashboardState.layoutConfig?.breakpoints ||
              currentState.breakpoints,
            cols:
              originalDashboardState.layoutConfig?.cols || currentState.cols,
            rowHeight:
              originalDashboardState.layoutConfig?.rowHeight ||
              currentState.rowHeight,
            resizeConfig:
              originalDashboardState.layoutConfig?.resizeConfig ||
              currentState.resizeConfig,
          }
        : currentState;

      setLastSavedState(baselineState);
      setHasUnsavedChanges(false);
      setIsLoadingBoard(false);

      setTimeout(() => {
        isLoadingRef.current = false;
      }, 5000);
    },
    [
      elements,
      layouts,
      layoutMode,
      showHiddenElements,
      selectedCategory,
      breakpoints,
      cols,
      rowHeight,
      resizeConfig,
      originalDashboardState,
    ]
  );

  // Load user's saved board if it exists
  const loadUserSavedBoard = useCallback(async () => {
    try {
      // Get current user ID from session
      const supabase = createClient();
      const { data: sessionData } = await supabase.auth.getSession();

      if (!sessionData.session?.user?.id) {
        createDefaultBoardLayout();
        setTimeout(() => setFinalBoardState(), 100);
        return;
      }

      const currentUserId = sessionData.session.user.id;
      const currentInstanceId = selectedInstance?.id;

      if (!currentInstanceId) {
        createDefaultBoardLayout();
        setTimeout(() => setFinalBoardState(), 100);
        return;
      }

      // Check for saved board with specific userId and instanceId combination
      const response = await fetch(
        `/api/saved-boards/by-instance?userId=${currentUserId}&instanceId=${currentInstanceId}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (response.ok) {
        const result = await response.json();

        if (result.success && result.data) {
          // User has a saved board for this instance, load it
          const savedBoard = result.data;

          // Load saved elements
          let validatedElements: any[] = [];
          if (savedBoard.elements && Array.isArray(savedBoard.elements)) {
            // Validate and constrain element dimensions
            validatedElements = savedBoard.elements.map(
              validateElementDimensions
            );
            setElements(validatedElements);
            // If the saved board has a layouts object, use it.
            // Otherwise, generate a default one from the elements.
            if (
              savedBoard.layouts &&
              Object.keys(savedBoard.layouts).length > 0
            ) {
              setLayouts(savedBoard.layouts);
            } else {
              const generatedLayout = convertToGridLayout(savedBoard.elements);
              setLayouts({
                lg: generatedLayout,
                md: generatedLayout,
                sm: generatedLayout,
                xs: generatedLayout,
                xxs: generatedLayout,
              });
            }
          }

          // Load saved period configuration
          if (savedBoard.period_config) {
            setSelectedPeriod(savedBoard.period_config);
          }

          // Load saved layout configuration
          if (savedBoard.layout_config) {
            // Apply saved layout settings
            if (savedBoard.layout_config.breakpoints) {
              setBreakpoints(savedBoard.layout_config.breakpoints);
            }
            if (savedBoard.layout_config.cols) {
              setCols(savedBoard.layout_config.cols);
            }
            if (savedBoard.layout_config.rowHeight) {
              setRowHeight(savedBoard.layout_config.rowHeight);
            }
            if (savedBoard.layout_config.resizeConfig) {
              setResizeConfig(savedBoard.layout_config.resizeConfig);
            }
          }

          // Load saved board configuration
          if (savedBoard.board_config) {
            if (savedBoard.board_config.layoutMode) {
              setLayoutMode(savedBoard.board_config.layoutMode);
            }
            if (savedBoard.board_config.showHiddenElements !== undefined) {
              setShowHiddenElements(savedBoard.board_config.showHiddenElements);
            }
            if (savedBoard.board_config.selectedCategory) {
              setSelectedCategory(savedBoard.board_config.selectedCategory);
            }
          }

          // Load saved column selections (including detail levels)
          if (savedBoard.columns) {
            // Restore column selections with detail levels
            const restoredColumns = {
              incomeStatement: {
                baseColumns: columnSelections.incomeStatement.baseColumns,
                dimensionColumns: savedBoard.columns.incomeStatement
                  ?.dimensionColumns || {
                  dimensionType: null,
                  selectedValues: [],
                },
                detailLevel:
                  savedBoard.columns.incomeStatement?.detailLevel || "detailed",
              },
              balanceSheet: {
                baseColumns: columnSelections.balanceSheet.baseColumns,
                dimensionColumns: savedBoard.columns.balanceSheet
                  ?.dimensionColumns || {
                  dimensionType: null,
                  selectedValues: [],
                },
                detailLevel:
                  savedBoard.columns.balanceSheet?.detailLevel || "detailed",
              },
              cashFlow: {
                baseColumns: columnSelections.cashFlow.baseColumns,
                dimensionColumns: savedBoard.columns.cashFlow
                  ?.dimensionColumns || {
                  dimensionType: null,
                  selectedValues: [],
                },
                detailLevel:
                  savedBoard.columns.cashFlow?.detailLevel || "detailed",
              },
              kpiDashboard: {
                baseColumns: columnSelections.kpiDashboard.baseColumns,
                dimensionColumns: savedBoard.columns.kpiDashboard
                  ?.dimensionColumns || {
                  dimensionType: null,
                  selectedValues: [],
                },
                detailLevel:
                  savedBoard.columns.kpiDashboard?.detailLevel || "detailed",
              },
              profitability: columnSelections.profitability,
            };
            updateColumnSelections(restoredColumns);
          }

          // Set board data for future saves
          setBoardData(savedBoard);
          setHasInitialized(true);

          // Set final state with the exact loaded state to prevent change detection issues
          const loadedState = {
            elements: validatedElements,
            layouts:
              savedBoard.layouts && Object.keys(savedBoard.layouts).length > 0
                ? savedBoard.layouts
                : {
                    lg: convertToGridLayout(validatedElements),
                    md: convertToGridLayout(validatedElements),
                    sm: convertToGridLayout(validatedElements),
                    xs: convertToGridLayout(validatedElements),
                    xxs: convertToGridLayout(validatedElements),
                  },
            layoutMode: savedBoard.layout_mode || layoutMode,
            showHiddenElements:
              savedBoard.show_hidden_elements ?? showHiddenElements,
            selectedCategory: savedBoard.selected_category || selectedCategory,
            breakpoints: savedBoard.breakpoints || breakpoints,
            cols: savedBoard.cols || cols,
            rowHeight: savedBoard.row_height || rowHeight,
            resizeConfig: savedBoard.resize_config || resizeConfig,
          };
          setFinalBoardState(loadedState);
          return;
        }
      }

      createDefaultBoardLayout();
      setTimeout(() => setFinalBoardState(), 100);
    } catch (error) {
      console.error("❌ Error loading saved board:", error);
      // Fallback to default layout
      createDefaultBoardLayout();
      setTimeout(() => setFinalBoardState(), 100);
    }
  }, [selectedInstance?.id, createDefaultBoardLayout]);

  // Enhanced board initialization with overlap prevention and saved board loading
  useEffect(() => {
    if (!hasInitialized && elements.length === 0) {
      if (
        (localIsPublicView && (localPublicBoardData || initialElements)) ||
        (isTemplate && initialElements) ||
        (initialElements && initialElements.length > 0) // Handle shared dashboards with initialElements
      ) {
        const boardElements =
          initialElements || localPublicBoardData?.elements || [];

        // Validate and constrain element dimensions
        const validatedElements = boardElements.map(validateElementDimensions);
        setElements(validatedElements);

        // Generate layout for React Grid Layout from elements
        const generatedLayout = validatedElements.map((el: BoardElement) => ({
          i: el.id,
          x: el.gridPosition.x,
          y: el.gridPosition.y,
          w: el.width,
          h: el.height,
          minW: el.minWidth || 2,
          minH: el.minHeight || 2,
          maxW: el.maxWidth || 12,
          maxH: el.maxHeight || 20,
        }));

        setLayouts({
          lg: generatedLayout,
          md: generatedLayout,
          sm: generatedLayout,
          xs: generatedLayout,
          xxs: generatedLayout,
        });

        // Use period config from props or context
        if (initialPeriodConfig) {
          setSelectedPeriod(initialPeriodConfig);
        } else if (localPublicBoardData?.period_config) {
          setSelectedPeriod(localPublicBoardData.period_config);
        }

        setHasInitialized(true);

        // Set the final board state after initialization, but only if originalDashboardState is available
        if (originalDashboardState) {
          setTimeout(() => setFinalBoardState(), 100);
        }
      } else {
        // Check if user has a saved board first
        loadUserSavedBoard();
      }
    }
  }, [
    hasInitialized,
    elements.length,
    localIsPublicView,
    localPublicBoardData,
    initialElements,
    initialPeriodConfig,
    isTemplate,
    loadUserSavedBoard,
    setFinalBoardState,
  ]);

  // Initialize lastSavedState when originalDashboardState becomes available
  useEffect(() => {
    if (originalDashboardState && hasInitialized && !lastSavedState) {
      setFinalBoardState();
    }
  }, [
    originalDashboardState,
    hasInitialized,
    lastSavedState,
    setFinalBoardState,
  ]);

  // Update time window when financial data changes
  useEffect(() => {
    if (
      financialData &&
      Object.keys(financialData).length > 0 &&
      !loadingFinancialData
    ) {
      // Call global function to update time window in the board page
      if (
        typeof window !== "undefined" &&
        (window as any).updateBoardTimeWindow
      ) {
        (window as any).updateBoardTimeWindow(financialData);
      }
    }
  }, [financialData, loadingFinancialData, selectedPeriod]);

  // Load saved board when selectedInstance changes (for non-public, non-template views)
  useEffect(() => {
    if (
      !localIsPublicView &&
      !isTemplate &&
      !initialElements && // Don't load saved board if initialElements are provided
      selectedInstance?.id &&
      !hasInitialized &&
      elements.length === 0
    ) {
      loadUserSavedBoard();
    }
  }, [
    selectedInstance?.id,
    localIsPublicView,
    isTemplate,
    initialElements,
    hasInitialized,
    elements.length,
    loadUserSavedBoard,
  ]);

  // Track previous instance ID to prevent unnecessary resets
  const prevInstanceIdRef = useRef<string | null>(null);

  // Reset board state when instance changes (for instance-specific dashboards)
  useEffect(() => {
    if (
      selectedInstance &&
      hasInitialized &&
      !localIsPublicView &&
      !isTemplate &&
      selectedInstance.id !== prevInstanceIdRef.current
    ) {
      console.log(
        "🔄 Instance changed, resetting board state for instance:",
        selectedInstance.id
      );

      // Update the ref to track the current instance
      prevInstanceIdRef.current = selectedInstance.id;

      // Reset board state
      setElements([]);
      setHasInitialized(false);
      setSelectedElement(null);
      setIsAddingElement(false);

      // Clear layouts
      setLayouts({
        lg: [],
        md: [],
        sm: [],
        xs: [],
        xxs: [],
      });

      // Reset grid key to force re-render
      setGridKey((prev) => prev + 1);

      console.log("✅ Board state reset for new instance");
    }
  }, [selectedInstance?.id, hasInitialized, localIsPublicView, isTemplate]);

  // Auto-save functionality removed - board only saves when Save Board button is pressed

  // Debounce utility function
  function debounce<T extends (...args: any[]) => any>(
    func: T,
    wait: number
  ): (...args: Parameters<T>) => void {
    let timeout: NodeJS.Timeout;
    return (...args: Parameters<T>) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => func(...args), wait);
    };
  }

  // Initialize page header button state
  useEffect(() => {
    if (hasInitialized) {
    }
  }, [hasInitialized, localIsPublicView]);

  // Function to validate initial layout and prevent overlap
  const validateInitialLayout = (elements: BoardElement[]): BoardElement[] => {
    const validatedElements = [...elements];

    // Check each element for overlap and fix if necessary
    for (let i = 0; i < validatedElements.length; i++) {
      for (let j = i + 1; j < validatedElements.length; j++) {
        const element1 = validatedElements[i];
        const element2 = validatedElements[j];

        // Check if elements overlap
        if (
          element1.gridPosition.x < element2.gridPosition.x + element2.width &&
          element1.gridPosition.x + element1.width > element2.gridPosition.x &&
          element1.gridPosition.y < element2.gridPosition.y + element2.height &&
          element1.gridPosition.y + element1.height > element2.gridPosition.y
        ) {
          // Fix overlap by moving element2 to a safe position
          const safeY = element1.gridPosition.y + element1.height;
          validatedElements[j] = {
            ...element2,
            gridPosition: { ...element2.gridPosition, y: safeY },
          };
        }
      }
    }

    return validatedElements;
  };

  // Add new element with automatic positioning
  const handleAddElement = () => {
    setIsAddingElement(true);
  };

  // Command palette handlers
  const handleCommandPaletteClose = () => {
    setIsCommandPaletteOpen(false);
  };

  const handleCommandPaletteSelect = (blockType: string) => {
    createNewElement(blockType);
    setIsCommandPaletteOpen(false);
  };

  // Function to validate and constrain element dimensions
  // Always uses the latest blockOptions constraints for immediate updates
  const validateElementDimensions = (element: BoardElement): BoardElement => {
    const blockOption = blockOptions.find((opt) => opt.type === element.type);

    // Always prioritize blockOptions constraints over saved element constraints
    // This ensures that when you update blockOptions, changes are immediately reflected
    const minW = blockOption?.minWidth || resizeConfig.minW;
    const maxW = blockOption?.maxWidth || resizeConfig.maxW;
    const minH = blockOption?.minHeight || resizeConfig.minH;
    const maxH = blockOption?.maxHeight || resizeConfig.maxH;

    // Constrain dimensions
    const constrainedWidth = Math.max(minW, Math.min(maxW, element.width));
    const constrainedHeight = Math.max(minH, Math.min(maxH, element.height));

    return {
      ...element,
      width: constrainedWidth,
      height: constrainedHeight,
      minWidth: minW,
      maxWidth: maxW,
      minHeight: minH,
      maxHeight: maxH,
    };
  };

  // Function to refresh all elements with latest constraints from blockOptions
  // Call this function whenever you update blockOptions to see immediate changes
  //
  // HOW TO USE:
  // 1. Update minW, minH, maxW, maxH values in the blockOptions array below
  // 2. Save the file
  // 3. Click the "Refresh Constraints" button or press Ctrl+R
  // 4. All existing elements will immediately use the new constraints
  //
  // This ensures that when you edit constraints in the code, they take effect immediately
  // without needing to recreate elements or restart the application.
  const refreshAllElementConstraints = () => {
    setElements((prev) => prev.map(validateElementDimensions));
  };

  // Function to reset all elements to their new default dimensions from blockOptions
  // Call this function whenever you update defaultWidth/defaultHeight to see immediate changes
  //
  // HOW TO USE:
  // 1. Update defaultWidth and defaultHeight values in the blockOptions array below
  // 2. Save the file
  // 3. Click the "Reset to Defaults" button or press Ctrl+D
  // 4. All existing elements will immediately resize to their new default dimensions
  //
  // This ensures that when you edit default dimensions in the code, they take effect immediately
  // for both new and existing elements.
  const resetAllElementsToDefaults = () => {
    setElements((prev) =>
      prev.map((element) => {
        const blockOption = blockOptions.find(
          (opt) => opt.type === element.type
        );
        if (!blockOption) return element;

        return {
          ...element,
          width: blockOption.defaultWidth,
          height: blockOption.defaultHeight,
          minWidth: blockOption.minWidth,
          maxWidth: blockOption.maxWidth,
          minHeight: blockOption.minHeight,
          maxHeight: blockOption.maxHeight,
        };
      })
    );
  };

  // Enhanced function to find optimal position and prevent overlap
  const findOptimalPosition = (
    newWidth: number,
    newHeight: number,
    existingElements: BoardElement[]
  ): { x: number; y: number } => {
    if (existingElements.length === 0) {
      return { x: 0, y: 0 };
    }

    // Start from the top-left and find the first available position
    let x = 0;
    let y = 0;
    let attempts = 0;
    const maxAttempts = 100; // Prevent infinite loops

    while (attempts < maxAttempts) {
      let canPlace = true;

      // Check if this position overlaps with any existing element
      for (const element of existingElements) {
        if (
          x < element.gridPosition.x + element.width &&
          x + newWidth > element.gridPosition.x &&
          y < element.gridPosition.y + element.height &&
          y + newHeight > element.gridPosition.y
        ) {
          canPlace = false;
          break;
        }
      }

      if (canPlace) {
        return { x, y };
      }

      // Try next position (move right, then down)
      x += 1;
      if (x + newWidth > 12) {
        // Grid width limit
        x = 0;
        y += 1;
      }

      attempts++;
    }

    // Fallback: place at the bottom
    const maxY = Math.max(
      ...existingElements.map((el) => el.gridPosition.y + el.height)
    );
    return { x: 0, y: maxY };
  };

  // Enhanced createNewElement with overlap prevention and size constraints
  const createNewElement = (type: string) => {
    const blockOption = blockOptions.find((opt) => opt.type === type);
    if (!blockOption) return;

    const {
      defaultWidth,
      defaultHeight,
      minWidth,
      maxWidth,
      minHeight,
      maxHeight,
    } = blockOption;

    // Find optimal position that prevents overlap
    const position = findOptimalPosition(defaultWidth, defaultHeight, elements);

    // Generate unique ID to avoid duplicates
    const uniqueId = `${type}-${Date.now()}-${Math.random()
      .toString(36)
      .substr(2, 9)}`;

    // Create base element
    const newElement: BoardElement = {
      id: uniqueId,
      type,
      title: blockOption.label,
      description: blockOption.description,
      width: defaultWidth,
      height: defaultHeight,
      gridPosition: position,
      category: blockOption.category || "General",
      isVisible: true,
      layout: layoutMode,
      // Include size constraints from the block option
      minWidth,
      maxWidth,
      minHeight,
      maxHeight,
    };

    // Add specific data for certain element types
    if (type === "individualMetric") {
      // Add metric-specific data structure
      newElement.data = {
        metricType: "revenue", // Default to revenue metric
        title: "Revenue Metric",
        description: "Current period revenue with trends",
        format: "currency",
        decimals: 2,
        showSparkline: true,
        showDelta: true,
      };
    } else if (type === "groupedMetrics") {
      // Add grouped metrics data structure
      newElement.data = {
        metricsToShow: ["revenue", "profit", "cash", "assets"],
        layout: "grid",
        showSummary: true,
        availableMetrics: [
          "revenue",
          "profit",
          "gross_profit",
          "operating_profit",
          "net_profit",
          "cash",
          "assets",
          "current_assets",
          "fixed_assets",
          "liabilities",
          "current_liabilities",
          "long_term_debt",
          "equity",
          "working_capital",
          "debt_to_equity",
          "current_ratio",
          "quick_ratio",
          "roi",
          "roe",
          "roa",
        ],
      };
    } else if (type === "quarterlyTable") {
      // Add quarterly table data structure
      newElement.data = {
        headers: ["Metric", "Q1", "Q2", "Q3", "Q4"],
        showSummary: true,
        showGrowth: true,
        showTrends: true,
      };
    } else if (type === "yearlyPerformance") {
      // Add yearly performance data structure
      newElement.data = {
        title: "Yearly Performance",
        description: "Annual financial performance comparison",
        showSummary: true,
        metrics: [
          "revenue",
          "gross_profit",
          "operating_profit",
          "net_profit",
          "total_assets",
          "working_capital",
        ],
        comparisonType: "year_over_year",
      };
    }

    // Add to elements state and update layouts
    setElements((prev) => {
      const updatedElements = [...prev, newElement];
      // Update layouts with the new element using convertToGridLayout
      const updatedLayout = convertToGridLayout(updatedElements);
      setLayouts({
        lg: updatedLayout,
        md: updatedLayout,
        sm: updatedLayout,
        xs: updatedLayout,
        xxs: updatedLayout,
      });
      return updatedElements;
    });
    setIsAddingElement(false);

    // Auto-save removed - only save when Save Board is pressed
  };

  // Edit existing element
  const handleEditElement = (elementId: string) => {
    setSelectedElement(elementId);
  };

  // Show delete confirmation
  const showDeleteConfirmation = (elementId: string, elementTitle: string) => {
    setDeleteConfirmation({
      isOpen: true,
      elementId,
      elementTitle,
    });
  };

  // Delete element
  const handleDeleteElement = (elementId: string) => {
    // Immediately remove the element from the DOM by updating state
    const updatedElements = elements.filter((el) => el.id !== elementId);

    // Update state with the filtered elements
    setElements(updatedElements);

    // Clear selected element if it was the deleted one
    if (selectedElement === elementId) {
      setSelectedElement(null);
    }

    // Close confirmation modal
    setDeleteConfirmation({
      isOpen: false,
      elementId: null,
      elementTitle: null,
    });

    // Force a complete re-render of the grid
    setTimeout(() => {
      setGridKey((prev) => prev + 1); // Force grid re-render
    }, 50);

    // Auto-save removed - only save when Save Board is pressed
  };

  // Move element
  const handleMoveElement = (
    elementId: string,
    newPosition: { x: number; y: number }
  ) => {
    const element = elements.find((el) => el.id === elementId);
    if (!element) return;

    // Check if new position would cause overlap
    const wouldOverlap = elements.some(
      (el) =>
        el.id !== elementId &&
        newPosition.x < el.gridPosition.x + el.width &&
        newPosition.x + element.width > el.gridPosition.x &&
        newPosition.y < el.gridPosition.y + el.height &&
        newPosition.y + element.height > el.gridPosition.y
    );

    if (wouldOverlap) {
      // Find safe position
      const safePosition = findSafePosition(element, newPosition, elements);
      newPosition = safePosition;
    }

    setElements((prev) =>
      prev.map((el) =>
        el.id === elementId ? { ...el, gridPosition: newPosition } : el
      )
    );
  };

  // Find safe position for element to prevent overlap
  const findSafePosition = (
    element: BoardElement,
    desiredPosition: { x: number; y: number },
    allElements: BoardElement[]
  ): { x: number; y: number } => {
    let x = desiredPosition.x;
    let y = desiredPosition.y;
    let attempts = 0;
    const maxAttempts = 50;

    while (attempts < maxAttempts) {
      let canPlace = true;

      // Check if this position overlaps with any other element
      for (const otherElement of allElements) {
        if (otherElement.id === element.id) continue;

        if (
          x < otherElement.gridPosition.x + otherElement.width &&
          x + element.width > otherElement.gridPosition.x &&
          y < otherElement.gridPosition.y + otherElement.height &&
          y + element.height > otherElement.gridPosition.y
        ) {
          canPlace = false;
          break;
        }
      }

      if (canPlace) {
        return { x, y };
      }

      // Try to find a nearby safe position
      if (attempts % 4 === 0) {
        x = desiredPosition.x + Math.floor(attempts / 4);
      } else if (attempts % 4 === 1) {
        x = desiredPosition.x - Math.floor(attempts / 4);
      } else if (attempts % 4 === 2) {
        y = desiredPosition.y + Math.floor(attempts / 4);
      } else {
        y = desiredPosition.y - Math.floor(attempts / 4);
      }

      attempts++;
    }

    // Fallback: place at the bottom
    const maxY = Math.max(
      ...allElements.map((el) => el.gridPosition.y + el.height)
    );
    return { x: 0, y: maxY };
  };

  // Resize element
  const handleResize = (
    elementId: string,
    newWidth: number,
    newHeight: number
  ) => {
    const element = elements.find((el) => el.id === elementId);
    if (!element) return;

    // Check if new size would cause overlap
    const wouldOverlap = elements.some(
      (el) =>
        el.id !== elementId &&
        element.gridPosition.x < el.gridPosition.x + el.width &&
        element.gridPosition.x + newWidth > el.gridPosition.x &&
        element.gridPosition.y < el.gridPosition.y + el.height &&
        element.gridPosition.y + newHeight > el.gridPosition.y
    );

    if (wouldOverlap) {
      // Try to find a safe size or position
      const safeSize = findSafeSize(element, newWidth, newHeight, elements);
      newWidth = safeSize.width;
      newHeight = safeSize.height;
    }

    setElements((prev) =>
      prev.map((el) =>
        el.id === elementId ? { ...el, width: newWidth, height: newHeight } : el
      )
    );
  };

  // Find safe size for element to prevent overlap
  const findSafeSize = (
    element: BoardElement,
    desiredWidth: number,
    desiredHeight: number,
    allElements: BoardElement[]
  ): { width: number; height: number } => {
    let width = desiredWidth;
    let height = desiredHeight;

    // Try reducing size until no overlap
    while (width > resizeConfig.minW || height > resizeConfig.minH) {
      let canResize = true;

      for (const otherElement of allElements) {
        if (otherElement.id === element.id) continue;

        if (
          element.gridPosition.x <
            otherElement.gridPosition.x + otherElement.width &&
          element.gridPosition.x + width > otherElement.gridPosition.x &&
          element.gridPosition.y <
            otherElement.gridPosition.y + otherElement.height &&
          element.gridPosition.y + height > otherElement.gridPosition.y
        ) {
          canResize = false;
          break;
        }
      }

      if (canResize) {
        return { width, height };
      }

      // Reduce size gradually
      if (width > resizeConfig.minW) width--;
      if (height > resizeConfig.minH) height--;
    }

    // Return minimum size if no safe size found
    return { width: resizeConfig.minW, height: resizeConfig.minH };
  };

  // Toggle element visibility
  const toggleElementVisibility = (elementId: string) => {
    setElements((prev) =>
      prev.map((el) =>
        el.id === elementId ? { ...el, isVisible: !el.isVisible } : el
      )
    );
  };

  // Duplicate element
  const duplicateElement = (elementId: string) => {
    const elementToDuplicate = elements.find((el) => el.id === elementId);
    if (elementToDuplicate) {
      // Place duplicate below the original
      const position = {
        x: elementToDuplicate.gridPosition.x,
        y: elementToDuplicate.gridPosition.y + elementToDuplicate.height,
      };

      // Generate unique ID for duplicated element
      const uniqueId = `${
        elementToDuplicate.type
      }-copy-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      const newElement: BoardElement = {
        ...elementToDuplicate,
        id: uniqueId,
        title: `${elementToDuplicate.title} (Copy)`,
        gridPosition: position,
      };

      setElements((prev) => [...prev, newElement]);
    }
  };

  // Share board
  const handleShare = () => {
    setIsSharing(true);
  };

  // Copy shareable link
  const handleCopyLink = async () => {
    // Use the actual public key from the board data
    const publicKey = boardData?.public_key;
    if (!publicKey) {
      alert("Board must be saved and made public first");
      return;
    }

    const shareableUrl = `${window.location.origin}/dashboard/board/public/${publicKey}`;
    try {
      await navigator.clipboard.writeText(shareableUrl);
      setIsLinkCopied(true);
      setTimeout(() => setIsLinkCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy link:", err);
    }
  };

  // Email validation
  const validateEmail = (email: string): string | null => {
    if (!email) return null;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return "Please enter a valid email address";
    }
    return null;
  };

  const validateAllEmails = (): boolean => {
    return invitedUsers.every(
      (user) => !user.email || !validateEmail(user.email)
    );
  };

  // Update invited user
  const updateUser = (
    index: number,
    field: "email" | "permission",
    value: string
  ) => {
    setInvitedUsers((prev) =>
      prev.map((user, i) => (i === index ? { ...user, [field]: value } : user))
    );
  };

  // Add new user
  const addUser = () => {
    setInvitedUsers((prev) => [
      ...prev,
      { email: "", permission: "viewer", status: "pending" },
    ]);
  };

  // Remove user
  const removeUser = (index: number) => {
    setInvitedUsers((prev) => prev.filter((_, i) => i !== index));
  };

  // Handle send invites
  const handleSendInvites = async () => {
    setIsSendingInvites(true);

    try {
      // Validate emails
      if (!validateAllEmails()) {
        // alert('Please fix all email validation errors before sending invites.');
        return;
      }
      if (invitedUsers.some((user) => user.email.trim() === "")) {
        // alert('Please fill in all email addresses or remove empty fields.');
        return;
      }

      const validUsers = invitedUsers
        .filter((u) => u.email.trim() !== "")
        .map((u) => ({
          email: u.email.trim(),
          role:
            u.permission === "owner"
              ? "owner"
              : u.permission === "editor"
              ? "editor"
              : "viewer",
          can_edit: u.permission === "owner" || u.permission === "editor",
          can_duplicate: u.permission === "owner" || u.permission === "editor",
        }));

      // Get board ID
      let boardId = boardData?.id;
      if (!boardId) {
        // Save the board first if it doesn't have an ID
        const savedBoard = await saveBoard();
        boardId = savedBoard.id;
      }

      const privateUrl = `${window.location.origin}/dashboard/board/private/${boardId}`;

      // Build payload for restricted mode
      const payload = {
        shareMode: "restricted",
        boardTitle: boardData?.board_name || "Dashboard Board",
        boardUrl: privateUrl,
        invitedUsers: validUsers,
      };

      // Send invites using the new board-invites API
      const res = await fetch("/api/board-invites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data?.message || "Failed to send invites");
      }

      // Update board_shares table for each invited user
      const permissionPromises = validUsers.map(async (user) => {
        try {
          const payload = {
            board_id: boardId,
            grantee_email: user.email,
            role: user.role,
            can_edit: user.can_edit,
            can_duplicate: user.can_duplicate,
          };

          const permissionRes = await fetch("/api/board-permissions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });

          const permissionData = await permissionRes.json();
          if (!permissionRes.ok || !permissionData.success) {
            console.error(
              `Failed to update permissions for ${user.email}:`,
              permissionData.error
            );
            return {
              email: user.email,
              success: false,
              error: permissionData.error,
            };
          }
          return { email: user.email, success: true };
        } catch (error) {
          console.error(`Error updating permissions for ${user.email}:`, error);
          return {
            email: user.email,
            success: false,
            error: error instanceof Error ? error.message : "Unknown error",
          };
        }
      });

      // Wait for all permission updates to complete
      const permissionResults = await Promise.all(permissionPromises);
      const failedPermissions = permissionResults.filter(
        (result) => !result.success
      );

      if (failedPermissions.length > 0) {
        console.warn("Some permission updates failed:", failedPermissions);
      }

      // Persist sharing metadata via auto-save mechanism
      try {
        const evt = new CustomEvent("autoSaveBoard", {
          detail: {
            shareMode: "restricted",
            invitedUsers: validUsers,
          },
        });
        window.dispatchEvent(evt);
      } catch (dispatchError) {
        console.warn(
          "[Share] Failed to dispatch autoSaveBoard:",
          dispatchError
        );
      }

      // alert(`Invites sent to ${validUsers.length} people`);
      setInvitesSent(true);
    } catch (error) {
      console.error("Error sending invites:", error);
      // alert('Failed to send invites');
    } finally {
      setIsSendingInvites(false);
    }
  };

  // Handle make public
  const handleMakePublic = async () => {
    setIsSendingInvites(true);
    try {
      // First save the board if it doesn't have an ID
      let boardId = boardData?.id;

      console.log("🔍 Current boardData:", boardData);
      console.log("🔍 Board ID from boardData:", boardId);

      if (!boardId) {
        console.log("⚠️ No board ID found, saving board first...");
        // Save the board first using the saveBoard function
        const savedBoard = await saveBoard();
        boardId = savedBoard.id;
        console.log("💾 Board saved with ID:", boardId);
      } else {
        console.log("✅ Using existing board ID:", boardId);
      }

      // Make the board public
      console.log("🔗 Making board public with boardId:", boardId);
      const response = await fetch("/api/saved-boards/public-toggle", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          boardId: boardId,
          makePublic: true,
        }),
      });

      const result = await response.json();
      console.log("🔗 Make public API response:", result);

      if (result.success) {
        console.log("✅ Board made public successfully:", result.data);
        setBoardMadePublic(true);
        // Update board data with the new public key and public status
        const updatedBoardData = {
          ...result.data.board,
          public_key: result.data.publicKey,
          is_public: true,
        };
        console.log("📝 Updated board data:", updatedBoardData);
        setBoardData(updatedBoardData);
        setPublicLink(result.data.publicKey);

        // Also update the dashboardData if it exists
        if (dashboardData) {
          dashboardData.is_public = true;
          dashboardData.public_key = result.data.publicKey;
          console.log("📝 Updated dashboard data:", dashboardData);
        }

        // Don't close the popup - let user see the success message and copy link
        // setIsSharing(false);
      } else {
        console.error("❌ Failed to make board public:", result.error);
        throw new Error(result.error || "Failed to make board public");
      }
    } catch (error) {
      console.error("Error making board public:", error);
      alert(
        error instanceof Error ? error.message : "Failed to make board public"
      );
    } finally {
      setIsSendingInvites(false);
    }
  };

  // Close share popup
  const closeSharePopup = () => {
    setIsSharing(false);
    // Only reset sharing state if board is not already public
    if (!dashboardData?.is_public) {
      setShareMode("restricted");
      setInvitedUsers([{ email: "", permission: "viewer", status: "pending" }]);
      setBoardMadePublic(false);
      setInvitesSent(false);
    }
  };

  // Get unique categories
  const categories = useMemo(
    () => [
      "all",
      ...Array.from(
        new Set(elements.map((el) => el.category || "Uncategorized"))
      ),
    ],
    [elements]
  );

  // Log grid state whenever elements change
  useEffect(() => {
    if (elements.length > 0) {
      console.log("Grid elements updated:", elements.length);
    }
  }, [elements.length]);

  // Enhanced grid state logging with overlap detection
  // useEffect(() => {
  //   if (elements.length > 0) {
  //     logGridState();
  //     // Check for any overlap issues
  //     const hasOverlap = checkForOverlaps(elements);
  //     if (hasOverlap) {
  //       console.warn("Grid overlap detected - attempting to fix...");
  //       const fixedElements = fixGridOverlaps(elements);
  //       setElements(fixedElements);
  //     }
  //   }
  // }, [elements.length]);

  // Command palette keyboard event handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only trigger on / key when not in an input field and user can edit
      if (e.key === "/" && !isCommandPaletteOpen && canUserEdit) {
        const target = e.target as HTMLElement;
        if (target.tagName !== "INPUT" && target.tagName !== "TEXTAREA") {
          e.preventDefault();

          // Use center of screen for command palette position
          const currentPosition = {
            x: window.innerWidth / 2,
            y: window.innerHeight / 2,
          };

          setCommandPalettePosition(currentPosition);
          setIsCommandPaletteOpen(true);
        }
      }

      // Save shortcut (Ctrl+S) when user can edit
      if (e.ctrlKey && e.key === "s" && canUserEdit) {
        const target = e.target as HTMLElement;
        if (target.tagName !== "INPUT" && target.tagName !== "TEXTAREA") {
          e.preventDefault();
          saveBoard();
        }
      }

      // Refresh constraints shortcut (Ctrl+R) when not in public view mode
      // if (e.ctrlKey && e.key === "r" && !localIsPublicView) {
      //   const target = e.target as HTMLElement;
      //   if (target.tagName !== "INPUT" && target.tagName !== "TEXTAREA") {
      //     e.preventDefault();
      //     refreshAllElementConstraints();
      //   }
      // }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [
    isCommandPaletteOpen,
    localIsPublicView,
    saveBoard,
    refreshAllElementConstraints,
  ]);

  // Function to check for grid overlaps
  const checkForOverlaps = (gridElements: BoardElement[]): boolean => {
    for (let i = 0; i < gridElements.length; i++) {
      for (let j = i + 1; j < gridElements.length; j++) {
        const element1 = gridElements[i];
        const element2 = gridElements[j];

        if (
          element1.gridPosition.x < element2.gridPosition.x + element2.width &&
          element1.gridPosition.x + element1.width > element2.gridPosition.x &&
          element1.gridPosition.y < element2.gridPosition.y + element2.height &&
          element1.gridPosition.y + element1.height > element2.gridPosition.y
        ) {
          return true; // Overlap detected
        }
      }
    }
    return false;
  };

  // Function to fix grid overlaps
  const fixGridOverlaps = (gridElements: BoardElement[]): BoardElement[] => {
    const fixedElements = [...gridElements];

    for (let i = 0; i < fixedElements.length; i++) {
      for (let j = i + 1; j < fixedElements.length; j++) {
        const element1 = fixedElements[i];
        const element2 = fixedElements[j];

        // Check if elements overlap
        if (
          element1.gridPosition.x < element2.gridPosition.x + element2.width &&
          element1.gridPosition.x + element1.width > element2.gridPosition.x &&
          element1.gridPosition.y < element2.gridPosition.y + element2.height &&
          element1.gridPosition.y + element1.height > element2.gridPosition.y
        ) {
          // Fix overlap by moving element2 to a safe position
          const safeY = element1.gridPosition.y + element1.height;
          fixedElements[j] = {
            ...element2,
            gridPosition: { ...element2.gridPosition, y: safeY },
          };
        }
      }
    }

    return fixedElements;
  };

  // Filter elements based on category and visibility
  const filteredElements = useMemo(
    () =>
      elements.filter((el) => {
        const categoryMatch =
          selectedCategory === "all" || el.category === selectedCategory;
        const visibilityMatch = showHiddenElements || el.isVisible;
        return categoryMatch && visibilityMatch;
      }),
    [elements, selectedCategory, showHiddenElements]
  );

  // Filter block options based on search query and category
  const filteredBlockOptions = useMemo(
    (): BlockOptionWithState[] =>
      blockOptions
        .filter((option) => {
          const matchesSearch =
            option.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
            option.description
              .toLowerCase()
              .includes(searchQuery.toLowerCase());
          const matchesCategory =
            selectedCategory === "all" || option.category === selectedCategory;
          return matchesSearch && matchesCategory;
        })
        .map((option) => {
          // Check if this element type is already added
          const isAlreadyAdded = elements.some(
            (element) => element.type === option.type
          );
          return {
            ...option,
            isAlreadyAdded,
          };
        }),
    [searchQuery, selectedCategory, elements]
  );

  // Group block options by category
  const groupedBlockOptions = useMemo(() => {
    const groups: Record<string, BlockOptionWithState[]> = {};
    filteredBlockOptions.forEach((option) => {
      const category = option.category || "content";
      if (!groups[category]) {
        groups[category] = [];
      }
      groups[category].push(option);
    });
    return groups;
  }, [filteredBlockOptions]);

  // Render element content based on type
  const renderElementContent = (element: BoardElement) => {
    return (
      <Suspense
        fallback={
          <div className="flex items-center justify-center h-full bg-secondary rounded-lg">
            <div className="text-center text-muted-foreground dark:text-muted-foreground">
              <BarChart3 className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Loading...</p>
            </div>
          </div>
        }
      >
        <BoardBlockRenderer
          element={element}
          onUpdate={(updatedElement) => {
            setElements((prev) =>
              prev.map((el) =>
                el.id === updatedElement.id ? updatedElement : el
              )
            );
          }}
          isEditSidebarOpen={openEditSidebar === element.id}
          onEditSidebarChange={(isOpen) =>
            handleEditSidebarChange(element.id, isOpen)
          }
          onDelete={(elementId) => handleDeleteElement(elementId)}
        />
      </Suspense>
    );
  };

  // Enhanced layout change handler for smooth live rearrangement
  const handleLayoutChange = (currentLayout: any, allLayouts: any) => {
    // For live rearrangement, we want to update positions immediately
    // without aggressive overlap prevention that could interfere with smooth animations
    const newElements = elements.map((element) => {
      const layoutItem = currentLayout.find(
        (item: any) => item.i === element.id
      );
      if (layoutItem) {
        return {
          ...element,
          gridPosition: { x: layoutItem.x, y: layoutItem.y },
          width: layoutItem.w,
          height: layoutItem.h,
        };
      }
      return element;
    });

    setElements(newElements);

    // Auto-save removed - only save when Save Board is pressed
  };

  // Function to validate and fix layout to prevent overlap
  const validateAndFixLayout = (layout: any[]): any[] => {
    const fixedLayout = [...layout];

    // Check for overlaps and fix them
    for (let i = 0; i < fixedLayout.length; i++) {
      for (let j = i + 1; j < fixedLayout.length; j++) {
        const item1 = fixedLayout[i];
        const item2 = fixedLayout[j];

        // Check if items overlap
        if (
          item1.x < item2.x + item2.w &&
          item1.x + item1.w > item2.x &&
          item1.y < item2.y + item2.h &&
          item1.y + item1.h > item2.y
        ) {
          // Fix overlap by moving item2 to a safe position
          const safeY = item1.y + item1.h;
          fixedLayout[j] = {
            ...item2,
            y: safeY,
          };
        }
      }
    }

    return fixedLayout;
  };

  // Enhanced resize feedback with visual indicators
  const handleResizeStart = (
    layout: any,
    oldItem: any,
    newItem: any,
    placeholder: any,
    e: any,
    element: any
  ) => {
    // Add resizing class to the grid container
    const gridContainer = document.querySelector(".react-grid-layout");
    if (gridContainer) {
      gridContainer.classList.add("resizing");
    }
  };

  // Enhanced drag start handler for smooth live rearrangement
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

  // Enhanced drag stop handler for final layout validation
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

    // Validate final layout to prevent any overlap
    const finalLayout = validateAndFixLayout(layout);

    // Update elements with validated positions
    const newElements = elements.map((el) => {
      const layoutItem = finalLayout.find((item: any) => item.i === el.id);
      if (layoutItem) {
        return {
          ...el,
          gridPosition: { x: layoutItem.x, y: layoutItem.y },
          width: layoutItem.w,
          height: layoutItem.h,
        };
      }
      return el;
    });

    setElements(newElements);

    // Auto-save removed - only save when Save Board is pressed
  };

  const handleResizeStop = (
    layout: any,
    oldItem: any,
    newItem: any,
    placeholder: any,
    e: any,
    element: any
  ) => {
    // Remove resizing class from the grid container
    const gridContainer = document.querySelector(".react-grid-layout");
    if (gridContainer) {
      gridContainer.classList.remove("resizing");
    }

    // Find the current element to get its specific constraints
    const currentElement = elements.find((el) => el.id === newItem.i);
    const blockOption = blockOptions.find(
      (opt) => opt.type === currentElement?.type
    );

    // Always prioritize blockOptions constraints over saved element constraints
    // This ensures that when you update blockOptions, changes are immediately reflected
    const minW = blockOption?.minWidth || resizeConfig.minW;
    const maxW = blockOption?.maxWidth || resizeConfig.maxW;
    const minH = blockOption?.minHeight || resizeConfig.minH;
    const maxH = blockOption?.maxHeight || resizeConfig.maxH;

    // Ensure final dimensions respect constraints
    const finalWidth = Math.max(minW, Math.min(maxW, newItem.w));
    const finalHeight = Math.max(minH, Math.min(maxH, newItem.h));

    // Update the element with final constrained dimensions
    setElements((prev) =>
      prev.map((el) =>
        el.id === newItem.i
          ? { ...el, width: finalWidth, height: finalHeight }
          : el
      )
    );
  };

  // Enhanced resize with snap-to-grid and element-specific constraints
  const handleResizeWithSnap = (
    layout: any,
    oldItem: any,
    newItem: any,
    placeholder: any,
    e: any,
    element: any
  ) => {
    // Snap to grid (ensure dimensions are multiples of 1)
    const snappedWidth = Math.round(newItem.w);
    const snappedHeight = Math.round(newItem.h);

    // Find the current element to get its specific constraints
    const currentElement = elements.find((el) => el.id === newItem.i);
    const blockOption = blockOptions.find(
      (opt) => opt.type === currentElement?.type
    );

    // Always prioritize blockOptions constraints over saved element constraints
    // This ensures that when you update blockOptions, changes are immediately reflected
    const minW = blockOption?.minWidth || resizeConfig.minW;
    const maxW = blockOption?.maxWidth || resizeConfig.maxW;
    const minH = blockOption?.minHeight || resizeConfig.minH;
    const maxH = blockOption?.maxHeight || resizeConfig.maxH;

    // Apply element-specific constraints
    const constrainedWidth = Math.max(minW, Math.min(maxW, snappedWidth));
    const constrainedHeight = Math.max(minH, Math.min(maxH, snappedHeight));

    // Update placeholder with constrained dimensions
    if (placeholder) {
      placeholder.w = constrainedWidth;
      placeholder.h = constrainedHeight;
    }

    // Update the element in real-time
    setElements((prev) =>
      prev.map((el) =>
        el.id === newItem.i
          ? { ...el, width: constrainedWidth, height: constrainedHeight }
          : el
      )
    );
  };

  // Quick resize presets for common dimensions with element-specific constraints
  const quickResizeElement = (
    elementId: string,
    preset: "small" | "medium" | "large" | "wide" | "tall"
  ) => {
    const presets = {
      small: { width: 3, height: 2 },
      medium: { width: 6, height: 4 },
      large: { width: 8, height: 6 },
      wide: { width: 10, height: 3 },
      tall: { width: 4, height: 8 },
    };

    const newSize = presets[preset];

    // Find the current element to get its specific constraints
    const currentElement = elements.find((el) => el.id === elementId);
    const blockOption = blockOptions.find(
      (opt) => opt.type === currentElement?.type
    );

    // Always prioritize blockOptions constraints over saved element constraints
    // This ensures that when you update blockOptions, changes are immediately reflected
    const minW = blockOption?.minWidth || resizeConfig.minW;
    const maxW = blockOption?.maxWidth || resizeConfig.maxW;
    const minH = blockOption?.minHeight || resizeConfig.minH;
    const maxH = blockOption?.maxHeight || resizeConfig.maxH;

    // Apply constraints to the preset size
    const constrainedWidth = Math.max(minW, Math.min(maxW, newSize.width));
    const constrainedHeight = Math.max(minH, Math.min(maxH, newSize.height));

    setElements((prev) =>
      prev.map((el) =>
        el.id === elementId
          ? { ...el, width: constrainedWidth, height: constrainedHeight }
          : el
      )
    );
  };

  const categoryLabels = {
    content: "Content",
    financial: "Financial Data",
    analytics: "Analytics",
    "gl-accounts": "GL Accounts",
    kpi: "KPI Analytics",
  };

  return (
    <>
      {/* Hidden data status element for debugging */}
      <div
        id="board-data-status"
        data-financial-data={financialData ? JSON.stringify(financialData) : ""}
        data-periods={financialData ? Object.keys(financialData).length : 0}
        data-selected-period={JSON.stringify(selectedPeriod)}
        className="hidden"
        aria-hidden="true"
      />

      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={handleCommandPaletteClose}
        onSelect={handleCommandPaletteSelect}
        blockOptions={blockOptions}
        position={commandPalettePosition}
      />
      <style jsx global>{`
        .react-grid-layout {
          position: relative;
          transition: height 200ms ease;
        }
        .react-grid-item {
          transition: all 200ms ease;
          transition-property: left, top, width, height;
        }
        .react-grid-item.cssTransforms {
          transition-property: transform, width, height;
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
          background: #0074c7;
          opacity: 0.2;
          transition-duration: 100ms;
          z-index: 2;
          border-radius: 4px;
          -webkit-user-select: none;
          -moz-user-select: none;
          -ms-user-select: none;
          -o-user-select: none;
          user-select: none;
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
        .react-resizable-handle.se {
          bottom: 0;
          right: 0;
          cursor: se-resize;
        }
        .react-resizable-handle.sw {
          bottom: 0;
          left: 0;
          cursor: sw-resize;
        }
        .react-resizable-handle.ne {
          top: 0;
          right: 0;
          cursor: ne-resize;
        }
        .react-resizable-handle.nw {
          top: 0;
          left: 0;
          cursor: nw-resize;
        }
        .react-resizable-handle.s {
          bottom: 0;
          left: 50%;
          transform: translateX(-50%);
          cursor: s-resize;
        }
        .react-resizable-handle.n {
          top: 0;
          left: 50%;
          transform: translateX(-50%);
          cursor: n-resize;
        }
        .react-resizable-handle.e {
          right: 0;
          top: 50%;
          transform: translateY(-50%);
          cursor: e-resize;
        }
        .react-resizable-handle.w {
          left: 0;
          top: 50%;
          transform: translateY(-50%);
          cursor: w-resize;
        }

        /* Public View Mode Styles */
        .public-view-mode .react-grid-item {
          cursor: default !important;
        }
        .public-view-mode .react-grid-item:hover {
          transform: none !important;
        }
        .public-view-mode .react-resizable-handle {
          display: none !important;
        }

        /* Ensure internal elements remain interactive in public view */
        .public-view-mode .element-wrapper {
          pointer-events: auto !important;
        }
        .public-view-mode .element-wrapper * {
          pointer-events: auto !important;
        }
        .public-view-mode .element-wrapper .react-grid-item {
          pointer-events: none !important; /* Prevent grid item from capturing events */
        }

        /* Static Layout Styles for Public View */
        .public-view-mode .static-layout-container {
          position: relative !important;
          overflow: visible !important;
        }
        .public-view-mode .static-layout-container .absolute {
          position: absolute !important;
          transform: none !important;
          transition: none !important;
          will-change: auto !important;
        }
      `}</style>
      <div
        className={`board-container relative min-h-screen bg-muted dark:bg-gray-900 ${
          localIsPublicView ? "public-view-mode" : ""
        }`}
      >
        {/* Header Status and Controls - This will be populated by the unified header */}
        <div className="hidden">
          {/* This div is hidden but contains the data that will be used by the unified header */}
          <div
            id="board-data-status"
            data-loading={loadingFinancialData}
            data-error={errorFinancialData}
            data-periods={financialData ? Object.keys(financialData).length : 0}
            data-financialdata={
              financialData ? JSON.stringify(financialData) : ""
            }
          ></div>
          {/* Debug logging for data status */}
          {financialData && (
            <script
              dangerouslySetInnerHTML={{
                __html: `
                  console.log('Board data status updated:', {
                    loading: ${loadingFinancialData},
                    error: ${
                      errorFinancialData ? `'${errorFinancialData}'` : "null"
                    },
                    periods: ${Object.keys(financialData).length},
                    dataKeys: ${JSON.stringify(Object.keys(financialData))}
                  });
                  // Call global function to update time window
                  if (window.updateBoardTimeWindow) {
                    window.updateBoardTimeWindow(${JSON.stringify(
                      financialData
                    )});
                  }
                `,
              }}
            />
          )}

          {/* Hidden save status element for the board page */}
          <div
            id="board-save-status"
            data-saving={isSaving.toString()}
            data-status={saveStatus}
            data-error={saveStatus === "error" ? "Save failed" : ""}
            className="hidden"
          ></div>
        </div>

        {/* Main Board Area */}
        <div className="p-6">
          {/* View-Only Mode Banner */}
          {!canUserEdit && !localIsPublicView && (
            <div className="mb-4 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <span className="text-sm font-medium text-amber-800 dark:text-amber-200">
                  View-Only Mode
                </span>
                <span className="text-sm text-amber-700 dark:text-amber-300">
                  You can view this dashboard but cannot make changes.
                </span>
              </div>
            </div>
          )}
          {/* Save Status Indicator - Commented out */}
          {/* {!localIsPublicView && (
            <div className="mb-4 p-3 border rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  {saveStatus === "saving" && (
                    <div className="flex items-center text-blue-600 dark:text-blue-400 text-sm">
                      <svg
                        className="h-4 w-4 mr-2 animate-spin"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      <span>Saving board...</span>
                    </div>
                  )}
                  {saveStatus === "saved" && (
                    <div className="flex items-center text-green-600 dark:text-green-400 text-sm">
                      <svg
                        className="h-4 w-4 mr-2"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M5 13l4 4L19 7"
                        ></path>
                      </svg>
                      <span>Board saved successfully!</span>
                    </div>
                  )}
                  {saveStatus === "error" && (
                    <div className="flex items-center text-red-600 dark:text-red-400 text-sm">
                      <svg
                        className="h-4 w-4 mr-2"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        ></path>
                      </svg>
                      <span>Save failed. Please try again.</span>
                    </div>
                  )}
                  {saveStatus === "idle" && (
                    <div className="text-muted-foreground text-sm"></div>
                  )}
                </div>
                <div className="flex items-center space-x-4">
                  <Button
                    onClick={refreshAllElementConstraints}
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    title="Refresh element constraints from latest blockOptions (Ctrl+R)"
                  >
                    <svg
                      className="h-3 w-3 mr-1"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                      />
                    </svg>
                    Refresh Constraints
                  </Button>
                  <div className="text-xs text-muted-foreground">
                    Ctrl+S to save
                  </div>
                </div>
              </div>
            </div>
          )} */}

          {/* Loading State */}
          {loadingFinancialData && (
            <div className="flex items-center justify-center h-64">
              <div className="flex flex-col items-center space-y-6">
                {/* Sophisticated loading animation with three dots */}
                <div className="relative w-16 h-16">
                  {/* Outer ring */}
                  <div className="absolute inset-0 rounded-full border-2 border-border"></div>

                  {/* Animated ring */}
                  <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#0074C7] border-r-[#59C1E8] animate-spin"></div>

                  {/* Inner pulsing dots */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="flex gap-1">
                      <div
                        className="w-2.5 h-2.5 rounded-full bg-[#0074C7] animate-pulse"
                        style={{
                          animationDelay: "0ms",
                          animationDuration: "1500ms",
                        }}
                      ></div>
                      <div
                        className="w-2.5 h-2.5 rounded-full bg-[#59C1E8] animate-pulse"
                        style={{
                          animationDelay: "150ms",
                          animationDuration: "1500ms",
                        }}
                      ></div>
                      <div
                        className="w-2.5 h-2.5 rounded-full bg-[#FFC615] animate-pulse"
                        style={{
                          animationDelay: "300ms",
                          animationDuration: "1500ms",
                        }}
                      ></div>
                    </div>
                  </div>

                  {/* Subtle shadow */}
                  <div className="absolute inset-0 rounded-full shadow-lg opacity-20"></div>
                </div>

                {/* Loading text */}
                <div className="text-center">
                  {/* <p className="font-medium text-[#081D40] tracking-wide text-lg">
                    Loading financial dashboard...
                  </p> */}
                  {/* <div className="flex justify-center mt-2 gap-1">
                    <div className="w-1 h-1 rounded-full bg-[#0074C7] animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-1 h-1 rounded-full bg-[#59C1E8] animate-bounce" style={{ animationDelay: '100ms' }}></div>
                    <div className="w-1 h-1 rounded-full bg-[#FFC615] animate-bounce" style={{ animationDelay: '200ms' }}></div>
                  </div> */}
                </div>
              </div>
            </div>
          )}

          {/* Error State */}
          {errorFinancialData && (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <AlertCircle className="h-12 w-12 text-red-600 dark:text-red-400 mx-auto mb-4" />
                <p className="text-red-600 dark:text-red-400 mb-4">
                  Failed to load financial data
                </p>
                <Button onClick={refreshFinancialData} variant="outline">
                  Try Again
                </Button>
              </div>
            </div>
          )}

          {/* Board Content */}
          {financialData && !loadingFinancialData && (
            <div className="space-y-6 pb-16">
              {/* Grid Layout */}
              {elements.length > 0 ? (
                <>
                  {/* Public View Mode - Static Layout */}
                  {localIsPublicView ? (
                    <ResponsiveGridLayout
                      className="layout"
                      layouts={layouts}
                      breakpoints={breakpoints}
                      cols={cols}
                      rowHeight={rowHeight}
                      isDraggable={false}
                      isResizable={false}
                      useCSSTransforms={false}
                      measureBeforeMount={false}
                      compactType={null}
                      preventCollision={true}
                      // draggableHandle={null}
                      draggableCancel=".element-wrapper" // Only cancel dragging on the wrapper, not internal elements
                      onDragStart={() => false}
                      onDrag={() => false}
                      onDragStop={() => false}
                      onResizeStart={undefined}
                      onResize={undefined}
                      onResizeStop={undefined}
                      onDrop={undefined}
                    >
                      {elements.map((element) => (
                        <div
                          key={element.id}
                          data-element-id={element.id}
                          data-element-type={element.type}
                          className="element-wrapper h-full w-full"
                          style={{
                            position: "absolute",
                            overflow: "hidden",
                            margin: 0,
                            padding: 0,
                            zIndex: 1,
                            pointerEvents: "none", // Prevent mouse events (including drag)
                          }}
                        >
                          <div className="h-full w-full">
                            {renderElementContent(element)}
                          </div>
                        </div>
                      ))}
                    </ResponsiveGridLayout>
                  ) : (
                    /* Edit Mode - Interactive Grid Layout */
                    <ResponsiveGridLayout
                      autoSize={true}
                      className="layout"
                      layouts={layouts}
                      breakpoints={breakpoints}
                      cols={cols}
                      rowHeight={rowHeight}
                      onLayoutChange={(layout, allLayouts) => {
                        setLayouts(allLayouts);
                      }}
                      onResizeStart={handleResizeStart}
                      onResize={handleResizeWithSnap}
                      onResizeStop={handleResizeStop}
                      onDragStart={handleDragStart}
                      onDragStop={handleDragStop}
                      isDraggable={canUserEdit}
                      isResizable={canUserEdit}
                      resizeHandles={[
                        "se",
                        "sw",
                        "ne",
                        "nw",
                        "s",
                        "n",
                        "e",
                        "w",
                      ]}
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
                      key={`grid-${elements.length}-${gridKey}`}
                    >
                      {elements.map((element) => (
                        <div
                          key={element.id}
                          className="group relative hover:shadow-md transition-all duration-200 overflow-hidden"
                          data-element-id={element.id}
                          data-testid={`element-${element.id}`}
                        >
                          {/* Element Header */}
                          <div className="absolute top-2 right-2 z-50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-auto">
                            <div className="flex items-center space-x-1 bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-lg p-1 shadow-sm border border-border">
                              {/* Element Controls */}
                              <div className="flex items-center space-x-1">
                                {/* Edit Button - Commented out */}
                                {/* {!localIsPublicView && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                      handleEditElement(element.id)
                                    }
                                    className="h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors"
                                    title="Edit"
                                  >
                                    <Edit3 className="h-3 w-3" />
                                  </Button>
                                )} */}
                                {/* Feedback button - show for all users (edit and public view) */}
                                <div
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    e.nativeEvent.stopImmediatePropagation();
                                  }}
                                  onMouseDown={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                  }}
                                >
                                  <FeedbackButton
                                    feedbackType="component"
                                    targetId={element.id}
                                    targetName={element.title}
                                    variant="ghost"
                                    size="sm"
                                    iconOnly
                                    className="h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors mr-1"
                                  />
                                </div>

                                {/* Column config button - only show for income statement and balance sheet */}
                                {(element.type === "incomeStatement" ||
                                  element.type === "balanceSheet") && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      e.nativeEvent.stopImmediatePropagation();
                                      // Open column config drawer
                                      const event = new CustomEvent(
                                        "open-column-config",
                                        {
                                          detail: {
                                            elementId: element.id,
                                            elementType: element.type,
                                          },
                                        }
                                      );
                                      window.dispatchEvent(event);
                                    }}
                                    onMouseDown={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                    }}
                                    className="h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors"
                                    title="Column Configuration"
                                  >
                                    <Settings className="h-3 w-3" />
                                  </Button>
                                )}

                                {/* Edit button for elements with edit capability */}
                                {hasBlockEditCapability(element.type) && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      e.nativeEvent.stopImmediatePropagation();
                                      const shouldOpen =
                                        openEditSidebar !== element.id;
                                      console.log(
                                        "[Board] Edit button clicked:",
                                        {
                                          elementId: element.id,
                                          currentOpenSidebar: openEditSidebar,
                                          shouldOpen,
                                          elementType: element.type,
                                        }
                                      );
                                      handleEditSidebarChange(
                                        element.id,
                                        shouldOpen
                                      );
                                    }}
                                    onMouseDown={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                    }}
                                    className="h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors"
                                    title="Edit"
                                  >
                                    <Edit3 className="h-3 w-3" />
                                  </Button>
                                )}

                                {/* Edit drawer button for Top Revenue Accounts */}
                                {element.type === "topRevenueAccounts" && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      e.nativeEvent.stopImmediatePropagation();
                                      const event = new CustomEvent(
                                        "open-top-accounts-edit",
                                        {
                                          detail: {
                                            elementId: element.id,
                                          },
                                        }
                                      );
                                      window.dispatchEvent(event);
                                    }}
                                    onMouseDown={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                    }}
                                    className="h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors"
                                    title="Edit"
                                  >
                                    <Edit3 className="h-3 w-3" />
                                  </Button>
                                )}

                                {/* Edit drawer button for Top Expense Accounts */}
                                {element.type === "topExpenseAccounts" && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      e.nativeEvent.stopImmediatePropagation();
                                      const event = new CustomEvent(
                                        "open-top-accounts-edit",
                                        {
                                          detail: {
                                            elementId: element.id,
                                          },
                                        }
                                      );
                                      window.dispatchEvent(event);
                                    }}
                                    onMouseDown={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                    }}
                                    className="h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors"
                                    title="Edit"
                                  >
                                    <Edit3 className="h-3 w-3" />
                                  </Button>
                                )}

                                {/* Edit and delete buttons - only show for users with edit access */}
                                {canUserEdit && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      e.nativeEvent.stopImmediatePropagation();

                                      // Show delete confirmation instead of immediate deletion
                                      showDeleteConfirmation(
                                        element.id,
                                        element.title
                                      );
                                    }}
                                    onMouseDown={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                    }}
                                    className="h-6 w-6 p-0 text-xs hover:bg-red-50 dark:bg-red-900/20 dark:hover:bg-red-900/20 hover:text-red-600 dark:text-red-400 dark:hover:text-red-400 transition-colors"
                                    title="Delete"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                )}
                              </div>

                              {/* Size Controls - Commented out */}
                              {/* {!localIsPublicView && (
                                <div className="flex items-center space-x-1 border-l border-border pl-1">
                                  <div className="text-xs text-muted-foreground bg-secondary dark:bg-gray-600 px-2 py-1 rounded mb-1 text-center">
                                    {element.width}×{element.height}
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() =>
                                        quickResizeElement(element.id, "small")
                                      }
                                      className="h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors"
                                      title="Small (3×2)"
                                    >
                                      S
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() =>
                                        quickResizeElement(element.id, "medium")
                                      }
                                      className="h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors"
                                      title="Medium (6×4)"
                                    >
                                      M
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() =>
                                        quickResizeElement(element.id, "large")
                                      }
                                      className="h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors"
                                      title="Large (8×6)"
                                    >
                                      L
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() =>
                                        quickResizeElement(element.id, "wide")
                                      }
                                      className="h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors"
                                      title="Wide (10×3)"
                                    >
                                      W
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() =>
                                        quickResizeElement(element.id, "tall")
                                      }
                                      className="h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors"
                                      title="Tall (4×8)"
                                    >
                                      T
                                    </Button>
                                  </div>
                                </div>
                              )} */}

                              {/* Size Constraints Info */}
                              {/* <div className="flex items-center space-x-1 border-l border-border pl-1">
                                <div className="text-xs text-muted-foreground dark:text-muted-foreground bg-muted px-2 py-1 rounded">
                                  <span className="font-medium">
                                    Constraints:
                                  </span>
                                  <div className="text-[10px]">
                                    Min: {element.minWidth || "2"}×
                                    {element.minHeight || "2"}
                                  </div>
                                  <div className="text-[10px]">
                                    Max: {element.maxWidth || "12"}×
                                    {element.maxHeight || "8"}
                                  </div>
                                </div>
                              </div> */}
                            </div>
                          </div>

                          {/* Drag Handle - Floating above the component - Commented out */}
                          {/* {!localIsPublicView && (
                            <div className="absolute top-2 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all duration-200 z-10 drag-handle cursor-move">
                              <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-lg p-1 shadow-sm border border-border">
                                <Move className="h-4 w-4 text-muted-foreground hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400" />
                              </div>
                            </div>
                          )} */}

                          {/* Stable Wrapper Div - Prevents overlap and acts as grid container */}
                          <div
                            className="element-wrapper h-full w-full"
                            data-element-id={element.id}
                            data-element-type={element.type}
                            style={{
                              // Ensure wrapper doesn't interfere with grid positioning
                              position: "relative",
                              overflow: "hidden",
                              // Prevent any margin/padding that could cause overlap
                              margin: 0,
                              padding: 0,
                              // Ensure proper stacking context
                              zIndex: 1,
                            }}
                          >
                            {/* Pure Component Rendering - No extra containers */}
                            <div className="h-full w-full">
                              {renderElementContent(element)}
                            </div>
                          </div>
                        </div>
                      ))}
                    </ResponsiveGridLayout>
                  )}
                </>
              ) : (
                <div className="text-center py-16">
                  <div className="max-w-md mx-auto">
                    <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-secondary mb-4">
                      <Plus className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <h3 className="text-lg font-medium text-foreground mb-2">
                      No elements yet
                    </h3>
                    <p className="text-sm text-muted-foreground mb-6">
                      Get started by adding your first financial dashboard
                      element.
                    </p>
                    <Button
                      onClick={() => setIsAddingElement(true)}
                      className="bg-[#0074C7] hover:bg-[#0056a3] text-white"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Your First Element
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Enhanced Add Element Modal - Matching Report Editor */}
        {isAddingElement && canUserEdit && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-card rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-foreground">
                  Add New Element
                </h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsAddingElement(false)}
                  className="h-8 w-8 p-0"
                >
                  ×
                </Button>
              </div>

              {/* Search Bar */}
              <div className="mb-4">
                <input
                  type="text"
                  placeholder="Search for elements..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring bg-background text-foreground"
                />
              </div>

              {/* Category Filter */}
              <div className="mb-4">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="px-3 py-2 text-sm border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring bg-background text-foreground"
                >
                  <option value="all">All Categories</option>
                  {Object.entries(categoryLabels).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Block Options Grid */}
              <div className="overflow-y-auto max-h-[60vh]">
                {Object.entries(groupedBlockOptions).map(
                  ([category, options]) => (
                    <div key={category} className="mb-6">
                      <h4 className="text-sm font-semibold text-foreground mb-3 px-2 py-1 bg-secondary rounded">
                        {categoryLabels[
                          category as keyof typeof categoryLabels
                        ] || category}
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {options.map((option) => {
                          const IconComponent =
                            iconComponents[
                              option.icon as keyof typeof iconComponents
                            ] || BarChart3;
                          const isDisabled = option.isAlreadyAdded;
                          return (
                            <button
                              key={option.type}
                              onClick={() =>
                                !isDisabled && createNewElement(option.type)
                              }
                              disabled={isDisabled}
                              className={`flex flex-col items-start p-4 border-2 rounded-lg transition-colors text-left ${
                                isDisabled
                                  ? "border-gray-100 bg-muted cursor-not-allowed opacity-50"
                                  : "border-border hover:border-blue-300 hover:bg-blue-50 dark:bg-blue-900/20"
                              }`}
                            >
                              <div className="flex items-center gap-3 mb-3">
                                <div
                                  className={`p-2 rounded-lg ${
                                    isDisabled ? "bg-secondary" : "bg-secondary"
                                  }`}
                                >
                                  <IconComponent
                                    className={`h-5 w-5 ${
                                      isDisabled
                                        ? "text-muted-foreground"
                                        : "text-muted-foreground"
                                    }`}
                                  />
                                </div>
                                <div
                                  className={`text-sm font-medium ${
                                    isDisabled
                                      ? "text-muted-foreground"
                                      : "text-foreground"
                                  }`}
                                >
                                  {option.label}
                                  {isDisabled && (
                                    <span className="ml-2 text-xs text-muted-foreground bg-secondary px-2 py-1 rounded">
                                      Added
                                    </span>
                                  )}
                                </div>
                              </div>
                              <p
                                className={`text-xs leading-relaxed ${
                                  isDisabled ? "text-gray-400" : "text-gray-600"
                                }`}
                              >
                                {option.description}
                              </p>
                              <div
                                className={`mt-2 text-xs px-2 py-1 rounded ${
                                  isDisabled
                                    ? "text-gray-400 bg-gray-200"
                                    : "text-blue-600 bg-blue-50"
                                }`}
                              >
                                {option.defaultWidth}×{option.defaultHeight}{" "}
                                grid
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )
                )}
              </div>

              <div className="flex gap-2 justify-end mt-6 pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={() => setIsAddingElement(false)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Share Board Modal */}
        {isSharing && canUserEdit && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="w-[700px] max-w-[90vw] mx-4 bg-card shadow-2xl border-2 border-blue-200 dark:border-blue-800 dark:border-blue-400 rounded-lg">
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-semibold text-foreground">
                    Share Board
                  </h3>
                  <Button variant="ghost" size="icon" onClick={closeSharePopup}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                {/* Access Control Section */}
                <div className="mb-6">
                  <Label className="text-sm font-medium text-foreground mb-3 block">
                    Who has access
                  </Label>
                  <RadioGroup
                    value={shareMode}
                    onValueChange={(value: "restricted" | "public") =>
                      setShareMode(value)
                    }
                  >
                    <div className="flex items-center space-x-2 mb-2">
                      <RadioGroupItem value="restricted" id="restricted" />
                      <Label
                        htmlFor="restricted"
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <Lock className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm">
                          Restricted - Only people you invite
                        </span>
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="public" id="public" />
                      <Label
                        htmlFor="public"
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <Globe className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm">
                          Public - Anyone with the link can view
                        </span>
                      </Label>
                    </div>
                  </RadioGroup>
                </div>

                {/* Success Message for Public Boards */}
                {boardMadePublic && (
                  <div className="mb-6">
                    <Alert className="border-green-200 dark:border-green-800 dark:border-green-800 bg-green-50 dark:bg-green-900/20">
                      <Globe className="h-4 w-4 text-green-600 dark:text-green-400" />
                      <AlertDescription className="text-green-800 dark:text-green-300 dark:text-green-300">
                        <strong>Success!</strong> Your board is now public.
                        Anyone with the link can view it without signing in.
                      </AlertDescription>
                    </Alert>
                  </div>
                )}

                {/* Success Message for Private Invites */}
                {invitesSent && (
                  <div className="mb-6">
                    <Alert className="border-green-200 dark:border-green-800 dark:border-green-800 bg-green-50 dark:bg-green-900/20">
                      <Users className="h-4 w-4 text-green-600 dark:text-green-400" />
                      <AlertDescription className="text-green-800 dark:text-green-300 dark:text-green-300">
                        <strong>Success!</strong> Invites have been sent
                        successfully. Invited users will receive an email with
                        access to the board.
                      </AlertDescription>
                    </Alert>
                  </div>
                )}

                {/* User Management Section - Only show for restricted mode. */}
                {shareMode === "restricted" && (
                  <div className="mb-6">
                    <Label className="text-sm font-medium text-foreground mb-3 block">
                      Invite people
                    </Label>
                    <div className="space-y-4">
                      {invitedUsers.map((user, index) => (
                        <div key={index} className="space-y-2">
                          <div className="flex items-center gap-3">
                            <Input
                              type="email"
                              placeholder="Enter email address"
                              value={user.email}
                              onChange={(e) =>
                                updateUser(index, "email", e.target.value)
                              }
                              className={`flex-1 ${
                                validateEmail(user.email)
                                  ? "border-red-300 focus:border-red-500 focus:ring-red-200"
                                  : ""
                              }`}
                            />
                            <Select
                              value={user.permission}
                              onValueChange={(value) =>
                                updateUser(index, "permission", value)
                              }
                            >
                              <SelectTrigger className="w-32">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="viewer">
                                  <div className="flex items-center gap-2">
                                    <Eye className="w-4 h-4" />
                                    Viewer
                                  </div>
                                </SelectItem>
                                <SelectItem value="editor">
                                  <div className="flex items-center gap-2">
                                    <Edit className="w-4 h-4" />
                                    Editor
                                  </div>
                                </SelectItem>
                                <SelectItem value="owner">
                                  <div className="flex items-center gap-2">
                                    <Briefcase className="w-4 h-4" />
                                    Owner
                                  </div>
                                </SelectItem>
                              </SelectContent>
                            </Select>
                            {invitedUsers.length > 1 && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => removeUser(index)}
                                className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:bg-red-900/20"
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                          {validateEmail(user.email) && (
                            <div className="flex items-center gap-1 text-red-600 dark:text-red-400 text-xs">
                              <AlertCircle className="w-3 h-3" />
                              <span>{validateEmail(user.email)}</span>
                            </div>
                          )}
                        </div>
                      ))}
                      <Button variant="outline" size="sm" onClick={addUser}>
                        <Mail className="w-4 h-4" />
                        Add another person
                      </Button>
                    </div>
                  </div>
                )}

                {/* Link Section */}
                <div className="mb-6">
                  {boardMadePublic && (
                    <Button
                      onClick={handleCopyLink}
                      variant={isLinkCopied ? "default" : "outline"}
                      size="lg"
                      className="min-w-[200px]"
                    >
                      {isLinkCopied ? (
                        <>
                          <Check className="w-5 h-5" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="w-5 h-5" />
                          Copy Public Link
                        </>
                      )}
                    </Button>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex justify-end gap-3">
                  {shareMode === "public" && boardMadePublic ? (
                    <>
                      <Button onClick={closeSharePopup} variant="outline">
                        Close
                      </Button>
                      <Button onClick={closeSharePopup} variant="default">
                        Done
                      </Button>
                    </>
                  ) : shareMode === "restricted" && invitesSent ? (
                    <>
                      <Button onClick={closeSharePopup} variant="outline">
                        Close
                      </Button>
                      <Button onClick={closeSharePopup} variant="default">
                        Done
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button onClick={closeSharePopup} variant="outline">
                        Cancel
                      </Button>

                      {shareMode === "restricted" ? (
                        <Button
                          onClick={handleSendInvites}
                          disabled={isSendingInvites}
                          variant="default"
                        >
                          {isSendingInvites ? (
                            <>
                              <Loader2 className="w-4 h-4" />
                              Sending...
                            </>
                          ) : (
                            <>
                              <Mail className="w-4 h-4" />
                              Send Invites
                            </>
                          )}
                        </Button>
                      ) : (
                        <Button
                          onClick={handleMakePublic}
                          disabled={isSendingInvites}
                          variant="default"
                        >
                          {isSendingInvites ? (
                            <>
                              <Loader2 className="w-4 h-4" />
                              Making Public...
                            </>
                          ) : (
                            <>
                              <Globe className="w-4 h-4" />
                              Make Public
                            </>
                          )}
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {deleteConfirmation.isOpen && canUserEdit && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-card rounded-lg p-6 max-w-md w-full mx-4 shadow-xl border border-border">
              <div className="flex items-center space-x-3 mb-4">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                    <Trash2 className="h-5 w-5 text-red-600 dark:text-red-400" />
                  </div>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground text-foreground">
                    Delete Element
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    This action cannot be undone
                  </p>
                </div>
              </div>

              <div className="mb-6">
                <p className="text-foreground dark:text-gray-300">
                  Are you sure you want to delete{" "}
                  <span className="font-medium text-foreground">
                    "{deleteConfirmation.elementTitle}"
                  </span>
                  ?
                </p>
              </div>

              <div className="flex justify-end space-x-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setDeleteConfirmation({
                      isOpen: false,
                      elementId: null,
                      elementTitle: null,
                    });
                  }}
                  className="border-border text-foreground hover:bg-muted"
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => {
                    if (deleteConfirmation.elementId) {
                      handleDeleteElement(deleteConfirmation.elementId);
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

        {/* Template Save Modal */}
        {showSaveModal && isTemplate && !isTemplatePreview && templateData && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-card rounded-lg p-6 max-w-md w-full mx-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-foreground">
                  Save Dashboard
                </h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowSaveModal(false);
                    if (isTemplate) {
                      router.push("/dashboard/board");
                    }
                  }}
                  className="h-8 w-8 p-0"
                >
                  ×
                </Button>
              </div>

              <div className="space-y-4">
                {/* Dashboard Name */}
                <div>
                  <Label
                    htmlFor="boardName"
                    className="text-sm font-medium text-foreground"
                  >
                    Dashboard Name
                  </Label>
                  <div className="relative mt-1">
                    <Input
                      id="boardName"
                      value={saveFormData.boardName}
                      onChange={(e) =>
                        setSaveFormData((prev) => ({
                          ...prev,
                          boardName: e.target.value,
                        }))
                      }
                      className={`pr-10 ${
                        nameValidation.isValidating
                          ? "border-yellow-300 dark:border-yellow-600"
                          : nameValidation.isDuplicate
                          ? "border-red-300 dark:border-red-600"
                          : nameValidation.isValid
                          ? "border-green-300 dark:border-green-600"
                          : ""
                      }`}
                      placeholder="Enter dashboard name"
                    />
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                      {nameValidation.isValidating ? (
                        <div className="w-4 h-4 border-2 border-yellow-400 border-t-transparent rounded-full animate-spin"></div>
                      ) : nameValidation.isDuplicate ? (
                        <AlertCircle className="w-4 h-4 text-red-500" />
                      ) : nameValidation.isValid ? (
                        <Check className="w-4 h-4 text-green-500" />
                      ) : null}
                    </div>
                  </div>
                  {nameValidation.isValidating && (
                    <p className="text-sm text-yellow-600 mt-1">
                      Checking name availability...
                    </p>
                  )}
                  {nameValidation.isDuplicate && (
                    <p className="text-sm text-red-600 mt-1">
                      This name is already taken. Please choose a different
                      name.
                    </p>
                  )}
                  {nameValidation.isValid && !nameValidation.isValidating && (
                    <p className="text-sm text-green-600 mt-1">
                      Name is available!
                    </p>
                  )}
                </div>

                {/* Description */}
                <div>
                  <Label
                    htmlFor="description"
                    className="text-sm font-medium text-foreground"
                  >
                    Description
                  </Label>
                  <Input
                    id="description"
                    value={saveFormData.description}
                    onChange={(e) =>
                      setSaveFormData((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    className="mt-1"
                    placeholder="Enter description"
                  />
                </div>

                {/* Type (editable) */}
                <div>
                  <Label className="text-sm font-medium text-foreground">
                    Type
                  </Label>
                  <Select
                    value={saveFormData.type}
                    onValueChange={(value) =>
                      setSaveFormData((prev) => ({
                        ...prev,
                        type: value,
                        selectedValue: { id: "", name: "" }, // Reset value when type changes
                      }))
                    }
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select dashboard type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="accounts">Accounts</SelectItem>
                      <SelectItem value="classes">Classes</SelectItem>
                      <SelectItem value="departments">Departments</SelectItem>
                      <SelectItem value="locations">Locations</SelectItem>
                      <SelectItem value="subsidiaries">Subsidiaries</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Value Selection */}
                <div>
                  <TableValueSelector
                    type={saveFormData.type as any}
                    selectedValue={
                      saveFormData.selectedValue.id
                        ? saveFormData.selectedValue
                        : undefined
                    }
                    onValueSelect={(value) =>
                      setSaveFormData((prev) => ({
                        ...prev,
                        selectedValue: value,
                      }))
                    }
                  />
                </div>

                {/* Component Count */}
                <div className="bg-muted p-3 rounded-md">
                  <p className="text-sm text-muted-foreground">
                    <span className="font-medium">
                      {elements.length} components
                    </span>{" "}
                    selected
                  </p>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowSaveModal(false);
                    if (isTemplate) {
                      router.push("/dashboard/board");
                    }
                  }}
                  disabled={isSaving}
                  className="border-border text-foreground hover:bg-muted"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleTemplateSave}
                  disabled={
                    isSaving ||
                    !saveFormData.selectedValue.id ||
                    !saveFormData.boardName ||
                    !saveFormData.type ||
                    nameValidation.isDuplicate ||
                    nameValidation.isValidating ||
                    !nameValidation.isValid
                  }
                  className="bg-[#0074C7] hover:bg-[#0074C7]/90 text-white"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      Saving...
                    </>
                  ) : (
                    "Save Dashboard"
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
