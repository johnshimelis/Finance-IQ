"use client";

import React, { useState, useMemo } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  X,
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
  ArrowDownToLine,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Metric {
  id: string;
  label: string;
  category: string;
  subCategory?: string;
  selected?: boolean;
}

interface AddMetricsModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedMetrics: string[];
  onMetricsChange: (metricIds: string[]) => void;
  availableMetrics?: Metric[];
}

// Available metrics structure matching the images
const defaultMetrics: Metric[] = [
  // KPIs - Profitability
  {
    id: "totalRevenue",
    label: "Total Revenue",
    category: "KPIs",
    subCategory: "PROFITABILITY",
  },
  {
    id: "grossProfitMargin",
    label: "Gross Profit Margin",
    category: "KPIs",
    subCategory: "PROFITABILITY",
  },
  {
    id: "operatingProfitMargin",
    label: "Operating Profit Margin",
    category: "KPIs",
    subCategory: "PROFITABILITY",
  },
  {
    id: "profitabilityRatio",
    label: "Profitability Ratio",
    category: "KPIs",
    subCategory: "PROFITABILITY",
  },
  {
    id: "expenseToRevenueRatio",
    label: "Expense-to-Revenue Ratio",
    category: "KPIs",
    subCategory: "PROFITABILITY",
  },
  {
    id: "netProfitAfterTaxMargin",
    label: "Net Profit After Tax Margin",
    category: "KPIs",
    subCategory: "PROFITABILITY",
  },
  // Income Statement
  {
    id: "revenue",
    label: "Revenue",
    category: "Income Statement",
  },
  {
    id: "fixedCOGS",
    label: "Fixed COGS",
    category: "Income Statement",
  },
  {
    id: "variableCOGS",
    label: "Variable COGS",
    category: "Income Statement",
  },
  {
    id: "depreciation",
    label: "Depreciation",
    category: "Income Statement",
  },
  {
    id: "costOfGoodsSold",
    label: "Cost of Goods Sold",
    category: "Income Statement",
  },
  {
    id: "grossProfit",
    label: "Gross Profit",
    category: "Income Statement",
  },
  {
    id: "fixedExpenses",
    label: "Fixed Expenses",
    category: "Income Statement",
  },
  // Balance Sheet - Assets
  {
    id: "cashAndEquivalents",
    label: "Cash & Equivalents",
    category: "Balance Sheet",
    subCategory: "ASSETS",
  },
  {
    id: "accountsReceivable",
    label: "Accounts Receivable",
    category: "Balance Sheet",
    subCategory: "ASSETS",
  },
  {
    id: "inventory",
    label: "Inventory",
    category: "Balance Sheet",
    subCategory: "ASSETS",
  },
  {
    id: "workInProgress",
    label: "Work In Progress",
    category: "Balance Sheet",
    subCategory: "ASSETS",
  },
  {
    id: "otherCurrentAssets",
    label: "Other Current Assets",
    category: "Balance Sheet",
    subCategory: "ASSETS",
  },
  {
    id: "totalCurrentAssets",
    label: "Total Current Assets",
    category: "Balance Sheet",
    subCategory: "ASSETS",
  },
  // Chart of Accounts - Revenue
  {
    id: "athleticShoes",
    label: "ATHLETIC SHOES",
    category: "Chart of Accounts",
    subCategory: "REVENUE",
  },
  {
    id: "dressCasualShoes",
    label: "DRESS/CASUAL SHOES",
    category: "Chart of Accounts",
    subCategory: "REVENUE",
  },
  {
    id: "insertsOthers",
    label: "Inserts & Others",
    category: "Chart of Accounts",
    subCategory: "REVENUE",
  },
  {
    id: "generalWasRetail",
    label: "General was Retail",
    category: "Chart of Accounts",
    subCategory: "REVENUE",
  },
];

export default function AddMetricsModal({
  isOpen,
  onClose,
  selectedMetrics,
  onMetricsChange,
  availableMetrics = defaultMetrics,
}: AddMetricsModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);
  const [localSelectedMetrics, setLocalSelectedMetrics] = useState<string[]>(
    selectedMetrics
  );

  // Initialize expanded categories
  React.useEffect(() => {
    if (isOpen) {
      setLocalSelectedMetrics(selectedMetrics);
      // Auto-expand categories that have selected metrics
      const categoriesWithSelections = new Set<string>();
      availableMetrics.forEach((metric) => {
        if (selectedMetrics.includes(metric.id)) {
          categoriesWithSelections.add(metric.category);
        }
      });
      setExpandedCategories(Array.from(categoriesWithSelections));
    }
  }, [isOpen, selectedMetrics, availableMetrics]);

  const toggleCategory = (category: string) => {
    setExpandedCategories((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category]
    );
  };

  const toggleMetric = (metricId: string) => {
    setLocalSelectedMetrics((prev) =>
      prev.includes(metricId)
        ? prev.filter((id) => id !== metricId)
        : [...prev, metricId]
    );
  };

  const handleDeselectAll = () => {
    setLocalSelectedMetrics([]);
  };

  const handleDone = () => {
    onMetricsChange(localSelectedMetrics);
    onClose();
  };

  // Group metrics by category and subcategory
  const groupedMetrics = useMemo(() => {
    const grouped: Record<
      string,
      Record<string, Metric[]>
    > = {};

    availableMetrics.forEach((metric) => {
      if (!grouped[metric.category]) {
        grouped[metric.category] = {};
      }
      const subCat = metric.subCategory || "default";
      if (!grouped[metric.category][subCat]) {
        grouped[metric.category][subCat] = [];
      }
      grouped[metric.category][subCat].push(metric);
    });

    return grouped;
  }, [availableMetrics]);

  // Filter metrics based on search
  const filteredGroupedMetrics = useMemo(() => {
    if (!searchQuery.trim()) return groupedMetrics;

    const filtered: Record<string, Record<string, Metric[]>> = {};

    Object.entries(groupedMetrics).forEach(([category, subCategories]) => {
      const filteredSubCategories: Record<string, Metric[]> = {};

      Object.entries(subCategories).forEach(([subCat, metrics]) => {
        const filteredMetrics = metrics.filter(
          (metric) =>
            metric.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
            metric.category.toLowerCase().includes(searchQuery.toLowerCase())
        );

        if (filteredMetrics.length > 0) {
          filteredSubCategories[subCat] = filteredMetrics;
        }
      });

      if (Object.keys(filteredSubCategories).length > 0) {
        filtered[category] = filteredSubCategories;
      }
    });

    return filtered;
  }, [groupedMetrics, searchQuery]);

  const selectedCount = localSelectedMetrics.length;
  const totalMetrics = availableMetrics.length;

  if (!isOpen) return null;

  return createPortal(
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-[100]"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-[101] flex items-center justify-center p-4">
        <div
          className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md max-h-[90vh] flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-lg border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-200 flex items-center justify-center hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Add metrics
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="w-9 h-9 rounded-lg bg-gray-900 text-white flex items-center justify-center shadow-sm"
                aria-label="Minimize"
              >
                <ArrowDownToLine className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-lg border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-200 flex items-center justify-center hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Search for a metric"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-11 bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 rounded-lg"
              />
            </div>
          </div>

          {/* Metrics List */}
          <div className="flex-1 overflow-y-auto px-4 py-2">
            {Object.entries(filteredGroupedMetrics).map(
              ([category, subCategories]) => {
                const isExpanded = expandedCategories.includes(category);

                return (
                  <div key={category} className="mb-1 border-b border-gray-100 dark:border-gray-800 last:border-b-0">
                    <button
                      type="button"
                      onClick={() => toggleCategory(category)}
                      className="w-full flex items-center justify-between py-3 text-left text-base font-medium text-gray-900 dark:text-white"
                    >
                      <span className="font-semibold text-gray-900 dark:text-white">
                        {category}
                      </span>
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4 text-gray-500" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-gray-500" />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="ml-2 space-y-2 pb-3">
                        {Object.entries(subCategories).map(
                          ([subCat, metrics]) => (
                            <div key={subCat}>
                              {subCat !== "default" && (
                                <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide py-1">
                                  {subCat}
                                </div>
                              )}
                              {metrics.map((metric) => {
                                const isSelected = localSelectedMetrics.includes(
                                  metric.id
                                );

                                return (
                                  <button
                                    type="button"
                                    key={metric.id}
                                    onClick={() => toggleMetric(metric.id)}
                                    className={cn(
                                      "w-full flex items-center justify-between py-2.5 px-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 text-left transition-colors",
                                      isSelected && "bg-emerald-50/80 dark:bg-green-900/20"
                                    )}
                                  >
                                    <span
                                      className={cn(
                                        "text-sm",
                                        isSelected
                                          ? "text-green-700 dark:text-green-300 font-medium"
                                          : "text-gray-700 dark:text-gray-300"
                                      )}
                                    >
                                      {metric.label}
                                    </span>
                                    {isSelected && (
                                      <Check className="h-4 w-4 text-green-600 dark:text-green-400" />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          )
                        )}
                      </div>
                    )}
                  </div>
                );
              }
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-gray-200 dark:border-gray-700 px-4 py-3 space-y-2">
            <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-green-900/30 flex items-center justify-center">
                  <span className="text-xs font-semibold text-green-700 dark:text-green-300">
                    {selectedCount}
                  </span>
                </div>
                <span>{selectedCount} of 6 selected.</span>
              </div>
              <button
                type="button"
                onClick={handleDeselectAll}
                className="text-sm text-gray-600 dark:text-gray-400 underline underline-offset-2 hover:text-gray-900 dark:hover:text-gray-200"
              >
                Deselect all
              </button>
            </div>
            <Button
              onClick={handleDone}
              className="w-full h-12 rounded-lg bg-[#B8E49C] hover:bg-[#A6D488] text-[#1E4126] font-semibold transition-colors"
            >
              Done
            </Button>
          </div>
        </div>
      </div>
    </>,
    document.body
  );
}

