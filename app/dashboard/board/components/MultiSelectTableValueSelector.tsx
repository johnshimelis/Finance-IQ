"use client";

import React, { useState, useEffect } from "react";
import { CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  CreditCard,
  Layers,
  Briefcase,
  MapPin,
  Building,
  Search,
  ChevronDown,
  Check,
  AlertCircle,
  Loader2,
  X,
  CheckSquare,
  Square,
} from "lucide-react";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { createClient } from "@/utils/supabase/client";

interface MultiSelectTableValueSelectorProps {
  type?: "accounts" | "classes" | "departments" | "locations" | "subsidiaries";
  selectedValues?: {
    id: string;
    name: string;
  }[];
  onValuesSelect: (values: { id: string; name: string }[]) => void;
  maxSelections?: number;
  useFinancialDataSource?: boolean;
}

interface TableItem {
  id: string;
  name?: string;
  fullname?: string;
  acctnumber?: string;
  accountsearchdisplaynamecopy?: string;
  accttype?: string;
  currency?: string;
  currency_name?: string;
  issummary?: string;
  isinactive?: string;
  includechildren?: string;
  iselimination?: string;
  legalname?: string;
  parent?: string;
  parent_name?: string;
  links?: any[];
  displayName?: string;
  secondaryInfo?: string | null;
}

const tableConfigs = {
  accounts: {
    title: "Select Accounts",
    icon: <CreditCard className="w-6 h-6" />,
    description: "Choose one or more accounts for your dashboard",
    color:
      "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800",
    displayField: "accountsearchdisplaynamecopy",
    secondaryField: "acctnumber",
    additionalFields: ["accttype", "currency_name"],
  },
  classes: {
    title: "Select Classes",
    icon: <Layers className="w-6 h-6" />,
    description: "Choose one or more classes for your dashboard",
    color:
      "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800",
    displayField: "name",
    secondaryField: "fullname",
    additionalFields: ["includechildren"],
  },
  departments: {
    title: "Select Departments",
    icon: <Briefcase className="w-6 h-6" />,
    description: "Choose one or more departments for your dashboard",
    color:
      "bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800",
    displayField: "name",
    secondaryField: "fullname",
    additionalFields: ["includechildren"],
  },
  locations: {
    title: "Select Locations",
    icon: <MapPin className="w-6 h-6" />,
    description: "Choose one or more locations for your dashboard",
    color:
      "bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800",
    displayField: "name",
    secondaryField: "fullname",
    additionalFields: ["includechildren"],
  },
  subsidiaries: {
    title: "Select Subsidiaries",
    icon: <Building className="w-6 h-6" />,
    description: "Choose one or more subsidiaries for your dashboard",
    color: "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800",
    displayField: "name",
    secondaryField: "legalname",
    additionalFields: ["iselimination"],
  },
};

export default function MultiSelectTableValueSelector({
  type,
  selectedValues = [],
  onValuesSelect,
  maxSelections,
  useFinancialDataSource = false,
}: MultiSelectTableValueSelectorProps) {
  const [items, setItems] = useState<TableItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<TableItem[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(
    new Set()
  );

  const { selectedInstance } = useNetSuiteInstance();
  const [userId, setUserId] = useState<string | null>(null);
  const config = type ? tableConfigs[type] : null;

  // Fetch data from database instead of NetSuite
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize selected item IDs from selectedValues prop
  useEffect(() => {
    const ids = new Set(selectedValues.map((v) => v.id));
    setSelectedItemIds(ids);
  }, [selectedValues]);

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

  // Fetch items from database or financial data
  const fetchItems = async () => {
    if (!selectedInstance?.id || !type || !userId) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let response;

      if (useFinancialDataSource) {
        // Fetch from financial data dimensions API
        response = await fetch(
          `/api/financial-data/dimensions?userId=${userId}&instanceId=${selectedInstance.id}&dimensionType=${type}`
        );
      } else {
        // Fetch from tables data API (existing behavior)
        response = await fetch(
          `/api/tables-data?instanceId=${selectedInstance.id}&dataType=${type}`
        );
      }

      const result = await response.json();

      if (result.success && result.data) {
        let itemList;

        if (useFinancialDataSource) {
          // Financial data API returns simplified format
          itemList = result.data.map((item: any) => ({
            id: item.id,
            name: item.name,
            displayName: item.name,
            secondaryInfo: null,
          }));
        } else {
          // Tables data API returns full NetSuite format
          itemList = result.data
            .filter((item: TableItem) => item.isinactive !== "T") // Filter out inactive items (T = true, F = false)
            .map((item: TableItem) => {
              const displayName =
                (config && item[config.displayField as keyof TableItem]) ||
                item.name ||
                "Unnamed";
              const secondaryInfo = config
                ? item[config.secondaryField as keyof TableItem]
                : null;

              return {
                ...item,
                id: item.id,
                name: displayName,
                // Store additional info for display
                displayName: displayName,
                secondaryInfo: secondaryInfo,
              };
            });
        }

        setItems(itemList);
        setFilteredItems(itemList);
      } else {
        setError(result.error || "Failed to fetch data");
      }
    } catch (err) {
      console.error("Error fetching items:", err);
      setError("Failed to fetch items from database");
    } finally {
      setLoading(false);
    }
  };

  // Fetch items on mount
  useEffect(() => {
    fetchItems();
  }, [type, selectedInstance, userId, useFinancialDataSource]);

  // Filter items based on search term
  useEffect(() => {
    if (!searchTerm) {
      setFilteredItems(items);
    } else {
      const filtered = items.filter((item) => {
        const searchValue = searchTerm.toLowerCase();
        const name = (item.displayName || item.name || "")
          .toString()
          .toLowerCase();
        const secondary = (item.secondaryInfo || "").toString().toLowerCase();
        return name.includes(searchValue) || secondary.includes(searchValue);
      });
      setFilteredItems(filtered);
    }
  }, [searchTerm, items]);

  const handleItemToggle = (item: TableItem) => {
    const newSelectedIds = new Set(selectedItemIds);

    if (newSelectedIds.has(item.id)) {
      newSelectedIds.delete(item.id);
    } else {
      // Check max selections limit
      if (maxSelections && newSelectedIds.size >= maxSelections) {
        return;
      }
      newSelectedIds.add(item.id);
    }

    setSelectedItemIds(newSelectedIds);

    // Update the selected values
    const selectedItems = items.filter((item) => newSelectedIds.has(item.id));
    const selectedValues = selectedItems.map((item) => {
      const displayName = item.displayName || item.name || "Unnamed";
      const secondaryInfo = item.secondaryInfo;
      const fullName = secondaryInfo
        ? `${displayName} (${secondaryInfo})`
        : displayName;

      return {
        id: item.id,
        name: fullName.toString(),
      };
    });

    onValuesSelect(selectedValues);
  };

  const handleSelectAll = () => {
    const allIds = new Set(filteredItems.map((item) => item.id));
    setSelectedItemIds(allIds);

    const selectedItems = items.filter((item) => allIds.has(item.id));
    const selectedValues = selectedItems.map((item) => {
      const displayName = item.displayName || item.name || "Unnamed";
      const secondaryInfo = item.secondaryInfo;
      const fullName = secondaryInfo
        ? `${displayName} (${secondaryInfo})`
        : displayName;

      return {
        id: item.id,
        name: fullName.toString(),
      };
    });

    onValuesSelect(selectedValues);
  };

  const handleClearAll = () => {
    setSelectedItemIds(new Set());
    onValuesSelect([]);
  };

  const handleRemoveItem = (itemId: string) => {
    const newSelectedIds = new Set(selectedItemIds);
    newSelectedIds.delete(itemId);
    setSelectedItemIds(newSelectedIds);

    const selectedItems = items.filter((item) => newSelectedIds.has(item.id));
    const selectedValues = selectedItems.map((item) => {
      const displayName = item.displayName || item.name || "Unnamed";
      const secondaryInfo = item.secondaryInfo;
      const fullName = secondaryInfo
        ? `${displayName} (${secondaryInfo})`
        : displayName;

      return {
        id: item.id,
        name: fullName.toString(),
      };
    });

    onValuesSelect(selectedValues);
  };

  if (!type || !config) {
    return (
      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-gray-50 dark:bg-gray-900/20 border-gray-200 dark:border-gray-800">
              <Search className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-medium text-foreground">
                Select Type First
              </h3>
              <p className="text-muted-foreground">
                Choose a dashboard type to select specific values
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white pb-10">
          <div className="p-0">
            <div className="p-4 text-center text-muted-foreground">
              Please select a dashboard type first
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isAllSelected =
    filteredItems.length > 0 &&
    filteredItems.every((item) => selectedItemIds.has(item.id));
  const isSomeSelected = filteredItems.some((item) =>
    selectedItemIds.has(item.id)
  );

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3 mb-2">
          <div className={`p-2 rounded-lg ${config.color}`}>{config.icon}</div>
          <div>
            <h3 className="text-lg font-medium text-foreground">
              {config.title}
            </h3>
            <p className="text-muted-foreground">{config.description}</p>
          </div>
        </div>
      </div>

      {/* Selected Items Display */}
      {selectedValues.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium text-foreground">
              Selected Items ({selectedValues.length})
            </h4>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearAll}
              className="text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              Clear All
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {selectedValues.map((value) => (
              <Badge
                key={value.id}
                variant="secondary"
                className="flex items-center gap-2 pr-2"
              >
                <span className="truncate max-w-[200px]">{value.name}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRemoveItem(value.id)}
                  className="h-4 w-4 p-0 hover:bg-red-100 hover:text-red-600"
                >
                  <X className="h-3 w-3" />
                </Button>
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Selection Area */}
      <div className="bg-white pb-10">
        <div className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="flex items-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin text-[#0074C7]" />
                <span className="text-muted-foreground">Loading {type}...</span>
              </div>
            </div>
          ) : error ? (
            <div className="flex items-center justify-center py-8">
              <div className="flex flex-col items-center gap-2 text-center">
                <AlertCircle className="w-8 h-8 text-red-500" />
                <div>
                  <p className="font-medium text-foreground">
                    Error loading {type}
                  </p>
                  <p className="text-sm text-muted-foreground">{error}</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchItems}
                  className="mt-2"
                >
                  Try Again
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Search Input */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={`Search ${type}...`}
                  className="w-full pl-10 pr-4 py-3 border border-border rounded-lg text-foreground focus:ring-2 focus:ring-[#0074C7] focus:border-transparent bg-white"
                />
              </div>

              {/* Select All / Clear All Controls */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={isAllSelected ? handleClearAll : handleSelectAll}
                    className="text-sm"
                  >
                    {isAllSelected ? (
                      <>
                        <Square className="w-4 h-4 mr-1" />
                        Clear All
                      </>
                    ) : (
                      <>
                        <CheckSquare className="w-4 h-4 mr-1" />
                        Select All
                      </>
                    )}
                  </Button>
                </div>
                <div className="text-sm text-muted-foreground">
                  {selectedItemIds.size} of {filteredItems.length} selected
                </div>
              </div>

              {/* Items List */}
              <div className="max-h-60 overflow-y-auto border border-border rounded-lg">
                {filteredItems.length === 0 ? (
                  <div className="p-4 text-center text-muted-foreground">
                    {searchTerm
                      ? `No ${type} found matching "${searchTerm}"`
                      : `No ${type} available`}
                  </div>
                ) : (
                  filteredItems.map((item) => {
                    const displayName =
                      item.displayName || item.name || "Unnamed";
                    const secondaryInfo = item.secondaryInfo;
                    const isSelected = selectedItemIds.has(item.id);
                    const isDisabled =
                      !!maxSelections &&
                      !isSelected &&
                      selectedItemIds.size >= (maxSelections || 0);

                    return (
                      <div
                        key={item.id}
                        onClick={() => !isDisabled && handleItemToggle(item)}
                        className={`p-3 hover:bg-muted cursor-pointer border-b border-border last:border-b-0 flex items-start gap-3 ${
                          isDisabled ? "opacity-50 cursor-not-allowed" : ""
                        }`}
                      >
                        <Checkbox
                          checked={isSelected}
                          disabled={isDisabled}
                          className="mt-0.5"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-foreground">
                            {displayName.toString()}
                          </div>
                          {secondaryInfo && (
                            <div className="text-sm text-muted-foreground">
                              {secondaryInfo.toString()}
                            </div>
                          )}
                          {/* Show additional info based on type */}
                          {type === "accounts" && item.accttype && (
                            <div className="text-xs text-muted-foreground">
                              Type: {item.accttype}
                            </div>
                          )}
                          {type === "accounts" && item.currency_name && (
                            <div className="text-xs text-muted-foreground">
                              Currency: {item.currency_name}
                            </div>
                          )}
                          {(type === "classes" ||
                            type === "departments" ||
                            type === "locations") &&
                            item.includechildren && (
                              <div className="text-xs text-muted-foreground">
                                Includes Children:{" "}
                                {item.includechildren === "T" ? "Yes" : "No"}
                              </div>
                            )}
                          {type === "subsidiaries" && item.iselimination && (
                            <div className="text-xs text-muted-foreground">
                              Elimination:{" "}
                              {item.iselimination === "T" ? "Yes" : "No"}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Statistics */}
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Badge variant="secondary" className="text-xs">
                    {items.length} available
                  </Badge>
                </div>
                {searchTerm && (
                  <div className="flex items-center gap-1">
                    <Badge variant="outline" className="text-xs">
                      {filteredItems.length} matching
                    </Badge>
                  </div>
                )}
                {maxSelections && (
                  <div className="flex items-center gap-1">
                    <Badge variant="outline" className="text-xs">
                      Max {maxSelections} selections
                    </Badge>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
