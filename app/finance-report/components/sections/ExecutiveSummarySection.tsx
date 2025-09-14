import React, { useMemo, useState, useCallback } from "react";
import EditableCard from "../EditableCard";
import EditableContent from "../EditableContent";
import { defaultReportData } from "../../constants/reportTemplate";
import { useFinanceData } from "../../contexts/FinanceDataContext";
import ExecutiveSummary from "./ExecutiveSummary";
import { SummaryItem } from "./ExecutiveSummary";
import { calculateFinancialMetrics } from "@/utils/financialCalculations";

interface ExecutiveSummarySectionProps {
  reportData: typeof defaultReportData;
  onContentChange: (
    field: keyof typeof defaultReportData,
    value: string
  ) => void;
  isInColumn?: boolean;
  selectedPeriod?: any;
  onItemsChange?: (items: SummaryItem[]) => void;
  initialItems?: SummaryItem[];
  loggedIn?: boolean;
  canEdit?: boolean;
  permissions?: any;
}

export default function ExecutiveSummarySection({
  canEdit,
  loggedIn = true,
  reportData,
  onContentChange,
  isInColumn = false,
  selectedPeriod,
  onItemsChange,
  initialItems,
  permissions,
}: ExecutiveSummarySectionProps) {
  const { financialData: contextFinancialData } = useFinanceData();

  // Generate executive summary items based on financial data
  const baseSummaryItems = useMemo((): SummaryItem[] => {
    // Check if we should use saved items or calculate new ones
    // For owners: always try to calculate new data for the selected period
    // For invited users: use saved items since they don't have financial data access
    const isOwner = permissions?.canEdit;
    const shouldUseSavedItems =
      !isOwner || !contextFinancialData || !selectedPeriod;

    console.log("Executive Summary: Data source decision:", {
      isOwner,
      hasFinancialData: !!contextFinancialData,
      hasSelectedPeriod: !!selectedPeriod,
      hasInitialItems: !!initialItems?.length,
      shouldUseSavedItems,
      willCalculateNew: !shouldUseSavedItems,
    });

    if (shouldUseSavedItems && initialItems && initialItems.length > 0) {
      console.log(
        "Executive Summary: Using saved items (invited user or no financial data)"
      );
      return initialItems;
    }

    if (!contextFinancialData || !selectedPeriod) {
      // Fallback data when no financial data is available and no saved items exist
      return [
        {
          id: "revenue",
          label: "REVENUE",
          title: "Revenue $1,152,583",
          subtitle: "(Last month $900,457)",
          description:
            "Positive trend upwards with strong growth in core services.",
          trend: "up",
          icon: "DollarSign",
        },
        {
          id: "profitability",
          label: "PROFITABILITY",
          title: "Profitability Ratio -15.31%",
          subtitle: "(Last month -34.47%)",
          description:
            "Positive trend upwards. Strategies to improve profitability include: increasing price, increasing sales volume, reducing cost of sales and reducing operating expenses.",
          trend: "up",
          icon: "TrendingUp",
        },
        {
          id: "working-capital",
          label: "WORKING CAPITAL",
          title: "Cash Conversion Cycle -7 days",
          subtitle: "(Last month -31 days)",
          description:
            "Negative trend upwards. Strategies to improve cash conversion include: collecting debt faster, reducing inventory levels, billing work in progress faster and paying creditors slower.",
          trend: "down",
          icon: "Wallet",
        },
        {
          id: "cash-flow",
          label: "CASH FLOW",
          title: "Free Cash Flow ($648,967)",
          description:
            "Free Cash Flow is negative. After paying its operating expenses and capital expenditure investments the business has not generated positive cash flow.",
          trend: "down",
          icon: "PiggyBank",
        },
        {
          id: "marginal-cash-flow",
          label: "MARGINAL CASH FLOW",
          title: "Net Variable Cash Flow 35.91%",
          description:
            "Net variable cash flow is positive. The business will generate cash from each additional $1 of products or services that the business sells.",
          trend: "up",
          icon: "Scale",
        },
        {
          id: "debt",
          label: "DEBT",
          title: "Net Debt $2,102,460",
          subtitle: "(Last month $1,560,778)",
          description: "Net debt levels have risen.",
          trend: "down",
          icon: "Landmark",
        },
        {
          id: "coverage",
          label: "COVERAGE",
          title: "Interest Cover -60.93 times",
          description:
            "Operating profits are insufficient to cover interest payments.",
          trend: "down",
          icon: "ShieldCheck",
        },
      ];
    }

    // Build period keys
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
    const getPeriodKey = (period: any): string => {
      if (!period) return "";
      if (period.viewMode === "quarterly") {
        const quarterStartMonths = { 1: 0, 2: 3, 3: 6, 4: 9 };
        return `${
          monthNames[quarterStartMonths[period.activeQuarter as 1 | 2 | 3 | 4]]
        }-${period.year}`;
      }
      return `${monthNames[parseInt(period.month) - 1]}-${period.year}`;
    };
    const getPrevPeriod = (period: any): { month: string; year: string } => {
      const m = parseInt(period.month);
      const y = parseInt(period.year);
      const prevM = m === 1 ? 12 : m - 1;
      const prevY = m === 1 ? y - 1 : y;
      return {
        month: prevM.toString().padStart(2, "0"),
        year: prevY.toString(),
      };
    };

    const currentKey = getPeriodKey(selectedPeriod);
    const currentData = (contextFinancialData as any)?.[currentKey] || [];
    const prev = getPrevPeriod(selectedPeriod);
    const prevKey = `${monthNames[parseInt(prev.month) - 1]}-${prev.year}`;
    const prevData = (contextFinancialData as any)?.[prevKey] || [];

    // Compute metrics
    const currMetrics =
      Array.isArray(currentData) && currentData.length > 0
        ? calculateFinancialMetrics(currentData as any)
        : null;
    const prevMetrics =
      Array.isArray(prevData) && prevData.length > 0
        ? calculateFinancialMetrics(prevData as any)
        : null;

    if (!currMetrics) {
      // If we have saved items and no data for the new period, fall back to saved data
      if (initialItems && initialItems.length > 0) {
        console.log(
          "Executive Summary: No data for new period, falling back to saved data"
        );
        return initialItems;
      }

      // For owners, show no data message since they can change the period
      // For invited users, this shouldn't happen since they use saved data
      return [
        {
          id: "no-data",
          label: "NO DATA",
          title: "No financial data available",
          description:
            "Please select a period with available financial data to view the executive summary.",
          trend: "neutral",
          icon: "TrendingUp",
        },
      ] as any;
    }

    const formatCurrency = (value: number): string =>
      `$${(value || 0).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

    const netDebt =
      (currMetrics.shortTermDebt || 0) +
      (currMetrics.longTermDebt || 0) -
      (currMetrics.cashAndEquivalents || 0);
    const prevRevenue = prevMetrics?.revenue ?? undefined;
    const prevNetDebt = prevMetrics
      ? prevMetrics.shortTermDebt +
        prevMetrics.longTermDebt -
        prevMetrics.cashAndEquivalents
      : undefined;
    const coverageTrendCalc: "up" | "down" =
      (currMetrics.operatingProfit || 0) > 0 ? "up" : "down";

    const items: SummaryItem[] = [
      {
        id: "revenue",
        label: "REVENUE",
        title: `Revenue ${formatCurrency(currMetrics.revenue)}`,
        subtitle:
          prevRevenue !== undefined
            ? `(Last month ${formatCurrency(prevRevenue)})`
            : undefined,
        description:
          currMetrics.revenue > 0
            ? "Revenue generated for the selected period."
            : "No revenue recorded for the selected period.",
        trend: currMetrics.revenue >= (prevRevenue || 0) ? "up" : "down",
        icon: "DollarSign",
      },
      {
        id: "profitability",
        label: "PROFITABILITY",
        title: `Profitability Ratio ${currMetrics.grossProfitMargin.toFixed(
          1
        )}%`,
        subtitle: "(Gross Profit Margin)",
        description:
          currMetrics.grossProfitMargin > 0
            ? "Positive margin indicates healthy operations."
            : "Negative margin suggests cost control challenges.",
        trend:
          currMetrics.grossProfitMargin >= (prevMetrics?.grossProfitMargin || 0)
            ? "up"
            : "down",
        icon: "TrendingUp",
      },
      {
        id: "working-capital",
        label: "WORKING CAPITAL",
        title: `Cash Conversion Cycle ${Math.round(
          currMetrics.cashConversionCycle
        )} days`,
        subtitle: prevMetrics
          ? `(Last month ${Math.round(prevMetrics.cashConversionCycle)} days)`
          : undefined,
        description:
          "Cash conversion cycle indicates how quickly investments turn into cash.",
        trend:
          currMetrics.cashConversionCycle <=
          (prevMetrics?.cashConversionCycle || Infinity)
            ? "up"
            : "down",
        icon: "Wallet",
      },
      {
        id: "cash-flow",
        label: "CASH FLOW",
        title: `Operating Profit ${formatCurrency(
          currMetrics.operatingProfit
        )}`,
        subtitle: "(Proxy for operating cash flow)",
        description:
          currMetrics.operatingProfit > 0
            ? "Positive operating performance."
            : "Negative operating performance.",
        trend:
          currMetrics.operatingProfit >= (prevMetrics?.operatingProfit || 0)
            ? "up"
            : "down",
        icon: "PiggyBank",
      },
      {
        id: "marginal-cash-flow",
        label: "MARGINAL CASH FLOW",
        title: `Net Profit Margin ${currMetrics.netProfitMargin.toFixed(2)}%`,
        subtitle: "(Proxy for marginal cash flow)",
        description:
          "Net profit margin as a proxy when detailed variable cash flow is unavailable.",
        trend:
          currMetrics.netProfitMargin >= (prevMetrics?.netProfitMargin || 0)
            ? "up"
            : "down",
        icon: "Scale",
      },
      {
        id: "debt",
        label: "DEBT",
        title: `Net Debt ${formatCurrency(netDebt)}`,
        subtitle:
          prevNetDebt !== undefined
            ? `(Last month ${formatCurrency(prevNetDebt)})`
            : undefined,
        description: "Net debt equals total debt minus cash & equivalents.",
        trend: netDebt <= (prevNetDebt || netDebt) ? "up" : "down",
        icon: "Landmark",
      },
      {
        id: "coverage",
        label: "COVERAGE",
        title: `Interest Cover N/A`,
        subtitle: "(Insufficient interest data)",
        description:
          "Interest coverage requires interest expense, which is not available in the current dataset.",
        trend: coverageTrendCalc,
        icon: "ShieldCheck",
      },
    ];

    return items;
  }, [contextFinancialData, selectedPeriod, initialItems]);

  // State for editable summary items
  const [summaryItems, setSummaryItems] = useState<SummaryItem[]>(() => {
    if (initialItems && initialItems.length > 0) return initialItems;
    return baseSummaryItems;
  });

  // Update function for individual items
  const handleItemUpdate = useCallback(
    (
      itemId: string,
      field: "title" | "subtitle" | "description",
      value: string
    ) => {
      setSummaryItems((prevItems) => {
        const updated = prevItems.map((item) =>
          item.id === itemId ? { ...item, [field]: value } : item
        );
        // Guard redundant parent updates
        try {
          if (JSON.stringify(prevItems) !== JSON.stringify(updated)) {
            onItemsChange?.(updated);
          }
        } catch {
          onItemsChange?.(updated);
        }
        return updated;
      });
    },
    [onItemsChange]
  );

  // Sync with base items when financial data changes
  React.useEffect(() => {
    // Update items when baseSummaryItems changes (e.g., when period changes)
    // This ensures Executive Summary blocks stay in sync with the selected period
    try {
      if (JSON.stringify(summaryItems) !== JSON.stringify(baseSummaryItems)) {
        console.log(
          "Executive Summary: Updating items due to period/financial data change"
        );
        setSummaryItems(baseSummaryItems);
        onItemsChange?.(baseSummaryItems);
      }
    } catch {
      setSummaryItems(baseSummaryItems);
      onItemsChange?.(baseSummaryItems);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseSummaryItems]);

  // Ensure items are saved to the block when it's first created and has no items
  React.useEffect(() => {
    if (
      baseSummaryItems &&
      baseSummaryItems.length > 0 &&
      (!initialItems || initialItems.length === 0)
    ) {
      onItemsChange?.(baseSummaryItems);
    }
  }, [baseSummaryItems, initialItems, onItemsChange]);

  // Trigger auto-height recalculation when items change
  React.useEffect(() => {
    console.log(
      "[ExecutiveSummary] Items changed, triggering auto-height:",
      summaryItems.length
    );
    const timeoutId = setTimeout(() => {
      const event = new CustomEvent("force-remeasure", {
        detail: { reason: "content-change" },
      });

      const blockContainer = document.querySelector(
        '[data-content="executive-summary-section"]'
      );
      if (blockContainer) {
        const blockElement = blockContainer.closest("[data-block-id]");
        if (blockElement) {
          console.log(
            "[ExecutiveSummary] Dispatching event to block:",
            blockElement.getAttribute("data-block-id")
          );
          blockElement.dispatchEvent(event);
        } else {
          console.log("[ExecutiveSummary] No block element found");
        }
      } else {
        console.log("[ExecutiveSummary] No block container found");
      }
    }, 100);

    return () => clearTimeout(timeoutId);
  }, [summaryItems]);

  return (
    <div className="report-section" data-content="executive-summary-section">
      <EditableCard
        title={reportData.executiveSummaryTitle}
        description={reportData.executiveSummaryDescription}
        onTitleChange={(value) =>
          onContentChange("executiveSummaryTitle", value)
        }
        onDescriptionChange={(value) =>
          onContentChange("executiveSummaryDescription", value)
        }
        isInColumn={isInColumn}
        loggedIn={loggedIn}
        canEdit={canEdit}
      >
        <div className={isInColumn ? "text-sm w-full" : "w-full text-base"}>
          <ExecutiveSummary
            canEdit={canEdit}
            loggedIn={loggedIn}
            heading={reportData.executiveSummaryTitle || "Executive Summary"}
            items={summaryItems}
            className={isInColumn ? "text-sm" : ""}
            isEditable={true}
            onItemUpdate={handleItemUpdate}
          />
        </div>
      </EditableCard>
    </div>
  );
}
