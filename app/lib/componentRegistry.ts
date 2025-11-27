/**
 * Component Registry System
 * 
 * This registry defines all available chart and dashboard components that the LLM can select from.
 * Following research from LLMSelector and SelectLLM papers, this provides the LLM with
 * comprehensive information about available components to make optimal selections.
 */

export interface ComponentInfo {
  id: string;
  name: string;
  description: string;
  dataRequirements: string[];
  useCases: string[];
  exampleQueries: string[];
  category: 'chart' | 'dashboard' | 'kpi_card' | 'financial_statement';
  priority: 'high' | 'medium' | 'low';
}

export interface ComponentSelection {
  charts: Array<{
    componentId: string;
    priority: 'high' | 'medium' | 'low';
    reasoning: string;
  }>;
  dashboards: Array<{
    componentId: string;
    priority: 'high' | 'medium' | 'low';
    reasoning: string;
  }>;
}

export const COMPONENT_REGISTRY: ComponentInfo[] = [
  // Financial Statements
  {
    id: 'income_statement',
    name: 'Income Statement',
    description: 'Complete income statement showing revenue, expenses, and profit over time',
    dataRequirements: ['Revenue', 'COGS', 'Operating Expenses', 'Net Income'],
    useCases: ['Profit and loss analysis', 'Income statement review', 'P&L analysis', 'Profitability overview'],
    exampleQueries: ['Show my income statement', 'Analyze my P&L', 'Profit and loss statement', 'Income statement analysis'],
    category: 'financial_statement',
    priority: 'high'
  },
  {
    id: 'balance_sheet_statement',
    name: 'Balance Sheet',
    description: 'Complete balance sheet showing assets, liabilities, and equity at a point in time',
    dataRequirements: ['Assets', 'Liabilities', 'Equity'],
    useCases: ['Financial position analysis', 'Asset and liability review', 'Balance sheet analysis', 'Financial position overview'],
    exampleQueries: ['Show my balance sheet', 'Financial position', 'Assets and liabilities', 'Balance sheet statement'],
    category: 'financial_statement',
    priority: 'high'
  },
  {
    id: 'cash_flow_statement',
    name: 'Cash Flow Statement',
    description: 'Complete cash flow statement showing cash inflows and outflows',
    dataRequirements: ['Operating Cash Flow', 'Investing Cash Flow', 'Financing Cash Flow'],
    useCases: ['Cash flow analysis', 'Cash position review', 'Cash movements analysis', 'Liquidity assessment'],
    exampleQueries: ['Show my cash flow statement', 'Cash flow analysis', 'Statement of cash flows', 'Cash movements'],
    category: 'financial_statement',
    priority: 'high'
  },

  // KPI Charts
  {
    id: 'profitability',
    name: 'Profitability Analysis',
    description: 'Profitability metrics including gross profit margin, net profit margin, and operating margin',
    dataRequirements: ['Gross Profit Margin', 'Net Profit Margin', 'Operating Margin'],
    useCases: ['Profitability trends', 'Margin analysis', 'Profit performance review', 'Profitability assessment'],
    exampleQueries: ['Analyze profitability', 'Profit margins', 'Profitability trends', 'Margin analysis'],
    category: 'chart',
    priority: 'high'
  },
  {
    id: 'liquidity',
    name: 'Liquidity Analysis',
    description: 'Liquidity metrics including current ratio, quick ratio, and working capital',
    dataRequirements: ['Current Ratio', 'Quick Ratio', 'Working Capital'],
    useCases: ['Liquidity assessment', 'Cash position analysis', 'Working capital review', 'Liquidity trends'],
    exampleQueries: ['Analyze liquidity', 'Cash position', 'Working capital analysis', 'Liquidity assessment'],
    category: 'chart',
    priority: 'high'
  },
  {
    id: 'efficiency',
    name: 'Efficiency Analysis',
    description: 'Operational efficiency metrics including asset turnover, inventory turnover, and receivables turnover',
    dataRequirements: ['Asset Turnover', 'Inventory Turnover', 'Receivables Turnover'],
    useCases: ['Operational efficiency', 'Asset utilization', 'Turnover analysis', 'Efficiency metrics'],
    exampleQueries: ['Analyze efficiency', 'Asset turnover', 'Operational efficiency', 'Turnover ratios'],
    category: 'chart',
    priority: 'medium'
  },
  {
    id: 'revenue',
    name: 'Revenue Analysis',
    description: 'Revenue trends and performance analysis over time',
    dataRequirements: ['Revenue', 'Sales'],
    useCases: ['Revenue trends', 'Sales analysis', 'Revenue performance', 'Sales growth'],
    exampleQueries: ['Show revenue analysis', 'Revenue trends', 'Sales performance', 'Revenue growth'],
    category: 'chart',
    priority: 'high'
  },
  {
    id: 'expenses',
    name: 'Expenses Analysis',
    description: 'Operating expenses analysis and cost trends',
    dataRequirements: ['Operating Expenses', 'Costs'],
    useCases: ['Expense analysis', 'Cost trends', 'Operating expense review', 'Cost management'],
    exampleQueries: ['Analyze expenses', 'Cost analysis', 'Expense trends', 'Operating costs'],
    category: 'chart',
    priority: 'medium'
  },
  {
    id: 'cogs',
    name: 'Cost of Goods Sold',
    description: 'Cost of goods sold analysis and trends',
    dataRequirements: ['COGS', 'Cost of Goods Sold'],
    useCases: ['COGS analysis', 'Cost of sales trends', 'Product cost analysis', 'COGS performance'],
    exampleQueries: ['Analyze COGS', 'Cost of goods sold', 'Product costs', 'COGS trends'],
    category: 'chart',
    priority: 'medium'
  },

  // KPI Cards
  {
    id: 'total_revenue_card',
    name: 'Total Revenue Card',
    description: 'KPI card showing total revenue metric',
    dataRequirements: ['Revenue'],
    useCases: ['Revenue overview', 'Revenue KPI', 'Revenue summary'],
    exampleQueries: ['Show total revenue', 'Revenue card', 'Revenue KPI'],
    category: 'kpi_card',
    priority: 'medium'
  },
  {
    id: 'gross_profit_margin_card',
    name: 'Gross Profit Margin Card',
    description: 'KPI card showing gross profit margin metric',
    dataRequirements: ['Gross Profit', 'Revenue'],
    useCases: ['Gross margin overview', 'Profitability KPI', 'Margin summary'],
    exampleQueries: ['Show gross profit margin', 'Gross margin card', 'Gross margin KPI'],
    category: 'kpi_card',
    priority: 'medium'
  },
  {
    id: 'net_profit_margin_card',
    name: 'Net Profit Margin Card',
    description: 'KPI card showing net profit margin metric',
    dataRequirements: ['Net Income', 'Revenue'],
    useCases: ['Net margin overview', 'Profitability KPI', 'Net margin summary'],
    exampleQueries: ['Show net profit margin', 'Net margin card', 'Net margin KPI'],
    category: 'kpi_card',
    priority: 'medium'
  },
  {
    id: 'cash_on_hand_card',
    name: 'Cash on Hand Card',
    description: 'KPI card showing cash on hand metric',
    dataRequirements: ['Cash', 'Cash and Cash Equivalents'],
    useCases: ['Cash position overview', 'Liquidity KPI', 'Cash summary'],
    exampleQueries: ['Show cash on hand', 'Cash card', 'Cash KPI'],
    category: 'kpi_card',
    priority: 'medium'
  },
  {
    id: 'accounts_receivable_days_card',
    name: 'Accounts Receivable Days Card',
    description: 'KPI card showing accounts receivable days metric',
    dataRequirements: ['Accounts Receivable', 'Revenue'],
    useCases: ['Receivables overview', 'Collection efficiency KPI', 'AR days summary'],
    exampleQueries: ['Show accounts receivable days', 'AR days card', 'Collection days KPI'],
    category: 'kpi_card',
    priority: 'low'
  },
  {
    id: 'inventory_days_card',
    name: 'Inventory Days Card',
    description: 'KPI card showing inventory days metric',
    dataRequirements: ['Inventory', 'COGS'],
    useCases: ['Inventory overview', 'Inventory efficiency KPI', 'Inventory turnover summary'],
    exampleQueries: ['Show inventory days', 'Inventory card', 'Inventory turnover KPI'],
    category: 'kpi_card',
    priority: 'low'
  },
  {
    id: 'accounts_payable_days_card',
    name: 'Accounts Payable Days Card',
    description: 'KPI card showing accounts payable days metric',
    dataRequirements: ['Accounts Payable', 'COGS'],
    useCases: ['Payables overview', 'Payment efficiency KPI', 'AP days summary'],
    exampleQueries: ['Show accounts payable days', 'AP days card', 'Payment days KPI'],
    category: 'kpi_card',
    priority: 'low'
  },
  {
    id: 'asset_turnover_card',
    name: 'Asset Turnover Card',
    description: 'KPI card showing asset turnover metric',
    dataRequirements: ['Revenue', 'Total Assets'],
    useCases: ['Asset efficiency overview', 'Asset utilization KPI', 'Asset turnover summary'],
    exampleQueries: ['Show asset turnover', 'Asset turnover card', 'Asset efficiency KPI'],
    category: 'kpi_card',
    priority: 'low'
  },

  // Cash Flow & Balance Components
  {
    id: 'cashflow',
    name: 'Cash Flow Analysis',
    description: 'Cash flow statement analysis showing cash inflows and outflows',
    dataRequirements: ['Operating Cash Flow', 'Investing Cash Flow', 'Financing Cash Flow'],
    useCases: ['Cash flow analysis', 'Cash position review', 'Cash movements analysis', 'Liquidity assessment'],
    exampleQueries: ['Show cash flow', 'Cash flow analysis', 'Cash position', 'Cash movements'],
    category: 'chart',
    priority: 'high'
  },
  {
    id: 'balance',
    name: 'Balance Sheet Analysis',
    description: 'Balance sheet analysis showing assets, liabilities, and equity',
    dataRequirements: ['Assets', 'Liabilities', 'Equity'],
    useCases: ['Financial position analysis', 'Asset and liability review', 'Balance sheet analysis', 'Financial position overview'],
    exampleQueries: ['Show balance sheet', 'Financial position', 'Assets and liabilities', 'Balance analysis'],
    category: 'chart',
    priority: 'high'
  },

  // Advanced Analysis Charts
  {
    id: 'yearly_performance',
    name: 'Yearly Performance Analysis',
    description: 'Year-over-year performance comparison and analysis',
    dataRequirements: ['Multi-year Data'],
    useCases: ['Year-over-year analysis', 'Annual comparison', 'Yearly trends', 'Annual performance review'],
    exampleQueries: ['Yearly performance', 'Year over year analysis', 'Annual comparison', 'Yearly trends'],
    category: 'chart',
    priority: 'medium'
  },
  {
    id: 'quarterly_table',
    name: 'Quarterly Financial Summary',
    description: 'Quarterly financial performance summary table',
    dataRequirements: ['Quarterly Data'],
    useCases: ['Quarterly analysis', 'Quarter performance review', 'Quarterly summary', 'Quarter trends'],
    exampleQueries: ['Quarterly analysis', 'Quarter performance', 'Quarterly summary', 'Quarter trends'],
    category: 'chart',
    priority: 'medium'
  },
  {
    id: 'gl_account_chart',
    name: 'GL Account Analysis',
    description: 'General ledger account analysis and trends',
    dataRequirements: ['GL Account Data'],
    useCases: ['Account analysis', 'GL account review', 'Account trends', 'Ledger analysis'],
    exampleQueries: ['GL account analysis', 'Account analysis', 'General ledger', 'Account trends'],
    category: 'chart',
    priority: 'low'
  },
  {
    id: 'gl_account_comparison',
    name: 'GL Account Comparison',
    description: 'General ledger account comparison analysis',
    dataRequirements: ['GL Account Data'],
    useCases: ['Account comparison', 'GL account comparison', 'Account benchmarking', 'Ledger comparison'],
    exampleQueries: ['GL account comparison', 'Account comparison', 'Compare accounts', 'Account benchmarking'],
    category: 'chart',
    priority: 'low'
  },

  // KPI Tables
  {
    id: 'kpi_profitability_table',
    name: 'Profitability KPIs Table',
    description: 'Table showing profitability key performance indicators',
    dataRequirements: ['Profitability Metrics'],
    useCases: ['Profitability KPI summary', 'Margin table', 'Profitability metrics table'],
    exampleQueries: ['Profitability table', 'Profitability KPIs', 'Margin table'],
    category: 'chart',
    priority: 'low'
  },
  {
    id: 'kpi_liquidity_table',
    name: 'Liquidity KPIs Table',
    description: 'Table showing liquidity key performance indicators',
    dataRequirements: ['Liquidity Metrics'],
    useCases: ['Liquidity KPI summary', 'Liquidity table', 'Cash position table'],
    exampleQueries: ['Liquidity table', 'Liquidity KPIs', 'Cash position table'],
    category: 'chart',
    priority: 'low'
  },
  {
    id: 'kpi_efficiency_table',
    name: 'Efficiency KPIs Table',
    description: 'Table showing efficiency key performance indicators',
    dataRequirements: ['Efficiency Metrics'],
    useCases: ['Efficiency KPI summary', 'Efficiency table', 'Turnover table'],
    exampleQueries: ['Efficiency table', 'Efficiency KPIs', 'Turnover table'],
    category: 'chart',
    priority: 'low'
  },

  // Advanced Components
  {
    id: 'profitability_graph',
    name: 'Profitability Graph',
    description: 'Advanced profitability analysis with revenue vs costs breakeven analysis',
    dataRequirements: ['Revenue', 'Costs', 'Profit Margins'],
    useCases: ['Profitability trends', 'Breakeven analysis', 'Advanced margin analysis', 'Profitability visualization'],
    exampleQueries: ['Show profitability graph', 'Breakeven analysis', 'Advanced profitability', 'Profitability trends'],
    category: 'chart',
    priority: 'medium'
  },
  {
    id: 'metrics_group',
    name: 'Metrics Group',
    description: 'Comprehensive financial metrics aggregation and analysis',
    dataRequirements: ['Multiple Financial Metrics'],
    useCases: ['Comprehensive metrics overview', 'Financial health summary', 'Metrics aggregation', 'Overall performance'],
    exampleQueries: ['Show metrics group', 'Financial overview', 'Comprehensive metrics', 'Overall performance'],
    category: 'chart',
    priority: 'high'
  },
  {
    id: 'future_outlook',
    name: 'Future Outlook',
    description: 'Future projections and strategic outlook analysis',
    dataRequirements: ['Historical Data', 'Projections'],
    useCases: ['Future planning', 'Strategic outlook', 'Projections analysis', 'Forward-looking insights'],
    exampleQueries: ['Show future outlook', 'Strategic outlook', 'Future projections', 'Forward planning'],
    category: 'chart',
    priority: 'medium'
  },

  // Advanced Charts
  {
    id: 'advanced_revenue_chart',
    name: 'Advanced Revenue Chart',
    description: 'Advanced revenue analysis with detailed insights and breakdowns',
    dataRequirements: ['Revenue', 'Sales Data'],
    useCases: ['Advanced revenue analysis', 'Detailed sales insights', 'Revenue breakdown', 'Sophisticated revenue analysis'],
    exampleQueries: ['Advanced revenue analysis', 'Detailed revenue chart', 'Revenue insights', 'Sophisticated revenue analysis'],
    category: 'chart',
    priority: 'medium'
  },
  {
    id: 'advanced_expenses_chart',
    name: 'Advanced Expenses Chart',
    description: 'Advanced expenses analysis with detailed breakdown and insights',
    dataRequirements: ['Operating Expenses', 'Cost Data'],
    useCases: ['Advanced expense analysis', 'Detailed cost insights', 'Expense breakdown', 'Sophisticated expense analysis'],
    exampleQueries: ['Advanced expense analysis', 'Detailed expense chart', 'Expense insights', 'Sophisticated expense analysis'],
    category: 'chart',
    priority: 'medium'
  },
  {
    id: 'advanced_cogs_chart',
    name: 'Advanced COGS Chart',
    description: 'Advanced cost of goods sold analysis with detailed insights',
    dataRequirements: ['COGS', 'Product Cost Data'],
    useCases: ['Advanced COGS analysis', 'Detailed cost insights', 'COGS breakdown', 'Sophisticated cost analysis'],
    exampleQueries: ['Advanced COGS analysis', 'Detailed COGS chart', 'COGS insights', 'Sophisticated cost analysis'],
    category: 'chart',
    priority: 'medium'
  },
  {
    id: 'advanced_gl_account_chart',
    name: 'Advanced GL Account Chart',
    description: 'Advanced general ledger account analysis with sophisticated insights',
    dataRequirements: ['GL Account Data', 'Account Details'],
    useCases: ['Advanced GL analysis', 'Detailed account insights', 'GL breakdown', 'Sophisticated account analysis'],
    exampleQueries: ['Advanced GL analysis', 'Detailed GL chart', 'GL insights', 'Sophisticated account analysis'],
    category: 'chart',
    priority: 'low'
  },
  {
    id: 'advanced_gl_account_comparison',
    name: 'Advanced GL Account Comparison',
    description: 'Advanced general ledger account comparison with sophisticated analysis',
    dataRequirements: ['GL Account Data', 'Comparison Data'],
    useCases: ['Advanced GL comparison', 'Detailed comparison insights', 'GL benchmarking', 'Sophisticated comparison analysis'],
    exampleQueries: ['Advanced GL comparison', 'Detailed comparison chart', 'GL benchmarking', 'Sophisticated comparison analysis'],
    category: 'chart',
    priority: 'low'
  },

  // Special Blocks
  {
    id: 'financial_summary_block',
    name: 'Financial Summary Block',
    description: 'Comprehensive financial summary with key metrics and insights',
    dataRequirements: ['Financial Data', 'Key Metrics'],
    useCases: ['Financial summary', 'Executive summary', 'Key insights', 'Financial overview'],
    exampleQueries: ['Show financial summary', 'Executive summary', 'Key financial insights', 'Financial overview'],
    category: 'chart',
    priority: 'high'
  },
  {
    id: 'performance_insights_block',
    name: 'Performance Insights Block',
    description: 'Advanced performance insights with detailed analysis and recommendations',
    dataRequirements: ['Performance Data', 'Analytics'],
    useCases: ['Performance insights', 'Analytics summary', 'Performance recommendations', 'Advanced insights'],
    exampleQueries: ['Show performance insights', 'Analytics summary', 'Performance recommendations', 'Advanced insights'],
    category: 'chart',
    priority: 'medium'
  },
  {
    id: 'data_overview_block',
    name: 'Data Overview Block',
    description: 'Comprehensive data overview with key statistics and data quality insights',
    dataRequirements: ['Data Statistics', 'Data Quality'],
    useCases: ['Data overview', 'Data quality assessment', 'Data statistics', 'Data insights'],
    exampleQueries: ['Show data overview', 'Data quality assessment', 'Data statistics', 'Data insights'],
    category: 'chart',
    priority: 'low'
  },

  // Dashboards
  {
    id: 'financial_overview_dashboard',
    name: 'Financial Overview Dashboard',
    description: 'Comprehensive dashboard with multiple KPI groups for overall financial health',
    dataRequirements: ['Multiple Financial Metrics'],
    useCases: ['Overall financial health', 'Comprehensive analysis', 'Financial overview', 'Executive summary'],
    exampleQueries: ['Financial overview', 'Overall financial health', 'Comprehensive analysis', 'Executive dashboard'],
    category: 'dashboard',
    priority: 'high'
  },
  {
    id: 'kpi_dashboard',
    name: 'KPI Dashboard',
    description: 'Focused dashboard showing key performance indicators',
    dataRequirements: ['KPI Metrics'],
    useCases: ['KPI monitoring', 'Performance tracking', 'Key metrics overview', 'Performance dashboard'],
    exampleQueries: ['KPI dashboard', 'Performance dashboard', 'Key metrics', 'Performance tracking'],
    category: 'dashboard',
    priority: 'medium'
  },
  {
    id: 'trend_analysis_dashboard',
    name: 'Trend Analysis Dashboard',
    description: 'Dashboard focused on historical trends and analysis',
    dataRequirements: ['Historical Data'],
    useCases: ['Trend analysis', 'Historical performance', 'Trend monitoring', 'Historical dashboard'],
    exampleQueries: ['Trend analysis', 'Historical trends', 'Trend dashboard', 'Historical performance'],
    category: 'dashboard',
    priority: 'medium'
  }
];

// Helper functions
export const getComponentById = (id: string): ComponentInfo | undefined => {
  return COMPONENT_REGISTRY.find(component => component.id === id);
};

export const getComponentsByCategory = (category: ComponentInfo['category']): ComponentInfo[] => {
  return COMPONENT_REGISTRY.filter(component => component.category === category);
};

export const getComponentsByPriority = (priority: ComponentInfo['priority']): ComponentInfo[] => {
  return COMPONENT_REGISTRY.filter(component => component.priority === priority);
};

export const validateComponentSelection = (selection: ComponentSelection): ComponentSelection => {
  const validIds = COMPONENT_REGISTRY.map(comp => comp.id);
  
  // Validate chart selections
  const validCharts = selection.charts?.filter(chart => 
    validIds.includes(chart.componentId)
  ) || [];
    
  // Validate dashboard selections  
  const validDashboards = selection.dashboards?.filter(dashboard =>
    validIds.includes(dashboard.componentId)
  ) || [];
    
  return { charts: validCharts, dashboards: validDashboards };
};

export const getComponentRegistryForLLM = (): string => {
  return COMPONENT_REGISTRY.map(comp => `
- ${comp.name} (${comp.id}): ${comp.description}
  - Category: ${comp.category}
  - Data needed: ${comp.dataRequirements.join(", ")}
  - Best for: ${comp.useCases.join(", ")}
  - Example queries: ${comp.exampleQueries.join(", ")}
  - Priority: ${comp.priority}
`).join("");
};