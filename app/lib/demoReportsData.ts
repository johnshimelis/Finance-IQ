// Demo reports data for pre-configured financial reports
// Provides 4 sample reports covering different reporting needs

export interface DemoReport {
  id: string;
  user_id: string;
  report_name: string;
  description: string;
  template_id: string;
  category: "standard" | "executive" | "analysis" | "custom";
  report_config: any;
  blocks: any[];
  period_config: any;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export const getDemoReportsData = (userId: string = "demo"): DemoReport[] => {
  const now = new Date().toISOString();

  return [
    // 1. Monthly Financial Report
    {
      id: "demo-report-1",
      user_id: userId,
      report_name: "Monthly Financial Report",
      description:
        "Comprehensive monthly report with all three financial statements",
      template_id: "monthly-standard",
      category: "standard",
      report_config: {
        title: "Monthly Financial Report",
        subtitle: "Income Statement, Balance Sheet & Cash Flow",
        logo_url: "",
        company_name: "Demo Corporation",
        report_date: new Date().toISOString(),
      },
      blocks: [
        {
          id: "block-1",
          type: "text",
          config: {
            content:
              "# Executive Summary\n\nThis report provides a comprehensive overview of the financial performance for the month.",
            fontSize: "medium",
          },
          order: 1,
        },
        {
          id: "block-2",
          type: "incomeStatement",
          config: {
            showComparison: true,
            comparisonPeriod: "previous-month",
          },
          order: 2,
        },
        {
          id: "block-3",
          type: "balanceSheet",
          config: {
            showComparison: true,
            comparisonPeriod: "previous-month",
          },
          order: 3,
        },
        {
          id: "block-4",
          type: "cashFlow",
          config: {
            showComparison: false,
          },
          order: 4,
        },
      ],
      period_config: {
        viewMode: "monthly",
        year: new Date().getFullYear(),
        month: new Date().getMonth() + 1,
      },
      tags: ["monthly", "comprehensive", "statements"],
      created_at: now,
      updated_at: now,
    },

    // 2. Executive Summary Report
    {
      id: "demo-report-2",
      user_id: userId,
      report_name: "Executive Summary",
      description: "High-level quarterly report with KPIs and key trends",
      template_id: "executive-quarterly",
      category: "executive",
      report_config: {
        title: "Quarterly Executive Summary",
        subtitle: "Key Metrics & Performance Indicators",
        logo_url: "",
        company_name: "Demo Corporation",
        report_date: new Date().toISOString(),
      },
      blocks: [
        {
          id: "block-1",
          type: "text",
          config: {
            content:
              "# Quarterly Performance Overview\n\nKey highlights and performance metrics for the quarter.",
            fontSize: "medium",
          },
          order: 1,
        },
        {
          id: "block-2",
          type: "quarterlyTable",
          config: {
            showYearOverYear: true,
          },
          order: 2,
        },
        {
          id: "block-3",
          type: "revenueChart",
          config: {
            chartType: "line",
            showTrend: true,
          },
          order: 3,
        },
        {
          id: "block-4",
          type: "cogsChart",
          config: {
            chartType: "bar",
            showPercentage: true,
          },
          order: 4,
        },
        {
          id: "block-5",
          type: "expensesChart",
          config: {
            chartType: "bar",
            breakdown: "category",
          },
          order: 5,
        },
        {
          id: "block-6",
          type: "text",
          config: {
            content:
              "## Key Insights\n\n- Revenue growth continues at healthy pace\n- Operating margins remain stable\n- Cash flow position is strong",
            fontSize: "small",
          },
          order: 6,
        },
      ],
      period_config: {
        viewMode: "quarterly",
        year: new Date().getFullYear(),
        quarter: Math.ceil((new Date().getMonth() + 1) / 3),
      },
      tags: ["executive", "quarterly", "summary"],
      created_at: now,
      updated_at: now,
    },

    // 3. Detailed Analysis Report
    {
      id: "demo-report-3",
      user_id: userId,
      report_name: "Detailed Financial Analysis",
      description:
        "In-depth analysis with all financial blocks and period comparisons",
      template_id: "detailed-analysis",
      category: "analysis",
      report_config: {
        title: "Detailed Financial Analysis",
        subtitle: "Comprehensive Multi-Period Analysis",
        logo_url: "",
        company_name: "Demo Corporation",
        report_date: new Date().toISOString(),
      },
      blocks: [
        {
          id: "block-1",
          type: "text",
          config: {
            content:
              "# Financial Analysis Report\n\nThis report provides detailed analysis across multiple periods with variance analysis.",
            fontSize: "medium",
          },
          order: 1,
        },
        {
          id: "block-2",
          type: "quarterlyTable",
          config: {
            showYearOverYear: true,
            showVariance: true,
          },
          order: 2,
        },
        {
          id: "block-3",
          type: "incomeStatement",
          config: {
            showComparison: true,
            comparisonPeriod: "previous-year",
            showVariancePercentage: true,
          },
          order: 3,
        },
        {
          id: "block-4",
          type: "text",
          config: {
            content: "## Revenue Analysis",
            fontSize: "medium",
          },
          order: 4,
        },
        {
          id: "block-5",
          type: "revenueChart",
          config: {
            chartType: "line",
            showTrend: true,
            periods: 12,
          },
          order: 5,
        },
        {
          id: "block-6",
          type: "text",
          config: {
            content: "## Cost Structure Analysis",
            fontSize: "medium",
          },
          order: 6,
        },
        {
          id: "block-7",
          type: "cogsChart",
          config: {
            chartType: "stacked-bar",
            breakdown: "detailed",
          },
          order: 7,
        },
        {
          id: "block-8",
          type: "expensesChart",
          config: {
            chartType: "stacked-bar",
            breakdown: "category",
          },
          order: 8,
        },
        {
          id: "block-9",
          type: "balanceSheet",
          config: {
            showComparison: true,
            comparisonPeriod: "previous-year",
          },
          order: 9,
        },
        {
          id: "block-10",
          type: "cashFlow",
          config: {
            showComparison: true,
          },
          order: 10,
        },
      ],
      period_config: {
        viewMode: "monthly",
        year: new Date().getFullYear(),
        month: new Date().getMonth() + 1,
      },
      tags: ["detailed", "analysis", "multi-period"],
      created_at: now,
      updated_at: now,
    },

    // 4. Custom Management Report
    {
      id: "demo-report-4",
      user_id: userId,
      report_name: "Management Dashboard Report",
      description:
        "Custom report combining key metrics, charts, and statements for management review",
      template_id: "custom-management",
      category: "custom",
      report_config: {
        title: "Management Dashboard",
        subtitle: "Monthly Performance Review",
        logo_url: "",
        company_name: "Demo Corporation",
        report_date: new Date().toISOString(),
      },
      blocks: [
        {
          id: "block-1",
          type: "text",
          config: {
            content:
              "# Management Review\n\n**Period:** Current Month\n**Prepared for:** Executive Team",
            fontSize: "medium",
          },
          order: 1,
        },
        {
          id: "block-2",
          type: "revenueChart",
          config: {
            chartType: "line",
            showTrend: true,
            periods: 6,
          },
          order: 2,
        },
        {
          id: "block-3",
          type: "text",
          config: {
            content: "## Financial Statements",
            fontSize: "medium",
          },
          order: 3,
        },
        {
          id: "block-4",
          type: "incomeStatement",
          config: {
            showComparison: true,
            comparisonPeriod: "previous-month",
          },
          order: 4,
        },
        {
          id: "block-5",
          type: "balanceSheet",
          config: {
            showComparison: true,
            comparisonPeriod: "previous-month",
          },
          order: 5,
        },
        {
          id: "block-6",
          type: "text",
          config: {
            content:
              "## Operating Metrics\n\nKey operating metrics and trends for management attention.",
            fontSize: "small",
          },
          order: 6,
        },
        {
          id: "block-7",
          type: "expensesChart",
          config: {
            chartType: "bar",
            breakdown: "category",
          },
          order: 7,
        },
      ],
      period_config: {
        viewMode: "monthly",
        year: new Date().getFullYear(),
        month: new Date().getMonth() + 1,
      },
      tags: ["management", "custom", "dashboard"],
      created_at: now,
      updated_at: now,
    },
  ];
};
