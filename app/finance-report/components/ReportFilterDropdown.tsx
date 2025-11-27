"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Filter, Plus, X, ChevronDown, Search, Check } from "lucide-react";
import {
  useFinanceData,
  type ReportFilter,
  type FilterGroup,
} from "../contexts/FinanceDataContext";
import { cn } from "@/lib/utils";

interface ReportFilterDropdownProps {
  className?: string;
  buttonClassName?: string;
  activeButtonClassName?: string;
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

interface TableItem {
  id: string;
  name: string;
}

// Dimension configuration
const dimensionConfigs = {
  accounts: { icon: "🏦", label: "Accounts" },
  classes: { icon: "📊", label: "Classes" },
  departments: { icon: "🏢", label: "Departments" },
  locations: { icon: "📍", label: "Locations" },
  subsidiaries: { icon: "🏛️", label: "Subsidiaries" },
};

// DimensionRow component for selecting filter values
function DimensionRow({
  dimensionType,
  label,
  selectedValues,
  onValuesChange,
}: DimensionRowProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [items, setItems] = useState<TableItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<TableItem[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const { rawFinancialData } = useFinanceData();

  // Extract dimension values from raw financial data (unfiltered)
  const extractDimensionValues = useCallback(() => {
    if (!rawFinancialData) return [];

    const fieldMapping: Record<string, string> = {
      accounts: "account_name",
      classes: "class_name",
      departments: "department_name",
      locations: "location_name",
      subsidiaries: "subsidiary_name",
    };

    const fieldName = fieldMapping[dimensionType];
    if (!fieldName) return [];

    const uniqueValues = new Set<string>();

    // Extract unique values from all periods (using raw unfiltered data)
    Object.values(rawFinancialData).forEach((periodData) => {
      periodData.forEach((item) => {
        const value = item[fieldName];
        if (
          value &&
          typeof value === "string" &&
          value.trim() &&
          value !== "(No Class)" &&
          value !== "(No Department)" &&
          value !== "(No Location)" &&
          value !== "(No Subsidiary)"
        ) {
          uniqueValues.add(value.trim());
        }
      });
    });

    // Convert to TableItem format
    let items = Array.from(uniqueValues)
      .sort()
      .map((value, index) => ({
        id: `${dimensionType}-${index}`,
        name: value,
      }));

    // Add -No [Dimension]- option for eligible dimensions
    if (dimensionType === "classes") {
      items = [{ id: "__no_class__", name: "-No Class-" }, ...items];
    } else if (dimensionType === "departments") {
      items = [{ id: "__no_department__", name: "-No Department-" }, ...items];
    } else if (dimensionType === "locations") {
      items = [{ id: "__no_location__", name: "-No Location-" }, ...items];
    }

    return items;
  }, [rawFinancialData, dimensionType]);

  // Update items when financial data changes
  useEffect(() => {
    const dimensionValues = extractDimensionValues();
    setItems(dimensionValues);
    setFilteredItems(dimensionValues);
  }, [extractDimensionValues]);

  // Filter items based on search term
  useEffect(() => {
    if (!searchTerm) {
      setFilteredItems(items);
    } else {
      const filtered = items.filter((item) =>
        item.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredItems(filtered);
    }
  }, [searchTerm, items]);

  const isSelected = (item: TableItem) => {
    return selectedValues.some((selected) => selected.id === item.id);
  };

  const handleCheckboxChange = (item: TableItem, checked: boolean) => {
    if (checked) {
      onValuesChange([...selectedValues, item]);
    } else {
      onValuesChange(
        selectedValues.filter((selected) => selected.id !== item.id)
      );
    }
  };

  const handleSelectAll = () => {
    onValuesChange([...filteredItems]);
  };

  const handleClearAll = () => {
    onValuesChange([]);
  };

  const config = dimensionConfigs[dimensionType];

  return (
    <div className="flex items-center gap-3 relative">
      <div className="flex items-center gap-2 min-w-[120px]">
        <span className="text-sm">{config.icon}</span>
        <span className="text-sm font-medium">{label}</span>
      </div>

      <div className="relative flex-1 overflow-visible">
        <Button
          type="button"
          variant="outline"
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          className="w-full justify-between h-8 px-3 text-sm"
        >
          <span className="truncate">
            {selectedValues.length === 0
              ? `Select ${label}`
              : `${selectedValues.length} selected`}
          </span>
          <ChevronDown
            className={cn(
              "w-4 h-4 transition-transform",
              isDropdownOpen && "rotate-180"
            )}
          />
        </Button>

        {isDropdownOpen && (
          <div
            className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg z-[200] max-h-60 overflow-hidden"
            style={{ position: "absolute", zIndex: 200 }}
          >
            <div className="p-2 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-2 mb-2">
                <Search className="w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder={`Search ${label.toLowerCase()}...`}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="flex-1 text-sm border-0 outline-0 bg-transparent"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleSelectAll}
                  className="h-6 px-2 text-xs"
                >
                  Select All
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleClearAll}
                  className="h-6 px-2 text-xs"
                >
                  Clear All
                </Button>
              </div>
            </div>

            <div className="max-h-48 overflow-y-auto">
              {filteredItems.length === 0 ? (
                <div className="p-4 text-center text-sm text-gray-500">
                  No {label.toLowerCase()} found in financial data
                </div>
              ) : (
                filteredItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-2 p-2 hover:bg-gray-50 dark:hover:bg-gray-700"
                  >
                    <Checkbox
                      checked={isSelected(item)}
                      onCheckedChange={(checked) =>
                        handleCheckboxChange(item, checked as boolean)
                      }
                    />
                    <span className="text-sm flex-1 truncate">{item.name}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ReportFilterDropdown({
  className,
  buttonClassName,
  activeButtonClassName,
}: ReportFilterDropdownProps) {
  const {
    filters,
    addFilter,
    updateFilter,
    removeFilter,
    clearAllFilters,
    getActiveFiltersCount,
    isFilterActive,
  } = useFinanceData();

  const [isOpen, setIsOpen] = useState(false);
  const [stagedFilters, setStagedFilters] = useState<FilterGroup>({});
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Initialize staged filters when dropdown opens
  useEffect(() => {
    if (isOpen) {
      setStagedFilters({ ...filters });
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
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleStagedFilterChange = (
    dimensionType: string,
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
          type: dimensionType as any,
          selectedValues,
        },
      }));
    }
  };

  const handleApply = () => {
    // Remove all existing filters
    Object.keys(filters).forEach((filterId) => {
      removeFilter(filterId);
    });

    // Add staged filters
    Object.values(stagedFilters).forEach((filter) => {
      if (filter.selectedValues.length > 0) {
        addFilter(filter);
      }
    });

    setIsOpen(false);
  };

  const handleCancel = () => {
    setIsOpen(false);
  };

  const getFilterDescription = () => {
    const activeFilters = Object.values(filters).filter(
      (f) => f.selectedValues.length > 0
    );

    if (activeFilters.length === 0) return "No filters applied";

    // Create a concise description
    const filterTypes = activeFilters.map((filter) => {
      const config = dimensionConfigs[filter.type];
      return config.label;
    });

    return `${filterTypes.join(", ")} applied`;
  };

  return (
    <div className={cn("relative", className)} ref={dropdownRef}>
      <Button
        type="button"
        variant="outline"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          buttonClassName ??
            "h-9 px-3 gap-2 border-[#0074C7]/20 hover:border-[#0074C7]/40 transition-all max-w-[200px]",
          isFilterActive &&
            (activeButtonClassName ?? "border-[#0074C7] bg-[#0074C7]/5")
        )}
      >
        <Filter className="w-4 h-4 flex-shrink-0" />
        <span className="text-sm font-medium truncate">
          {isFilterActive ? getFilterDescription() : "Add Filters"}
        </span>
        {isFilterActive && (
          <Badge
            variant="secondary"
            className="ml-1 h-5 px-1.5 text-xs bg-[#0074C7]/10 text-[#0074C7] flex-shrink-0"
          >
            {getActiveFiltersCount()}
          </Badge>
        )}
        <ChevronDown
          className={cn(
            "w-4 h-4 transition-transform flex-shrink-0",
            isOpen && "rotate-180"
          )}
        />
      </Button>

      {/* Dropdown Content */}
      {isOpen && (
        <div
          className="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 w-[500px] max-w-[calc(100vw-2rem)] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-[100] overflow-visible"
          style={{ minHeight: "fit-content" }}
        >
          {/* Header */}
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Filter Data
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Select values to filter the report data. All filters work together
              (AND logic).
            </p>
          </div>

          {/* Filter Rows */}
          <div className="p-4 space-y-4 pb-12">
            <DimensionRow
              dimensionType="accounts"
              label="Accounts"
              selectedValues={
                stagedFilters["accounts-filter"]?.selectedValues || []
              }
              onValuesChange={(values) =>
                handleStagedFilterChange("accounts", values)
              }
            />
            <DimensionRow
              dimensionType="classes"
              label="Classes"
              selectedValues={
                stagedFilters["classes-filter"]?.selectedValues || []
              }
              onValuesChange={(values) =>
                handleStagedFilterChange("classes", values)
              }
            />
            <DimensionRow
              dimensionType="departments"
              label="Departments"
              selectedValues={
                stagedFilters["departments-filter"]?.selectedValues || []
              }
              onValuesChange={(values) =>
                handleStagedFilterChange("departments", values)
              }
            />
            <DimensionRow
              dimensionType="locations"
              label="Locations"
              selectedValues={
                stagedFilters["locations-filter"]?.selectedValues || []
              }
              onValuesChange={(values) =>
                handleStagedFilterChange("locations", values)
              }
            />
            <DimensionRow
              dimensionType="subsidiaries"
              label="Subsidiaries"
              selectedValues={
                stagedFilters["subsidiaries-filter"]?.selectedValues || []
              }
              onValuesChange={(values) =>
                handleStagedFilterChange("subsidiaries", values)
              }
            />
          </div>

          {/* Footer */}
          <div className="flex justify-between items-center p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50 relative z-10">
            <Button
              type="button"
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
              Apply Filters
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
