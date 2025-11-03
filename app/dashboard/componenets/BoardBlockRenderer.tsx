import React from "react";
import { useDrawerPortal } from "@/app/components/portal/DrawerPortalHost";
import { createPortal } from "react-dom";
import { useBoardFinanceContext } from "./BoardFinanceContext";
import { DEMO_DATA_CONTRACTS, getDemoDataForElement } from "../demoData";

// Define BoardElement interface locally to avoid import issues
interface BoardElement {
  id: string;
  type: string;
  title: string;
  description?: string;
  width: number;
  height: number;
  gridPosition: { x: number; y: number };
  data?: any;
  category?: string;
  isVisible?: boolean;
  layout?: "compact" | "comfortable" | "spacious";
}

// Import dashboard-specific components that display data across the entire time period
import {
  DashboardRevenueChart,
  DashboardRevenueAnalysis,
  DashboardCOGSChart,
  DashboardExpensesChart,
  DashboardIncomeStatement,
  DashboardBalanceSheet,
  DashboardCashFlow,
  DashboardGLAccountChart,
  DashboardKPIProfitabilityChart,
  DashboardQuarterlyTable,
  DashboardKPILiquidityChart,
  DashboardKPIEfficiencyChart,
  DashboardProfitabilityGraph,
  DashboardKPILiquidityTable,
  DashboardKPIEfficiencyTable,
  DashboardGLAccountComparison,
  DashboardKPIProfitabilityTable,
  DashboardTotalRevenueCard,
  DashboardCashOnHandCard,
  DashboardGrossProfitMarginCard,
  DashboardNetProfitMarginCard,
  // New components for full time period data
  DashboardMetricsGroup,
  DashboardYearlyPerformance,
  DashboardMonthlyPerformance,
  DashboardFutureOutlook,
  DashboardAccountsReceivableDaysKPI,
  DashboardInventoryDaysKPI,
  DashboardAccountsPayableDaysKPI,
  DashboardAssetTurnoverKPI,
  DashboardKPIResults,
} from "../components/dashboard-blocks";

// Import remaining report components for other block types
import TextBlockComponent from "@/app/finance-report/components/blocks/TextBlockComponent";
import MetricsBlockComponent from "@/app/finance-report/components/blocks/MetricsBlockComponent";
import ExecutiveSummaryBlockComponent from "@/app/finance-report/components/blocks/ExecutiveSummaryBlockComponent";
import FinancialAnalysisBlockComponent from "@/app/finance-report/components/blocks/FinancialAnalysisBlockComponent";
import QuarterlyTableBlockComponent from "@/app/finance-report/components/blocks/QuarterlyTableBlockComponent";
import GLAccountChartBlockComponent from "@/app/finance-report/components/blocks/GLAccountChartBlockComponent";

import KPIProfitabilityChartBlockComponent from "@/app/finance-report/components/blocks/KPIProfitabilityChartBlockComponent";

import KPILiquidityChartBlockComponent from "@/app/finance-report/components/blocks/KPILiquidityChartBlockComponent";
import KPIProfitabilityChartSection from "@/app/finance-report/components/sections/KPIProfitabilityChartSection";

import KPIEfficiencyChartBlockComponent from "@/app/finance-report/components/blocks/KPIEfficiencyChartBlockComponent";

import ProfitabilityGraphBlockComponent from "@/app/finance-report/components/blocks/ProfitabilityGraphBlockComponent";
import RevenueChartBlockComponent from "@/app/components/blocks/RevenueChartBlockComponent";
import COGSChartBlockComponent from "@/app/components/blocks/COGSChartBlockComponent";
import ExpensesChartBlockComponent from "@/app/components/blocks/ExpensesChartBlockComponent";
import FutureOutlookBlockComponent from "@/app/finance-report/components/blocks/FutureOutlookBlockComponent";
import FooterBlockComponent from "@/app/finance-report/components/blocks/FooterBlockComponent";
import BannerBlockComponent from "@/app/finance-report/components/blocks/BannerBlockComponent";
import MediaBlockComponent from "@/app/finance-report/components/blocks/MediaBlockComponent";
import ColumnWrapperComponent from "@/app/finance-report/components/blocks/ColumnWrapperComponent";
import PageBreakBlockComponent from "@/app/finance-report/components/blocks/PageBreakBlockComponent";
import IndividualMetricBlockComponent from "@/app/finance-report/components/blocks/IndividualMetricBlockComponent";
import GroupedMetricsBlockComponent from "@/app/finance-report/components/blocks/GroupedMetricsBlockComponent";
import TopRevenueAccounts from "@/app/components/analytics/TopRevenueAccounts";
import TopExpenseAccounts from "@/app/components/analytics/TopExpenseAccounts";
import TopAccountsEditDrawer from "@/app/finance-report/components/blocks/TopAccountsEditDrawer";
import {
  processRevenueMix,
  processExpenseMix,
} from "@/app/components/blocks/sections/utils/revenueAnalysisUtils";
import {
  aggregateFinancialData,
  convertPeriodToAggregatedFormat,
  getAggregatedPeriodKeys,
  getAccountClassificationOptions,
  classifyAccountEntry,
} from "@/app/finance-report/utils/topAccountsUtils";

// Import types
import {
  TextBlock,
  MetricsBlock,
  ExecutiveSummaryBlock,
  FinancialAnalysisBlock,
  QuarterlyTableBlock,
  IncomeStatementBlock,
  BalanceSheetBlock,
  CashFlowBlock,
  RevenueChartBlock,
  COGSChartBlock,
  ExpensesChartBlock,
  GLAccountChartBlock,
  GLAccountComparisonBlock,
  KPIProfitabilityChartBlock,
  KPIProfitabilityTableBlock,
  KPILiquidityChartBlock,
  KPILiquidityTableBlock,
  KPIEfficiencyChartBlock,
  KPIEfficiencyTableBlock,
  ProfitabilityGraphBlock,
  FutureOutlookBlock,
  FooterBlock,
  BannerBlock,
  MediaBlock,
  ColumnWrapper,
  PageBreakBlock,
  IndividualMetricBlock,
  GroupedMetricsBlock,
} from "@/app/finance-report/types/blocks";

// Import the real FinanceDataProvider to use with our mock data
import DashboardTopAccountsEditDrawer from "./DashboardTopAccountsEditDrawer";

interface BoardBlockRendererProps {
  element: BoardElement;
  onUpdate?: (element: BoardElement) => void;
  onDelete?: (elementId: string) => void;
  isEditSidebarOpen?: boolean;
  onEditSidebarChange?: (isOpen: boolean) => void;
}

// Default functions for board context
const mockOnUpdate = (block: any) => {};
const mockOnDelete = (blockId: string) => {};

export default function BoardBlockRenderer({
  element,
  onUpdate,
  onDelete,
  isEditSidebarOpen = false,
  onEditSidebarChange,
}: BoardBlockRendererProps) {
  const drawerPortal = useDrawerPortal();
  const {
    financialData,
    rawFinancialData,
    selectedPeriod,
    reportData,
    onContentChange,
    accountsData,
  } = useBoardFinanceContext();
  const [openTopAccountsEditId, setOpenTopAccountsEditId] = React.useState<
    string | null
  >(null);

  // Listen for custom edit events from board.tsx hover controls for Top Accounts blocks
  React.useEffect(() => {
    if (
      element.type !== "topRevenueAccounts" &&
      element.type !== "topExpenseAccounts"
    ) {
      return;
    }
    const handler = (e: any) => {
      const targetId = e?.detail?.elementId;
      if (targetId === element.id) {
        setOpenTopAccountsEditId(element.id);
      }
    };
    window.addEventListener("open-top-accounts-edit", handler as any);
    return () =>
      window.removeEventListener("open-top-accounts-edit", handler as any);
  }, [element.id, element.type]);

  // Render sparkline function - defined at the top for reuse across all cases
  const renderSparkline = (values: number[] = []) => {
    if (!values || values.length < 2) {
      return (
        <div className="h-8 bg-secondary dark:bg-gray-700 rounded opacity-50" />
      );
    }

    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const stepX = 100 / (values.length - 1);
    const points = values.map((v, i) => [
      i * stepX,
      20 - ((v - min) / span) * 16,
    ]);
    const pathD = points
      .map((p, i) => `${i === 0 ? "M" : "L"}${p[0]},${p[1]}`)
      .join(" ");

    return (
      <svg className="w-full h-8" preserveAspectRatio="none" aria-hidden>
        <path
          d={pathD}
          className="stroke-blue-600"
          strokeWidth={1.5}
          fill="none"
        />
      </svg>
    );
  };

  // Wrapper to provide FinanceDataContext for report drawer in dashboard
  // DashboardTopAccountsEditDrawer is imported (bridges BoardFinanceContext)

  // Convert board element to appropriate block type
  const createBlockFromElement = (element: BoardElement) => {
    const baseBlock = {
      id: element.id,
      type: element.type,
      position: 0,
      width: element.width,
    };

    // Get demo data for this element type
    const demoData = getDemoDataForElement(element.type);

    switch (element.type) {
      case "text":
        const textDemo = DEMO_DATA_CONTRACTS.textBlock;
        return {
          ...baseBlock,
          content: element.description || textDemo.content,
          style: textDemo.style,
        } as TextBlock;

      case "individualMetric":
        const individualMetricDemo = DEMO_DATA_CONTRACTS.individualMetric;
        const metricType = element.data?.metricType || "revenue";

        // Get metric data from demo or provide fallback
        let metricData;
        if (
          individualMetricDemo &&
          individualMetricDemo.metricTypes &&
          individualMetricDemo.metricTypes[
            metricType as keyof typeof individualMetricDemo.metricTypes
          ]
        ) {
          metricData =
            individualMetricDemo.metricTypes[
              metricType as keyof typeof individualMetricDemo.metricTypes
            ];
        } else {
          // Provide fallback data if demo data is not available
          metricData = {
            label: element.title || "Metric",
            description: element.description || "Financial metric",
            value: 0,
            formattedValue: "$0",
            trend: "neutral" as const,
            changePercent: 0,
          };
        }

        return {
          ...baseBlock,
          metricType: metricType,
          title: element.title || metricData.label,
          description: element.description || metricData.description,
          demoData: metricData,
        } as IndividualMetricBlock;

      case "groupedMetrics":
        const groupedMetricsDemo = DEMO_DATA_CONTRACTS.groupedMetrics;
        return {
          ...baseBlock,
          title: element.title || groupedMetricsDemo.title,
          description: element.description || groupedMetricsDemo.description,
          metricsToShow:
            element.data?.metricsToShow || groupedMetricsDemo.metricsToShow,
        } as GroupedMetricsBlock;

      case "yearlyPerformance":
        return {
          ...baseBlock,
          title: element.title || "Yearly Performance",
          description:
            element.description || "Annual financial performance comparison",
        } as any;

      case "monthlyPerformance":
        return {
          ...baseBlock,
          title: element.title || "Monthly Performance",
          description:
            element.description ||
            "Monthly breakdown of revenue, net income, and profitability metrics",
        } as any;

      case "quarterlyTable":
        return {
          ...baseBlock,
          title: element.title || "Quarterly Table",
          description: element.description || "Quarterly financial data table",
        } as any;

      case "kpiResults":
        return {
          ...baseBlock,
          title: element.title || "KPI Results",
          description:
            element.description ||
            "Comprehensive KPI metrics with sparklines and trends",
        } as any;

      case "textBlock":
        return {
          ...baseBlock,
          content: element.description || "Text content",
          style: "paragraph" as const,
        } as TextBlock;

      case "footer":
        return {
          ...baseBlock,
          companyText: "FinanceIQ Analytics",
          copyrightText: "© 2024 FinanceIQ. All rights reserved.",
        } as FooterBlock;

      case "banner":
        return {
          ...baseBlock,
          text: element.title || "Banner Title",
          backgroundColor: "#dbeafe",
          textColor: "#1e40af",
          alignment: "center" as const,
        } as BannerBlock;

      case "media":
        return {
          ...baseBlock,
          mediaType: "image" as const,
          title: element.title || "Media Title",
          caption: element.description || "Media caption",
          url: "/public/placeholder.png",
        } as MediaBlock;

      case "columnWrapper":
        return {
          ...baseBlock,
          columns: [],
          columnCount: 2,
        } as ColumnWrapper;

      case "pageBreak":
        return {
          ...baseBlock,
        } as PageBreakBlock;

      default:
        return {
          ...baseBlock,
          content: element.description || "Default content",
        } as any;
    }
  };

  const block = createBlockFromElement(element);

  // Render the appropriate component based on block type
  const renderBlockComponent = () => {
    // Create wrapper functions that convert block types to BoardElement for the board context
    const wrapOnUpdate = (updatedBlock: any) => {
      if (onUpdate) {
        // For Top Accounts blocks, persist config fields at the element root
        const isTopAccounts =
          element.type === "topRevenueAccounts" ||
          element.type === "topExpenseAccounts";

        const rootConfig = isTopAccounts
          ? {
              periodKey:
                updatedBlock.periodKey ??
                (element as any).periodKey ??
                undefined,
              comparisonPeriodKey:
                updatedBlock.comparisonPeriodKey ??
                (element as any).comparisonPeriodKey ??
                undefined,
              listMode:
                updatedBlock.listMode ?? (element as any).listMode ?? undefined,
              dimensionType:
                updatedBlock.dimensionType ??
                (element as any).dimensionType ??
                undefined,
            }
          : {};

        const updatedElement: BoardElement = {
          ...element,
          ...rootConfig,
          // Update general element fields
          title: updatedBlock.title ?? element.title,
          description: updatedBlock.description ?? element.description,
          data: { ...element.data, ...updatedBlock },
        };
        onUpdate(updatedElement);
      }
    };

    const wrapOnDelete = (blockId: string) => {
      if (onDelete) {
        onDelete(blockId);
      }
    };

    const commonProps = {
      onUpdate: wrapOnUpdate,
      onDelete: wrapOnDelete,
      isSelected: false,
      reportData,
      onContentChange,
      financialData,
      selectedPeriod,
      loggedIn: true,
    };

    switch (element.type) {
      case "text":
        // For board view, render only the text content without wrapper
        const textBlock = block as TextBlock;
        return (
          <div className="w-full h-full p-4 dashboard-text-container">
            <div className="prose max-w-none text-responsive-base">
              {textBlock.content ||
                "This is a sample text block. You can edit this content to add your own text, headings, or descriptions."}
            </div>
          </div>
        );

      case "individualMetric":
        // For board view, render individual KPI metric with sparkline and delta
        const metricBlock = block as IndividualMetricBlock;

        // Get financial data from the dashboard context
        const {
          financialData: contextFinancialData,
          selectedPeriod: contextPeriod,
        } = useBoardFinanceContext();

        // Calculate the metric value from the actual financial data
        const calculateMetricValue = () => {
          try {
            if (
              !contextFinancialData ||
              Object.keys(contextFinancialData).length === 0
            ) {
              // Use demo data as fallback
              const metricType = element.data?.metricType || "revenue";
              const demoData =
                DEMO_DATA_CONTRACTS.individualMetric?.metricTypes?.[
                  metricType as keyof typeof DEMO_DATA_CONTRACTS.individualMetric.metricTypes
                ];

              if (demoData) {
                return {
                  value: demoData.value || 0,
                  format:
                    metricType === "profit" || metricType === "margin"
                      ? "percent"
                      : "currency",
                  decimals:
                    metricType === "profit" || metricType === "margin" ? 1 : 2,
                  sparkline: [
                    demoData.value * 0.8,
                    demoData.value * 0.9,
                    demoData.value,
                    demoData.value * 1.1,
                    demoData.value * 1.2,
                  ],
                  delta: {
                    value: `+${demoData.changePercent || 0}%`,
                    direction: "up" as const,
                    tone: "positive" as const,
                  },
                };
              }

              // Ultimate fallback
              return {
                value: 0,
                format: "currency",
                decimals: 2,
                sparkline: [],
                delta: null,
              };
            }

            // Get the metric type from the element data or default to revenue
            const metricType = element.data?.metricType || "revenue";

            // Aggregate data across the selected time period
            let totalValue = 0;
            let previousValue = 0;
            const sparklineData: number[] = [];

            // Get all available periods and sort them chronologically
            const periods = Object.keys(contextFinancialData).sort((a, b) => {
              try {
                const [aMonth, aYear] = a.split("-");
                const [bMonth, bYear] = b.split("-");

                if (aYear !== bYear) return parseInt(aYear) - parseInt(bYear);

                const monthOrder = {
                  january: 0,
                  february: 1,
                  march: 2,
                  april: 3,
                  may: 4,
                  june: 5,
                  july: 6,
                  august: 7,
                  september: 8,
                  october: 9,
                  november: 10,
                  december: 11,
                };

                return (
                  monthOrder[aMonth.toLowerCase() as keyof typeof monthOrder] -
                  monthOrder[bMonth.toLowerCase() as keyof typeof monthOrder]
                );
              } catch (error) {
                console.warn("Error sorting periods:", error);
                return 0;
              }
            });

            // Calculate total value and build sparkline
            periods.forEach((period, index) => {
              try {
                const periodData = contextFinancialData[period];

                if (Array.isArray(periodData)) {
                  let periodValue = 0;

                  // Sum up values based on metric type
                  periodData.forEach((item) => {
                    try {
                      const accountName = (
                        item.account_name || ""
                      ).toLowerCase();
                      const accountType = (
                        item.account_type || ""
                      ).toLowerCase();
                      const statement = (item.statement || "").toLowerCase();
                      const amount = parseFloat(item.amount || "0") || 0;
                      const balance = parseFloat(item.balance || "0") || 0;

                      // Revenue metrics
                      if (
                        metricType === "revenue" &&
                        item.account_type === "Income"
                      ) {
                        periodValue += Math.abs(
                          parseFloat(item.balance || "0") || 0
                        );
                      }
                      // Gross profit
                      else if (
                        metricType === "gross_profit" &&
                        item.account_type === "Income"
                      ) {
                        periodValue += Math.abs(
                          parseFloat(item.balance || "0") || 0
                        );
                      }
                      // Operating profit
                      else if (
                        metricType === "operating_profit" &&
                        item.account_type === "Income"
                      ) {
                        periodValue += Math.abs(
                          parseFloat(item.balance || "0") || 0
                        );
                      }
                      // Net profit
                      else if (
                        metricType === "net_profit" &&
                        item.account_type === "Income"
                      ) {
                        periodValue += parseFloat(item.balance || "0") || 0;
                      }
                      // Cash
                      else if (
                        metricType === "cash" &&
                        item.account_type === "Bank"
                      ) {
                        periodValue += Math.abs(
                          parseFloat(item.balance || "0") || 0
                        );
                      }
                      // Total assets
                      else if (
                        metricType === "total_assets" &&
                        item.account_type === "Asset"
                      ) {
                        periodValue += Math.abs(
                          parseFloat(item.balance || "0") || 0
                        );
                      }
                      // Current assets
                      else if (
                        metricType === "current_assets" &&
                        (item.account_type === "Bank" ||
                          item.account_type === "AcctRec" ||
                          item.account_type === "OthCurrAsset")
                      ) {
                        periodValue += Math.abs(
                          parseFloat(item.balance || "0") || 0
                        );
                      }
                      // Fixed assets
                      else if (
                        metricType === "fixed_assets" &&
                        item.account_type === "FixedAsset"
                      ) {
                        periodValue += Math.abs(
                          parseFloat(item.balance || "0") || 0
                        );
                      }
                      // Total liabilities
                      else if (
                        metricType === "total_liabilities" &&
                        item.account_type === "Liability"
                      ) {
                        periodValue += Math.abs(
                          parseFloat(item.balance || "0") || 0
                        );
                      }
                      // Current liabilities
                      else if (
                        metricType === "current_liabilities" &&
                        (item.account_type === "AcctPay" ||
                          item.account_type === "OthCurrLiab")
                      ) {
                        periodValue += Math.abs(
                          parseFloat(item.balance || "0") || 0
                        );
                      }
                      // Long-term debt
                      else if (
                        metricType === "long_term_debt" &&
                        statement === "balance" &&
                        accountType === "liability" &&
                        (accountName.includes("long term") ||
                          accountName.includes("mortgage") ||
                          accountName.includes("loan") ||
                          accountName.includes("bond"))
                      ) {
                        periodValue += Math.abs(balance);
                      }
                      // Equity
                      else if (
                        metricType === "equity" &&
                        statement === "balance" &&
                        accountType === "equity"
                      ) {
                        periodValue += Math.abs(balance);
                      }
                      // Working capital (current assets - current liabilities)
                      else if (metricType === "working_capital") {
                        // This will be calculated after processing all items
                      }
                      // Ratios and other calculated metrics will be handled separately
                    } catch (itemError) {
                      console.warn("Error processing item:", itemError, item);
                    }
                  });

                  // Handle calculated metrics that need multiple data points
                  if (metricType === "working_capital") {
                    let currentAssets = 0;
                    let currentLiabilities = 0;

                    periodData.forEach((item) => {
                      try {
                        const accountName = (
                          item.account_name || ""
                        ).toLowerCase();
                        const accountType = (
                          item.account_type || ""
                        ).toLowerCase();
                        const statement = (item.statement || "").toLowerCase();
                        const balance = parseFloat(item.balance || "0");

                        if (
                          item.account_type === "Bank" ||
                          item.account_type === "AcctRec" ||
                          item.account_type === "OthCurrAsset"
                        ) {
                          currentAssets += Math.abs(
                            parseFloat(item.balance || "0") || 0
                          );
                        } else if (
                          item.account_type === "AcctPay" ||
                          item.account_type === "OthCurrLiab"
                        ) {
                          currentLiabilities += Math.abs(
                            parseFloat(item.balance || "0") || 0
                          );
                        }
                      } catch (itemError) {
                        console.warn(
                          "Error processing item for working capital:",
                          itemError,
                          item
                        );
                      }
                    });

                    periodValue = currentAssets - currentLiabilities;
                  }

                  // Handle ratio calculations
                  else if (
                    [
                      "debt_to_equity",
                      "current_ratio",
                      "quick_ratio",
                      "roi",
                      "roe",
                      "roa",
                    ].includes(metricType)
                  ) {
                    let totalAssets = 0;
                    let totalLiabilities = 0;
                    let totalEquity = 0;
                    let currentAssets = 0;
                    let currentLiabilities = 0;
                    let quickAssets = 0; // Cash + Receivables (excluding inventory)
                    let netIncome = 0;
                    let totalDebt = 0;

                    periodData.forEach((item) => {
                      try {
                        const accountName = (
                          item.account_name || ""
                        ).toLowerCase();
                        const accountType = (
                          item.account_type || ""
                        ).toLowerCase();
                        const statement = (item.statement || "").toLowerCase();
                        const balance = parseFloat(item.balance || "0");
                        const amount = parseFloat(item.amount || "0");

                        if (item.account_type === "Asset") {
                          totalAssets += Math.abs(
                            parseFloat(item.balance || "0") || 0
                          );
                        } else if (item.account_type === "Bank") {
                          totalAssets += Math.abs(
                            parseFloat(item.balance || "0") || 0
                          );
                          currentAssets += Math.abs(
                            parseFloat(item.balance || "0") || 0
                          );
                          quickAssets += Math.abs(
                            parseFloat(item.balance || "0") || 0
                          );
                        } else if (item.account_type === "AcctRec") {
                          totalAssets += Math.abs(
                            parseFloat(item.balance || "0") || 0
                          );
                          currentAssets += Math.abs(
                            parseFloat(item.balance || "0") || 0
                          );
                          quickAssets += Math.abs(
                            parseFloat(item.balance || "0") || 0
                          );
                        } else if (item.account_type === "OthCurrAsset") {
                          totalAssets += Math.abs(
                            parseFloat(item.balance || "0") || 0
                          );
                          currentAssets += Math.abs(
                            parseFloat(item.balance || "0") || 0
                          );
                        } else if (item.account_type === "FixedAsset") {
                          totalAssets += Math.abs(
                            parseFloat(item.balance || "0") || 0
                          );
                        } else if (item.account_type === "Liability") {
                          totalLiabilities += Math.abs(
                            parseFloat(item.balance || "0") || 0
                          );
                          totalDebt += Math.abs(
                            parseFloat(item.balance || "0") || 0
                          );
                        } else if (item.account_type === "AcctPay") {
                          totalLiabilities += Math.abs(
                            parseFloat(item.balance || "0") || 0
                          );
                          currentLiabilities += Math.abs(
                            parseFloat(item.balance || "0") || 0
                          );
                        } else if (item.account_type === "OthCurrLiab") {
                          totalLiabilities += Math.abs(
                            parseFloat(item.balance || "0") || 0
                          );
                          currentLiabilities += Math.abs(
                            parseFloat(item.balance || "0") || 0
                          );
                        } else if (item.account_type === "Equity") {
                          totalEquity += Math.abs(
                            parseFloat(item.balance || "0") || 0
                          );
                        } else if (
                          item.account_type === "Income" &&
                          (accountName.includes("net income") ||
                            accountName.includes("net profit"))
                        ) {
                          netIncome += parseFloat(item.balance || "0") || 0;
                        }
                      } catch (itemError) {
                        console.warn(
                          "Error processing item for ratios:",
                          itemError,
                          item
                        );
                      }
                    });

                    // Calculate ratios
                    switch (metricType) {
                      case "debt_to_equity":
                        periodValue =
                          totalEquity > 0 ? totalDebt / totalEquity : 0;
                        break;
                      case "current_ratio":
                        periodValue =
                          currentLiabilities > 0
                            ? currentAssets / currentLiabilities
                            : 0;
                        break;
                      case "quick_ratio":
                        periodValue =
                          currentLiabilities > 0
                            ? quickAssets / currentLiabilities
                            : 0;
                        break;
                      case "roi":
                        periodValue =
                          totalAssets > 0 ? (netIncome / totalAssets) * 100 : 0;
                        break;
                      case "roe":
                        periodValue =
                          totalEquity > 0 ? (netIncome / totalEquity) * 100 : 0;
                        break;
                      case "roa":
                        periodValue =
                          totalAssets > 0 ? (netIncome / totalAssets) * 100 : 0;
                        break;
                    }
                  }
                  totalValue += periodValue;
                  sparklineData.push(periodValue);

                  // Store previous period value for delta calculation
                  if (index === periods.length - 2) {
                    previousValue = periodValue;
                  }
                }
              } catch (periodError) {
                console.warn("Error processing period:", periodError, period);
              }
            });

            // Calculate delta (change from previous period)
            const currentValue = sparklineData[sparklineData.length - 1] || 0;
            const delta =
              previousValue > 0
                ? {
                    value: `${(
                      ((currentValue - previousValue) / previousValue) *
                      100
                    ).toFixed(1)}%`,
                    direction: currentValue >= previousValue ? "up" : "down",
                    tone:
                      currentValue >= previousValue ? "positive" : "negative",
                  }
                : null;

            // Determine format based on metric type
            let format = "currency";
            let decimals = 2;

            if (
              [
                "gross_profit",
                "operating_profit",
                "net_profit",
                "roi",
                "roe",
                "roa",
              ].includes(metricType)
            ) {
              format = "percent";
              decimals = 1;
              // For profit metrics, calculate as percentage of revenue
              if (
                ["gross_profit", "operating_profit", "net_profit"].includes(
                  metricType
                )
              ) {
                const revenueValue =
                  sparklineData[sparklineData.length - 1] || 0;
                totalValue =
                  revenueValue > 0 ? (currentValue / revenueValue) * 100 : 0;
              }
            } else if (
              ["debt_to_equity", "current_ratio", "quick_ratio"].includes(
                metricType
              )
            ) {
              format = "number";
              decimals = 2;
            } else if (["working_capital"].includes(metricType)) {
              format = "currency";
              decimals = 0;
            }

            const result = {
              value: totalValue,
              format,
              decimals,
              sparkline: sparklineData,
              delta,
            };
            return result;
          } catch (error) {
            console.error("Error calculating metric value:", error);
            // Return safe fallback values
            return {
              value: 0,
              format: "currency",
              decimals: 2,
              sparkline: [],
              delta: null,
            };
          }
        };

        // Get the calculated metric data
        const metricData = calculateMetricValue();

        // Format the value based on format type
        const formatValue = (val: number, fmt: string, dec: number = 2) => {
          switch (fmt) {
            case "currency":
              return val.toLocaleString(undefined, {
                style: "currency",
                currency: "USD",
                maximumFractionDigits: dec,
              });
            case "percent":
              return `${val.toFixed(dec)}%`;
            default:
              return val.toLocaleString(undefined, {
                maximumFractionDigits: dec,
              });
          }
        };

        return (
          <div className="w-full h-full p-4 bg-card text-card-foreground rounded-lg border border-border shadow-sm kpi-card-container">
            <div className="kpi-card-header">
              <div
                className="dashboard-text-title"
                title={metricBlock.title || "Metric"}
              >
                {metricBlock.title || "Metric"}
              </div>

              {/* Refresh button */}
              <button
                onClick={() => {
                  // Force re-render by updating the element
                  if (onUpdate) {
                    onUpdate({ ...element });
                  }
                }}
                className="text-xs text-muted-foreground hover:text-blue-600 dark:text-blue-400 transition-colors"
                title="Refresh metric data"
              >
                <svg
                  className="w-3 h-3"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
              </button>
            </div>

            {/* Metric Type Selector */}
            <div className="mb-3">
              <select
                value={element.data?.metricType || "revenue"}
                onChange={(e) => {
                  if (onUpdate) {
                    const updatedElement = {
                      ...element,
                      data: {
                        ...element.data,
                        metricType: e.target.value,
                      },
                    };
                    onUpdate(updatedElement);
                  }
                }}
                className="w-full text-xs px-2 py-1 border border-input rounded bg-secondary text-secondary-foreground focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="revenue">Revenue</option>
                <option value="gross_profit">Gross Profit</option>
                <option value="operating_profit">Operating Profit</option>
                <option value="net_profit">Net Profit</option>
                <option value="cash">Cash & Cash Equivalents</option>
                <option value="total_assets">Total Assets</option>
                <option value="current_assets">Current Assets</option>
                <option value="fixed_assets">Fixed Assets</option>
                <option value="total_liabilities">Total Liabilities</option>
                <option value="current_liabilities">Current Liabilities</option>
                <option value="long_term_debt">Long-term Debt</option>
                <option value="equity">Total Equity</option>
                <option value="working_capital">Working Capital</option>
                <option value="debt_to_equity">Debt to Equity Ratio</option>
                <option value="current_ratio">Current Ratio</option>
                <option value="quick_ratio">Quick Ratio</option>
                <option value="roi">Return on Investment</option>
                <option value="roe">Return on Equity</option>
                <option value="roa">Return on Assets</option>
              </select>

              {/* Help text for selected metric type */}
              <div className="text-xs text-muted-foreground mt-1">
                {(() => {
                  const metricType = element.data?.metricType || "revenue";
                  const helpTexts: { [key: string]: string } = {
                    revenue: "Total sales and revenue for the period",
                    gross_profit:
                      "Revenue minus cost of goods sold (as % of revenue)",
                    operating_profit:
                      "Gross profit minus operating expenses (as % of revenue)",
                    net_profit:
                      "Final profit after all expenses and taxes (as % of revenue)",
                    cash: "Cash, bank accounts, and short-term investments",
                    total_assets: "Sum of all company assets",
                    current_assets:
                      "Assets that can be converted to cash within 1 year",
                    fixed_assets:
                      "Long-term assets like equipment, buildings, vehicles",
                    total_liabilities:
                      "Sum of all company debts and obligations",
                    current_liabilities: "Debts due within 1 year",
                    long_term_debt: "Long-term loans, mortgages, and bonds",
                    equity: "Owner's investment and retained earnings",
                    working_capital: "Current assets minus current liabilities",
                    debt_to_equity: "Total debt divided by total equity",
                    current_ratio:
                      "Current assets divided by current liabilities",
                    quick_ratio:
                      "(Cash + Receivables) divided by current liabilities",
                    roi: "Net income as percentage of total assets",
                    roe: "Net income as percentage of total equity",
                    roa: "Net income as percentage of total assets",
                  };
                  return (
                    helpTexts[metricType] ||
                    "Select a metric type to see description"
                  );
                })()}
              </div>
            </div>

            <div className="kpi-card-content">
              <div className="kpi-card-value-section">
                <div className="dashboard-text-value">
                  {formatValue(
                    metricData.value,
                    metricData.format,
                    metricData.decimals
                  )}
                </div>
              </div>

              {/* Loading indicator for data processing */}
              {!contextFinancialData && (
                <div className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                  <svg
                    className="w-3 h-3 animate-spin"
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
                  Using demo data
                </div>
              )}

              {/* Data source and period indicator */}
              {contextFinancialData && (
                <div className="text-xs text-muted-foreground mb-2">
                  <span className="font-medium">Data:</span>{" "}
                  {Object.keys(contextFinancialData).length} periods
                  {contextPeriod && (
                    <span className="ml-2">
                      ({contextPeriod.startMonth} - {contextPeriod.endMonth})
                    </span>
                  )}
                </div>
              )}

              {metricData.delta && (
                <div className="kpi-card-trend-section">
                  <span
                    className={`dashboard-text-trend inline-flex items-center gap-1 ${
                      metricData.delta.tone === "negative"
                        ? "text-red-600 dark:text-red-400"
                        : metricData.delta.tone === "neutral"
                        ? "text-muted-foreground"
                        : "text-green-600 dark:text-green-400"
                    }`}
                  >
                    <span className="flex-shrink-0">
                      {metricData.delta.direction === "down" ? "↓" : "↑"}
                      {metricData.delta.value}
                    </span>
                  </span>
                  <span className="dashboard-text-secondary flex-shrink-0">
                    from last period
                  </span>
                </div>
              )}
              <div className="kpi-card-sparkline">
                {renderSparkline(metricData.sparkline)}
              </div>
            </div>

            {/* Metric summary */}
            <div className="mt-3 text-responsive-xs text-muted-foreground border-t border-gray-900 pt-2">
              <div className="font-medium mb-1">Summary:</div>
              <div className="leading-relaxed text-truncate-multiline-3">
                {(() => {
                  const metricType = element.data?.metricType || "revenue";
                  const summaries: { [key: string]: string } = {
                    revenue: `Total revenue for the selected period is ${formatValue(
                      metricData.value,
                      metricData.format,
                      metricData.decimals
                    )}`,
                    gross_profit: `Gross profit margin is ${formatValue(
                      metricData.value,
                      metricData.format,
                      metricData.decimals
                    )} of revenue`,
                    operating_profit: `Operating profit margin is ${formatValue(
                      metricData.value,
                      metricData.format,
                      metricData.decimals
                    )} of revenue`,
                    net_profit: `Net profit margin is ${formatValue(
                      metricData.value,
                      metricData.format,
                      metricData.decimals
                    )} of revenue`,
                    cash: `Cash and cash equivalents total ${formatValue(
                      metricData.value,
                      metricData.format,
                      metricData.decimals
                    )}`,
                    total_assets: `Total company assets are valued at ${formatValue(
                      metricData.value,
                      metricData.format,
                      metricData.decimals
                    )}`,
                    working_capital: `Working capital is ${formatValue(
                      metricData.value,
                      metricData.format,
                      metricData.decimals
                    )}`,
                    debt_to_equity: `Debt to equity ratio is ${formatValue(
                      metricData.value,
                      metricData.format,
                      metricData.decimals
                    )}`,
                    current_ratio: `Current ratio is ${formatValue(
                      metricData.value,
                      metricData.format,
                      metricData.decimals
                    )}`,
                    quick_ratio: `Quick ratio is ${formatValue(
                      metricData.value,
                      metricData.format,
                      metricData.decimals
                    )}`,
                    roi: `Return on investment is ${formatValue(
                      metricData.value,
                      metricData.format,
                      metricData.decimals
                    )}`,
                    roe: `Return on equity is ${formatValue(
                      metricData.value,
                      metricData.format,
                      metricData.decimals
                    )}`,
                    roa: `Return on assets is ${formatValue(
                      metricData.value,
                      metricData.format,
                      metricData.decimals
                    )}`,
                  };
                  return (
                    summaries[metricType] ||
                    `Current ${metricType.replace(
                      /_/g,
                      " "
                    )} value is ${formatValue(
                      metricData.value,
                      metricData.format,
                      metricData.decimals
                    )}`
                  );
                })()}
              </div>
            </div>
          </div>
        );

      case "groupedMetrics":
        // For board view, render only the metrics grid without wrapper
        const groupedMetricsBlock = block as GroupedMetricsBlock;

        // Get financial data from the dashboard context
        const {
          financialData: groupedContextFinancialData,
          selectedPeriod: groupedContextPeriod,
        } = useBoardFinanceContext();

        // Calculate metrics from actual financial data
        const calculateGroupedMetrics = () => {
          if (
            !groupedContextFinancialData ||
            Object.keys(groupedContextFinancialData).length === 0
          ) {
            return [
              {
                id: "revenue",
                label: "Revenue",
                value: "$1.58M",
                trend: "up" as const,
                change: "+12.3%",
                rawValue: 1580000,
                sparkline: [1200000, 1350000, 1420000, 1580000],
              },
              {
                id: "profit",
                label: "Profit Margin",
                value: "27.2%",
                trend: "up" as const,
                change: "+3.3%",
                rawValue: 27.2,
                sparkline: [24.0, 25.5, 26.8, 27.2],
              },
              {
                id: "growth",
                label: "Growth Rate",
                value: "12.3%",
                trend: "up" as const,
                change: "+0.8%",
                rawValue: 12.3,
                sparkline: [11.5, 11.8, 12.1, 12.3],
              },
              {
                id: "roi",
                label: "ROI",
                value: "18.7%",
                trend: "up" as const,
                change: "+2.1%",
                rawValue: 18.7,
                sparkline: [16.6, 17.2, 17.9, 18.7],
              },
            ];
          }

          const metricsToShow = groupedMetricsBlock.metricsToShow || [
            "revenue",
            "profit",
            "growth",
            "roi",
          ];
          const results: Array<{
            id: string;
            label: string;
            value: string;
            trend: "up" | "down" | "neutral";
            change: string;
            rawValue: number;
            sparkline: number[];
          }> = [];

          // Get all available periods and sort them chronologically
          const periods = Object.keys(groupedContextFinancialData).sort(
            (a, b) => {
              try {
                const [aMonth, aYear] = a.split("-");
                const [bMonth, bYear] = b.split("-");

                if (aYear !== bYear) return parseInt(aYear) - parseInt(bYear);

                const monthOrder = {
                  january: 0,
                  february: 1,
                  march: 2,
                  april: 3,
                  may: 4,
                  june: 5,
                  july: 6,
                  august: 7,
                  september: 8,
                  october: 9,
                  november: 10,
                  december: 11,
                };

                return (
                  monthOrder[aMonth.toLowerCase() as keyof typeof monthOrder] -
                  monthOrder[bMonth.toLowerCase() as keyof typeof monthOrder]
                );
              } catch (error) {
                console.warn(
                  "Error sorting periods for grouped metrics:",
                  error
                );
                return 0;
              }
            }
          );

          // Calculate each metric
          metricsToShow.forEach((metricType) => {
            try {
              let totalValue = 0;
              let previousValue = 0;
              const sparklineData: number[] = [];

              // Process each period
              periods.forEach((period, index) => {
                const periodData = groupedContextFinancialData[period];
                if (Array.isArray(periodData)) {
                  let periodValue = 0;

                  // Calculate period value based on metric type
                  periodData.forEach((item) => {
                    try {
                      const accountName = (
                        item.account_name || ""
                      ).toLowerCase();
                      const accountType = (
                        item.account_type || ""
                      ).toLowerCase();
                      const statement = (item.statement || "").toLowerCase();
                      const amount = parseFloat(item.amount || "0") || 0;
                      const balance = parseFloat(item.balance || "0") || 0;

                      switch (metricType) {
                        case "revenue":
                          if (item.account_type === "Income") {
                            periodValue += Math.abs(
                              parseFloat(item.balance || "0") || 0
                            );
                          }
                          break;
                        case "profit":
                          if (item.account_type === "Income") {
                            periodValue += parseFloat(item.balance || "0") || 0;
                          }
                          break;
                        case "gross_profit":
                          if (item.account_type === "Income") {
                            periodValue += Math.abs(
                              parseFloat(item.balance || "0") || 0
                            );
                          }
                          break;
                        case "operating_profit":
                          if (item.account_type === "Income") {
                            periodValue += Math.abs(
                              parseFloat(item.balance || "0") || 0
                            );
                          }
                          break;
                        case "cash":
                          if (item.account_type === "Bank") {
                            periodValue += Math.abs(
                              parseFloat(item.balance || "0") || 0
                            );
                          }
                          break;
                        case "assets":
                          if (item.account_type === "Asset") {
                            periodValue += Math.abs(
                              parseFloat(item.balance || "0") || 0
                            );
                          }
                          break;
                        case "liabilities":
                          if (item.account_type === "Liability") {
                            periodValue += Math.abs(
                              parseFloat(item.balance || "0") || 0
                            );
                          }
                          break;
                        case "equity":
                          if (item.account_type === "Equity") {
                            periodValue += Math.abs(
                              parseFloat(item.balance || "0") || 0
                            );
                          }
                          break;
                        case "working_capital":
                          // Calculate working capital (current assets - current liabilities)
                          if (
                            item.account_type === "Bank" ||
                            item.account_type === "AcctRec" ||
                            item.account_type === "OthCurrAsset"
                          ) {
                            periodValue += Math.abs(
                              parseFloat(item.balance || "0") || 0
                            );
                          } else if (
                            item.account_type === "AcctPay" ||
                            item.account_type === "OthCurrLiab"
                          ) {
                            periodValue -= Math.abs(
                              parseFloat(item.balance || "0") || 0
                            );
                          }
                          break;
                        case "debt_to_equity":
                          // Calculate debt-to-equity ratio
                          if (item.account_type === "Liability") {
                            periodValue += Math.abs(
                              parseFloat(item.balance || "0") || 0
                            );
                          } else if (item.account_type === "Equity") {
                            periodValue =
                              periodValue > 0
                                ? periodValue /
                                  Math.abs(parseFloat(item.balance || "0") || 0)
                                : 0;
                          }
                          break;
                        case "current_ratio":
                          // Calculate current ratio
                          if (
                            item.account_type === "Bank" ||
                            item.account_type === "AcctRec" ||
                            item.account_type === "OthCurrAsset"
                          ) {
                            periodValue += Math.abs(
                              parseFloat(item.balance || "0") || 0
                            );
                          } else if (
                            item.account_type === "AcctPay" ||
                            item.account_type === "OthCurrLiab"
                          ) {
                            periodValue =
                              periodValue > 0
                                ? periodValue /
                                  Math.abs(parseFloat(item.balance || "0") || 0)
                                : 0;
                          }
                          break;
                        case "roi":
                        case "roe":
                        case "roa":
                          // Calculate return metrics
                          if (item.account_type === "Income") {
                            periodValue += parseFloat(item.balance || "0") || 0;
                          } else if (item.account_type === "Asset") {
                            if (metricType === "roi" || metricType === "roa") {
                              periodValue =
                                periodValue > 0
                                  ? (periodValue /
                                      Math.abs(
                                        parseFloat(item.balance || "0") || 0
                                      )) *
                                    100
                                  : 0;
                            }
                          } else if (
                            item.account_type === "Equity" &&
                            metricType === "roe"
                          ) {
                            periodValue =
                              periodValue > 0
                                ? (periodValue /
                                    Math.abs(
                                      parseFloat(item.balance || "0") || 0
                                    )) *
                                  100
                                : 0;
                          }
                          break;
                      }
                    } catch (itemError) {
                      console.warn(
                        "Error processing item for grouped metrics:",
                        itemError,
                        item
                      );
                    }
                  });

                  // Store previous period value for trend calculation
                  if (index === periods.length - 2) {
                    previousValue = periodValue;
                  }

                  totalValue += periodValue;
                  sparklineData.push(periodValue);
                }
              });

              // Calculate trend and change
              const currentValue = sparklineData[sparklineData.length - 1] || 0;
              let trend: "up" | "down" | "neutral" = "neutral";
              let change = "0%";

              if (previousValue > 0) {
                const changePercent =
                  ((currentValue - previousValue) / previousValue) * 100;
                trend = changePercent >= 0 ? "up" : "down";
                change = `${
                  changePercent >= 0 ? "+" : ""
                }${changePercent.toFixed(1)}%`;
              }

              // Format value based on metric type
              let formattedValue = "";
              if (
                [
                  "profit",
                  "gross_profit",
                  "operating_profit",
                  "roi",
                  "roe",
                  "roa",
                  "debt_to_equity",
                  "current_ratio",
                ].includes(metricType)
              ) {
                if (
                  metricType === "debt_to_equity" ||
                  metricType === "current_ratio"
                ) {
                  formattedValue = currentValue.toFixed(2);
                } else {
                  formattedValue = `${currentValue.toFixed(1)}%`;
                }
              } else if (
                metricType === "cash" ||
                metricType === "assets" ||
                metricType === "liabilities" ||
                metricType === "equity" ||
                metricType === "working_capital"
              ) {
                formattedValue = currentValue.toLocaleString(undefined, {
                  style: "currency",
                  currency: "USD",
                  maximumFractionDigits: 0,
                });
              } else {
                // Default to currency for revenue and other metrics
                formattedValue = currentValue.toLocaleString(undefined, {
                  style: "currency",
                  currency: "USD",
                  maximumFractionDigits: 0,
                });
              }

              results.push({
                id: metricType,
                label: metricType
                  .replace(/_/g, " ")
                  .replace(/\b\w/g, (l) => l.toUpperCase()),
                value: formattedValue,
                trend,
                change,
                rawValue: currentValue,
                sparkline: sparklineData,
              });
            } catch (metricError) {
              console.warn(
                `Error calculating metric ${metricType}:`,
                metricError
              );
              // Add fallback metric
              results.push({
                id: metricType,
                label: metricType
                  .replace(/_/g, " ")
                  .replace(/\b\w/g, (l) => l.toUpperCase()),
                value: "N/A",
                trend: "neutral",
                change: "0%",
                rawValue: 0,
                sparkline: [],
              });
            }
          });

          return results;
        };

        const metrics = calculateGroupedMetrics();

        return (
          <div className="w-full h-full p-4 bg-card text-card-foreground rounded-lg border border-border shadow-sm kpi-card-container">
            <div className="kpi-card-header">
              <div
                className="dashboard-text-title"
                title={groupedMetricsBlock.title || "Key Financial Metrics"}
              >
                {groupedMetricsBlock.title || "Key Financial Metrics"}
              </div>

              {/* Metric selector */}
              <select
                value={
                  element.data?.metricsToShow?.join(",") ||
                  "revenue,profit,cash,assets"
                }
                onChange={(e) => {
                  if (onUpdate) {
                    const selectedMetrics = e.target.value.split(",");
                    const updatedElement = {
                      ...element,
                      data: {
                        ...element.data,
                        metricsToShow: selectedMetrics,
                      },
                    };
                    onUpdate(updatedElement);
                  }
                }}
                className="text-xs px-2 py-1 border border-input rounded bg-secondary text-secondary-foreground focus:outline-none focus:ring-1 focus:ring-blue-500 mr-2"
                title="Select metrics to display"
              >
                <option value="revenue,profit,cash,assets">
                  Revenue, Profit, Cash, Assets
                </option>
                <option value="revenue,gross_profit,operating_profit,net_profit">
                  Profit Margins
                </option>
                <option value="cash,current_assets,fixed_assets,equity">
                  Balance Sheet
                </option>
                <option value="debt_to_equity,current_ratio,quick_ratio,working_capital">
                  Financial Ratios
                </option>
                <option value="roi,roe,roa,profit">Performance Metrics</option>
                <option value="revenue,profit,growth,roi">
                  Growth & Returns
                </option>
              </select>

              {/* Help text for metric presets */}
              <div className="text-xs text-muted-foreground mt-1 mb-3">
                <span className="font-medium">Presets:</span> Choose from
                predefined metric combinations or customize individual metrics
                below
              </div>

              {/* Custom metric selector */}
              <div className="mb-3">
                <div className="text-xs font-medium text-foreground mb-2">
                  Custom Metrics:
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {[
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
                  ].map((metric) => (
                    <label
                      key={metric}
                      className="flex items-center space-x-2 text-xs"
                    >
                      <input
                        type="checkbox"
                        checked={
                          element.data?.metricsToShow?.includes(metric) || false
                        }
                        onChange={(e) => {
                          if (onUpdate) {
                            const currentMetrics = element.data
                              ?.metricsToShow || [
                              "revenue",
                              "profit",
                              "cash",
                              "assets",
                            ];
                            let newMetrics;
                            if (e.target.checked) {
                              newMetrics = [...currentMetrics, metric];
                            } else {
                              newMetrics = currentMetrics.filter(
                                (m: string) => m !== metric
                              );
                            }
                            // Ensure we have at least 2 metrics
                            if (newMetrics.length >= 2) {
                              const updatedElement = {
                                ...element,
                                data: {
                                  ...element.data,
                                  metricsToShow: newMetrics,
                                },
                              };
                              onUpdate(updatedElement);
                            }
                          }
                        }}
                        className="w-3 h-3 text-blue-600 dark:text-blue-400 border-border rounded focus:ring-blue-500"
                      />
                      <span className="text-muted-foreground capitalize">
                        {metric.replace(/_/g, " ")}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Refresh button */}
              <button
                onClick={() => {
                  if (onUpdate) {
                    onUpdate({ ...element });
                  }
                }}
                className="text-xs text-muted-foreground hover:text-blue-600 dark:text-blue-400 transition-colors"
                title="Refresh metrics data"
              >
                <svg
                  className="w-3 h-3"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
              </button>
            </div>

            {/* Data source indicator */}
            {/* {groupedContextFinancialData && (
              <div className="text-xs text-muted-foreground mb-3">
                <span className="font-medium">Data:</span>{" "}
                {Object.keys(groupedContextFinancialData).length} periods
                {groupedContextPeriod && (
                  <span className="ml-2">
                    ({groupedContextPeriod.startMonth} -{" "}
                    {groupedContextPeriod.endMonth})
                  </span>
                )}
              </div>
            )} */}

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 gap-3">
              {metrics.map((metric, index) => (
                <div
                  key={metric.id}
                  className="text-center p-3 bg-card rounded-lg border border-border hover:border-blue-300 transition-colors"
                >
                  <div className="text-responsive-lg font-semibold text-foreground mb-1 break-words">
                    {metric.value}
                  </div>
                  <div
                    className="text-responsive-xs text-muted-foreground mb-2 capitalize truncate"
                    title={metric.label}
                  >
                    {metric.label}
                  </div>

                  {/* Trend indicator */}
                  <div className="flex items-center justify-center gap-1 text-responsive-xs">
                    <span
                      className={`dashboard-text-trend inline-flex items-center gap-1 ${
                        metric.trend === "up"
                          ? "text-green-600 dark:text-green-400"
                          : metric.trend === "down"
                          ? "text-red-600 dark:text-red-400"
                          : "text-muted-foreground"
                      }`}
                    >
                      <span className="flex-shrink-0">
                        {metric.trend === "up"
                          ? "↑"
                          : metric.trend === "down"
                          ? "↓"
                          : "→"}
                        {metric.change}
                      </span>
                    </span>
                  </div>

                  {/* Mini sparkline */}
                  {metric.sparkline && metric.sparkline.length > 1 && (
                    <div className="mt-2 h-6">
                      <svg
                        className="w-full h-full"
                        preserveAspectRatio="none"
                        aria-hidden
                      >
                        <path
                          d={metric.sparkline
                            .map((value: number, i: number) => {
                              const x =
                                (i / (metric.sparkline.length - 1)) * 100;
                              const y =
                                20 -
                                ((value - Math.min(...metric.sparkline)) /
                                  (Math.max(...metric.sparkline) -
                                    Math.min(...metric.sparkline) || 1)) *
                                  16;
                              return `${i === 0 ? "M" : "L"}${x},${y}`;
                            })
                            .join(" ")}
                          className="stroke-blue-500"
                          strokeWidth={1}
                          fill="none"
                        />
                      </svg>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Summary */}
            <div className="mt-4 text-responsive-xs text-muted-foreground border-t border-gray-100 pt-3">
              <div className="font-medium mb-1">Summary:</div>
              <div className="leading-relaxed text-truncate-multiline-3">
                {`Displaying ${metrics.length} key financial metrics across ${
                  groupedContextFinancialData
                    ? Object.keys(groupedContextFinancialData).length
                    : 0
                } periods. `}
                {metrics.some((m) => m.trend === "up") &&
                  "Most metrics show positive trends. "}
                {metrics.some((m) => m.trend === "down") &&
                  "Some metrics indicate areas for attention. "}
                {`Last updated: ${new Date().toLocaleDateString()}`}
              </div>
            </div>
          </div>
        );

      case "monthlyPerformance":
        return (
          <DashboardMonthlyPerformance
            title={"Monthly Performance"}
            description={
              "Monthly breakdown of revenue, net income, and profitability metrics"
            }
          />
        );

      case "quarterlyTable":
        return (
          <DashboardQuarterlyTable
            title={"Quarterly Financial Summary"}
            description={
              "Quarterly performance metrics across the selected time period"
            }
            tableConfig={{
              showSummary: true,
              showGrowth: true,
              showTrends: true,
            }}
          />
        );

      case "incomeStatement":
        // For board view, render the dashboard income statement component
        const incomeStatementBlock = block as IncomeStatementBlock;
        return (
          <DashboardIncomeStatement
            title={incomeStatementBlock.title || "Income Statement"}
            description={
              incomeStatementBlock.description ||
              "Revenue and expense breakdown across the selected time period"
            }
          />
        );

      case "balanceSheet":
        // For board view, render the dashboard balance sheet component
        const balanceSheetBlock = block as BalanceSheetBlock;
        return (
          <DashboardBalanceSheet
            title={balanceSheetBlock.title || "Balance Sheet"}
            description={
              balanceSheetBlock.description ||
              "Assets, liabilities and equity breakdown across the selected time period"
            }
          />
        );

      case "cashFlow":
        // For board view, render the dashboard cash flow component
        const cashFlowBlock = block as CashFlowBlock;
        return (
          <DashboardCashFlow
            title={cashFlowBlock.title || "Cash Flow Statement"}
            description={
              cashFlowBlock.description ||
              "Operating, investing, and financing activities across the selected time period"
            }
          />
        );

      case "revenueChart":
        // For board view, render the revenue chart in standalone mode
        const revenueChartBlock = {
          ...(block as RevenueChartBlock),
          title:
            element.title ||
            (block as RevenueChartBlock).title ||
            "Revenue Chart",
          description:
            element.description ||
            (block as RevenueChartBlock).description ||
            "Revenue growth trends across the selected time period",
          chartConfig:
            element.data?.chartConfig ||
            (block as RevenueChartBlock).chartConfig ||
            {},
        } as RevenueChartBlock;
        return (
          <RevenueChartBlockComponent
            mode="standalone"
            financialData={financialData}
            title={revenueChartBlock.title}
            description={revenueChartBlock.description}
            chartConfig={revenueChartBlock.chartConfig}
            loggedIn={true}
            isEditSidebarOpen={isEditSidebarOpen}
            onEditSidebarChange={onEditSidebarChange}
            block={revenueChartBlock}
            onUpdate={(updatedBlock) => {
              if (onUpdate) {
                const updatedElement = {
                  ...element,
                  title: updatedBlock.title,
                  description: updatedBlock.description,
                  data: {
                    ...element.data,
                    chartConfig: updatedBlock.chartConfig,
                  },
                };
                onUpdate(updatedElement);
              }
            }}
            permissions={{
              canEdit: true,
              canView: true,
              canDelete: true,
              canShare: true,
              canDownload: true,
              canManageSettings: true,
            }}
          />
        );

      case "cogsChart":
        // For board view, render the COGS chart in standalone mode
        const cogsChartBlock = {
          ...(block as COGSChartBlock),
          title:
            element.title || (block as COGSChartBlock).title || "COGS Chart",
          description:
            element.description ||
            (block as COGSChartBlock).description ||
            "Cost of goods sold trends and analysis across the selected time period",
          chartConfig:
            element.data?.chartConfig ||
            (block as COGSChartBlock).chartConfig ||
            {},
        } as COGSChartBlock;
        return (
          <COGSChartBlockComponent
            mode="standalone"
            financialData={financialData}
            title={cogsChartBlock.title}
            description={cogsChartBlock.description}
            chartConfig={cogsChartBlock.chartConfig}
            loggedIn={true}
            isEditSidebarOpen={isEditSidebarOpen}
            onEditSidebarChange={onEditSidebarChange}
            block={cogsChartBlock}
            onUpdate={(updatedBlock) => {
              if (onUpdate) {
                const updatedElement = {
                  ...element,
                  title: updatedBlock.title,
                  description: updatedBlock.description,
                  data: {
                    ...element.data,
                    chartConfig: updatedBlock.chartConfig,
                  },
                };
                onUpdate(updatedElement);
              }
            }}
            permissions={{
              canEdit: true,
              canView: true,
              canDelete: true,
              canShare: true,
              canDownload: true,
              canManageSettings: true,
            }}
          />
        );

      case "expensesChart":
        // For board view, render the expenses chart in standalone mode
        const expensesChartBlock = {
          ...(block as ExpensesChartBlock),
          title:
            element.title ||
            (block as ExpensesChartBlock).title ||
            "Expenses Chart",
          description:
            element.description ||
            (block as ExpensesChartBlock).description ||
            "Operating expenses trends and analysis across the selected time period",
          chartConfig:
            element.data?.chartConfig ||
            (block as ExpensesChartBlock).chartConfig ||
            {},
        } as ExpensesChartBlock;
        return (
          <ExpensesChartBlockComponent
            mode="standalone"
            financialData={financialData}
            title={expensesChartBlock.title}
            description={expensesChartBlock.description}
            chartConfig={expensesChartBlock.chartConfig}
            loggedIn={true}
            isEditSidebarOpen={isEditSidebarOpen}
            onEditSidebarChange={onEditSidebarChange}
            block={expensesChartBlock}
            onUpdate={(updatedBlock) => {
              if (onUpdate) {
                const updatedElement = {
                  ...element,
                  title: updatedBlock.title,
                  description: updatedBlock.description,
                  data: {
                    ...element.data,
                    chartConfig: updatedBlock.chartConfig,
                  },
                };
                onUpdate(updatedElement);
              }
            }}
            permissions={{
              canEdit: true,
              canView: true,
              canDelete: true,
              canShare: true,
              canDownload: true,
              canManageSettings: true,
            }}
          />
        );

      case "glAccountChart":
        const glAccountChartBlock = block as any;
        return (
          <DashboardGLAccountChart
            block={glAccountChartBlock}
            title={glAccountChartBlock.title || "GL Account Chart"}
            description={glAccountChartBlock.description}
            chartConfig={glAccountChartBlock.chartConfig}
          />
        );

      case "revenueAnalysis": {
        // Prefer fields saved on the element; fall back to element.data
        const getField = (key: string) =>
          (element as any)[key] ?? (element as any).data?.[key];
        const title = (element as any).title || "Revenue Analysis";
        const description = (element as any).description;
        const chartTitle = getField("chartTitle") || "Last 6 months vs Budget";
        const listTitle =
          getField("listTitle") || "Revenue Mix - Top 10 Accounts";
        const monthsToShow = Number(getField("monthsToShow")) || 6;
        const maxListItems = Number(getField("maxListItems")) || 10;
        const listViewMode = getField("listViewMode");
        const chartViewMode = getField("chartViewMode");
        const layoutOrientation = getField("layoutOrientation") || "horizontal";
        const chartType = getField("chartType") || "bar";
        const comparisonPeriodKey = getField("comparisonPeriodKey") || null;

        return (
          <DashboardRevenueAnalysis
            block={element as any}
            title={title}
            description={description}
            config={{
              chartTitle,
              listTitle,
              maxListItems,
              monthsToShow,
              listViewMode,
              chartViewMode,
              layoutOrientation,
              chartType,
              comparisonPeriodKey,
            }}
            onUpdate={onUpdate}
          />
        );
      }

      case "topRevenueAccounts": {
        const months = [
          "january",
          "february",
          "march",
          "april",
          "may",
          "june",
          "july",
          "august",
          "september",
          "october",
          "november",
          "december",
        ];
        const toDate = (key: string) => {
          const [m, y] = key.split("-");
          return new Date(parseInt(y), months.indexOf(m.toLowerCase()));
        };
        // Calculate periodKeys from rawFinancialData (all periods, not filtered)
        const aggregationMode = (element as any).aggregationMode || "month";
        const availablePeriodKeys = React.useMemo(() => {
          const dataToUse = rawFinancialData || financialData;
          if (!dataToUse) return [] as string[];
          const monthlyKeys = Object.keys(dataToUse)
            .filter((k) => /-\d{4}$/.test(k))
            .sort((a, b) => toDate(a).getTime() - toDate(b).getTime())
            .reverse();
          return getAggregatedPeriodKeys(monthlyKeys, aggregationMode);
        }, [rawFinancialData, financialData, aggregationMode]);

        // Aggregate financial data based on aggregation mode
        const aggregatedFinancialData = React.useMemo(() => {
          const dataToUse = rawFinancialData || financialData;
          if (aggregationMode === "month") return dataToUse;
          return aggregateFinancialData(dataToUse, aggregationMode);
        }, [rawFinancialData, financialData, aggregationMode]);

        // Get original period and convert to aggregated format
        const originalPeriod =
          (element as any).periodKey ||
          availablePeriodKeys[availablePeriodKeys.length - 1];
        const currentPeriod = React.useMemo(() => {
          // Get base monthly keys for conversion
          const dataToUse = rawFinancialData || financialData;
          if (!dataToUse)
            return availablePeriodKeys[availablePeriodKeys.length - 1];
          const monthlyKeys = Object.keys(dataToUse)
            .filter((k) => /-\d{4}$/.test(k))
            .sort((a, b) => toDate(a).getTime() - toDate(b).getTime());
          const basePeriod =
            (element as any).periodKey || monthlyKeys[monthlyKeys.length - 1];
          return (
            convertPeriodToAggregatedFormat(basePeriod, aggregationMode) ||
            availablePeriodKeys[availablePeriodKeys.length - 1]
          );
        }, [
          (element as any).periodKey,
          rawFinancialData,
          financialData,
          aggregationMode,
          availablePeriodKeys,
        ]);

        const comparisonPeriod = React.useMemo(() => {
          if (!(element as any).comparisonPeriodKey) return null;
          return convertPeriodToAggregatedFormat(
            (element as any).comparisonPeriodKey,
            aggregationMode
          );
        }, [(element as any).comparisonPeriodKey, aggregationMode]);

        const listMode = (element as any).listMode || "top";
        const displayDirection =
          (element as any).displayDirection ||
          (listMode === "bottom" ? "bottom" : "top");
        const sortBy = (element as any).sortBy || "value";
        const dimensionType = (element as any).dimensionType || "accounts";
        const rawMaxItems = (element as any).maxItems;
        const maxItems = rawMaxItems ?? 10;
        const showAll = rawMaxItems == null;
        const accountClassification = (element as any).accountClassification;

        // Filter financial data by account classification if specified
        const filteredFinancialData = React.useMemo(() => {
          if (!accountClassification || !aggregatedFinancialData) {
            return aggregatedFinancialData;
          }

          // Get classification codes for the selected classification
          const classificationOptions =
            getAccountClassificationOptions("topRevenueAccounts");
          const selectedOption = classificationOptions.find(
            (opt) => opt.value === accountClassification
          );
          if (!selectedOption) return aggregatedFinancialData;

          // Filter entries by classification codes
          const filtered: Record<string, any[]> = {};
          Object.keys(aggregatedFinancialData).forEach((periodKey) => {
            const periodEntries = aggregatedFinancialData[periodKey] || [];
            const filteredEntries = periodEntries.filter((entry) => {
              const classCode = classifyAccountEntry(entry);
              return classCode && selectedOption.codes.includes(classCode);
            });
            if (filteredEntries.length > 0) {
              filtered[periodKey] = filteredEntries;
            }
          });

          return filtered;
        }, [aggregatedFinancialData, accountClassification]);

        const mix = React.useMemo(() => {
          if (!currentPeriod || !filteredFinancialData) return [] as any[];
          return processRevenueMix(
            { periodData: filteredFinancialData as any, currentPeriod },
            undefined, // No maxItems here, we want all for sorting
            dimensionType as any
          );
        }, [filteredFinancialData, currentPeriod, dimensionType]);

        // Build delta map if comparison requested
        const deltaMap = React.useMemo(() => {
          if (!comparisonPeriod || !filteredFinancialData)
            return new Map<string, number>();
          const cmp = processRevenueMix(
            {
              periodData: filteredFinancialData as any,
              currentPeriod: comparisonPeriod,
            },
            undefined, // No maxItems here
            dimensionType as any
          );
          const map = new Map<string, number>();
          cmp.forEach((i) => {
            map.set(i.accountName || i.name, i.value);
          });
          return map;
        }, [comparisonPeriod, filteredFinancialData, dimensionType]);

        const mixMap = new Map<string, number>();
        mix.forEach((i) => mixMap.set(i.accountName || i.name, i.value));
        const fieldMap: Record<string, string[]> = {
          accounts: ["account_name", "name"],
          subsidiaries: ["subsidiary_name"],
          locations: ["location_name"],
          departments: ["department_name"],
          classes: ["class_name"],
        };
        const fields = fieldMap[dimensionType] || fieldMap.accounts;
        const pickName = (e: any) => {
          for (const f of fields) {
            const v = e?.[f];
            if (typeof v === "string" && v.trim()) return v;
          }
          return undefined;
        };

        // Get all unique dimension values from ALL periods (not just current period)
        // Use aggregatedFinancialData (before classification filtering) to ensure we get ALL eligible elements
        // Then classification filtering will be applied through mixMap values
        // This ensures eligible elements are always visible even with zero monetary value
        const allDimensionValues = new Set<string>();
        Object.values(aggregatedFinancialData || {}).forEach(
          (periodData: any[]) => {
            if (Array.isArray(periodData)) {
              periodData.forEach((entry: any) => {
                const name = pickName(entry);
                if (name) allDimensionValues.add(name);
              });
            }
          }
        );
        const allNames = Array.from(allDimensionValues);
        let merged = allNames.map((name) => ({
          id: name,
          name,
          value: mixMap.get(name) || 0,
        }));

        // Sort based on sortBy setting
        if (sortBy === "value") {
          merged = merged.sort((a, b) => b.value - a.value); // Descending by value
        } else if (sortBy === "alphabetical") {
          merged = merged.sort((a, b) => a.name.localeCompare(b.name)); // Alphabetical
        }

        // Apply direction (top or bottom) and limit
        if (displayDirection === "bottom") {
          merged = merged.reverse(); // Reverse to get bottom items
        }

        // Apply maxItems limit (only if not showing all)
        const items = rawMaxItems == null ? merged : merged.slice(0, maxItems);

        // Build adornment for comparison deltas
        const adornment = React.useCallback(
          (row: { id: string; name: string; value: number }) => {
            if (!comparisonPeriod) return null;
            const prev = deltaMap.get(row.name) || 0;
            const delta = row.value - prev;
            if (!isFinite(delta)) return null;
            const sign = delta === 0 ? "" : delta > 0 ? "+" : "";
            const format = new Intl.NumberFormat("en-US", {
              style: "currency",
              currency: "USD",
              maximumFractionDigits: 0,
            });
            const cls =
              delta > 0
                ? "text-emerald-600"
                : delta < 0
                ? "text-rose-600"
                : "text-gray-500";
            return (
              <span className={cls} style={{ marginLeft: 6 }}>
                {sign}
                {format.format(Math.abs(delta))}
              </span>
            );
          },
          [comparisonPeriod, deltaMap]
        );

        React.useEffect(() => {
          if (openTopAccountsEditId === element.id) {
            const drawerId = `top-accounts-${element.id}`;
            const node = (
              <DashboardTopAccountsEditDrawer
                isOpen={true}
                blockType="topRevenueAccounts"
                periodKeys={availablePeriodKeys}
                onClose={() => {
                  drawerPortal.closeDrawer(drawerId);
                  setOpenTopAccountsEditId(null);
                }}
                value={{
                  periodKey: currentPeriod,
                  comparisonEnabled: !!(element as any).comparisonPeriodKey,
                  comparisonPeriodKey:
                    (element as any).comparisonPeriodKey || null,
                  listMode, // For backward compatibility
                  dimensionType,
                  chartTitle: (element as any).chartTitle,
                  aggregationMode: (element as any).aggregationMode || "month",
                  breakdownColor: (element as any).breakdownColor,
                  accountClassification: (element as any).accountClassification,
                  classificationColor: (element as any).classificationColor,
                  sortBy: (element as any).sortBy || "value",
                  displayDirection:
                    (element as any).displayDirection || listMode || "top",
                  maxItems: (element as any).maxItems || 10,
                }}
                onApply={(next) => {
                  const updated = {
                    ...(element as any),
                    periodKey: next.periodKey ?? currentPeriod,
                    comparisonPeriodKey: next.comparisonPeriodKey || null,
                    listMode:
                      next.displayDirection ||
                      next.listMode ||
                      listMode ||
                      "top", // Keep for backward compatibility
                    dimensionType:
                      next.dimensionType ?? dimensionType ?? "accounts",
                    chartTitle: next.chartTitle,
                    aggregationMode: next.aggregationMode || "month",
                    breakdownColor: next.breakdownColor,
                    accountClassification: next.accountClassification,
                    classificationColor: next.classificationColor,
                    sortBy: next.sortBy || "value",
                    displayDirection:
                      next.displayDirection || next.listMode || "top",
                    maxItems: next.maxItems || 10,
                  } as any;
                  onUpdate ? onUpdate(updated) : mockOnUpdate(updated);
                }}
              />
            );
            drawerPortal.openDrawer(drawerId, node);
          }
        }, [
          openTopAccountsEditId,
          element.id,
          currentPeriod,
          listMode,
          dimensionType,
          drawerPortal,
          availablePeriodKeys,
        ]);

        const displayTitle =
          (element as any).chartTitle ||
          (element as any).title ||
          "Top 10 Revenue Accounts";
        // Always use Breakdown by color for bars
        const customColor = (element as any).breakdownColor;
        return (
          <TopRevenueAccounts
            title={displayTitle}
            items={items}
            valueAdornment={adornment}
            customColor={customColor}
            maxItems={showAll ? items.length : undefined}
            className={
              showAll ? "max-h-72 overflow-auto" : "max-h-96 overflow-auto"
            }
          />
        );
      }

      case "topExpenseAccounts": {
        const months = [
          "january",
          "february",
          "march",
          "april",
          "may",
          "june",
          "july",
          "august",
          "september",
          "october",
          "november",
          "december",
        ];
        const toDate = (key: string) => {
          const [m, y] = key.split("-");
          return new Date(parseInt(y), months.indexOf(m.toLowerCase()));
        };
        // Calculate periodKeys from rawFinancialData (all periods, not filtered)
        const aggregationMode = (element as any).aggregationMode || "month";
        const availablePeriodKeys = React.useMemo(() => {
          const dataToUse = rawFinancialData || financialData;
          if (!dataToUse) return [] as string[];
          const monthlyKeys = Object.keys(dataToUse)
            .filter((k) => /-\d{4}$/.test(k))
            .sort((a, b) => toDate(a).getTime() - toDate(b).getTime())
            .reverse();
          return getAggregatedPeriodKeys(monthlyKeys, aggregationMode);
        }, [rawFinancialData, financialData, aggregationMode]);

        // Aggregate financial data based on aggregation mode
        const aggregatedFinancialData = React.useMemo(() => {
          const dataToUse = rawFinancialData || financialData;
          if (aggregationMode === "month") return dataToUse;
          return aggregateFinancialData(dataToUse, aggregationMode);
        }, [rawFinancialData, financialData, aggregationMode]);

        // Get original period and convert to aggregated format
        const currentPeriod = React.useMemo(() => {
          // Get base monthly keys for conversion
          const dataToUse = rawFinancialData || financialData;
          if (!dataToUse)
            return availablePeriodKeys[availablePeriodKeys.length - 1];
          const monthlyKeys = Object.keys(dataToUse)
            .filter((k) => /-\d{4}$/.test(k))
            .sort((a, b) => toDate(a).getTime() - toDate(b).getTime());
          const basePeriod =
            (element as any).periodKey || monthlyKeys[monthlyKeys.length - 1];
          return (
            convertPeriodToAggregatedFormat(basePeriod, aggregationMode) ||
            availablePeriodKeys[availablePeriodKeys.length - 1]
          );
        }, [
          (element as any).periodKey,
          rawFinancialData,
          financialData,
          aggregationMode,
          availablePeriodKeys,
        ]);

        const comparisonPeriod = React.useMemo(() => {
          if (!(element as any).comparisonPeriodKey) return null;
          return convertPeriodToAggregatedFormat(
            (element as any).comparisonPeriodKey,
            aggregationMode
          );
        }, [(element as any).comparisonPeriodKey, aggregationMode]);

        const listMode = (element as any).listMode || "top";
        const displayDirection =
          (element as any).displayDirection ||
          (listMode === "bottom" ? "bottom" : "top");
        const sortBy = (element as any).sortBy || "value";
        const dimensionType = (element as any).dimensionType || "accounts";
        const rawMaxItems = (element as any).maxItems;
        const maxItems = rawMaxItems ?? 10;
        const showAll = rawMaxItems == null;
        const accountClassification = (element as any).accountClassification;

        // Filter financial data by account classification if specified
        const filteredFinancialData = React.useMemo(() => {
          if (!accountClassification || !aggregatedFinancialData) {
            return aggregatedFinancialData;
          }

          // Get classification codes for the selected classification
          const classificationOptions =
            getAccountClassificationOptions("topExpenseAccounts");
          const selectedOption = classificationOptions.find(
            (opt) => opt.value === accountClassification
          );
          if (!selectedOption) return aggregatedFinancialData;

          // Filter entries by classification codes
          const filtered: Record<string, any[]> = {};
          Object.keys(aggregatedFinancialData).forEach((periodKey) => {
            const periodEntries = aggregatedFinancialData[periodKey] || [];
            const filteredEntries = periodEntries.filter((entry) => {
              const classCode = classifyAccountEntry(entry);
              return classCode && selectedOption.codes.includes(classCode);
            });
            if (filteredEntries.length > 0) {
              filtered[periodKey] = filteredEntries;
            }
          });

          return filtered;
        }, [aggregatedFinancialData, accountClassification]);

        const mix = React.useMemo(() => {
          if (!currentPeriod || !filteredFinancialData) return [] as any[];
          return processExpenseMix(
            { periodData: filteredFinancialData as any, currentPeriod },
            undefined, // No maxItems here, we want all for sorting
            dimensionType as any
          );
        }, [filteredFinancialData, currentPeriod, dimensionType]);

        // Build delta map if comparison requested
        const deltaMap = React.useMemo(() => {
          if (!comparisonPeriod || !filteredFinancialData)
            return new Map<string, number>();
          const cmp = processExpenseMix(
            {
              periodData: filteredFinancialData as any,
              currentPeriod: comparisonPeriod,
            },
            undefined, // No maxItems here
            dimensionType as any
          );
          const map = new Map<string, number>();
          cmp.forEach((i) => {
            map.set(i.accountName || i.name, i.value);
          });
          return map;
        }, [comparisonPeriod, filteredFinancialData, dimensionType]);

        const mixMap = new Map<string, number>();
        mix.forEach((i) => mixMap.set(i.accountName || i.name, i.value));
        const fieldMap: Record<string, string[]> = {
          accounts: ["account_name", "name"],
          subsidiaries: ["subsidiary_name"],
          locations: ["location_name"],
          departments: ["department_name"],
          classes: ["class_name"],
        };
        const fields = fieldMap[dimensionType] || fieldMap.accounts;
        const pickName = (e: any) => {
          for (const f of fields) {
            const v = e?.[f];
            if (typeof v === "string" && v.trim()) return v;
          }
          return undefined;
        };

        // Get all unique dimension values from ALL periods (not just current period)
        // Use aggregatedFinancialData (before classification filtering) to ensure we get ALL eligible elements
        // Then classification filtering will be applied through mixMap values
        // This ensures eligible elements are always visible even with zero monetary value
        const allDimensionValues = new Set<string>();
        Object.values(aggregatedFinancialData || {}).forEach(
          (periodData: any[]) => {
            if (Array.isArray(periodData)) {
              periodData.forEach((entry: any) => {
                const name = pickName(entry);
                if (name) allDimensionValues.add(name);
              });
            }
          }
        );
        const allNames = Array.from(allDimensionValues);
        let merged = allNames.map((name) => ({
          id: name,
          name,
          value: mixMap.get(name) || 0,
        }));

        // Sort based on sortBy setting
        if (sortBy === "value") {
          merged = merged.sort((a, b) => b.value - a.value); // Descending by value
        } else if (sortBy === "alphabetical") {
          merged = merged.sort((a, b) => a.name.localeCompare(b.name)); // Alphabetical
        }

        // Apply direction (top or bottom) and limit
        if (displayDirection === "bottom") {
          merged = merged.reverse(); // Reverse to get bottom items
        }

        // Apply maxItems limit (only if not showing all)
        const items = rawMaxItems == null ? merged : merged.slice(0, maxItems);

        // Build adornment for comparison deltas
        const adornment = React.useCallback(
          (row: { id: string; name: string; value: number }) => {
            if (!comparisonPeriod) return null;
            const prev = deltaMap.get(row.name) || 0;
            const delta = row.value - prev;
            if (!isFinite(delta)) return null;
            const sign = delta === 0 ? "" : delta > 0 ? "+" : "";
            const format = new Intl.NumberFormat("en-US", {
              style: "currency",
              currency: "USD",
              maximumFractionDigits: 0,
            });
            const cls =
              delta > 0
                ? "text-emerald-600"
                : delta < 0
                ? "text-rose-600"
                : "text-gray-500";
            return (
              <span className={cls} style={{ marginLeft: 6 }}>
                {sign}
                {format.format(Math.abs(delta))}
              </span>
            );
          },
          [comparisonPeriod, deltaMap]
        );

        React.useEffect(() => {
          if (openTopAccountsEditId === element.id) {
            const drawerId = `top-accounts-${element.id}`;
            const node = (
              <DashboardTopAccountsEditDrawer
                isOpen={true}
                blockType="topExpenseAccounts"
                periodKeys={availablePeriodKeys}
                onClose={() => {
                  drawerPortal.closeDrawer(drawerId);
                  setOpenTopAccountsEditId(null);
                }}
                value={{
                  periodKey: currentPeriod,
                  comparisonEnabled: !!(element as any).comparisonPeriodKey,
                  comparisonPeriodKey:
                    (element as any).comparisonPeriodKey || null,
                  listMode, // For backward compatibility
                  dimensionType,
                  chartTitle: (element as any).chartTitle,
                  aggregationMode: (element as any).aggregationMode || "month",
                  breakdownColor: (element as any).breakdownColor,
                  accountClassification: (element as any).accountClassification,
                  classificationColor: (element as any).classificationColor,
                  sortBy: (element as any).sortBy || "value",
                  displayDirection:
                    (element as any).displayDirection || listMode || "top",
                  maxItems: (element as any).maxItems || 10,
                }}
                onApply={(next) => {
                  const updated = {
                    ...(element as any),
                    periodKey: next.periodKey ?? currentPeriod,
                    comparisonPeriodKey: next.comparisonPeriodKey || null,
                    listMode:
                      next.displayDirection ||
                      next.listMode ||
                      listMode ||
                      "top", // Keep for backward compatibility
                    dimensionType:
                      next.dimensionType ?? dimensionType ?? "accounts",
                    chartTitle: next.chartTitle,
                    aggregationMode: next.aggregationMode || "month",
                    breakdownColor: next.breakdownColor,
                    accountClassification: next.accountClassification,
                    classificationColor: next.classificationColor,
                    sortBy: next.sortBy || "value",
                    displayDirection:
                      next.displayDirection || next.listMode || "top",
                    maxItems: next.maxItems || 10,
                  } as any;
                  onUpdate ? onUpdate(updated) : mockOnUpdate(updated);
                }}
              />
            );
            drawerPortal.openDrawer(drawerId, node);
          }
        }, [
          openTopAccountsEditId,
          element.id,
          currentPeriod,
          listMode,
          dimensionType,
          drawerPortal,
          availablePeriodKeys,
        ]);

        const displayTitle =
          (element as any).chartTitle ||
          (element as any).title ||
          "Top 10 Expense Accounts";
        // Always use Breakdown by color for bars
        const customColor = (element as any).breakdownColor;
        return (
          <TopExpenseAccounts
            title={displayTitle}
            items={items}
            valueAdornment={adornment}
            customColor={customColor}
            maxItems={showAll ? items.length : undefined}
            className={
              showAll ? "max-h-72 overflow-auto" : "max-h-96 overflow-auto"
            }
          />
        );
      }

      case "glAccountComparison":
        // For board view, render the dashboard GL account comparison component
        const glComparisonBlock = block as GLAccountComparisonBlock;
        return (
          <DashboardGLAccountComparison
            title={glComparisonBlock.title || "GL Account Comparison"}
            description={
              "General Ledger account balances and changes across the selected time period"
            }
            comparisonConfig={{
              showSummary: true,
              showGrowth: true,
              showTrends: true,
              accountsToShow:
                glComparisonBlock.accounts?.map((acc) => acc.label) || [],
              comparisonType: "balance",
            }}
          />
        );

      case "kpiProfitabilityChart":
        const kpiProfitabilityChartBlock = block as KPIProfitabilityChartBlock;
        return (
          <DashboardKPIProfitabilityChart
            block={kpiProfitabilityChartBlock}
            title={kpiProfitabilityChartBlock.title || "Profitability KPIs"}
            description={kpiProfitabilityChartBlock.description}
            chartConfig={kpiProfitabilityChartBlock.chartConfig}
          />
        );

      case "kpiProfitabilityTable":
        // For board view, render the dashboard KPI profitability table component
        const kpiProfitabilityTableBlock = block as KPIProfitabilityTableBlock;
        return (
          <DashboardKPIProfitabilityTable
            title={
              kpiProfitabilityTableBlock.title || "Profitability KPIs Table"
            }
            description={
              kpiProfitabilityTableBlock.description ||
              "Profitability indicators across the selected time period"
            }
            tableConfig={{
              showSummary: true,
              showGrowth: true,
              showTrends: true,
              kpisToShow: [
                "grossProfitMargin",
                "netProfitMargin",
                "operatingMargin",
              ],
            }}
          />
        );

      case "kpiLiquidityChart":
        const kpiLiquidityChartBlock = block as KPILiquidityChartBlock;
        return (
          <DashboardKPILiquidityChart
            block={kpiLiquidityChartBlock}
            title={kpiLiquidityChartBlock.title || "Liquidity KPIs"}
            description={kpiLiquidityChartBlock.description}
            chartConfig={kpiLiquidityChartBlock.chartConfig}
          />
        );

      case "kpiLiquidityTable":
        // For board view, render the dashboard KPI liquidity table component
        const kpiLiquidityTableBlock = block as KPILiquidityTableBlock;
        return (
          <DashboardKPILiquidityTable
            title={kpiLiquidityTableBlock.title || "Liquidity KPIs Table"}
            description={
              kpiLiquidityTableBlock.description ||
              "Liquidity indicators across the selected time period"
            }
            tableConfig={{
              showSummary: true,
              showGrowth: true,
              showTrends: true,
              kpisToShow: ["currentRatio", "quickRatio", "workingCapital"],
            }}
          />
        );

      case "kpiEfficiencyChart":
        const kpiEfficiencyChartBlock = block as any;
        return (
          <DashboardKPIEfficiencyChart
            block={kpiEfficiencyChartBlock}
            title={kpiEfficiencyChartBlock.title || "Efficiency KPIs"}
            description={kpiEfficiencyChartBlock.description}
            chartConfig={kpiEfficiencyChartBlock.chartConfig}
          />
        );

      case "kpiEfficiencyTable":
        // For board view, render the dashboard KPI efficiency table component
        const kpiEfficiencyTableBlock = block as KPIEfficiencyTableBlock;
        return (
          <DashboardKPIEfficiencyTable
            title={kpiEfficiencyTableBlock.title || "Efficiency KPIs Table"}
            description={
              kpiEfficiencyTableBlock.description ||
              "Efficiency indicators across the selected time period"
            }
            tableConfig={{
              showSummary: true,
              showGrowth: true,
              showTrends: true,
              kpisToShow: [
                "assetTurnover",
                "inventoryTurnover",
                "receivablesTurnover",
                "returnOnEquity",
                "grossMargin",
              ],
            }}
          />
        );

      case "kpiResults":
        const kpiResultsBlock = block as any;
        return (
          <DashboardKPIResults
            block={kpiResultsBlock}
            title={kpiResultsBlock.title || "KPI Results"}
            description={
              kpiResultsBlock.description ||
              "Comprehensive KPI metrics with sparklines and trends"
            }
            onUpdate={onUpdate}
          />
        );

      case "profitabilityGraph":
        return <DashboardProfitabilityGraph />;

      case "futureOutlook":
        const futureOutlookBlock = block as any;
        return (
          <DashboardFutureOutlook
            block={futureOutlookBlock}
            title={futureOutlookBlock.title || "Future Outlook"}
            description={
              futureOutlookBlock.description ||
              "Strategic projections and business outlook"
            }
            onUpdate={onUpdate}
          />
        );

      case "executiveSummary":
        // For board view, render only the summary without wrapper
        const executiveSummaryBlock = block as ExecutiveSummaryBlock;
        return (
          <div className="w-full h-full p-4">
            <div className="space-y-2">
              <div className="text-lg font-semibold text-foreground">
                Executive Summary
              </div>
              <div className="text-sm text-muted-foreground">
                {executiveSummaryBlock.content ||
                  "Our company has demonstrated strong financial performance this quarter with revenue growth of 12.3% and improved profit margins. Key achievements include expanding market share in our core segments and optimizing operational efficiency."}
              </div>
            </div>
          </div>
        );

      case "financialAnalysis":
        // For board view, render only the analysis without wrapper
        const financialAnalysisBlock = block as FinancialAnalysisBlock;
        return (
          <div className="w-full h-full bg-card text-card-foreground border border-border rounded-lg shadow-sm p-4">
            <div className="space-y-2">
              <div className="text-lg font-semibold text-foreground">
                Financial Analysis
              </div>
              <div className="text-sm space-y-1">
                <div className="p-2 bg-secondary rounded">
                  <div className="font-medium text-foreground">
                    Revenue Growth
                  </div>
                  <div className="text-muted-foreground">
                    Strong quarterly performance with 12.3% growth
                  </div>
                </div>
                <div className="p-2 bg-secondary rounded">
                  <div className="font-medium text-foreground">
                    Cost Management
                  </div>
                  <div className="text-muted-foreground">
                    Improved efficiency and 3.3% margin improvement
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case "banner":
        // For board view, render only the banner without wrapper
        const bannerBlock = block as BannerBlock;
        return (
          <div
            className="w-full h-full flex items-center justify-center p-4 rounded-lg"
            style={{
              backgroundColor: bannerBlock.backgroundColor || "#dbeafe",
              color: bannerBlock.textColor || "#1e40af",
            }}
          >
            <div className="text-center font-medium">
              {bannerBlock.text || "Financial Performance Highlights"}
            </div>
          </div>
        );

      case "media":
        // For board view, render the actual media component without wrapper
        const mediaBlock = block as MediaBlock;
        return (
          <div className="w-full h-full">
            <MediaBlockComponent
              block={mediaBlock}
              onUpdate={() => {}}
              onDelete={() => {}}
              isSelected={false}
              loggedIn={true}
              permissions={null}
            />
          </div>
        );

      case "columnWrapper":
        // For board view, render the actual column wrapper component without wrapper
        const columnWrapperBlock = block as ColumnWrapper;
        return (
          <div className="w-full h-full">
            <ColumnWrapperComponent
              block={columnWrapperBlock}
              onUpdate={() => {}}
              onDelete={() => {}}
              isSelected={false}
              renderChildBlock={() => null}
              loggedIn={true}
              permissions={null}
            />
          </div>
        );

      case "pageBreak":
        // For board view, render only the page break indicator without wrapper
        const pageBreakBlock = block as PageBreakBlock;
        return (
          <div className="w-full h-full flex items-center justify-center p-4">
            <div className="text-center text-muted-foreground">
              <div className="text-lg font-medium mb-2">Page Break</div>
              <div className="text-sm">
                {pageBreakBlock.label || "Page Break"}
              </div>
            </div>
          </div>
        );

      case "footer":
        // For board view, render only the footer without wrapper
        const footerBlock = block as FooterBlock;
        return (
          <div className="w-full h-full flex items-center justify-center p-4 text-center text-sm text-muted-foreground">
            <div>
              <div className="font-medium mb-1">
                {footerBlock.companyText || "FinanceIQ Analytics"}
              </div>
              <div>
                {footerBlock.copyrightText ||
                  "Comprehensive Financial Reporting"}
              </div>
            </div>
          </div>
        );

      // New dashboard components for full time period data
      case "metricsGroup":
        return (
          <DashboardMetricsGroup
            title={"Key Financial Metrics"}
            description={
              "Aggregated financial performance across the selected time period"
            }
          />
        );

      case "yearlyPerformance":
        // For board view, render yearly performance metrics
        const yearlyPerformanceBlock = block as any; // Board element, not finance report block

        // Get financial data from the dashboard context
        const {
          financialData: yearlyContextFinancialData,
          selectedPeriod: yearlyContextPeriod,
        } = useBoardFinanceContext();

        // Calculate yearly performance metrics from actual financial data
        const calculateYearlyPerformance = () => {
          if (
            !yearlyContextFinancialData ||
            Object.keys(yearlyContextFinancialData).length === 0
          ) {
            return {
              currentYear: "2024",
              previousYear: "2023",
              metrics: [
                {
                  name: "Revenue",
                  current: 1580000,
                  previous: 1420000,
                  change: "+11.3%",
                  trend: "up",
                  format: "currency",
                },
                {
                  name: "Gross Profit",
                  current: 950000,
                  previous: 850000,
                  change: "+11.8%",
                  trend: "up",
                  format: "currency",
                },
                {
                  name: "Gross Profit Margin",
                  current: 60.1,
                  previous: 59.9,
                  change: "+0.2%",
                  trend: "up",
                  format: "percent",
                },
                {
                  name: "Operating Income",
                  current: 320000,
                  previous: 280000,
                  change: "+14.3%",
                  trend: "up",
                  format: "currency",
                },
                {
                  name: "Operating Margin",
                  current: 20.3,
                  previous: 19.7,
                  change: "+0.6%",
                  trend: "up",
                  format: "percent",
                },
                {
                  name: "Net Income",
                  current: 220000,
                  previous: 190000,
                  change: "+15.8%",
                  trend: "up",
                  format: "currency",
                },
                {
                  name: "Net Profit Margin",
                  current: 13.9,
                  previous: 13.4,
                  change: "+0.5%",
                  trend: "up",
                  format: "percent",
                },
                {
                  name: "Total Assets",
                  current: 2800000,
                  previous: 2500000,
                  change: "+12.0%",
                  trend: "up",
                  format: "currency",
                },
                {
                  name: "Total Liabilities",
                  current: 1200000,
                  previous: 1100000,
                  change: "+9.1%",
                  trend: "up",
                  format: "currency",
                },
                {
                  name: "Total Equity",
                  current: 1600000,
                  previous: 1400000,
                  change: "+14.3%",
                  trend: "up",
                  format: "currency",
                },
                {
                  name: "Working Capital",
                  current: 450000,
                  previous: 380000,
                  change: "+18.4%",
                  trend: "up",
                  format: "currency",
                },
                {
                  name: "Current Ratio",
                  current: 2.1,
                  previous: 1.9,
                  change: "+10.5%",
                  trend: "up",
                  format: "ratio",
                },
                {
                  name: "Debt-to-Equity",
                  current: 0.75,
                  previous: 0.79,
                  change: "-5.1%",
                  trend: "down",
                  format: "ratio",
                },
                {
                  name: "Return on Assets (ROA)",
                  current: 7.9,
                  previous: 7.6,
                  change: "+3.9%",
                  trend: "up",
                  format: "percent",
                },
                {
                  name: "Return on Equity (ROE)",
                  current: 13.8,
                  previous: 13.6,
                  change: "+1.5%",
                  trend: "up",
                  format: "percent",
                },
              ],
              summary:
                "Strong year-over-year growth across all key metrics with improved profitability and asset utilization. Revenue increased 11.3% while maintaining healthy profit margins. Asset efficiency improved with ROA and ROE showing positive trends.",
            };
          }

          // Group data by year and calculate yearly totals
          const yearlyData: { [year: string]: any[] } = {};

          Object.keys(yearlyContextFinancialData).forEach((period) => {
            try {
              const [month, year] = period.split("-");
              if (!yearlyData[year]) {
                yearlyData[year] = [];
              }
              yearlyData[year].push(...yearlyContextFinancialData[period]);
            } catch (error) {
              console.warn(
                "Error processing period for yearly data:",
                error,
                period
              );
            }
          });

          // Get years and sort them
          const years = Object.keys(yearlyData).sort(
            (a, b) => parseInt(a) - parseInt(b)
          );
          if (years.length < 2) {
            return {
              currentYear: "2024",
              previousYear: "2023",
              metrics: [
                {
                  name: "Revenue",
                  current: 1580000,
                  previous: 1420000,
                  change: "+11.3%",
                  trend: "up",
                  format: "currency",
                },
                {
                  name: "Gross Profit",
                  current: 950000,
                  previous: 850000,
                  change: "+11.8%",
                  trend: "up",
                  format: "currency",
                },
                {
                  name: "Gross Profit Margin",
                  current: 60.1,
                  previous: 59.9,
                  change: "+0.2%",
                  trend: "up",
                  format: "percent",
                },
                {
                  name: "Operating Income",
                  current: 320000,
                  previous: 280000,
                  change: "+14.3%",
                  trend: "up",
                  format: "currency",
                },
                {
                  name: "Operating Margin",
                  current: 20.3,
                  previous: 19.7,
                  change: "+0.6%",
                  trend: "up",
                  format: "percent",
                },
                {
                  name: "Net Income",
                  current: 220000,
                  previous: 190000,
                  change: "+15.8%",
                  trend: "up",
                  format: "currency",
                },
                {
                  name: "Net Profit Margin",
                  current: 13.9,
                  previous: 13.4,
                  change: "+0.5%",
                  trend: "up",
                  format: "percent",
                },
                {
                  name: "Total Assets",
                  current: 2800000,
                  previous: 2500000,
                  change: "+12.0%",
                  trend: "up",
                  format: "currency",
                },
                {
                  name: "Total Liabilities",
                  current: 1200000,
                  previous: 1100000,
                  change: "+9.1%",
                  trend: "up",
                  format: "currency",
                },
                {
                  name: "Total Equity",
                  current: 1600000,
                  previous: 1400000,
                  change: "+14.3%",
                  trend: "up",
                  format: "currency",
                },
                {
                  name: "Working Capital",
                  current: 450000,
                  previous: 380000,
                  change: "+18.4%",
                  trend: "up",
                  format: "currency",
                },
                {
                  name: "Current Ratio",
                  current: 2.1,
                  previous: 1.9,
                  change: "+10.5%",
                  trend: "up",
                  format: "ratio",
                },
                {
                  name: "Debt-to-Equity",
                  current: 0.75,
                  previous: 0.79,
                  change: "-5.1%",
                  trend: "down",
                  format: "ratio",
                },
                {
                  name: "Return on Assets (ROA)",
                  current: 7.9,
                  previous: 7.6,
                  change: "+3.9%",
                  trend: "up",
                  format: "percent",
                },
                {
                  name: "Return on Equity (ROE)",
                  current: 13.8,
                  previous: 13.6,
                  change: "+1.5%",
                  trend: "up",
                  format: "percent",
                },
              ],
              summary:
                "Strong year-over-year growth across all key metrics with improved profitability and asset utilization. Revenue increased 11.3% while maintaining healthy profit margins. Asset efficiency improved with ROA and ROE showing positive trends.",
            };
          }

          const currentYear = years[years.length - 1];
          const previousYear = years[years.length - 2];

          // Calculate metrics for each year
          const calculateYearMetrics = (year: string) => {
            const yearData = yearlyData[year];
            if (!yearData || !Array.isArray(yearData)) return {};

            const metrics: { [key: string]: number } = {
              revenue: 0,
              grossProfit: 0,
              operatingIncome: 0,
              netIncome: 0,
              totalAssets: 0,
              currentAssets: 0,
              fixedAssets: 0,
              totalLiabilities: 0,
              currentLiabilities: 0,
              longTermDebt: 0,
              equity: 0,
              workingCapital: 0,
            };

            yearData.forEach((item) => {
              try {
                const accountName = (item.account_name || "").toLowerCase();
                const accountType = (item.account_type || "").toLowerCase();
                const statement = (item.statement || "").toLowerCase();
                const amount = parseFloat(item.amount || "0") || 0;
                const balance = parseFloat(item.balance || "0") || 0;

                // Revenue metrics
                if (statement === "income") {
                  if (
                    accountName.includes("revenue") ||
                    accountName.includes("sales")
                  ) {
                    metrics.revenue += Math.abs(amount);
                  } else if (
                    accountName.includes("gross profit") ||
                    accountName.includes("gross margin")
                  ) {
                    metrics.grossProfit += Math.abs(amount);
                  } else if (
                    accountName.includes("operating income") ||
                    accountName.includes("operating profit")
                  ) {
                    metrics.operatingIncome += Math.abs(amount);
                  } else if (
                    accountName.includes("net income") ||
                    accountName.includes("net profit")
                  ) {
                    metrics.netIncome += amount;
                  }
                }
                // Balance sheet metrics
                else if (statement === "balance") {
                  if (accountType === "asset") {
                    metrics.totalAssets += Math.abs(balance);
                    if (
                      accountName.includes("cash") ||
                      accountName.includes("receivable") ||
                      accountName.includes("inventory") ||
                      accountName.includes("prepaid")
                    ) {
                      metrics.currentAssets += Math.abs(balance);
                    } else if (
                      accountName.includes("equipment") ||
                      accountName.includes("building") ||
                      accountName.includes("vehicle") ||
                      accountName.includes("furniture")
                    ) {
                      metrics.fixedAssets += Math.abs(balance);
                    }
                  } else if (accountType === "liability") {
                    metrics.totalLiabilities += Math.abs(balance);
                    if (
                      accountName.includes("payable") ||
                      accountName.includes("accrued") ||
                      accountName.includes("short term") ||
                      accountName.includes("current")
                    ) {
                      metrics.currentLiabilities += Math.abs(balance);
                    } else if (
                      accountName.includes("long term") ||
                      accountName.includes("mortgage") ||
                      accountName.includes("loan") ||
                      accountName.includes("bond")
                    ) {
                      metrics.longTermDebt += Math.abs(balance);
                    }
                  } else if (accountType === "equity") {
                    metrics.equity += Math.abs(balance);
                  }
                }
              } catch (itemError) {
                console.warn(
                  "Error processing item for yearly metrics:",
                  itemError,
                  item
                );
              }
            });

            // Calculate derived metrics
            metrics.workingCapital =
              metrics.currentAssets - metrics.currentLiabilities;

            return metrics;
          };

          const currentYearMetrics = calculateYearMetrics(currentYear);
          const previousYearMetrics = calculateYearMetrics(previousYear);

          // Calculate year-over-year changes and additional metrics
          const calculateChange = (current: number, previous: number) => {
            if (previous === 0)
              return { change: "N/A", trend: "neutral" as const };
            const changePercent = ((current - previous) / previous) * 100;
            return {
              change: `${changePercent >= 0 ? "+" : ""}${changePercent.toFixed(
                1
              )}%`,
              trend: changePercent >= 0 ? ("up" as const) : ("down" as const),
            };
          };

          // Calculate margins and ratios
          const grossProfitMargin =
            currentYearMetrics.revenue > 0
              ? (currentYearMetrics.grossProfit / currentYearMetrics.revenue) *
                100
              : 0;
          const grossProfitMarginPrev =
            previousYearMetrics.revenue > 0
              ? (previousYearMetrics.grossProfit /
                  previousYearMetrics.revenue) *
                100
              : 0;

          const operatingMargin =
            currentYearMetrics.revenue > 0
              ? (currentYearMetrics.operatingIncome /
                  currentYearMetrics.revenue) *
                100
              : 0;
          const operatingMarginPrev =
            previousYearMetrics.revenue > 0
              ? (previousYearMetrics.operatingIncome /
                  previousYearMetrics.revenue) *
                100
              : 0;

          const netProfitMargin =
            currentYearMetrics.revenue > 0
              ? (currentYearMetrics.netIncome / currentYearMetrics.revenue) *
                100
              : 0;
          const netProfitMarginPrev =
            previousYearMetrics.revenue > 0
              ? (previousYearMetrics.netIncome / previousYearMetrics.revenue) *
                100
              : 0;

          const currentRatio =
            currentYearMetrics.currentLiabilities > 0
              ? currentYearMetrics.currentAssets /
                currentYearMetrics.currentLiabilities
              : 0;
          const currentRatioPrev =
            previousYearMetrics.currentLiabilities > 0
              ? previousYearMetrics.currentAssets /
                previousYearMetrics.currentLiabilities
              : 0;

          const debtToEquity =
            currentYearMetrics.equity > 0
              ? currentYearMetrics.totalLiabilities / currentYearMetrics.equity
              : 0;
          const debtToEquityPrev =
            previousYearMetrics.equity > 0
              ? previousYearMetrics.totalLiabilities /
                previousYearMetrics.equity
              : 0;

          const roa =
            currentYearMetrics.totalAssets > 0
              ? (currentYearMetrics.netIncome /
                  currentYearMetrics.totalAssets) *
                100
              : 0;
          const roaPrev =
            previousYearMetrics.totalAssets > 0
              ? (previousYearMetrics.netIncome /
                  previousYearMetrics.totalAssets) *
                100
              : 0;

          const roe =
            currentYearMetrics.equity > 0
              ? (currentYearMetrics.netIncome / currentYearMetrics.equity) * 100
              : 0;
          const roePrev =
            previousYearMetrics.equity > 0
              ? (previousYearMetrics.netIncome / previousYearMetrics.equity) *
                100
              : 0;

          const metrics = [
            {
              name: "Revenue",
              current: currentYearMetrics.revenue,
              previous: previousYearMetrics.revenue,
              ...calculateChange(
                currentYearMetrics.revenue,
                previousYearMetrics.revenue
              ),
              format: "currency",
            },
            {
              name: "Gross Profit",
              current: currentYearMetrics.grossProfit,
              previous: previousYearMetrics.grossProfit,
              ...calculateChange(
                currentYearMetrics.grossProfit,
                previousYearMetrics.grossProfit
              ),
              format: "currency",
            },
            {
              name: "Gross Profit Margin",
              current: grossProfitMargin,
              previous: grossProfitMarginPrev,
              ...calculateChange(grossProfitMargin, grossProfitMarginPrev),
              format: "percent",
            },
            {
              name: "Operating Income",
              current: currentYearMetrics.operatingIncome,
              previous: previousYearMetrics.operatingIncome,
              ...calculateChange(
                currentYearMetrics.operatingIncome,
                previousYearMetrics.operatingIncome
              ),
              format: "currency",
            },
            {
              name: "Operating Margin",
              current: operatingMargin,
              previous: operatingMarginPrev,
              ...calculateChange(operatingMargin, operatingMarginPrev),
              format: "percent",
            },
            {
              name: "Net Income",
              current: currentYearMetrics.netIncome,
              previous: previousYearMetrics.netIncome,
              ...calculateChange(
                currentYearMetrics.netIncome,
                previousYearMetrics.netIncome
              ),
              format: "currency",
            },
            {
              name: "Net Profit Margin",
              current: netProfitMargin,
              previous: netProfitMarginPrev,
              ...calculateChange(netProfitMargin, netProfitMarginPrev),
              format: "percent",
            },
            {
              name: "Total Assets",
              current: currentYearMetrics.totalAssets,
              previous: previousYearMetrics.totalAssets,
              ...calculateChange(
                currentYearMetrics.totalAssets,
                previousYearMetrics.totalAssets
              ),
              format: "currency",
            },
            {
              name: "Total Liabilities",
              current: currentYearMetrics.totalLiabilities,
              previous: previousYearMetrics.totalLiabilities,
              ...calculateChange(
                currentYearMetrics.totalLiabilities,
                previousYearMetrics.totalLiabilities
              ),
              format: "currency",
            },
            {
              name: "Total Equity",
              current: currentYearMetrics.equity,
              previous: previousYearMetrics.equity,
              ...calculateChange(
                currentYearMetrics.equity,
                previousYearMetrics.equity
              ),
              format: "currency",
            },
            {
              name: "Working Capital",
              current: currentYearMetrics.workingCapital,
              previous: previousYearMetrics.workingCapital,
              ...calculateChange(
                currentYearMetrics.workingCapital,
                previousYearMetrics.workingCapital
              ),
              format: "currency",
            },
            {
              name: "Current Ratio",
              current: currentRatio,
              previous: currentRatioPrev,
              ...calculateChange(currentRatio, currentRatioPrev),
              format: "ratio",
            },
            {
              name: "Debt-to-Equity",
              current: debtToEquity,
              previous: debtToEquityPrev,
              ...calculateChange(debtToEquity, debtToEquityPrev),
              format: "ratio",
            },
            {
              name: "Return on Assets (ROA)",
              current: roa,
              previous: roaPrev,
              ...calculateChange(roa, roaPrev),
              format: "percent",
            },
            {
              name: "Return on Equity (ROE)",
              current: roe,
              previous: roePrev,
              ...calculateChange(roe, roePrev),
              format: "percent",
            },
          ];

          // Generate comprehensive summary based on trends
          const upTrends = metrics.filter((m) => m.trend === "up").length;
          const downTrends = metrics.filter((m) => m.trend === "down").length;
          let summary = "";

          if (upTrends > downTrends) {
            summary = `Strong year-over-year performance with ${upTrends} out of ${metrics.length} metrics showing improvement. `;
            if (upTrends === metrics.length) {
              summary +=
                "Exceptional performance across all key indicators with comprehensive growth in revenue, profitability, and efficiency metrics.";
            } else if (upTrends >= metrics.length * 0.8) {
              summary +=
                "Strong overall performance with most metrics trending positively, indicating solid business fundamentals and growth trajectory.";
            } else {
              summary +=
                "Generally positive performance with some areas requiring attention to maintain momentum.";
            }
          } else if (downTrends > upTrends) {
            summary = `${downTrends} out of ${metrics.length} metrics declined year-over-year. `;
            summary +=
              "Focus on identifying and addressing performance challenges, particularly in areas showing negative trends.";
          } else {
            summary =
              "Mixed performance with balanced growth and decline across key metrics. ";
            summary +=
              "Stable overall performance with opportunities for improvement in specific areas.";
          }

          // Add specific insights
          if (
            currentYearMetrics.revenue > 0 &&
            currentYearMetrics.netIncome > 0
          ) {
            summary += ` Revenue growth of ${
              calculateChange(
                currentYearMetrics.revenue,
                previousYearMetrics.revenue
              ).change
            } supported by ${
              calculateChange(
                currentYearMetrics.netIncome,
                previousYearMetrics.netIncome
              ).change
            } net income growth. `;
          }

          if (currentRatio > 2) {
            summary +=
              "Strong liquidity position with current ratio above 2.0. ";
          } else if (currentRatio < 1) {
            summary += "Liquidity concerns with current ratio below 1.0. ";
          }

          return {
            currentYear,
            previousYear,
            metrics,
            summary,
          };
        };

        const yearlyData = calculateYearlyPerformance();

        // Helper function to format values based on format type
        const formatYearlyValue = (value: number, format: string) => {
          switch (format) {
            case "currency":
              return new Intl.NumberFormat("en-US", {
                style: "currency",
                currency: "USD",
                maximumFractionDigits: 0,
              }).format(value);
            case "percent":
              return `${value.toFixed(1)}%`;
            case "ratio":
              return value.toFixed(2);
            default:
              return value.toLocaleString();
          }
        };

        return (
          <div className="w-full h-full p-4 bg-card text-card-foreground rounded-lg border border-border shadow-sm overflow-auto">
            <div className="flex items-center justify-between border-b border-border pb-2 mb-4">
              <div className="text-sm font-semibold text-foreground">
                {yearlyPerformanceBlock.title || "Yearly Performance Analysis"}
              </div>

              {/* Refresh button */}
              <button
                onClick={() => {
                  if (onUpdate) {
                    onUpdate({ ...element });
                  }
                }}
                className="text-xs text-muted-foreground hover:text-blue-600 dark:text-blue-400 transition-colors"
                title="Refresh yearly performance data"
              >
                <svg
                  className="w-3 h-3"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
              </button>
            </div>

            {/* Year comparison header */}
            <div className="text-center mb-4">
              <div className="text-lg font-bold text-foreground mb-1">
                {yearlyData.currentYear} vs {yearlyData.previousYear}
              </div>
              <div className="text-xs text-muted-foreground">
                Comprehensive Year-over-Year Financial Performance Analysis
              </div>
            </div>

            {/* Data source indicator */}
            {yearlyContextFinancialData && (
              <div className="text-xs text-muted-foreground mb-3 text-center">
                <span className="font-medium">Data Source:</span>{" "}
                {Object.keys(yearlyContextFinancialData).length} periods across{" "}
                {Object.keys(yearlyData).length} years
                {yearlyContextPeriod && (
                  <span className="ml-2">
                    ({yearlyContextPeriod.startMonth} -{" "}
                    {yearlyContextPeriod.endMonth})
                  </span>
                )}
              </div>
            )}

            {/* Performance metrics grid - organized by category */}
            <div className="space-y-4 mb-4">
              {/* Revenue & Profitability Section */}
              <div>
                <div className="text-xs font-semibold text-foreground mb-2 uppercase tracking-wide">
                  Revenue & Profitability
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {yearlyData.metrics.slice(0, 7).map((metric, index) => (
                    <div
                      key={metric.name}
                      className="p-3 bg-card rounded-lg border border-border hover:border-blue-300 transition-colors"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-sm font-medium text-foreground">
                          {metric.name}
                        </div>
                        <div
                          className={`text-xs px-2 py-1 rounded-full ${
                            metric.trend === "up"
                              ? "bg-green-100 text-green-800 dark:text-green-300"
                              : metric.trend === "down"
                              ? "bg-red-100 text-red-800"
                              : "bg-secondary text-foreground"
                          }`}
                        >
                          {metric.change}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="text-center">
                          <div className="text-xs text-muted-foreground mb-1">
                            {yearlyData.previousYear}
                          </div>
                          <div className="font-semibold text-foreground">
                            {formatYearlyValue(metric.previous, metric.format)}
                          </div>
                        </div>
                        <div className="text-center">
                          <div className="text-xs text-muted-foreground mb-1">
                            {yearlyData.currentYear}
                          </div>
                          <div className="font-semibold text-foreground">
                            {formatYearlyValue(metric.current, metric.format)}
                          </div>
                        </div>
                      </div>

                      {/* Trend indicator */}
                      <div className="flex items-center justify-center mt-2">
                        <span
                          className={`text-xs font-medium ${
                            metric.trend === "up"
                              ? "text-green-600 dark:text-green-400"
                              : metric.trend === "down"
                              ? "text-red-600 dark:text-red-400"
                              : "text-muted-foreground"
                          }`}
                        >
                          {metric.trend === "up"
                            ? "↗"
                            : metric.trend === "down"
                            ? "↘"
                            : "→"}{" "}
                          {metric.change}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Balance Sheet Section */}
              <div>
                <div className="text-xs font-semibold text-foreground mb-2 uppercase tracking-wide">
                  Balance Sheet & Financial Position
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {yearlyData.metrics.slice(7, 11).map((metric, index) => (
                    <div
                      key={metric.name}
                      className="p-3 bg-card rounded-lg border border-border hover:border-blue-300 transition-colors"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-sm font-medium text-foreground">
                          {metric.name}
                        </div>
                        <div
                          className={`text-xs px-2 py-1 rounded-full ${
                            metric.trend === "up"
                              ? "bg-green-100 text-green-800 dark:text-green-300"
                              : metric.trend === "down"
                              ? "bg-red-100 text-red-800"
                              : "bg-secondary text-foreground"
                          }`}
                        >
                          {metric.change}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="text-center">
                          <div className="text-xs text-muted-foreground mb-1">
                            {yearlyData.previousYear}
                          </div>
                          <div className="font-semibold text-foreground">
                            {formatYearlyValue(metric.previous, metric.format)}
                          </div>
                        </div>
                        <div className="text-center">
                          <div className="text-xs text-muted-foreground mb-1">
                            {yearlyData.currentYear}
                          </div>
                          <div className="font-semibold text-foreground">
                            {formatYearlyValue(metric.current, metric.format)}
                          </div>
                        </div>
                      </div>

                      {/* Trend indicator */}
                      <div className="flex items-center justify-center mt-2">
                        <span
                          className={`text-xs font-medium ${
                            metric.trend === "up"
                              ? "text-green-600 dark:text-green-400"
                              : metric.trend === "down"
                              ? "text-red-600 dark:text-red-400"
                              : "text-muted-foreground"
                          }`}
                        >
                          {metric.trend === "up"
                            ? "↗"
                            : metric.trend === "down"
                            ? "↘"
                            : "→"}{" "}
                          {metric.change}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Financial Ratios & Performance Section */}
              <div>
                <div className="text-xs font-semibold text-foreground mb-2 uppercase tracking-wide">
                  Financial Ratios & Performance
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {yearlyData.metrics.slice(11).map((metric, index) => (
                    <div
                      key={metric.name}
                      className="p-3 bg-card rounded-lg border border-border hover:border-blue-300 dark:hover:border-blue-400 transition-colors"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-sm font-medium text-foreground">
                          {metric.name}
                        </div>
                        <div
                          className={`text-xs px-2 py-1 rounded-full ${
                            metric.trend === "up"
                              ? "bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-300"
                              : metric.trend === "down"
                              ? "bg-red-100 dark:bg-red-900/20 text-red-800 dark:text-red-300"
                              : "bg-secondary dark:bg-gray-600 text-foreground dark:text-gray-300"
                          }`}
                        >
                          {metric.change}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="text-center">
                          <div className="text-xs text-muted-foreground mb-1">
                            {yearlyData.previousYear}
                          </div>
                          <div className="font-semibold text-foreground">
                            {formatYearlyValue(metric.previous, metric.format)}
                          </div>
                        </div>
                        <div className="text-center">
                          <div className="text-xs text-muted-foreground mb-1">
                            {yearlyData.currentYear}
                          </div>
                          <div className="font-semibold text-foreground">
                            {formatYearlyValue(metric.current, metric.format)}
                          </div>
                        </div>
                      </div>

                      {/* Trend indicator */}
                      <div className="flex items-center justify-center mt-2">
                        <span
                          className={`text-xs font-medium ${
                            metric.trend === "up"
                              ? "text-green-600 dark:text-green-400"
                              : metric.trend === "down"
                              ? "text-red-600 dark:text-red-400"
                              : "text-muted-foreground"
                          }`}
                        >
                          {metric.trend === "up"
                            ? "↗"
                            : metric.trend === "down"
                            ? "↘"
                            : "→"}{" "}
                          {metric.change}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Performance summary */}
            <div className="mt-4 text-xs text-muted-foreground dark:text-muted-foreground border-t border-gray-100 dark:border-gray-600 pt-3">
              <div className="font-medium mb-2 text-foreground">
                Executive Summary:
              </div>
              <div className="leading-relaxed text-foreground">
                {yearlyData.summary}
              </div>
              <div className="mt-2 text-muted-foreground">
                Analysis generated on {new Date().toLocaleDateString()} | Data
                covers {yearlyData.previousYear}-{yearlyData.currentYear} fiscal
                periods
              </div>
            </div>
          </div>
        );

      case "futureOutlook":
        const futureOutlookEl = element as any;
        return (
          <DashboardFutureOutlook
            block={futureOutlookEl}
            title={futureOutlookEl.title || "Future Outlook"}
            description={
              futureOutlookEl.description ||
              "Strategic projections and business outlook"
            }
            onUpdate={(updated) => {
              if (onUpdate) {
                const updatedElement = {
                  ...element,
                  ...updated,
                };
                onUpdate(updatedElement);
              }
            }}
          />
        );

      case "accountsReceivableDays":
        return (
          <div className="w-full h-full">
            <DashboardAccountsReceivableDaysKPI />
          </div>
        );

      case "inventoryDays":
        return (
          <div className="w-full h-full">
            <DashboardInventoryDaysKPI />
          </div>
        );

      case "accountsPayableDays":
        return (
          <div className="w-full h-full">
            <DashboardAccountsPayableDaysKPI />
          </div>
        );

      case "assetTurnover":
        return (
          <div className="w-full h-full">
            <DashboardAssetTurnoverKPI />
          </div>
        );

      // Individual KPI Card Components
      case "totalRevenueCard":
        return (
          <div className="w-full h-full">
            <DashboardTotalRevenueCard />
          </div>
        );

      case "grossProfitMarginCard":
        return (
          <div className="w-full h-full">
            <DashboardGrossProfitMarginCard />
          </div>
        );

      case "netProfitMarginCard":
        return (
          <div className="w-full h-full">
            <DashboardNetProfitMarginCard />
          </div>
        );

      case "cashOnHandCard":
        return (
          <div className="w-full h-full">
            <DashboardCashOnHandCard />
          </div>
        );

      default:
        console.warn(
          `Unknown element type: ${element.type}. Available types:`,
          [
            "individualMetric",
            "metricsGroup",
            "incomeStatement",
            "balanceSheet",
            "cashFlow",
            "financialAnalysis",
            "revenueChart",
            "cogsChart",
            "expensesChart",
            "profitabilityGraph",
            "glAccountChart",
            "kpiProfitabilityChart",
            "kpiProfitabilityTable",
            "kpiLiquidityChart",
            "kpiEfficiencyChart",
            "totalRevenueCard",
            "grossProfitMarginCard",
            "netProfitMarginCard",
            "cashOnHandCard",
            "accountsReceivableDays",
            "inventoryDays",
            "accountsPayableDays",
            "assetTurnover",
            "footer",
          ]
        );
        return (
          <div className="flex flex-col items-center justify-center h-full bg-card rounded-lg border border-dashed border-border p-4">
            <div className="text-center">
              <div className="text-lg font-medium text-muted-foreground mb-2">
                Unknown Element Type
              </div>
              <div className="text-sm text-muted-foreground mb-2">
                Type:{" "}
                <code className="bg-secondary px-2 py-1 rounded">
                  {element.type}
                </code>
              </div>
              <div className="text-xs text-muted-foreground">
                This element type is not supported. Please check the element
                configuration.
              </div>
            </div>
          </div>
        );
    }
  };

  return renderBlockComponent();
}
