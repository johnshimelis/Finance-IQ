"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Settings, ChevronDown, Check, X, ChevronUp, Building, Layers, Briefcase, MapPin, FileText, Calendar, ArrowLeft, Search, ChevronRight, SlidersHorizontal, ChevronUp as ChevronUpIcon } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { IncomeStatementBlock, BalanceSheetBlock } from "../types/blocks";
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
  selectedFinancialStatement?: "both" | "income" | "balance" | "cashflow" | "snippet";
  onFinancialStatementChange?: (value: "both" | "income" | "balance" | "cashflow" | "snippet") => void;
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
    icon: Building,
    label: "Accounts",
  },
  classes: {
    icon: Layers,
    label: "Classes",
  },
  departments: {
    icon: Briefcase,
    label: "Departments",
  },
  locations: {
    icon: MapPin,
    label: "Locations",
  },
  subsidiaries: {
    icon: Building,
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
  const IconComponent = config.icon;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <IconComponent className="h-4 w-4 text-gray-600" />
          <span className="text-sm font-medium text-gray-900">{label}</span>
        </div>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="h-6 w-6 p-0 text-gray-400 hover:text-gray-600 transition-colors flex items-center justify-center"
        >
          <ChevronDown
            className={cn(
              "h-4 w-4 transition-transform",
              isOpen && "rotate-180"
            )}
          />
        </button>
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
  selectedFinancialStatement: propSelectedFinancialStatement,
  onFinancialStatementChange,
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

  // Use ref to always have the latest block reference
  const blockRef = useRef(block);
  useEffect(() => {
    blockRef.current = block;
  }, [block]);
  
  // Also use the block prop directly in handlers to ensure we have the latest
  const getLatestBlock = () => blockRef.current || block;

  const [isOpen, setIsOpen] = useState(forceOpen);
  const [activeTab, setActiveTab] = useState<"columns" | "rows">("columns");
  const [rowsDetailLevel, setRowsDetailLevel] = useState<"summary" | "detailed">("summary");
  const [selectedColor, setSelectedColor] = useState("#009DE7");
  const [isColorPickerOpen, setIsColorPickerOpen] = useState(false);
  const [financialsTitle, setFinancialsTitle] = useState("");
  const [hideDefaultTitles, setHideDefaultTitles] = useState(false);
  const [hideNilBalances, setHideNilBalances] = useState(true);
  const [showProfitMargins, setShowProfitMargins] = useState(false);
  const [showAccountCodes, setShowAccountCodes] = useState(false);
  const [displayRoundedFigures, setDisplayRoundedFigures] = useState(false);
  const [displayDecimalPlaces, setDisplayDecimalPlaces] = useState(false);
  const [showCurrencySymbol, setShowCurrencySymbol] = useState(true);
  const [allowExcelExport, setAllowExcelExport] = useState(false);
  const [showPeriod, setShowPeriod] = useState<"month" | "quarter" | "year">("month");
  // Use prop if provided, otherwise use local state
  const [localSelectedFinancialStatement, setLocalSelectedFinancialStatement] = useState<"both" | "income" | "balance" | "cashflow" | "snippet">("both");
  const selectedFinancialStatement = propSelectedFinancialStatement !== undefined ? propSelectedFinancialStatement : localSelectedFinancialStatement;
  
  const handleFinancialStatementChange = (value: "both" | "income" | "balance" | "cashflow" | "snippet") => {
    console.log("🔍 [ReportColumnConfigDrawer] Financial statement filter changed:", value);
    if (onFinancialStatementChange) {
      onFinancialStatementChange(value);
      console.log("✅ [ReportColumnConfigDrawer] Called onFinancialStatementChange with:", value);
    } else {
      setLocalSelectedFinancialStatement(value);
      console.log("✅ [ReportColumnConfigDrawer] Updated local state to:", value);
    }
  };
  const [isEntityPanelOpen, setIsEntityPanelOpen] = useState(false);
  const [isPeriodPanelOpen, setIsPeriodPanelOpen] = useState(false);
  const [isComparativeModalOpen, setIsComparativeModalOpen] = useState(false);
  const [isComparativeCollapsed, setIsComparativeCollapsed] = useState(false);
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [selectedComparatives, setSelectedComparatives] = useState<Record<string, boolean>>({});
  
  // Initialize selectedComparatives from block when drawer opens or block changes
  useEffect(() => {
    if (isOpen && block && (block as any).selectedComparatives) {
      const comparatives = (block as any).selectedComparatives as string[];
      const comparativesMap: Record<string, boolean> = {};
      comparatives.forEach(key => {
        comparativesMap[key] = true;
      });
      console.log("📊 Initializing selectedComparatives from block:", comparatives, "Map:", comparativesMap);
      setSelectedComparatives(comparativesMap);
    } else if (isOpen && (!block || !(block as any).selectedComparatives)) {
      setSelectedComparatives({});
    }
  }, [block, isOpen]);
  const [filterActuals, setFilterActuals] = useState(false);
  const [filterBudget, setFilterBudget] = useState(false);
  const comparativeModalRef = useRef<HTMLDivElement>(null);
  const comparativeContentRef = useRef<HTMLDivElement>(null);
  const [selectedEntity, setSelectedEntity] = useState({ company: "Gravity Defyer", filteredCompany: "All Companies", filteredDivision: "No filtered division" });
  const [periodSearchTerm, setPeriodSearchTerm] = useState("");
  const [useLongDateFormatting, setUseLongDateFormatting] = useState(false);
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
  }, [forceOpen]);

  // Scroll to top when comparative modal opens
  useEffect(() => {
    if (isComparativeModalOpen && !isComparativeCollapsed) {
      // Use requestAnimationFrame to ensure DOM is ready
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (comparativeContentRef.current) {
            comparativeContentRef.current.scrollTop = 0;
          }
          const contentEl = document.getElementById('comparative-content');
          if (contentEl) {
            contentEl.scrollTop = 0;
          }
        });
      });
    }
  }, [isComparativeModalOpen, isComparativeCollapsed]);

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

  // Sync local state with block prop when it changes externally (not from our own updates)
  // This ensures the UI reflects the latest block state without resetting user input
  const blockHideDefaultTitles = (block as any)?.hideDefaultTitles;
  const blockFinancialsTitle = (block as any)?.financialsTitle;
  
  useEffect(() => {
    if (block && blockHideDefaultTitles !== undefined && blockHideDefaultTitles !== hideDefaultTitles) {
      setHideDefaultTitles(blockHideDefaultTitles);
    }
  }, [blockHideDefaultTitles]); // Only sync when block's hideDefaultTitles changes externally
  
  useEffect(() => {
    if (block && blockFinancialsTitle !== undefined && blockFinancialsTitle !== financialsTitle) {
      setFinancialsTitle(blockFinancialsTitle || "");
    }
  }, [blockFinancialsTitle]); // Only sync when block's financialsTitle changes externally

  // Initialize staged values when dropdown opens
  useEffect(() => {
    if (isOpen) {
      setStagedDimensionColumns(dimensionColumns);
      setStagedDetailLevel(getDetailLevel(tableType));

      // Initialize time comparison settings from block
      if (block) {
        const aggregationMode = block.aggregationMode || "month";
        setStagedAggregationMode(aggregationMode);
        setShowPeriod(aggregationMode as "month" | "quarter" | "year"); // Sync showPeriod with block's aggregationMode
        console.log("📊 [ReportColumnConfigDrawer] Initialized aggregationMode:", aggregationMode);
        
        // Sync selectedFinancialStatement with prop if provided
        if (propSelectedFinancialStatement !== undefined) {
          // Already using prop, no need to set local state
        } else if (localSelectedFinancialStatement === "both") {
          // Initialize local state if not already set
          setLocalSelectedFinancialStatement("both");
        }
        
        // Initialize checkbox states from block (only on first open)
        const blockAny = block as any;
        if (blockAny.hideNilBalances !== undefined) setHideNilBalances(blockAny.hideNilBalances);
        if (blockAny.showProfitMargins !== undefined) setShowProfitMargins(blockAny.showProfitMargins);
        if (blockAny.showAccountCodes !== undefined) setShowAccountCodes(blockAny.showAccountCodes);
        if (blockAny.displayRoundedFigures !== undefined) setDisplayRoundedFigures(blockAny.displayRoundedFigures);
        if (blockAny.displayDecimalPlaces !== undefined) setDisplayDecimalPlaces(blockAny.displayDecimalPlaces);
        if (blockAny.showCurrencySymbol !== undefined) setShowCurrencySymbol(blockAny.showCurrencySymbol);
        if (blockAny.allowExcelExport !== undefined) setAllowExcelExport(blockAny.allowExcelExport);
        if (blockAny.hideDefaultTitles !== undefined) setHideDefaultTitles(blockAny.hideDefaultTitles);
        if (blockAny.financialsTitle !== undefined) setFinancialsTitle(blockAny.financialsTitle || "");
        if (blockAny.selectedColor !== undefined) setSelectedColor(blockAny.selectedColor);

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
    // Note: block is intentionally not in deps to avoid resetting local state on updates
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

    // Apply time comparison settings and display options to block
    if (block && onBlockUpdate) {
      // Convert selectedComparatives map to array
      const selectedComparativesList = Object.entries(selectedComparatives)
        .filter(([_, selected]) => selected)
        .map(([key, _]) => key);
      
      console.log("📊 [handleApply] Saving selectedComparatives:", selectedComparativesList, "from map:", selectedComparatives);
      
      const updatedBlock = {
        ...block,
        periodKey: stagedPeriodKey, // Save base period to block
        aggregationMode: stagedAggregationMode,
        comparisonPeriodKey: stagedComparisonPeriodKey,
        hideDefaultTitles,
        hideNilBalances,
        showProfitMargins,
        showAccountCodes,
        displayRoundedFigures,
        displayDecimalPlaces,
        showCurrencySymbol,
        allowExcelExport,
        financialsTitle: financialsTitle || undefined,
        selectedColor,
        selectedComparatives: selectedComparativesList.length > 0 ? selectedComparativesList : undefined,
      } as IncomeStatementBlock | BalanceSheetBlock;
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
      setIsOpen(true);
  };

  return (
    <>
      {isOpen && (
        <>
          {/* Backdrop Overlay */}
          <div 
            className="fixed inset-0 bg-black/20 z-[60]"
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen(false);
              onApply?.();
            }}
          />
          {/* Right Side Modal */}
          <div 
            className="fixed top-0 bottom-0 bg-white shadow-2xl flex flex-col border-l border-gray-200" 
            style={{ 
              zIndex: 70, 
              width: '360px', 
              right: 0, 
              marginRight: 0, 
              paddingRight: 0,
              position: 'fixed',
              top: 0,
              bottom: 0
            }}
            onClick={(e) => {
              e.stopPropagation();
              // Close filter panel if clicking outside
              if (isFilterPanelOpen) {
                setIsFilterPanelOpen(false);
              }
            }}
            ref={dropdownRef}
          >
            {/* Entity Name Panel */}
            {isEntityPanelOpen && (
              <div className="absolute inset-0 bg-white z-50 flex flex-col">
                <div className="flex-shrink-0 border-b border-gray-200 bg-white px-6 py-4">
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => setIsEntityPanelOpen(false)}
                      className="p-1 hover:bg-gray-100 rounded transition-colors"
                    >
                      <ArrowLeft className="h-5 w-5 text-gray-600" />
                    </button>
                    <h2 className="text-lg font-bold text-gray-900">Add entity name</h2>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto px-6 py-4">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between py-2 border-b border-gray-100">
                      <span className="text-sm text-gray-600">This company or group</span>
                      <span className="text-sm text-gray-400">·</span>
                      <span className="text-sm text-gray-900">{selectedEntity.company}</span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b border-gray-100">
                      <span className="text-sm text-gray-600">Filtered company</span>
                      <span className="text-sm text-gray-400">·</span>
                      <span className="text-sm text-gray-900">{selectedEntity.filteredCompany}</span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b border-gray-100">
                      <span className="text-sm text-gray-600">Filtered division</span>
                      <span className="text-sm text-gray-400">·</span>
                      <span className="text-sm text-gray-900">{selectedEntity.filteredDivision}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Period Label Panel */}
            {isPeriodPanelOpen && (
              <div className="absolute inset-0 bg-white z-50 flex flex-col">
                <div className="flex-shrink-0 border-b border-gray-200 bg-white px-6 py-4">
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => setIsPeriodPanelOpen(false)}
                      className="p-1 hover:bg-gray-100 rounded transition-colors"
                    >
                      <ArrowLeft className="h-5 w-5 text-gray-600" />
                    </button>
                    <h2 className="text-lg font-bold text-gray-900">Add period label</h2>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto px-6 py-4">
            <div className="space-y-4">
                    {/* Search bar */}
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input
                        type="text"
                        placeholder="Search for a period"
                        value={periodSearchTerm}
                        onChange={(e) => setPeriodSearchTerm(e.target.value)}
                        className="w-full pl-10"
                      />
              </div>

                    {/* Use long date formatting checkbox */}
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="use-long-date"
                        checked={useLongDateFormatting}
                        onCheckedChange={(checked) => setUseLongDateFormatting(checked as boolean)}
                      />
                      <Label htmlFor="use-long-date" className="text-sm text-gray-700 cursor-pointer">
                        Use long date formatting
                      </Label>
                    </div>

                    {/* MONTH Section */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-gray-500 uppercase">MONTH</h4>
                      <div className="space-y-1">
                        {["This month", "Last month", "Next month", "Same month last year"].map((label) => (
                          <button key={label} className="w-full flex items-center justify-between py-2 px-2 hover:bg-gray-50 rounded text-left">
                            <span className="text-sm text-gray-900">{label}</span>
                            <span className="text-sm text-gray-400">Sep 2025</span>
                          </button>
                        ))}
                        <button className="w-full flex items-center justify-between py-2 px-2 hover:bg-gray-50 rounded text-left">
                          <span className="text-sm text-gray-900">Custom</span>
                          <ChevronRight className="h-4 w-4 text-gray-400" />
                        </button>
                    </div>
                  </div>

                    {/* QUARTER Section */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-gray-500 uppercase">QUARTER</h4>
                      <div className="space-y-1">
                        {["This quarter", "Last quarter", "Next quarter", "Same quarter last year"].map((label) => (
                          <button key={label} className="w-full flex items-center justify-between py-2 px-2 hover:bg-gray-50 rounded text-left">
                            <span className="text-sm text-gray-900">{label}</span>
                            <span className="text-sm text-gray-400">Q3 2025</span>
                          </button>
                        ))}
                        <button className="w-full flex items-center justify-between py-2 px-2 hover:bg-gray-50 rounded text-left">
                          <span className="text-sm text-gray-900">Custom</span>
                          <ChevronRight className="h-4 w-4 text-gray-400" />
                        </button>
                      </div>
                    </div>

                    {/* YEAR Section */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-gray-500 uppercase">YEAR</h4>
                      <div className="space-y-1">
                        {["This year", "Last year", "Next year"].map((label) => (
                          <button key={label} className="w-full flex items-center justify-between py-2 px-2 hover:bg-gray-50 rounded text-left">
                            <span className="text-sm text-gray-900">{label}</span>
                            <span className="text-sm text-gray-400">2025</span>
                          </button>
                        ))}
                        <button className="w-full flex items-center justify-between py-2 px-2 hover:bg-gray-50 rounded text-left">
                          <span className="text-sm text-gray-900">Custom</span>
                          <ChevronRight className="h-4 w-4 text-gray-400" />
                        </button>
                  </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Comparative Modal */}
            {isComparativeModalOpen && (
              <div 
                ref={comparativeModalRef} 
                className="absolute inset-0 bg-white z-50 flex flex-col overflow-hidden"
                onClick={(e) => {
                  // Close filter panel if clicking outside
                  if (isFilterPanelOpen && !(e.target as HTMLElement).closest('.filter-panel')) {
                    setIsFilterPanelOpen(false);
                  }
                }}
              >
                {!isComparativeCollapsed ? (
                  <>
                    <div className="flex-shrink-0 border-b border-gray-200 bg-white px-4 py-3 relative">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => setIsComparativeModalOpen(false)}
                          className="p-1 hover:bg-gray-100 rounded transition-colors"
                        >
                          <ArrowLeft className="h-4 w-4 text-gray-600" />
                        </button>
                        <h2 className="text-base font-semibold text-gray-900">Select a comparative</h2>
                      </div>
                    </div>
                    
                    {/* Search and Filter Bar */}
                    <div className="flex-shrink-0 border-b border-gray-200 bg-white py-2 relative">
                      <div className="flex items-center gap-3 px-4">
                        <div className="flex items-center gap-1.5 flex-1">
                          <Search className="h-3.5 w-3.5 text-gray-400" />
                          <span className="text-xs text-gray-400">Search</span>
                        </div>
                        <div className="h-3.5 w-px bg-gray-300" />
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsFilterPanelOpen(!isFilterPanelOpen);
                          }}
                          className={cn(
                            "flex items-center gap-1.5 px-2 py-1 rounded",
                            isFilterPanelOpen ? "bg-gray-100 border border-gray-300" : ""
                          )}
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5 text-gray-400" />
                          <span className="text-xs text-gray-400">Filters</span>
                        </button>
                      </div>

                      {/* Filter Panel */}
                      {isFilterPanelOpen && (
                        <div className="absolute bg-white border border-gray-200 rounded shadow-lg z-[100] p-3 min-w-[200px] filter-panel" style={{ top: 'calc(100% + 4px)', right: '0px' }} onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-between mb-3">
                            <h3 className="text-sm font-semibold text-gray-900">Filters</h3>
                          </div>
                          <p className="text-xs text-gray-600 mb-3">
                            Matches <span className="font-semibold border-b border-dashed border-gray-400">any</span> of the selected criteria.
                          </p>
                          <div className="space-y-2 mb-3">
                            <div className="flex items-center space-x-2">
                              <Checkbox
                                id="filter-actuals"
                                checked={filterActuals}
                                onCheckedChange={(checked) => setFilterActuals(checked as boolean)}
                              />
                              <Label htmlFor="filter-actuals" className="text-xs text-gray-700 cursor-pointer">
                                Actuals
                              </Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Checkbox
                                id="filter-budget"
                                checked={filterBudget}
                                onCheckedChange={(checked) => setFilterBudget(checked as boolean)}
                              />
                              <Label htmlFor="filter-budget" className="text-xs text-gray-700 cursor-pointer">
                                Budget
                              </Label>
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              setFilterActuals(false);
                              setFilterBudget(false);
                            }}
                            className="text-xs text-green-600 hover:text-green-700"
                          >
                            Clear filters
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <div 
                      ref={comparativeContentRef}
                      className="flex-1 overflow-y-auto px-4 py-3"
                      id="comparative-content"
                    >
                      <div className="space-y-1">
                        {/* Actuals Section */}
                        <div>
                          <button
                            onClick={() => setExpandedSections({ ...expandedSections, actuals: !expandedSections.actuals })}
                            className="w-full flex items-center justify-between py-2 px-2 hover:bg-gray-50 rounded text-left"
                          >
                            <span className="text-xs font-semibold text-gray-900">Actuals</span>
                            <ChevronDown className={cn("h-3.5 w-3.5 text-gray-400 transition-transform", expandedSections.actuals && "rotate-180")} />
                          </button>
                          {expandedSections.actuals && (
                            <div className="pl-4 space-y-1">
                              {["Last year", "2 years prior", "3 years prior", "Rolling 12 months", "Rolling 12 months average", "Projection (YTD actual + budget)"].map((option) => (
                                <div key={option} className="flex items-center space-x-2 py-1.5 px-2 hover:bg-gray-50 rounded">
                                  <Checkbox
                                    id={`actuals-${option}`}
                                    checked={selectedComparatives[`actuals-${option}`] || false}
                                    onCheckedChange={(checked) => {
                                      const key = `actuals-${option}`;
                                      const updated = { ...selectedComparatives };
                                      updated[key] = checked as boolean;
                                      console.log("📊 Updating selectedComparatives for", key, ":", checked, "Updated map:", updated);
                                      setSelectedComparatives(updated);
                                    }}
                                  />
                                  <Label htmlFor={`actuals-${option}`} className="text-xs text-gray-700 cursor-pointer flex-1">
                                    {option}
                                  </Label>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Budget Section */}
                        <div>
                          <button
                            onClick={() => setExpandedSections({ ...expandedSections, budget: !expandedSections.budget })}
                            className="w-full flex items-center justify-between py-2 px-2 hover:bg-gray-50 rounded text-left"
                          >
                            <span className="text-xs font-semibold text-gray-900">Budget</span>
                            <ChevronDown className={cn("h-3.5 w-3.5 text-gray-400 transition-transform", expandedSections.budget && "rotate-180")} />
                          </button>
                          {expandedSections.budget && (
                            <div className="pl-4 space-y-1">
                              {["Last year", "2 years prior", "3 years prior", "YTD", "Full FY", "Rest of the year"].map((option) => (
                                <div key={option} className="flex items-center space-x-2 py-1.5 px-2 hover:bg-gray-50 rounded">
                                  <Checkbox
                                    id={`budget-${option}`}
                                    checked={selectedComparatives[`budget-${option}`] || false}
                                    onCheckedChange={(checked) => {
                                      const key = `budget-${option}`;
                                      const updated = { ...selectedComparatives };
                                      updated[key] = checked as boolean;
                                      console.log("📊 Updating selectedComparatives for", key, ":", checked, "Updated map:", updated);
                                      setSelectedComparatives(updated);
                                    }}
                                  />
                                  <div className="flex-1">
                                    <Label htmlFor={`budget-${option}`} className="text-xs text-gray-700 cursor-pointer block">
                                      {option}
                                    </Label>
                                    <span className="text-xs text-gray-400">Overall budget</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Variance (%) Section */}
                        <div>
                          <button
                            onClick={() => setExpandedSections({ ...expandedSections, variancePercent: !expandedSections.variancePercent })}
                            className="w-full flex items-center justify-between py-2 px-2 hover:bg-gray-50 rounded text-left"
                          >
                            <span className="text-xs font-semibold text-gray-900">Variance (%)</span>
                            <ChevronDown className={cn("h-3.5 w-3.5 text-gray-400 transition-transform", expandedSections.variancePercent && "rotate-180")} />
                          </button>
                          {expandedSections.variancePercent && (
                            <div className="pl-4 space-y-1">
                              <button className="w-full flex items-center justify-between py-1.5 px-2 hover:bg-gray-50 rounded text-left">
                                <span className="text-xs text-gray-900">Actuals</span>
                                <ChevronRight className="h-3.5 w-3.5 text-gray-400" />
                              </button>
                              <button className="w-full flex items-center justify-between py-1.5 px-2 hover:bg-gray-50 rounded text-left">
                                <div>
                                  <div className="text-xs text-gray-900">Overall Budget</div>
                                  <div className="text-xs text-gray-400">Budget</div>
                                </div>
                                <ChevronRight className="h-3.5 w-3.5 text-gray-400" />
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Variance ($) Section */}
                        <div>
                          <button
                            onClick={() => setExpandedSections({ ...expandedSections, varianceDollar: !expandedSections.varianceDollar })}
                            className="w-full flex items-center justify-between py-2 px-2 hover:bg-gray-50 rounded text-left"
                          >
                            <span className="text-xs font-semibold text-gray-900">Variance ($)</span>
                            <ChevronDown className={cn("h-3.5 w-3.5 text-gray-400 transition-transform", expandedSections.varianceDollar && "rotate-180")} />
                          </button>
                          {expandedSections.varianceDollar && (
                            <div className="pl-4 space-y-1">
                              <button className="w-full flex items-center justify-between py-1.5 px-2 hover:bg-gray-50 rounded text-left">
                                <span className="text-xs text-gray-900">Actuals</span>
                                <ChevronRight className="h-3.5 w-3.5 text-gray-400" />
                              </button>
                              <button className="w-full flex items-center justify-between py-1.5 px-2 hover:bg-gray-50 rounded text-left">
                                <div>
                                  <div className="text-xs text-gray-900">Overall Budget</div>
                                  <div className="text-xs text-gray-400">Budget</div>
                                </div>
                                <ChevronRight className="h-3.5 w-3.5 text-gray-400" />
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Common Size Section */}
                        <div>
                          <button
                            onClick={() => setExpandedSections({ ...expandedSections, commonSize: !expandedSections.commonSize })}
                            className="w-full flex items-center justify-between py-2 px-2 hover:bg-gray-50 rounded text-left"
                          >
                            <span className="text-xs font-semibold text-gray-900">Common Size</span>
                            <ChevronDown className={cn("h-3.5 w-3.5 text-gray-400 transition-transform", expandedSections.commonSize && "rotate-180")} />
                          </button>
                          {expandedSections.commonSize && (
                            <div className="pl-4 space-y-1">
                              <button className="w-full flex items-center justify-between py-1.5 px-2 hover:bg-gray-50 rounded text-left">
                                <span className="text-xs text-gray-900">Actuals</span>
                                <ChevronRight className="h-3.5 w-3.5 text-gray-400" />
                              </button>
                              <button className="w-full flex items-center justify-between py-1.5 px-2 hover:bg-gray-50 rounded text-left">
                                <div>
                                  <div className="text-xs text-gray-900">Overall Budget</div>
                                  <div className="text-xs text-gray-400">Budget</div>
                                </div>
                                <ChevronRight className="h-3.5 w-3.5 text-gray-400" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Footer */}
                    <div className="flex-shrink-0 border-t border-gray-200 bg-white px-4 py-3">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-gray-900 bg-green-50 px-1.5 py-0.5 rounded">1</span>
                          <span className="text-xs text-gray-400">/</span>
                          <span className="text-xs text-gray-600">12</span>
                        </div>
                        <button 
                          onClick={() => setIsComparativeCollapsed(true)}
                          className="flex items-center gap-1 text-xs text-gray-600 hover:text-gray-900"
                        >
                          <span>Collapse</span>
                          <ChevronDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <Button
                        onClick={() => {
                          // Apply comparative selections to block
                          const latestBlock = getLatestBlock();
                          if (latestBlock && onBlockUpdate) {
                            const selectedComparativesList = Object.entries(selectedComparatives)
                              .filter(([_, selected]) => selected)
                              .map(([key, _]) => key);
                            
                            console.log("📊 [Done Button - Expanded] Saving selectedComparatives:", selectedComparativesList, "from map:", selectedComparatives, "Block ID:", latestBlock.id);
                            
                            const updatedBlock = {
                              ...latestBlock,
                              selectedComparatives: selectedComparativesList.length > 0 ? selectedComparativesList : undefined,
                            } as IncomeStatementBlock | BalanceSheetBlock;
                            
                            console.log("📊 [Done Button - Expanded] Updated block:", updatedBlock);
                            onBlockUpdate(updatedBlock);
                          }
                          setIsComparativeModalOpen(false);
                        }}
                        className="w-full bg-green-600 hover:bg-green-700 text-white text-sm font-medium py-2"
                      >
                        Done
                      </Button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex-shrink-0 border-b border-gray-200 bg-white px-4 py-3">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => setIsComparativeCollapsed(false)}
                          className="p-1 hover:bg-gray-100 rounded transition-colors"
                        >
                          <ArrowLeft className="h-4 w-4 text-gray-600" />
                        </button>
                        <h2 className="text-base font-semibold text-gray-900">Select a comparative</h2>
                      </div>
                    </div>

                    {/* Content - Collapsed View */}
                    <div className="flex-1 overflow-y-auto px-4 py-3">
                      <div className="space-y-1">
                        {["Actuals", "Budget", "Variance (%)", "Variance ($)", "Common Size"].map((option) => (
                          <button
                            key={option}
                            className="w-full flex items-center justify-between py-2 px-2 hover:bg-gray-50 rounded text-left"
                          >
                            <span className="text-xs text-gray-900">{option}</span>
                            <ChevronRight className="h-3.5 w-3.5 text-gray-400" />
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Footer - Collapsed View */}
                    <div className="flex-shrink-0 border-t border-gray-200 bg-white px-4 py-3">
                      <div className="mb-2">
                        <div className="text-xs font-medium text-gray-900">This year</div>
                        <div className="text-xs text-gray-600">Actuals</div>
                      </div>
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-gray-900 bg-green-50 px-1.5 py-0.5 rounded">1</span>
                          <span className="text-xs text-gray-400">/</span>
                          <span className="text-xs text-gray-600">12</span>
                        </div>
                        <button 
                          onClick={() => setIsComparativeCollapsed(false)}
                          className="flex items-center gap-1 text-xs text-gray-600 hover:text-gray-900"
                        >
                          <span>Expand</span>
                          <ChevronUp className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <Button
                        onClick={() => {
                          // Apply comparative selections to block
                          const latestBlock = getLatestBlock();
                          if (latestBlock && onBlockUpdate) {
                            const selectedComparativesList = Object.entries(selectedComparatives)
                              .filter(([_, selected]) => selected)
                              .map(([key, _]) => key);
                            
                            console.log("📊 [Done Button - Collapsed] Saving selectedComparatives:", selectedComparativesList, "from map:", selectedComparatives, "Block ID:", latestBlock.id);
                            
                            const updatedBlock = {
                              ...latestBlock,
                              selectedComparatives: selectedComparativesList.length > 0 ? selectedComparativesList : undefined,
                            } as IncomeStatementBlock | BalanceSheetBlock;
                            
                            console.log("📊 [Done Button - Collapsed] Updated block:", updatedBlock);
                            onBlockUpdate(updatedBlock);
                          }
                          setIsComparativeModalOpen(false);
                        }}
                        className="w-full bg-green-600 hover:bg-green-700 text-white text-sm font-medium py-2"
                      >
                        Done
                      </Button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Fixed Header */}
            <div className="flex-shrink-0 border-b border-gray-200 bg-white px-4 py-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-gray-900">Edit component</h2>
                <button
                  onClick={() => setIsOpen(false)}
                  className="h-5 w-5 p-0 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded transition-colors flex items-center justify-center"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Scrollable Content Area */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden">
              <div className="px-4 py-4 space-y-5 w-full max-w-full">
                {/* Financials title section */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-gray-900">Financials title</h3>
                  <div className="relative">
                    <Input
                      type="text"
                      placeholder="Add a title (optional)"
                      value={financialsTitle}
                      onChange={(e) => {
                        const newValue = e.target.value;
                        setFinancialsTitle(newValue);
                        // Apply immediately for live preview
                        if (onBlockUpdate) {
                          const latestBlock = getLatestBlock();
                          if (latestBlock) {
                            // Create a completely new object to ensure React detects the change
                            const updatedBlock = {
                              ...latestBlock,
                              financialsTitle: newValue || undefined,
                            } as IncomeStatementBlock | BalanceSheetBlock;
                            console.log("[ReportColumnConfigDrawer] Updating financialsTitle:", newValue, "Block ID:", updatedBlock.id, "Current block:", latestBlock);
                            onBlockUpdate(updatedBlock);
                          }
                        }
                      }}
                      className="w-full h-20 pr-32 pb-10"
                      maxLength={300}
                    />
                    <div className="absolute right-3 top-3 text-xs text-gray-500">
                      {300 - financialsTitle.length} characters remaining
                    </div>
                    <div className="absolute left-3 bottom-3 flex items-center gap-2">
                      <button
                        onClick={() => setIsEntityPanelOpen(true)}
                        className="p-1.5 hover:bg-gray-100 rounded transition-colors"
                      >
                        <FileText className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                      </button>
                      <button
                        onClick={() => setIsPeriodPanelOpen(true)}
                        className="p-1.5 hover:bg-gray-100 rounded transition-colors"
                      >
                        <Calendar className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="hide-default-titles"
                      checked={hideDefaultTitles}
                      onCheckedChange={(checked) => {
                        const newValue = checked as boolean;
                        setHideDefaultTitles(newValue);
                        // Apply immediately for live preview
                        if (onBlockUpdate) {
                          const latestBlock = getLatestBlock();
                          if (latestBlock) {
                            // Create a completely new object to ensure React detects the change
                            const updatedBlock = {
                              ...latestBlock,
                              hideDefaultTitles: newValue,
                            } as IncomeStatementBlock | BalanceSheetBlock;
                            console.log("[ReportColumnConfigDrawer] Updating hideDefaultTitles:", newValue, "Block ID:", updatedBlock.id, "Current block:", latestBlock);
                            onBlockUpdate(updatedBlock);
                          }
                        }
                      }}
                    />
                    <Label 
                      htmlFor="hide-default-titles" 
                      className="text-sm text-gray-700 cursor-pointer"
                    >
                      Hide default financial statement titles
                    </Label>
                  </div>
                </div>

                {/* Show section */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-gray-900">Show</h3>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setShowPeriod("month");
                        setStagedAggregationMode("month");
                        // Update immediately for live preview
                        if (block && onBlockUpdate) {
                          onBlockUpdate({ ...block, aggregationMode: "month" });
                        }
                      }}
                      className={cn(
                        "px-2.5 py-1.5 text-xs font-medium rounded transition-colors",
                        showPeriod === "month"
                          ? "bg-green-50 text-gray-900 border-2 border-green-600"
                          : "bg-white text-gray-900 border border-gray-300 hover:bg-gray-50"
                      )}
                    >
                      Month
                    </button>
                    <button
                      onClick={() => {
                        setShowPeriod("quarter");
                        setStagedAggregationMode("quarter");
                        // Update immediately for live preview
                        if (block && onBlockUpdate) {
                          onBlockUpdate({ ...block, aggregationMode: "quarter" });
                        }
                      }}
                      className={cn(
                        "px-2.5 py-1.5 text-xs font-medium rounded transition-colors",
                        showPeriod === "quarter"
                          ? "bg-green-50 text-gray-900 border-2 border-green-600"
                          : "bg-white text-gray-900 border border-gray-300 hover:bg-gray-50"
                      )}
                    >
                      Quarter
                    </button>
                    <button
                      onClick={() => {
                        setShowPeriod("year");
                        setStagedAggregationMode("year");
                        // Update immediately for live preview
                        if (block && onBlockUpdate) {
                          onBlockUpdate({ ...block, aggregationMode: "year" });
                        }
                      }}
                      className={cn(
                        "px-2.5 py-1.5 text-xs font-medium rounded transition-colors",
                        showPeriod === "year"
                          ? "bg-green-50 text-gray-900 border-2 border-green-600"
                          : "bg-white text-gray-900 border border-gray-300 hover:bg-gray-50"
                      )}
                    >
                      Year
                    </button>
                  </div>
                  <p className="text-sm text-gray-500">
                    {(() => {
                      if (!selectedPeriod) return "";
                      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
                      const quarterNames: Record<number, string> = { 1: "Q1", 2: "Q2", 3: "Q3", 4: "Q4" };
                      const year = selectedPeriod.year || "";
                      
                      if (showPeriod === "month") {
                        const monthIndex = parseInt(selectedPeriod.month) - 1;
                        if (monthIndex >= 0 && monthIndex < monthNames.length) {
                          return `${monthNames[monthIndex]} ${year}`;
                        }
                        return year;
                      } else if (showPeriod === "quarter") {
                        return `${quarterNames[selectedPeriod.activeQuarter]} ${year}`;
                      } else if (showPeriod === "year") {
                        const currentMonthIndex = parseInt(selectedPeriod.month) - 1;
                        if (currentMonthIndex >= 0 && currentMonthIndex < monthNames.length) {
                          return `${year} (YTD to ${monthNames[currentMonthIndex]} ${year})`;
                        }
                        return `${year} (YTD)`;
                      }
                      return "";
                    })()}
                  </p>
                  
                  {/* Financial Statement Dropdown */}
                  <Select value={selectedFinancialStatement} onValueChange={handleFinancialStatementChange}>
                    <SelectTrigger className="w-full" onClick={(e) => e.stopPropagation()}>
                      <SelectValue placeholder="Both Financial Statements" />
                    </SelectTrigger>
                    <SelectContent 
                      className="bg-white max-h-[200px] w-[var(--radix-select-trigger-width)]" 
                      sideOffset={4} 
                      style={{ zIndex: 100 }}
                      onPointerDownOutside={(e) => {
                        const target = e.target as HTMLElement;
                        // Prevent closing when clicking inside the drawer or modal
                        if (comparativeModalRef.current?.contains(target) || dropdownRef.current?.contains(target)) {
                          e.preventDefault();
                        }
                      }}
                    >
                      <SelectItem value="both">Both Financial Statements</SelectItem>
                      <SelectItem value="income">Income Statement</SelectItem>
                      <SelectItem value="balance">Balance Sheet</SelectItem>
                      <SelectItem value="cashflow">Cash Flow Statement</SelectItem>
                      <SelectItem value="snippet">Snippet</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Tab Navigation */}
                <div className="space-y-6">
                  <div className="flex border-b border-gray-200">
                    <button
                      onClick={() => setActiveTab("columns")}
                      className={cn(
                        "flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors",
                        activeTab === "columns"
                          ? "text-gray-900 border-b-2 border-green-600"
                          : "text-gray-500"
                      )}
                    >
                      Columns
                    </button>
                    <button
                      onClick={() => setActiveTab("rows")}
                      className={cn(
                        "flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors",
                        activeTab === "rows"
                          ? "text-gray-900 border-b-2 border-green-600"
                          : "text-gray-500"
                      )}
                    >
                      Rows
                    </button>
                  </div>

                  {/* Columns Tab Content */}
                  {activeTab === "columns" && (
                    <div className="space-y-3">
                      {/* This month color selector */}
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-900">This month</span>
                        <Popover open={isColorPickerOpen} onOpenChange={setIsColorPickerOpen}>
                          <PopoverTrigger asChild>
                            <button className="h-6 w-6 rounded border-2 border-gray-300" style={{ backgroundColor: selectedColor }} />
                          </PopoverTrigger>
                          <PopoverContent className="w-64 p-4" align="end">
                            <div className="space-y-4">
                              {/* Predefined Colors */}
                              <div className="space-y-2">
                                {/* First row - 8 colors */}
                                <div className="grid grid-cols-8 gap-2">
                                  {["#FF69B4", "#6B46C1", "#14B8A6", "#10B981", "#FBBF24", "#F97316", "#FFFFFF", "#000000"].map((color, index) => (
                                    <button
                                      key={`row1-${index}`}
                                      onClick={() => {
                                        const newColor = color;
                                        console.log("🎨 Color picker clicked - newColor:", newColor);
                                        setSelectedColor(newColor);
                                        setIsColorPickerOpen(false);
                                        // Update block immediately for live preview
                                        if (blockRef.current && onBlockUpdate) {
                                          const updatedBlock = {
                                            ...blockRef.current,
                                            selectedColor: newColor,
                                          };
                                          console.log("🎨 Updating block with selectedColor:", newColor, "Block ID:", updatedBlock.id);
                                          onBlockUpdate(updatedBlock);
                                        } else {
                                          console.error("🎨 ERROR: blockRef.current or onBlockUpdate is missing!");
                                        }
                                      }}
                                      className={cn(
                                        "h-6 w-6 rounded border-2 transition-all",
                                        selectedColor === color ? "border-blue-600 ring-2 ring-blue-200" : "border-gray-300"
                                      )}
                                      style={{ backgroundColor: color }}
                                    >
                                      {selectedColor === color && (
                                        <Check className="h-4 w-4 text-white m-auto" />
                                      )}
                                    </button>
                                  ))}
                  </div>
                                {/* Second row - 1 color */}
                                <div className="grid grid-cols-8 gap-2">
                                  <button
                                    onClick={() => {
                                      const newColor = "#0066CC";
                                      console.log("🎨 Color picker clicked - newColor:", newColor);
                                      setSelectedColor(newColor);
                                      setIsColorPickerOpen(false);
                                      // Update block immediately for live preview
                                      if (blockRef.current && onBlockUpdate) {
                                        const updatedBlock = {
                                          ...blockRef.current,
                                          selectedColor: newColor,
                                        };
                                        console.log("🎨 Updating block with selectedColor:", newColor, "Block ID:", updatedBlock.id);
                                        onBlockUpdate(updatedBlock);
                                      } else {
                                        console.error("🎨 ERROR: blockRef.current or onBlockUpdate is missing!");
                                      }
                                    }}
                                    className={cn(
                                      "h-6 w-6 rounded border-2 transition-all",
                                      selectedColor === "#0066CC" ? "border-blue-600 ring-2 ring-blue-200" : "border-gray-300"
                                    )}
                                    style={{ backgroundColor: "#0066CC" }}
                                  >
                                    {selectedColor === "#0066CC" && (
                                      <Check className="h-4 w-4 text-white m-auto" />
                                    )}
                                  </button>
                </div>
                                {/* Third row - 8 blue shades */}
                                <div className="grid grid-cols-8 gap-2">
                                  {["#009DE7", "#00A8F0", "#00B3F9", "#00BEFF", "#00C9FF", "#00D4FF", "#00DFFF", "#00EAFF"].map((color, index) => (
                                    <button
                                      key={`row3-${index}`}
                                      onClick={() => {
                                        const newColor = color;
                                        console.log("🎨 Color picker clicked - newColor:", newColor);
                                        setSelectedColor(newColor);
                                        setIsColorPickerOpen(false);
                                        // Update block immediately for live preview
                                        if (blockRef.current && onBlockUpdate) {
                                          const updatedBlock = {
                                            ...blockRef.current,
                                            selectedColor: newColor,
                                          };
                                          console.log("🎨 Updating block with selectedColor:", newColor, "Block ID:", updatedBlock.id);
                                          onBlockUpdate(updatedBlock);
                                        } else {
                                          console.error("🎨 ERROR: blockRef.current or onBlockUpdate is missing!");
                                        }
                                      }}
                                      className={cn(
                                        "h-6 w-6 rounded border-2 transition-all",
                                        selectedColor === color ? "border-blue-600 ring-2 ring-blue-200" : "border-gray-300"
                                      )}
                                      style={{ backgroundColor: color }}
                                    >
                                      {selectedColor === color && (
                                        <Check className="h-4 w-4 text-white m-auto" />
                                      )}
                                    </button>
                                  ))}
                                </div>
                                {/* Fourth row - 8 more blue shades */}
                                <div className="grid grid-cols-8 gap-2">
                                  {["#0066CC", "#0052A3", "#003D7A", "#002952", "#001429", "#000A14", "#000000", "#1A1A1A"].map((color, index) => (
                                    <button
                                      key={`row4-${index}`}
                                      onClick={() => {
                                        const newColor = color;
                                        console.log("🎨 Color picker clicked - newColor:", newColor);
                                        setSelectedColor(newColor);
                                        setIsColorPickerOpen(false);
                                        // Update block immediately for live preview
                                        if (blockRef.current && onBlockUpdate) {
                                          const updatedBlock = {
                                            ...blockRef.current,
                                            selectedColor: newColor,
                                          };
                                          console.log("🎨 Updating block with selectedColor:", newColor, "Block ID:", updatedBlock.id);
                                          onBlockUpdate(updatedBlock);
                                        } else {
                                          console.error("🎨 ERROR: blockRef.current or onBlockUpdate is missing!");
                                        }
                                      }}
                                      className={cn(
                                        "h-6 w-6 rounded border-2 transition-all",
                                        selectedColor === color ? "border-blue-600 ring-2 ring-blue-200" : "border-gray-300"
                                      )}
                                      style={{ backgroundColor: color }}
                                    >
                                      {selectedColor === color && (
                                        <Check className="h-4 w-4 text-white m-auto" />
                                      )}
                                    </button>
                                  ))}
                                </div>
                              </div>
                              
                              {/* Hex Code Input */}
                              <div className="flex items-center gap-2">
                                <div className="h-6 w-6 rounded border border-gray-300" style={{ backgroundColor: selectedColor }} />
                                <Input
                                  type="text"
                                  value={selectedColor.replace("#", "").toUpperCase()}
                                  onChange={(e) => {
                                    const value = e.target.value.replace("#", "");
                                    if (/^[0-9A-F]{0,6}$/i.test(value)) {
                                      const newColor = `#${value}`;
                                      setSelectedColor(newColor);
                                      // Update block immediately for live preview
                                      if (blockRef.current && onBlockUpdate) {
                                        const updatedBlock = {
                                          ...blockRef.current,
                                          selectedColor: newColor,
                                        };
                                        console.log("🎨 Hex input - Updating block with selectedColor:", newColor, "Block ID:", updatedBlock.id);
                                        onBlockUpdate(updatedBlock);
                                      }
                                    }
                                  }}
                                  className="flex-1 font-mono text-sm"
                                  placeholder="009DE7"
                                />
                              </div>
                              
                              {/* More colors link */}
                              <button className="text-sm text-green-600 border-b border-dashed border-green-600 pb-0.5 hover:text-green-700">
                                More colors
                              </button>
                            </div>
                          </PopoverContent>
                        </Popover>
                      </div>

                      {/* Selected comparative columns */}
                      {Object.entries(selectedComparatives)
                        .filter(([_, selected]) => selected)
                        .map(([key, _]) => {
                          // Extract the label from keys like "actuals-Last year" or "budget-YTD"
                          const parts = key.split("-");
                          const label = parts.length > 1 ? parts.slice(1).join(" ") : key;
                          return (
                            <div key={key} className="flex items-center justify-between">
                              <span className="text-sm text-gray-900">{label}</span>
                              <button
                                onClick={() => {
                                  const updated = { ...selectedComparatives };
                                  updated[key] = false;
                                  setSelectedComparatives(updated);
                                  // Update block immediately
                                  const latestBlock = getLatestBlock();
                                  if (latestBlock && onBlockUpdate) {
                                    const selectedComparativesList = Object.entries(updated)
                                      .filter(([_, selected]) => selected)
                                      .map(([k, _]) => k);
                                    console.log("📊 [Remove X Button] Updating selectedComparatives:", selectedComparativesList);
                                    onBlockUpdate({
                                      ...latestBlock,
                                      selectedComparatives: selectedComparativesList.length > 0 ? selectedComparativesList : undefined,
                                    } as IncomeStatementBlock | BalanceSheetBlock);
                                  }
                                }}
                                className="text-gray-400 hover:text-gray-600"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          );
                        })}

                      {/* Add or remove columns link */}
                      <button 
                        onClick={() => {
                          setIsComparativeModalOpen(true);
                          setIsComparativeCollapsed(false);
                          setExpandedSections({});
                        }}
                        className="text-sm text-green-600 border-b border-dashed border-green-600 pb-0.5 hover:text-green-700"
                      >
                        Add or remove columns
                      </button>
                    </div>
                  )}

                  {/* Rows Tab Content */}
                  {activeTab === "rows" && (
                    <div className="space-y-6">
                      {/* Summary and Detailed buttons at the top */}
                      <div className="flex gap-2">
                        <button
                          onClick={() => setRowsDetailLevel("summary")}
                      className={cn(
                        "px-2.5 py-1.5 text-xs font-medium rounded transition-colors",
                        rowsDetailLevel === "summary"
                          ? "bg-green-50 text-gray-900 border-2 border-green-600"
                          : "bg-white text-gray-900 border border-gray-300 hover:bg-gray-50"
                      )}
                        >
                          Summary
                        </button>
                        <button
                          onClick={() => setRowsDetailLevel("detailed")}
                          className={cn(
                            "px-3 py-2 text-sm font-medium rounded transition-colors",
                            rowsDetailLevel === "detailed"
                              ? "bg-green-50 text-gray-900 border-2 border-green-600"
                              : "bg-white text-gray-900 border border-gray-300 hover:bg-gray-50"
                          )}
                        >
                          Detailed
                        </button>
                      </div>
                      <p className="text-xs text-gray-500">
                        {rowsDetailLevel === "summary" 
                          ? "(Showing accounts summarised by classification)"
                          : rowsDetailLevel === "detailed"
                          ? "(Showing accounts with all headings collapsed)"
                          : ""}
                      </p>

                      {/* Choose the level of detail - only show when Detailed is selected */}
                      {rowsDetailLevel === "detailed" && (
                        <div className="space-y-3">
                          <h4 className="text-sm font-semibold text-gray-900">Choose the level of detail</h4>
                          <div className="flex gap-2">
                            <button
                              onClick={() => setStagedDetailLevel("summary")}
                              className={cn(
                                "w-20 h-20 p-3 border-2 rounded transition-colors flex items-center justify-center",
                                stagedDetailLevel === "summary"
                                  ? "border-green-600 bg-green-50"
                                  : "border-gray-300 bg-white"
                              )}
                            >
                              <div className="w-full space-y-1">
                                <div className="w-2/3 h-0.5 bg-gray-300 rounded mx-auto" />
                                <div className="w-2/3 h-0.5 bg-gray-300 rounded mx-auto" />
                              </div>
                            </button>
                            <button
                              onClick={() => setStagedDetailLevel("detailed")}
                              className={cn(
                                "w-20 h-20 p-3 border-2 rounded transition-colors flex items-center justify-center",
                                stagedDetailLevel === "detailed"
                                  ? "border-green-600 bg-green-50"
                                  : "border-gray-300 bg-white"
                              )}
                            >
                              <div className="w-full space-y-1">
                                <div className="flex items-center gap-1.5">
                                  <div className="h-1 w-1 rounded-full bg-green-600" />
                                  <div className="flex-1 h-0.5 bg-gray-300 rounded" />
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <div className="h-1 w-1 rounded-full bg-green-600" />
                                  <div className="flex-1 h-0.5 bg-gray-300 rounded" />
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <div className="h-1 w-1 rounded-full bg-green-600" />
                                  <div className="flex-1 h-0.5 bg-gray-300 rounded" />
                                </div>
                              </div>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Checkboxes - different for Summary vs Detailed */}
                      <div className="space-y-3">
                        <div className="flex items-center space-x-2">
                          <Checkbox 
                            id="hide-nil-balances"
                            checked={hideNilBalances}
                            onCheckedChange={(checked) => {
                              setHideNilBalances(checked as boolean);
                              // Apply immediately to block
                              if (block && onBlockUpdate) {
                                onBlockUpdate({ ...block, hideNilBalances: checked as boolean } as IncomeStatementBlock | BalanceSheetBlock);
                              }
                            }}
                          />
                          <Label 
                            htmlFor="hide-nil-balances" 
                            className="text-sm text-gray-700 cursor-pointer"
                          >
                            Hide accounts with nil balances
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Checkbox 
                            id="show-profit-margins"
                            checked={showProfitMargins}
                            onCheckedChange={(checked) => {
                              setShowProfitMargins(checked as boolean);
                              // Apply immediately to block
                              if (block && onBlockUpdate) {
                                onBlockUpdate({ ...block, showProfitMargins: checked as boolean } as IncomeStatementBlock | BalanceSheetBlock);
                              }
                            }}
                          />
                          <Label 
                            htmlFor="show-profit-margins" 
                            className="text-sm text-gray-700 cursor-pointer"
                          >
                            Show profit margins
                          </Label>
                        </div>
                        {/* Show account codes only in Detailed section */}
                        {rowsDetailLevel === "detailed" && (
                          <div className="flex items-center space-x-2">
                            <Checkbox 
                              id="show-account-codes"
                              checked={showAccountCodes}
                              onCheckedChange={(checked) => {
                                setShowAccountCodes(checked as boolean);
                                // Apply immediately to block
                                if (block && onBlockUpdate) {
                                  onBlockUpdate({ ...block, showAccountCodes: checked as boolean } as IncomeStatementBlock | BalanceSheetBlock);
                                }
                              }}
                            />
                            <Label 
                              htmlFor="show-account-codes" 
                              className="text-sm text-gray-700 cursor-pointer"
                            >
                              Show account codes
                            </Label>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Currency formatting section */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-gray-900">Currency formatting</h3>
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="display-rounded-figures"
                      checked={displayRoundedFigures}
                      onCheckedChange={(checked) => {
                        setDisplayRoundedFigures(checked as boolean);
                        // Apply immediately to block
                        if (block && onBlockUpdate) {
                          onBlockUpdate({ ...block, displayRoundedFigures: checked as boolean } as IncomeStatementBlock | BalanceSheetBlock);
                        }
                      }}
                    />
                    <Label 
                      htmlFor="display-rounded-figures" 
                      className="text-sm text-gray-700 cursor-pointer"
                    >
                      Display rounded figures
                      </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="display-decimal-places"
                      checked={displayDecimalPlaces}
                      onCheckedChange={(checked) => {
                        setDisplayDecimalPlaces(checked as boolean);
                        // Apply immediately to block
                        if (block && onBlockUpdate) {
                          onBlockUpdate({ ...block, displayDecimalPlaces: checked as boolean } as IncomeStatementBlock | BalanceSheetBlock);
                        }
                      }}
                    />
                    <Label 
                      htmlFor="display-decimal-places" 
                      className="text-sm text-gray-700 cursor-pointer"
                    >
                      Display decimal places
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="show-currency-symbol"
                      checked={showCurrencySymbol}
                      onCheckedChange={(checked) => {
                        setShowCurrencySymbol(checked as boolean);
                        // Apply immediately to block
                        if (block && onBlockUpdate) {
                          onBlockUpdate({ ...block, showCurrencySymbol: checked as boolean } as IncomeStatementBlock | BalanceSheetBlock);
                        }
                      }}
                    />
                    <Label 
                      htmlFor="show-currency-symbol" 
                      className="text-sm text-gray-700 cursor-pointer"
                    >
                      Show currency symbol with each result
                    </Label>
                  </div>
                  </div>

                {/* Download section */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-gray-900">Download</h3>
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="allow-excel-export"
                      checked={allowExcelExport}
                      onCheckedChange={(checked) => {
                        setAllowExcelExport(checked as boolean);
                        // Apply immediately to block
                        if (block && onBlockUpdate) {
                          onBlockUpdate({ ...block, allowExcelExport: checked as boolean } as IncomeStatementBlock | BalanceSheetBlock);
                        }
                      }}
                    />
                    <Label 
                      htmlFor="allow-excel-export" 
                      className="text-sm text-gray-700 cursor-pointer"
                    >
                      Allow report viewers to export to Excel
                    </Label>
                  </div>
                </div>


              </div>
            </div>

            {/* Fixed Footer with Action Buttons */}
            <div className="flex-shrink-0 border-t border-gray-200 bg-white px-4 py-3">
              <div className="flex gap-2">
                <Button
                  onClick={handleApply}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white text-sm font-medium py-2"
                >
                  Save changes
                </Button>
                <Button
                  variant="outline"
                  onClick={handleCancel}
                  className="flex-1 border-gray-300 text-gray-900 hover:bg-gray-50 text-sm font-medium py-2"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
