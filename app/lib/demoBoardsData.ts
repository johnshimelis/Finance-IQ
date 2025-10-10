// Demo boards data for pre-configured dashboards
// Provides 5 sample boards covering different use cases

export interface DemoBoard {
  id: string;
  user_id: string;
  board_name: string;
  description: string;
  category:
    | "accounts"
    | "classes"
    | "departments"
    | "locations"
    | "subsidiaries"
    | "dashboard";
  board_config: any;
  elements: any[];
  layout_config: any;
  period_config: any;
  instance_id: string;
  is_public: boolean;
  is_template: boolean;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export const getDemoBoardsData = (userId: string = "demo"): DemoBoard[] => {
  const now = new Date().toISOString();

  return [
    // 1. Executive Dashboard
    {
      id: "demo-board-1",
      user_id: userId,
      board_name: "Executive Dashboard",
      description:
        "High-level overview with KPIs, revenue trends, and key financial statements",
      category: "dashboard",
      board_config: {
        title: "Executive Dashboard",
        subtitle: "Key Performance Indicators & Financial Overview",
        theme: "default",
      },
      elements: [
        {
          id: "totalRevenueCard_1",
          type: "totalRevenueCard",
          title: "Total Revenue",
          description: "Total revenue metric",
          gridPosition: { x: 0, y: 0 },
          width: 3,
          height: 2,
          data: {},
          category: "kpi-cards",
          isVisible: true,
          layout: "comfortable",
        },
        {
          id: "grossProfitMarginCard_1",
          type: "grossProfitMarginCard",
          title: "Gross Profit Margin",
          description: "Gross profit margin metric",
          gridPosition: { x: 3, y: 0 },
          width: 3,
          height: 2,
          data: {},
          category: "kpi-cards",
          isVisible: true,
          layout: "comfortable",
        },
        {
          id: "netProfitMarginCard_1",
          type: "netProfitMarginCard",
          title: "Net Profit Margin",
          description: "Net profit margin metric",
          gridPosition: { x: 6, y: 0 },
          width: 3,
          height: 2,
          data: {},
          category: "kpi-cards",
          isVisible: true,
          layout: "comfortable",
        },
        {
          id: "cashOnHandCard_1",
          type: "cashOnHandCard",
          title: "Cash on Hand",
          description: "Cash on hand metric",
          gridPosition: { x: 9, y: 0 },
          width: 3,
          height: 2,
          data: {},
          category: "kpi-cards",
          isVisible: true,
          layout: "comfortable",
        },
        {
          id: "revenueChart_1",
          type: "revenueChart",
          title: "Revenue Trend",
          description: "Revenue trend chart",
          gridPosition: { x: 0, y: 2 },
          width: 6,
          height: 5,
          data: {},
          category: "charts",
          isVisible: true,
          layout: "comfortable",
        },
        {
          id: "profitabilityGraph_1",
          type: "profitabilityGraph",
          title: "Profitability Analysis",
          description: "Profitability analysis chart",
          gridPosition: { x: 6, y: 2 },
          width: 6,
          height: 5,
          data: {},
          category: "charts",
          isVisible: true,
          layout: "comfortable",
        },
        {
          id: "incomeStatement_1",
          type: "incomeStatement",
          title: "Income Statement",
          description: "Income statement table",
          gridPosition: { x: 0, y: 7 },
          width: 12,
          height: 4,
          data: {},
          category: "tables",
          isVisible: true,
          layout: "comfortable",
        },
      ],
      layout_config: {
        cols: 12,
        rowHeight: 30,
        compactType: "vertical",
      },
      period_config: {
        period: "12M",
        startDate: "2023-01-01",
        endDate: "2023-12-31",
      },
      instance_id: "demo-instance",
      is_public: true,
      is_template: false,
      tags: ["executive", "kpi", "dashboard"],
      created_at: now,
      updated_at: now,
    },

    // 2. Cash Flow Analysis
    {
      id: "demo-board-2",
      user_id: userId,
      board_name: "Cash Flow Analysis",
      description: "Comprehensive cash flow monitoring and liquidity analysis",
      category: "dashboard",
      board_config: {
        title: "Cash Flow Analysis",
        subtitle: "Liquidity & Cash Management",
        theme: "blue",
      },
      elements: [
        {
          id: "cashOnHandCard_2",
          type: "cashOnHandCard",
          title: "Cash on Hand",
          description: "Current cash position",
          gridPosition: { x: 0, y: 0 },
          width: 4,
          height: 2,
          data: {},
          category: "kpi-cards",
          isVisible: true,
          layout: "comfortable",
        },
        {
          id: "revenueChart_2",
          type: "revenueChart",
          title: "Revenue Trend",
          description: "Monthly revenue trends",
          gridPosition: { x: 4, y: 0 },
          width: 8,
          height: 4,
          data: {},
          category: "charts",
          isVisible: true,
          layout: "comfortable",
        },
        {
          id: "cashFlow_2",
          type: "cashFlow",
          title: "Cash Flow Statement",
          description: "Detailed cash flow statement",
          gridPosition: { x: 0, y: 4 },
          width: 12,
          height: 6,
          data: {},
          category: "tables",
          isVisible: true,
          layout: "comfortable",
        },
      ],
      layout_config: {
        cols: 12,
        rowHeight: 30,
        compactType: "vertical",
      },
      period_config: {
        period: "12M",
        startDate: "2023-01-01",
        endDate: "2023-12-31",
      },
      instance_id: "demo-instance",
      is_public: true,
      is_template: false,
      tags: ["cash-flow", "liquidity", "analysis"],
      created_at: now,
      updated_at: now,
    },

    // 3. Profitability Analysis
    {
      id: "demo-board-3",
      user_id: userId,
      board_name: "Profitability Analysis",
      description: "Detailed profitability metrics and margin analysis",
      category: "dashboard",
      board_config: {
        title: "Profitability Analysis",
        subtitle: "Margins & Profitability Metrics",
        theme: "green",
      },
      elements: [
        {
          id: "grossProfitMarginCard_3",
          type: "grossProfitMarginCard",
          title: "Gross Profit Margin",
          description: "Gross profit margin",
          gridPosition: { x: 0, y: 0 },
          width: 3,
          height: 2,
          data: {},
          category: "kpi-cards",
          isVisible: true,
          layout: "comfortable",
        },
        {
          id: "netProfitMarginCard_3",
          type: "netProfitMarginCard",
          title: "Net Profit Margin",
          description: "Net profit margin",
          gridPosition: { x: 3, y: 0 },
          width: 3,
          height: 2,
          data: {},
          category: "kpi-cards",
          isVisible: true,
          layout: "comfortable",
        },
        {
          id: "accountsReceivableDays_3",
          type: "accountsReceivableDays",
          title: "A/R Days",
          description: "Accounts receivable days",
          gridPosition: { x: 6, y: 0 },
          width: 3,
          height: 2,
          data: {},
          category: "kpi-cards",
          isVisible: true,
          layout: "comfortable",
        },
        {
          id: "profitabilityGraph_3",
          type: "profitabilityGraph",
          title: "Profitability Trends",
          description: "Profitability trend analysis",
          gridPosition: { x: 0, y: 2 },
          width: 12,
          height: 6,
          data: {},
          category: "charts",
          isVisible: true,
          layout: "comfortable",
        },
      ],
      layout_config: {
        cols: 12,
        rowHeight: 30,
        compactType: "vertical",
      },
      period_config: {
        period: "12M",
        startDate: "2023-01-01",
        endDate: "2023-12-31",
      },
      instance_id: "demo-instance",
      is_public: true,
      is_template: false,
      tags: ["profitability", "margins", "analysis"],
      created_at: now,
      updated_at: now,
    },

    // 4. Department Performance
    {
      id: "demo-board-4",
      user_id: userId,
      board_name: "Department Performance",
      description: "Performance metrics by department and cost center",
      category: "departments",
      board_config: {
        title: "Department Performance",
        subtitle: "Cost Center Analysis",
        theme: "purple",
      },
      elements: [
        {
          id: "expensesChart_4",
          type: "expensesChart",
          title: "Department Expenses",
          description: "Expenses by department",
          gridPosition: { x: 0, y: 0 },
          width: 6,
          height: 4,
          data: {},
          category: "charts",
          isVisible: true,
          layout: "comfortable",
        },
        {
          id: "incomeStatement_4",
          type: "incomeStatement",
          title: "Department Summary",
          description: "Department performance summary",
          gridPosition: { x: 6, y: 0 },
          width: 6,
          height: 4,
          data: {},
          category: "tables",
          isVisible: true,
          layout: "comfortable",
        },
      ],
      layout_config: {
        cols: 12,
        rowHeight: 30,
        compactType: "vertical",
      },
      period_config: {
        period: "12M",
        startDate: "2023-01-01",
        endDate: "2023-12-31",
      },
      instance_id: "demo-instance",
      is_public: true,
      is_template: false,
      tags: ["departments", "performance", "cost-centers"],
      created_at: now,
      updated_at: now,
    },

    // 5. GL Account Analysis
    {
      id: "demo-board-5",
      user_id: userId,
      board_name: "GL Account Analysis",
      description:
        "General Ledger account analysis and drill-down capabilities",
      category: "accounts",
      board_config: {
        title: "GL Account Analysis",
        subtitle: "Account-level Financial Analysis",
        theme: "orange",
      },
      elements: [
        {
          id: "glAccountChart_5",
          type: "glAccountChart",
          title: "Account Balances",
          description: "Account balance trends",
          gridPosition: { x: 0, y: 0 },
          width: 8,
          height: 5,
          data: {},
          category: "charts",
          isVisible: true,
          layout: "comfortable",
        },
        {
          id: "balanceSheet_5",
          type: "balanceSheet",
          title: "Account Details",
          description: "Detailed account information",
          gridPosition: { x: 8, y: 0 },
          width: 4,
          height: 5,
          data: {},
          category: "tables",
          isVisible: true,
          layout: "comfortable",
        },
      ],
      layout_config: {
        cols: 12,
        rowHeight: 30,
        compactType: "vertical",
      },
      period_config: {
        period: "12M",
        startDate: "2023-01-01",
        endDate: "2023-12-31",
      },
      instance_id: "demo-instance",
      is_public: true,
      is_template: false,
      tags: ["gl-accounts", "analysis", "drill-down"],
      created_at: now,
      updated_at: now,
    },
  ];
};
