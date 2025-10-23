"use client";

import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Settings, ChevronDown, Check } from "lucide-react";
import {
  useAnalysisFilter,
  type AnalysisFilter,
  type DimensionColumnConfig,
} from "../contexts/AnalysisFilterContext";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { createClient } from "@/utils/supabase/client";
import { cn } from "@/lib/utils";

interface ColumnConfigDropdownProps {
  tableType: "incomeStatement" | "balanceSheet" | "cashFlow" | "kpiDashboard";
  className?: string;
  forceOpen?: boolean;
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
        setItems(result.data || []);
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

export default function ColumnConfigDropdown({
  tableType,
  className = "",
  forceOpen = false,
}: ColumnConfigDropdownProps) {
  const {
    columnSelections,
    setDimensionColumnType,
    setDimensionColumnValues,
    clearDimensionColumns,
    getDimensionColumns,
    setDimensionColumns,
  } = useAnalysisFilter();

  const [isOpen, setIsOpen] = useState(forceOpen);
  const [stagedDimensionColumns, setStagedDimensionColumns] =
    useState<DimensionColumnConfig>({
      dimensionType: null,
      selectedValues: [],
      includeConsolidated: false,
    });
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Update isOpen when forceOpen changes
  useEffect(() => {
    setIsOpen(forceOpen);
  }, [forceOpen]);

  const dimensionColumns = columnSelections[tableType].dimensionColumns;

  // Calculate hasDimensionColumns early
  const hasDimensionColumns =
    dimensionColumns.dimensionType &&
    dimensionColumns.selectedValues.length > 0;

  // Initialize staged state from context when dropdown opens
  useEffect(() => {
    if (isOpen) {
      setStagedDimensionColumns(getDimensionColumns(tableType));
    }
  }, [isOpen, getDimensionColumns, tableType]);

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
    // Apply staged dimension columns
    if (stagedDimensionColumns.dimensionType) {
      setDimensionColumnType(tableType, stagedDimensionColumns.dimensionType);
      setDimensionColumnValues(
        tableType,
        stagedDimensionColumns.selectedValues
      );
      // Set consolidated flag
      setDimensionColumns(tableType, {
        ...stagedDimensionColumns,
        includeConsolidated: stagedDimensionColumns.includeConsolidated,
      });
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
      {/* Column Config Button */}
      <Button
        variant="outline"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "h-10 px-4 gap-2 border-[#0074C7]/20 hover:border-[#0074C7]/40 transition-all",
          hasDimensionColumns && "border-[#0074C7] bg-[#0074C7]/5"
        )}
      >
        <Settings className="w-4 h-4" />
        {hasDimensionColumns && (
          <Badge
            variant="secondary"
            className="ml-1 h-5 px-1.5 text-xs bg-[#0074C7]/10 text-[#0074C7]"
          >
            {stagedDimensionColumns.selectedValues.length}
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
                Configure Dimension Columns
              </h4>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Select a dimension type and values to add as columns. Only one
                dimension type can be active at a time.
              </p>

              <div className="space-y-3">
                {/* Consolidated Column Toggle */}
                <div className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-700 rounded-md bg-gray-50 dark:bg-gray-700/50">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">📊</span>
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      Consolidated Col
                    </span>
                    <span className="text-xs text-gray-600 dark:text-gray-400">
                      (Sum of all dimension values)
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setStagedDimensionColumns((prev) => ({
                        ...prev,
                        includeConsolidated: !prev.includeConsolidated,
                      }))
                    }
                    className={cn(
                      "h-7 px-2 text-xs",
                      stagedDimensionColumns.includeConsolidated &&
                        "bg-[#0074C7] text-white hover:bg-[#005a9c]"
                    )}
                  >
                    {stagedDimensionColumns.includeConsolidated
                      ? "Enabled"
                      : "Enable"}
                  </Button>
                </div>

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
