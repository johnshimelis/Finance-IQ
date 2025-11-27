import React, { useMemo } from "react";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import { EditableKpiCardBlock } from "@/app/components/blocks/types/blocks";
import { Permissions } from "../../types/permissions";
import { useFinanceData } from "../../contexts/FinanceDataContext";
import { getKpiById, KpiFormat } from "../../utils/kpiRegistry";
import {
  resolvePeriodKey,
  resolveComparisonPeriodKey,
  getAvailablePeriodKeys,
} from "../../utils/kpiPeriodUtils";

interface EditableKpiCardBlockComponentProps {
  permissions: Permissions | null;
  block: EditableKpiCardBlock;
  onUpdate: (block: EditableKpiCardBlock) => void;
  onDelete: (blockId: string) => void;
  isSelected?: boolean;
  onSelect?: () => void;
  financialData?: Record<string, any[]> | null;
  loggedIn?: boolean;
  isEditSidebarOpen?: boolean;
  onEditSidebarChange?: (blockId: string | null, isOpen: boolean) => void;
}

// Format value based on format type
function formatValue(
  value: number,
  format: KpiFormat,
  roundToWhole: boolean = false
): string {
  let numValue = value;
  if (roundToWhole) {
    numValue = Math.round(numValue);
  }

  switch (format) {
    case "currency":
      return numValue.toLocaleString(undefined, {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: roundToWhole ? 0 : 2,
      });
    case "percent":
      return `${numValue.toFixed(2)}%`;
    case "days":
      return `${Math.round(numValue)} days`;
    case "times":
      return `${numValue.toFixed(2)} times`;
    default:
      return numValue.toLocaleString(undefined, {
        maximumFractionDigits: roundToWhole ? 0 : 2,
      });
  }
}

// Sparkline component
function Sparkline({ values = [] }: { values: number[] }) {
  if (!values || values.length < 2) {
    return <svg viewBox="0 0 200 48" className="w-full h-12" aria-hidden />;
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const stepX = 200 / (values.length - 1);
  const points = values.map((v, i) => [
    i * stepX,
    46 - ((v - min) / span) * 40,
  ]);
  const pathD = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${p[0]},${p[1]}`)
    .join(" ");
  const areaD = `${pathD} L200,48 L0,48 Z`;

  return (
    <svg className="w-full h-12" preserveAspectRatio="none" aria-hidden>
      <path d={areaD} className="fill-emerald-100 dark:fill-emerald-900/20" />
      <path
        d={pathD}
        className="stroke-emerald-600 dark:stroke-emerald-400"
        strokeWidth={2}
        fill="none"
      />
    </svg>
  );
}

export default function EditableKpiCardBlockComponent({
  permissions,
  block,
  onUpdate,
  onDelete,
  isSelected = false,
  onSelect,
  financialData,
  loggedIn = true,
  isEditSidebarOpen = false,
  onEditSidebarChange,
}: EditableKpiCardBlockComponentProps) {
  const { financialData: contextFinancialData } = useFinanceData();
  const canEdit = permissions?.canEdit;

  // Use prop financialData if provided, otherwise use context
  const dataSource = financialData || contextFinancialData;

  // Get KPI definition
  const kpiDefinition = useMemo(() => {
    return getKpiById(block.kpiId);
  }, [block.kpiId]);

  // Resolve current period key
  const currentPeriodKey = useMemo(() => {
    if (!dataSource) return null;
    return resolvePeriodKey(block.periodType, dataSource);
  }, [block.periodType, dataSource]);

  // Get current period data
  const currentPeriodData = useMemo(() => {
    if (!currentPeriodKey || !dataSource) return [];
    return dataSource[currentPeriodKey] || [];
  }, [currentPeriodKey, dataSource]);

  // Calculate current KPI value
  const currentValue = useMemo(() => {
    if (!kpiDefinition || currentPeriodData.length === 0) return 0;

    // Handle special cases that need previous period
    if (kpiDefinition.id === "net-cash-flow") {
      // For display, show current cash value (will calculate change in comparison)
      const cashOnHandKpi = getKpiById("cash-on-hand");
      if (cashOnHandKpi) {
        const value = cashOnHandKpi.calculate(currentPeriodData);
        return block.roundToWholeNumber ? Math.round(value) : value;
      }
      return 0;
    } else if (kpiDefinition.id === "revenue-growth") {
      // For display, show current revenue value (will calculate growth in comparison)
      const revenueKpi = getKpiById("revenue");
      if (revenueKpi) {
        const value = revenueKpi.calculate(currentPeriodData);
        return block.roundToWholeNumber ? Math.round(value) : value;
      }
      return 0;
    }

    const value = kpiDefinition.calculate(currentPeriodData);
    return block.roundToWholeNumber ? Math.round(value) : value;
  }, [kpiDefinition, currentPeriodData, block.roundToWholeNumber]);

  // Resolve comparison period key
  const comparisonPeriodKey = useMemo(() => {
    if (
      !block.showComparative ||
      !block.comparisonPeriodType ||
      !currentPeriodKey ||
      !dataSource
    ) {
      return null;
    }
    return resolveComparisonPeriodKey(
      currentPeriodKey,
      block.comparisonPeriodType as any,
      dataSource
    );
  }, [
    block.showComparative,
    block.comparisonPeriodType,
    currentPeriodKey,
    dataSource,
  ]);

  // Get comparison period data
  const comparisonPeriodData = useMemo(() => {
    if (!comparisonPeriodKey || !dataSource) return [];
    return dataSource[comparisonPeriodKey] || [];
  }, [comparisonPeriodKey, dataSource]);

  // Calculate comparison value and percentage change
  const comparisonData = useMemo(() => {
    if (
      !kpiDefinition ||
      !comparisonPeriodData.length ||
      !block.showComparative
    ) {
      return null;
    }

    let comparisonValue = 0;

    if (kpiDefinition.id === "net-cash-flow") {
      // Net cash flow = current - previous
      const cashOnHandKpi = getKpiById("cash-on-hand");
      if (!cashOnHandKpi) return null;
      const current = cashOnHandKpi.calculate(currentPeriodData);
      const previous = cashOnHandKpi.calculate(comparisonPeriodData);
      comparisonValue = current - previous;
      return {
        value: comparisonValue,
        percentageChange:
          previous !== 0
            ? ((current - previous) / Math.abs(previous)) * 100
            : 0,
        isPositive: comparisonValue >= 0,
      };
    } else if (kpiDefinition.id === "revenue-growth") {
      // Revenue growth percentage
      const revenueKpi = getKpiById("revenue");
      if (!revenueKpi) return null;
      const current = revenueKpi.calculate(currentPeriodData);
      const previous = revenueKpi.calculate(comparisonPeriodData);
      comparisonValue =
        previous !== 0 ? ((current - previous) / previous) * 100 : 0;
      return {
        value: comparisonValue,
        percentageChange: comparisonValue,
        isPositive: comparisonValue >= 0,
      };
    } else {
      const previous = kpiDefinition.calculate(comparisonPeriodData);
      comparisonValue = previous;
      const percentageChange =
        previous !== 0
          ? ((currentValue - previous) / Math.abs(previous)) * 100
          : 0;
      return {
        value: previous,
        percentageChange,
        isPositive: percentageChange >= 0,
      };
    }
  }, [
    kpiDefinition,
    comparisonPeriodData,
    currentValue,
    currentPeriodData,
    block.showComparative,
  ]);

  // Generate sparkline data
  const sparklineData = useMemo(() => {
    if (!block.showSparkline || !dataSource || !kpiDefinition) return [];

    const periodKeys = getAvailablePeriodKeys(dataSource);
    if (periodKeys.length < 2) return [];

    // Get last 12-15 periods
    const periodsToUse = periodKeys.slice(-15);
    const values: number[] = [];

    periodsToUse.forEach((key) => {
      const periodData = dataSource[key] || [];
      if (periodData.length > 0) {
        const value = kpiDefinition.calculate(periodData);
        values.push(value);
      }
    });

    return values;
  }, [block.showSparkline, dataSource, kpiDefinition]);

  // Format the display value
  const displayValue = useMemo(() => {
    if (!kpiDefinition) return "N/A";
    return formatValue(
      currentValue,
      kpiDefinition.format,
      block.roundToWholeNumber
    );
  }, [currentValue, kpiDefinition, block.roundToWholeNumber]);

  // Format comparison text
  const comparisonText = useMemo(() => {
    if (!comparisonData || !block.showComparative) return null;

    const absPercentage = Math.abs(comparisonData.percentageChange);
    const direction = comparisonData.isPositive ? "up" : "down";
    const symbol = comparisonData.isPositive ? "▲" : "▼";
    const colorClass = comparisonData.isPositive
      ? "text-emerald-600 dark:text-emerald-400"
      : "text-red-600 dark:text-red-400";

    return {
      text: `${symbol}${absPercentage.toFixed(1)}%`,
      direction,
      colorClass,
      note: "from last period",
    };
  }, [comparisonData, block.showComparative]);

  if (!kpiDefinition) {
    return (
      <div className="rounded-xl p-5 shadow-sm border border-border bg-card">
        <div className="text-sm text-muted-foreground">
          KPI not found: {block.kpiId}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl p-5 shadow-sm border border-border bg-card">
      {/* Title */}
      <div className="text-xs border-b border-border font-semibold tracking-wider text-muted-foreground uppercase mb-2">
        {block.title || kpiDefinition.label.toUpperCase()}
      </div>

      {/* Key Number */}
      <div className="mt-2 text-3xl font-semibold text-foreground">
        {displayValue}
      </div>

      {/* Comparative Metric */}
      {comparisonText && (
        <div className="mt-2 flex items-center gap-2 text-sm">
          <span
            className={`inline-flex items-center gap-1 ${comparisonText.colorClass}`}
          >
            {comparisonText.direction === "up" ? (
              <ArrowUpRight className="h-4 w-4" />
            ) : (
              <ArrowDownRight className="h-4 w-4" />
            )}
            {comparisonText.text}
          </span>
          <span className="text-muted-foreground">{comparisonText.note}</span>
        </div>
      )}

      {/* Description */}
      {block.showDescription && block.description && (
        <div className="mt-4 text-sm text-muted-foreground">
          {block.description}
        </div>
      )}

      {/* Sparkline */}
      {block.showSparkline && (
        <div className="mt-4 border-t border-border pt-3">
          <Sparkline values={sparklineData} />
        </div>
      )}
    </div>
  );
}
