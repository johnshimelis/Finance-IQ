"use client";

import React from "react";
import TopRevenueAccounts from "@/app/components/analytics/TopRevenueAccounts";
import TopExpenseAccounts from "@/app/components/analytics/TopExpenseAccounts";
import TopAccountsEditDrawer, {
  TopAccountsEditState,
} from "./TopAccountsEditDrawer";
import {
  processRevenueMix,
  processExpenseMix,
} from "@/app/components/blocks/sections/utils/revenueAnalysisUtils";
import { Button } from "@/components/ui/button";
import { Settings } from "lucide-react";

type Props = {
  type: "revenue" | "expense";
  block: any; // TopRevenueAccountsBlock | TopExpenseAccountsBlock
  financialData: Record<string, any[]> | null;
  title?: string;
  isEditSidebarOpen?: boolean;
  onEditSidebarChange?: (open: boolean) => void;
  onUpdate: (updated: any) => void;
};

export default function TopAccountsBlockComponent({
  type,
  block,
  financialData,
  title,
  isEditSidebarOpen,
  onEditSidebarChange,
  onUpdate,
}: Props) {
  const maxItems = block.maxItems || 10;
  const listMode: "top" | "bottom" = block.listMode || "top";
  const dimensionType = block.dimensionType || "accounts";

  const periodKeys = React.useMemo(() => {
    if (!financialData) return [] as string[];
    return Object.keys(financialData)
      .filter((k) => /-\d{4}$/.test(k))
      .sort((a, b) => {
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
        return toDate(a).getTime() - toDate(b).getTime();
      });
  }, [financialData]);

  const currentPeriod = block.periodKey || periodKeys.at(-1);
  const comparisonPeriod = block.comparisonPeriodKey || null;

  const mix = React.useMemo(() => {
    if (!currentPeriod || !financialData) return [] as any[];
    const fn = type === "revenue" ? processRevenueMix : processExpenseMix;
    const base = fn(
      { periodData: financialData as any, currentPeriod },
      maxItems,
      dimensionType as any
    );
    let items = base;
    if (listMode === "bottom") {
      items = [...base].reverse().slice(0, maxItems);
    }
    return items;
  }, [type, financialData, currentPeriod, maxItems, listMode, dimensionType]);

  // Build delta map if comparison requested
  const deltaMap = React.useMemo(() => {
    if (!comparisonPeriod || !financialData) return new Map<string, number>();
    const fn = type === "revenue" ? processRevenueMix : processExpenseMix;
    const cmp = fn(
      { periodData: financialData as any, currentPeriod: comparisonPeriod },
      maxItems,
      dimensionType as any
    );
    const map = new Map<string, number>();
    cmp.forEach((i) => {
      map.set(i.accountName || i.name, i.value);
    });
    return map;
  }, [comparisonPeriod, financialData, type, maxItems, dimensionType]);

  // Build complete list for selected dimension, including zero-valued groups
  const items = React.useMemo(() => {
    const mixMap = new Map<string, number>();
    mix.forEach((i) => {
      mixMap.set(i.accountName || i.name, i.value);
    });

    const periodEntries: any[] =
      (financialData as any)?.[currentPeriod || ""] || [];
    const fieldMap: Record<string, string[]> = {
      accounts: ["account_name", "name"],
      subsidiaries: ["subsidiary_name"],
      locations: ["location_name"],
      departments: ["department_name"],
      classes: ["class_name"],
    };
    const fields = fieldMap[dimensionType] || fieldMap.accounts;
    const pickName = (entry: any) => {
      for (const f of fields) {
        const v = entry?.[f];
        if (typeof v === "string" && v.trim().length > 0) return v;
      }
      return undefined;
    };
    const allNames = Array.from(
      new Set(periodEntries.map((e: any) => pickName(e)).filter(Boolean))
    ) as string[];

    // Merge with zeros for missing groups
    let merged = allNames.map((name) => ({
      id: name,
      name,
      value: mixMap.get(name) || 0,
    }));

    // Sort per list mode
    merged = merged.sort((a, b) => b.value - a.value);
    if (listMode === "bottom") merged = [...merged].reverse();

    // Apply Top/Bottom N limit
    return merged.slice(0, maxItems);
  }, [mix, financialData, currentPeriod, dimensionType, listMode]);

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

  const handleApply = (next: TopAccountsEditState) => {
    onUpdate({
      ...block,
      periodKey: next.periodKey ?? currentPeriod,
      comparisonPeriodKey: next.comparisonEnabled
        ? next.comparisonPeriodKey || null
        : null,
      listMode: next.listMode || listMode,
      dimensionType: next.dimensionType || dimensionType,
    });
  };

  // Drawer is rendered by BlockEditor via createPortal for consistent UX

  return (
    <div className="relative h-full">
      {type === "revenue" ? (
        <TopRevenueAccounts
          title={title}
          items={items}
          valueAdornment={adornment as any}
        />
      ) : (
        <TopExpenseAccounts
          title={title}
          items={items}
          valueAdornment={adornment as any}
        />
      )}
    </div>
  );
}
