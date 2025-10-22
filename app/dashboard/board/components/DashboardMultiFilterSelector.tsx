"use client";

import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Filter, Plus, X, ChevronDown, Search, Check } from "lucide-react";
import MultiSelectTableValueSelector from "./MultiSelectTableValueSelector";
import { cn } from "@/lib/utils";

interface DashboardMultiFilterSelectorProps {
  selectedFilters?: {
    [key: string]: {
      id: string;
      type:
        | "accounts"
        | "classes"
        | "departments"
        | "locations"
        | "subsidiaries";
      selectedValues: { id: string; name: string }[];
    };
  };
  onFiltersChange: (filters: {
    [key: string]: {
      id: string;
      type:
        | "accounts"
        | "classes"
        | "departments"
        | "locations"
        | "subsidiaries";
      selectedValues: { id: string; name: string }[];
    };
  }) => void;
  className?: string;
}

interface DimensionRowProps {
  dimensionType:
    | "accounts"
    | "classes"
    | "departments"
    | "locations"
    | "subsidiaries";
  label: string;
  selectedValues: { id: string; name: string }[];
  onValuesChange: (values: { id: string; name: string }[]) => void;
}

function DimensionRow({
  dimensionType,
  label,
  selectedValues,
  onValuesChange,
}: DimensionRowProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const handleValuesChange = (values: { id: string; name: string }[]) => {
    onValuesChange(values);
  };

  return (
    <div className="space-y-2">
      <div
        className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center space-x-3">
          <Checkbox
            checked={selectedValues.length > 0}
            onChange={() => {
              if (selectedValues.length > 0) {
                onValuesChange([]);
              }
            }}
            onClick={(e) => e.stopPropagation()}
          />
          <span className="font-medium text-sm text-gray-900 dark:text-gray-100">
            {label}
          </span>
          {selectedValues.length > 0 && (
            <Badge variant="secondary" className="text-xs">
              {selectedValues.length}
            </Badge>
          )}
        </div>
        <ChevronDown
          className={cn(
            "w-4 h-4 text-gray-500 transition-transform",
            isExpanded && "rotate-180"
          )}
        />
      </div>

      {isExpanded && (
        <div className="ml-6 p-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg">
          <MultiSelectTableValueSelector
            type={dimensionType}
            selectedValues={selectedValues}
            onValuesSelect={handleValuesChange}
            useFinancialDataSource={true}
          />
        </div>
      )}
    </div>
  );
}

export default function DashboardMultiFilterSelector({
  selectedFilters = {},
  onFiltersChange,
  className = "",
}: DashboardMultiFilterSelectorProps) {
  const [stagedFilters, setStagedFilters] = useState(selectedFilters);

  // Initialize staged filters when selectedFilters changes
  useEffect(() => {
    setStagedFilters(selectedFilters);
  }, [selectedFilters]);

  const handleStagedFilterChange = (
    dimensionType:
      | "accounts"
      | "classes"
      | "departments"
      | "locations"
      | "subsidiaries",
    selectedValues: { id: string; name: string }[]
  ) => {
    const filterId = `${dimensionType}-filter`;

    if (selectedValues.length === 0) {
      // Remove filter if no values selected
      setStagedFilters((prev) => {
        const newFilters = { ...prev };
        delete newFilters[filterId];
        return newFilters;
      });
    } else {
      // Add or update filter
      setStagedFilters((prev) => ({
        ...prev,
        [filterId]: {
          id: filterId,
          type: dimensionType,
          selectedValues,
        },
      }));
    }
  };

  const handleApply = () => {
    onFiltersChange(stagedFilters);
  };

  const handleClear = () => {
    setStagedFilters({});
    onFiltersChange({});
  };

  const getActiveFiltersCount = () => {
    return Object.values(stagedFilters).filter(
      (filter) => filter.selectedValues.length > 0
    ).length;
  };

  const dimensionTypes = [
    { type: "accounts" as const, label: "Accounts" },
    { type: "classes" as const, label: "Classes" },
    { type: "departments" as const, label: "Departments" },
    { type: "locations" as const, label: "Locations" },
    { type: "subsidiaries" as const, label: "Subsidiaries" },
  ];

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Filter className="w-4 h-4 text-gray-500" />
          <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
            Configure Filters
          </span>
          {getActiveFiltersCount() > 0 && (
            <Badge variant="secondary" className="text-xs">
              {getActiveFiltersCount()} active
            </Badge>
          )}
        </div>
        <div className="flex space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleClear}
            disabled={getActiveFiltersCount() === 0}
          >
            Clear All
          </Button>
          <Button
            size="sm"
            onClick={handleApply}
            disabled={getActiveFiltersCount() === 0}
          >
            Apply Filters
          </Button>
        </div>
      </div>

      <div className="space-y-3">
        {dimensionTypes.map(({ type, label }) => (
          <DimensionRow
            key={type}
            dimensionType={type}
            label={label}
            selectedValues={
              stagedFilters[`${type}-filter`]?.selectedValues || []
            }
            onValuesChange={(values) => handleStagedFilterChange(type, values)}
          />
        ))}
      </div>

      <div className="text-xs text-gray-500 text-center">
        Filters are optional. Leave empty to show all data.
      </div>
    </div>
  );
}
