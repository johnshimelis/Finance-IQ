import React, { useMemo, useEffect } from "react";
import { KpiResultsBlock } from "../../types/blocks";
import KpiResults from "../sections/KpiResults";
import EditableContent from "../EditableContent";
import { Button } from "@/components/ui/button";
import { Trash2, GripVertical } from "lucide-react";
import { useFinanceData } from "../../contexts/FinanceDataContext";
import { calculateFinancialMetrics } from "@/utils/financialCalculations";
import { Permissions } from "../../types/permissions";

interface KpiResultsBlockComponentProps {
  permissions: Permissions | null;
  loggedIn?: boolean;
  block: KpiResultsBlock;
  onUpdate: (block: KpiResultsBlock) => void;
  onDelete: (blockId: string) => void;
  isSelected?: boolean;
  onSelect?: () => void;
  onDragStart?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
  isDragging?: boolean;
  isInColumn?: boolean;
  reportData: any;
  onContentChange: (field: string, value: string) => void;
  financialData: any;
  selectedPeriod: any;
}

export default function KpiResultsBlockComponent({
  permissions,
  loggedIn = true,
  block,
  onUpdate,
  onDelete,
  isSelected = false,
  onSelect,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging = false,
  isInColumn = false,
  reportData,
  onContentChange,
  financialData,
  selectedPeriod,
}: KpiResultsBlockComponentProps) {
  const { financialData: contextFinancialData } = useFinanceData();
  const canEdit = permissions?.canEdit;

  // Calculate KPI items from financial data
  const computedItems = useMemo(() => {
    console.log(
      "KPI Results: Recalculating computed items for period:",
      selectedPeriod
    );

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
    const getKey = (period: any): string => {
      if (!period) return "";
      if (period.viewMode === "quarterly") {
        const qStart = { 1: 0, 2: 3, 3: 6, 4: 9 } as const;
        return `${monthNames[qStart[period.activeQuarter as 1 | 2 | 3 | 4]]}-${
          period.year
        }`;
      }
      return `${monthNames[parseInt(period.month) - 1]}-${period.year}`;
    };

    const getPrev = (p: any) => {
      const m = parseInt(p.month);
      const y = parseInt(p.year);
      const pm = m === 1 ? 12 : m - 1;
      const py = m === 1 ? y - 1 : y;
      return {
        month: pm.toString().padStart(2, "0"),
        year: py.toString(),
        viewMode: "monthly",
      };
    };

    const getLastNPeriods = (p: any, n: number) => {
      const periods: any[] = [];
      let cur = { ...p };
      for (let i = 0; i < n; i++) {
        periods.unshift({ ...cur });
        cur = getPrev(cur);
      }
      return periods;
    };

    const key = getKey(selectedPeriod);
    const data = (contextFinancialData as any)?.[key] || [];
    const prev = getPrev(selectedPeriod);
    const pkey = getKey(prev);
    const pdata = (contextFinancialData as any)?.[pkey] || [];

    const curr =
      Array.isArray(data) && data.length > 0
        ? calculateFinancialMetrics(data as any)
        : null;
    const prevm =
      Array.isArray(pdata) && pdata.length > 0
        ? calculateFinancialMetrics(pdata as any)
        : null;

    if (!curr) return [];

    const getSparkline = (
      selector: (m: ReturnType<typeof calculateFinancialMetrics>) => number
    ): number[] => {
      const periods = getLastNPeriods(selectedPeriod, 12);
      const values: number[] = [];
      periods.forEach((per) => {
        const k = getKey(per);
        const d = (contextFinancialData as any)?.[k] || [];
        if (Array.isArray(d) && d.length > 0) {
          const mets = calculateFinancialMetrics(d as any);
          values.push(selector(mets));
        }
      });
      return values;
    };

    const dio = (m: ReturnType<typeof calculateFinancialMetrics>) =>
      m.cogs > 0 ? m.inventory / (m.cogs / 365) : 0;
    const dpo = (m: ReturnType<typeof calculateFinancialMetrics>) =>
      m.cogs > 0 ? m.accountsPayable / (m.cogs / 365) : 0;
    const assetTurnover = (m: ReturnType<typeof calculateFinancialMetrics>) =>
      m.totalAssets > 0 ? m.revenue / m.totalAssets : 0;

    const kpis = [
      {
        id: "total-revenue",
        label: "TOTAL REVENUE",
        value: curr.revenue,
        format: "currency" as const,
        sparkline: getSparkline((m) => m.revenue),
        delta: prevm
          ? {
              value: `${Math.round(
                ((curr.revenue - prevm.revenue) / (prevm.revenue || 1)) * 100
              )}%`,
              direction:
                curr.revenue >= prevm.revenue
                  ? ("up" as const)
                  : ("down" as const),
              tone:
                curr.revenue >= prevm.revenue
                  ? ("positive" as const)
                  : ("negative" as const),
              note: "from last month",
            }
          : undefined,
      },
      {
        id: "gross-margin",
        label: "GROSS PROFIT MARGIN (%)",
        value: parseFloat(curr.grossProfitMargin.toFixed(2)),
        format: "percent" as const,
        sparkline: getSparkline((m) =>
          parseFloat(m.grossProfitMargin.toFixed(2))
        ),
        delta: prevm
          ? {
              value: `${(
                curr.grossProfitMargin - prevm.grossProfitMargin
              ).toFixed(2)}%`,
              direction:
                curr.grossProfitMargin >= prevm.grossProfitMargin
                  ? ("up" as const)
                  : ("down" as const),
              tone:
                curr.grossProfitMargin >= prevm.grossProfitMargin
                  ? ("positive" as const)
                  : ("negative" as const),
              note: "from last month",
            }
          : undefined,
      },
      {
        id: "npatm",
        label: "NET PROFIT AFTER TAX MARGIN",
        value: parseFloat(curr.netProfitMargin.toFixed(2)),
        format: "percent" as const,
        sparkline: getSparkline((m) =>
          parseFloat(m.netProfitMargin.toFixed(2))
        ),
        delta: prevm
          ? {
              value: `${(curr.netProfitMargin - prevm.netProfitMargin).toFixed(
                2
              )}%`,
              direction:
                curr.netProfitMargin >= prevm.netProfitMargin
                  ? ("up" as const)
                  : ("down" as const),
              tone:
                curr.netProfitMargin >= prevm.netProfitMargin
                  ? ("positive" as const)
                  : ("negative" as const),
              note: "from last month",
            }
          : undefined,
      },
      {
        id: "cash-on-hand",
        label: "CASH ON HAND",
        value: curr.cashAndEquivalents,
        format: "currency" as const,
        sparkline: getSparkline((m) => m.cashAndEquivalents),
        delta: undefined,
      },
      {
        id: "ar-days",
        label: "ACCOUNTS RECEIVABLE DAYS",
        value: curr.arDays,
        format: "days" as const,
        sparkline: getSparkline((m) => m.arDays),
        delta: prevm
          ? {
              value: `${(curr.arDays - prevm.arDays).toFixed(0)}`,
              direction:
                curr.arDays <= prevm.arDays
                  ? ("down" as const)
                  : ("up" as const),
              tone:
                curr.arDays <= prevm.arDays
                  ? ("positive" as const)
                  : ("negative" as const),
              note: "from last month",
            }
          : undefined,
      },
      {
        id: "inventory-days",
        label: "INVENTORY DAYS",
        value: Math.round(dio(curr) || 0),
        format: "days" as const,
        sparkline: getSparkline((m) => Math.round(dio(m) || 0)),
        delta: undefined,
      },
      {
        id: "ap-days",
        label: "ACCOUNTS PAYABLE DAYS",
        value: Math.round(dpo(curr) || 0),
        format: "days" as const,
        sparkline: getSparkline((m) => Math.round(dpo(m) || 0)),
        delta: undefined,
      },
      {
        id: "asset-turnover",
        label: "ASSET TURNOVER",
        value: parseFloat(assetTurnover(curr).toFixed(2)),
        format: "times" as const,
        decimals: 2,
        sparkline: getSparkline((m) => parseFloat(assetTurnover(m).toFixed(2))),
        delta: undefined,
      },
    ];

    return kpis;
  }, [contextFinancialData, selectedPeriod]);

  // Auto-save computed items to the block when they change
  useEffect(() => {
    if (
      computedItems &&
      computedItems.length > 0 &&
      (!block.items || block.items.length === 0)
    ) {
      console.log("Auto-saving KPI items to block:", computedItems);
      onUpdate({ ...block, items: computedItems });
    }
  }, [computedItems, block.items, onUpdate, block]);

  // Update block items when computed items change due to period changes
  useEffect(() => {
    console.log(
      "KPI Results: Checking for updates - computedItems length:",
      computedItems.length,
      "block has items:",
      !!(block.items && block.items.length > 0)
    );

    if (
      computedItems &&
      computedItems.length > 0 &&
      block.items &&
      Array.isArray(block.items) &&
      block.items.length > 0
    ) {
      const hasChanges =
        JSON.stringify(computedItems) !== JSON.stringify(block.items);
      console.log("KPI Results: Checking for changes:", hasChanges);

      if (hasChanges) {
        console.log(
          "KPI Results: Updating block items due to period change:",
          computedItems
        );
        onUpdate({ ...block, items: computedItems });
      }
    }
  }, [computedItems, block.items, onUpdate, block]);

  // Determine which items to render
  const itemsToRender =
    block.items && Array.isArray(block.items) && block.items.length > 0
      ? block.items
      : computedItems;

  console.log("KPI Results Block Debug:", {
    blockId: block.id,
    hasSavedItems: !!(block.items && block.items.length > 0),
    savedItemsCount: block.items?.length || 0,
    hasComputedItems: !!(computedItems && computedItems.length > 0),
    computedItemsCount: computedItems?.length || 0,
    itemsToRenderCount: itemsToRender.length,
    itemsToRender: itemsToRender,
  });

  return (
    <div
      data-block-id={block.id}
      className={`group relative w-full h-full ${
        isDragging ? "opacity-50" : ""
      }`}
      onClick={onSelect}
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="mb-6">
            <h3
              className={`font-bold text-foreground ${
                isInColumn
                  ? "text-lg @sm:text-xl @md:text-2xl"
                  : "text-xl @sm:text-2xl @md:text-3xl"
              }`}
            >
              <EditableContent
                loggedIn={loggedIn}
                canEdit={canEdit}
                initialValue={block.title || "KPI Results"}
                onSave={(value) => onUpdate({ ...block, title: value })}
                className={
                  isInColumn
                    ? "text-sm @sm:text-base @md:text-lg font-semibold"
                    : "text-lg @sm:text-xl @md:text-2xl font-semibold"
                }
                isTitle={true}
                richText={true}
              />
            </h3>
            <hr className="my-1 border-t-2 border-border" />
            <div
              className={`text-muted-foreground mt-2 ${
                isInColumn ? "text-xs @sm:text-sm" : "text-sm @sm:text-base"
              }`}
            >
              <EditableContent
                canEdit={canEdit}
                loggedIn={loggedIn}
                initialValue={
                  block.description ||
                  "Comprehensive KPI metrics with sparklines and trends"
                }
                onSave={(value) => onUpdate({ ...block, description: value })}
                className={
                  isInColumn
                    ? "text-xs @sm:text-sm text-muted-foreground"
                    : "text-sm @sm:text-base text-muted-foreground"
                }
                isTitle={true}
                richText={true}
              />
            </div>
          </div>

          {/* KPI metrics displayed with graphs using KpiResults component */}
          <div className="w-full">
            <KpiResults items={itemsToRender} className="mt-4" />
          </div>
        </div>
      </div>
    </div>
  );
}
