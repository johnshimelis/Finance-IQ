import React, { useMemo, useEffect } from "react";
import { useAutoHeight } from "../../hooks/useAutoHeight";
import { Block } from "../../types/blocks";

interface AutoHeightBlockWrapperProps {
  block: Block;
  children: React.ReactNode;
  onHeightChange: (blockId: string, gridUnits: number) => void;
  rowHeight: number;
  marginY: number;
  enabled?: boolean;
  className?: string;
}

// Map block types to content types for auto-height
const getContentTypeFromBlockType = (
  blockType: string
): "text" | "chart" | "table" | "media" | "mixed" => {
  const chartTypes = [
    "revenueChart",
    "cogsChart",
    "expensesChart",
    "glAccountChart",
    "profitabilityGraph",
    "classificationChart",
    "pieChart",
    "graph",
    "kpiProfitabilityChart",
    "kpiLiquidityChart",
    "kpiEfficiencyChart",
    "glRevenueVsExpensesChart",
  ];
  const tableTypes = [
    "quarterlyTable",
    "incomeStatement",
    "balanceSheet",
    "cashFlow",
    "kpiResults",
    "kpiProfitabilityTable",
    "kpiLiquidityTable",
    "kpiEfficiencyTable",
  ];
  const mediaTypes = ["media", "gridMedia"];
  const textTypes = ["text", "futureOutlook", "banner", "footer"];
  const mixedTypes = [
    "columnWrapper",
    "metrics",
    "groupedMetrics",
    "financialAnalysis",
    "glAccountComparison",
    "glExpensesAnalysis",
    "executiveSummary",
    "kpiResults",
  ];

  if (chartTypes.includes(blockType)) return "chart";
  if (tableTypes.includes(blockType)) return "table";
  if (mediaTypes.includes(blockType)) return "media";
  if (textTypes.includes(blockType)) return "text";
  if (mixedTypes.includes(blockType)) return "mixed";

  return "mixed"; // Default fallback
};

export const AutoHeightBlockWrapper: React.FC<AutoHeightBlockWrapperProps> = ({
  block,
  children,
  onHeightChange,
  rowHeight = 100,
  marginY = 16,
  enabled = true,
  className = "",
}) => {
  const contentType = useMemo(
    () => getContentTypeFromBlockType(block.type),
    [block.type]
  );

  // Block options for constraints (imported from blockOptions in BlockEditor)
  const blockOptions = useMemo(() => {
    const chartTypes = [
      "revenueChart",
      "cogsChart",
      "expensesChart",
      "glAccountChart",
      "profitabilityGraph",
      "classificationChart",
      "pieChart",
      "graph",
      "kpiProfitabilityChart",
      "kpiLiquidityChart",
      "kpiEfficiencyChart",
      "glRevenueVsExpensesChart",
    ];
    const tableTypes = [
      "quarterlyTable",
      "incomeStatement",
      "balanceSheet",
      "cashFlow",
      "kpiResults",
      "kpiProfitabilityTable",
      "kpiLiquidityTable",
      "kpiEfficiencyTable",
    ];

    if (chartTypes.includes(block.type)) {
      // Charts can need more space when legends/tooltips are enabled
      return { minHeight: 2, maxHeight: 24 };
    }
    if (tableTypes.includes(block.type)) {
      // Cash flow needs more height due to expandable sections
      if (block.type === "cashFlow") {
        return { minHeight: 2, maxHeight: 35 };
      }
      // KPI tables can be very tall (many rows/months)
      if (
        block.type === "kpiProfitabilityTable" ||
        block.type === "kpiLiquidityTable" ||
        block.type === "kpiEfficiencyTable"
      ) {
        return { minHeight: 2, maxHeight: 36 };
      }
      return { minHeight: 2, maxHeight: 24 };
    }
    if (block.type === "columnWrapper") {
      return { minHeight: 2, maxHeight: 12 };
    }
    if (block.type === "text") {
      return { minHeight: 2, maxHeight: 10 };
    }
    if (
      block.type === "metrics" ||
      block.type === "individualMetric" ||
      block.type === "groupedMetrics"
    ) {
      return { minHeight: 2, maxHeight: 8 };
    }
    if (block.type === "kpiResults") {
      return { minHeight: 2, maxHeight: 18 };
    }
    if (block.type === "executiveSummary") {
      return { minHeight: 2, maxHeight: 25 };
    }
    if (block.type === "futureOutlook") {
      return { minHeight: 1, maxHeight: 15 };
    }
    return { minHeight: 2, maxHeight: 20 };
  }, [block.type]);

  const { ref, triggerRecalculation } = useAutoHeight(
    (gridUnits) => onHeightChange(block.id, gridUnits),
    {
      contentType,
      rowHeight,
      marginY,
      minHeight: blockOptions.minHeight,
      maxHeight: blockOptions.maxHeight,
      enabled,
    },
    // Disable content-based triggers for metrics to prevent disrupting manual arrangements
    block.type === "metrics"
      ? []
      : [
          (block as any).data,
          (block as any).title,
          (block as any).metrics,
          (block as any).items,
          (block as any).metricsToShow,
        ]
  );

  // Listen for manual recalculation triggers from BlockEditor
  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const handleManualRecalc = (event: CustomEvent) => {
      // Trigger for any manual recalculation event
      
      triggerRecalculation();
    };

    // Listen for custom recalculation events
    element.addEventListener(
      "force-remeasure",
      handleManualRecalc as EventListener
    );

    return () => {
      element.removeEventListener(
        "force-remeasure",
        handleManualRecalc as EventListener
      );
    };
  }, [ref, block.id, triggerRecalculation]);

  return (
    <div ref={ref} className={className} data-block-id={block.id}>
      {children}
    </div>
  );
};
