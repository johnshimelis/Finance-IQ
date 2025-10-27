"use client";

import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Filter, ChevronDown, Check } from "lucide-react";
import {
  useAnalysisFilter,
  type AnalysisFilter,
} from "../contexts/AnalysisFilterContext";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { createClient } from "@/utils/supabase/client";
import { cn } from "@/lib/utils";

interface DataFiltersDropdownProps {
  tableType:
    | "incomeStatement"
    | "balanceSheet"
    | "cashFlow"
    | "kpiDashboard"
    | "profitability";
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
  mode: "filter" | "column";
}

interface TableItem {
  id: string;
  name: string;
}

const dimensionConfigs = {
  accounts: {
    icon: "🏦",
    label: "Accounts",
  },
  classes: {
    icon: "📊",
    label: "Classes",
  },
  departments: {
    icon: "🏢",
    label: "Departments",
  },
  locations: {
    icon: "📍",
    label: "Locations",
  },
  subsidiaries: {
    icon: "🏛️",
    label: "Subsidiaries",
  },
};

function DimensionRow({
  dimensionType,
  label,
  selectedValues,
  onValuesChange,
  mode,
}: DimensionRowProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [items, setItems] = useState<TableItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { selectedInstance } = useNetSuiteInstance();
  const [userId, setUserId] = useState<string | null>(null);

  const config = dimensionConfigs[dimensionType];

  // Get user ID from session
  useEffect(() => {
    const fetchUser = async () => {
      const supabase = createClient();
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        setUserId(data.session.user.id);
      }
    };
    fetchUser();
  }, []);

  // Fetch items when dropdown opens
  useEffect(() => {
    if (isOpen && items.length === 0 && userId && selectedInstance?.id) {
      fetchItems();
    }
  }, [isOpen, userId, selectedInstance?.id]);

  const fetchItems = async () => {
    if (!userId || !selectedInstance?.id) return;

    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        userId: userId,
        instanceId: selectedInstance.id,
        dimensionType: dimensionType,
      });

      const response = await fetch(`/api/financial-data/dimensions?${params}`);

      if (!response.ok) {
        throw new Error("Failed to fetch data");
      }

      const result = await response.json();
      if (result.success) {
        const fetchedItems = result.data || [];

        // Add -No [Dimension]- option for eligible dimensions
        let itemsWithNoOption = fetchedItems;
        if (dimensionType === "classes") {
          itemsWithNoOption = [
            { id: "__no_class__", name: "-No Class-" },
            ...fetchedItems,
          ];
        } else if (dimensionType === "departments") {
          itemsWithNoOption = [
            { id: "__no_department__", name: "-No Department-" },
            ...fetchedItems,
          ];
        } else if (dimensionType === "locations") {
          itemsWithNoOption = [
            { id: "__no_location__", name: "-No Location-" },
            ...fetchedItems,
          ];
        }

        setItems(itemsWithNoOption);
      } else {
        throw new Error(result.error || "Failed to fetch data");
      }
    } catch (error) {
      console.error(`Error fetching ${dimensionType}:`, error);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredItems = items.filter((item) =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleItemToggle = (item: TableItem) => {
    const isSelected = selectedValues.some((v) => v.id === item.id);
    if (isSelected) {
      onValuesChange(selectedValues.filter((v) => v.id !== item.id));
    } else {
      onValuesChange([...selectedValues, item]);
    }
  };

  const handleSelectAll = () => {
    if (selectedValues.length === filteredItems.length) {
      onValuesChange([]);
    } else {
      onValuesChange(filteredItems);
    }
  };

  const isAllSelected =
    filteredItems.length > 0 && selectedValues.length === filteredItems.length;
  const isPartiallySelected =
    selectedValues.length > 0 && selectedValues.length < filteredItems.length;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-lg">{config.icon}</span>
          <span className="text-sm font-medium text-gray-900 dark:text-white">
            {label}
          </span>
          {selectedValues.length > 0 && (
            <Badge variant="secondary" className="h-5 px-1.5 text-xs">
              {selectedValues.length}
            </Badge>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsOpen(!isOpen)}
          className="h-7 px-2 text-xs"
        >
          {isOpen ? "Hide" : "Select"}
          <ChevronDown
            className={cn(
              "w-3 h-3 ml-1 transition-transform",
              isOpen && "rotate-180"
            )}
          />
        </Button>
      </div>

      {isOpen && (
        <div className="border border-gray-200 dark:border-gray-700 rounded-md p-3 space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder={`Search ${label.toLowerCase()}...`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 px-2 py-1 text-xs border border-gray-200 dark:border-gray-600 rounded focus:outline-none focus:ring-1 focus:ring-[#0074C7] bg-white dark:bg-gray-800"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={handleSelectAll}
              className="h-7 px-2 text-xs"
            >
              {isAllSelected ? "None" : isPartiallySelected ? "All" : "All"}
            </Button>
          </div>

          {isLoading ? (
            <div className="text-xs text-gray-500 text-center py-2">
              Loading...
            </div>
          ) : (
            <div className="max-h-32 overflow-y-auto space-y-1">
              {filteredItems.map((item) => {
                const isSelected = selectedValues.some((v) => v.id === item.id);
                return (
                  <div
                    key={item.id}
                    className="flex items-center space-x-2 p-1 hover:bg-gray-50 dark:hover:bg-gray-700 rounded cursor-pointer"
                    onClick={() => handleItemToggle(item)}
                  >
                    <div className="flex items-center space-x-2 flex-1">
                      <div
                        className={cn(
                          "w-3 h-3 border border-gray-300 dark:border-gray-600 rounded flex items-center justify-center",
                          isSelected && "bg-[#0074C7] border-[#0074C7]"
                        )}
                      >
                        {isSelected && <Check className="w-2 h-2 text-white" />}
                      </div>
                      <span className="text-xs text-gray-900 dark:text-white">
                        {item.name}
                      </span>
                    </div>
                  </div>
                );
              })}
              {filteredItems.length === 0 && (
                <div className="text-xs text-gray-500 text-center py-2">
                  No items found
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function DataFiltersDropdown({
  tableType,
  className = "",
}: DataFiltersDropdownProps) {
  const {
    filters,
    addFilter,
    updateFilter,
    removeFilter,
    clearAllFilters,
    isFilterActive,
    getFilterDescription,
    getActiveFiltersCount,
  } = useAnalysisFilter();

  const [isOpen, setIsOpen] = useState(false);
  const [stagedFilters, setStagedFilters] = useState<
    Record<string, AnalysisFilter>
  >({});
  const dropdownRef = useRef<HTMLDivElement>(null);

  const activeFilters = Object.values(filters).filter(
    (filter) => filter.selectedValues.length > 0
  );

  // Initialize staged state from context when dropdown opens
  useEffect(() => {
    if (isOpen) {
      setStagedFilters(filters);
    }
  }, [isOpen, filters]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Staged change handlers
  const handleStagedFilterChange = (
    type: string,
    values: { id: string; name: string }[]
  ) => {
    setStagedFilters((prev) => ({
      ...prev,
      [type]: {
        id: type,
        type: type as AnalysisFilter["type"],
        selectedValues: values,
      },
    }));
  };

  const handleApply = () => {
    // Apply all staged filters to context
    Object.values(stagedFilters).forEach((filter) => {
      if (filter.selectedValues.length > 0) {
        updateFilter(filter.id, filter);
      } else {
        removeFilter(filter.id);
      }
    });

    setIsOpen(false);
  };

  const handleCancel = () => {
    setIsOpen(false);
    // Staged changes are discarded
  };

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
        <div className="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 w-[400px] max-w-[calc(100vw-2rem)] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-50 overflow-visible min-h-fit">
          <div className="p-3 pb-12">
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-gray-900 dark:text-white">
                Filter by Dimensions
              </h4>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Select values for each dimension to filter your data
              </p>

              <div className="space-y-3">
                <DimensionRow
                  dimensionType="accounts"
                  label="Accounts"
                  selectedValues={
                    stagedFilters["accounts"]?.selectedValues || []
                  }
                  onValuesChange={(vals) =>
                    handleStagedFilterChange("accounts", vals)
                  }
                  mode="filter"
                />
                <DimensionRow
                  dimensionType="classes"
                  label="Classes"
                  selectedValues={
                    stagedFilters["classes"]?.selectedValues || []
                  }
                  onValuesChange={(vals) =>
                    handleStagedFilterChange("classes", vals)
                  }
                  mode="filter"
                />
                <DimensionRow
                  dimensionType="departments"
                  label="Departments"
                  selectedValues={
                    stagedFilters["departments"]?.selectedValues || []
                  }
                  onValuesChange={(vals) =>
                    handleStagedFilterChange("departments", vals)
                  }
                  mode="filter"
                />
                <DimensionRow
                  dimensionType="locations"
                  label="Locations"
                  selectedValues={
                    stagedFilters["locations"]?.selectedValues || []
                  }
                  onValuesChange={(vals) =>
                    handleStagedFilterChange("locations", vals)
                  }
                  mode="filter"
                />
                <DimensionRow
                  dimensionType="subsidiaries"
                  label="Subsidiaries"
                  selectedValues={
                    stagedFilters["subsidiaries"]?.selectedValues || []
                  }
                  onValuesChange={(vals) =>
                    handleStagedFilterChange("subsidiaries", vals)
                  }
                  mode="filter"
                />
              </div>
            </div>
          </div>

          {/* Apply and Cancel Buttons */}
          <div className="flex justify-end gap-2 p-4 border-t border-gray-200 dark:border-gray-700">
            <Button
              variant="outline"
              onClick={handleCancel}
              className="h-9 px-4"
            >
              Cancel
            </Button>
            <Button
              onClick={handleApply}
              className="h-9 px-4 bg-[#0074C7] hover:bg-[#005a9c] text-white"
            >
              Apply
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
