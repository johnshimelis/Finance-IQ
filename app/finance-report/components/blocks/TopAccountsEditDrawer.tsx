"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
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
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { useFinanceData } from "../../contexts/FinanceDataContext";
import {
  chartColors,
  getAccountClassificationOptions,
  getFriendlyComparisonOptions,
  formatPeriodDisplay,
  parseComparisonPeriod,
  getAggregatedPeriodKeys,
  convertPeriodToAggregatedFormat,
  getCurrentMonth,
  getCurrentQuarterToDate,
  getCurrentYearToDate,
} from "../../utils/topAccountsUtils";

export type DimensionType =
  | "accounts"
  | "subsidiaries"
  | "locations"
  | "departments"
  | "classes";

export interface TopAccountsEditState {
  periodKey?: string;
  comparisonEnabled?: boolean;
  comparisonPeriodKey?: string | null;
  listMode?: "top" | "bottom"; // Deprecated, for backward compatibility
  dimensionType?: DimensionType;
  // New fields
  chartTitle?: string;
  aggregationMode?: "month" | "quarter" | "year";
  breakdownColor?: string;
  accountClassification?: string;
  classificationColor?: string;
  sortBy?: "value" | "alphabetical";
  displayDirection?: "top" | "bottom";
  maxItems?: number;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  value: TopAccountsEditState;
  onApply: (next: TopAccountsEditState) => void;
  blockType?: "topRevenueAccounts" | "topExpenseAccounts";
}

// Color Picker Component
const ColorPicker = ({
  color,
  onChange,
}: {
  color: string;
  onChange: (color: string) => void;
}) => {
  const [isOpen, setIsOpen] = React.useState(false);

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="w-8 h-8 p-0 border-2"
          style={{ backgroundColor: color }}
          onClick={() => setIsOpen(!isOpen)}
        >
          <span className="sr-only">Pick color</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-3">
        <div className="grid grid-cols-4 gap-2">
          {chartColors.map((colorOption) => (
            <button
              key={colorOption.value}
              className="w-12 h-8 rounded border-2 hover:border-gray-400 transition-colors"
              style={{ backgroundColor: colorOption.color }}
              onClick={() => {
                onChange(colorOption.value);
                setIsOpen(false);
              }}
              title={colorOption.label}
            />
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
};

// Helper function to get dimension label for display
const getDimensionLabel = (dimensionType?: DimensionType): string => {
  switch (dimensionType) {
    case "accounts":
      return "accounts";
    case "subsidiaries":
      return "subsidiaries";
    case "locations":
      return "locations";
    case "departments":
      return "departments";
    case "classes":
      return "classes";
    default:
      return "accounts";
  }
};

export default function TopAccountsEditDrawer({
  isOpen,
  onClose,
  value,
  onApply,
  blockType = "topRevenueAccounts",
}: Props) {
  const { financialData } = useFinanceData();

  // Map old format to new format for backward compatibility
  const normalizedValue = React.useMemo(() => {
    const aggregationMode = value.aggregationMode || "month";

    // Auto-calculate period for quarter/year modes if not set
    let periodKey = value.periodKey;
    if (!periodKey) {
      if (aggregationMode === "quarter") {
        periodKey = getCurrentQuarterToDate();
      } else if (aggregationMode === "year") {
        periodKey = getCurrentYearToDate();
      }
    }

    return {
      ...value,
      periodKey: periodKey || value.periodKey,
      chartTitle: value.chartTitle || "",
      aggregationMode: aggregationMode,
      breakdownColor: value.breakdownColor || chartColors[0].value,
      accountClassification:
        value.accountClassification ||
        (blockType === "topRevenueAccounts" ? "REVENUE" : "OPEX"),
      classificationColor: value.classificationColor || chartColors[0].value,
      sortBy: value.sortBy || "value",
      displayDirection: value.displayDirection || value.listMode || "top",
      maxItems: value.maxItems ?? 10, // Use ?? to preserve null/undefined
    };
  }, [value, blockType]);

  const [state, setState] =
    React.useState<TopAccountsEditState>(normalizedValue);

  // Use ref to track previous normalized value to prevent unnecessary resets
  const prevNormalizedValueRef = React.useRef<string>("");
  const prevIsOpenRef = React.useRef<boolean>(false);

  // Only update state when drawer opens or when value actually changes
  React.useEffect(() => {
    // Serialize normalizedValue for comparison (simple deep comparison)
    const normalizedValueStr = JSON.stringify(normalizedValue);
    const prevNormalizedValueStr = prevNormalizedValueRef.current;

    // If drawer just opened, always sync state
    if (isOpen && !prevIsOpenRef.current) {
      setState(normalizedValue);
      prevNormalizedValueRef.current = normalizedValueStr;
      prevIsOpenRef.current = isOpen;
      return;
    }

    // If drawer closed, reset tracking
    if (!isOpen && prevIsOpenRef.current) {
      prevIsOpenRef.current = false;
      return;
    }

    // If drawer is open and value actually changed (not just object reference), update state
    if (isOpen && normalizedValueStr !== prevNormalizedValueStr) {
      setState(normalizedValue);
      prevNormalizedValueRef.current = normalizedValueStr;
    }

    prevIsOpenRef.current = isOpen;
  }, [isOpen, normalizedValue]);

  // Get base monthly period keys
  const basePeriodKeys = React.useMemo(() => {
    if (!financialData) return [] as string[];
    return Object.keys(financialData)
      .filter((k) => /-\d{4}$/.test(k))
      .sort((a, b) => {
        const toDate = (key: string) => {
          const [m, y] = key.split("-");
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
          return new Date(parseInt(y), months.indexOf(m.toLowerCase()));
        };
        return toDate(a).getTime() - toDate(b).getTime();
      })
      .reverse();
  }, [financialData]);

  // Get aggregated period keys based on current aggregation mode
  const periodKeys = React.useMemo(() => {
    const mode = state.aggregationMode || "month";
    return getAggregatedPeriodKeys(basePeriodKeys, mode);
  }, [basePeriodKeys, state.aggregationMode]);

  const comparisonOptions = React.useMemo(() => {
    return getFriendlyComparisonOptions(
      state.periodKey,
      periodKeys,
      state.aggregationMode || "month"
    );
  }, [state.periodKey, periodKeys, state.aggregationMode]);

  const classificationOptions = React.useMemo(() => {
    return getAccountClassificationOptions(blockType);
  }, [blockType]);

  // Determine the current comparison option value (could be friendly or direct period key)
  const currentComparisonValue = React.useMemo(() => {
    if (!state.comparisonPeriodKey) return "none";
    // Check if it's a friendly option
    const friendlyMatch = comparisonOptions.find(
      (opt) =>
        opt.isFriendly &&
        opt.value !== "none" &&
        opt.value === state.comparisonPeriodKey
    );
    if (friendlyMatch) return friendlyMatch.value;
    // Check if it's a direct period key
    const directMatch = comparisonOptions.find(
      (opt) => !opt.isFriendly && opt.value === state.comparisonPeriodKey
    );
    if (directMatch) return directMatch.value;
    // Default to the period key itself if it exists in periodKeys
    return state.comparisonPeriodKey;
  }, [state.comparisonPeriodKey, comparisonOptions]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-black bg-opacity-25 z-40" onClick={onClose} />
      <div className="w-[400px] bg-card shadow-2xl z-50 flex flex-col border-l border-gray-100">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="text-base font-semibold text-foreground">
            Edit component
          </h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-5">
            {/* Chart title */}
            <div>
              <Label className="mb-1 block">Chart title</Label>
              <Input
                value={state.chartTitle || ""}
                onChange={(e) =>
                  setState((s) => ({ ...s, chartTitle: e.target.value }))
                }
                placeholder="Revenue breakdown"
              />
            </div>

            {/* Show: Month/Quarter/Year */}
            <div>
              <Label className="mb-1 block">Show</Label>
              <ToggleGroup
                type="single"
                value={state.aggregationMode || "month"}
                onValueChange={(v) => {
                  if (v) {
                    const newMode = v as "month" | "quarter" | "year";
                    let newPeriod: string;

                    // Auto-calculate base period for quarter/year modes
                    if (newMode === "quarter") {
                      // Current quarter to date (default, uneditable)
                      const currentQuarter = getCurrentQuarterToDate();
                      const availablePeriods = getAggregatedPeriodKeys(
                        basePeriodKeys,
                        newMode
                      );
                      newPeriod = availablePeriods.includes(currentQuarter)
                        ? currentQuarter
                        : availablePeriods[0] || currentQuarter;
                    } else if (newMode === "year") {
                      // Current year to date (default, uneditable)
                      const currentYear = getCurrentYearToDate();
                      const availablePeriods = getAggregatedPeriodKeys(
                        basePeriodKeys,
                        newMode
                      );
                      newPeriod = availablePeriods.includes(currentYear)
                        ? currentYear
                        : availablePeriods[0] || currentYear;
                    } else {
                      // Month mode: allow selection
                      const currentPeriod =
                        state.periodKey || basePeriodKeys[0];
                      const convertedPeriod = convertPeriodToAggregatedFormat(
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
                          : availablePeriods[0];
                    }

                    setState((s) => ({
                      ...s,
                      aggregationMode: newMode,
                      periodKey: newPeriod,
                    }));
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
              <div className="mt-2">
                <Label className="mb-1 block text-sm">Period</Label>
                {state.aggregationMode === "quarter" ||
                state.aggregationMode === "year" ? (
                  // Read-only display for quarter/year modes
                  <div className="flex h-10 w-full items-center rounded-md border border-input bg-muted px-3 py-2 text-sm text-muted-foreground">
                    {formatPeriodDisplay(state.periodKey || periodKeys[0]) ||
                      state.periodKey ||
                      periodKeys[0] ||
                      "Current period"}
                  </div>
                ) : (
                  // Editable dropdown for month mode
                  <Select
                    value={state.periodKey || periodKeys[0]}
                    onValueChange={(v) =>
                      setState((s) => ({ ...s, periodKey: v }))
                    }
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
            </div>

            {/* Breakdown by */}
            <div>
              <Label className="mb-1 block">Breakdown by</Label>
              <div className="flex items-center gap-2">
                <Select
                  value={state.dimensionType || "accounts"}
                  onValueChange={(v) =>
                    setState((s) => ({
                      ...s,
                      dimensionType: v as DimensionType,
                    }))
                  }
                  className="flex-1"
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select dimension" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="accounts">Accounts</SelectItem>
                    <SelectItem value="subsidiaries">Subsidiary</SelectItem>
                    <SelectItem value="locations">Location</SelectItem>
                    <SelectItem value="departments">Department</SelectItem>
                    <SelectItem value="classes">Class</SelectItem>
                  </SelectContent>
                </Select>
                <ColorPicker
                  color={state.breakdownColor || chartColors[0].value}
                  onChange={(color) =>
                    setState((s) => ({ ...s, breakdownColor: color }))
                  }
                />
              </div>
            </div>

            {/* For the account classification */}
            <div>
              <Label className="mb-1 block">
                For the account classification
              </Label>
              <Select
                value={
                  state.accountClassification ||
                  (blockType === "topRevenueAccounts" ? "REVENUE" : "OPEX")
                }
                onValueChange={(v) =>
                  setState((s) => ({ ...s, accountClassification: v }))
                }
                disabled={state.dimensionType !== "accounts"}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select classification" />
                </SelectTrigger>
                <SelectContent>
                  {classificationOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Compare with */}
            <div>
              <Label className="mb-1 block">Compare with</Label>
              <Select
                value={currentComparisonValue}
                onValueChange={(v) => {
                  setState((s) => ({
                    ...s,
                    comparisonPeriodKey: v === "none" ? null : v,
                    comparisonEnabled: v !== "none",
                  }));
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

            {/* Sort by */}
            <div>
              <Label className="mb-1 block">Sort by</Label>
              <ToggleGroup
                type="single"
                value={state.sortBy || "value"}
                onValueChange={(v) => {
                  if (v)
                    setState((s) => ({
                      ...s,
                      sortBy: v as "value" | "alphabetical",
                    }));
                }}
                className="grid grid-cols-2 gap-2"
              >
                <ToggleGroupItem
                  value="value"
                  aria-label="Result"
                  className="flex-1"
                >
                  Result
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="alphabetical"
                  aria-label="A to Z"
                  className="flex-1"
                >
                  A to Z
                </ToggleGroupItem>
              </ToggleGroup>
            </div>

            {/* Display */}
            <div>
              <Label className="mb-1 block">Display</Label>
              <div className="flex items-center gap-2">
                <Select
                  value={
                    state.maxItems === null || state.maxItems === undefined
                      ? "all"
                      : state.displayDirection || "top"
                  }
                  onValueChange={(v) => {
                    if (v === "all") {
                      setState((s) => ({
                        ...s,
                        maxItems: null,
                        displayDirection: s.displayDirection || "top",
                      }));
                    } else {
                      setState((s) => ({
                        ...s,
                        displayDirection: v as "top" | "bottom",
                        maxItems: s.maxItems ?? 10,
                      }));
                    }
                  }}
                  className="w-24"
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="top">Top</SelectItem>
                    <SelectItem value="bottom">Bottom</SelectItem>
                    <SelectItem value="all">All</SelectItem>
                  </SelectContent>
                </Select>
                {state.maxItems !== null && state.maxItems !== undefined && (
                  <>
                    <Input
                      type="number"
                      value={state.maxItems}
                      onChange={(e) => {
                        const val = Math.max(
                          1,
                          Math.min(100, parseInt(e.target.value) || 10)
                        );
                        setState((s) => ({ ...s, maxItems: val }));
                      }}
                      min={1}
                      max={100}
                      className="w-20"
                    />
                    <span className="text-sm text-muted-foreground">
                      {getDimensionLabel(state.dimensionType)}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-100 p-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              // Parse friendly comparison options to actual period keys before saving
              const finalState = {
                ...state,
                comparisonPeriodKey: state.comparisonPeriodKey
                  ? parseComparisonPeriod(
                      state.comparisonPeriodKey,
                      state.periodKey,
                      periodKeys,
                      state.aggregationMode || "month"
                    ) || state.comparisonPeriodKey
                  : null,
              };
              onApply(finalState);
              onClose();
            }}
          >
            Save
          </Button>
        </div>
      </div>
    </div>
  );
}
