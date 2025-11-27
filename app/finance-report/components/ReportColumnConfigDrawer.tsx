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

// Hardcoded dimension data as provided by user
const HARDCODED_DIMENSION_DATA: Record<string, TableItem[]> = {
  accounts: [
    { id: "3rd-party-contracting", name: "3rd Party Contracting" },
    { id: "accommodations", name: "Accomodations" },
    { id: "accounts-payable-trade", name: "Accounts Payable - Trade" },
    { id: "accrued-expenses", name: "Accrued Expenses" },
    { id: "airfare", name: "Airfare" },
    { id: "bank-service-charges", name: "Bank Service Charges" },
    { id: "building-maintenance", name: "Building Maintenance" },
    { id: "business-meals-entertainment", name: "Business Meals & Entertainment" },
    { id: "capital-stock", name: "Capital Stock" },
    { id: "cash", name: "Cash" },
    { id: "cellular", name: "Cellular" },
    { id: "checking-sub-1", name: "Checking - Sub 1" },
    { id: "checking-sub-2", name: "Checking - Sub 2" },
    { id: "checking-uk", name: "Checking UK" },
    { id: "commission-expense", name: "Commission Expense" },
    { id: "computer-office-expense", name: "Computer - Office Expense" },
    { id: "contributions", name: "Contributions" },
    { id: "cost-of-sales", name: "Cost of Sales" },
    { id: "credit-card-sub-1", name: "Credit Card - Sub 1" },
    { id: "cumulative-translation-adjustment-elimination", name: "Cumulative Translation Adjustment-Elimination" },
    { id: "deferred-revenue", name: "Deferred Revenue" },
    { id: "design", name: "Design" },
    { id: "digital-advertising", name: "Digital Advertising" },
    { id: "digital-marketing-agency", name: "Digital Marketing Agency" },
    { id: "direct-marketing", name: "Direct Marketing" },
    { id: "disability", name: "Disability" },
    { id: "dues-subscriptions", name: "Dues & Subscriptions" },
    { id: "electricity", name: "Electricity" },
    { id: "entertainment", name: "Entertainment" },
    { id: "equipment-rental", name: "Equipment Rental" },
    { id: "garbage-removal", name: "Garbage Removal" },
    { id: "gas", name: "Gas" },
    { id: "google-marketing", name: "Google Marketing" },
    { id: "intercompany-receivable", name: "Intercompany Receivable" },
    { id: "internet", name: "Internet" },
    { id: "inventory-received-not-billed", name: "Inventory Received Not Billed" },
    { id: "inventory-in-stock", name: "Inventory in Stock" },
    { id: "legal-fees", name: "Legal Fees" },
    { id: "liability", name: "Liability" },
    { id: "market-research-expenses", name: "Market Research Expenses" },
    { id: "marketing-events", name: "Marketing Events" },
    { id: "meals-employees", name: "Meals - Employees" },
    { id: "mileage", name: "Mileage" },
    { id: "miscellaneous-expense", name: "Miscellaneous Expense" },
    { id: "online-fees", name: "Online Fees" },
    { id: "other-receivables", name: "Other Receivables" },
    { id: "other-utilities", name: "Other Utilities" },
    { id: "outside-services", name: "Outside Services" },
    { id: "owners-capital", name: "Owner's Capital" },
    { id: "parking-tolls", name: "Parking & Tolls" },
    { id: "payroll-expenses", name: "Payroll Expenses" },
    { id: "professional-fees", name: "Professional Fees" },
    { id: "promotional-product", name: "Promotional Product" },
    { id: "public-relations", name: "Public Relations" },
    { id: "purchases", name: "Purchases" },
    { id: "recruitment-costs", name: "Recruitment Costs" },
    { id: "regular-service", name: "Regular Service" },
    { id: "rent-expense", name: "Rent Expense" },
    { id: "repairs-maintenance", name: "Repairs & Maintenance" },
    { id: "retained-earnings", name: "Retained Earnings" },
    { id: "revenue-products", name: "Revenue - Products" },
    { id: "revenue-services", name: "Revenue - Services" },
    { id: "salaries-wages", name: "Salaries & Wages" },
    { id: "sales-taxes-payable-ca", name: "Sales Taxes Payable CA" },
    { id: "sick-leave", name: "Sick Leave" },
    { id: "social-media-marketing", name: "Social Media Marketing" },
    { id: "sponsorship", name: "Sponsorship" },
    { id: "te-expenses", name: "T&E Expenses" },
    { id: "taxi-car-rental", name: "Taxi & Car Rental" },
    { id: "trade-receivables", name: "Trade Receivables" },
    { id: "train-subway", name: "Train - Subway" },
    { id: "training-expense", name: "Training Expense" },
    { id: "travel-other", name: "Travel - Other" },
    { id: "workers-compensation", name: "Workers Compensation" },
  ],
  classes: [
    { id: "__no_class__", name: "-No Class-" },
    { id: "class-a", name: "Class A" },
    { id: "class-b", name: "Class B" },
    { id: "class-c", name: "Class C" },
    { id: "class-d", name: "Class D" },
  ],
  departments: [
    { id: "__no_department__", name: "-No Department-" },
    { id: "administration", name: "Administration" },
    { id: "engineering", name: "Engineering" },
    { id: "marketing", name: "Marketing" },
    { id: "operations", name: "Operations" },
    { id: "products", name: "Products" },
    { id: "professional-services", name: "Professional Services" },
    { id: "sales", name: "Sales" },
    { id: "support", name: "Support" },
  ],
  locations: [
    { id: "__no_location__", name: "-No Location-" },
    { id: "us-west", name: "US West" },
    { id: "us-1", name: "US-1" },
    { id: "us-2", name: "US-2" },
  ],
  subsidiaries: [
    { id: "us-east", name: "US East" },
    { id: "us-west", name: "US West" },
    { id: "united-kingdom", name: "United Kingdom" },
    { id: "xelim", name: "xElim" },
  ],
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

  // Initialize with hardcoded data first
  useEffect(() => {
    const hardcodedData = HARDCODED_DIMENSION_DATA[dimensionType] || [];
    if (hardcodedData.length > 0) {
      setItems(hardcodedData);
    }
  }, [dimensionType]);

  // Get user ID from Supabase session (for API fallback if needed)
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

  // Fetch dimension data from API only if hardcoded data is not available
  useEffect(() => {
    // Skip API fetch if we have hardcoded data
    const hardcodedData = HARDCODED_DIMENSION_DATA[dimensionType] || [];
    if (hardcodedData.length > 0) {
      return; // Use hardcoded data, don't fetch from API
    }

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
        // Keep hardcoded data if API fails
        const hardcodedData = HARDCODED_DIMENSION_DATA[dimensionType] || [];
        if (hardcodedData.length > 0) {
          setItems(hardcodedData);
        }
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
  const [isDimensionColumnsModalOpen, setIsDimensionColumnsModalOpen] = useState(false);
  const [isConfigureColumnsModalOpen, setIsConfigureColumnsModalOpen] = useState(false);
  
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
  
  // Separate staged state for Configure Columns modal (following ReportColumnDropdown pattern)
  // Store multiple dimension types: { accounts: [...], classes: [...], ... }
  const [configureColumnsStagedDimensionColumns, setConfigureColumnsStagedDimensionColumns] =
    useState<{
      accounts: { id: string; name: string }[];
      classes: { id: string; name: string }[];
      departments: { id: string; name: string }[];
      locations: { id: string; name: string }[];
      subsidiaries: { id: string; name: string }[];
    }>({
      accounts: [],
      classes: [],
      departments: [],
      locations: [],
      subsidiaries: [],
    });
  const [configureColumnsStagedAggregationMode, setConfigureColumnsStagedAggregationMode] = useState<
    "month" | "quarter" | "year"
  >("month");
  const [configureColumnsStagedPeriodKey, setConfigureColumnsStagedPeriodKey] = useState<string>("");
  const [configureColumnsStagedComparisonPeriodKey, setConfigureColumnsStagedComparisonPeriodKey] = useState<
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

  // Get comparison options for Configure Columns modal
  const configureColumnsComparisonOptions = useMemo(() => {
    const configureColumnsPeriodKeys = getAggregatedPeriodKeys(basePeriodKeys, configureColumnsStagedAggregationMode);
    return getFriendlyComparisonOptions(
      configureColumnsStagedPeriodKey,
      configureColumnsPeriodKeys,
      configureColumnsStagedAggregationMode
    );
  }, [configureColumnsStagedPeriodKey, basePeriodKeys, configureColumnsStagedAggregationMode]);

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

  // Initialize staged values for Configure Columns modal when it opens
  useEffect(() => {
    if (isConfigureColumnsModalOpen) {
      // Initialize dimension columns from context - parse multi-type format
      const currentColumns = getDimensionColumns(tableType);
      const initState = {
        accounts: [] as { id: string; name: string }[],
        classes: [] as { id: string; name: string }[],
        departments: [] as { id: string; name: string }[],
        locations: [] as { id: string; name: string }[],
        subsidiaries: [] as { id: string; name: string }[],
      };
      
      if (currentColumns.selectedValues.length > 0) {
        // Parse values that may have dimension type prefix (format: "type::id")
        currentColumns.selectedValues.forEach(v => {
          if (v.id.includes("::")) {
            const [dimensionType, originalId] = v.id.split("::");
            if (dimensionType === "accounts") {
              initState.accounts.push({ id: originalId, name: v.name });
            } else if (dimensionType === "classes") {
              initState.classes.push({ id: originalId, name: v.name });
            } else if (dimensionType === "departments") {
              initState.departments.push({ id: originalId, name: v.name });
            } else if (dimensionType === "locations") {
              initState.locations.push({ id: originalId, name: v.name });
            } else if (dimensionType === "subsidiaries") {
              initState.subsidiaries.push({ id: originalId, name: v.name });
            }
          } else {
            // Legacy format: single dimension type, use the dimensionType from config
            if (currentColumns.dimensionType === "accounts") {
              initState.accounts.push(v);
            } else if (currentColumns.dimensionType === "classes") {
              initState.classes.push(v);
            } else if (currentColumns.dimensionType === "departments") {
              initState.departments.push(v);
            } else if (currentColumns.dimensionType === "locations") {
              initState.locations.push(v);
            } else if (currentColumns.dimensionType === "subsidiaries") {
              initState.subsidiaries.push(v);
            }
          }
        });
      }
      
      setConfigureColumnsStagedDimensionColumns(initState);
      
      // Initialize time comparison settings from block
      if (block) {
        const aggregationMode = block.aggregationMode || "month";
        setConfigureColumnsStagedAggregationMode(aggregationMode);
        
        // Calculate period key - prioritize block's periodKey, then selectedPeriod, then most recent
        let periodKey = "";
        if (block.periodKey) {
          periodKey = block.periodKey;
        } else if (selectedPeriod) {
          periodKey = getCurrentPeriodKey(selectedPeriod);
        } else {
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
          }
        }
        
        setConfigureColumnsStagedPeriodKey(periodKey);
        setConfigureColumnsStagedComparisonPeriodKey(block.comparisonPeriodKey || null);
      } else {
        // Default values
        setConfigureColumnsStagedAggregationMode("month");
        if (selectedPeriod) {
          setConfigureColumnsStagedPeriodKey(getCurrentPeriodKey(selectedPeriod));
        } else {
          setConfigureColumnsStagedPeriodKey(basePeriodKeys[basePeriodKeys.length - 1] || "");
        }
        setConfigureColumnsStagedComparisonPeriodKey(null);
      }
    }
  }, [isConfigureColumnsModalOpen, getDimensionColumns, tableType, block, selectedPeriod, basePeriodKeys]);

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

  // Close all panels when drawer closes
  useEffect(() => {
    if (!isOpen) {
      setIsEntityPanelOpen(false);
      setIsPeriodPanelOpen(false);
      setIsComparativeModalOpen(false);
      setIsFilterPanelOpen(false);
      setIsDimensionColumnsModalOpen(false);
      setIsConfigureColumnsModalOpen(false);
    }
  }, [isOpen]);

  // Handle clicks outside the dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        // Close all panels first
        setIsEntityPanelOpen(false);
        setIsPeriodPanelOpen(false);
        setIsComparativeModalOpen(false);
        setIsFilterPanelOpen(false);
        setIsDimensionColumnsModalOpen(false);
        // Then close the drawer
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

  // Effect to close all panels when the drawer itself closes
  useEffect(() => {
    if (!isOpen) {
      setIsEntityPanelOpen(false);
      setIsPeriodPanelOpen(false);
      setIsComparativeModalOpen(false);
      setIsFilterPanelOpen(false);
      setIsDimensionColumnsModalOpen(false);
      setIsConfigureColumnsModalOpen(false);
      // CRITICAL: When drawer closes, notify parent to remove wrapper div
      // This prevents the white blank space from remaining
      onApply?.();
    }
  }, [isOpen, onApply]);

  const handleStagedColumnChange = (
    dimensionType: DimensionColumnConfig["dimensionType"],
    values: { id: string; name: string }[]
  ) => {
    setStagedDimensionColumns({
      dimensionType,
      selectedValues: values,
    });
  };

  // Handler for Configure Columns modal - supports multiple dimension types
  const handleConfigureColumnsStagedColumnChange = (
    type: string,
    values: { id: string; name: string }[]
  ) => {
    console.log("🔍 handleConfigureColumnsStagedColumnChange called:", { type, values, valuesLength: values.length });
    // Update only the specific dimension type, keeping others intact
    setConfigureColumnsStagedDimensionColumns((prev) => ({
      ...prev,
      [type]: values,
    }));
    console.log("✅ Updated staged dimension columns for type:", type, "Total types with values:", 
      Object.entries({ ...configureColumnsStagedDimensionColumns, [type]: values })
        .filter(([_, vals]) => vals.length > 0).length
    );
  };

  // Apply handler for Configure Columns modal - supports multiple dimension types
  const handleConfigureColumnsApply = () => {
    console.log("🔍 handleConfigureColumnsApply called");
    console.log("📊 Staged dimension columns:", configureColumnsStagedDimensionColumns);
    
    // IMPORTANT: Get existing dimension columns to preserve them if no new ones are selected
    const existingDimensionColumns = getDimensionColumns(tableType);
    console.log("📊 Existing dimension columns:", existingDimensionColumns);
    
    // Get all dimension types that have selected values
    const dimensionTypesWithValues = Object.entries(configureColumnsStagedDimensionColumns)
      .filter(([_, values]) => values && values.length > 0);
    
    console.log("📊 Dimension types with values:", dimensionTypesWithValues.length, dimensionTypesWithValues.map(([t]) => t));
    
    // Apply dimension columns if any are selected
    if (dimensionTypesWithValues.length > 0) {
      // Combine all selected values from all dimension types
      // Store dimension type info in the ID so we can parse it later
      const allCombinedValues: { id: string; name: string }[] = [];
      const primaryDimensionType = dimensionTypesWithValues[0][0]; // Use first type as primary
      
      dimensionTypesWithValues.forEach(([type, values]) => {
        // Store each value with dimension type prefix in ID
        values.forEach(v => {
          allCombinedValues.push({
            id: `${type}::${v.id}`, // Use :: as separator to distinguish from : in IDs
            name: v.name,
          });
        });
      });
      
      console.log("✅ Applying combined dimension columns:", {
        tableType,
        primaryDimensionType,
        allCombinedValuesCount: allCombinedValues.length,
        dimensionTypesCount: dimensionTypesWithValues.length,
        combinedValues: allCombinedValues
      });
      
      // Set the primary dimension type and all combined values
      // The table rendering will parse the dimension type from the ID
      setDimensionColumnType(tableType, primaryDimensionType);
      setDimensionColumnValues(tableType, allCombinedValues);
    } else {
      // Only clear dimension columns if explicitly empty (user removed all)
      // Otherwise, preserve existing dimension columns when only updating time comparison
      const hasExistingColumns = existingDimensionColumns.selectedValues.length > 0;
      if (!hasExistingColumns) {
        console.log("❌ Clearing dimension columns - no values selected and none existing");
        clearDimensionColumns(tableType);
      } else {
        console.log("✅ Preserving existing dimension columns while updating time comparison:", existingDimensionColumns);
        // Keep existing dimension columns - don't clear them
      }
    }

    // Apply time comparison settings to block
    // IMPORTANT: This does NOT affect dimension columns - they are stored separately in context
    if (block && onBlockUpdate) {
      const updatedBlock = {
        ...block,
        aggregationMode: configureColumnsStagedAggregationMode,
        periodKey: configureColumnsStagedPeriodKey,
        comparisonPeriodKey: configureColumnsStagedComparisonPeriodKey,
      } as IncomeStatementBlock | BalanceSheetBlock;
      console.log("✅ Applying time comparison settings to block (preserving dimension columns):", updatedBlock);
      onBlockUpdate(updatedBlock);
    }

    setIsConfigureColumnsModalOpen(false);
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

  const handleCancel = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    
    // Close all panels FIRST - this is critical to prevent white space
    setIsEntityPanelOpen(false);
    setIsPeriodPanelOpen(false);
    setIsComparativeModalOpen(false);
    setIsFilterPanelOpen(false);
    setIsDimensionColumnsModalOpen(false);
    
    // Close the drawer IMMEDIATELY - don't wait for state updates
    setIsOpen(false);
    
    // CRITICAL: Call onApply to notify parent (BlockEditor) to close the wrapper div
    // This prevents the white blank space from remaining
    onApply?.();
    
    // Reset staged values after closing (non-blocking)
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
  };

  const handleButtonClick = () => {
      setIsOpen(true);
  };

  // Don't render anything if drawer is closed
  if (!isOpen) {
    return null;
  }

  return (
    <>
      {/* Backdrop Overlay - Only show when drawer is open */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/20 z-[60]"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            // Close all panels first
            setIsEntityPanelOpen(false);
            setIsPeriodPanelOpen(false);
            setIsComparativeModalOpen(false);
            setIsFilterPanelOpen(false);
            setIsDimensionColumnsModalOpen(false);
            // Then close the drawer
            setIsOpen(false);
            onApply?.();
          }}
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
        />
      )}
      {/* Right Side Modal */}
      <div 
        className="fixed top-0 bottom-0 bg-white shadow-2xl flex flex-col border-l border-gray-200" 
        style={{ 
          zIndex: 70, 
          width: '360px', 
          right: isOpen ? 0 : '-360px',
          marginRight: 0, 
          paddingRight: 0,
          position: 'fixed',
          top: 0,
          bottom: 0,
          transition: 'right 0.3s ease-in-out'
        }}
        onClick={(e) => {
          e.stopPropagation();
          // Close filter panel if clicking outside
          if (isFilterPanelOpen) {
            setIsFilterPanelOpen(false);
          }
        }}
        onMouseDown={(e) => {
          e.stopPropagation();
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

            {/* Dimension Columns Modal */}
            {isDimensionColumnsModalOpen && (
              <div 
                className="absolute inset-0 bg-white z-[80] flex flex-col overflow-hidden"
                onClick={(e) => {
                  // Close filter panel if clicking outside
                  if (isFilterPanelOpen && !(e.target as HTMLElement).closest('.filter-panel')) {
                    setIsFilterPanelOpen(false);
                  }
                }}
              >
                <div className="flex-shrink-0 border-b border-gray-200 bg-white px-4 py-3">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setIsDimensionColumnsModalOpen(false)}
                      className="p-1 hover:bg-gray-100 rounded transition-colors"
                    >
                      <ArrowLeft className="h-4 w-4 text-gray-600" />
                    </button>
                    <h2 className="text-base font-semibold text-gray-900">Add or remove columns</h2>
                  </div>
                </div>
                
                {/* Content */}
                <div className="flex-1 overflow-y-auto px-4 py-3">
                  <div className="space-y-2">
                    <DimensionRow
                      dimensionType="accounts"
                      label="Accounts"
                      selectedValues={stagedDimensionColumns.dimensionType === "accounts" ? stagedDimensionColumns.selectedValues : []}
                      onValuesChange={(values) => {
                        if (values.length > 0) {
                          handleStagedColumnChange("accounts", values);
                        } else {
                          handleStagedColumnChange(null, []);
                        }
                      }}
                      mode="column"
                    />
                    <DimensionRow
                      dimensionType="classes"
                      label="Classes"
                      selectedValues={stagedDimensionColumns.dimensionType === "classes" ? stagedDimensionColumns.selectedValues : []}
                      onValuesChange={(values) => {
                        if (values.length > 0) {
                          handleStagedColumnChange("classes", values);
                        } else {
                          handleStagedColumnChange(null, []);
                        }
                      }}
                      mode="column"
                    />
                    <DimensionRow
                      dimensionType="departments"
                      label="Departments"
                      selectedValues={stagedDimensionColumns.dimensionType === "departments" ? stagedDimensionColumns.selectedValues : []}
                      onValuesChange={(values) => {
                        if (values.length > 0) {
                          handleStagedColumnChange("departments", values);
                        } else {
                          handleStagedColumnChange(null, []);
                        }
                      }}
                      mode="column"
                    />
                    <DimensionRow
                      dimensionType="locations"
                      label="Locations"
                      selectedValues={stagedDimensionColumns.dimensionType === "locations" ? stagedDimensionColumns.selectedValues : []}
                      onValuesChange={(values) => {
                        if (values.length > 0) {
                          handleStagedColumnChange("locations", values);
                        } else {
                          handleStagedColumnChange(null, []);
                        }
                      }}
                      mode="column"
                    />
                    <DimensionRow
                      dimensionType="subsidiaries"
                      label="Subsidiaries"
                      selectedValues={stagedDimensionColumns.dimensionType === "subsidiaries" ? stagedDimensionColumns.selectedValues : []}
                      onValuesChange={(values) => {
                        if (values.length > 0) {
                          handleStagedColumnChange("subsidiaries", values);
                        } else {
                          handleStagedColumnChange(null, []);
                        }
                      }}
                      mode="column"
                    />
                  </div>
                </div>
                
                {/* Footer */}
                <div className="flex-shrink-0 border-t border-gray-200 bg-white px-4 py-3">
                  <Button
                    onClick={() => {
                      setIsDimensionColumnsModalOpen(false);
                    }}
                    className="w-full bg-green-600 hover:bg-green-700 text-white text-sm font-medium py-2"
                  >
                    Done
                  </Button>
                </div>
              </div>
            )}

            {/* Configure Columns Modal */}
            {isConfigureColumnsModalOpen && (
              <div 
                className="absolute inset-0 bg-white z-[80] flex flex-col overflow-hidden"
              >
                <div className="flex-shrink-0 border-b border-gray-200 bg-white px-4 py-3">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setIsConfigureColumnsModalOpen(false)}
                      className="p-1 hover:bg-gray-100 rounded transition-colors"
                    >
                      <ArrowLeft className="h-4 w-4 text-gray-600" />
                    </button>
                    <h2 className="text-base font-semibold text-gray-900">Configure columns</h2>
                  </div>
                </div>
                
                {/* Content */}
                <div className="flex-1 overflow-y-auto px-4 py-4">
                  {/* Dimension Columns Section */}
                  <div className="mb-8">
                    <h3 className="text-lg font-bold text-gray-900 mb-2">Dimension Columns</h3>
                    <p className="text-sm text-gray-500 mb-4">Add dimension-based columns to your table</p>
                    <div className="space-y-1">
                      <DimensionRow
                        dimensionType="accounts"
                        label="Accounts"
                        selectedValues={configureColumnsStagedDimensionColumns.accounts || []}
                        onValuesChange={(vals) =>
                          handleConfigureColumnsStagedColumnChange("accounts", vals)
                        }
                        mode="column"
                      />
                      <DimensionRow
                        dimensionType="classes"
                        label="Classes"
                        selectedValues={configureColumnsStagedDimensionColumns.classes || []}
                        onValuesChange={(vals) =>
                          handleConfigureColumnsStagedColumnChange("classes", vals)
                        }
                        mode="column"
                      />
                      <DimensionRow
                        dimensionType="departments"
                        label="Departments"
                        selectedValues={configureColumnsStagedDimensionColumns.departments || []}
                        onValuesChange={(vals) =>
                          handleConfigureColumnsStagedColumnChange("departments", vals)
                        }
                        mode="column"
                      />
                      <DimensionRow
                        dimensionType="locations"
                        label="Locations"
                        selectedValues={configureColumnsStagedDimensionColumns.locations || []}
                        onValuesChange={(vals) =>
                          handleConfigureColumnsStagedColumnChange("locations", vals)
                        }
                        mode="column"
                      />
                      <DimensionRow
                        dimensionType="subsidiaries"
                        label="Subsidiaries"
                        selectedValues={configureColumnsStagedDimensionColumns.subsidiaries || []}
                        onValuesChange={(vals) =>
                          handleConfigureColumnsStagedColumnChange("subsidiaries", vals)
                        }
                        mode="column"
                      />
                    </div>
                  </div>

                  {/* Time Comparison Section */}
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 mb-2">Time Comparison</h3>
                    <p className="text-sm text-gray-500 mb-4">Configure period aggregation and comparison settings</p>
                    
                    {/* Aggregation */}
                    <div className="mb-4">
                      <label className="text-sm font-medium text-gray-900 block mb-2">Aggregation</label>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            const newMode = "month";
                            setConfigureColumnsStagedAggregationMode(newMode);
                            // Recalculate period key for new aggregation mode
                            const availablePeriods = getAggregatedPeriodKeys(basePeriodKeys, newMode);
                            if (availablePeriods.length > 0 && !availablePeriods.includes(configureColumnsStagedPeriodKey)) {
                              // Convert current period key or use most recent
                              const converted = configureColumnsStagedPeriodKey 
                                ? convertPeriodToAggregatedFormat(configureColumnsStagedPeriodKey, newMode)
                                : null;
                              setConfigureColumnsStagedPeriodKey(
                                (converted && availablePeriods.includes(converted)) 
                                  ? converted 
                                  : availablePeriods[availablePeriods.length - 1]
                              );
                            }
                          }}
                          className={cn(
                            "px-3 py-2 text-sm font-medium rounded transition-colors",
                            configureColumnsStagedAggregationMode === "month"
                              ? "bg-gray-100 text-gray-900"
                              : "bg-white text-gray-600 border border-gray-300 hover:bg-gray-50"
                          )}
                        >
                          Month
                        </button>
                        <button
                          onClick={() => {
                            const newMode = "quarter";
                            setConfigureColumnsStagedAggregationMode(newMode);
                            // Recalculate period key for new aggregation mode
                            const availablePeriods = getAggregatedPeriodKeys(basePeriodKeys, newMode);
                            if (availablePeriods.length > 0 && !availablePeriods.includes(configureColumnsStagedPeriodKey)) {
                              // Convert current period key or use most recent
                              const converted = configureColumnsStagedPeriodKey 
                                ? convertPeriodToAggregatedFormat(configureColumnsStagedPeriodKey, newMode)
                                : null;
                              setConfigureColumnsStagedPeriodKey(
                                (converted && availablePeriods.includes(converted)) 
                                  ? converted 
                                  : availablePeriods[availablePeriods.length - 1]
                              );
                            }
                          }}
                          className={cn(
                            "px-3 py-2 text-sm font-medium rounded transition-colors",
                            configureColumnsStagedAggregationMode === "quarter"
                              ? "bg-gray-100 text-gray-900"
                              : "bg-white text-gray-600 border border-gray-300 hover:bg-gray-50"
                          )}
                        >
                          Quarter
                        </button>
                        <button
                          onClick={() => {
                            const newMode = "year";
                            setConfigureColumnsStagedAggregationMode(newMode);
                            // Recalculate period key for new aggregation mode
                            const availablePeriods = getAggregatedPeriodKeys(basePeriodKeys, newMode);
                            if (availablePeriods.length > 0 && !availablePeriods.includes(configureColumnsStagedPeriodKey)) {
                              // Convert current period key or use most recent
                              const converted = configureColumnsStagedPeriodKey 
                                ? convertPeriodToAggregatedFormat(configureColumnsStagedPeriodKey, newMode)
                                : null;
                              setConfigureColumnsStagedPeriodKey(
                                (converted && availablePeriods.includes(converted)) 
                                  ? converted 
                                  : availablePeriods[availablePeriods.length - 1]
                              );
                            }
                          }}
                          className={cn(
                            "px-3 py-2 text-sm font-medium rounded transition-colors",
                            configureColumnsStagedAggregationMode === "year"
                              ? "bg-gray-100 text-gray-900"
                              : "bg-white text-gray-600 border border-gray-300 hover:bg-gray-50"
                          )}
                        >
                          Year
                        </button>
                      </div>
                    </div>

                    {/* Base Period */}
                    <div className="mb-4">
                      <label className="text-sm font-medium text-gray-900 block mb-2">Base Period</label>
                      <Select
                        value={configureColumnsStagedPeriodKey || ""}
                        onValueChange={(value) => {
                          console.log("📅 Base Period changed:", value);
                          setConfigureColumnsStagedPeriodKey(value);
                        }}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select period">
                            {(() => {
                              if (!configureColumnsStagedPeriodKey) return "Select period";
                              const formatted = formatPeriodDisplay(configureColumnsStagedPeriodKey);
                              console.log("📅 Base Period display:", { key: configureColumnsStagedPeriodKey, formatted });
                              return formatted;
                            })()}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent 
                          className="bg-white max-h-[300px] z-[100]"
                          sideOffset={4}
                          onPointerDownOutside={(e) => {
                            const target = e.target as HTMLElement;
                            // Prevent closing when clicking inside the drawer or modal
                            if (dropdownRef.current?.contains(target) || 
                                (target.closest('[role="dialog"]') && target.closest('[class*="z-[80]"]'))) {
                              e.preventDefault();
                            }
                          }}
                        >
                          {(() => {
                            const availablePeriods = getAggregatedPeriodKeys(basePeriodKeys, configureColumnsStagedAggregationMode);
                            console.log("📅 Base Period dropdown - available periods:", availablePeriods, "for mode:", configureColumnsStagedAggregationMode, "basePeriodKeys:", basePeriodKeys);
                            if (availablePeriods.length === 0) {
                              return <SelectItem value="" disabled>No periods available</SelectItem>;
                            }
                            return availablePeriods.map((key) => {
                              const formatted = formatPeriodDisplay(key);
                              return (
                                <SelectItem key={key} value={key}>
                                  {formatted}
                                </SelectItem>
                              );
                            });
                          })()}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Compare With */}
                    <div>
                      <label className="text-sm font-medium text-gray-900 block mb-2">Compare With</label>
                      <Select
                        value={configureColumnsStagedComparisonPeriodKey || "none"}
                        onValueChange={(value) => {
                          const newComparisonKey = value === "none" ? null : value;
                          console.log("📊 Compare With changed:", { value, newComparisonKey });
                          setConfigureColumnsStagedComparisonPeriodKey(newComparisonKey);
                        }}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="None">
                            {(() => {
                              if (!configureColumnsStagedComparisonPeriodKey) return "None";
                              const option = configureColumnsComparisonOptions.find(opt => opt.value === configureColumnsStagedComparisonPeriodKey);
                              const displayLabel = option?.label || formatPeriodDisplay(configureColumnsStagedComparisonPeriodKey) || "None";
                              console.log("📊 Compare With display:", { 
                                key: configureColumnsStagedComparisonPeriodKey, 
                                option, 
                                displayLabel 
                              });
                              return displayLabel;
                            })()}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent 
                          className="bg-white max-h-[300px] z-[100]"
                          sideOffset={4}
                          onPointerDownOutside={(e) => {
                            const target = e.target as HTMLElement;
                            // Prevent closing when clicking inside the drawer or modal
                            if (dropdownRef.current?.contains(target) || 
                                (target.closest('[role="dialog"]') && target.closest('[class*="z-[80]"]'))) {
                              e.preventDefault();
                            }
                          }}
                        >
                          <SelectItem value="none">None</SelectItem>
                          {configureColumnsComparisonOptions.length > 1 ? (
                            configureColumnsComparisonOptions
                              .filter(opt => opt.value !== "none")
                              .map((option) => (
                                <SelectItem key={option.value} value={option.value}>
                                  {option.label}
                                </SelectItem>
                              ))
                          ) : (
                            // If no friendly options, show available period keys
                            getAggregatedPeriodKeys(basePeriodKeys, configureColumnsStagedAggregationMode)
                              .filter(key => key !== configureColumnsStagedPeriodKey)
                              .map((key) => (
                                <SelectItem key={key} value={key}>
                                  {formatPeriodDisplay(key)}
                                </SelectItem>
                              ))
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
                
                {/* Footer */}
                <div className="flex-shrink-0 border-t border-gray-200 bg-white px-4 py-3">
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setIsConfigureColumnsModalOpen(false);
                      }}
                      className="flex-1 border-gray-300 text-gray-900 hover:bg-gray-50 text-sm font-medium py-2"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleConfigureColumnsApply}
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white text-sm font-medium py-2"
                    >
                      Apply
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Comparative Modal */}
            {isComparativeModalOpen && (
              <div 
                ref={comparativeModalRef} 
                className="absolute inset-0 bg-white z-[80] flex flex-col overflow-hidden"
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
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    // Close all panels first
                    setIsEntityPanelOpen(false);
                    setIsPeriodPanelOpen(false);
                    setIsComparativeModalOpen(false);
                    setIsFilterPanelOpen(false);
                    setIsDimensionColumnsModalOpen(false);
                    // Then close the drawer
                    setIsOpen(false);
                    onApply?.();
                  }}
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
                      {/* Configure columns link */}
                                    <button
                                      onClick={() => {
                          setIsConfigureColumnsModalOpen(true);
                        }}
                        className="w-full flex items-center justify-between text-sm text-gray-900 hover:text-gray-700 py-2"
                      >
                        <span>Configure columns</span>
                        <ChevronRight className="h-4 w-4 text-gray-400" />
                                    </button>

                      {/* List of selected columns */}
                      <div className="mt-4 space-y-2">
                        <h4 className="text-sm font-medium text-gray-900">Selected Columns</h4>
                        
                        {/* Dimension Columns */}
                        {(() => {
                          const dimensionColumns = getDimensionColumns(tableType);
                          const allDimensionColumns: Array<{ id: string; name: string; type: string; dimensionType: string }> = [];
                          
                          if (dimensionColumns.selectedValues.length > 0) {
                            dimensionColumns.selectedValues.forEach(v => {
                              let dimensionType = dimensionColumns.dimensionType || "unknown";
                              let originalId = v.id;
                              let displayName = v.name;
                              
                              // Parse dimension type from ID if it has the :: separator
                              if (v.id.includes("::")) {
                                const [parsedType, parsedId] = v.id.split("::");
                                dimensionType = parsedType;
                                originalId = parsedId;
                                displayName = v.name;
                              }
                              
                              allDimensionColumns.push({
                                id: v.id,
                                name: displayName,
                                type: "dimension",
                                dimensionType: dimensionType,
                              });
                            });
                          }
                          
                          return allDimensionColumns.length > 0 ? (
                            <div className="space-y-1">
                              {allDimensionColumns.map((col) => (
                                <div
                                  key={col.id}
                                  className="flex items-center justify-between px-3 py-2 bg-gray-50 rounded border border-gray-200"
                                >
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs text-gray-500 capitalize">{col.dimensionType}:</span>
                                    <span className="text-sm text-gray-900">{col.name}</span>
                </div>
                                    <button
                                      onClick={() => {
                                      // Remove this specific column
                                      const currentColumns = getDimensionColumns(tableType);
                                      const updatedValues = currentColumns.selectedValues.filter(v => v.id !== col.id);
                                      
                                      if (updatedValues.length > 0) {
                                        // Update with remaining values
                                        setDimensionColumnValues(tableType, updatedValues);
                                        // If all values of this dimension type are removed, we might need to update the type
                                        const remainingTypes = new Set(
                                          updatedValues.map(v => {
                                            if (v.id.includes("::")) {
                                              return v.id.split("::")[0];
                                            }
                                            return currentColumns.dimensionType;
                                          })
                                        );
                                        
                                        if (remainingTypes.size > 0) {
                                          const primaryType = Array.from(remainingTypes)[0];
                                          setDimensionColumnType(tableType, primaryType as any);
                                        }
                                        } else {
                                        // No columns left, clear all
                                        clearDimensionColumns(tableType);
                                      }
                                    }}
                                    className="text-red-600 hover:text-red-800 text-sm font-medium"
                                    title="Remove column"
                                  >
                                    ×
                                    </button>
                                </div>
                                  ))}
                                </div>
                          ) : null;
                        })()}

                        {/* Time Comparison Columns */}
                        {(() => {
                          const timeColumns: Array<{ id: string; name: string; type: string }> = [];
                          
                          if (block) {
                            // Base Period column
                            if (block.periodKey) {
                              const formatted = formatPeriodDisplay(block.periodKey);
                              timeColumns.push({
                                id: "base-period",
                                name: `Base Period: ${formatted}`,
                                type: "time-base",
                              });
                            }
                            
                            // Comparison Period column
                            if (block.comparisonPeriodKey) {
                              let comparisonLabel = "";
                              if (block.comparisonPeriodKey === "last-month") {
                                comparisonLabel = "Last Month";
                              } else if (block.comparisonPeriodKey === "last-quarter") {
                                comparisonLabel = "Last Quarter";
                              } else if (block.comparisonPeriodKey === "last-year") {
                                comparisonLabel = "Last Year";
                                        } else {
                                comparisonLabel = formatPeriodDisplay(block.comparisonPeriodKey);
                              }
                              timeColumns.push({
                                id: "comparison-period",
                                name: `Compare With: ${comparisonLabel}`,
                                type: "time-comparison",
                              });
                              
                              // Variance columns are automatically added when comparison exists
                              timeColumns.push({
                                id: "variance-dollar",
                                name: "Variance ($)",
                                type: "time-variance",
                              });
                              timeColumns.push({
                                id: "variance-percent",
                                name: "Variance (%)",
                                type: "time-variance",
                              });
                            }
                          }
                          
                          return timeColumns.length > 0 ? (
                            <div className="space-y-1 mt-2">
                              {timeColumns.map((col) => (
                                <div
                                  key={col.id}
                                  className="flex items-center justify-between px-3 py-2 bg-gray-50 rounded border border-gray-200"
                                >
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs text-gray-500">Time:</span>
                                    <span className="text-sm text-gray-900">{col.name}</span>
                            </div>
                              <button
                                onClick={() => {
                                      // Remove time comparison column
                                      if (col.id === "base-period") {
                                        // Can't remove base period, but can clear it
                                        if (block && onBlockUpdate) {
                                          onBlockUpdate({ ...block, periodKey: undefined } as any);
                                        }
                                      } else if (col.id === "comparison-period" || col.type === "time-variance") {
                                        // Remove comparison period (variance columns will be removed automatically)
                                        if (block && onBlockUpdate) {
                                          onBlockUpdate({ ...block, comparisonPeriodKey: null } as any);
                                        }
                                      }
                                    }}
                                    className="text-red-600 hover:text-red-800 text-sm font-medium"
                                    title="Remove column"
                                  >
                                    ×
                              </button>
                            </div>
                              ))}
                            </div>
                          ) : null;
                        })()}

                        {/* Empty state */}
                        {(() => {
                          const dimensionColumns = getDimensionColumns(tableType);
                          const hasDimensionColumns = dimensionColumns.selectedValues.length > 0;
                          const hasTimeColumns = block && (block.periodKey || block.comparisonPeriodKey);
                          
                          if (!hasDimensionColumns && !hasTimeColumns) {
                            return (
                              <div className="text-sm text-gray-500 py-4 text-center">
                                No columns selected. Click "Configure columns" to add columns.
                              </div>
                            );
                          }
                          return null;
                        })()}
                      </div>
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
  );
}
