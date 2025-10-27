/**
 * Comprehensive Demo Data for Dashboard Board Visual Elements
 * This file defines the complete data contracts for all visual element types
 * available in the Dashboard/Board system.
 */

// ============================================================================
// BASE INTERFACES AND TYPES
// ============================================================================

export interface DemoDataPeriod {
  startMonth: string;
  endMonth: string;
}

export interface FinancialDataPoint {
  month: string;
  value: number;
  [key: string]: any;
}

export interface KPIItem {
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
}

export interface GLAccount {
  id: string;
  name: string;
  current: number;
  previous: number;
  change: number;
}

export interface QuarterlyData {
  metric: string;
  q1: number;
  q2: number;
  q3: number;
  q4: number;
}

// ============================================================================
// COMPREHENSIVE DEMO DATA CONTRACTS
// ============================================================================

export const DEMO_DATA_CONTRACTS = {
  // ========================================================================
  // 1. TEXT BLOCK
  // ========================================================================
  textBlock: {
    content:
      "This is a comprehensive text block that demonstrates rich text content capabilities. You can include **bold text**, *italic text*, and structured content to provide detailed explanations, insights, and analysis for your financial dashboard.",
    style: "paragraph" as const,
    editableContent: true,
    supportedStyles: ["paragraph", "heading1", "heading2", "heading3"] as const,
  },

  // ========================================================================
  // 2. INDIVIDUAL METRIC BLOCK
  // ========================================================================
  individualMetric: {
    metricTypes: {
      revenue: {
        value: 1580000,
        formattedValue: "$1,580,000",
        label: "Total Revenue",
        description: "Current period revenue",
        trend: "up" as const,
        changePercent: 12.3,
      },
      profit: {
        value: 27.2,
        formattedValue: "27.2%",
        label: "Profit Margin",
        description: "Net profit margin percentage",
        trend: "up" as const,
        changePercent: 3.3,
      },
      growth: {
        value: 12.3,
        formattedValue: "12.3%",
        label: "Revenue Growth",
        description: "Year-over-year growth rate",
        trend: "up" as const,
        changePercent: 0.8,
      },
      roi: {
        value: 18.7,
        formattedValue: "18.7%",
        label: "Return on Investment",
        description: "Overall ROI percentage",
        trend: "up" as const,
        changePercent: 2.1,
      },
    },
  },

  // ========================================================================
  // 3. GROUPED METRICS BLOCK
  // ========================================================================
  groupedMetrics: {
    title: "Key Financial Metrics",
    description: "Overview of important financial indicators",
    metricsToShow: ["revenue", "profit", "growth", "roi"],
    layout: "grid" as const,
    metrics: [
      {
        id: "revenue",
        label: "Revenue",
        value: "$1.58M",
        trend: "up",
        change: "+12.3%",
      },
      {
        id: "profit",
        label: "Profit Margin",
        value: "27.2%",
        trend: "up",
        change: "+3.3%",
      },
      {
        id: "growth",
        label: "Growth Rate",
        value: "12.3%",
        trend: "up",
        change: "+0.8%",
      },
      { id: "roi", label: "ROI", value: "18.7%", trend: "up", change: "+2.1%" },
    ],
  },

  // ========================================================================
  // 4. QUARTERLY TABLE BLOCK
  // ========================================================================
  quarterlyTable: {
    title: "Quarterly Performance",
    description: "Financial performance across quarters",
    headers: {
      metric: "Metric",
      q1: "Q1 2024",
      q2: "Q2 2024",
      q3: "Q3 2024",
      q4: "Q4 2024",
    },
    data: [
      {
        metric: "Revenue",
        q1: 1250000,
        q2: 1350000,
        q3: 1420000,
        q4: 1580000,
        formattedData: {
          q1: "$1,250,000",
          q2: "$1,350,000",
          q3: "$1,420,000",
          q4: "$1,580,000",
        },
      },
      {
        metric: "Gross Profit",
        q1: 812500,
        q2: 877500,
        q3: 923000,
        q4: 1027000,
        formattedData: {
          q1: "$812,500",
          q2: "$877,500",
          q3: "$923,000",
          q4: "$1,027,000",
        },
      },
      {
        metric: "Operating Expenses",
        q1: 542500,
        q2: 547500,
        q3: 583000,
        q4: 597000,
        formattedData: {
          q1: "$542,500",
          q2: "$547,500",
          q3: "$583,000",
          q4: "$597,000",
        },
      },
      {
        metric: "Net Profit",
        q1: 270000,
        q2: 330000,
        q3: 340000,
        q4: 430000,
        formattedData: {
          q1: "$270,000",
          q2: "$330,000",
          q3: "$340,000",
          q4: "$430,000",
        },
      },
      {
        metric: "Profit Margin",
        q1: 21.6,
        q2: 24.4,
        q3: 23.9,
        q4: 27.2,
        formattedData: {
          q1: "21.6%",
          q2: "24.4%",
          q3: "23.9%",
          q4: "27.2%",
        },
      },
    ] as QuarterlyData[],
  },

  // ========================================================================
  // 5. INCOME STATEMENT BLOCK
  // ========================================================================
  incomeStatement: {
    title: "Income Statement",
    description: "Revenue and expense breakdown for the current period",
    period: "Q4 2024",
    data: {
      revenue: {
        gross: 1580000,
        formatted: "$1,580,000",
        breakdown: [
          {
            category: "Product Sales",
            amount: 1200000,
            formatted: "$1,200,000",
          },
          {
            category: "Service Revenue",
            amount: 280000,
            formatted: "$280,000",
          },
          { category: "Other Income", amount: 100000, formatted: "$100,000" },
        ],
      },
      costOfGoodsSold: {
        total: 553000,
        formatted: "$553,000",
        breakdown: [
          {
            category: "Direct Materials",
            amount: 320000,
            formatted: "$320,000",
          },
          { category: "Direct Labor", amount: 180000, formatted: "$180,000" },
          {
            category: "Manufacturing Overhead",
            amount: 53000,
            formatted: "$53,000",
          },
        ],
      },
      grossProfit: {
        amount: 1027000,
        formatted: "$1,027,000",
        margin: 65.0,
      },
      operatingExpenses: {
        total: 597000,
        formatted: "$597,000",
        breakdown: [
          {
            category: "Sales & Marketing",
            amount: 280000,
            formatted: "$280,000",
          },
          {
            category: "General & Administrative",
            amount: 200000,
            formatted: "$200,000",
          },
          {
            category: "Research & Development",
            amount: 117000,
            formatted: "$117,000",
          },
        ],
      },
      operatingIncome: {
        amount: 430000,
        formatted: "$430,000",
        margin: 27.2,
      },
      netIncome: {
        amount: 354500,
        formatted: "$354,500",
        margin: 22.4,
      },
    },
  },

  // ========================================================================
  // 6. BALANCE SHEET BLOCK
  // ========================================================================
  balanceSheet: {
    title: "Balance Sheet",
    description: "Assets, liabilities and equity overview",
    asOfDate: "December 31, 2024",
    data: {
      assets: {
        current: {
          total: 2850000,
          formatted: "$2,850,000",
          breakdown: [
            {
              category: "Cash & Cash Equivalents",
              amount: 1250000,
              formatted: "$1,250,000",
            },
            {
              category: "Accounts Receivable",
              amount: 890000,
              formatted: "$890,000",
            },
            { category: "Inventory", amount: 650000, formatted: "$650,000" },
            {
              category: "Prepaid Expenses",
              amount: 60000,
              formatted: "$60,000",
            },
          ],
        },
        nonCurrent: {
          total: 1850000,
          formatted: "$1,850,000",
          breakdown: [
            {
              category: "Property, Plant & Equipment",
              amount: 1500000,
              formatted: "$1,500,000",
            },
            {
              category: "Intangible Assets",
              amount: 250000,
              formatted: "$250,000",
            },
            {
              category: "Other Long-term Assets",
              amount: 100000,
              formatted: "$100,000",
            },
          ],
        },
        total: {
          amount: 4700000,
          formatted: "$4,700,000",
        },
      },
      liabilities: {
        current: {
          total: 980000,
          formatted: "$980,000",
          breakdown: [
            {
              category: "Accounts Payable",
              amount: 420000,
              formatted: "$420,000",
            },
            {
              category: "Accrued Expenses",
              amount: 180000,
              formatted: "$180,000",
            },
            {
              category: "Short-term Debt",
              amount: 250000,
              formatted: "$250,000",
            },
            {
              category: "Current Portion of Long-term Debt",
              amount: 130000,
              formatted: "$130,000",
            },
          ],
        },
        nonCurrent: {
          total: 1200000,
          formatted: "$1,200,000",
          breakdown: [
            {
              category: "Long-term Debt",
              amount: 1000000,
              formatted: "$1,000,000",
            },
            {
              category: "Deferred Tax Liabilities",
              amount: 150000,
              formatted: "$150,000",
            },
            {
              category: "Other Long-term Liabilities",
              amount: 50000,
              formatted: "$50,000",
            },
          ],
        },
        total: {
          amount: 2180000,
          formatted: "$2,180,000",
        },
      },
      equity: {
        total: 2520000,
        formatted: "$2,520,000",
        breakdown: [
          { category: "Common Stock", amount: 500000, formatted: "$500,000" },
          {
            category: "Retained Earnings",
            amount: 1820000,
            formatted: "$1,820,000",
          },
          {
            category: "Additional Paid-in Capital",
            amount: 200000,
            formatted: "$200,000",
          },
        ],
      },
    },
  },

  // ========================================================================
  // 7. CASH FLOW BLOCK
  // ========================================================================
  cashFlow: {
    title: "Cash Flow Statement",
    description: "Operating, investing, and financing activities",
    period: "Year Ended December 31, 2024",
    data: {
      operating: {
        total: 485000,
        formatted: "$485,000",
        activities: [
          { category: "Net Income", amount: 354500, formatted: "$354,500" },
          {
            category: "Depreciation & Amortization",
            amount: 120000,
            formatted: "$120,000",
          },
          {
            category: "Changes in Working Capital",
            amount: 10500,
            formatted: "$10,500",
          },
        ],
      },
      investing: {
        total: -280000,
        formatted: "($280,000)",
        activities: [
          {
            category: "Capital Expenditures",
            amount: -350000,
            formatted: "($350,000)",
          },
          { category: "Asset Sales", amount: 70000, formatted: "$70,000" },
        ],
      },
      financing: {
        total: -125000,
        formatted: "($125,000)",
        activities: [
          {
            category: "Debt Payments",
            amount: -200000,
            formatted: "($200,000)",
          },
          {
            category: "Dividend Payments",
            amount: -50000,
            formatted: "($50,000)",
          },
          { category: "Stock Issuance", amount: 125000, formatted: "$125,000" },
        ],
      },
      netCashFlow: {
        amount: 80000,
        formatted: "$80,000",
      },
      beginningCash: {
        amount: 1170000,
        formatted: "$1,170,000",
      },
      endingCash: {
        amount: 1250000,
        formatted: "$1,250,000",
      },
    },
  },

  // ========================================================================
  // 8. REVENUE CHART BLOCK
  // ========================================================================
  revenueChart: {
    title: "Revenue Chart",
    description: "Revenue trends visualization",
    chartConfig: {
      chartType: "line" as const,
      chartColor: "#22c55e",
      showLegend: true,
      showGrid: true,
      showSummary: true,
    },
    data: [
      { month: "Jan", revenue: 1200000, formatted: "$1.20M" },
      { month: "Feb", revenue: 1250000, formatted: "$1.25M" },
      { month: "Mar", revenue: 1300000, formatted: "$1.30M" },
      { month: "Apr", revenue: 1350000, formatted: "$1.35M" },
      { month: "May", revenue: 1420000, formatted: "$1.42M" },
      { month: "Jun", revenue: 1480000, formatted: "$1.48M" },
      { month: "Jul", revenue: 1520000, formatted: "$1.52M" },
      { month: "Aug", revenue: 1550000, formatted: "$1.55M" },
      { month: "Sep", revenue: 1580000, formatted: "$1.58M" },
      { month: "Oct", revenue: 1620000, formatted: "$1.62M" },
      { month: "Nov", revenue: 1650000, formatted: "$1.65M" },
      { month: "Dec", revenue: 1680000, formatted: "$1.68M" },
    ],
    summary: {
      total: 18600000,
      formatted: "$18.60M",
      growth: 12.3,
      trend: "up" as const,
    },
  },

  // ========================================================================
  // 9. COGS CHART BLOCK
  // ========================================================================
  cogsChart: {
    title: "Cost of Goods Sold Analysis",
    description: "COGS trends and analysis with monthly breakdown",
    chartConfig: {
      chartType: "line" as const,
      chartColor: "#dc2626",
      showLegend: true,
      showGrid: true,
      showSummary: true,
    },
    data: [
      {
        month: "Jan",
        cogs: 420000,
        directLabor: 180000,
        materials: 240000,
        overhead: 45000,
        formatted: {
          cogs: "$420K",
          directLabor: "$180K",
          materials: "$240K",
          overhead: "$45K",
        },
      },
      {
        month: "Feb",
        cogs: 435000,
        directLabor: 185000,
        materials: 250000,
        overhead: 46000,
        formatted: {
          cogs: "$435K",
          directLabor: "$185K",
          materials: "$250K",
          overhead: "$46K",
        },
      },
      {
        month: "Mar",
        cogs: 428000,
        directLabor: 182000,
        materials: 246000,
        overhead: 47000,
        formatted: {
          cogs: "$428K",
          directLabor: "$182K",
          materials: "$246K",
          overhead: "$47K",
        },
      },
      {
        month: "Apr",
        cogs: 445000,
        directLabor: 190000,
        materials: 255000,
        overhead: 48000,
        formatted: {
          cogs: "$445K",
          directLabor: "$190K",
          materials: "$255K",
          overhead: "$48K",
        },
      },
      {
        month: "May",
        cogs: 452000,
        directLabor: 195000,
        materials: 257000,
        overhead: 49000,
        formatted: {
          cogs: "$452K",
          directLabor: "$195K",
          materials: "$257K",
          overhead: "$49K",
        },
      },
      {
        month: "Jun",
        cogs: 468000,
        directLabor: 200000,
        materials: 268000,
        overhead: 50000,
        formatted: {
          cogs: "$468K",
          directLabor: "$200K",
          materials: "$268K",
          overhead: "$50K",
        },
      },
    ],
    summary: {
      totalCOGS: 2648000,
      formatted: "$2.65M",
      averageMargin: 65.2,
      trend: "up" as const,
    },
  },

  // ========================================================================
  // 10. EXPENSES CHART BLOCK
  // ========================================================================
  expensesChart: {
    title: "Operating Expenses Analysis",
    description: "Operating expenses trends and analysis",
    chartConfig: {
      chartType: "line" as const,
      chartColor: "#7c3aed",
      showLegend: true,
      showGrid: true,
      showSummary: true,
    },
    data: [
      {
        month: "Jan",
        totalExpenses: 520000,
        salesMarketing: 240000,
        generalAdmin: 180000,
        researchDev: 100000,
        formatted: {
          totalExpenses: "$520K",
          salesMarketing: "$240K",
          generalAdmin: "$180K",
          researchDev: "$100K",
        },
      },
      {
        month: "Feb",
        totalExpenses: 535000,
        salesMarketing: 250000,
        generalAdmin: 185000,
        researchDev: 100000,
        formatted: {
          totalExpenses: "$535K",
          salesMarketing: "$250K",
          generalAdmin: "$185K",
          researchDev: "$100K",
        },
      },
      {
        month: "Mar",
        totalExpenses: 548000,
        salesMarketing: 258000,
        generalAdmin: 190000,
        researchDev: 100000,
        formatted: {
          totalExpenses: "$548K",
          salesMarketing: "$258K",
          generalAdmin: "$190K",
          researchDev: "$100K",
        },
      },
      {
        month: "Apr",
        totalExpenses: 562000,
        salesMarketing: 268000,
        generalAdmin: 194000,
        researchDev: 100000,
        formatted: {
          totalExpenses: "$562K",
          salesMarketing: "$268K",
          generalAdmin: "$194K",
          researchDev: "$100K",
        },
      },
      {
        month: "May",
        totalExpenses: 575000,
        salesMarketing: 275000,
        generalAdmin: 200000,
        researchDev: 100000,
        formatted: {
          totalExpenses: "$575K",
          salesMarketing: "$275K",
          generalAdmin: "$200K",
          researchDev: "$100K",
        },
      },
      {
        month: "Jun",
        totalExpenses: 597000,
        salesMarketing: 280000,
        generalAdmin: 217000,
        researchDev: 100000,
        formatted: {
          totalExpenses: "$597K",
          salesMarketing: "$280K",
          generalAdmin: "$217K",
          researchDev: "$100K",
        },
      },
    ],
    summary: {
      totalExpenses: 3337000,
      formatted: "$3.34M",
      growthRate: 8.2,
      trend: "up" as const,
    },
  },

  // ========================================================================
  // 11. GL ACCOUNT CHART BLOCK
  // ========================================================================
  glAccountChart: {
    title: "GL Account Analysis",
    description: "General ledger account analysis",
    chartConfig: {
      chartType: "line" as const,
      chartColor: "#059669",
      showLegend: true,
      showGrid: true,
      showSummary: true,
      groupsToShow: ["assets", "liabilities", "equity", "revenue", "expenses"],
      groupsConfig: {
        assets: {
          chartType: "line" as const,
          color: "#22c55e",
          category: "Assets",
          enabled: true,
        },
        liabilities: {
          chartType: "line" as const,
          color: "#ef4444",
          category: "Liabilities",
          enabled: true,
        },
        equity: {
          chartType: "line" as const,
          color: "#3b82f6",
          category: "Equity",
          enabled: true,
        },
        revenue: {
          chartType: "line" as const,
          color: "#10b981",
          category: "Revenue",
          enabled: true,
        },
        expenses: {
          chartType: "line" as const,
          color: "#f59e0b",
          category: "Expenses",
          enabled: true,
        },
      },
    },
    data: [
      {
        month: "Jan",
        assets: 4200000,
        liabilities: 1950000,
        equity: 2250000,
        revenue: 1200000,
        expenses: 980000,
        formatted: {
          assets: "$4.20M",
          liabilities: "$1.95M",
          equity: "$2.25M",
          revenue: "$1.20M",
          expenses: "$980K",
        },
      },
      {
        month: "Feb",
        assets: 4350000,
        liabilities: 2000000,
        equity: 2350000,
        revenue: 1250000,
        expenses: 1020000,
        formatted: {
          assets: "$4.35M",
          liabilities: "$2.00M",
          equity: "$2.35M",
          revenue: "$1.25M",
          expenses: "$1.02M",
        },
      },
      {
        month: "Mar",
        assets: 4480000,
        liabilities: 2050000,
        equity: 2430000,
        revenue: 1300000,
        expenses: 1080000,
        formatted: {
          assets: "$4.48M",
          liabilities: "$2.05M",
          equity: "$2.43M",
          revenue: "$1.30M",
          expenses: "$1.08M",
        },
      },
      {
        month: "Apr",
        assets: 4620000,
        liabilities: 2100000,
        equity: 2520000,
        revenue: 1350000,
        expenses: 1120000,
        formatted: {
          assets: "$4.62M",
          liabilities: "$2.10M",
          equity: "$2.52M",
          revenue: "$1.35M",
          expenses: "$1.12M",
        },
      },
      {
        month: "May",
        assets: 4700000,
        liabilities: 2150000,
        equity: 2550000,
        revenue: 1420000,
        expenses: 1180000,
        formatted: {
          assets: "$4.70M",
          liabilities: "$2.15M",
          equity: "$2.55M",
          revenue: "$1.42M",
          expenses: "$1.18M",
        },
      },
      {
        month: "Jun",
        assets: 4700000,
        liabilities: 2180000,
        equity: 2520000,
        revenue: 1580000,
        expenses: 1150000,
        formatted: {
          assets: "$4.70M",
          liabilities: "$2.18M",
          equity: "$2.52M",
          revenue: "$1.58M",
          expenses: "$1.15M",
        },
      },
    ],
  },

  // ========================================================================
  // 12. GL ACCOUNT COMPARISON BLOCK
  // ========================================================================
  glAccountComparison: {
    title: "GL Account Comparison",
    description: "Compare chart of accounts metrics between periods",
    comparisonMode: "previous" as const,
    accounts: [
      {
        id: "1000",
        name: "Cash & Cash Equivalents",
        current: 1250000,
        previous: 980000,
        change: 27.6,
        formatted: {
          current: "$1,250,000",
          previous: "$980,000",
          change: "+27.6%",
        },
      },
      {
        id: "1200",
        name: "Accounts Receivable",
        current: 890000,
        previous: 720000,
        change: 23.6,
        formatted: {
          current: "$890,000",
          previous: "$720,000",
          change: "+23.6%",
        },
      },
      {
        id: "1500",
        name: "Inventory",
        current: 650000,
        previous: 580000,
        change: 12.1,
        formatted: {
          current: "$650,000",
          previous: "$580,000",
          change: "+12.1%",
        },
      },
      {
        id: "2000",
        name: "Accounts Payable",
        current: 420000,
        previous: 380000,
        change: 10.5,
        formatted: {
          current: "$420,000",
          previous: "$380,000",
          change: "+10.5%",
        },
      },
      {
        id: "2500",
        name: "Accrued Expenses",
        current: 180000,
        previous: 165000,
        change: 9.1,
        formatted: {
          current: "$180,000",
          previous: "$165,000",
          change: "+9.1%",
        },
      },
    ] as GLAccount[],
    showValues: true,
    showPercentages: true,
    sortBy: "value" as const,
    sortOrder: "desc" as const,
    showGrid: true,
  },

  // ========================================================================
  // 13. KPI RESULTS BLOCK
  // ========================================================================
  kpiResults: {
    title: "KPI Results Dashboard",
    description: "Comprehensive KPI metrics with sparklines and trends",
    items: [
      {
        id: "1",
        label: "Revenue Growth",
        value: 12.3,
        format: "percent" as const,
        decimals: 1,
        sparkline: [8.5, 9.2, 10.1, 11.7, 12.3],
        delta: {
          value: "+0.6%",
          direction: "up" as const,
          tone: "positive" as const,
          note: "Consistent growth trajectory",
        },
      },
      {
        id: "2",
        label: "Profit Margin",
        value: 27.2,
        format: "percent" as const,
        decimals: 1,
        sparkline: [21.5, 22.1, 23.9, 25.8, 27.2],
        delta: {
          value: "+1.4%",
          direction: "up" as const,
          tone: "positive" as const,
          note: "Improved operational efficiency",
        },
      },
      {
        id: "3",
        label: "Customer Acquisition Cost",
        value: 125,
        format: "currency" as const,
        decimals: 0,
        sparkline: [140, 135, 130, 128, 125],
        delta: {
          value: "-2.3%",
          direction: "down" as const,
          tone: "positive" as const,
          note: "More efficient customer acquisition",
        },
      },
      {
        id: "4",
        label: "Return on Investment",
        value: 18.7,
        format: "percent" as const,
        decimals: 1,
        sparkline: [15.2, 16.1, 17.3, 18.1, 18.7],
        delta: {
          value: "+0.6%",
          direction: "up" as const,
          tone: "positive" as const,
          note: "Strong investment returns",
        },
      },
      {
        id: "5",
        label: "Days Sales Outstanding",
        value: 42,
        format: "days" as const,
        decimals: 0,
        sparkline: [48, 46, 44, 43, 42],
        delta: {
          value: "-2.3%",
          direction: "down" as const,
          tone: "positive" as const,
          note: "Faster collection times",
        },
      },
      {
        id: "6",
        label: "Inventory Turnover",
        value: 8.2,
        format: "times" as const,
        decimals: 1,
        sparkline: [7.1, 7.4, 7.8, 8.0, 8.2],
        delta: {
          value: "+2.5%",
          direction: "up" as const,
          tone: "positive" as const,
          note: "Improved inventory management",
        },
      },
    ] as KPIItem[],
  },

  // ========================================================================
  // 14. KPI PROFITABILITY CHART BLOCK (GOAL ACHIEVEMENT)
  // ========================================================================
  kpiProfitabilityChart: {
    title: "Goal Achievement",
    description: "Monthly goal achievement tracking and profitability metrics",
    chartConfig: {
      chartType: "line" as const,
      chartColor: "#3b82f6",
      showLegend: true,
      showGrid: true,
      showSummary: true,
      metricsToShow: [
        "grossProfitMargin",
        "operatingProfitMargin",
        "netIncomeMargin",
      ],
      metricsConfig: {
        grossProfitMargin: { chartType: "line" as const, color: "#22c55e" },
        operatingProfitMargin: { chartType: "line" as const, color: "#10b981" },
        netIncomeMargin: { chartType: "line" as const, color: "#3b82f6" },
      },
    },
    data: [
      {
        period: "Jan 2024",
        grossProfitMargin: 25.2 + Math.sin(0 * 0.5) * 5 + Math.random() * 3,
        operatingProfitMargin: 15.1 + Math.sin(0 * 0.3) * 4 + Math.random() * 2,
        netIncomeMargin: 12.3 + Math.sin(0 * 0.7) * 3 + Math.random() * 2,
        revenue: 100000 + 0 * 5000 + Math.random() * 10000,
        grossProfit: 25000 + 0 * 1200 + Math.random() * 2000,
        operatingProfit: 15000 + 0 * 800 + Math.random() * 1500,
      },
      {
        period: "Feb 2024",
        grossProfitMargin: 25.7 + Math.sin(1 * 0.5) * 5 + Math.random() * 3,
        operatingProfitMargin: 15.8 + Math.sin(1 * 0.3) * 4 + Math.random() * 2,
        netIncomeMargin: 12.9 + Math.sin(1 * 0.7) * 3 + Math.random() * 2,
        revenue: 105000 + 1 * 5000 + Math.random() * 10000,
        grossProfit: 26200 + 1 * 1200 + Math.random() * 2000,
        operatingProfit: 15800 + 1 * 800 + Math.random() * 1500,
      },
      {
        period: "Mar 2024",
        grossProfitMargin: 27.1 + Math.sin(2 * 0.5) * 5 + Math.random() * 3,
        operatingProfitMargin: 16.4 + Math.sin(2 * 0.3) * 4 + Math.random() * 2,
        netIncomeMargin: 13.5 + Math.sin(2 * 0.7) * 3 + Math.random() * 2,
        revenue: 110000 + 2 * 5000 + Math.random() * 10000,
        grossProfit: 27400 + 2 * 1200 + Math.random() * 2000,
        operatingProfit: 16600 + 2 * 800 + Math.random() * 1500,
      },
      {
        period: "Apr 2024",
        grossProfitMargin: 28.3 + Math.sin(3 * 0.5) * 5 + Math.random() * 3,
        operatingProfitMargin: 17.2 + Math.sin(3 * 0.3) * 4 + Math.random() * 2,
        netIncomeMargin: 14.1 + Math.sin(3 * 0.7) * 3 + Math.random() * 2,
        revenue: 115000 + 3 * 5000 + Math.random() * 10000,
        grossProfit: 28600 + 3 * 1200 + Math.random() * 2000,
        operatingProfit: 17400 + 3 * 800 + Math.random() * 1500,
      },
      {
        period: "May 2024",
        grossProfitMargin: 29.8 + Math.sin(4 * 0.5) * 5 + Math.random() * 3,
        operatingProfitMargin: 18.1 + Math.sin(4 * 0.3) * 4 + Math.random() * 2,
        netIncomeMargin: 14.8 + Math.sin(4 * 0.7) * 3 + Math.random() * 2,
        revenue: 120000 + 4 * 5000 + Math.random() * 10000,
        grossProfit: 29800 + 4 * 1200 + Math.random() * 2000,
        operatingProfit: 18200 + 4 * 800 + Math.random() * 1500,
      },
      {
        period: "Jun 2024",
        grossProfitMargin: 31.2 + Math.sin(5 * 0.5) * 5 + Math.random() * 3,
        operatingProfitMargin: 18.9 + Math.sin(5 * 0.3) * 4 + Math.random() * 2,
        netIncomeMargin: 15.4 + Math.sin(5 * 0.7) * 3 + Math.random() * 2,
        revenue: 125000 + 5 * 5000 + Math.random() * 10000,
        grossProfit: 31000 + 5 * 1200 + Math.random() * 2000,
        operatingProfit: 19000 + 5 * 800 + Math.random() * 1500,
      },
      {
        period: "Jul 2024",
        grossProfitMargin: 32.1 + Math.sin(6 * 0.5) * 5 + Math.random() * 3,
        operatingProfitMargin: 19.4 + Math.sin(6 * 0.3) * 4 + Math.random() * 2,
        netIncomeMargin: 15.9 + Math.sin(6 * 0.7) * 3 + Math.random() * 2,
        revenue: 130000 + 6 * 5000 + Math.random() * 10000,
        grossProfit: 32200 + 6 * 1200 + Math.random() * 2000,
        operatingProfit: 19800 + 6 * 800 + Math.random() * 1500,
      },
      {
        period: "Aug 2024",
        grossProfitMargin: 30.7 + Math.sin(7 * 0.5) * 5 + Math.random() * 3,
        operatingProfitMargin: 18.8 + Math.sin(7 * 0.3) * 4 + Math.random() * 2,
        netIncomeMargin: 15.3 + Math.sin(7 * 0.7) * 3 + Math.random() * 2,
        revenue: 135000 + 7 * 5000 + Math.random() * 10000,
        grossProfit: 33400 + 7 * 1200 + Math.random() * 2000,
        operatingProfit: 20600 + 7 * 800 + Math.random() * 1500,
      },
      {
        period: "Sep 2024",
        grossProfitMargin: 28.9 + Math.sin(8 * 0.5) * 5 + Math.random() * 3,
        operatingProfitMargin: 17.6 + Math.sin(8 * 0.3) * 4 + Math.random() * 2,
        netIncomeMargin: 14.7 + Math.sin(8 * 0.7) * 3 + Math.random() * 2,
        revenue: 140000 + 8 * 5000 + Math.random() * 10000,
        grossProfit: 34600 + 8 * 1200 + Math.random() * 2000,
        operatingProfit: 21400 + 8 * 800 + Math.random() * 1500,
      },
      {
        period: "Oct 2024",
        grossProfitMargin: 26.8 + Math.sin(9 * 0.5) * 5 + Math.random() * 3,
        operatingProfitMargin: 16.2 + Math.sin(9 * 0.3) * 4 + Math.random() * 2,
        netIncomeMargin: 13.9 + Math.sin(9 * 0.7) * 3 + Math.random() * 2,
        revenue: 145000 + 9 * 5000 + Math.random() * 10000,
        grossProfit: 35800 + 9 * 1200 + Math.random() * 2000,
        operatingProfit: 22200 + 9 * 800 + Math.random() * 1500,
      },
      {
        period: "Nov 2024",
        grossProfitMargin: 25.3 + Math.sin(10 * 0.5) * 5 + Math.random() * 3,
        operatingProfitMargin:
          15.1 + Math.sin(10 * 0.3) * 4 + Math.random() * 2,
        netIncomeMargin: 13.2 + Math.sin(10 * 0.7) * 3 + Math.random() * 2,
        revenue: 150000 + 10 * 5000 + Math.random() * 10000,
        grossProfit: 37000 + 10 * 1200 + Math.random() * 2000,
        operatingProfit: 23000 + 10 * 800 + Math.random() * 1500,
      },
      {
        period: "Dec 2024",
        grossProfitMargin: 24.9 + Math.sin(11 * 0.5) * 5 + Math.random() * 3,
        operatingProfitMargin:
          14.8 + Math.sin(11 * 0.3) * 4 + Math.random() * 2,
        netIncomeMargin: 12.8 + Math.sin(11 * 0.7) * 3 + Math.random() * 2,
        revenue: 155000 + 11 * 5000 + Math.random() * 10000,
        grossProfit: 38200 + 11 * 1200 + Math.random() * 2000,
        operatingProfit: 23800 + 11 * 800 + Math.random() * 1500,
      },
    ],
    summary: {
      avgGrossMargin: 28.2,
      avgOperatingMargin: 16.9,
      avgNetMargin: 14.3,
      trend: "up" as const,
    },
  },

  // ========================================================================
  // 15. KPI PROFITABILITY TABLE BLOCK
  // ========================================================================
  kpiProfitabilityTable: {
    title: "KPI Profitability Table",
    description: "Profitability KPI data table with detailed metrics",
    tableConfig: {
      showSummary: true,
      showTable: true,
    },
    data: [
      {
        metric: "Gross Profit Margin",
        current: 69.3,
        previous: 65.2,
        change: 4.1,
        target: 70.0,
        status: "good" as const,
        formatted: {
          current: "69.3%",
          previous: "65.2%",
          change: "+4.1%",
          target: "70.0%",
        },
      },
      {
        metric: "Net Profit Margin",
        current: 27.2,
        previous: 21.6,
        change: 5.6,
        target: 25.0,
        status: "excellent" as const,
        formatted: {
          current: "27.2%",
          previous: "21.6%",
          change: "+5.6%",
          target: "25.0%",
        },
      },
      {
        metric: "Operating Margin",
        current: 46.7,
        previous: 42.3,
        change: 4.4,
        target: 45.0,
        status: "excellent" as const,
        formatted: {
          current: "46.7%",
          previous: "42.3%",
          change: "+4.4%",
          target: "45.0%",
        },
      },
      {
        metric: "EBITDA Margin",
        current: 52.1,
        previous: 48.7,
        change: 3.4,
        target: 50.0,
        status: "excellent" as const,
        formatted: {
          current: "52.1%",
          previous: "48.7%",
          change: "+3.4%",
          target: "50.0%",
        },
      },
    ],
  },

  // ========================================================================
  // 16. KPI LIQUIDITY CHART BLOCK
  // ========================================================================
  kpiLiquidityChart: {
    title: "KPI Liquidity Analysis",
    description: "Liquidity metrics visualization",
    chartConfig: {
      chartType: "line" as const,
      chartColor: "#0891b2",
      showLegend: true,
      showGrid: true,
      showSummary: true,
      metricsToShow: ["currentRatio", "quickRatio", "cashRatio"],
      metricsConfig: {
        currentRatio: { chartType: "line" as const, color: "#3b82f6" },
        quickRatio: { chartType: "line" as const, color: "#10b981" },
        cashRatio: { chartType: "line" as const, color: "#f59e0b" },
      },
    },
    data: [
      {
        month: "Jan",
        currentRatio: 2.8,
        quickRatio: 2.1,
        cashRatio: 1.2,
        formatted: {
          currentRatio: "2.8:1",
          quickRatio: "2.1:1",
          cashRatio: "1.2:1",
        },
      },
      {
        month: "Feb",
        currentRatio: 2.9,
        quickRatio: 2.2,
        cashRatio: 1.3,
        formatted: {
          currentRatio: "2.9:1",
          quickRatio: "2.2:1",
          cashRatio: "1.3:1",
        },
      },
      {
        month: "Mar",
        currentRatio: 3.0,
        quickRatio: 2.3,
        cashRatio: 1.4,
        formatted: {
          currentRatio: "3.0:1",
          quickRatio: "2.3:1",
          cashRatio: "1.4:1",
        },
      },
      {
        month: "Apr",
        currentRatio: 3.1,
        quickRatio: 2.4,
        cashRatio: 1.5,
        formatted: {
          currentRatio: "3.1:1",
          quickRatio: "2.4:1",
          cashRatio: "1.5:1",
        },
      },
      {
        month: "May",
        currentRatio: 3.2,
        quickRatio: 2.5,
        cashRatio: 1.6,
        formatted: {
          currentRatio: "3.2:1",
          quickRatio: "2.5:1",
          cashRatio: "1.6:1",
        },
      },
      {
        month: "Jun",
        currentRatio: 2.9,
        quickRatio: 2.2,
        cashRatio: 1.3,
        formatted: {
          currentRatio: "2.9:1",
          quickRatio: "2.2:1",
          cashRatio: "1.3:1",
        },
      },
    ],
    summary: {
      avgCurrentRatio: 3.0,
      avgQuickRatio: 2.3,
      avgCashRatio: 1.4,
      trend: "stable" as const,
    },
  },

  // ========================================================================
  // 17. KPI LIQUIDITY TABLE BLOCK
  // ========================================================================
  kpiLiquidityTable: {
    title: "KPI Liquidity Table",
    description: "Liquidity KPI data table",
    tableConfig: {
      showSummary: true,
      showTable: true,
    },
    data: [
      {
        metric: "Current Ratio",
        current: 2.9,
        previous: 2.8,
        change: 0.1,
        target: 2.5,
        status: "excellent" as const,
        formatted: {
          current: "2.9:1",
          previous: "2.8:1",
          change: "+0.1",
          target: "2.5:1",
        },
      },
      {
        metric: "Quick Ratio",
        current: 2.2,
        previous: 2.1,
        change: 0.1,
        target: 2.0,
        status: "excellent" as const,
        formatted: {
          current: "2.2:1",
          previous: "2.1:1",
          change: "+0.1",
          target: "2.0:1",
        },
      },
      {
        metric: "Cash Ratio",
        current: 1.3,
        previous: 1.2,
        change: 0.1,
        target: 1.0,
        status: "excellent" as const,
        formatted: {
          current: "1.3:1",
          previous: "1.2:1",
          change: "+0.1",
          target: "1.0:1",
        },
      },
      {
        metric: "Working Capital",
        current: 1870000,
        previous: 1750000,
        change: 120000,
        target: 1500000,
        status: "excellent" as const,
        formatted: {
          current: "$1,870,000",
          previous: "$1,750,000",
          change: "+$120,000",
          target: "$1,500,000",
        },
      },
    ],
  },

  // ========================================================================
  // 18. KPI EFFICIENCY CHART BLOCK
  // ========================================================================
  kpiEfficiencyChart: {
    title: "KPI Efficiency Analysis",
    description: "Efficiency metrics visualization",
    chartConfig: {
      chartType: "line" as const,
      chartColor: "#0891b2",
      showLegend: true,
      showGrid: true,
      showSummary: true,
      metricsToShow: [
        "assetTurnover",
        "inventoryTurnover",
        "receivablesTurnover",
      ],
      metricsConfig: {
        assetTurnover: { chartType: "line" as const, color: "#3b82f6" },
        inventoryTurnover: { chartType: "line" as const, color: "#10b981" },
        receivablesTurnover: { chartType: "line" as const, color: "#f59e0b" },
      },
    },
    data: [
      {
        month: "Jan",
        assetTurnover: 1.2,
        inventoryTurnover: 7.1,
        receivablesTurnover: 12.5,
        formatted: {
          assetTurnover: "1.2x",
          inventoryTurnover: "7.1x",
          receivablesTurnover: "12.5x",
        },
      },
      {
        month: "Feb",
        assetTurnover: 1.3,
        inventoryTurnover: 7.4,
        receivablesTurnover: 13.2,
        formatted: {
          assetTurnover: "1.3x",
          inventoryTurnover: "7.4x",
          receivablesTurnover: "13.2x",
        },
      },
      {
        month: "Mar",
        assetTurnover: 1.4,
        inventoryTurnover: 7.8,
        receivablesTurnover: 13.8,
        formatted: {
          assetTurnover: "1.4x",
          inventoryTurnover: "7.8x",
          receivablesTurnover: "13.8x",
        },
      },
      {
        month: "Apr",
        assetTurnover: 1.5,
        inventoryTurnover: 8.0,
        receivablesTurnover: 14.1,
        formatted: {
          assetTurnover: "1.5x",
          inventoryTurnover: "8.0x",
          receivablesTurnover: "14.1x",
        },
      },
      {
        month: "May",
        assetTurnover: 1.6,
        inventoryTurnover: 8.2,
        receivablesTurnover: 14.5,
        formatted: {
          assetTurnover: "1.6x",
          inventoryTurnover: "8.2x",
          receivablesTurnover: "14.5x",
        },
      },
      {
        month: "Jun",
        assetTurnover: 1.7,
        inventoryTurnover: 8.2,
        receivablesTurnover: 15.2,
        formatted: {
          assetTurnover: "1.7x",
          inventoryTurnover: "8.2x",
          receivablesTurnover: "15.2x",
        },
      },
    ],
    summary: {
      avgAssetTurnover: 1.5,
      avgInventoryTurnover: 7.8,
      avgReceivablesTurnover: 13.9,
      trend: "up" as const,
    },
  },

  // ========================================================================
  // 19. KPI EFFICIENCY TABLE BLOCK
  // ========================================================================
  kpiEfficiencyTable: {
    title: "KPI Efficiency Table",
    description: "Efficiency KPI data table",
    tableConfig: {
      showSummary: true,
      showTable: true,
    },
    data: [
      {
        metric: "Asset Turnover",
        current: 1.7,
        previous: 1.2,
        change: 0.5,
        target: 1.5,
        status: "excellent" as const,
        formatted: {
          current: "1.7x",
          previous: "1.2x",
          change: "+0.5x",
          target: "1.5x",
        },
      },
      {
        metric: "Inventory Turnover",
        current: 8.2,
        previous: 7.1,
        change: 1.1,
        target: 8.0,
        status: "excellent" as const,
        formatted: {
          current: "8.2x",
          previous: "7.1x",
          change: "+1.1x",
          target: "8.0x",
        },
      },
      {
        metric: "Receivables Turnover",
        current: 15.2,
        previous: 12.5,
        change: 2.7,
        target: 12.0,
        status: "excellent" as const,
        formatted: {
          current: "15.2x",
          previous: "12.5x",
          change: "+2.7x",
          target: "12.0x",
        },
      },
      {
        metric: "Days Sales Outstanding",
        current: 24,
        previous: 29,
        change: -5,
        target: 30,
        status: "excellent" as const,
        formatted: {
          current: "24 days",
          previous: "29 days",
          change: "-5 days",
          target: "30 days",
        },
      },
    ],
  },

  // ========================================================================
  // 20. PROFITABILITY GRAPH BLOCK
  // ========================================================================
  profitabilityGraph: {
    title: "Profitability Analysis",
    description: "Revenue vs costs breakeven analysis and profit trends",
    breakevenPoint: 850000,
    targetProfit: 500000,
    data: [
      {
        month: "Jan",
        revenue: 1250000,
        costs: 980000,
        profit: 270000,
        margin: 21.6,
        formatted: {
          revenue: "$1.25M",
          costs: "$980K",
          profit: "$270K",
          margin: "21.6%",
        },
      },
      {
        month: "Feb",
        revenue: 1350000,
        costs: 1020000,
        profit: 330000,
        margin: 24.4,
        formatted: {
          revenue: "$1.35M",
          costs: "$1.02M",
          profit: "$330K",
          margin: "24.4%",
        },
      },
      {
        month: "Mar",
        revenue: 1420000,
        costs: 1080000,
        profit: 340000,
        margin: 23.9,
        formatted: {
          revenue: "$1.42M",
          costs: "$1.08M",
          profit: "$340K",
          margin: "23.9%",
        },
      },
      {
        month: "Apr",
        revenue: 1480000,
        costs: 1120000,
        profit: 360000,
        margin: 24.3,
        formatted: {
          revenue: "$1.48M",
          costs: "$1.12M",
          profit: "$360K",
          margin: "24.3%",
        },
      },
      {
        month: "May",
        revenue: 1550000,
        costs: 1180000,
        profit: 370000,
        margin: 23.9,
        formatted: {
          revenue: "$1.55M",
          costs: "$1.18M",
          profit: "$370K",
          margin: "23.9%",
        },
      },
      {
        month: "Jun",
        revenue: 1580000,
        costs: 1150000,
        profit: 430000,
        margin: 27.2,
        formatted: {
          revenue: "$1.58M",
          costs: "$1.15M",
          profit: "$430K",
          margin: "27.2%",
        },
      },
    ],
    analysis: {
      avgMargin: 24.2,
      profitTrend: "up" as const,
      breakevenStatus: "exceeded" as const,
      targetStatus: "on_track" as const,
    },
  },

  // ========================================================================
  // 21. EXECUTIVE SUMMARY BLOCK
  // ========================================================================
  executiveSummary: {
    title: "Executive Summary",
    description: "Key highlights and performance overview",
    content:
      "Our company has demonstrated exceptional financial performance this quarter with revenue growth of 12.3% and significantly improved profit margins reaching 27.2%. Key achievements include expanding market share in our core segments, optimizing operational efficiency, and strengthening our balance sheet position. The outlook remains very positive with projected continued growth in the upcoming quarters driven by new product launches and strategic market expansion initiatives.",
    items: [
      {
        id: "1",
        label: "Revenue Growth",
        title: "Strong Revenue Performance",
        subtitle: "12.3% growth vs previous period",
        description:
          "Revenue reached $1.58M driven by new product launches and market expansion",
        trend: "up" as const,
        icon: "TrendingUp",
      },
      {
        id: "2",
        label: "Profitability",
        title: "Margin Improvement",
        subtitle: "27.2% profit margin achieved",
        description:
          "Significant improvement in operational efficiency and cost management",
        trend: "up" as const,
        icon: "DollarSign",
      },
      {
        id: "3",
        label: "Liquidity",
        title: "Strong Financial Position",
        subtitle: "2.9:1 current ratio maintained",
        description: "Healthy cash position and working capital management",
        trend: "up" as const,
        icon: "Activity",
      },
    ],
  },

  // ========================================================================
  // 22. FINANCIAL ANALYSIS BLOCK
  // ========================================================================
  financialAnalysis: {
    title: "Financial Analysis",
    description: "Comprehensive analysis of financial performance",
    layout: "grid" as const,
    items: [
      {
        id: "1",
        title: "Revenue Growth Analysis",
        description: "Strong quarterly performance",
        content:
          "Revenue increased by 12.3% compared to last quarter, driven by new product launches and successful market expansion initiatives. The growth trajectory shows consistent improvement across all business segments.",
        rowIndex: 0,
        columnIndex: 0,
      },
      {
        id: "2",
        title: "Cost Management Excellence",
        description: "Improved operational efficiency",
        content:
          "Operating expenses were well controlled, resulting in a 3.3% improvement in profit margins. Key efficiency gains were achieved through process optimization and strategic cost reduction initiatives.",
        rowIndex: 0,
        columnIndex: 1,
      },
      {
        id: "3",
        title: "Market Position Strengthening",
        description: "Competitive advantage expansion",
        content:
          "We've strengthened our market position with innovative solutions and enhanced customer relationships. Customer satisfaction scores improved by 15% while customer acquisition costs decreased.",
        rowIndex: 1,
        columnIndex: 0,
      },
      {
        id: "4",
        title: "Future Growth Prospects",
        description: "Strategic outlook",
        content:
          "Looking ahead, we anticipate continued growth driven by our expanded product portfolio and entry into new geographic markets. Investment in R&D positions us well for long-term success.",
        rowIndex: 1,
        columnIndex: 1,
      },
    ],
  },

  // ========================================================================
  // 23. FUTURE OUTLOOK BLOCK
  // ========================================================================
  futureOutlook: {
    title: "Future Outlook",
    description: "Strategic projections and market opportunities",
    content:
      "Looking ahead to the next fiscal year, we anticipate continued strong growth in our core markets with projected revenue increases of 15-20%. Our strategic investment in R&D and market expansion positions us exceptionally well for capturing new opportunities. Key growth drivers include our expanded product portfolio, entry into emerging markets, and strategic partnerships. We remain focused on operational excellence and customer satisfaction as fundamental pillars of sustainable growth, while maintaining our commitment to profitability and shareholder value creation.",
    projections: {
      revenueGrowth: "15-20%",
      marketExpansion: "3 new regions",
      productLaunches: "5 new products",
      investmentFocus: ["R&D", "Market Expansion", "Strategic Partnerships"],
    },
  },

  // ========================================================================
  // 24. BANNER BLOCK
  // ========================================================================
  banner: {
    text: "Q4 2024 Financial Performance Highlights",
    backgroundColor: "#dbeafe",
    textColor: "#1e40af",
    alignment: "center" as const,
    variants: {
      success: { backgroundColor: "#dcfce7", textColor: "#166534" },
      warning: { backgroundColor: "#fef3c7", textColor: "#92400e" },
      info: { backgroundColor: "#dbeafe", textColor: "#1e40af" },
      neutral: { backgroundColor: "#f3f4f6", textColor: "#374151" },
    },
  },

  // ========================================================================
  // 25. MEDIA BLOCK
  // ========================================================================
  media: {
    mediaType: "image" as const,
    title: "Performance Chart",
    caption:
      "Visual representation of quarterly performance trends and key financial metrics",
    url: "/public/revenue.png",
    alt: "Quarterly performance chart showing revenue growth trends",
    supportedTypes: ["image", "video", "gallery"] as const,
    placeholderImages: [
      "/public/revenue.png",
      "/public/expenses.png",
      "/public/profitability.png",
      "/public/report-1.png",
      "/public/report-2.png",
    ],
  },

  // ========================================================================
  // 26. COLUMN WRAPPER BLOCK
  // ========================================================================
  columnWrapper: {
    columns: [],
    columnCount: 2 as const,
    supportedCounts: [1, 2, 3] as const,
    defaultContent: {
      leftColumn:
        "This is the left column content. You can add any type of content here including text, metrics, or other visual elements.",
      rightColumn:
        "This is the right column content. Column layouts are perfect for side-by-side comparisons or complementary information.",
    },
  },

  // ========================================================================
  // 27. PAGE BREAK BLOCK
  // ========================================================================
  pageBreak: {
    label: "Page Break",
    description: "Forces content below to start on a new page in PDF exports",
    isVisible: false, // Typically not visible in dashboard view
  },

  // ========================================================================
  // 28. FOOTER BLOCK
  // ========================================================================
  footer: {
    companyText: "FinanceIQ Analytics",
    copyrightText:
      "© 2024 FinanceIQ. All rights reserved. | Confidential and Proprietary",
    additionalInfo: "Professional Financial Analytics Platform",
    contactInfo: "support@financeiq.com",
  },
};

// ============================================================================
// UTILITY FUNCTIONS FOR DEMO DATA
// ============================================================================

/**
 * Get demo data for a specific visual element type
 */
export function getDemoDataForElement(elementType: string): any {
  const demoDataKey = elementType
    .replace(/([A-Z])/g, (match) => match.toLowerCase())
    .replace(/^([a-z])/, (match) => match.toLowerCase());

  return (
    DEMO_DATA_CONTRACTS[demoDataKey as keyof typeof DEMO_DATA_CONTRACTS] || null
  );
}

/**
 * Generate realistic financial data points for charts
 */
export function generateFinancialDataPoints(
  months: number = 12,
  baseValue: number = 1000000,
  growthRate: number = 0.05,
  volatility: number = 0.1
): FinancialDataPoint[] {
  const data: FinancialDataPoint[] = [];
  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  for (let i = 0; i < months; i++) {
    const monthGrowth = 1 + growthRate / 12;
    const randomVariation = 1 + (Math.random() - 0.5) * volatility;
    const value = baseValue * Math.pow(monthGrowth, i) * randomVariation;

    data.push({
      month: monthNames[i % 12],
      value: Math.round(value),
      formatted: `$${(value / 1000000).toFixed(2)}M`,
    });
  }

  return data;
}

/**
 * Generate KPI items with realistic data
 */
export function generateKPIItems(count: number = 6): KPIItem[] {
  const kpiTemplates = [
    { label: "Revenue Growth", format: "percent" as const, baseValue: 12.3 },
    { label: "Profit Margin", format: "percent" as const, baseValue: 27.2 },
    {
      label: "Customer Acquisition Cost",
      format: "currency" as const,
      baseValue: 125,
    },
    {
      label: "Return on Investment",
      format: "percent" as const,
      baseValue: 18.7,
    },
    { label: "Days Sales Outstanding", format: "days" as const, baseValue: 42 },
    { label: "Inventory Turnover", format: "times" as const, baseValue: 8.2 },
  ];

  return kpiTemplates.slice(0, count).map((template, index) => ({
    id: (index + 1).toString(),
    label: template.label,
    value: template.baseValue,
    format: template.format,
    decimals: template.format === "currency" ? 0 : 1,
    sparkline: Array.from(
      { length: 5 },
      (_, i) =>
        template.baseValue * (0.8 + 0.4 * (i / 4)) * (0.9 + Math.random() * 0.2)
    ),
    delta: {
      value: `+${(Math.random() * 5).toFixed(1)}%`,
      direction: "up" as const,
      tone: "positive" as const,
    },
  }));
}

/**
 * Format currency values consistently
 */
export function formatCurrency(value: number): string {
  if (value >= 1000000) {
    return `$${(value / 1000000).toFixed(0)}M`;
  } else if (value >= 1000) {
    return `$${(value / 1000).toFixed(0)}K`;
  } else {
    return `$${Math.round(value).toLocaleString()}`;
  }
}

/**
 * Format percentage values consistently
 */
export function formatPercentage(value: number, decimals: number = 1): string {
  return `${value.toFixed(decimals)}%`;
}

/**
 * Get default selected period
 */
export function getDefaultSelectedPeriod(): DemoDataPeriod {
  return {
    startMonth: "january-2024",
    endMonth: "december-2024",
  };
}

// Export the main demo data object
export default DEMO_DATA_CONTRACTS;
