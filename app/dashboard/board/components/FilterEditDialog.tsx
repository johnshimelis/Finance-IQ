"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronDown, Check, Save } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { cn } from "@/lib/utils";

interface FilterEditDialogProps {
  isOpen: boolean;
  onClose: () => void;
  currentFilters: any;
  onSave: (filters: any) => Promise<void>;
}

interface TableItem {
  id: string;
  name: string;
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

// EXACT copy of DimensionRow from DataFiltersDropdown
function DimensionRow({
  dimensionType,
  label,
  selectedValues,
  onValuesChange,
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

export function FilterEditDialog({
  isOpen,
  onClose,
  currentFilters,
  onSave,
}: FilterEditDialogProps) {
  const [stagedFilters, setStagedFilters] = useState(currentFilters);
  const [isSaving, setIsSaving] = useState(false);

  // Initialize when dialog opens
  useEffect(() => {
    if (isOpen) {
      setStagedFilters(currentFilters);
    }
  }, [isOpen, currentFilters]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave(stagedFilters);
      onClose();
    } catch (error) {
      console.error("Error saving filters:", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Filters</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Select values for each dimension to filter your data
          </p>

          <div className="space-y-3">
            {/* Accounts Filter */}
            <DimensionRow
              dimensionType="accounts"
              label="Accounts"
              selectedValues={
                stagedFilters["accounts-filter"]?.selectedValues || []
              }
              onValuesChange={(values) => {
                setStagedFilters((prev) => ({
                  ...prev,
                  "accounts-filter":
                    values.length > 0
                      ? {
                          id: "accounts-filter",
                          type: "accounts",
                          selectedValues: values,
                        }
                      : undefined,
                }));
              }}
            />

            {/* Classes Filter */}
            <DimensionRow
              dimensionType="classes"
              label="Classes"
              selectedValues={
                stagedFilters["classes-filter"]?.selectedValues || []
              }
              onValuesChange={(values) => {
                setStagedFilters((prev) => ({
                  ...prev,
                  "classes-filter":
                    values.length > 0
                      ? {
                          id: "classes-filter",
                          type: "classes",
                          selectedValues: values,
                        }
                      : undefined,
                }));
              }}
            />

            {/* Departments Filter */}
            <DimensionRow
              dimensionType="departments"
              label="Departments"
              selectedValues={
                stagedFilters["departments-filter"]?.selectedValues || []
              }
              onValuesChange={(values) => {
                setStagedFilters((prev) => ({
                  ...prev,
                  "departments-filter":
                    values.length > 0
                      ? {
                          id: "departments-filter",
                          type: "departments",
                          selectedValues: values,
                        }
                      : undefined,
                }));
              }}
            />

            {/* Locations Filter */}
            <DimensionRow
              dimensionType="locations"
              label="Locations"
              selectedValues={
                stagedFilters["locations-filter"]?.selectedValues || []
              }
              onValuesChange={(values) => {
                setStagedFilters((prev) => ({
                  ...prev,
                  "locations-filter":
                    values.length > 0
                      ? {
                          id: "locations-filter",
                          type: "locations",
                          selectedValues: values,
                        }
                      : undefined,
                }));
              }}
            />

            {/* Subsidiaries Filter */}
            <DimensionRow
              dimensionType="subsidiaries"
              label="Subsidiaries"
              selectedValues={
                stagedFilters["subsidiaries-filter"]?.selectedValues || []
              }
              onValuesChange={(values) => {
                setStagedFilters((prev) => ({
                  ...prev,
                  "subsidiaries-filter":
                    values.length > 0
                      ? {
                          id: "subsidiaries-filter",
                          type: "subsidiaries",
                          selectedValues: values,
                        }
                      : undefined,
                }));
              }}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            <Save className="h-4 w-4 mr-2" />
            {isSaving ? "Saving..." : "Save"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
