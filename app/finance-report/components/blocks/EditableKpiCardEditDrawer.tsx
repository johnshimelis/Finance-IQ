"use client";

import React, { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useFinanceData } from "../../contexts/FinanceDataContext";
import { EditableKpiCardBlock } from "@/app/components/blocks/types/blocks";
import {
  KPI_REGISTRY,
  getKpisByCategory,
  getKpiCategories,
} from "../../utils/kpiRegistry";
import {
  getFriendlyPeriodOptions,
  getComparisonPeriodOptions,
  resolvePeriodKey,
} from "../../utils/kpiPeriodUtils";

interface EditableKpiCardEditDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  block: EditableKpiCardBlock;
  onApply: (updatedBlock: EditableKpiCardBlock) => void;
  financialData?: Record<string, any[]> | null;
}

export default function EditableKpiCardEditDrawer({
  isOpen,
  onClose,
  block,
  onApply,
  financialData,
}: EditableKpiCardEditDrawerProps) {
  const { financialData: contextFinancialData } = useFinanceData();
  const dataSource = financialData || contextFinancialData;

  // Local state for editing
  const [state, setState] = useState<EditableKpiCardBlock>({
    ...block,
  });

  // Get period options
  const periodOptions = useMemo(() => {
    return getFriendlyPeriodOptions(dataSource);
  }, [dataSource]);

  // Get current period key for comparison options
  const currentPeriodKey = useMemo(() => {
    if (!dataSource) return null;
    return resolvePeriodKey(state.periodType, dataSource);
  }, [state.periodType, dataSource]);

  // Get comparison period options
  const comparisonOptions = useMemo(() => {
    return getComparisonPeriodOptions(currentPeriodKey, dataSource);
  }, [currentPeriodKey, dataSource]);

  // Get KPI categories
  const categories = getKpiCategories();

  // Get KPIs by selected category (for search/filter)
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [kpiSearchQuery, setKpiSearchQuery] = useState("");

  const filteredKpis = useMemo(() => {
    let kpis = KPI_REGISTRY;

    if (selectedCategory !== "all") {
      kpis = getKpisByCategory(selectedCategory as any);
    }

    if (kpiSearchQuery) {
      const query = kpiSearchQuery.toLowerCase();
      kpis = kpis.filter(
        (kpi) =>
          kpi.label.toLowerCase().includes(query) ||
          kpi.description?.toLowerCase().includes(query)
      );
    }

    return kpis;
  }, [selectedCategory, kpiSearchQuery]);

  // Description character count
  const descriptionLength = state.description?.length || 0;
  const maxDescriptionLength = 199;
  const remainingChars = maxDescriptionLength - descriptionLength;

  const handleApply = () => {
    onApply(state);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-black bg-opacity-25 z-40" onClick={onClose} />
      <div className="w-[400px] bg-card shadow-2xl z-50 flex flex-col border-l border-border">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h3 className="text-base font-semibold text-foreground">
            Edit component
          </h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-5">
            {/* Key number title */}
            <div>
              <Label className="mb-1 block">Key number title</Label>
              <Input
                value={state.title || ""}
                onChange={(e) =>
                  setState((s) => ({ ...s, title: e.target.value }))
                }
                placeholder="Add a title."
              />
            </div>

            {/* Key number - Metric selector */}
            <div>
              <Label className="mb-1 block">Key number</Label>
              <div className="space-y-2">
                {/* Category filter */}
                <Select
                  value={selectedCategory}
                  onValueChange={setSelectedCategory}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {categories.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Search input */}
                <Input
                  placeholder="Search KPIs..."
                  value={kpiSearchQuery}
                  onChange={(e) => setKpiSearchQuery(e.target.value)}
                />

                {/* KPI selector */}
                <Select
                  value={state.kpiId}
                  onValueChange={(value) =>
                    setState((s) => ({ ...s, kpiId: value }))
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a metric" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[300px]">
                    {filteredKpis.map((kpi) => (
                      <SelectItem key={kpi.id} value={kpi.id}>
                        <div className="flex flex-col">
                          <span>{kpi.label}</span>
                          {kpi.description && (
                            <span className="text-xs text-muted-foreground">
                              {kpi.description}
                            </span>
                          )}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Period selector */}
            <div>
              <Label className="mb-1 block">Period</Label>
              <Select
                value={state.periodType}
                onValueChange={(value) =>
                  setState((s) => ({ ...s, periodType: value }))
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select period" />
                </SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  {periodOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Rounding & precision */}
            <div>
              <Label className="mb-1 block">Rounding & precision</Label>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="round-to-whole"
                  checked={state.roundToWholeNumber || false}
                  onCheckedChange={(checked) =>
                    setState((s) => ({
                      ...s,
                      roundToWholeNumber: checked === true,
                    }))
                  }
                />
                <label
                  htmlFor="round-to-whole"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  Display rounded figures.
                </label>
              </div>
            </div>

            {/* Show comparative */}
            <div>
              <Label className="mb-1 block">Show comparative</Label>
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="show-comparative"
                    checked={state.showComparative || false}
                    onCheckedChange={(checked) =>
                      setState((s) => ({
                        ...s,
                        showComparative: checked === true,
                      }))
                    }
                  />
                  <label
                    htmlFor="show-comparative"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    Show comparative
                  </label>
                </div>

                {state.showComparative && (
                  <div className="ml-6 space-y-2">
                    <Select
                      value={state.comparisonPeriodType || "none"}
                      onValueChange={(value) =>
                        setState((s) => ({
                          ...s,
                          comparisonPeriodType: value === "none" ? null : value,
                        }))
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select comparison period" />
                      </SelectTrigger>
                      <SelectContent>
                        {comparisonOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value="percent" disabled>
                      <SelectTrigger className="w-full">
                        <SelectValue>%</SelectValue>
                      </SelectTrigger>
                    </Select>
                  </div>
                )}
              </div>
            </div>

            {/* Sparkline */}
            <div>
              <Label className="mb-1 block">Sparkline</Label>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="show-sparkline"
                  checked={state.showSparkline || false}
                  onCheckedChange={(checked) =>
                    setState((s) => ({
                      ...s,
                      showSparkline: checked === true,
                    }))
                  }
                />
                <label
                  htmlFor="show-sparkline"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  Show sparkline.
                </label>
              </div>
            </div>

            {/* Description */}
            <div>
              <Label className="mb-1 block">Description</Label>
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="show-description"
                    checked={state.showDescription || false}
                    onCheckedChange={(checked) =>
                      setState((s) => ({
                        ...s,
                        showDescription: checked === true,
                      }))
                    }
                  />
                  <label
                    htmlFor="show-description"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    Show description
                  </label>
                </div>

                {state.showDescription && (
                  <div className="ml-6">
                    <Textarea
                      value={state.description || ""}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (value.length <= maxDescriptionLength) {
                          setState((s) => ({ ...s, description: value }));
                        }
                      }}
                      placeholder="Add a description..."
                      rows={4}
                      className="resize-none"
                    />
                    <div className="mt-1 text-xs text-muted-foreground text-right">
                      {remainingChars} characters remaining
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-border px-6 py-4 flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleApply}>Apply</Button>
        </div>
      </div>
    </div>
  );
}
