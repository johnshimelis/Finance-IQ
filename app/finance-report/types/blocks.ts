export interface BaseBlock {
  id: string;
  type: string;
  position: number;
  width?: number; // Width as percentage (default: 100, min: 50)
  height?: number | "auto"; // Height in pixels or 'auto' (default: 'auto')
  x?: number; // X position in pixels (for absolute positioning)
  y?: number; // Y position in pixels (for absolute positioning)
  w?: number; // Grid layout width (grid units)
  h?: number; // Grid layout height (grid units)
}

export interface TextBlock extends BaseBlock {
  type: "text";
  content: string;
  style?: "paragraph" | "heading1" | "heading2" | "heading3";
}

export interface MetricsBlock extends BaseBlock {
  type: "metrics";
  title?: string;
  description?: string;
  layout: "grid" | "row" | "column" | "flexible";
  cardsPerRow: 1 | 2 | 3 | 4 | 5 | 6;
  cardSize: "small" | "medium" | "large";
  availableCards: {
    id: string;
    type: "revenue" | "profitMargin" | "yoyGrowth" | "roi" | "custom";
    label: string;
    value: string;
    icon: string;
    color: string;
    isVisible: boolean;
    rowIndex: number;
    columnIndex: number;
  }[];
  metrics: {
    q4Revenue: string;
    profitMargin: string;
    yoyGrowth: string;
    roi: string;
  };
}

export interface ExecutiveSummaryBlock extends BaseBlock {
  type: "executiveSummary";
  title: string;
  description: string;
  content: string;
  // Persisted items rendered by ExecutiveSummarySection
  items?: Array<{
    id: string;
    label: string;
    title: string;
    subtitle?: string;
    description: string;
    trend: "up" | "down" | "neutral";
    icon?: string;
  }>;
}

export interface FinancialAnalysisBlock extends BaseBlock {
  type: "financialAnalysis";
  title?: string;
  description?: string;
  layout: "grid" | "row" | "column" | "flexible";
  items: FinancialAnalysisItem[];
}

export interface FinancialAnalysisItem {
  id: string;
  title: string;
  description: string;
  content: string;
  rowIndex: number;
  columnIndex: number;
}

export interface QuarterlyTableBlock extends BaseBlock {
  type: "quarterlyTable";
  title: string;
  description: string;
  headers: Record<string, string>;
  data: Record<string, any>[]; // Store the rendered table data for persistence
  tableData?: any[]; // Store the rendered table data for persistence (alternative field for consistency)
}

export interface IncomeStatementBlock extends BaseBlock {
  type: "incomeStatement";
  title: string;
  description: string;
  tableData?: any[]; // Store the rendered table data for persistence
  periodKey?: string | null; // Base period key (overrides selectedPeriod from header)
  comparisonPeriodKey?: string | null; // Optional comparison period (can be friendly option or period key)
  aggregationMode?: "month" | "quarter" | "year"; // Time aggregation grouping
  hideDefaultTitles?: boolean;
  hideNilBalances?: boolean;
  showProfitMargins?: boolean;
  showAccountCodes?: boolean;
  displayRoundedFigures?: boolean;
  displayDecimalPlaces?: boolean;
  showCurrencySymbol?: boolean;
  allowExcelExport?: boolean;
  financialsTitle?: string;
  selectedColor?: string;
  selectedComparatives?: string[];
}

export interface BalanceSheetBlock extends BaseBlock {
  type: "balanceSheet";
  title: string;
  description: string;
  tableData?: any[]; // Store the rendered table data for persistence
  periodKey?: string | null; // Base period key (overrides selectedPeriod from header)
  comparisonPeriodKey?: string | null; // Optional comparison period (can be friendly option or period key)
  aggregationMode?: "month" | "quarter" | "year"; // Time aggregation grouping
  hideDefaultTitles?: boolean;
  hideNilBalances?: boolean;
  showProfitMargins?: boolean;
  showAccountCodes?: boolean;
  displayRoundedFigures?: boolean;
  displayDecimalPlaces?: boolean;
  showCurrencySymbol?: boolean;
  allowExcelExport?: boolean;
  financialsTitle?: string;
  selectedColor?: string;
  selectedComparatives?: string[];
}

export interface CashFlowBlock extends BaseBlock {
  type: "cashFlow";
  title: string;
  description: string;
  tableData?: any[]; // Store the rendered table data for persistence
  cashFlowData?: any; // Store the complete cash flow data including previous period data
  hideDefaultTitles?: boolean;
  financialsTitle?: string;
  selectedColor?: string; // Background color for the date column
  selectedComparatives?: string[]; // Array of comparative selections like ["actuals-Last year", "budget-YTD"]
}

export interface RevenueChartBlock extends BaseBlock {
  type: "revenueChart";
  title: string;
  description: string;
  // Chart configuration options
  chartConfig?: {
    chartType?: "line" | "bar" | "area";
    chartColor?: string;
    showLegend?: boolean;
    showGrid?: boolean;
    showSummary?: boolean;
    highlightCurrentPeriod?: boolean;
    trimPeriodsWithoutResults?: boolean;
    stackResults?: boolean;
    alwaysShowZero?: boolean;
    showDataLabels?: boolean;
    dateRange?: {
      startDate?: string;
      endDate?: string;
      startMonth?: string;
      endMonth?: string;
    };
    dateRangeType?: "currentFinancialYear" | "calendarYear" | "allTime" | "custom";
    financialYear?: string;
    frequency?: "month" | "quarter" | "year";
    metricsToShow?: string[]; // Array of metric IDs to display
    metricsConfig?: Record<
      string,
      { chartType: "line" | "bar" | "area"; color: string }
    >; // Individual metric configurations
  };
}

export interface COGSChartBlock extends BaseBlock {
  type: "cogsChart";
  title: string;
  description: string;
  // Chart configuration options
  chartConfig?: {
    chartType?: "line" | "bar" | "area";
    chartColor?: string;
    showLegend?: boolean;
    showGrid?: boolean;
    showSummary?: boolean;
    dateRange?: {
      startDate?: string;
      endDate?: string;
      startMonth?: string;
      endMonth?: string;
    };

    metricsToShow?: string[]; // Array of metric IDs to display
    metricsConfig?: Record<
      string,
      { chartType: "line" | "bar" | "area"; color: string }
    >; // Individual metric configurations
  };
}

export interface ExpensesChartBlock extends BaseBlock {
  type: "expensesChart";
  title: string;
  description: string;
  // Chart configuration options
  chartConfig?: {
    chartType?: "line" | "bar" | "area";
    chartColor?: string;
    showLegend?: boolean;
    showGrid?: boolean;
    showSummary?: boolean;
    dateRange?: {
      startDate?: string;
      endDate?: string;
      startMonth?: string;
      endMonth?: string;
    };
    metricsToShow?: string[]; // Array of metric IDs to display
    metricsConfig?: Record<
      string,
      { chartType: "line" | "bar" | "area"; color: string }
    >; // Individual metric configurations
  };
}

export interface GLAccountChartBlock extends BaseBlock {
  type: "glAccountChart";
  title: string;
  description: string;
  // Chart configuration options
  chartConfig?: {
    chartType?: "line" | "bar" | "area";
    chartColor?: string;
    showLegend?: boolean;
    showGrid?: boolean;
    showSummary?: boolean;
    dateRange?: {
      startDate?: string;
      endDate?: string;
      startMonth?: string;
      endMonth?: string;
    };
    groupsToShow?: string[]; // Array of GL account group IDs to display
    groupsConfig?: Record<
      string,
      {
        chartType: "line" | "bar" | "area";
        color: string;
        category: string;
        enabled: boolean; // Added enabled property
      }
    >; // Individual group configurations
  };
}

export interface GLAccountComparisonBlock extends BaseBlock {
  type: "glAccountComparison";
  title: string;
  comparisonMode: "previous" | "next" | "none";
  accounts: Array<{
    id: string;
    label: string;
    enabled: boolean;
    color: string;
  }>;
  showValues: boolean;
  showPercentages: boolean;
  sortBy: "value" | "name" | "change";
  sortOrder: "asc" | "desc";
  showGrid: boolean;
}

// Predefined GL Account Chart blocks
export interface GLRevenueVsExpensesChartBlock extends BaseBlock {
  type: "glRevenueVsExpensesChart";
  title: string;
  description: string;
  chartConfig?: {
    chartType?: "line" | "bar" | "area";
    chartColor?: string;
    showLegend?: boolean;
    showGrid?: boolean;
    showSummary?: boolean;
    dateRange?: {
      startDate?: string;
      endDate?: string;
      startMonth?: string;
      endMonth?: string;
    };
    groupsToShow?: string[];
    groupsConfig?: Record<
      string,
      {
        chartType: "line" | "bar" | "area";
        color: string;
        category: string;
        enabled: boolean;
      }
    >;
  };
}

export interface GLExpensesAnalysisBlock extends BaseBlock {
  type: "glExpensesAnalysis";
  title: string;
  width?: number;
  comparisonMode: "previous" | "next" | "none";
  accounts: Array<{
    id: string;
    label: string;
    enabled: boolean;
    color: string;
  }>;
  showValues: boolean;
  showPercentages: boolean;
  sortBy: "value" | "name" | "change";
  sortOrder: "asc" | "desc";
  showGrid: boolean;
}

export interface KPIProfitabilityChartBlock extends BaseBlock {
  type: "kpiProfitabilityChart";
  title: string;
  description: string;
  chartData?: any[]; // Store the rendered chart data for persistence
  // Chart configuration options
  chartConfig?: {
    chartType?: "line" | "bar" | "area";
    chartColor?: string;
    showLegend?: boolean;
    showGrid?: boolean;
    showSummary?: boolean;
    dateRange?: {
      startDate?: string;
      endDate?: string;
      startMonth?: string;
      endMonth?: string;
    };
    metricsToShow?: string[]; // Array of metric IDs to display
    metricsConfig?: Record<
      string,
      { chartType: "line" | "bar" | "area"; color: string }
    >; // Individual metric configurations
  };
}

// Type alias for backward compatibility
export type KPIProfitabilityBlock = KPIProfitabilityChartBlock;

export interface KPIProfitabilityTableBlock extends BaseBlock {
  type: "kpiProfitabilityTable";
  title: string;
  description: string;
  tableData?: any[]; // Store the rendered table data for persistence
  // Table configuration options
  tableConfig?: {
    showSummary?: boolean;
    showTable?: boolean;
    dateRange?: {
      startDate?: string;
      endDate?: string;
      startMonth?: string;
      endMonth?: string;
    };
    metricsToShow?: string[]; // Array of metric IDs to display
  };
}

export interface KPILiquidityChartBlock extends BaseBlock {
  type: "kpiLiquidityChart";
  title: string;
  description: string;
  chartData?: any[]; // Store the rendered chart data for persistence
  // Chart configuration options
  chartConfig?: {
    chartType?: "line" | "bar" | "area";
    chartColor?: string;
    showLegend?: boolean;
    showGrid?: boolean;
    showSummary?: boolean;
    dateRange?: {
      startDate?: string;
      endDate?: string;
      startMonth?: string;
      endMonth?: string;
    };
    metricsToShow?: string[]; // Array of metric IDs to display
    metricsConfig?: Record<
      string,
      { chartType: "line" | "bar" | "area"; color: string }
    >; // Individual metric configurations
  };
}

export interface KPILiquidityTableBlock extends BaseBlock {
  type: "kpiLiquidityTable";
  title: string;
  description: string;
  tableData?: any[]; // Store the rendered table data for persistence
  // Table configuration options
  tableConfig?: {
    showSummary?: boolean;
    showTable?: boolean;
    dateRange?: {
      startDate?: string;
      endDate?: string;
      startMonth?: string;
      endMonth?: string;
    };
    metricsToShow?: string[]; // Array of metric IDs to display
  };
}

export interface FutureOutlookBlock extends BaseBlock {
  type: "futureOutlook";
  title: string;
  description: string;
  content: string;
}

export interface FooterBlock extends BaseBlock {
  type: "footer";
  companyText: string;
  copyrightText: string;
}

export interface BannerBlock extends BaseBlock {
  type: "banner";
  text: string;
  backgroundColor: string;
  textColor: string;
  alignment: "left" | "center" | "right";
}

export interface MediaBlock extends BaseBlock {
  type: "media";
  mediaType: "image" | "video" | "gallery";
  title: string;
  caption: string;
  url?: string;
  urls?: string[]; // For gallery
  alt?: string;
}

export interface ColumnWrapper extends BaseBlock {
  type: "columnWrapper";
  columns: Block[][]; // Array of column arrays - each column is an array of blocks
  columnCount: 1 | 2 | 3;
}

export interface TableBlock extends BaseBlock {
  type: "table";
  title: string;
  headers: Record<string, string>;
  data: Record<string, any>[];
}

export interface FinancialStatementBlock extends BaseBlock {
  type: "financialStatement";
  statementType: "income" | "cashFlow" | "balanceSheet";
  title: string;
}

export interface PageBreakBlock extends BaseBlock {
  type: "pageBreak";
  label?: string;
}

// Financial Metric Categories
export type MetricCategory =
  | "profitability"
  | "efficiency"
  | "liquidity"
  | "growth";

export interface MetricGroupBlock extends BaseBlock {
  type: "metricGroup";
  category: MetricCategory;
  title: string;
  description: string;
  color: string;
  metrics: string[]; // Array of metric block IDs
  isCollapsed?: boolean;
}

export interface IndividualMetricBlock extends BaseBlock {
  type: "individualMetric";
  metricType:
    | "revenue"
    | "gross-profit"
    | "operating-profit"
    | "profit-margin"
    | "expense-ratio";
  title: string;
  description?: string;
  groupId?: string; // Optional group association
  category?: MetricCategory; // Category for this metric
  metricValue?: number; // Store the calculated metric value for persistence
}

// Media item type for grid media
export interface MediaItem {
  id: string;
  url: string;
  alt: string;
  caption: string;
}

// Grid media block for multiple images in a grid layout
export interface GridMediaBlock extends BaseBlock {
  type: "gridMedia";
  title: string;
  description: string;
  mediaItems: MediaItem[];
}

export interface GroupedMetricsBlock extends BaseBlock {
  type: "groupedMetrics";
  title: string;
  description: string;
  metricsToShow: string[];
  layout?: "grid" | "row";
}

export interface RevenueAnalysisBlock extends BaseBlock {
  type: "revenueAnalysis";
  title: string;
  description?: string;
  chartTitle?: string;
  listTitle?: string;
  maxListItems?: number;
  monthsToShow?: number;
  layoutOrientation?: "horizontal" | "vertical";
  chartType?: "line" | "bar" | "area";
  comparisonPeriodKey?: string | null;
}

export type Block =
  | TextBlock
  | MetricsBlock
  | ExecutiveSummaryBlock
  | FinancialAnalysisBlock
  | QuarterlyTableBlock
  | IncomeStatementBlock
  | BalanceSheetBlock
  | CashFlowBlock
  | RevenueChartBlock
  | COGSChartBlock
  | ExpensesChartBlock
  | GLAccountChartBlock
  | GLAccountComparisonBlock
  | GLRevenueVsExpensesChartBlock
  | GLExpensesAnalysisBlock
  | FutureOutlookBlock
  | FooterBlock
  | BannerBlock
  | MediaBlock
  | ColumnWrapper
  | TableBlock
  | GridMediaBlock
  | FinancialStatementBlock
  | PageBreakBlock
  | IndividualMetricBlock
  | MetricGroupBlock
  | GroupedMetricsBlock
  | ProfitabilityGraphBlock
  | RevenueAnalysisBlock
  | KPIProfitabilityChartBlock
  | KPIProfitabilityTableBlock
  | KPILiquidityChartBlock
  | KPILiquidityTableBlock
  | KPIEfficiencyChartBlock
  | KPIEfficiencyTableBlock
  | KpiResultsBlock
  | TopRevenueAccountsBlock
  | TopExpenseAccountsBlock;

type TopAccountsListMode = "top" | "bottom";
type TopAccountsDimension =
  | "accounts"
  | "subsidiaries"
  | "locations"
  | "departments"
  | "classes";

interface TopAccountsCommon {
  title?: string;
  chartTitle?: string; // Editable chart title
  maxItems?: number;
  listMode?: TopAccountsListMode; // Deprecated, use displayDirection + sortBy
  dimensionType?: TopAccountsDimension;
  periodKey?: string; // base period to compute list
  comparisonPeriodKey?: string | null; // optional comparison period (can be friendly option or period key)
  // New fields
  aggregationMode?: "month" | "quarter" | "year"; // Time aggregation grouping
  breakdownColor?: string; // Color for breakdown dimension
  accountClassification?: string; // Account classification filter (Revenue/COGS/OPEX/etc.)
  classificationColor?: string; // Color for account classification
  sortBy?: "value" | "alphabetical"; // Sort order (replaces listMode logic)
  displayDirection?: "top" | "bottom"; // Top or bottom selection (combined with maxItems)
}

export interface TopRevenueAccountsBlock extends BaseBlock, TopAccountsCommon {
  type: "topRevenueAccounts";
}

export interface TopExpenseAccountsBlock extends BaseBlock, TopAccountsCommon {
  type: "topExpenseAccounts";
}

export interface KPIEfficiencyChartBlock extends BaseBlock {
  type: "kpiEfficiencyChart";
  title: string;
  description: string;
  chartData?: any[]; // Store the rendered chart data for persistence
  // Chart configuration options
  chartConfig?: {
    chartType?: "line" | "bar" | "area";
    chartColor?: string;
    showLegend?: boolean;
    showGrid?: boolean;
    showSummary?: boolean;
    dateRange?: {
      startDate?: string;
      endDate?: string;
      startMonth?: string;
      endMonth?: string;
    };
    metricsToShow?: string[]; // Array of metric IDs to display
    metricsConfig?: Record<
      string,
      { chartType: "line" | "bar" | "area"; color: string }
    >; // Individual metric configurations
  };
}

export interface KPIEfficiencyTableBlock extends BaseBlock {
  type: "kpiEfficiencyTable";
  title: string;
  description: string;
  tableData?: any[]; // Store the rendered table data for persistence
  // Table configuration options
  tableConfig?: {
    showSummary?: boolean;
    showTable?: boolean;
    dateRange?: {
      startDate?: string;
      endDate?: string;
      startMonth?: string;
      endMonth?: string;
    };
    metricsToShow?: string[]; // Array of metric IDs to display
    metricsConfig?: Record<string, { target?: number }>; // Individual metric configurations
  };
}

export interface KpiResultsBlock extends BaseBlock {
  type: "kpiResults";
  title: string;
  description: string;
  // Persisted KPI items
  items?: Array<{
    id: string;
    label: string;
    value: number;
    format: "currency" | "percent" | "days" | "times" | "number";
    decimals?: number;
    sparkline?: number[];
    delta?: {
      value: string;
      direction: "up" | "down";
      tone?: "positive" | "negative" | "neutral";
      note?: string;
    };
  }>;
  // KPI Results configuration options
  kpiConfig?: {
    showSummary?: boolean;
    showSparklines?: boolean;
    showDeltas?: boolean;
    dateRange?: {
      startDate?: string;
      endDate?: string;
      startMonth?: string;
      endMonth?: string;
    };
    metricsToShow?: string[]; // Array of metric IDs to display
  };
}

export interface ProfitabilityGraphBlock extends BaseBlock {
  type: "profitabilityGraph";
  title: string;
  description: string;
}

// Block insert option for selector
export interface BlockInsertOption {
  type: string;
  label: string;
  description: string;
  icon: string;
  category?: "content" | "financial" | "analysis" | "kpi" | "gl-accounts";
  defaultWidth: number;
  defaultHeight: number;
  minWidth: number;
  maxWidth: number;
  minHeight: number;
  maxHeight: number;
}
