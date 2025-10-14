"use client";



import React from "react";
import { FeedbackButton } from "@/components/ui/feedback-button";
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
  DashboardMonthlyPerformance,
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
  DashboardKPIResults,
} from "../components/dashboard-blocks";

import { BoardFinanceProvider, BoardFinanceContext } from "./BoardFinanceContext";
// Import financial statement components from finance-report
import BalanceSheetSection from "../../finance-report/components/sections/BalanceSheetSection";
import IncomeStatementSection from "../../finance-report/components/sections/IncomeStatementSection";
import CashFlowSection from "../../finance-report/components/sections/CashFlowSection";
import { defaultReportData } from "../../finance-report/constants/reportTemplate";
import { FinanceDataProvider } from "../../finance-report/contexts/FinanceDataContext";

// Simple Finance Provider for chatbot charts that bypasses data loading
function SimpleFinanceProvider({
  children,
  financialData,
  selectedPeriod
}: {
  children: React.ReactNode;
  financialData: any;
  selectedPeriod: any;
}) {
  const contextValue = {
    financialData, // Direct data from API response
    selectedPeriod: selectedPeriod || {
      startMonth: "january-2024",
      endMonth: "december-2024",
      viewMode: "monthly",
    },
    reportData: {},
    onContentChange: () => { },
    accountsData: null,
    loadingFinancialData: false,
    errorFinancialData: null,
    refreshFinancialData: () => { },
    setSelectedPeriod: () => { },
    isPublicView: false,
    publicBoardData: null,
    selectedInstance: null,
  };

  return (
    <BoardFinanceContext.Provider value={contextValue}>
      {children}
    </BoardFinanceContext.Provider>
  );
}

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

// Helper function to wrap charts with feedback button
function wrapWithFeedback(
  chartComponent: React.ReactElement,
  chartType: string,
  chartTitle: string,
  chartId?: string
): React.ReactElement {
  const uniqueId = chartId || `${chartType}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  return (
    <div className="relative group">
      {chartComponent}
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <FeedbackButton
          feedbackType="component"
          targetId={uniqueId}
          targetName={chartTitle}
          variant="ghost"
          size="sm"
          iconOnly
          className="h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors"
        />
      </div>
    </div>
  );
}

// Chart Factory Class
export class ChartFactory {
  static createChart(chartRequest: ChartRequest, isDemoMode: boolean = false, userQuery?: string, availableMonths?: string[], extractedPeriod?: any): React.ReactElement | null {
    const { chartType, metrics, chartConfig, timeRange, context, selectedPeriod, data } = chartRequest;

    // Use LLM-extracted period if available, otherwise fall back to default
    const period = selectedPeriod || extractedPeriod || getDefaultPeriod(availableMonths || []);

    // Use demo data if in demo mode, otherwise use passed data
    const chartData = isDemoMode ? generateDemoFinancialData() : (data || null);

    // Helper function to get the most recent period from chartData for financial statements
    const getMostRecentPeriod = () => {
      if (!chartData || Object.keys(chartData).length === 0) {
        return {
          viewMode: "monthly" as const,
          month: "06",
          year: "2024",
          endMonth: "06",
          activeQuarter: 2 as 1 | 2 | 3 | 4,
          startMonth: "01"
        };
      }

      // Get the most recent month from the data
      const monthKeys = Object.keys(chartData);
      if (monthKeys.length === 0) {
        return {
          viewMode: "monthly" as const,
          month: "06",
          year: "2024",
          endMonth: "06",
          activeQuarter: 2 as 1 | 2 | 3 | 4,
          startMonth: "01"
        };
      }

      // Sort months to get the most recent
      monthKeys.sort((a, b) => {
        const [aMonth, aYear] = a.split("-");
        const [bMonth, bYear] = b.split("-");
        const dateA = new Date(`${aMonth} 1, ${aYear}`);
        const dateB = new Date(`${bMonth} 1, ${bYear}`);
        return dateB.getTime() - dateA.getTime();
      });

      const latestMonthKey = monthKeys[0];
      const [monthName, year] = latestMonthKey.split("-");

      // Convert month name to number (0-based)
      const monthNames = ["january", "february", "march", "april", "may", "june",
        "july", "august", "september", "october", "november", "december"];
      const monthIndex = monthNames.indexOf(monthName.toLowerCase());
      const monthNumber = monthIndex >= 0 ? (monthIndex + 1).toString().padStart(2, '0') : "06";

      const quarter = Math.ceil((monthIndex + 1) / 3);
      const activeQuarter = (quarter >= 1 && quarter <= 4) ? quarter as 1 | 2 | 3 | 4 : 1;

      return {
        viewMode: "monthly" as const,
        month: monthNumber,
        year: year,
        endMonth: monthNumber,
        activeQuarter,
        startMonth: "01"
      };
    };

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
          return wrapWithFeedback(
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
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
            </SimpleFinanceProvider>,
            'profitability',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        case 'liquidity':
          return wrapWithFeedback(
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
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
            </SimpleFinanceProvider>,
            'liquidity',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        case 'efficiency':
          return wrapWithFeedback(
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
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
            </SimpleFinanceProvider>,
            'efficiency',
            defaultConfig.customTitle,
            chartRequest.chartId
          );




        case 'revenue':
          return wrapWithFeedback(
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
              <DashboardRevenueChart
                title={defaultConfig.customTitle}
                description={context || `Revenue trends and analysis`}
                chartConfig={{
                  chartType: defaultConfig.chartStyle,
                  showLegend: true,
                  showGrid: true
                }}
              />
            </SimpleFinanceProvider>,
            'revenue',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        case 'cogs':
          return wrapWithFeedback(
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
              <DashboardCOGSChart
                title={defaultConfig.customTitle}
                description={context || `Cost of goods sold analysis`}
                chartConfig={{
                  chartType: defaultConfig.chartStyle,
                  showLegend: true,
                  showGrid: true,
                }}
              />
            </SimpleFinanceProvider>,
            'cogs',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        case 'expenses':
          return wrapWithFeedback(
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
              <DashboardExpensesChart
                title={defaultConfig.customTitle}
                description={context || `Operating expenses analysis`}
                chartConfig={{
                  chartType: defaultConfig.chartStyle,
                  showLegend: true,
                  showGrid: true,
                }}
              />
            </SimpleFinanceProvider>,
            'expenses',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        case 'cashflow':
          return wrapWithFeedback(
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
              <DashboardCashFlow
                title={defaultConfig.customTitle}
                description={context || `Cash flow statement analysis`}
              />
            </SimpleFinanceProvider>,
            'cashflow',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        case 'balance':
          return wrapWithFeedback(
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
              <DashboardBalanceSheet
                title={defaultConfig.customTitle}
                description={context || `Balance sheet analysis`}
              />
            </SimpleFinanceProvider>,
            'balance',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        case 'income_statement':
          // Extract accounts from chartData - convert financial items to account format
          const financialItems = chartData && Object.keys(chartData).length > 0
            ? Object.values(chartData)[0] as any[]
            : null;

          const accountsData = financialItems
            ? financialItems.map((item: any) => ({
              id: item.id || item.account_name,
              accountsearchdisplaynamecopy: item.account_name,
              account_name: item.account_name,
              account_type: item.account_type,
              ...item
            }))
            : null;

          return wrapWithFeedback(
            <div className="bg-white dark:bg-gray-900 rounded-lg shadow p-5">
              <FinanceDataProvider
                initialFinancialData={chartData}
                initialAccountsData={accountsData}
                skipAccountsFetch={true}
              >
                <IncomeStatementSection
                  canEdit={false}
                  loggedIn={true}
                  reportData={defaultReportData}
                  onContentChange={() => { }}
                  selectedPeriod={getMostRecentPeriod()}
                />
              </FinanceDataProvider>
            </div>,
            'income_statement',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        case 'balance_sheet_statement':
          return wrapWithFeedback(
            <div className="bg-white dark:bg-gray-900 rounded-lg shadow p-5">
              <FinanceDataProvider initialFinancialData={chartData}>
                <BalanceSheetSection
                  canEdit={false}
                  reportData={defaultReportData}
                  onContentChange={() => { }}
                  selectedPeriod={getMostRecentPeriod()}
                />
              </FinanceDataProvider>
            </div>,
            'balance_sheet_statement',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        case 'cash_flow_statement':
          return wrapWithFeedback(
            <div className="bg-white dark:bg-gray-900 rounded-lg shadow p-5">
              <FinanceDataProvider initialFinancialData={chartData}>
                <CashFlowSection
                  canEdit={false}
                  loggedIn={true}
                  reportData={defaultReportData}
                  onContentChange={() => { }}
                  selectedPeriod={getMostRecentPeriod()}
                />
              </FinanceDataProvider>
            </div>,
            'cash_flow_statement',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        // Individual KPI Cards
        case 'total_revenue_card':
          return wrapWithFeedback(
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
              <DashboardTotalRevenueCard />
            </SimpleFinanceProvider>,
            'total_revenue_card',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        case 'gross_profit_margin_card':
          return wrapWithFeedback(
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
              <DashboardGrossProfitMarginCard />
            </SimpleFinanceProvider>,
            'gross_profit_margin_card',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        case 'net_profit_margin_card':
          return wrapWithFeedback(
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
              <DashboardNetProfitMarginCard />
            </SimpleFinanceProvider>,
            'net_profit_margin_card',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        case 'cash_on_hand_card':
          return wrapWithFeedback(
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
              <DashboardCashOnHandCard />
            </SimpleFinanceProvider>,
            'cash_on_hand_card',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        case 'accounts_receivable_days_card':
          return wrapWithFeedback(
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
              <DashboardAccountsReceivableDaysKPI />
            </SimpleFinanceProvider>,
            'accounts_receivable_days_card',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        case 'inventory_days_card':
          return wrapWithFeedback(
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
              <DashboardInventoryDaysKPI />
            </SimpleFinanceProvider>,
            'inventory_days_card',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        case 'accounts_payable_days_card':
          return wrapWithFeedback(
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
              <DashboardAccountsPayableDaysKPI />
            </SimpleFinanceProvider>,
            'accounts_payable_days_card',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        case 'asset_turnover_card':
          return wrapWithFeedback(
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
              <DashboardAssetTurnoverKPI />
            </SimpleFinanceProvider>,
            'asset_turnover_card',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        // Yearly Performance Analysis
        case 'yearly_performance':
          return wrapWithFeedback(
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
              <DashboardYearlyPerformance
                title={defaultConfig.customTitle}
                description={context || `Year-over-year performance analysis`}
              />
            </SimpleFinanceProvider>,
            'yearly_performance',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        // Monthly Performance
        case 'monthly_performance':
          return wrapWithFeedback(
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
              <DashboardMonthlyPerformance
                title={defaultConfig.customTitle}
                description={context || `Monthly breakdown of revenue, net income, and profitability metrics`}
              />
            </SimpleFinanceProvider>,
            'monthly_performance',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        // Quarterly Analysis
        case 'quarterly_table':
          return wrapWithFeedback(
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
              <DashboardQuarterlyTable
                title={defaultConfig.customTitle}
                description={context || `Quarterly financial summary`}
                tableConfig={{
                  showSummary: true,
                  showGrowth: true,
                  showTrends: true,
                }}
              />
            </SimpleFinanceProvider>,
            'quarterly_table',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        // GL Account Analysis
        case 'gl_account_chart':
          return wrapWithFeedback(
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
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
            </SimpleFinanceProvider>,
            'gl_account_chart',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        case 'gl_account_comparison':
          return wrapWithFeedback(
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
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
            </SimpleFinanceProvider>,
            'gl_account_comparison',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        // KPI Tables
        case 'kpi_profitability_table':
          return wrapWithFeedback(
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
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
            </SimpleFinanceProvider>,
            'kpi_profitability_table',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        case 'kpi_liquidity_table':
          return wrapWithFeedback(
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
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
            </SimpleFinanceProvider>,
            'kpi_liquidity_table',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        case 'kpi_efficiency_table':
          return wrapWithFeedback(
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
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
            </SimpleFinanceProvider>,
            'kpi_efficiency_table',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        case 'kpi_results':
          return wrapWithFeedback(
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
              <DashboardKPIResults
                title={defaultConfig.customTitle}
                description={context || `Comprehensive KPI metrics with sparklines and trends`}
              />
            </SimpleFinanceProvider>,
            'kpi_results',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        // Advanced Charts
        case 'profitability_graph':
          return wrapWithFeedback(
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
              <DashboardProfitabilityGraph />
            </SimpleFinanceProvider>,
            'profitability_graph',
            defaultConfig.customTitle,
            chartRequest.chartId
          );

        // Dashboard Components
        case 'metrics_group':
          return (
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
              <DashboardMetricsGroup
                title={defaultConfig.customTitle}
                description={context || `Key financial metrics group`}
              />
            </SimpleFinanceProvider>
          );

        case 'future_outlook':
          return (
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
              <DashboardFutureOutlook
                title={defaultConfig.customTitle}
                description={context || `Future outlook and projections`}
              />
            </SimpleFinanceProvider>
          );

        // Advanced Charts - Medium Value Additions
        case 'advanced_revenue_chart':
          return (
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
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
            </SimpleFinanceProvider>
          );

        case 'advanced_expenses_chart':
          return (
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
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
            </SimpleFinanceProvider>
          );

        case 'advanced_cogs_chart':
          return (
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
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
            </SimpleFinanceProvider>
          );

        case 'advanced_gl_account_chart':
          return (
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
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
            </SimpleFinanceProvider>
          );

        case 'advanced_gl_account_comparison':
          return (
            <SimpleFinanceProvider financialData={chartData} selectedPeriod={period}>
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
            </SimpleFinanceProvider>
          );

        // Content Blocks - Medium Value Additions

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
          console.warn(`🚨 Unknown chart type: ${chartType}`);
          console.warn(`📊 Available chart types: profitability, liquidity, efficiency, revenue, cogs, expenses, cashflow, balance, income_statement, balance_sheet_statement, cash_flow_statement, total_revenue_card, gross_profit_margin_card, net_profit_margin_card, cash_on_hand_card, accounts_receivable_days_card, inventory_days_card, accounts_payable_days_card, asset_turnover_card, yearly_performance, quarterly_table, gl_account_chart, gl_account_comparison, kpi_profitability_table, kpi_liquidity_table, kpi_efficiency_table, profitability_graph, metrics_group, future_outlook, advanced_revenue_chart, advanced_expenses_chart, advanced_cogs_chart, advanced_gl_account_chart, advanced_gl_account_comparison, financial_summary_block, performance_insights_block, data_overview_block`);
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
    const { kpiGroups, layout, timeframe, focus, data } = dashboardRequest;

    // Use demo data if in demo mode, otherwise use passed data
    const dashboardData = isDemoMode ? generateDemoFinancialData() : (data || null);

    // Create a chat-friendly dashboard layout
    return wrapWithFeedback(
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
              },
              data: dashboardData // Pass the dashboard data to each chart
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
      </div>,
      'dashboard',
      `KPI Dashboard - ${focus}`,
      `dashboard_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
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
  const contentBlockKeywords = ['summary', 'overview', 'insights', 'performance summary', 'data overview'];
  const contentBlockScore = contentBlockKeywords.filter(keyword =>
    lowerContent.includes(keyword)
  ).length;

  if (contentBlockScore >= 1) {
    if (lowerContent.includes('performance insights') || lowerContent.includes('strategic insights')) {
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
    .map(call => {
      return {
        chartType: call.args.chartType,
        metrics: call.args.metrics || [],
        timeRange: call.args.timeRange,
        chartConfig: call.args.chartConfig,
        context: call.args.context,
        chartId: call.response?.chartId,
        data: call.response?.data,
        selectedPeriod: extractedPeriod // Include the extracted period in chart requests
      };
    });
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
