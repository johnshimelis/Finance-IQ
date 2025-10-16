"use client";

import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Filter,
  Plus,
  X,
  ChevronDown,
  Settings,
  Eye,
  EyeOff,
} from "lucide-react";
import {
  useAnalysisFilter,
  type AnalysisFilter,
} from "../contexts/AnalysisFilterContext";
import MultiSelectTableValueSelector from "./MultiSelectTableValueSelector";
import { cn } from "@/lib/utils";

interface ElegantFilterDropdownProps {
  tableType: "incomeStatement" | "balanceSheet" | "cashFlow";
  className?: string;
}

// Define available columns for each table type
const getAvailableColumns = (
  tableType: "incomeStatement" | "balanceSheet" | "cashFlow"
) => {
  const baseColumns = [
    { id: "account_name", label: "Account Name", defaultVisible: true },
    { id: "amount", label: "Amount", defaultVisible: true },
    { id: "previous_amount", label: "Previous Amount", defaultVisible: true },
    { id: "variance", label: "Variance", defaultVisible: true },
    { id: "variance_percent", label: "Variance %", defaultVisible: true },
  ];

  if (tableType === "incomeStatement") {
    return [
      ...baseColumns,
      { id: "account_type", label: "Account Type", defaultVisible: false },
      { id: "subsidiary", label: "Subsidiary", defaultVisible: false },
    ];
  } else if (tableType === "balanceSheet") {
    return [
      ...baseColumns,
      { id: "account_type", label: "Account Type", defaultVisible: false },
      { id: "subsidiary", label: "Subsidiary", defaultVisible: false },
      { id: "current_assets", label: "Current Assets", defaultVisible: false },
    ];
  } else {
    // cashFlow
    return [
      ...baseColumns,
      { id: "activity_type", label: "Activity Type", defaultVisible: false },
      { id: "subsidiary", label: "Subsidiary", defaultVisible: false },
    ];
  }
};

const filterTypeOptions = [
  { value: "accounts", label: "Account", icon: "🏦" },
  { value: "classes", label: "Class", icon: "📊" },
  { value: "departments", label: "Department", icon: "🏢" },
  { value: "locations", label: "Location", icon: "📍" },
  { value: "subsidiaries", label: "Subsidiary", icon: "🏛️" },
];

export default function ElegantFilterDropdown({
  tableType,
  className = "",
}: ElegantFilterDropdownProps) {
  const {
    filters,
    addFilter,
    updateFilter,
    removeFilter,
    clearAllFilters,
    isFilterActive,
    getFilterDescription,
    getActiveFiltersCount,
    columnSelections,
    setColumnSelection,
    resetColumnSelections,
  } = useAnalysisFilter();

  const [isOpen, setIsOpen] = useState(false);
  const [isColumnSelectorOpen, setIsColumnSelectorOpen] = useState(false);
  const [newFilterType, setNewFilterType] =
    useState<AnalysisFilter["type"]>("accounts");
  const dropdownRef = useRef<HTMLDivElement>(null);

  const availableColumns = getAvailableColumns(tableType);
  const currentColumnSelection = columnSelections[tableType];
  const activeFilters = Object.values(filters).filter(
    (filter) => filter.selectedValues.length > 0
  );

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setIsColumnSelectorOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleAddFilter = () => {
    const filterId = `filter-${Date.now()}-${Math.random()
      .toString(36)
      .substr(2, 9)}`;
    const newFilter: AnalysisFilter = {
      id: filterId,
      type: newFilterType,
      selectedValues: [],
    };
    addFilter(newFilter);
  };

  const handleFilterValuesChange = (
    filterId: string,
    values: { id: string; name: string }[]
  ) => {
    updateFilter(filterId, { selectedValues: values });
  };

  const handleFilterTypeChange = (
    filterId: string,
    type: AnalysisFilter["type"]
  ) => {
    updateFilter(filterId, { type, selectedValues: [] });
  };

  const handleColumnToggle = (columnId: string) => {
    const isCurrentlyVisible = currentColumnSelection[columnId] || false;
    setColumnSelection(tableType, columnId, !isCurrentlyVisible);
  };

  const handleResetColumns = () => {
    resetColumnSelections(tableType);
  };

  const visibleColumnsCount = Object.values(currentColumnSelection).filter(
    Boolean
  ).length;
  const totalColumnsCount = availableColumns.length;

  return (
    <div className={cn("relative", className)} ref={dropdownRef}>
      {/* Filter Button */}
      <Button
        variant="outline"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "h-10 px-4 gap-2 border-[#0074C7]/20 hover:border-[#0074C7]/40 transition-all",
          isFilterActive && "border-[#0074C7] bg-[#0074C7]/5"
        )}
      >
        <Filter className="w-4 h-4" />
        <span className="text-sm font-medium">
          {isFilterActive ? getFilterDescription() : "Add Filters"}
        </span>
        {isFilterActive && (
          <Badge
            variant="secondary"
            className="ml-1 h-5 px-1.5 text-xs bg-[#0074C7]/10 text-[#0074C7]"
          >
            {getActiveFiltersCount()}
          </Badge>
        )}
        <ChevronDown
          className={cn("w-4 h-4 transition-transform", isOpen && "rotate-180")}
        />
      </Button>

      {/* Dropdown Content */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-96 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-50">
          <div className="p-4 space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                Filters & Columns
              </h3>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsColumnSelectorOpen(!isColumnSelectorOpen)}
                  className="h-8 px-2 text-xs"
                >
                  <Settings className="w-3 h-3 mr-1" />
                  Columns
                </Button>
                {isFilterActive && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearAllFilters}
                    className="h-8 px-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    <X className="w-3 h-3 mr-1" />
                    Clear All
                  </Button>
                )}
              </div>
            </div>

            {/* Active Filters - Simplified */}
            {activeFilters.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wide">
                  Active Filters
                </h4>
                <div className="space-y-2">
                  {activeFilters.map((filter) => {
                    const typeName =
                      filter.type.charAt(0).toUpperCase() +
                      filter.type.slice(1, -1);
                    const selectedNames = filter.selectedValues
                      .map((v) => v.name)
                      .join(", ");

                    return (
                      <div
                        key={filter.id}
                        className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded-md"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {typeName}: {selectedNames}
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeFilter(filter.id)}
                          className="h-6 w-6 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Add New Filter */}
            <div className="space-y-2">
              <h4 className="text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wide">
                Add Filter
              </h4>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <select
                    value={newFilterType}
                    onChange={(e) =>
                      setNewFilterType(e.target.value as AnalysisFilter["type"])
                    }
                    className="text-xs px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  >
                    {filterTypeOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.icon} {option.label}
                      </option>
                    ))}
                  </select>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleAddFilter}
                    className="h-8 px-3 text-xs"
                  >
                    <Plus className="w-3 h-3 mr-1" />
                    Add
                  </Button>
                </div>

                {/* Show MultiSelectTableValueSelector for new filter type */}
                <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-3 bg-gray-50 dark:bg-gray-800/50">
                  <div className="text-xs text-gray-600 dark:text-gray-400 mb-2">
                    Preview available {newFilterType}:
                  </div>
                  <MultiSelectTableValueSelector
                    type={newFilterType}
                    selectedValues={[]}
                    onValuesSelect={(values) => {
                      // When values are selected, create a new filter
                      if (values.length > 0) {
                        const filterId = `filter-${Date.now()}-${Math.random()
                          .toString(36)
                          .substr(2, 9)}`;
                        const newFilter: AnalysisFilter = {
                          id: filterId,
                          type: newFilterType,
                          selectedValues: values,
                        };
                        addFilter(newFilter);
                      }
                    }}
                    useFinancialDataSource={true}
                  />
                </div>
              </div>
            </div>

            {/* Column Selection */}
            {isColumnSelectorOpen && (
              <div className="space-y-3 border-t border-gray-200 dark:border-gray-700 pt-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wide">
                    Visible Columns
                  </h4>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      {visibleColumnsCount}/{totalColumnsCount}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleResetColumns}
                      className="h-6 px-2 text-xs text-[#0074C7] hover:text-[#0074C7] hover:bg-[#0074C7]/10"
                    >
                      Reset
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {availableColumns.map((column) => {
                    const isVisible =
                      currentColumnSelection[column.id] || false;
                    return (
                      <div
                        key={column.id}
                        className="flex items-center space-x-2 p-2 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer"
                        onClick={() => handleColumnToggle(column.id)}
                      >
                        <div className="flex items-center space-x-2">
                          {isVisible ? (
                            <Eye className="w-3 h-3 text-green-600" />
                          ) : (
                            <EyeOff className="w-3 h-3 text-gray-400" />
                          )}
                          <span
                            className={cn(
                              "text-xs",
                              isVisible
                                ? "text-gray-900 dark:text-white"
                                : "text-gray-500 dark:text-gray-400"
                            )}
                          >
                            {column.label}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
