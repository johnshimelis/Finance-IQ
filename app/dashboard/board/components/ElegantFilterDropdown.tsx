"use client";

import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Filter,
  Plus,
  X,
  ChevronDown,
  Settings,
  Eye,
  EyeOff,
  Search,
  Check,
} from "lucide-react";
import {
  useAnalysisFilter,
  type AnalysisFilter,
  type DimensionColumnConfig,
} from "../contexts/AnalysisFilterContext";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { createClient } from "@/utils/supabase/client";
import { cn } from "@/lib/utils";

interface ElegantFilterDropdownProps {
  tableType: "incomeStatement" | "balanceSheet" | "cashFlow" | "kpiDashboard";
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

// Define available columns for each table type
const getAvailableColumns = (
  tableType: "incomeStatement" | "balanceSheet" | "cashFlow" | "kpiDashboard"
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
  } else if (tableType === "cashFlow") {
    return [
      ...baseColumns,
      { id: "activity_type", label: "Activity Type", defaultVisible: false },
      { id: "subsidiary", label: "Subsidiary", defaultVisible: false },
    ];
  } else {
    // kpiDashboard
    return [
      { id: "name", label: "KPI Name", defaultVisible: true },
      { id: "result", label: "Result", defaultVisible: true },
      { id: "status", label: "Status", defaultVisible: true },
      { id: "direction", label: "Direction", defaultVisible: true },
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

// DimensionRow Component
function DimensionRow({
  dimensionType,
  label,
  selectedValues,
  onValuesChange,
  mode,
}: DimensionRowProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [items, setItems] = useState<TableItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<TableItem[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { selectedInstance } = useNetSuiteInstance();
  const [userId, setUserId] = useState<string | null>(null);
  const config = dimensionConfigs[dimensionType];
  const dropdownRef = useRef<HTMLDivElement>(null);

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

  // Fetch data when dropdown opens
  useEffect(() => {
    if (
      isDropdownOpen &&
      items.length === 0 &&
      userId &&
      selectedInstance?.id
    ) {
      fetchData();
    }
  }, [isDropdownOpen, userId, selectedInstance?.id]);

  // Filter items based on search term
  useEffect(() => {
    if (!searchTerm) {
      setFilteredItems(items);
    } else {
      const filtered = items.filter((item) => {
        return item.name.toLowerCase().includes(searchTerm.toLowerCase());
      });
      setFilteredItems(filtered);
    }
  }, [searchTerm, items]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchData = async () => {
    if (!userId || !selectedInstance?.id) return;

    setLoading(true);
    setError(null);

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
    } catch (err) {
      console.error(`Error fetching ${dimensionType}:`, err);
      setError("Failed to fetch data");
    } finally {
      setLoading(false);
    }
  };

  const handleCheckboxChange = (item: TableItem, checked: boolean) => {
    if (checked) {
      const newValue = {
        id: item.id,
        name: item.name,
      };
      onValuesChange([...selectedValues, newValue]);
    } else {
      onValuesChange(selectedValues.filter((v) => v.id !== item.id));
    }
  };

  const isSelected = (item: TableItem) => {
    return selectedValues.some((v) => v.id === item.id);
  };

  const handleSelectAll = () => {
    const allValues = filteredItems.map((item) => ({
      id: item.id,
      name: item.name,
    }));
    onValuesChange(allValues);
  };

  const handleClearAll = () => {
    onValuesChange([]);
  };

  const isAllSelected =
    filteredItems.length > 0 && filteredItems.every((item) => isSelected(item));
  const hasSelections = selectedValues.length > 0;

  return (
    <div className="flex items-center gap-3">
      <label className="text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap min-w-[100px]">
        {config.icon} {config.label}
      </label>

      <div className="relative flex-1" ref={dropdownRef}>
        <button
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          className={cn(
            "w-full flex items-center justify-between px-3 py-2 text-left border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 hover:border-gray-400 dark:hover:border-gray-500 transition-colors",
            isDropdownOpen && "border-[#0074C7] ring-1 ring-[#0074C7]/20"
          )}
        >
          <span className="text-sm">
            {selectedValues.length > 0
              ? `${selectedValues.length} selected`
              : "Select..."}
          </span>
          <ChevronDown
            className={cn(
              "w-4 h-4 transition-transform",
              isDropdownOpen && "rotate-180"
            )}
          />
        </button>

        {isDropdownOpen && (
          <div className="absolute z-[100] w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg">
            <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-2 space-y-2">
              <div className="relative">
                <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 focus:outline-none focus:ring-1 focus:ring-[#0074C7] focus:border-[#0074C7]"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSelectAll}
                  disabled={filteredItems.length === 0 || isAllSelected}
                  className="h-7 px-2 text-xs"
                >
                  Select All
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleClearAll}
                  disabled={!hasSelections}
                  className="h-7 px-2 text-xs"
                >
                  Clear All
                </Button>
              </div>
            </div>

            <div className="max-h-60 overflow-y-auto">
              {loading ? (
                <div className="p-4 text-center text-sm text-gray-500">
                  Loading...
                </div>
              ) : error ? (
                <div className="p-4 text-center text-sm text-red-500">
                  {error}
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="p-4 text-center text-sm text-gray-500">
                  No items found
                </div>
              ) : (
                <div className="p-2 space-y-1">
                  {filteredItems.map((item) => {
                    return (
                      <label
                        key={item.id}
                        className="flex items-center gap-3 p-2 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer rounded-md transition-colors"
                      >
                        <Checkbox
                          checked={isSelected(item)}
                          onCheckedChange={(checked) =>
                            handleCheckboxChange(item, checked as boolean)
                          }
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-gray-900 dark:text-white truncate">
                            {item.name}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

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
    resetColumnSelections,
    setDimensionColumnType,
    setDimensionColumnValues,
    clearDimensionColumns,
    getDimensionColumns,
  } = useAnalysisFilter();

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"filters" | "columns">("filters");
  const [stagedFilters, setStagedFilters] = useState<
    Record<string, AnalysisFilter>
  >({});
  const [stagedDimensionColumns, setStagedDimensionColumns] =
    useState<DimensionColumnConfig>({
      dimensionType: null,
      selectedValues: [],
    });
  const dropdownRef = useRef<HTMLDivElement>(null);

  const dimensionColumns = columnSelections[tableType].dimensionColumns;
  const activeFilters = Object.values(filters).filter(
    (filter) => filter.selectedValues.length > 0
  );

  // Calculate hasDimensionColumns early
  const hasDimensionColumns =
    dimensionColumns.dimensionType &&
    dimensionColumns.selectedValues.length > 0;

  // Initialize staged state from context when dropdown opens
  useEffect(() => {
    if (isOpen) {
      setStagedFilters(filters);
      setStagedDimensionColumns(getDimensionColumns(tableType));
    }
  }, [isOpen, filters, getDimensionColumns, tableType]);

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

  const handleStagedColumnChange = (
    type: string,
    values: { id: string; name: string }[]
  ) => {
    if (values.length > 0) {
      setStagedDimensionColumns({
        dimensionType: type as any,
        selectedValues: values,
      });
    } else if (stagedDimensionColumns.dimensionType === type) {
      setStagedDimensionColumns({ dimensionType: null, selectedValues: [] });
    }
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

    // Apply staged dimension columns
    if (stagedDimensionColumns.dimensionType) {
      setDimensionColumnType(tableType, stagedDimensionColumns.dimensionType);
      setDimensionColumnValues(
        tableType,
        stagedDimensionColumns.selectedValues
      );
    } else {
      clearDimensionColumns(tableType);
    }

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
          {/* Tabs */}
          <div className="flex border-b border-gray-200 dark:border-gray-700">
            <button
              onClick={() => setActiveTab("filters")}
              className={cn(
                "flex-1 px-4 py-3 text-sm font-medium transition-colors",
                activeTab === "filters"
                  ? "text-[#0074C7] border-b-2 border-[#0074C7] bg-[#0074C7]/5"
                  : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
              )}
            >
              Filters
            </button>
            <button
              onClick={() => setActiveTab("columns")}
              className={cn(
                "flex-1 px-4 py-3 text-sm font-medium transition-colors",
                activeTab === "columns"
                  ? "text-[#0074C7] border-b-2 border-[#0074C7] bg-[#0074C7]/5"
                  : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
              )}
            >
              Column Configuration
            </button>
          </div>

          {/* Tab Content */}
          <div className="p-3 pb-12">
            {activeTab === "filters" && (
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
            )}

            {activeTab === "columns" && (
              <div className="space-y-3">
                <h4 className="text-sm font-medium text-gray-900 dark:text-white">
                  Configure Dimension Columns
                </h4>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Select a dimension type and values to add as columns. Only one
                  dimension type can be active at a time.
                </p>

                <div className="space-y-3">
                  <DimensionRow
                    dimensionType="accounts"
                    label="Accounts"
                    selectedValues={
                      stagedDimensionColumns.dimensionType === "accounts"
                        ? stagedDimensionColumns.selectedValues
                        : []
                    }
                    onValuesChange={(vals) =>
                      handleStagedColumnChange("accounts", vals)
                    }
                    mode="column"
                  />
                  <DimensionRow
                    dimensionType="classes"
                    label="Classes"
                    selectedValues={
                      stagedDimensionColumns.dimensionType === "classes"
                        ? stagedDimensionColumns.selectedValues
                        : []
                    }
                    onValuesChange={(vals) =>
                      handleStagedColumnChange("classes", vals)
                    }
                    mode="column"
                  />
                  <DimensionRow
                    dimensionType="departments"
                    label="Departments"
                    selectedValues={
                      stagedDimensionColumns.dimensionType === "departments"
                        ? stagedDimensionColumns.selectedValues
                        : []
                    }
                    onValuesChange={(vals) =>
                      handleStagedColumnChange("departments", vals)
                    }
                    mode="column"
                  />
                  <DimensionRow
                    dimensionType="locations"
                    label="Locations"
                    selectedValues={
                      stagedDimensionColumns.dimensionType === "locations"
                        ? stagedDimensionColumns.selectedValues
                        : []
                    }
                    onValuesChange={(vals) =>
                      handleStagedColumnChange("locations", vals)
                    }
                    mode="column"
                  />
                  <DimensionRow
                    dimensionType="subsidiaries"
                    label="Subsidiaries"
                    selectedValues={
                      stagedDimensionColumns.dimensionType === "subsidiaries"
                        ? stagedDimensionColumns.selectedValues
                        : []
                    }
                    onValuesChange={(vals) =>
                      handleStagedColumnChange("subsidiaries", vals)
                    }
                    mode="column"
                  />
                </div>
              </div>
            )}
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
