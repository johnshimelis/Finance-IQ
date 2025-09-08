import React from "react";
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
  DashboardFutureOutlook,
  DashboardAccountsReceivableDaysKPI,
  DashboardInventoryDaysKPI,
  DashboardAccountsPayableDaysKPI,
  DashboardAssetTurnoverKPI,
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
import FutureOutlookBlockComponent from "@/app/finance-report/components/blocks/FutureOutlookBlockComponent";
import FooterBlockComponent from "@/app/finance-report/components/blocks/FooterBlockComponent";
import BannerBlockComponent from "@/app/finance-report/components/blocks/BannerBlockComponent";
import MediaBlockComponent from "@/app/finance-report/components/blocks/MediaBlockComponent";
import ColumnWrapperComponent from "@/app/finance-report/components/blocks/ColumnWrapperComponent";
import PageBreakBlockComponent from "@/app/finance-report/components/blocks/PageBreakBlockComponent";
import IndividualMetricBlockComponent from "@/app/finance-report/components/blocks/IndividualMetricBlockComponent";
import GroupedMetricsBlockComponent from "@/app/finance-report/components/blocks/GroupedMetricsBlockComponent";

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
import { FinanceDataProvider } from "@/app/finance-report/contexts/FinanceDataContext";

interface BoardBlockRendererProps {
  element: BoardElement;
  onUpdate?: (element: BoardElement) => void;
  onDelete?: (elementId: string) => void;
}

// Default functions for board context
const mockOnUpdate = (block: any) => {};
const mockOnDelete = (blockId: string) => {};

export default function BoardBlockRenderer({
  element,
  onUpdate,
  onDelete,
}: BoardBlockRendererProps) {
  const {
    financialData,
    selectedPeriod,
    reportData,
    onContentChange,
    accountsData,
  } = useBoardFinanceContext();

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

      case "quarterlyTable":
        return {
          ...baseBlock,
          title: element.title || "Quarterly Table",
          description: element.description || "Quarterly financial data table",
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
        const updatedElement: BoardElement = {
          ...element,
          // Update element properties based on the updated block
          title: updatedBlock.title || element.title,
          description: updatedBlock.description || element.description,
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

        // Debug logging
        console.log("=== IndividualMetric Debug ===");
        console.log("Element:", element);
        console.log("Element data:", element.data);
        console.log("Context financial data:", contextFinancialData);
        console.log("Context period:", contextPeriod);
        console.log(
          "Available periods:",
          contextFinancialData ? Object.keys(contextFinancialData) : "None"
        );

        // Calculate the metric value from the actual financial data
        const calculateMetricValue = () => {
          try {
            if (
              !contextFinancialData ||
              Object.keys(contextFinancialData).length === 0
            ) {
              console.log(
                "No financial data available, using demo data as fallback"
              );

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
            console.log("Calculating metric for type:", metricType);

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

            console.log("Sorted periods:", periods);

            // Calculate total value and build sparkline
            periods.forEach((period, index) => {
              try {
                const periodData = contextFinancialData[period];
                console.log(`Processing period ${period}:`, periodData);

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

                  console.log(
                    `Period ${period} value for ${metricType}:`,
                    periodValue
                  );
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

            console.log("Calculated metric result:", result);
            console.log("=== End IndividualMetric Debug ===");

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
            console.log(
              "No financial data available for grouped metrics, using demo data"
            );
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
                  className="text-center p-3 bg-muted rounded-lg border border-border hover:border-blue-300 transition-colors min-w-0"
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
        // For board view, render the dashboard revenue chart component
        const revenueChartBlock = block as RevenueChartBlock;
        return (
          <DashboardRevenueChart
            title={revenueChartBlock.title || "Revenue Chart"}
            description={
              revenueChartBlock.description ||
              "Revenue growth trends across the selected time period"
            }
            chartConfig={revenueChartBlock.chartConfig}
          />
        );

      case "cogsChart":
        // For board view, render the dashboard COGS chart component
        const cogsChartBlock = block as COGSChartBlock;
        return (
          <DashboardCOGSChart
            title={cogsChartBlock.title || "COGS Chart"}
            description={
              cogsChartBlock.description ||
              "Cost of goods sold trends and analysis across the selected time period"
            }
            chartConfig={cogsChartBlock.chartConfig}
          />
        );

      case "expensesChart":
        // For board view, render the dashboard expenses chart component
        const expensesChartBlock = block as ExpensesChartBlock;
        return (
          <DashboardExpensesChart
            title={expensesChartBlock.title || "Expenses Chart"}
            description={
              expensesChartBlock.description ||
              "Operating expenses trends and analysis across the selected time period"
            }
            chartConfig={expensesChartBlock.chartConfig}
          />
        );

      case "glAccountChart":
        return (
          <DashboardGLAccountChart
            title={"General Ledger Account Analysis"}
            description={
              "Account balances and trends across the selected time period"
            }
            chartConfig={{
              chartType: "bar",
              showLegend: true,
              showGrid: true,
              showSummary: true,
            }}
          />
        );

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
        return (
          <DashboardKPIProfitabilityChart
            title={"Profitability KPIs"}
            description={
              "Key profitability indicators across the selected time period"
            }
            chartConfig={{
              chartType: "line",
              showLegend: true,
              showGrid: true,
              showSummary: true,
              kpisToShow: [
                "grossProfitMargin",
                "netProfitMargin",
                "operatingMargin",
              ],
              kpiConfig: {
                grossProfitMargin: { chartType: "line", color: "#22c55e" },
                netProfitMargin: { chartType: "line", color: "#3b82f6" },
                operatingMargin: { chartType: "line", color: "#10b981" },
              },
            }}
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
        return (
          <DashboardKPILiquidityChart
            title={"Liquidity KPIs"}
            description={
              "Key liquidity indicators across the selected time period"
            }
            chartConfig={{
              chartType: "line",
              showLegend: true,
              showGrid: true,
              showSummary: true,
              kpisToShow: ["currentRatio", "quickRatio", "workingCapital"],
              kpiConfig: {
                currentRatio: { chartType: "line", color: "#3b82f6" },
                quickRatio: { chartType: "line", color: "#06b6d4" },
                workingCapital: { chartType: "line", color: "#8b5cf6" },
              },
            }}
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
        return (
          <DashboardKPIEfficiencyChart
            title={"Efficiency KPIs"}
            description={
              "Key efficiency indicators across the selected time period"
            }
            chartConfig={{
              chartType: "line",
              showLegend: true,
              showGrid: true,
              showSummary: true,
              kpisToShow: [
                "assetTurnover",
                "inventoryTurnover",
                "receivablesTurnover",
                "returnOnEquity",
                "grossMargin",
              ],
              kpiConfig: {
                assetTurnover: { chartType: "line", color: "#3b82f6" },
                inventoryTurnover: { chartType: "line", color: "#06b6d4" },
                receivablesTurnover: { chartType: "line", color: "#10b981" },
                returnOnEquity: { chartType: "line", color: "#ec4899" },
                grossMargin: { chartType: "line", color: "#84cc16" },
              },
            }}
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

      case "profitabilityGraph":
        return (
          <DashboardProfitabilityGraph
            title={"Profitability Trends"}
            description={
              "Profitability metrics and trends across the selected time period"
            }
            chartConfig={{
              chartType: "line",
              showLegend: true,
              showGrid: true,
              showSummary: true,
              metricsToShow: ["grossProfit", "operatingProfit", "netProfit"],
              metricsConfig: {
                grossProfit: { chartType: "line", color: "#10b981" },
                operatingProfit: { chartType: "line", color: "#059669" },
                netProfit: { chartType: "line", color: "#16a34a" },
              },
            }}
          />
        );

      case "futureOutlook":
        // For board view, render only the outlook without wrapper
        const futureOutlookBlock = block as FutureOutlookBlock;
        return (
          <div className="w-full h-full p-4">
            <div className="space-y-2">
              <div className="text-lg font-semibold text-foreground">
                Future Outlook
              </div>
              <div className="text-sm text-muted-foreground">
                {futureOutlookBlock.content ||
                  "Looking ahead, we anticipate continued growth in our core markets with projected revenue increases of 15-20% in the next fiscal year. Our investment in R&D and market expansion positions us well for capturing new opportunities."}
              </div>
            </div>
          </div>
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
                <div className="p-2 bg-muted rounded">
                  <div className="font-medium text-foreground">
                    Revenue Growth
                  </div>
                  <div className="text-muted-foreground">
                    Strong quarterly performance with 12.3% growth
                  </div>
                </div>
                <div className="p-2 bg-muted rounded">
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
            console.log(
              "No financial data available for yearly performance, using demo data"
            );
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
            console.log("Insufficient years for comparison, using demo data");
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
                      className="p-3 bg-muted rounded-lg border border-border hover:border-blue-300 transition-colors"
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
                      className="p-3 bg-muted rounded-lg border border-border hover:border-blue-300 transition-colors"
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
                      className="p-3 bg-muted dark:bg-gray-800 rounded-lg border border-border hover:border-blue-300 dark:hover:border-blue-400 transition-colors"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-sm font-medium text-foreground">
                          {metric.name}
                        </div>
                        <div
                          className={`text-xs px-2 py-1 rounded-full ${
                            metric.trend === "up"
                              ? "bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-300 dark:text-green-300"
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
        return (
          <DashboardFutureOutlook
            title={"Future Outlook"}
            description={
              "Strategic projections based on financial trends across the selected time period"
            }
          />
        );

      case "accountsReceivableDays":
        // For board view, render accounts receivable days KPI
        const arDaysBlock = block as any; // Board element, not finance report block

        // Get financial data from the dashboard context
        const {
          financialData: arContextFinancialData,
          selectedPeriod: arContextPeriod,
        } = useBoardFinanceContext();

        // Calculate accounts receivable days from actual financial data
        const calculateARDays = () => {
          if (
            !arContextFinancialData ||
            Object.keys(arContextFinancialData).length === 0
          ) {
            console.log(
              "No financial data available for AR days, using demo data"
            );
            return {
              value: 45,
              format: "days",
              decimals: 0,
              sparkline: [42, 44, 43, 45, 47, 46, 45],
              delta: {
                value: "+3",
                direction: "up" as const,
                tone: "neutral" as const,
              },
            };
          }

          // Get all available periods and sort them chronologically
          const periods = Object.keys(arContextFinancialData)
            .filter((key) => {
              const parts = key.split("-");
              return (
                parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]))
              );
            })
            .map((key) => {
              const [monthName, year] = key.split("-");
              const monthNames = [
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
              const monthIndex = monthNames.indexOf(monthName.toLowerCase());
              if (monthIndex === -1 || !year || isNaN(parseInt(year)))
                return null;

              const monthNumber = monthIndex + 1;
              const yearNumber = parseInt(year);
              const date = new Date(yearNumber, monthIndex);
              return { key, monthNumber, yearNumber, date };
            })
            .filter((item) => item !== null)
            .sort((a, b) => a!.date.getTime() - b!.date.getTime());

          if (periods.length === 0) {
            console.log("No valid periods found for AR days, using demo data");
            return {
              value: 45,
              format: "days",
              decimals: 0,
              sparkline: [42, 44, 43, 45, 47, 46, 45],
              delta: {
                value: "+3",
                direction: "up" as const,
                tone: "neutral" as const,
              },
            };
          }

          const sparklineData: number[] = [];

          // Calculate AR days for each period
          periods.forEach((period) => {
            try {
              if (!period) return;

              const periodData = arContextFinancialData[period.key];
              if (Array.isArray(periodData)) {
                let accountsReceivable = 0;
                let revenue = 0;

                periodData.forEach((item) => {
                  try {
                    // Get accounts receivable from balance sheet using account_type
                    if (item.account_type === "AcctRec") {
                      accountsReceivable += Math.abs(
                        parseFloat(item.balance || "0") || 0
                      );
                    }

                    // Get revenue from income statement using account_type
                    if (item.account_type === "Income") {
                      revenue += Math.abs(parseFloat(item.balance || "0") || 0);
                    }
                  } catch (itemError) {
                    console.warn(
                      "Error processing item for AR days:",
                      itemError,
                      item
                    );
                  }
                });

                // Calculate AR days: (Accounts Receivable / Revenue) * 30 (assuming monthly periods)
                let arDays = 0;
                if (revenue > 0) {
                  arDays = (accountsReceivable / revenue) * 30;
                }

                sparklineData.push(arDays);
              }
            } catch (periodError) {
              console.warn(
                "Error processing period for AR days:",
                periodError,
                period
              );
              sparklineData.push(0);
            }
          });

          // Calculate aggregated AR days across all periods
          let totalAccountsReceivable = 0;
          let totalRevenue = 0;

          periods.forEach((period) => {
            if (!period) return;

            const periodData = arContextFinancialData[period.key];
            if (Array.isArray(periodData)) {
              periodData.forEach((item) => {
                try {
                  if (item.account_type === "AcctRec") {
                    totalAccountsReceivable += Math.abs(
                      parseFloat(item.balance || "0") || 0
                    );
                  }
                  if (item.account_type === "Income") {
                    totalRevenue += Math.abs(
                      parseFloat(item.balance || "0") || 0
                    );
                  }
                } catch (itemError) {
                  console.warn(
                    "Error processing item for aggregated AR days:",
                    itemError,
                    item
                  );
                }
              });
            }
          });

          const currentValue =
            totalRevenue > 0
              ? (totalAccountsReceivable / totalRevenue) * (periods.length * 30)
              : 0;

          const previousValue =
            sparklineData.length > 1
              ? sparklineData[sparklineData.length - 2]
              : 0;

          // Calculate delta
          let delta = null;
          if (previousValue > 0) {
            const change = currentValue - previousValue;
            delta = {
              value: `${change >= 0 ? "+" : ""}${change.toFixed(0)}`,
              direction: change >= 0 ? ("up" as const) : ("down" as const),
              tone: change <= 0 ? ("positive" as const) : ("negative" as const), // Lower AR days is better
            };
          }

          return {
            value: currentValue,
            format: "days",
            decimals: 0,
            sparkline: sparklineData,
            delta,
          };
        };

        const arDaysData = calculateARDays();

        return (
          <div className="w-full h-full p-4 bg-card text-card-foreground rounded-lg border border-border shadow-sm">
            <div className="flex items-center justify-between border-b border-border pb-2 mb-4">
              <div className="text-sm font-semibold text-foreground">
                {arDaysBlock.title || "Accounts Receivable Days"}
              </div>

              {/* Refresh button */}
              <button
                onClick={() => {
                  if (onUpdate) {
                    onUpdate({ ...element });
                  }
                }}
                className="text-xs text-muted-foreground hover:text-blue-600 dark:text-blue-400 transition-colors"
                title="Refresh AR days data"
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

            <div className="text-2xl font-semibold text-foreground mb-2">
              {arDaysData.value.toFixed(0)} days
            </div>

            {/* Data source indicator */}
            {/* {arContextFinancialData && (
              <div className="text-xs text-muted-foreground mb-3">
                <span className="font-medium">Data:</span>{" "}
                {Object.keys(arContextFinancialData).length} periods
                {arContextPeriod && (
                  <span className="ml-2">
                    ({arContextPeriod.startMonth} - {arContextPeriod.endMonth})
                  </span>
                )}
              </div>
            )} */}

            {/* {arDaysData.delta && (
              <div className="flex items-center gap-2 text-sm mb-3">
                <span
                  className={`inline-flex items-center gap-1 ${
                    arDaysData.delta.tone === "positive"
                      ? "text-green-600 dark:text-green-400"
                      : "text-red-600 dark:text-red-400"
                  }`}
                >
                  {arDaysData.delta.direction === "up" ? "↑" : "↓"}
                  {arDaysData.delta.value} days
                </span>
                <span className="text-muted-foreground">from previous period</span>
              </div>
            )} */}

            <div className="mt-auto">
              {renderSparkline(arDaysData.sparkline)}
            </div>
          </div>
        );

      case "inventoryDays":
        // For board view, render inventory days KPI
        const inventoryDaysBlock = block as any; // Board element, not finance report block

        // Get financial data from the dashboard context
        const {
          financialData: inventoryContextFinancialData,
          selectedPeriod: inventoryContextPeriod,
        } = useBoardFinanceContext();

        // Calculate inventory days from actual financial data
        const calculateInventoryDays = () => {
          if (
            !inventoryContextFinancialData ||
            Object.keys(inventoryContextFinancialData).length === 0
          ) {
            console.log(
              "No financial data available for inventory days, using demo data"
            );
            return {
              value: 32,
              format: "days",
              decimals: 0,
              sparkline: [30, 31, 29, 32, 33, 31, 32],
              delta: {
                value: "+1",
                direction: "up" as const,
                tone: "neutral" as const,
              },
            };
          }

          // Get all available periods and sort them chronologically
          const periods = Object.keys(inventoryContextFinancialData)
            .filter((key) => {
              const parts = key.split("-");
              return (
                parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]))
              );
            })
            .map((key) => {
              const [monthName, year] = key.split("-");
              const monthNames = [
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
              const monthIndex = monthNames.indexOf(monthName.toLowerCase());
              if (monthIndex === -1 || !year || isNaN(parseInt(year)))
                return null;

              const monthNumber = monthIndex + 1;
              const yearNumber = parseInt(year);
              const date = new Date(yearNumber, monthIndex);
              return { key, monthNumber, yearNumber, date };
            })
            .filter((item) => item !== null)
            .sort((a, b) => a!.date.getTime() - b!.date.getTime());

          if (periods.length === 0) {
            console.log(
              "No valid periods found for inventory days, using demo data"
            );
            return {
              value: 32,
              format: "days",
              decimals: 0,
              sparkline: [30, 31, 29, 32, 33, 31, 32],
              delta: {
                value: "+1",
                direction: "up" as const,
                tone: "neutral" as const,
              },
            };
          }

          const sparklineData: number[] = [];

          // Calculate inventory days for each period
          periods.forEach((period) => {
            try {
              if (!period) return;

              const periodData = inventoryContextFinancialData[period.key];
              if (Array.isArray(periodData)) {
                let inventory = 0;
                let cogs = 0;

                periodData.forEach((item) => {
                  try {
                    // Get inventory from balance sheet using account_type
                    if (item.account_type === "OthCurrAsset") {
                      inventory += Math.abs(
                        parseFloat(item.balance || "0") || 0
                      );
                    }

                    // Get cost of goods sold from income statement using account_type
                    if (item.account_type === "COGS") {
                      cogs += Math.abs(parseFloat(item.balance || "0") || 0);
                    }
                  } catch (itemError) {
                    console.warn(
                      "Error processing item for inventory days:",
                      itemError,
                      item
                    );
                  }
                });

                // Calculate inventory days: (Inventory / COGS) * 30 (assuming monthly periods)
                let inventoryDays = 0;
                if (cogs > 0) {
                  inventoryDays = (inventory / cogs) * 30;
                }

                sparklineData.push(inventoryDays);
              }
            } catch (periodError) {
              console.warn(
                "Error processing period for inventory days:",
                periodError,
                period
              );
              sparklineData.push(0);
            }
          });

          // Calculate aggregated inventory days across all periods
          let totalInventory = 0;
          let totalCOGS = 0;

          periods.forEach((period) => {
            if (!period) return;

            const periodData = inventoryContextFinancialData[period.key];
            if (Array.isArray(periodData)) {
              periodData.forEach((item) => {
                try {
                  if (item.account_type === "OthCurrAsset") {
                    totalInventory += Math.abs(
                      parseFloat(item.balance || "0") || 0
                    );
                  }
                  if (item.account_type === "COGS") {
                    totalCOGS += Math.abs(parseFloat(item.balance || "0") || 0);
                  }
                } catch (itemError) {
                  console.warn(
                    "Error processing item for aggregated inventory days:",
                    itemError,
                    item
                  );
                }
              });
            }
          });

          const currentValue =
            totalCOGS > 0
              ? (totalInventory / totalCOGS) * (periods.length * 30)
              : 0;

          const previousValue =
            sparklineData.length > 1
              ? sparklineData[sparklineData.length - 2]
              : 0;

          // Calculate delta
          let delta = null;
          if (previousValue > 0) {
            const change = currentValue - previousValue;
            delta = {
              value: `${change >= 0 ? "+" : ""}${change.toFixed(0)}`,
              direction: change >= 0 ? ("up" as const) : ("down" as const),
              tone: change <= 0 ? ("positive" as const) : ("negative" as const), // Lower inventory days is generally better
            };
          }

          return {
            value: currentValue,
            format: "days",
            decimals: 0,
            sparkline: sparklineData,
            delta,
          };
        };

        const inventoryDaysData = calculateInventoryDays();

        return (
          <div className="w-full h-full p-4 bg-card text-card-foreground rounded-lg border border-border shadow-sm">
            <div className="flex items-center justify-between border-b border-border pb-2 mb-4">
              <div className="text-sm font-semibold text-foreground">
                {inventoryDaysBlock.title || "Inventory Days"}
              </div>

              {/* Refresh button */}
              <button
                onClick={() => {
                  if (onUpdate) {
                    onUpdate({ ...element });
                  }
                }}
                className="text-xs text-muted-foreground hover:text-blue-600 dark:text-blue-400 transition-colors"
                title="Refresh inventory days data"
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

            <div className="text-2xl font-semibold text-foreground mb-2">
              {inventoryDaysData.value.toFixed(0)} days
            </div>

            {/* Data source indicator */}
            {/* {inventoryContextFinancialData && (
              <div className="text-xs text-muted-foreground mb-3">
                <span className="font-medium">Data:</span>{" "}
                {Object.keys(inventoryContextFinancialData).length} periods
                {inventoryContextPeriod && (
                  <span className="ml-2">
                    ({inventoryContextPeriod.startMonth} -{" "}
                    {inventoryContextPeriod.endMonth})
                  </span>
                )}
              </div>
            )} */}

            {/* {inventoryDaysData.delta && (
              <div className="flex items-center gap-2 text-sm mb-3">
                <span
                  className={`inline-flex items-center gap-1 ${
                    inventoryDaysData.delta.tone === "positive"
                      ? "text-green-600 dark:text-green-400"
                      : "text-red-600 dark:text-red-400"
                  }`}
                >
                  {inventoryDaysData.delta.direction === "up" ? "↑" : "↓"}
                  {inventoryDaysData.delta.value} days
                </span>
                <span className="text-muted-foreground">from previous period</span>
              </div>
            )} */}

            <div className="mt-auto">
              {renderSparkline(inventoryDaysData.sparkline)}
            </div>
          </div>
        );

      case "accountsPayableDays":
        // For board view, render accounts payable days KPI
        const apDaysBlock = block as any; // Board element, not finance report block

        // Get financial data from the dashboard context
        const {
          financialData: apContextFinancialData,
          selectedPeriod: apContextPeriod,
        } = useBoardFinanceContext();

        // Calculate accounts payable days from actual financial data
        const calculateAPDays = () => {
          if (
            !apContextFinancialData ||
            Object.keys(apContextFinancialData).length === 0
          ) {
            console.log(
              "No financial data available for AP days, using demo data"
            );
            return {
              value: 28,
              format: "days",
              decimals: 0,
              sparkline: [26, 27, 25, 28, 29, 27, 28],
              delta: {
                value: "+1",
                direction: "up" as const,
                tone: "neutral" as const,
              },
            };
          }

          // Get all available periods and sort them chronologically
          const periods = Object.keys(apContextFinancialData)
            .filter((key) => {
              const parts = key.split("-");
              return (
                parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]))
              );
            })
            .map((key) => {
              const [monthName, year] = key.split("-");
              const monthNames = [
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
              const monthIndex = monthNames.indexOf(monthName.toLowerCase());
              if (monthIndex === -1 || !year || isNaN(parseInt(year)))
                return null;

              const monthNumber = monthIndex + 1;
              const yearNumber = parseInt(year);
              const date = new Date(yearNumber, monthIndex);
              return { key, monthNumber, yearNumber, date };
            })
            .filter((item) => item !== null)
            .sort((a, b) => a!.date.getTime() - b!.date.getTime());

          if (periods.length === 0) {
            console.log("No valid periods found for AP days, using demo data");
            return {
              value: 28,
              format: "days",
              decimals: 0,
              sparkline: [26, 27, 25, 28, 29, 27, 28],
              delta: {
                value: "+1",
                direction: "up" as const,
                tone: "neutral" as const,
              },
            };
          }

          const sparklineData: number[] = [];

          // Calculate AP days for each period
          periods.forEach((period) => {
            try {
              if (!period) return;

              const periodData = apContextFinancialData[period.key];
              if (Array.isArray(periodData)) {
                let accountsPayable = 0;
                let cogs = 0;

                periodData.forEach((item) => {
                  try {
                    // Get accounts payable from balance sheet using account_type
                    if (item.account_type === "AcctPay") {
                      accountsPayable += Math.abs(
                        parseFloat(item.balance || "0") || 0
                      );
                    }

                    // Get cost of goods sold from income statement using account_type
                    if (item.account_type === "COGS") {
                      cogs += Math.abs(parseFloat(item.balance || "0") || 0);
                    }
                  } catch (itemError) {
                    console.warn(
                      "Error processing item for AP days:",
                      itemError,
                      item
                    );
                  }
                });

                // Calculate AP days: (Accounts Payable / COGS) * 30 (assuming monthly periods)
                let apDays = 0;
                if (cogs > 0) {
                  apDays = (accountsPayable / cogs) * 30;
                }

                sparklineData.push(apDays);
              }
            } catch (periodError) {
              console.warn(
                "Error processing period for AP days:",
                periodError,
                period
              );
              sparklineData.push(0);
            }
          });

          // Calculate aggregated AP days across all periods
          let totalAccountsPayable = 0;
          let totalCOGS = 0;

          periods.forEach((period) => {
            if (!period) return;

            const periodData = apContextFinancialData[period.key];
            if (Array.isArray(periodData)) {
              periodData.forEach((item) => {
                try {
                  if (item.account_type === "AcctPay") {
                    totalAccountsPayable += Math.abs(
                      parseFloat(item.balance || "0") || 0
                    );
                  }
                  if (item.account_type === "COGS") {
                    totalCOGS += Math.abs(parseFloat(item.balance || "0") || 0);
                  }
                } catch (itemError) {
                  console.warn(
                    "Error processing item for aggregated AP days:",
                    itemError,
                    item
                  );
                }
              });
            }
          });

          const currentValue =
            totalCOGS > 0
              ? (totalAccountsPayable / totalCOGS) * (periods.length * 30)
              : 0;

          const previousValue =
            sparklineData.length > 1
              ? sparklineData[sparklineData.length - 2]
              : 0;

          // Calculate delta
          let delta = null;
          if (previousValue > 0) {
            const change = currentValue - previousValue;
            delta = {
              value: `${change >= 0 ? "+" : ""}${change.toFixed(0)}`,
              direction: change >= 0 ? ("up" as const) : ("down" as const),
              tone: change >= 0 ? ("positive" as const) : ("negative" as const), // Higher AP days can be better (longer payment terms)
            };
          }

          return {
            value: currentValue,
            format: "days",
            decimals: 0,
            sparkline: sparklineData,
            delta,
          };
        };

        const apDaysData = calculateAPDays();

        return (
          <div className="w-full h-full p-4 bg-card text-card-foreground rounded-lg border border-border shadow-sm">
            <div className="flex items-center justify-between border-b border-border pb-2 mb-4">
              <div className="text-sm font-semibold text-foreground">
                {apDaysBlock.title || "Accounts Payable Days"}
              </div>

              {/* Refresh button */}
              <button
                onClick={() => {
                  if (onUpdate) {
                    onUpdate({ ...element });
                  }
                }}
                className="text-xs text-muted-foreground hover:text-blue-600 dark:text-blue-400 transition-colors"
                title="Refresh AP days data"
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

            <div className="text-2xl font-semibold text-foreground mb-2">
              {apDaysData.value.toFixed(0)} days
            </div>

            {/* Data source indicator
            {apContextFinancialData && (
              <div className="text-xs text-muted-foreground mb-3">
                <span className="font-medium">Data:</span>{" "}
                {Object.keys(apContextFinancialData).length} periods
                {apContextPeriod && (
                  <span className="ml-2">
                    ({apContextPeriod.startMonth} - {apContextPeriod.endMonth})
                  </span>
                )}
              </div>
            )}

            {apDaysData.delta && (
              <div className="flex items-center gap-2 text-sm mb-3">
                <span
                  className={`inline-flex items-center gap-1 ${
                    apDaysData.delta.tone === "positive"
                      ? "text-green-600 dark:text-green-400"
                      : "text-red-600 dark:text-red-400"
                  }`}
                >
                  {apDaysData.delta.direction === "up" ? "↑" : "↓"}
                  {apDaysData.delta.value} days
                </span>
                <span className="text-muted-foreground">from previous period</span>
              </div>
            )} */}

            <div className="mt-auto">
              {renderSparkline(apDaysData.sparkline)}
            </div>
          </div>
        );

      case "assetTurnover":
        // For board view, render asset turnover KPI
        const assetTurnoverBlock = block as any; // Board element, not finance report block

        // Get financial data from the dashboard context
        const {
          financialData: assetTurnoverContextFinancialData,
          selectedPeriod: assetTurnoverContextPeriod,
        } = useBoardFinanceContext();

        // Calculate asset turnover from actual financial data
        const calculateAssetTurnover = () => {
          if (
            !assetTurnoverContextFinancialData ||
            Object.keys(assetTurnoverContextFinancialData).length === 0
          ) {
            console.log(
              "No financial data available for asset turnover, using demo data"
            );
            return {
              value: 2.4,
              format: "ratio",
              decimals: 2,
              sparkline: [2.1, 2.2, 2.3, 2.4, 2.5, 2.4, 2.4],
              delta: {
                value: "+0.1",
                direction: "up" as const,
                tone: "positive" as const,
              },
            };
          }

          // Get all available periods and sort them chronologically
          const periods = Object.keys(assetTurnoverContextFinancialData)
            .filter((key) => {
              const parts = key.split("-");
              return (
                parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]))
              );
            })
            .map((key) => {
              const [monthName, year] = key.split("-");
              const monthNames = [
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
              const monthIndex = monthNames.indexOf(monthName.toLowerCase());
              if (monthIndex === -1 || !year || isNaN(parseInt(year)))
                return null;

              const monthNumber = monthIndex + 1;
              const yearNumber = parseInt(year);
              const date = new Date(yearNumber, monthIndex);
              return { key, monthNumber, yearNumber, date };
            })
            .filter((item) => item !== null)
            .sort((a, b) => a!.date.getTime() - b!.date.getTime());

          if (periods.length === 0) {
            console.log(
              "No valid periods found for asset turnover, using demo data"
            );
            return {
              value: 2.4,
              format: "ratio",
              decimals: 2,
              sparkline: [2.1, 2.2, 2.3, 2.4, 2.5, 2.4, 2.4],
              delta: {
                value: "+0.1",
                direction: "up" as const,
                tone: "positive" as const,
              },
            };
          }

          const sparklineData: number[] = [];

          // Calculate asset turnover for each period
          periods.forEach((period) => {
            try {
              if (!period) return;

              const periodData = assetTurnoverContextFinancialData[period.key];
              if (Array.isArray(periodData)) {
                let revenue = 0;
                let totalAssets = 0;

                periodData.forEach((item) => {
                  try {
                    // Get revenue from income statement using account_type
                    if (item.account_type === "Income") {
                      revenue += Math.abs(parseFloat(item.balance || "0") || 0);
                    }

                    // Get total assets from balance sheet using account_type
                    if (item.account_type === "Asset") {
                      totalAssets += Math.abs(
                        parseFloat(item.balance || "0") || 0
                      );
                    }
                  } catch (itemError) {
                    console.warn(
                      "Error processing item for asset turnover:",
                      itemError,
                      item
                    );
                  }
                });

                // Calculate asset turnover: Revenue / Total Assets
                let assetTurnover = 0;
                if (totalAssets > 0) {
                  assetTurnover = revenue / totalAssets;
                }

                sparklineData.push(assetTurnover);
              }
            } catch (periodError) {
              console.warn(
                "Error processing period for asset turnover:",
                periodError,
                period
              );
              sparklineData.push(0);
            }
          });

          // Calculate aggregated asset turnover across all periods
          let totalRevenue = 0;
          let totalAssets = 0;

          periods.forEach((period) => {
            if (!period) return;

            const periodData = assetTurnoverContextFinancialData[period.key];
            if (Array.isArray(periodData)) {
              periodData.forEach((item) => {
                try {
                  if (item.account_type === "Income") {
                    totalRevenue += Math.abs(
                      parseFloat(item.balance || "0") || 0
                    );
                  }
                  if (item.account_type === "Asset") {
                    totalAssets += Math.abs(
                      parseFloat(item.balance || "0") || 0
                    );
                  }
                } catch (itemError) {
                  console.warn(
                    "Error processing item for aggregated asset turnover:",
                    itemError,
                    item
                  );
                }
              });
            }
          });

          const currentValue = totalAssets > 0 ? totalRevenue / totalAssets : 0;

          const previousValue =
            sparklineData.length > 1
              ? sparklineData[sparklineData.length - 2]
              : 0;

          // Calculate delta
          let delta = null;
          if (previousValue > 0) {
            const change = currentValue - previousValue;
            delta = {
              value: `${change >= 0 ? "+" : ""}${change.toFixed(2)}`,
              direction: change >= 0 ? ("up" as const) : ("down" as const),
              tone: change >= 0 ? ("positive" as const) : ("negative" as const), // Higher asset turnover is better
            };
          }

          return {
            value: currentValue,
            format: "ratio",
            decimals: 2,
            sparkline: sparklineData,
            delta,
          };
        };

        const assetTurnoverData = calculateAssetTurnover();

        return (
          <div className="w-full h-full p-4 bg-card text-card-foreground rounded-lg border border-border shadow-sm">
            <div className="flex items-center justify-between border-b border-border pb-2 mb-4">
              <div className="text-sm font-semibold text-foreground">
                {assetTurnoverBlock.title || "Asset Turnover"}
              </div>

              {/* Refresh button */}
              <button
                onClick={() => {
                  if (onUpdate) {
                    onUpdate({ ...element });
                  }
                }}
                className="text-xs text-muted-foreground hover:text-blue-600 dark:text-blue-400 transition-colors"
                title="Refresh asset turnover data"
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

            <div className="text-2xl font-semibold text-foreground mb-2">
              {assetTurnoverData.value.toFixed(2)}
            </div>

            {/* Data source indicator
            {assetTurnoverContextFinancialData && (
              <div className="text-xs text-muted-foreground mb-3">
                <span className="font-medium">Data:</span>{" "}
                {Object.keys(assetTurnoverContextFinancialData).length} periods
                {assetTurnoverContextPeriod && (
                  <span className="ml-2">
                    ({assetTurnoverContextPeriod.startMonth} -{" "}
                    {assetTurnoverContextPeriod.endMonth})
                  </span>
                )}
              </div>
            )}

            {assetTurnoverData.delta && (
              <div className="flex items-center gap-2 text-sm mb-3">
                <span
                  className={`inline-flex items-center gap-1 ${
                    assetTurnoverData.delta.tone === "positive"
                      ? "text-green-600 dark:text-green-400"
                      : "text-red-600 dark:text-red-400"
                  }`}
                >
                  {assetTurnoverData.delta.direction === "up" ? "↑" : "↓"}
                  {assetTurnoverData.delta.value}
                </span>
                <span className="text-muted-foreground">from previous period</span>
              </div>
            )} */}

            <div className="mt-auto">
              {renderSparkline(assetTurnoverData.sparkline)}
            </div>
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

      case "accountsReceivableDaysCard":
        return (
          <div className="w-full h-full">
            <DashboardAccountsReceivableDaysKPI />
          </div>
        );

      case "inventoryDaysCard":
        return (
          <div className="w-full h-full">
            <DashboardInventoryDaysKPI />
          </div>
        );

      case "accountsPayableDaysCard":
        return (
          <div className="w-full h-full">
            <DashboardAccountsPayableDaysKPI />
          </div>
        );

      case "assetTurnoverCard":
        return (
          <div className="w-full h-full">
            <DashboardAssetTurnoverKPI />
          </div>
        );

      default:
        return (
          <div className="flex items-center justify-center h-full bg-muted rounded-lg">
            <p className="text-muted-foreground">
              Unknown block type: {element.type}
            </p>
          </div>
        );
    }
  };

  return renderBlockComponent();
}
