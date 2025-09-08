import React from "react";
import EditableCard from "../EditableCard";
import EditableContent from "../EditableContent";
import { Card, CardContent } from "@/components/ui/card";
import { DollarSign, TrendingUp, Calculator, Target } from "lucide-react";
import { defaultReportData } from "../../constants/reportTemplate";
import {
  type FinancialData,
  transformDataWithCache,
  type SelectedPeriod,
} from "../../utils/financialDataService";
import { useFinanceData } from "../../contexts/FinanceDataContext";

interface MetricsSectionProps {
  reportData: typeof defaultReportData;
  onContentChange: (
    field: keyof typeof defaultReportData,
    value: string
  ) => void;
  financialData?: FinancialData | null;
  isInColumn?: boolean;
  selectedPeriod?: SelectedPeriod;
}

// Sample data for initial display
const sampleFinancialData: FinancialData = {
  incomeStatement: [
    {
      id: "1",
      account: "Sales",
      account_name: "Sales Revenue",
      amount: 850000,
      type: "revenue",
      date: "2024-04-01",
    },
    {
      id: "2",
      account: "Services",
      account_name: "Service Revenue",
      amount: 550000,
      type: "revenue",
      date: "2024-04-01",
    },
    {
      id: "3",
      account: "COGS",
      account_name: "Cost of Goods Sold",
      amount: 480000,
      type: "cost_of_goods_sold",
      date: "2024-04-01",
    },
    {
      id: "4",
      account: "Salaries",
      account_name: "Salaries and Wages",
      amount: 285000,
      type: "expense",
      date: "2024-04-01",
    },
    {
      id: "5",
      account: "Rent",
      account_name: "Rent Expense",
      amount: 62000,
      type: "expense",
      date: "2024-04-01",
    },
    {
      id: "6",
      account: "Utilities",
      account_name: "Utilities Expense",
      amount: 35000,
      type: "expense",
      date: "2024-04-01",
    },
  ],
  balanceSheet: [
    {
      id: "1",
      account: "Cash",
      amount: 450000,
      type: "asset",
      date: "2024-04-30",
    },
    {
      id: "2",
      account: "Accounts Receivable",
      amount: 275000,
      type: "asset",
      date: "2024-04-30",
    },
    {
      id: "3",
      account: "Inventory",
      amount: 320000,
      type: "asset",
      date: "2024-04-30",
    },
    {
      id: "4",
      account: "Equipment",
      amount: 650000,
      type: "asset",
      date: "2024-04-30",
    },
    {
      id: "5",
      account: "Accounts Payable",
      amount: 165000,
      type: "liability",
      date: "2024-04-30",
    },
  ],
  cashFlow: [],
  period: {
    startDate: "2024-04-01",
    endDate: "2024-04-30",
    type: "monthly",
  },
};

// Classification rules with normal balance for sign inference (from IncomeStatementSection)
const classificationRules = [
  {
    name: "Income",
    abbreviation: "INC",
    netSuiteType: "Income",
    isDefault: true,
    normalBalance: "Credit",
  },
  {
    name: "Cost of Goods Sold",
    abbreviation: "COGS",
    netSuiteType: "COGS",
    isDefault: true,
    normalBalance: "Debit",
  },
  {
    name: "Operating Expenses",
    abbreviation: "OPEX",
    netSuiteType: "Expense",
    isDefault: true,
    normalBalance: "Debit",
  },
];

// Memoized component to prevent unnecessary re-renders
export default React.memo(function MetricsSection({
  reportData,
  onContentChange,
  financialData,
  isInColumn = false,
  selectedPeriod,
}: MetricsSectionProps) {
  // Get financial data from context (like IncomeStatementSection does)
  const { financialData: contextFinancialData } = useFinanceData();

  // Helper to get the current period key in the format stored in the data
  const getCurrentPeriodKey = (period?: SelectedPeriod): string => {
    if (!period) return "";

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

    // For quarterly view, use the first month of the quarter
    let month: string;
    if (period.viewMode === "quarterly") {
      const quarterStartMonths = {
        1: 0, // January (Q1)
        2: 3, // April (Q2)
        3: 6, // July (Q3)
        4: 9, // October (Q4)
      };
      month = monthNames[quarterStartMonths[period.activeQuarter]];
    } else {
      // For monthly view, use the selected month
      month = monthNames[parseInt(period.month) - 1];
    }

    return `${month}-${period.year}`;
  };

  // Get current period data from context based on selectedPeriod
  const getCurrentPeriodData = React.useMemo(() => {
    if (!contextFinancialData || !selectedPeriod) return null;

    // Get the data for the currently selected period
    const currentPeriodKey = getCurrentPeriodKey(selectedPeriod);
    const currentPeriodData = contextFinancialData[currentPeriodKey];

    if (!currentPeriodData || currentPeriodData.length === 0) {
      console.log("No data available for period:", currentPeriodKey);
      return null;
    }

    console.log(
      `Using data for period: ${currentPeriodKey} (${currentPeriodData.length} items)`
    );

    // Extract income statement items
    return currentPeriodData
      .filter(
        (item) =>
          item.statement === "income" || item.statement === "Income Statement"
      )
      .map((item) => {
        // Get account info from the item
        const accountName = item.account_name || item.account || "Unknown";
        const accountType = item.account_type || "Expense";

        // Preserve the original balance/amount value
        const balanceValue = item.balance || item.amount;
        let numericValue: number;

        if (typeof balanceValue === "string") {
          numericValue = parseFloat(balanceValue.replace(/,/g, "")) || 0;
        } else if (typeof balanceValue === "number") {
          numericValue = balanceValue;
        } else {
          numericValue = 0;
        }

        // Get the classification rule
        const ruleCandidates = classificationRules.filter(
          (r) => r.netSuiteType === accountType
        );
        let rule = ruleCandidates.find(
          (r) =>
            !r.isDefault &&
            (accountName || "").toLowerCase().includes(r.name.toLowerCase())
        );
        if (!rule) rule = ruleCandidates.find((r) => r.isDefault);
        if (!rule) {
          console.log(
            "No classification rule found for",
            accountName,
            accountType
          );
          return null;
        }

        // Apply the correct sign based on normal balance
        const signedValue =
          rule.normalBalance === "Credit" ? -numericValue : numericValue;

        return {
          id: item.id || item.account_id || Math.random().toString(),
          account: accountName,
          account_name: accountName,
          amount: signedValue,
          type: rule.name.toLowerCase().includes("income")
            ? "revenue"
            : rule.name.toLowerCase().includes("cost of goods")
            ? "cost_of_goods_sold"
            : "expense",
          date: item.date || new Date().toISOString().split("T")[0],
        };
      })
      .filter(Boolean);
  }, [contextFinancialData, selectedPeriod]);

  // Calculate dynamic metrics from financial data with caching
  const calculatedMetrics = React.useMemo(() => {
    // First try to use contextual data, then fallback to passed financialData, then sample data
    const dataToUse = getCurrentPeriodData
      ? {
          incomeStatement: getCurrentPeriodData as any[],
          balanceSheet: [],
          cashFlow: [],
          period: {
            startDate: selectedPeriod?.month + "/01/" + selectedPeriod?.year,
            endDate: selectedPeriod?.month + "/30/" + selectedPeriod?.year,
            type: selectedPeriod?.viewMode || "monthly",
          },
        }
      : financialData || sampleFinancialData;

    const cacheKey = `metrics-${dataToUse.period.startDate}-${dataToUse.period.type}`;

    return transformDataWithCache(cacheKey, [dataToUse], (data) => {
      const [financial] = data as FinancialData[];

      // Calculate total revenue
      const totalRevenue = financial.incomeStatement
        .filter((item) => item.type === "revenue")
        .reduce((sum, item) => sum + Math.abs(item.amount), 0);

      // Calculate cost of goods sold
      const costOfGoodsSold = financial.incomeStatement
        .filter((item) => item.type === "cost_of_goods_sold")
        .reduce((sum, item) => sum + Math.abs(item.amount), 0);

      // Calculate gross profit
      const grossProfit = totalRevenue - costOfGoodsSold;

      // Calculate gross profit margin using the formula: (Gross Profit / Revenue) * 100
      const grossProfitMarginPercent =
        totalRevenue > 0
          ? ((grossProfit / totalRevenue) * 100).toFixed(1)
          : "0.0";

      // Calculate total expenses (excluding COGS)
      const operatingExpenses = financial.incomeStatement
        .filter((item) => item.type === "expense")
        .reduce((sum, item) => sum + Math.abs(item.amount), 0);

      // Calculate operating income
      const operatingIncome = grossProfit - operatingExpenses;

      // Calculate total assets for ROI (using balance sheet data)
      const totalAssets = financial.balanceSheet
        .filter((item) => item.type === "asset")
        .reduce((sum, item) => sum + item.amount, 0);

      const roiPercent =
        totalAssets > 0
          ? ((operatingIncome / totalAssets) * 100).toFixed(1)
          : "0.0";

      // Format revenue based on magnitude
      let formattedRevenue = "$0";
      if (totalRevenue >= 1000000000) {
        formattedRevenue = `$${(totalRevenue / 1000000000).toFixed(1)}B`;
      } else if (totalRevenue >= 1000000) {
        formattedRevenue = `$${(totalRevenue / 1000000).toFixed(1)}M`;
      } else if (totalRevenue >= 100000) {
        formattedRevenue = `$${Math.round(totalRevenue / 1000)}K`;
      } else if (totalRevenue >= 1000) {
        formattedRevenue = `$${(totalRevenue / 1000).toFixed(1)}K`;
      } else if (totalRevenue > 0) {
        formattedRevenue = `$${totalRevenue.toFixed(0)}`;
      }

      // Calculate YoY growth (placeholder - would need historical data for accurate calculation)
      // For now, use the static value from reportData
      const yoyGrowth = reportData.yoyGrowth;

      console.log("Calculated metrics:", {
        revenue: totalRevenue,
        cogs: costOfGoodsSold,
        grossProfit,
        grossProfitMargin: grossProfitMarginPercent,
        operatingExpenses,
        operatingIncome,
        roi: roiPercent,
      });

      return {
        revenue: formattedRevenue,
        profitMargin: `${grossProfitMarginPercent}%`,
        yoyGrowth: yoyGrowth,
        roi: `${roiPercent}%`,
      };
    });
  }, [getCurrentPeriodData, financialData, reportData, selectedPeriod]);

  const periodType =
    selectedPeriod?.viewMode || financialData?.period.type || "monthly";

  const metricsConfig = [
    {
      key: "q4Revenue" as keyof typeof defaultReportData,
      labelKey: "q4RevenueLabel" as keyof typeof defaultReportData,
      value: calculatedMetrics.revenue,
      label:
        periodType === "monthly"
          ? "Monthly Revenue"
          : periodType === "quarterly"
          ? "Quarterly Revenue"
          : "Annual Revenue",
      icon: DollarSign,
      color: "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20",
    },
    {
      key: "profitMargin" as keyof typeof defaultReportData,
      labelKey: "profitMarginLabel" as keyof typeof defaultReportData,
      value: calculatedMetrics.profitMargin,
      label: "Gross Profit Margin",
      icon: Calculator,
      color: "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20",
    },
    {
      key: "yoyGrowth" as keyof typeof defaultReportData,
      labelKey: "yoyGrowthLabel" as keyof typeof defaultReportData,
      value: calculatedMetrics.yoyGrowth,
      label: reportData.yoyGrowthLabel,
      icon: TrendingUp,
      color: "text-purple-600 bg-purple-50",
    },
    {
      key: "roi" as keyof typeof defaultReportData,
      labelKey: "roiLabel" as keyof typeof defaultReportData,
      value: calculatedMetrics.roi,
      label: reportData.roiLabel,
      icon: Target,
      color: "text-orange-600 bg-orange-50",
    },
  ];

  const hasRealData = !!financialData || !!getCurrentPeriodData;
  const dataSource = getCurrentPeriodData
    ? {
        startDate: selectedPeriod?.month + "/01/" + selectedPeriod?.year,
        endDate: selectedPeriod?.month + "/30/" + selectedPeriod?.year,
      }
    : financialData?.period || sampleFinancialData.period;

  return (
    <div className="report-section">
      <EditableCard
        title={reportData.financialMetricsTitle}
        description={reportData.financialMetricsDescription}
        onTitleChange={(value) =>
          onContentChange("financialMetricsTitle", value)
        }
        onDescriptionChange={(value) =>
          onContentChange("financialMetricsDescription", value)
        }
        isInColumn={isInColumn}
      >
        <div
          className={
            isInColumn
              ? "grid grid-cols-1 gap-3"
              : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
          }
        >
          {metricsConfig.map((metric) => {
            const IconComponent = metric.icon;
            return (
              <Card
                key={metric.key}
                className="border border-border bg-white dark:bg-gray-800"
              >
                <CardContent className={isInColumn ? "p-3" : "p-4"}>
                  <div className="flex items-center justify-between mb-2">
                    <div className={`p-2 rounded-lg ${metric.color}`}>
                      <IconComponent
                        className={isInColumn ? "w-3 h-3" : "w-4 h-4"}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <EditableContent
                      initialValue={metric.label}
                      onSave={(value) =>
                        onContentChange(metric.labelKey, value)
                      }
                      className={
                        isInColumn
                          ? "text-xs font-medium text-muted-foreground"
                          : "text-sm font-medium text-muted-foreground"
                      }
                      richText={false}
                    />
                    <EditableContent
                      initialValue={metric.value}
                      onSave={(value) => onContentChange(metric.key, value)}
                      className={
                        isInColumn
                          ? "text-lg font-bold text-foreground"
                          : "text-2xl font-bold text-foreground"
                      }
                      richText={false}
                      key={`${metric.key}-${dataSource.startDate || "default"}`}
                    />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
        {hasRealData ? (
          <div className="mt-4 text-xs text-muted-foreground text-center">
            Metrics calculated from data for period {dataSource.startDate} to{" "}
            {dataSource.endDate}
          </div>
        ) : (
          <div className="mt-4 text-xs text-muted-foreground text-center">
            Sample metrics shown. Connect your financial data for accurate
            metrics.
          </div>
        )}
      </EditableCard>
    </div>
  );
});
