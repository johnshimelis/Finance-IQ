"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Settings, ChevronDown, Check } from "lucide-react";
import {
  useFinanceData,
  type DimensionColumnConfig,
  type DetailLevel,
} from "../contexts/FinanceDataContext";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { createClient } from "@/utils/supabase/client";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Label } from "@/components/ui/label";
import { IncomeStatementBlock, BalanceSheetBlock } from "../../types/blocks";
import {
  getFriendlyComparisonOptions,
  parseComparisonPeriod,
  getAggregatedPeriodKeys,
  convertPeriodToAggregatedFormat,
  getCurrentQuarterToDate,
  getCurrentYearToDate,
  formatPeriodDisplay,
} from "../utils/topAccountsUtils";
import { type SelectedPeriod } from "../utils/financialDataService";

interface ReportColumnConfigDrawerProps {
  tableType: "incomeStatement" | "balanceSheet";
  className?: string;
  forceOpen?: boolean;
  onApply?: () => void;
  block?: IncomeStatementBlock | BalanceSheetBlock;
  onBlockUpdate?: (block: IncomeStatementBlock | BalanceSheetBlock) => void;
  selectedPeriod?: SelectedPeriod; // Cover page's selected period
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
    icon: "🏢",
    label: "Subsidiaries",
  },
};

const DimensionRow = ({
  dimensionType,
  label,
  selectedValues,
  onValuesChange,
  mode,
}: DimensionRowProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [items, setItems] = useState<TableItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { selectedInstance } = useNetSuiteInstance();
  const [userId, setUserId] = useState<string | null>(null);

  // Get user ID from Supabase session
  useEffect(() => {
    const getUser = async () => {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session?.user?.id) {
        setUserId(session.user.id);
      }
    };
    getUser();
  }, []);

  // Fetch dimension data
  useEffect(() => {
    if (!userId || !selectedInstance?.id || !isOpen) return;

    const fetchItems = async () => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams({
          userId: userId,
          instanceId: selectedInstance.id,
          dimensionType: dimensionType,
        });

        const response = await fetch(
          `/api/financial-data/dimensions?${params}`
        );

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
        setItems([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchItems();
  }, [userId, selectedInstance?.id, dimensionType, isOpen]);

  const filteredItems = Array.isArray(items)
    ? items.filter((item) =>
        item.name.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : [];

  const handleToggle = (item: TableItem) => {
    const isSelected = selectedValues.some((v) => v.id === item.id);
    if (isSelected) {
      onValuesChange(selectedValues.filter((v) => v.id !== item.id));
    } else {
      onValuesChange([...selectedValues, { id: item.id, name: item.name }]);
    }
  };

  const config = dimensionConfigs[dimensionType];

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <span className="text-lg">{config.icon}</span>
          <span className="text-sm font-medium text-foreground">{label}</span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsOpen(!isOpen)}
          className="h-6 px-2 text-xs"
        >
          <ChevronDown
            className={cn(
              "h-3 w-3 transition-transform",
              isOpen && "rotate-180"
            )}
          />
        </Button>
      </div>

      {isOpen && (
        <div className="space-y-2 pl-6">
          <div className="relative">
            <input
              type="text"
              placeholder={`Search ${label.toLowerCase()}...`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-1.5 text-xs border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="max-h-32 overflow-y-auto space-y-1">
            {isLoading ? (
              <div className="text-xs text-muted-foreground py-2">
                Loading...
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="text-xs text-muted-foreground py-2">
                No items found
              </div>
            ) : (
              filteredItems.map((item) => {
                const isSelected = selectedValues.some((v) => v.id === item.id);
                return (
                  <div
                    key={item.id}
                    className="flex items-center space-x-2 py-1 px-2 rounded hover:bg-muted cursor-pointer"
                    onClick={() => handleToggle(item)}
                  >
                    <div className="flex-shrink-0">
                      {isSelected ? (
                        <Check className="h-3 w-3 text-blue-600" />
                      ) : (
                        <div className="h-3 w-3 border border-muted-foreground rounded" />
                      )}
                    </div>
                    <span className="text-xs text-foreground truncate">
                      {item.name}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default function ReportColumnConfigDrawer({
  tableType,
  className = "",
  forceOpen = false,
  onApply,
  block,
  onBlockUpdate,
  selectedPeriod,
}: ReportColumnConfigDrawerProps) {
  const {
    columnSelections,
    setDimensionColumnType,
    setDimensionColumnValues,
    clearDimensionColumns,
    getDimensionColumns,
    setDetailLevel,
    getDetailLevel,
    financialData,
  } = useFinanceData();

  const [isOpen, setIsOpen] = useState(forceOpen);
  const [isColumnSettingsExpanded, setIsColumnSettingsExpanded] =
    useState(true);
  const [stagedDimensionColumns, setStagedDimensionColumns] =
    useState<DimensionColumnConfig>({
      dimensionType: null,
      selectedValues: [],
    });
  const [stagedDetailLevel, setStagedDetailLevel] =
    useState<DetailLevel>("detailed");
  const [stagedAggregationMode, setStagedAggregationMode] = useState<
    "month" | "quarter" | "year"
  >("month");
  const [stagedPeriodKey, setStagedPeriodKey] = useState<string>("");
  const [stagedComparisonPeriodKey, setStagedComparisonPeriodKey] = useState<
    string | null
  >(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Update isOpen when forceOpen changes
  useEffect(() => {
    setIsOpen(forceOpen);
    if (forceOpen) {
      setIsColumnSettingsExpanded(true);
    }
  }, [forceOpen]);

  const dimensionColumns = columnSelections[tableType].dimensionColumns;

  // Calculate hasDimensionColumns early
  const hasDimensionColumns =
    dimensionColumns.dimensionType &&
    dimensionColumns.selectedValues.length > 0;

  // Get base monthly period keys
  const basePeriodKeys = useMemo(() => {
    if (!financialData) return [];
    return Object.keys(financialData)
      .filter((k) => /-\d{4}$/.test(k))
      .sort((a, b) => {
        const months = [
          "january",
          "february",
          "march",
          "april",
          "may",
          "june",
          "july",
          "august",
          "september",
          "october",
          "november",
          "december",
        ];
        const toDate = (key: string) => {
          const [m, y] = key.split("-");
          return new Date(parseInt(y), months.indexOf(m.toLowerCase()));
        };
        return toDate(a).getTime() - toDate(b).getTime();
      });
  }, [financialData]);

  // Get aggregated period keys based on current aggregation mode
  const periodKeys = useMemo(() => {
    return getAggregatedPeriodKeys(basePeriodKeys, stagedAggregationMode);
  }, [basePeriodKeys, stagedAggregationMode]);

  // Get comparison options
  const comparisonOptions = useMemo(() => {
    return getFriendlyComparisonOptions(
      stagedPeriodKey,
      periodKeys,
      stagedAggregationMode
    );
  }, [stagedPeriodKey, periodKeys, stagedAggregationMode]);

  // Determine the current comparison option value (could be friendly or direct period key)
  const currentComparisonValue = useMemo(() => {
    if (!stagedComparisonPeriodKey) return "none";
    // Check if it's a friendly option
    const friendlyMatch = comparisonOptions.find(
      (opt) =>
        opt.isFriendly &&
        opt.value !== "none" &&
        opt.value === stagedComparisonPeriodKey
    );
    if (friendlyMatch) return friendlyMatch.value;
    // Check if it's a direct period key
    const directMatch = comparisonOptions.find(
      (opt) => !opt.isFriendly && opt.value === stagedComparisonPeriodKey
    );
    if (directMatch) return directMatch.value;
    // Default to the period key itself if it exists in periodKeys
    return stagedComparisonPeriodKey;
  }, [stagedComparisonPeriodKey, comparisonOptions]);

  // Helper function to convert SelectedPeriod to period key
  const getCurrentPeriodKey = (period: SelectedPeriod): string => {
    const monthNames = [
      "january",
      "february",
      "march",
      "april",
      "may",
      "june",
      "july",
      "august",
      "september",
      "october",
      "november",
      "december",
    ];

    // For quarterly view, use the first month of the quarter
    let month: string;
    if (period.viewMode === "quarterly") {
      const quarterStartMonths = {
        1: 0, // January (Q1)
        2: 3, // April (Q2)
        3: 6, // July (Q3)
        4: 9, // October (Q4)
      };
      month = monthNames[quarterStartMonths[period.activeQuarter]];
    } else {
      // For monthly view, use the selected month
      month = monthNames[parseInt(period.month) - 1];
    }

    return `${month}-${period.year}`;
  };

  // Initialize staged values when dropdown opens
  useEffect(() => {
    if (isOpen) {
      setStagedDimensionColumns(dimensionColumns);
      setStagedDetailLevel(getDetailLevel(tableType));

      // Initialize time comparison settings from block
      if (block) {
        const aggregationMode = block.aggregationMode || "month";
        setStagedAggregationMode(aggregationMode);

        // Calculate period key - prioritize block's periodKey, then selectedPeriod, then most recent
        let periodKey = "";

        // If block has a periodKey, use it (user has overridden)
        if (block.periodKey) {
          periodKey = block.periodKey;
        } else if (selectedPeriod) {
          // Use cover page's selectedPeriod
          periodKey = getCurrentPeriodKey(selectedPeriod);
        } else {
          // Fallback to most recent period
          periodKey = basePeriodKeys[basePeriodKeys.length - 1] || "";
        }

        // Convert period key to aggregated format if needed
        if (periodKey && aggregationMode !== "month") {
          const converted = convertPeriodToAggregatedFormat(
            periodKey,
            aggregationMode
          );
          if (
            converted &&
            getAggregatedPeriodKeys(basePeriodKeys, aggregationMode).includes(
              converted
            )
          ) {
            periodKey = converted;
          } else {
            // If conversion doesn't work, calculate from aggregation mode
            if (aggregationMode === "quarter") {
              const currentQuarter = getCurrentQuarterToDate();
              const availablePeriods = getAggregatedPeriodKeys(
                basePeriodKeys,
                aggregationMode
              );
              periodKey = availablePeriods.includes(currentQuarter)
                ? currentQuarter
                : availablePeriods[0] || currentQuarter;
            } else if (aggregationMode === "year") {
              const currentYear = getCurrentYearToDate();
              const availablePeriods = getAggregatedPeriodKeys(
                basePeriodKeys,
                aggregationMode
              );
              periodKey = availablePeriods.includes(currentYear)
                ? currentYear
                : availablePeriods[0] || currentYear;
            }
          }
        }

        setStagedPeriodKey(periodKey);
        setStagedComparisonPeriodKey(block.comparisonPeriodKey || null);
      } else {
        // Default values - use selectedPeriod if available
        setStagedAggregationMode("month");
        if (selectedPeriod) {
          setStagedPeriodKey(getCurrentPeriodKey(selectedPeriod));
        } else {
          setStagedPeriodKey(basePeriodKeys[basePeriodKeys.length - 1] || "");
        }
        setStagedComparisonPeriodKey(null);
      }
    }
  }, [
    isOpen,
    dimensionColumns,
    getDetailLevel,
    tableType,
    block,
    basePeriodKeys,
    selectedPeriod,
  ]);

  // Handle clicks outside the dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const handleStagedColumnChange = (
    dimensionType: DimensionColumnConfig["dimensionType"],
    values: { id: string; name: string }[]
  ) => {
    setStagedDimensionColumns({
      dimensionType,
      selectedValues: values,
    });
  };

  const handleApply = () => {
    console.log("ReportColumnConfigDrawer handleApply called for", tableType);
    console.log("stagedDimensionColumns:", stagedDimensionColumns);
    console.log("stagedDetailLevel:", stagedDetailLevel);

    // Apply detail level
    setDetailLevel(tableType, stagedDetailLevel);

    // Apply dimension columns
    if (
      stagedDimensionColumns.dimensionType &&
      stagedDimensionColumns.selectedValues.length > 0
    ) {
      console.log("Setting dimension columns:", {
        tableType,
        dimensionType: stagedDimensionColumns.dimensionType,
        selectedValues: stagedDimensionColumns.selectedValues,
      });
      setDimensionColumnType(tableType, stagedDimensionColumns.dimensionType);
      setDimensionColumnValues(
        tableType,
        stagedDimensionColumns.selectedValues
      );
    } else {
      console.log("Clearing dimension columns for", tableType);
      clearDimensionColumns(tableType);
    }

    // Apply time comparison settings to block
    if (block && onBlockUpdate) {
      const updatedBlock = {
        ...block,
        periodKey: stagedPeriodKey, // Save base period to block
        aggregationMode: stagedAggregationMode,
        comparisonPeriodKey: stagedComparisonPeriodKey,
      };
      onBlockUpdate(updatedBlock);
    }

    setIsOpen(false);
    // Call the onApply callback to close the drawer
    onApply?.();
  };

  const handleCancel = () => {
    setStagedDimensionColumns(dimensionColumns);
    setStagedDetailLevel(getDetailLevel(tableType));

    // Reset time comparison settings
    if (block) {
      const aggregationMode = block.aggregationMode || "month";
      setStagedAggregationMode(aggregationMode);

      // Reset to block's periodKey, or selectedPeriod, or most recent
      let periodKey = "";
      if (block.periodKey) {
        periodKey = block.periodKey;
      } else if (selectedPeriod) {
        periodKey = getCurrentPeriodKey(selectedPeriod);
      } else {
        periodKey = basePeriodKeys[basePeriodKeys.length - 1] || "";
      }

      // Convert to aggregated format if needed
      if (periodKey && aggregationMode !== "month") {
        const converted = convertPeriodToAggregatedFormat(
          periodKey,
          aggregationMode
        );
        if (
          converted &&
          getAggregatedPeriodKeys(basePeriodKeys, aggregationMode).includes(
            converted
          )
        ) {
          periodKey = converted;
        } else {
          if (aggregationMode === "quarter") {
            const currentQuarter = getCurrentQuarterToDate();
            const availablePeriods = getAggregatedPeriodKeys(
              basePeriodKeys,
              aggregationMode
            );
            periodKey = availablePeriods.includes(currentQuarter)
              ? currentQuarter
              : availablePeriods[0] || currentQuarter;
          } else if (aggregationMode === "year") {
            const currentYear = getCurrentYearToDate();
            const availablePeriods = getAggregatedPeriodKeys(
              basePeriodKeys,
              aggregationMode
            );
            periodKey = availablePeriods.includes(currentYear)
              ? currentYear
              : availablePeriods[0] || currentYear;
          }
        }
      }

      setStagedPeriodKey(periodKey);
      setStagedComparisonPeriodKey(block.comparisonPeriodKey || null);
    } else {
      setStagedAggregationMode("month");
      if (selectedPeriod) {
        setStagedPeriodKey(getCurrentPeriodKey(selectedPeriod));
      } else {
        setStagedPeriodKey(basePeriodKeys[basePeriodKeys.length - 1] || "");
      }
      setStagedComparisonPeriodKey(null);
    }

    setIsOpen(false);
  };

  const handleButtonClick = () => {
    if (!isOpen) {
      // If dropdown is closed, open it and ensure column settings are expanded
      setIsOpen(true);
      setIsColumnSettingsExpanded(true);
    } else {
      // If dropdown is open, toggle column settings expansion
      setIsColumnSettingsExpanded(!isColumnSettingsExpanded);
    }
  };

  return (
    <div className={cn("relative", className)} ref={dropdownRef}>
      <Button
        variant="outline"
        size="sm"
        onClick={handleButtonClick}
        className="h-8 px-3 text-xs"
      >
        <Settings className="h-3 w-3 mr-1" />
        Columns
        {hasDimensionColumns && (
          <Badge variant="secondary" className="ml-1 h-4 px-1 text-xs">
            {dimensionColumns.selectedValues.length}
          </Badge>
        )}
        <ChevronDown
          className={cn(
            "h-3 w-3 ml-1 transition-transform",
            isColumnSettingsExpanded && "rotate-180"
          )}
        />
      </Button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-1 w-80 bg-card border border-border rounded-lg shadow-lg z-50">
          <div className="p-4">
            <div className="space-y-4">
              <div className="text-sm font-medium text-foreground">
                Configure Columns
              </div>

              {/* Column Settings Section - Collapsible */}
              {isColumnSettingsExpanded && (
                <>
                  {/* Detail Level Selector */}
                  <div className="space-y-2 pt-2 border-t border-gray-200 dark:border-gray-700">
                    <label className="text-sm font-medium text-gray-900 dark:text-white">
                      Detail Level
                    </label>
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      Control how expanded the table rows are displayed.
                    </p>
                    <div className="space-y-2">
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="radio"
                          name="detailLevel"
                          value="summary"
                          checked={stagedDetailLevel === "summary"}
                          onChange={(e) =>
                            setStagedDetailLevel(e.target.value as DetailLevel)
                          }
                          className="w-4 h-4 text-[#0074C7] focus:ring-[#0074C7]"
                        />
                        <span className="text-sm text-gray-900 dark:text-white">
                          Summary
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400 ml-1">
                          - Main sections only (level 0)
                        </span>
                      </label>
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="radio"
                          name="detailLevel"
                          value="moderate"
                          checked={stagedDetailLevel === "moderate"}
                          onChange={(e) =>
                            setStagedDetailLevel(e.target.value as DetailLevel)
                          }
                          className="w-4 h-4 text-[#0074C7] focus:ring-[#0074C7]"
                        />
                        <span className="text-sm text-gray-900 dark:text-white">
                          Moderate
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400 ml-1">
                          - Main sections + first level details (level 0-1)
                        </span>
                      </label>
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="radio"
                          name="detailLevel"
                          value="detailed"
                          checked={stagedDetailLevel === "detailed"}
                          onChange={(e) =>
                            setStagedDetailLevel(e.target.value as DetailLevel)
                          }
                          className="w-4 h-4 text-[#0074C7] focus:ring-[#0074C7]"
                        />
                        <span className="text-sm text-gray-900 dark:text-white">
                          Detailed
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400 ml-1">
                          - All levels (0, 1, 2, 3+)
                        </span>
                      </label>
                    </div>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-gray-200 dark:border-gray-700">
                    {Object.entries(dimensionConfigs).map(([key, config]) => {
                      const dimensionType =
                        key as keyof typeof dimensionConfigs;
                      const isSelected =
                        stagedDimensionColumns.dimensionType === dimensionType;
                      const selectedValues = isSelected
                        ? stagedDimensionColumns.selectedValues
                        : [];

                      return (
                        <DimensionRow
                          key={dimensionType}
                          dimensionType={dimensionType}
                          label={config.label}
                          selectedValues={selectedValues}
                          onValuesChange={(values) =>
                            handleStagedColumnChange(dimensionType, values)
                          }
                          mode="column"
                        />
                      );
                    })}
                  </div>
                </>
              )}

              {/* Time Comparison Section */}
              {block && onBlockUpdate && (
                <div className="space-y-3 pt-2 border-t border-gray-200 dark:border-gray-700">
                  <div className="text-sm font-medium text-foreground">
                    Time Comparison
                  </div>

                  {/* Aggregation Mode Selector */}
                  <div>
                    <Label className="mb-1 block text-sm">Show</Label>
                    <ToggleGroup
                      type="single"
                      value={stagedAggregationMode}
                      onValueChange={(v) => {
                        if (v) {
                          const newMode = v as "month" | "quarter" | "year";
                          let newPeriod: string;

                          // Auto-calculate base period for quarter/year modes
                          if (newMode === "quarter") {
                            const currentQuarter = getCurrentQuarterToDate();
                            const availablePeriods = getAggregatedPeriodKeys(
                              basePeriodKeys,
                              newMode
                            );
                            newPeriod = availablePeriods.includes(
                              currentQuarter
                            )
                              ? currentQuarter
                              : availablePeriods[0] || currentQuarter;
                          } else if (newMode === "year") {
                            const currentYear = getCurrentYearToDate();
                            const availablePeriods = getAggregatedPeriodKeys(
                              basePeriodKeys,
                              newMode
                            );
                            newPeriod = availablePeriods.includes(currentYear)
                              ? currentYear
                              : availablePeriods[0] || currentYear;
                          } else {
                            // Month mode: use current period or most recent
                            const currentPeriod =
                              stagedPeriodKey ||
                              basePeriodKeys[basePeriodKeys.length - 1] ||
                              "";
                            const convertedPeriod =
                              convertPeriodToAggregatedFormat(
                                currentPeriod,
                                newMode
                              );
                            const availablePeriods = getAggregatedPeriodKeys(
                              basePeriodKeys,
                              newMode
                            );
                            newPeriod =
                              convertedPeriod &&
                              availablePeriods.includes(convertedPeriod)
                                ? convertedPeriod
                                : availablePeriods[0] || "";
                          }

                          setStagedAggregationMode(newMode);
                          setStagedPeriodKey(newPeriod);
                        }
                      }}
                      className="grid grid-cols-3 gap-2"
                    >
                      <ToggleGroupItem
                        value="month"
                        aria-label="Month"
                        className="flex-1"
                      >
                        Month
                      </ToggleGroupItem>
                      <ToggleGroupItem
                        value="quarter"
                        aria-label="Quarter"
                        className="flex-1"
                      >
                        Quarter
                      </ToggleGroupItem>
                      <ToggleGroupItem
                        value="year"
                        aria-label="Year"
                        className="flex-1"
                      >
                        Year
                      </ToggleGroupItem>
                    </ToggleGroup>
                  </div>

                  {/* Period Selector */}
                  <div>
                    <Label className="mb-1 block text-sm">Period</Label>
                    {stagedAggregationMode === "quarter" ||
                    stagedAggregationMode === "year" ? (
                      // Read-only display for quarter/year modes
                      <div className="flex h-10 w-full items-center rounded-md border border-input bg-muted px-3 py-2 text-sm text-muted-foreground">
                        {formatPeriodDisplay(stagedPeriodKey) ||
                          stagedPeriodKey ||
                          "Current period"}
                      </div>
                    ) : (
                      // Editable dropdown for month mode
                      <Select
                        value={stagedPeriodKey || periodKeys[0]}
                        onValueChange={(v) => setStagedPeriodKey(v)}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select period" />
                        </SelectTrigger>
                        <SelectContent>
                          {periodKeys.map((k) => (
                            <SelectItem key={k} value={k}>
                              {formatPeriodDisplay(k) || k}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>

                  {/* Compare with Selector */}
                  <div>
                    <Label className="mb-1 block text-sm">Compare with</Label>
                    <Select
                      value={currentComparisonValue}
                      onValueChange={(v) => {
                        setStagedComparisonPeriodKey(v === "none" ? null : v);
                      }}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select comparison" />
                      </SelectTrigger>
                      <SelectContent>
                        {comparisonOptions.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              <div className="flex justify-end space-x-2 pt-2 border-t border-border">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCancel}
                  className="h-7 px-3 text-xs"
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={handleApply}
                  className="h-7 px-3 text-xs"
                >
                  Apply
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
