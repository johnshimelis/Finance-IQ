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
import {
  aggregateFinancialData,
  convertPeriodToAggregatedFormat,
  getAggregatedPeriodKeys,
  getAccountClassificationOptions,
  classifyAccountEntry,
  sectionMap,
  getCurrentQuarterToDate,
  getCurrentYearToDate,
} from "../../utils/topAccountsUtils";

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
  const rawMaxItems = block.maxItems;
  const maxItems = rawMaxItems ?? 10;
  const showAll = rawMaxItems == null;
  // Backward compatibility: map old listMode to new fields
  const listMode: "top" | "bottom" = block.listMode || "top";
  const displayDirection =
    block.displayDirection || (listMode === "bottom" ? "bottom" : "top");
  const sortBy = block.sortBy || "value";
  const dimensionType = block.dimensionType || "accounts";
  const aggregationMode = block.aggregationMode || "month";
  const accountClassification = block.accountClassification;

  // Aggregate financial data based on aggregation mode
  const aggregatedFinancialData = React.useMemo(() => {
    if (aggregationMode === "month") return financialData;
    return aggregateFinancialData(financialData, aggregationMode);
  }, [financialData, aggregationMode]);

  const periodKeys = React.useMemo(() => {
    if (!financialData) return [] as string[];
    const monthlyKeys = Object.keys(financialData)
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
    return getAggregatedPeriodKeys(monthlyKeys, aggregationMode);
  }, [financialData, aggregationMode]);

  // Get original period key from block, then convert to aggregated format
  const originalPeriod = block.periodKey;
  const basePeriodKeys = React.useMemo(() => {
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

  const currentPeriod = React.useMemo(() => {
    // If no financial data or period keys, return null (will show loading state)
    if (!financialData || periodKeys.length === 0) {
      return null;
    }

    // Auto-calculate base period for quarter/year modes if not set
    if (aggregationMode === "quarter" && !originalPeriod) {
      const currentQuarter = getCurrentQuarterToDate();
      return periodKeys.includes(currentQuarter)
        ? currentQuarter
        : periodKeys.at(-1) || currentQuarter;
    }
    if (aggregationMode === "year" && !originalPeriod) {
      const currentYear = getCurrentYearToDate();
      return periodKeys.includes(currentYear)
        ? currentYear
        : periodKeys.at(-1) || currentYear;
    }

    // For month mode or if period is already set, use existing logic
    const basePeriod = originalPeriod || basePeriodKeys.at(-1);
    const convertedPeriod = basePeriod
      ? convertPeriodToAggregatedFormat(basePeriod, aggregationMode)
      : null;

    // Validate that the converted period exists in periodKeys, fallback to latest if not
    const validPeriod =
      convertedPeriod && periodKeys.includes(convertedPeriod)
        ? convertedPeriod
        : periodKeys.at(-1);

    return validPeriod || null;
  }, [
    originalPeriod,
    basePeriodKeys,
    aggregationMode,
    periodKeys,
    financialData,
  ]);

  const comparisonPeriod = React.useMemo(() => {
    if (!block.comparisonPeriodKey) return null;
    // comparisonPeriodKey is stored as a month format, convert it
    return convertPeriodToAggregatedFormat(
      block.comparisonPeriodKey,
      aggregationMode
    );
  }, [block.comparisonPeriodKey, aggregationMode]);

  // Filter financial data by account classification if specified
  const filteredFinancialData = React.useMemo(() => {
    if (!accountClassification || !aggregatedFinancialData) {
      return aggregatedFinancialData;
    }

    // Get classification codes for the selected classification
    const classificationOptions = getAccountClassificationOptions(
      type === "revenue" ? "topRevenueAccounts" : "topExpenseAccounts"
    );
    const selectedOption = classificationOptions.find(
      (opt) => opt.value === accountClassification
    );
    if (!selectedOption) return aggregatedFinancialData;

    // Filter entries by classification codes
    const filtered: Record<string, any[]> = {};
    Object.keys(aggregatedFinancialData).forEach((periodKey) => {
      const periodEntries = aggregatedFinancialData[periodKey];
      // Ensure periodEntries is an array before filtering
      if (!Array.isArray(periodEntries)) {
        return; // Skip if not an array
      }
      const filteredEntries = periodEntries.filter((entry) => {
        const classCode = classifyAccountEntry(entry);
        return classCode && selectedOption.codes.includes(classCode);
      });
      if (filteredEntries.length > 0) {
        filtered[periodKey] = filteredEntries;
      }
    });

    return filtered;
  }, [aggregatedFinancialData, accountClassification, type]);

  const mix = React.useMemo(() => {
    if (!currentPeriod || !filteredFinancialData) return [] as any[];
    const fn = type === "revenue" ? processRevenueMix : processExpenseMix;
    const base = fn(
      { periodData: filteredFinancialData as any, currentPeriod },
      undefined, // Don't limit here, we'll handle sorting and limiting later
      dimensionType as any
    );
    return base;
  }, [type, filteredFinancialData, currentPeriod, dimensionType]);

  // Build delta map if comparison requested
  const deltaMap = React.useMemo(() => {
    if (!comparisonPeriod || !filteredFinancialData)
      return new Map<string, number>();
    const fn = type === "revenue" ? processRevenueMix : processExpenseMix;
    const cmp = fn(
      {
        periodData: filteredFinancialData as any,
        currentPeriod: comparisonPeriod,
      },
      undefined, // Don't limit here
      dimensionType as any
    );
    const map = new Map<string, number>();
    cmp.forEach((i) => {
      map.set(i.accountName || i.name, i.value);
    });
    return map;
  }, [comparisonPeriod, filteredFinancialData, type, dimensionType]);

  // Build complete list for selected dimension, including zero-valued groups
  const items = React.useMemo(() => {
    const mixMap = new Map<string, number>();
    mix.forEach((i) => {
      mixMap.set(i.accountName || i.name, i.value);
    });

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

    // Merge with zeros for missing groups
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
    return rawMaxItems == null ? merged : merged.slice(0, maxItems);
  }, [
    mix,
    aggregatedFinancialData,
    currentPeriod,
    dimensionType,
    sortBy,
    displayDirection,
    maxItems,
    rawMaxItems,
  ]);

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

  // Use chartTitle if available, otherwise fall back to title prop or default
  const displayTitle = block.chartTitle || title;

  // Always use Breakdown by color for bars
  const customColor = block.breakdownColor;

  // Show loading state if financialData is not available
  if (!financialData) {
    return (
      <div className="relative h-full flex items-center justify-center p-6">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-[#0074C7] border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
          <p className="text-sm text-muted-foreground">
            Loading financial data...
          </p>
        </div>
      </div>
    );
  }

  // Show empty state if no period is available
  if (!currentPeriod || periodKeys.length === 0) {
    return (
      <div className="relative h-full flex items-center justify-center p-6">
        <div className="text-center">
          <p className="text-sm text-muted-foreground">
            {!financialData
              ? "Loading financial data..."
              : "No financial data available for the selected period"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full">
      {type === "revenue" ? (
        <TopRevenueAccounts
          title={displayTitle}
          items={items}
          valueAdornment={adornment as any}
          customColor={customColor}
          maxItems={showAll ? items.length : undefined}
          className={
            showAll ? "max-h-72 overflow-auto" : "max-h-96 overflow-auto"
          }
        />
      ) : (
        <TopExpenseAccounts
          title={displayTitle}
          items={items}
          valueAdornment={adornment as any}
          customColor={customColor}
          maxItems={showAll ? items.length : undefined}
          className={
            showAll ? "max-h-72 overflow-auto" : "max-h-96 overflow-auto"
          }
        />
      )}
    </div>
  );
}
