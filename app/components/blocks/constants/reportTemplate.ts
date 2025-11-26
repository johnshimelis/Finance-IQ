import { Block } from '../types/blocks'

export const defaultReportData = {
  title: "Sample Quarterly Performance Report",
  subtitle: "",
  // Header visual customizations (persisted)
  headerSettings: {
    background: 'no-fill' as 'no-fill' | 'color-fill' | 'image-fill',
    backgroundColor: '#ffffff',
    backgroundImage: null as string | null,
    textAlignment: 'center' as 'left' | 'center' | 'right',
    textColor: '#1f2937',
    selectedLogo: 'logo1',
    showPublishingData: true,
  },
  
  // Block-based content - add all original sections as default blocks
  blocks: [
    {
      id: 'executive-summary-default',
      type: 'executiveSummary',
      position: 0,
      title: 'Executive Summary',
      description: 'Key highlights and performance overview',
      content: ''
    },
    {
      id: 'kpi-results-default',
      type: 'kpiResults',
      position: 1,
      title: 'KPI Results',
      description: 'Comprehensive KPI metrics with sparklines and trends'
    },
    {
      id: 'financial-analysis-default',
      type: 'financialAnalysis',
      position: 2,
      layout: 'grid',
      title: 'Financial Analysis',
      description: 'Drag to rearrange and choose layout',
      items: [
        {
          id: 'revenue-analysis-item',
          title: 'Revenue Analysis',
          description: 'Detailed revenue breakdown and insights',
          content: 'Revenue streams showed consistent growth with our core services contributing <strong>68% of total revenue</strong>. Key highlights include:<ul><li>New product launches in Q4 contributed an additional $240K</li><li>Exceeded initial projections by 12%</li><li>Geographic expansion into three new markets resulted in $180K additional revenue</li></ul>',
          rowIndex: 0,
          columnIndex: 0
        },
        {
          id: 'expense-analysis-item',
          title: 'Expense Management',
          description: 'Cost analysis and optimization strategies',
          content: 'Operating expenses remained well-controlled at <strong>78% of revenue</strong>, down from 82% in Q3. The largest expense categories were:<ul><li>Personnel costs (45%)</li><li>Technology infrastructure (18%)</li><li>Marketing (15%)</li></ul>Cost optimization initiatives saved approximately <em>$95K in Q4</em>.',
          rowIndex: 0,
          columnIndex: 1
        }
      ]
    },
    {
      id: 'metrics-default',
      type: 'metrics',
      position: 3,
      metrics: {
        q4Revenue: '$1.4M',
        profitMargin: '31.5%',
        yoyGrowth: '15%',
        roi: '24%'
      }
    },
    {
      id: 'quarterly-table-default',
      type: 'quarterlyTable',
      position: 4,
      title: 'Financial Performance',
      description: 'Detailed quarterly breakdown of revenue, expenses, and profit',
      headers: {},
      data: []
    },
    {
      id: 'revenue-chart-default',
      type: 'revenueChart',
      position: 5,
      title: 'Revenue Growth Trends',
      description: 'Visual revenue growth analysis'
    },
    {
      id: 'income-statement-default',
      type: 'incomeStatement',
      position: 6,
      title: 'Income Statement Analysis',
      description: 'Detailed breakdown of revenue, expenses, and profitability'
    },
    {
      id: 'cash-flow-default',
      type: 'cashFlow',
      position: 7,
      title: 'Cash Flow Statement',
      description: 'Analysis of operating, investing, and financing activities'
    },
    {
      id: 'future-outlook-default',
      type: 'futureOutlook',
      position: 8,
      title: 'Future Outlook & Projections',
      description: 'Strategic outlook and growth expectations',
      content: ''
    },
    {
      id: 'footer-default',
      type: 'footer',
      position: 9,
      companyText: 'This report was generated using FinanceIQ - Professional Financial Analytics Platform',
      copyrightText: '© 2024 FinanceIQ. All rights reserved.'
    }
  ] as Block[],

  // Executive Summary
  executiveSummaryTitle: "Executive Summary",
  executiveSummaryDescription: "Key highlights and performance overview",
  executiveSummary: `Our Q4 2024 financial performance demonstrates <strong>strong growth</strong> across key metrics. Revenue increased by <em>15% year-over-year</em>, reaching $2.4M, while maintaining healthy profit margins of 22%. This growth was driven by strategic market expansion and operational efficiency improvements.`,

  // Revenue Analysis
  revenueAnalysisTitle: "Revenue Analysis",
  revenueAnalysisDescription: "Detailed revenue breakdown and insights",
  revenueAnalysis: `Revenue streams showed consistent growth with our core services contributing <strong>68% of total revenue</strong>. Key highlights include:<ul><li>New product launches in Q4 contributed an additional $240K</li><li>Exceeded initial projections by 12%</li><li>Geographic expansion into three new markets resulted in $180K additional revenue</li></ul>`,

  // Expense Management
  expenseManagementTitle: "Expense Management", 
  expenseManagementDescription: "Cost analysis and optimization strategies",
  expenseBreakdown: `Operating expenses remained well-controlled at <strong>78% of revenue</strong>, down from 82% in Q3. The largest expense categories were:<ul><li>Personnel costs (45%)</li><li>Technology infrastructure (18%)</li><li>Marketing (15%)</li></ul>Cost optimization initiatives saved approximately <em>$95K in Q4</em>.`,


  // Future Outlook
  futureOutlookTitle: "Future Outlook & Projections",
  futureOutlookDescription: "Strategic outlook and growth expectations",
  futureOutlook: `Looking ahead to 2025, we project <strong>continued growth</strong> with revenue targets of <em>$3.2M (+33% YoY)</em>. Key growth drivers include:<ul><li>Product diversification</li><li>Market expansion</li><li>Strategic partnerships</li></ul>We anticipate maintaining profit margins above 20% while investing in growth initiatives.`,

  // Quarterly Financial Table
  quarterlyTableTitle: "Yearly Performance by Month",
  quarterlyTableDescription: "Monthly breakdown of revenue, net income, and profitability metrics",
  quarterlyTableHeaders: {
    period: "Month",
    revenue: "Revenue", 
    netIncome: "Net Income",
    grossProfitMargin: "Gross Profit Margin"
  },
  quarterlyTableData: [
    { period: 'January 2024', revenue: '$1.18M', netIncome: '$365K', grossProfitMargin: '32.5%' },
    { period: 'February 2024', revenue: '$1.27M', netIncome: '$390K', grossProfitMargin: '33.1%' },
    { period: 'March 2024', revenue: '$1.38M', netIncome: '$430K', grossProfitMargin: '34.2%' },
    { period: 'April 2024', revenue: '$1.44M', netIncome: '$460K', grossProfitMargin: '35.0%' },
    { period: 'May 2024', revenue: '$1.52M', netIncome: '$485K', grossProfitMargin: '35.8%' },
    { period: 'June 2024', revenue: '$1.61M', netIncome: '$510K', grossProfitMargin: '36.2%' },
    { period: 'July 2024', revenue: '$1.69M', netIncome: '$535K', grossProfitMargin: '36.5%' },
    { period: 'August 2024', revenue: '$1.77M', netIncome: '$565K', grossProfitMargin: '37.0%' },
    { period: 'September 2024', revenue: '$1.85M', netIncome: '$590K', grossProfitMargin: '37.2%' },
    { period: 'October 2024', revenue: '$1.92M', netIncome: '$620K', grossProfitMargin: '37.8%' },
    { period: 'November 2024', revenue: '$2.01M', netIncome: '$650K', grossProfitMargin: '38.0%' },
    { period: 'December 2024', revenue: '$2.10M', netIncome: '$685K', grossProfitMargin: '38.5%' },
  ],

  // Revenue Chart 
  revenueChartTitle: "Revenue Analysis",
  revenueChartDescription: "Revenue growth trends over time",

  // Income Statement
  incomeStatementTitle: "Income Statement Analysis",
  incomeStatementDescription: "Detailed breakdown of revenue, expenses, and profitability",
  incomeStatementData: {
    items: [
      { account_name: "Sales Revenue", account_type: "Income", balance: "2400000" },
      { account_name: "Direct Costs", account_type: "COGS", balance: "960000" },
      { account_name: "Salaries & Benefits", account_type: "Expense", balance: "840000" },
      { account_name: "Rent & Utilities", account_type: "Expense", balance: "120000" }
    ]
  },
  
  // Cash Flow Statement
  cashFlowTitle: "Cash Flow Statement",
  cashFlowDescription: "Analysis of operating, investing, and financing activities",
  cashFlowData: {
    operating: [
      { name: "Net Income", amount: 480000 },
      { name: "Depreciation", amount: 120000 },
      { name: "Decrease in Accounts Receivable", amount: 35000 },
      { name: "Increase in Inventory", amount: -85000 },
      { name: "Increase in Accounts Payable", amount: 65000 }
    ],
    investing: [
      { name: "Purchase of Equipment", amount: -250000 },
      { name: "Sale of Investment Securities", amount: 75000 }
    ],
    financing: [
      { name: "Debt Repayment", amount: -100000 },
      { name: "Dividends Paid", amount: -120000 }
    ]
  },
  
  // Main section titles
  detailedFinancialsTitle: "Detailed Financial Statements",
  conclusionsTitle: "Future Outlook & Conclusions",
  
  // Financial Analysis Text Sections
  quarterlyOverviewTitle: "Quarterly Performance Overview",
  quarterlyOverviewText: `The following tables present our quarterly financial performance, highlighting revenue, 
  expenses, and profit trends over the year. The data demonstrates consistent growth 
  and improving operational efficiency across all quarters.`,

  incomeStatementOverviewTitle: "Income Statement Analysis",
  incomeStatementOverviewText: `The income statement below provides a comprehensive breakdown of our revenue sources 
  and expense categories. Notable highlights include strong revenue growth in our core 
  business lines and effective expense management that has contributed to improved 
  profit margins.`,

  cashFlowOverviewTitle: "Cash Flow Overview",
  cashFlowOverviewText: `Our cash flow statement reflects a healthy financial position with strong operating 
  cash flow. The strategic investments made during this period align with our growth 
  initiatives, while maintaining appropriate levels of financing activities.`,
  
  revenueGrowthOverviewTitle: "Revenue Growth Trends",
  revenueGrowthOverviewText: `The chart below illustrates our revenue growth trajectory across quarters. 
  The positive trend reflects successful implementation of our strategic initiatives, 
  market expansion efforts, and improved product offerings.`,

  summaryTitle: "Summary and Analysis",
  summaryText: `This report presents a comprehensive analysis of our financial performance for the period. 
  The data demonstrates healthy growth across key metrics, with strategic initiatives 
  delivering measurable results. We remain focused on sustaining this momentum 
  through continued operational excellence and market expansion.`,

  recommendationsTitle: "Recommendations",
  recommendationsText: `Based on these results, we recommend:
  <ul class="list-disc pl-6 mt-2 space-y-1">
    <li>Continued investment in high-performing product lines</li>
    <li>Expansion of operational efficiency initiatives</li>
    <li>Strategic allocation of cash reserves to support growth objectives</li>
    <li>Evaluation of potential market expansion opportunities</li>
  </ul>`,

  // New editable income statement section titles and labels
  revenueTitle: 'REVENUE',
  cogsTitle: 'COGS',
  grossProfitLabel: 'GROSS PROFIT (Revenue − Cost of Goods Sold)',
  opexTitle: 'OPEX',
  operatingIncomeLabel: 'OPERATING INCOME (Gross Profit − Operating Expenses)',
  otherIncomeTitle: 'OTHER INCOME',
  otherExpensesTitle: 'OTHER EXPENSES',
  incomeBeforeTaxLabel: 'INCOME BEFORE TAX (Operating Income + Other Income − Other Expenses)',
  taxTitle: 'TAX',
  netIncomeLabel: 'NET INCOME (Income Before Tax − Tax Expenses)',
  
  // Balance sheet
  balanceSheetTitle: 'Balance Sheet',
  balanceSheetDescription: 'Your balance sheet shows your assets, liabilities, and equity as of the report date.',
  
  // Balance Sheet Section Titles
  assetsTitle: 'ASSETS',
  currentAssetsTitle: 'Current Assets',
  nonCurrentAssetsTitle: 'Non-Current Assets',
  totalAssetsTitle: 'TOTAL ASSETS',
  liabilitiesTitle: 'LIABILITIES',
  currentLiabilitiesTitle: 'Current Liabilities',
  nonCurrentLiabilitiesTitle: 'Non-Current Liabilities',
  totalLiabilitiesTitle: 'TOTAL LIABILITIES',
  equityTitle: 'EQUITY',
  totalEquityTitle: 'TOTAL EQUITY',
  totalLiabilitiesAndEquityTitle: 'TOTAL LIABILITIES AND EQUITY',
  
  // Cash Flow Section Titles
  cashFlowOpeningBalanceTitle: 'OPENING BALANCE',
  cashFlowRevenueTitle: 'Revenue',
  cashFlowCOGSTitle: 'Cost of Goods Sold',
  cashFlowGrossProfitTitle: 'Gross Profit',
  cashFlowOperatingExpensesTitle: 'Operating Expenses',
  cashFlowEBITTitle: 'EBIT',
  cashFlowDepreciationCOGSTitle: 'Depreciation – COGS',
  cashFlowDepreciationGeneralTitle: 'Depreciation – General',
  cashFlowAmortisationTitle: 'Amortisation',
  cashFlowAccountsReceivableTitle: 'Accounts Receivable',
  cashFlowUnbilledReceivableTitle: 'Unbilled Receivable',
  cashFlowInventoryTitle: 'Inventory',
  cashFlowWorkInProgressTitle: 'Work in Progress',
  cashFlowOtherCurrentAssetsTitle: 'Other Current Assets',
  cashFlowAccountsPayableTitle: 'Accounts Payable',
  cashFlowCreditCardLiabilitiesTitle: 'Credit Card Liabilities',
  cashFlowTaxLiabilityTitle: 'Tax Liability',
  cashFlowDeferredRevenueTitle: 'Deferred Revenue',
  cashFlowOtherCurrentLiabilitiesTitle: 'Other Current Liabilities',
  cashFlowOperatingCashFlowTitle: 'Operating Cash Flow',
  cashFlowFixedAssetsTitle: 'Fixed Assets',
  cashFlowIntangibleAssetsTitle: 'Intangible Assets',
  cashFlowIncludedInOtherIncomeTitle: 'Included in Other Income',
  cashFlowOtherNonCurrentAssetsTitle: 'Other Non-Current Assets',
  cashFlowFreeCashFlowTitle: 'Free Cash Flow',
  cashFlowShortTermDebtTitle: 'Short Term Debt',
  cashFlowLongTermDebtTitle: 'Long Term Debt',
  cashFlowDividendsTitle: 'Dividends',
  cashFlowNetCashFlowTitle: 'Net Cash Flow',
  cashFlowClosingBalanceTitle: 'CLOSING BALANCE',
  
  // Industry comparison
  industryComparisonTitle: 'Industry Comparison',
  industryComparisonDescription: 'How your business performs relative to industry benchmarks.',
  
  // Report date for amount column header
  reportDate: '',

}