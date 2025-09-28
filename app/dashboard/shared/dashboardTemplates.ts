import {
  FileText,
  Building,
  BookOpen,
  Plus,
  Layers,
  MapPin,
  Briefcase,
  CreditCard,
  Trash2,
} from "lucide-react";

export const dashboardTemplates = [
  {
    id: "accounts",
    name: "Accounts",
    description: "Create a dashboard focused on a specific account.",
    icon: "CreditCard",
    color: "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800",
    templates: [
      {
        id: "financial-overview",
        name: "Financial Overview",
        description: "Comprehensive view of account performance with key metrics and trends",
        components: [
          { type: "totalRevenueCard", x: 0, y: 0, w: 3, h: 2 },
          { type: "grossProfitMarginCard", x: 3, y: 0, w: 3, h: 2 },
          { type: "revenueChart", x: 0, y: 2, w: 6, h: 5 },
          { type: "incomeStatement", x: 0, y: 7, w: 4, h: 8 },
          { type: "balanceSheet", x: 4, y: 7, w: 4, h: 8 }
        ]
      },
      {
        id: "budget-tracking",
        name: "Budget Tracking",
        description: "Monitor budget vs actual performance with variance analysis",
        components: [
          { type: "cashOnHandCard", x: 0, y: 0, w: 3, h: 2 },
          { type: "netProfitMarginCard", x: 3, y: 0, w: 3, h: 2 },
          { type: "assetTurnover", x: 6, y: 0, w: 3, h: 2 },
          { type: "expensesChart", x: 0, y: 2, w: 6, h: 8 },
          { type: "individualMetric", x: 6, y: 2, w: 3, h: 4 }
        ]
      },
      {
        id: "cost-analysis",
        name: "Cost Analysis",
        description: "Detailed cost breakdown and efficiency metrics for account management",
        components: [
          { type: "cogsChart", x: 0, y: 0, w: 8, h: 5 },
          { type: "expensesChart", x: 0, y: 5, w: 6, h: 8 },
          { type: "kpiEfficiencyChart", x: 6, y: 5, w: 6, h: 5 },
          { type: "individualMetric", x: 8, y: 0, w: 3, h: 4 },
          { type: "metricsGroup", x: 0, y: 13, w: 8, h: 9 }
        ]
      }
    ]
  },
  {
    id: "classes",
    name: "Classes",
    description: "Create a dashboard focused on a specific class.",
    icon: "Layers",
    color: "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800",
    templates: [
      {
        id: "project-performance",
        name: "Project Performance",
        description: "Track project profitability and resource utilization by class",
        components: [
          { type: "totalRevenueCard", x: 0, y: 0, w: 3, h: 2 },
          { type: "grossProfitMarginCard", x: 3, y: 0, w: 3, h: 2 },
          { type: "netProfitMarginCard", x: 6, y: 0, w: 3, h: 2 },
          { type: "profitabilityGraph", x: 0, y: 2, w: 8, h: 5 },
          { type: "kpiProfitabilityChart", x: 0, y: 7, w: 6, h: 5 },
          { type: "kpiProfitabilityTable", x: 6, y: 7, w: 6, h: 5 }
        ]
      },
      {
        id: "resource-allocation",
        name: "Resource Allocation",
        description: "Analyze resource distribution and efficiency across classes",
        components: [
          { type: "assetTurnover", x: 0, y: 0, w: 6, h: 4 },
          { type: "inventoryDays", x: 6, y: 0, w: 6, h: 4 },
          { type: "kpiEfficiencyChart", x: 0, y: 4, w: 6, h: 6 },
          { type: "individualMetric", x: 6, y: 4, w: 6, h: 6 },
          { type: "individualMetric", x: 0, y: 10, w: 12, h: 6 }
        ]
      },
      {
        id: "class-profitability",
        name: "Class Profitability",
        description: "Comprehensive profitability analysis and comparison between classes",
        components: [
          { type: "revenueChart", x: 0, y: 0, w: 6, h: 6 },
          { type: "cogsChart", x: 6, y: 0, w: 6, h: 6 },
          { type: "kpiProfitabilityChart", x: 0, y: 6, w: 12, h: 6 },
          { type: "individualMetric", x: 0, y: 12, w: 6, h: 6 },
          { type: "metricsGroup", x: 6, y: 12, w: 6, h: 6 }
        ]
      }
    ]
  },
  {
    id: "departments",
    name: "Departments",
    description: "Create a dashboard focused on a specific department.",
    icon: "Briefcase",
    color: "bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800",
    templates: [
      {
        id: "team-metrics",
        name: "Team Metrics",
        description: "Monitor department performance and team productivity metrics",
        components: [
          { type: "totalRevenueCard", x: 0, y: 0, w: 4, h: 4 },
          { type: "assetTurnover", x: 4, y: 0, w: 4, h: 4 },
          { type: "inventoryDays", x: 8, y: 0, w: 4, h: 4 },
          { type: "kpiEfficiencyChart", x: 0, y: 4, w: 6, h: 6 },
          { type: "individualMetric", x: 6, y: 4, w: 6, h: 6 },
          { type: "individualMetric", x: 0, y: 10, w: 12, h: 6 }
        ]
      },
      {
        id: "expense-control",
        name: "Expense Control",
        description: "Track departmental expenses and budget adherence",
        components: [
          { type: "cashOnHandCard", x: 0, y: 0, w: 6, h: 4 },
          { type: "netProfitMarginCard", x: 6, y: 0, w: 6, h: 4 },
          { type: "expensesChart", x: 0, y: 4, w: 12, h: 6 },
          { type: "cogsChart", x: 0, y: 10, w: 6, h: 6 },
          { type: "individualMetric", x: 6, y: 10, w: 6, h: 6 }
        ]
      },
      {
        id: "performance-review",
        name: "Performance Review",
        description: "Comprehensive department performance evaluation dashboard",
        components: [
          { type: "metricsGroup", x: 0, y: 0, w: 12, h: 4 },
          { type: "profitabilityGraph", x: 0, y: 4, w: 12, h: 6 },
          { type: "kpiProfitabilityTable", x: 0, y: 10, w: 6, h: 6 },
          { type: "individualMetric", x: 6, y: 10, w: 6, h: 6 },
          { type: "individualMetric", x: 0, y: 16, w: 12, h: 6 }
        ]
      }
    ]
  },
  {
    id: "locations",
    name: "Locations",
    description: "Create a dashboard focused on a specific location.",
    icon: "MapPin",
    color: "bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800",
    templates: [
      {
        id: "site-comparison",
        name: "Site Comparison",
        description: "Compare performance metrics across different locations",
        components: [
          { type: "totalRevenueCard", x: 0, y: 0, w: 3, h: 4 },
          { type: "grossProfitMarginCard", x: 3, y: 0, w: 3, h: 4 },
          { type: "netProfitMarginCard", x: 6, y: 0, w: 3, h: 4 },
          { type: "cashOnHandCard", x: 9, y: 0, w: 3, h: 4 },
          { type: "revenueChart", x: 0, y: 4, w: 6, h: 6 },
          { type: "profitabilityGraph", x: 6, y: 4, w: 6, h: 6 },
          { type: "individualMetric", x: 0, y: 10, w: 12, h: 6 }
        ]
      },
      {
        id: "regional-analysis",
        name: "Regional Analysis",
        description: "Analyze regional trends and location-specific insights",
        components: [
          { type: "revenueChart", x: 0, y: 0, w: 12, h: 6 },
          { type: "kpiLiquidityChart", x: 0, y: 6, w: 6, h: 6 },
          { type: "individualMetric", x: 6, y: 6, w: 6, h: 6 },
          { type: "individualMetric", x: 0, y: 12, w: 12, h: 6 }
        ]
      },
      {
        id: "location-profitability",
        name: "Location Profitability",
        description: "Deep dive into location-specific profitability and costs",
        components: [
          { type: "grossProfitMarginCard", x: 0, y: 0, w: 6, h: 4 },
          { type: "netProfitMarginCard", x: 6, y: 0, w: 6, h: 4 },
          { type: "cogsChart", x: 0, y: 4, w: 6, h: 6 },
          { type: "expensesChart", x: 6, y: 4, w: 6, h: 6 },
          { type: "incomeStatement", x: 0, y: 10, w: 6, h: 8 },
          { type: "cashFlow", x: 6, y: 10, w: 6, h: 8 }
        ]
      }
    ]
  },
  {
    id: "subsidiaries",
    name: "Subsidiaries",
    description: "Create a dashboard focused on a specific subsidiary.",
    icon: "Building",
    color: "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800",
    templates: [
      {
        id: "company-overview",
        name: "Company Overview",
        description: "High-level subsidiary performance overview with key metrics",
        components: [
          { type: "totalRevenueCard", x: 0, y: 0, w: 4, h: 4 },
          { type: "grossProfitMarginCard", x: 4, y: 0, w: 4, h: 4 },
          { type: "cashOnHandCard", x: 8, y: 0, w: 4, h: 4 },
          { type: "revenueChart", x: 0, y: 4, w: 12, h: 6 },
          { type: "incomeStatement", x: 0, y: 10, w: 6, h: 8 },
          { type: "balanceSheet", x: 6, y: 10, w: 6, h: 8 }
        ]
      },
      {
        id: "consolidation-view",
        name: "Consolidation View",
        description: "Consolidated financial view for subsidiary analysis",
        components: [
          { type: "metricsGroup", x: 0, y: 0, w: 6, h: 9 },
          { type: "cashFlow", x: 6, y: 0, w: 6, h: 11 },
          { type: "individualMetric", x: 0, y: 11, w: 6, h: 6 },
          { type: "individualMetric", x: 6, y: 9, w: 6, h: 6 }
        ]
      },
      {
        id: "intercompany-analysis",
        name: "Inter-company Analysis",
        description: "Analyze relationships and transactions between subsidiaries",
        components: [
          { type: "accountsPayableDays", x: 0, y: 0, w: 4, h: 4 },
          { type: "accountsReceivableDays", x: 4, y: 0, w: 4, h: 4 },
          { type: "assetTurnover", x: 8, y: 0, w: 4, h: 4 },
          { type: "kpiLiquidityChart", x: 0, y: 4, w: 6, h: 6 },
          { type: "individualMetric", x: 6, y: 4, w: 6, h: 6 },
          { type: "glAccountChart", x: 0, y: 10, w: 12, h: 6 }
        ]
      }
    ]
  },
];