"use client";

import React from "react";
import {
  DashboardKPIProfitabilityChart,
  DashboardKPILiquidityChart,
  DashboardKPIEfficiencyChart,
  DashboardRevenueChart,
  DashboardCOGSChart,
  DashboardExpensesChart,
  DashboardCashFlow,
  DashboardBalanceSheet,
  DashboardQuarterlyTable,
  DashboardGLAccountChart,
  DashboardGLAccountComparison,
  DashboardKPIProfitabilityTable,
  DashboardKPILiquidityTable,
  DashboardKPIEfficiencyTable,
  DashboardProfitabilityGraph,
  DashboardMetricsGroup,
  DashboardYearlyPerformance,
  DashboardFutureOutlook,
  DashboardTotalRevenueCard,
  DashboardCashOnHandCard,
  DashboardGrossProfitMarginCard,
  DashboardNetProfitMarginCard,
  DashboardAccountsReceivableDaysKPI,
  DashboardInventoryDaysKPI,
  DashboardAccountsPayableDaysKPI,
  DashboardAssetTurnoverKPI,
  DashboardIncomeStatement,
} from "../components/dashboard-blocks";

import { BoardFinanceProvider } from "./BoardFinanceContext";
// Import financial statement components from finance-report
import BalanceSheetSection from "../../finance-report/components/sections/BalanceSheetSection";
import IncomeStatementSection from "../../finance-report/components/sections/IncomeStatementSection";
import CashFlowSection from "../../finance-report/components/sections/CashFlowSection";
import { defaultReportData } from "../../finance-report/constants/reportTemplate";

// Types for chart requests
export interface ChartRequest {
  chartType: string;
  metrics: string[];
  timeRange?: string;
  chartConfig?: {
    chartStyle?: "line" | "bar" | "area";
    showTrends?: boolean;
    showComparisons?: boolean;
    customTitle?: string;
  };
  context?: string;
  chartId?: string;
  data?: any;
  selectedPeriod?: {
    viewMode: "monthly" | "quarterly" | "yearly";
    month: string;
    year: string;
    endMonth: string;
    activeQuarter: 1 | 2 | 3 | 4;
    startMonth: string;
  };
}

export interface DashboardRequest {
  kpiGroups: string[];
  layout?: "grid" | "tabs" | "accordion";
  timeframe?: string;
  focus?: string;
  dashboardId?: string;
  data?: any;
}

// Utility function to get default period from available data
const getDefaultPeriod = (availableMonths: string[] = []): {
  viewMode: "monthly" | "quarterly" | "yearly";
  month: string;
  year: string;
  endMonth: string;
  activeQuarter: 1 | 2 | 3 | 4;
  startMonth: string;
} => {
  if (availableMonths.length > 0) {
    // Sort months chronologically and get the latest
    const sortedMonths = availableMonths.sort((a, b) => {
      const [aMonth, aYear] = a.split('-');
      const [bMonth, bYear] = b.split('-');
      if (aYear !== bYear) return parseInt(aYear) - parseInt(bYear);
      const monthOrder = ['january', 'february', 'march', 'april', 'may', 'june', 
                         'july', 'august', 'september', 'october', 'november', 'december'];
      return monthOrder.indexOf(aMonth) - monthOrder.indexOf(bMonth);
    });
    const latestMonth = sortedMonths[sortedMonths.length - 1];
    const [month, year] = latestMonth.split('-');
    const monthIndex = ['january', 'february', 'march', 'april', 'may', 'june', 
                       'july', 'august', 'september', 'october', 'november', 'december'].indexOf(month);
    return {
      viewMode: "monthly" as const,
      month: (monthIndex + 1).toString().padStart(2, '0'),
      year,
      endMonth: "12",
      activeQuarter: Math.ceil((monthIndex + 1) / 3) as 1 | 2 | 3 | 4,
      startMonth: "01"
    };
  }
  
  // Fallback to current period
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear().toString();
  return {
    viewMode: "monthly" as const,
    month: currentMonth.toString().padStart(2, '0'),
    year: currentYear,
    endMonth: "12",
    activeQuarter: Math.ceil(currentMonth / 3) as 1 | 2 | 3 | 4,
    startMonth: "01"
  };
};

// Generate demo financial data for charts
const generateDemoFinancialData = () => {
  const months = ['january', 'february', 'march', 'april', 'may', 'june'];
  const demoData: any = {};

  months.forEach((month, index) => {
    const year = 2024;
    const monthKey = `${month}-${year}`;

    // Generate realistic demo financial data
    demoData[monthKey] = [
      // Revenue accounts
      { account_name: 'Sales Revenue', account_type: 'Income', balance: (50000 + index * 5000).toString(), statement: 'Income Statement' },
      { account_name: 'Service Revenue', account_type: 'Income', balance: (15000 + index * 2000).toString(), statement: 'Income Statement' },

      // COGS accounts
      { account_name: 'Cost of Goods Sold', account_type: 'COGS', balance: (25000 + index * 3000).toString(), statement: 'Income Statement' },
      { account_name: 'Direct Labor', account_type: 'COGS', balance: (8000 + index * 1000).toString(), statement: 'Income Statement' },

      // Operating expenses
      { account_name: 'Rent Expense', account_type: 'Expense', balance: (5000).toString(), statement: 'Income Statement' },
      { account_name: 'Utilities', account_type: 'Expense', balance: (1200 + index * 100).toString(), statement: 'Income Statement' },
      { account_name: 'Marketing', account_type: 'Expense', balance: (3000 + index * 500).toString(), statement: 'Income Statement' },
      { account_name: 'Salaries', account_type: 'Expense', balance: (20000 + index * 2000).toString(), statement: 'Income Statement' },

      // Balance Sheet - Assets
      { account_name: 'Cash', account_type: 'Bank', balance: (30000 + index * 5000).toString(), statement: 'Balance Sheet' },
      { account_name: 'Accounts Receivable', account_type: 'AcctRec', balance: (15000 + index * 2000).toString(), statement: 'Balance Sheet' },
      { account_name: 'Inventory', account_type: 'INV', balance: (20000 + index * 1000).toString(), statement: 'Balance Sheet' },
      { account_name: 'Equipment', account_type: 'FixedAsset', balance: (50000).toString(), statement: 'Balance Sheet' },

      // Balance Sheet - Liabilities
      { account_name: 'Accounts Payable', account_type: 'AcctPay', balance: (8000 + index * 1000).toString(), statement: 'Balance Sheet' },
      { account_name: 'Short Term Debt', account_type: 'STD', balance: (10000).toString(), statement: 'Balance Sheet' },
      { account_name: 'Long Term Debt', account_type: 'LTD', balance: (30000).toString(), statement: 'Balance Sheet' },

      // Balance Sheet - Equity
      { account_name: 'Retained Earnings', account_type: 'Equity', balance: (25000 + index * 3000).toString(), statement: 'Balance Sheet' },
      { account_name: 'Common Stock', account_type: 'Equity', balance: (100000).toString(), statement: 'Balance Sheet' }
    ];
  });

  return demoData;
};

// Chart Factory Class
export class ChartFactory {
  static createChart(chartRequest: ChartRequest, isDemoMode: boolean = false, userQuery?: string, availableMonths?: string[], extractedPeriod?: any): React.ReactElement | null {
    const { chartType, metrics, chartConfig, timeRange, context, selectedPeriod } = chartRequest;
    
    // Use LLM-extracted period if available, otherwise fall back to default
    const period = selectedPeriod || extractedPeriod || getDefaultPeriod(availableMonths || []);

    // Default chart configuration
    const defaultConfig = {
      chartStyle: "line" as const,
      showTrends: true,
      showComparisons: false,
      customTitle: `Financial ${chartType} Analysis`,
      ...chartConfig
    };

    try {
      switch (chartType.toLowerCase()) {
        case 'profitability':
          return (
            <BoardFinanceProvider>
              <DashboardKPIProfitabilityChart
                title={defaultConfig.customTitle}
                description={context || `Profitability metrics: ${metrics.join(', ')}`}
                chartConfig={{
                  chartType: defaultConfig.chartStyle,
                  showLegend: true,
                  showGrid: true,
                  showSummary: defaultConfig.showTrends,
                  kpisToShow: metrics.length > 0 ? metrics : [
                    "grossProfitMargin",
                    "netProfitMargin",
                    "operatingMargin"
                  ],
                  kpiConfig: {
                    grossProfitMargin: { chartType: defaultConfig.chartStyle, color: "#22c55e" },
                    netProfitMargin: { chartType: defaultConfig.chartStyle, color: "#3b82f6" },
                    operatingMargin: { chartType: defaultConfig.chartStyle, color: "#10b981" },
                  }
                }}
              />
            </BoardFinanceProvider>
          );

        case 'liquidity':
          return (
            <BoardFinanceProvider>
              <DashboardKPILiquidityChart
                title={defaultConfig.customTitle}
                description={context || `Liquidity metrics: ${metrics.join(', ')}`}
                chartConfig={{
                  chartType: defaultConfig.chartStyle,
                  showLegend: true,
                  showGrid: true,
                  showSummary: defaultConfig.showTrends,
                  kpisToShow: metrics.length > 0 ? metrics : [
                    "currentRatio",
                    "quickRatio",
                    "workingCapital"
                  ],
                  kpiConfig: {
                    currentRatio: { chartType: defaultConfig.chartStyle, color: "#3b82f6" },
                    quickRatio: { chartType: defaultConfig.chartStyle, color: "#06b6d4" },
                    workingCapital: { chartType: defaultConfig.chartStyle, color: "#8b5cf6" },
                  }
                }}
              />
            </BoardFinanceProvider>
          );

        case 'efficiency':
          return (
            <BoardFinanceProvider>
              <DashboardKPIEfficiencyChart
                title={defaultConfig.customTitle}
                description={context || `Efficiency metrics: ${metrics.join(', ')}`}
                chartConfig={{
                  chartType: defaultConfig.chartStyle,
                  showLegend: true,
                  showGrid: true,
                  showSummary: defaultConfig.showTrends,
                  kpisToShow: metrics.length > 0 ? metrics : [
                    "assetTurnover",
                    "inventoryTurnover",
                    "receivablesTurnover"
                  ],
                  kpiConfig: {
                    assetTurnover: { chartType: defaultConfig.chartStyle, color: "#3b82f6" },
                    inventoryTurnover: { chartType: defaultConfig.chartStyle, color: "#06b6d4" },
                    receivablesTurnover: { chartType: defaultConfig.chartStyle, color: "#10b981" },
                    returnOnEquity: { chartType: defaultConfig.chartStyle, color: "#ec4899" },
                    grossMargin: { chartType: defaultConfig.chartStyle, color: "#84cc16" },
                  }
                }}
              />
            </BoardFinanceProvider>
          );



          
        case 'revenue':
          return (
            <BoardFinanceProvider>
              <DashboardRevenueChart
                title={defaultConfig.customTitle}
                description={context || `Revenue trends and analysis`}
                chartConfig={{
                  chartType: defaultConfig.chartStyle,
                  showLegend: true,
                  showGrid: true
                }}
              />
            </BoardFinanceProvider>
          );

        case 'cogs':
          return (
            <BoardFinanceProvider>
              <DashboardCOGSChart
                title={defaultConfig.customTitle}
                description={context || `Cost of goods sold analysis`}
                chartConfig={{
                  chartType: defaultConfig.chartStyle,
                  showLegend: true,
                  showGrid: true,
                }}
              />
            </BoardFinanceProvider>
          );

        case 'expenses':
          return (
            <BoardFinanceProvider>
              <DashboardExpensesChart
                title={defaultConfig.customTitle}
                description={context || `Operating expenses analysis`}
                chartConfig={{
                  chartType: defaultConfig.chartStyle,
                  showLegend: true,
                  showGrid: true,
                }}
              />
            </BoardFinanceProvider>
          );

        case 'cashflow':
          return (
            <BoardFinanceProvider>
              <DashboardCashFlow
                title={defaultConfig.customTitle}
                description={context || `Cash flow statement analysis`}
              />
            </BoardFinanceProvider>
          );

        case 'balance':
          return (
            <BoardFinanceProvider>
              <DashboardBalanceSheet
                title={defaultConfig.customTitle}
                description={context || `Balance sheet analysis`}
              />
            </BoardFinanceProvider>
          );

        case 'income_statement':
          return (
            <BoardFinanceProvider>
              <IncomeStatementSection
                canEdit={false}
                loggedIn={true}
                reportData={defaultReportData}
                onContentChange={() => {}}
                selectedPeriod={period}
              />
            </BoardFinanceProvider>
          );

        case 'balance_sheet_statement':
          return (
            <BoardFinanceProvider>
              <BalanceSheetSection
                canEdit={false}
                reportData={defaultReportData}
                onContentChange={() => {}}
                selectedPeriod={period}
              />
            </BoardFinanceProvider>
          );

        case 'cash_flow_statement':
          return (
            <BoardFinanceProvider>
              <CashFlowSection
                canEdit={false}
                loggedIn={true}
                reportData={defaultReportData}
                onContentChange={() => {}}
                selectedPeriod={period}
              />
            </BoardFinanceProvider>
          );

        // Individual KPI Cards
        case 'total_revenue_card':
          return (
            <BoardFinanceProvider>
              <DashboardTotalRevenueCard />
            </BoardFinanceProvider>
          );

        case 'gross_profit_margin_card':
          return (
            <BoardFinanceProvider>
              <DashboardGrossProfitMarginCard />
            </BoardFinanceProvider>
          );

        case 'net_profit_margin_card':
          return (
            <BoardFinanceProvider>
              <DashboardNetProfitMarginCard />
            </BoardFinanceProvider>
          );

        case 'cash_on_hand_card':
          return (
            <BoardFinanceProvider>
              <DashboardCashOnHandCard />
            </BoardFinanceProvider>
          );

        case 'accounts_receivable_days_card':
          return (
            <BoardFinanceProvider>
              <DashboardAccountsReceivableDaysKPI />
            </BoardFinanceProvider>
          );

        case 'inventory_days_card':
          return (
            <BoardFinanceProvider>
              <DashboardInventoryDaysKPI />
            </BoardFinanceProvider>
          );

        case 'accounts_payable_days_card':
          return (
            <BoardFinanceProvider>
              <DashboardAccountsPayableDaysKPI />
            </BoardFinanceProvider>
          );

        case 'asset_turnover_card':
          return (
            <BoardFinanceProvider>
              <DashboardAssetTurnoverKPI />
            </BoardFinanceProvider>
          );

        // Yearly Performance Analysis
        case 'yearly_performance':
          return (
            <BoardFinanceProvider>
              <DashboardYearlyPerformance
                title={defaultConfig.customTitle}
                description={context || `Year-over-year performance analysis`}
              />
            </BoardFinanceProvider>
          );

        // Quarterly Analysis
        case 'quarterly_table':
          return (
            <BoardFinanceProvider>
              <DashboardQuarterlyTable
                title={defaultConfig.customTitle}
                description={context || `Quarterly financial summary`}
                tableConfig={{
                  showSummary: true,
                  showGrowth: true,
                  showTrends: true,
                }}
              />
            </BoardFinanceProvider>
          );

        // GL Account Analysis
        case 'gl_account_chart':
          return (
            <BoardFinanceProvider>
              <DashboardGLAccountChart
                title={defaultConfig.customTitle}
                description={context || `General Ledger account analysis`}
                chartConfig={{
                  chartType: defaultConfig.chartStyle,
                  showLegend: true,
                  showGrid: true,
                  showSummary: true,
                }}
              />
            </BoardFinanceProvider>
          );

        case 'gl_account_comparison':
          return (
            <BoardFinanceProvider>
              <DashboardGLAccountComparison
                title={defaultConfig.customTitle}
                description={context || `GL account comparison analysis`}
                comparisonConfig={{
                  showSummary: true,
                  showGrowth: true,
                  showTrends: true,
                  accountsToShow: metrics.length > 0 ? metrics : [],
                  comparisonType: "balance",
                }}
              />
            </BoardFinanceProvider>
          );

        // KPI Tables
        case 'kpi_profitability_table':
          return (
            <BoardFinanceProvider>
              <DashboardKPIProfitabilityTable
                title={defaultConfig.customTitle}
                description={context || `Profitability KPIs table`}
                tableConfig={{
                  showSummary: true,
                  showGrowth: true,
                  showTrends: true,
                  kpisToShow: metrics.length > 0 ? metrics : [
                    "grossProfitMargin",
                    "netProfitMargin",
                    "operatingMargin"
                  ],
                }}
              />
            </BoardFinanceProvider>
          );

        case 'kpi_liquidity_table':
          return (
            <BoardFinanceProvider>
              <DashboardKPILiquidityTable
                title={defaultConfig.customTitle}
                description={context || `Liquidity KPIs table`}
                tableConfig={{
                  showSummary: true,
                  showGrowth: true,
                  showTrends: true,
                  kpisToShow: metrics.length > 0 ? metrics : [
                    "currentRatio",
                    "quickRatio",
                    "workingCapital"
                  ],
                }}
              />
            </BoardFinanceProvider>
          );

        case 'kpi_efficiency_table':
          return (
            <BoardFinanceProvider>
              <DashboardKPIEfficiencyTable
                title={defaultConfig.customTitle}
                description={context || `Efficiency KPIs table`}
                tableConfig={{
                  showSummary: true,
                  showGrowth: true,
                  showTrends: true,
                  kpisToShow: metrics.length > 0 ? metrics : [
                    "assetTurnover",
                    "inventoryTurnover",
                    "receivablesTurnover",
                    "returnOnEquity",
                    "grossMargin"
                  ],
                }}
              />
            </BoardFinanceProvider>
          );

        // Advanced Charts
        case 'profitability_graph':
          return (
            <BoardFinanceProvider>
              <DashboardProfitabilityGraph
                title={defaultConfig.customTitle}
                description={context || `Profitability trends analysis`}
                chartConfig={{
                  chartType: defaultConfig.chartStyle,
                  showLegend: true,
                  showGrid: true,
                  showSummary: true,
                  metricsToShow: metrics.length > 0 ? metrics : ["grossProfit", "operatingProfit", "netProfit"],
                  metricsConfig: {
                    grossProfit: { chartType: defaultConfig.chartStyle, color: "#10b981" },
                    operatingProfit: { chartType: defaultConfig.chartStyle, color: "#059669" },
                    netProfit: { chartType: defaultConfig.chartStyle, color: "#16a34a" },
                  }
                }}
              />
            </BoardFinanceProvider>
          );

        // Dashboard Components
        case 'metrics_group':
          return (
            <BoardFinanceProvider>
              <DashboardMetricsGroup
                title={defaultConfig.customTitle}
                description={context || `Key financial metrics group`}
              />
            </BoardFinanceProvider>
          );

        case 'future_outlook':
          return (
            <BoardFinanceProvider>
              <DashboardFutureOutlook
                title={defaultConfig.customTitle}
                description={context || `Future outlook and projections`}
              />
            </BoardFinanceProvider>
          );

        // Advanced Charts - Medium Value Additions
        case 'advanced_revenue_chart':
          return (
            <BoardFinanceProvider>
              <DashboardRevenueChart
                title={defaultConfig.customTitle}
                description={context || `Advanced revenue analysis with detailed insights`}
                chartConfig={{
                  chartType: defaultConfig.chartStyle,
                  showLegend: true,
                  showGrid: true,
                  showSummary: true,
                }}
              />
            </BoardFinanceProvider>
          );

        case 'advanced_expenses_chart':
          return (
            <BoardFinanceProvider>
              <DashboardExpensesChart
                title={defaultConfig.customTitle}
                description={context || `Advanced expenses analysis with detailed breakdown`}
                chartConfig={{
                  chartType: defaultConfig.chartStyle,
                  showLegend: true,
                  showGrid: true,
                  showSummary: true,
                }}
              />
            </BoardFinanceProvider>
          );

        case 'advanced_cogs_chart':
          return (
            <BoardFinanceProvider>
              <DashboardCOGSChart
                title={defaultConfig.customTitle}
                description={context || `Advanced cost of goods sold analysis`}
                chartConfig={{
                  chartType: defaultConfig.chartStyle,
                  showLegend: true,
                  showGrid: true,
                  showSummary: true,
                }}
              />
            </BoardFinanceProvider>
          );

        case 'advanced_gl_account_chart':
          return (
            <BoardFinanceProvider>
              <DashboardGLAccountChart
                title={defaultConfig.customTitle}
                description={context || `Advanced general ledger account analysis`}
                chartConfig={{
                  chartType: defaultConfig.chartStyle,
                  showLegend: true,
                  showGrid: true,
                  showSummary: true,
                }}
              />
            </BoardFinanceProvider>
          );

        case 'advanced_gl_account_comparison':
          return (
            <BoardFinanceProvider>
              <DashboardGLAccountComparison
                title={defaultConfig.customTitle}
                description={context || `Advanced GL account comparison analysis`}
                comparisonConfig={{
                  showSummary: true,
                  showGrowth: true,
                  showTrends: true,
                  accountsToShow: metrics.length > 0 ? metrics : [],
                  comparisonType: "balance",
                }}
              />
            </BoardFinanceProvider>
          );

        // Content Blocks - Medium Value Additions
        case 'financial_summary_block':
          return (
            <div className="p-4 border border-gray-200 rounded-lg bg-gradient-to-r from-blue-50 to-indigo-50 shadow-sm">
              <div className="mb-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  📊 {defaultConfig.customTitle}
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  {context || `Comprehensive financial summary and analysis`}
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white p-3 rounded-lg shadow-sm">
                  <div className="text-xs text-gray-500 uppercase tracking-wide">Key Metrics</div>
                  <div className="text-sm text-gray-900 mt-1">
                    Revenue, Profitability, Liquidity, and Efficiency indicators
                  </div>
                </div>
                <div className="bg-white p-3 rounded-lg shadow-sm">
                  <div className="text-xs text-gray-500 uppercase tracking-wide">Trend Analysis</div>
                  <div className="text-sm text-gray-900 mt-1">
                    Month-over-month and year-over-year comparisons
                  </div>
                </div>
                <div className="bg-white p-3 rounded-lg shadow-sm">
                  <div className="text-xs text-gray-500 uppercase tracking-wide">Insights</div>
                  <div className="text-sm text-gray-900 mt-1">
                    Strategic recommendations and risk assessment
                  </div>
                </div>
              </div>
            </div>
          );

        case 'performance_insights_block':
          return (
            <div className="p-4 border border-gray-200 rounded-lg bg-gradient-to-r from-green-50 to-emerald-50 shadow-sm">
              <div className="mb-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  💡 {defaultConfig.customTitle}
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  {context || `Performance insights and strategic recommendations`}
                </p>
              </div>
              <div className="space-y-3">
                <div className="bg-white p-3 rounded-lg shadow-sm border-l-4 border-green-400">
                  <div className="text-sm font-medium text-gray-900">Strengths</div>
                  <div className="text-xs text-gray-600 mt-1">
                    Areas where the company is performing well
                  </div>
                </div>
                <div className="bg-white p-3 rounded-lg shadow-sm border-l-4 border-yellow-400">
                  <div className="text-sm font-medium text-gray-900">Opportunities</div>
                  <div className="text-xs text-gray-600 mt-1">
                    Potential areas for improvement and growth
                  </div>
                </div>
                <div className="bg-white p-3 rounded-lg shadow-sm border-l-4 border-red-400">
                  <div className="text-sm font-medium text-gray-900">Risks</div>
                  <div className="text-xs text-gray-600 mt-1">
                    Areas requiring attention and monitoring
                  </div>
                </div>
              </div>
            </div>
          );

        case 'data_overview_block':
          return (
            <div className="p-4 border border-gray-200 rounded-lg bg-gradient-to-r from-purple-50 to-violet-50 shadow-sm">
              <div className="mb-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  📈 {defaultConfig.customTitle}
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  {context || `Data overview and analysis summary`}
                </p>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="text-center">
                  <div className="text-lg font-bold text-purple-600">Data Points</div>
                  <div className="text-xs text-gray-500 mt-1">Comprehensive financial metrics</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-indigo-600">Time Period</div>
                  <div className="text-xs text-gray-500 mt-1">Selected analysis timeframe</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-blue-600">Accuracy</div>
                  <div className="text-xs text-gray-500 mt-1">Real-time data integration</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-cyan-600">Insights</div>
                  <div className="text-xs text-gray-500 mt-1">AI-powered analysis</div>
                </div>
              </div>
            </div>
          );

        default:
          console.warn(`Unknown chart type: ${chartType}`);
          // Return null instead of showing error to user - graceful fallback
          return null;
      }
    } catch (error) {
      console.error('Error creating chart:', error);
      // Return null instead of showing error to user - graceful fallback
      return null;
    }
  }

  static createDashboard(dashboardRequest: DashboardRequest, isDemoMode: boolean = false): React.ReactElement | null {
    const { kpiGroups, layout, timeframe, focus } = dashboardRequest;

    // Create a chat-friendly dashboard layout
    return (
      <div className="space-y-4">
        <div className="text-center mb-4">
          <h3 className="text-lg font-semibold text-gray-900">KPI Dashboard</h3>
          <p className="text-sm text-gray-600">{focus}</p>
        </div>

        {/* Chat-optimized layout: single column for better readability */}
        <div className="space-y-4">
          {kpiGroups.map((group, index) => {
            const chartRequest: ChartRequest = {
              chartType: group,
              metrics: [],
              chartConfig: {
                customTitle: `${group.charAt(0).toUpperCase() + group.slice(1)} KPIs`
              }
            };

            return (
              <div key={index} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                <div className="w-full">
                  {ChartFactory.createChart(chartRequest, isDemoMode)}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
}

// Smart chart detection based on AI response content with confidence scoring
export const detectChartsFromContent = (content: string): ChartRequest[] => {
  const charts: ChartRequest[] = [];
  const lowerContent = content.toLowerCase();
  
  // Skip chart detection for simple greetings or non-analytical content
  const simpleGreetings = ['hello', 'hi', 'hey', 'good morning', 'good afternoon', 'good evening'];
  const isSimpleGreeting = simpleGreetings.some(greeting => 
    lowerContent.includes(greeting) && content.length < 200
  );
  
  if (isSimpleGreeting) {
    return charts; // Return empty array for simple greetings
  }

  // Check if content contains analytical language that would benefit from charts
  const analyticalKeywords = [
    'analysis', 'analyze', 'trend', 'trends', 'comparison', 'compare',
    'performance', 'metrics', 'ratio', 'ratios', 'growth', 'decline',
    'improvement', 'deterioration', 'evaluation', 'assessment'
  ];

  const hasAnalyticalContent = analyticalKeywords.some(keyword => 
    lowerContent.includes(keyword)
  );

  // Only proceed with chart detection if content is analytical
  if (!hasAnalyticalContent && content.length < 300) {
    return charts;
  }

  // Profitability analysis detection with confidence scoring
  const profitabilityKeywords = ['profitability', 'profit margin', 'gross profit', 'net profit', 'operating margin'];
  const profitabilityScore = profitabilityKeywords.filter(keyword => 
    lowerContent.includes(keyword)
  ).length;

  if (profitabilityScore >= 2) { // Require at least 2 keywords for confidence
    charts.push({
      chartType: 'profitability',
      metrics: ['grossProfitMargin', 'netProfitMargin', 'operatingMargin'],
      chartConfig: {
        chartStyle: 'line',
        customTitle: 'Profitability Analysis'
      },
      context: 'Profitability metrics analysis'
    });
  }

  // Revenue analysis detection with confidence scoring
  const revenueKeywords = ['revenue', 'sales', 'income', 'revenue growth', 'sales trend', 'revenue trend'];
  const revenueScore = revenueKeywords.filter(keyword => 
    lowerContent.includes(keyword)
  ).length;

  if (revenueScore >= 2) {
    charts.push({
      chartType: 'revenue',
      metrics: [],
      chartConfig: {
        chartStyle: 'bar',
        customTitle: 'Revenue Analysis'
      },
      context: 'Revenue trends and performance'
    });
  }

  // Liquidity analysis detection with confidence scoring
  const liquidityKeywords = ['liquidity', 'cash flow', 'working capital', 'current ratio', 'quick ratio', 'cash position'];
  const liquidityScore = liquidityKeywords.filter(keyword => 
    lowerContent.includes(keyword)
  ).length;

  if (liquidityScore >= 2) {
    charts.push({
      chartType: 'liquidity',
      metrics: ['currentRatio', 'quickRatio', 'workingCapital'],
      chartConfig: {
        chartStyle: 'line',
        customTitle: 'Liquidity Analysis'
      },
      context: 'Liquidity and cash position analysis'
    });
  }

  // Efficiency analysis detection with confidence scoring
  const efficiencyKeywords = ['efficiency', 'asset turnover', 'inventory turnover', 'receivables turnover', 'operational efficiency', 'asset utilization'];
  const efficiencyScore = efficiencyKeywords.filter(keyword => 
    lowerContent.includes(keyword)
  ).length;

  if (efficiencyScore >= 2) {
    charts.push({
      chartType: 'efficiency',
      metrics: ['assetTurnover', 'inventoryTurnover', 'receivablesTurnover'],
      chartConfig: {
        chartStyle: 'line',
        customTitle: 'Efficiency Analysis'
      },
      context: 'Operational efficiency metrics'
    });
  }

  // Expenses analysis detection with confidence scoring
  const expensesKeywords = ['expenses', 'costs', 'operating expenses', 'expense ratio', 'cost analysis', 'expense breakdown'];
  const expensesScore = expensesKeywords.filter(keyword => 
    lowerContent.includes(keyword)
  ).length;

  if (expensesScore >= 2) {
    charts.push({
      chartType: 'expenses',
      metrics: [],
      chartConfig: {
        chartStyle: 'bar',
        customTitle: 'Expenses Analysis'
      },
      context: 'Operating expenses breakdown'
    });
  }

  // Income Statement detection with confidence scoring
  const incomeStatementKeywords = ['income statement', 'profit and loss', 'p&l', 'earnings statement', 'revenue statement', 'income analysis', 'income statement analysis'];
  const incomeStatementScore = incomeStatementKeywords.filter(keyword => 
    lowerContent.includes(keyword)
  ).length;

  // Only show income statement if explicitly requested
  if (incomeStatementScore >= 1) {
    charts.push({
      chartType: 'income_statement',
      metrics: [],
      chartConfig: {
        chartStyle: 'bar',
        customTitle: 'Income Statement'
      },
      context: 'Complete income statement analysis'
    });
    // Return early to avoid showing other charts when income statement is requested
    return charts;
  }

  // Balance Sheet Statement detection with confidence scoring
  const balanceSheetKeywords = ['balance sheet statement', 'statement of financial position', 'assets and liabilities', 'financial position', 'balance sheet analysis'];
  const balanceSheetScore = balanceSheetKeywords.filter(keyword => 
    lowerContent.includes(keyword)
  ).length;

  if (balanceSheetScore >= 1) {
    charts.push({
      chartType: 'balance_sheet_statement',
      metrics: [],
      chartConfig: {
        chartStyle: 'bar',
        customTitle: 'Balance Sheet Statement'
      },
      context: 'Complete balance sheet statement analysis'
    });
    // Return early to avoid showing other charts when balance sheet is requested
    return charts;
  }

  // Cash Flow Statement detection with confidence scoring
  const cashFlowStatementKeywords = ['cash flow statement', 'statement of cash flows', 'cash flow analysis', 'cash movements', 'operating cash flow'];
  const cashFlowStatementScore = cashFlowStatementKeywords.filter(keyword => 
    lowerContent.includes(keyword)
  ).length;

  if (cashFlowStatementScore >= 1) {
    charts.push({
      chartType: 'cash_flow_statement',
      metrics: [],
      chartConfig: {
        chartStyle: 'bar',
        customTitle: 'Cash Flow Statement'
      },
      context: 'Complete cash flow statement analysis'
    });
    // Return early to avoid showing other charts when cash flow statement is requested
    return charts;
  }

  // Individual KPI Cards detection
  const kpiCardKeywords = ['total revenue', 'revenue card', 'gross profit margin', 'net profit margin', 'cash on hand', 'accounts receivable days', 'inventory days', 'accounts payable days', 'asset turnover'];
  const kpiCardScore = kpiCardKeywords.filter(keyword => 
    lowerContent.includes(keyword)
  ).length;

  if (kpiCardScore >= 1) {
    // Detect specific KPI cards
    if (lowerContent.includes('total revenue') || lowerContent.includes('revenue card')) {
      charts.push({
        chartType: 'total_revenue_card',
        metrics: [],
        chartConfig: {
          customTitle: 'Total Revenue'
        },
        context: 'Total revenue KPI card'
      });
    }
    if (lowerContent.includes('gross profit margin')) {
      charts.push({
        chartType: 'gross_profit_margin_card',
        metrics: [],
        chartConfig: {
          customTitle: 'Gross Profit Margin'
        },
        context: 'Gross profit margin KPI card'
      });
    }
    if (lowerContent.includes('net profit margin')) {
      charts.push({
        chartType: 'net_profit_margin_card',
        metrics: [],
        chartConfig: {
          customTitle: 'Net Profit Margin'
        },
        context: 'Net profit margin KPI card'
      });
    }
    if (lowerContent.includes('cash on hand')) {
      charts.push({
        chartType: 'cash_on_hand_card',
        metrics: [],
        chartConfig: {
          customTitle: 'Cash on Hand'
        },
        context: 'Cash on hand KPI card'
      });
    }
    if (lowerContent.includes('accounts receivable days')) {
      charts.push({
        chartType: 'accounts_receivable_days_card',
        metrics: [],
        chartConfig: {
          customTitle: 'Accounts Receivable Days'
        },
        context: 'Accounts receivable days KPI card'
      });
    }
    if (lowerContent.includes('inventory days')) {
      charts.push({
        chartType: 'inventory_days_card',
        metrics: [],
        chartConfig: {
          customTitle: 'Inventory Days'
        },
        context: 'Inventory days KPI card'
      });
    }
    if (lowerContent.includes('accounts payable days')) {
      charts.push({
        chartType: 'accounts_payable_days_card',
        metrics: [],
        chartConfig: {
          customTitle: 'Accounts Payable Days'
        },
        context: 'Accounts payable days KPI card'
      });
    }
    if (lowerContent.includes('asset turnover')) {
      charts.push({
        chartType: 'asset_turnover_card',
        metrics: [],
        chartConfig: {
          customTitle: 'Asset Turnover'
        },
        context: 'Asset turnover KPI card'
      });
    }
  }

  // Yearly Performance detection
  const yearlyKeywords = ['yearly performance', 'year over year', 'yoy', 'annual comparison', 'yearly analysis', 'annual performance'];
  const yearlyScore = yearlyKeywords.filter(keyword => 
    lowerContent.includes(keyword)
  ).length;

  if (yearlyScore >= 1) {
    charts.push({
      chartType: 'yearly_performance',
      metrics: [],
      chartConfig: {
        customTitle: 'Yearly Performance Analysis'
      },
      context: 'Year-over-year performance analysis'
    });
  }

  // Quarterly Analysis detection
  const quarterlyKeywords = ['quarterly', 'quarterly analysis', 'quarterly summary', 'quarterly table', 'quarter performance'];
  const quarterlyScore = quarterlyKeywords.filter(keyword => 
    lowerContent.includes(keyword)
  ).length;

  if (quarterlyScore >= 1) {
    charts.push({
      chartType: 'quarterly_table',
      metrics: [],
      chartConfig: {
        customTitle: 'Quarterly Financial Summary'
      },
      context: 'Quarterly financial analysis'
    });
  }

  // GL Account Analysis detection
  const glAccountKeywords = ['gl account', 'general ledger', 'account analysis', 'account comparison', 'account balances'];
  const glAccountScore = glAccountKeywords.filter(keyword => 
    lowerContent.includes(keyword)
  ).length;

  if (glAccountScore >= 1) {
    if (lowerContent.includes('comparison') || lowerContent.includes('compare')) {
      charts.push({
        chartType: 'gl_account_comparison',
        metrics: [],
        chartConfig: {
          customTitle: 'GL Account Comparison'
        },
        context: 'General ledger account comparison'
      });
    } else {
      charts.push({
        chartType: 'gl_account_chart',
        metrics: [],
        chartConfig: {
          customTitle: 'GL Account Analysis'
        },
        context: 'General ledger account analysis'
      });
    }
  }

  // KPI Tables detection
  const kpiTableKeywords = ['kpi table', 'profitability table', 'liquidity table', 'efficiency table', 'kpi summary'];
  const kpiTableScore = kpiTableKeywords.filter(keyword => 
    lowerContent.includes(keyword)
  ).length;

  if (kpiTableScore >= 1) {
    if (lowerContent.includes('profitability')) {
      charts.push({
        chartType: 'kpi_profitability_table',
        metrics: [],
        chartConfig: {
          customTitle: 'Profitability KPIs Table'
        },
        context: 'Profitability KPIs in table format'
      });
    } else if (lowerContent.includes('liquidity')) {
      charts.push({
        chartType: 'kpi_liquidity_table',
        metrics: [],
        chartConfig: {
          customTitle: 'Liquidity KPIs Table'
        },
        context: 'Liquidity KPIs in table format'
      });
    } else if (lowerContent.includes('efficiency')) {
      charts.push({
        chartType: 'kpi_efficiency_table',
        metrics: [],
        chartConfig: {
          customTitle: 'Efficiency KPIs Table'
        },
        context: 'Efficiency KPIs in table format'
      });
    }
  }

  // Advanced Charts detection
  const profitabilityGraphKeywords = ['profitability graph', 'profitability trends'];
  const profitabilityGraphScore = profitabilityGraphKeywords.filter(keyword => 
    lowerContent.includes(keyword)
  ).length;

  if (profitabilityGraphScore >= 1) {
    charts.push({
      chartType: 'profitability_graph',
      metrics: [],
      chartConfig: {
        customTitle: 'Profitability Trends'
      },
      context: 'Advanced profitability analysis'
    });
  }

  // Dashboard Components detection
  const dashboardKeywords = ['metrics group', 'future outlook', 'outlook', 'projections', 'forecast'];
  const dashboardScore = dashboardKeywords.filter(keyword => 
    lowerContent.includes(keyword)
  ).length;

  if (dashboardScore >= 1) {
    if (lowerContent.includes('future outlook') || lowerContent.includes('outlook') || lowerContent.includes('projections')) {
      charts.push({
        chartType: 'future_outlook',
        metrics: [],
        chartConfig: {
          customTitle: 'Future Outlook'
        },
        context: 'Future outlook and projections'
      });
    } else if (lowerContent.includes('metrics group')) {
      charts.push({
        chartType: 'metrics_group',
        metrics: [],
        chartConfig: {
          customTitle: 'Key Financial Metrics'
        },
        context: 'Grouped financial metrics'
      });
    }
  }

  // Advanced Charts detection - Medium Value Additions
  const advancedChartKeywords = ['advanced chart', 'detailed chart', 'comprehensive chart', 'sophisticated analysis', 'in-depth analysis'];
  const advancedChartScore = advancedChartKeywords.filter(keyword => 
    lowerContent.includes(keyword)
  ).length;

  if (advancedChartScore >= 1) {
    if (lowerContent.includes('revenue') && (lowerContent.includes('advanced') || lowerContent.includes('detailed'))) {
      charts.push({
        chartType: 'advanced_revenue_chart',
        metrics: [],
        chartConfig: {
          customTitle: 'Advanced Revenue Analysis'
        },
        context: 'Advanced revenue analysis with detailed insights'
      });
    } else if (lowerContent.includes('expenses') && (lowerContent.includes('advanced') || lowerContent.includes('detailed'))) {
      charts.push({
        chartType: 'advanced_expenses_chart',
        metrics: [],
        chartConfig: {
          customTitle: 'Advanced Expenses Analysis'
        },
        context: 'Advanced expenses analysis with detailed breakdown'
      });
    } else if (lowerContent.includes('cogs') && (lowerContent.includes('advanced') || lowerContent.includes('detailed'))) {
      charts.push({
        chartType: 'advanced_cogs_chart',
        metrics: [],
        chartConfig: {
          customTitle: 'Advanced COGS Analysis'
        },
        context: 'Advanced cost of goods sold analysis'
      });
    } else if (lowerContent.includes('gl account') && (lowerContent.includes('advanced') || lowerContent.includes('detailed'))) {
      charts.push({
        chartType: 'advanced_gl_account_chart',
        metrics: [],
        chartConfig: {
          customTitle: 'Advanced GL Account Analysis'
        },
        context: 'Advanced general ledger account analysis'
      });
    }
  }

  // Content Blocks detection - Medium Value Additions
  const contentBlockKeywords = ['summary', 'overview', 'insights', 'performance summary', 'financial summary', 'data overview'];
  const contentBlockScore = contentBlockKeywords.filter(keyword => 
    lowerContent.includes(keyword)
  ).length;

  if (contentBlockScore >= 1) {
    if (lowerContent.includes('financial summary') || lowerContent.includes('comprehensive summary')) {
      charts.push({
        chartType: 'financial_summary_block',
        metrics: [],
        chartConfig: {
          customTitle: 'Financial Summary'
        },
        context: 'Comprehensive financial summary and analysis'
      });
    } else if (lowerContent.includes('performance insights') || lowerContent.includes('strategic insights')) {
      charts.push({
        chartType: 'performance_insights_block',
        metrics: [],
        chartConfig: {
          customTitle: 'Performance Insights'
        },
        context: 'Performance insights and strategic recommendations'
      });
    } else if (lowerContent.includes('data overview') || lowerContent.includes('analysis overview')) {
      charts.push({
        chartType: 'data_overview_block',
        metrics: [],
        chartConfig: {
          customTitle: 'Data Overview'
        },
        context: 'Data overview and analysis summary'
      });
    }
  }

  return charts;
};

// Utility function to extract chart requests from function calls
export const extractChartRequests = (functionCalls: any[]): ChartRequest[] => {
  // Get the extracted period from the function calls
  const extractedPeriod = functionCalls.find(call => call.functionName === 'extract_period_info')?.args;
  
  return functionCalls
    .filter(call => call.functionName === 'generate_chart')
    .map(call => ({
      chartType: call.args.chartType,
      metrics: call.args.metrics || [],
      timeRange: call.args.timeRange,
      chartConfig: call.args.chartConfig,
      context: call.args.context,
      chartId: call.response?.chartId,
      data: call.response?.data,
      selectedPeriod: extractedPeriod // Include the extracted period in chart requests
    }));
};

// Utility function to extract dashboard requests from function calls
export const extractDashboardRequests = (functionCalls: any[]): DashboardRequest[] => {
  return functionCalls
    .filter(call => call.functionName === 'generate_kpi_dashboard')
    .map(call => ({
      kpiGroups: call.args.kpiGroups || [],
      layout: call.args.layout,
      timeframe: call.args.timeframe,
      focus: call.args.focus,
      dashboardId: call.response?.dashboardId,
      data: call.response?.data
    }));
};
