import {
  calculateTotalIncomeBalance,
  getAllIncomeEntries,
} from "@/app/dashboard/utils/cashFlowUtils";
import { formatCurrency } from "@/lib/utils";

export interface KPIConfig {
  label: string;
  value: number | string;
  format?: "currency" | "percentage" | "number";
}

export interface ChartDataPoint {
  month: string;
  revenue: number;
  budget?: number;
  date?: string; // Full date key like "february-2025"
}

export interface RevenueMixItem {
  name: string;
  value: number;
  isNegative?: boolean;
  accountType?: string;
  accountName?: string;
}

interface IncomeEntry {
  balance: string | number;
  date?: string;
  account_type?: string;
  account_name?: string;
  name?: string;
  statement?: string;
  [key: string]: any;
}

/**
 * Process raw financial data to calculate KPIs
 */
export function processKPIData(rawData: {
  financialData?: IncomeEntry[];
  periodData?: Record<string, IncomeEntry[]>;
  currentPeriod?: string;
  previousPeriod?: string;
}): KPIConfig[] {
  const kpis: KPIConfig[] = [];

  if (!rawData.financialData && !rawData.periodData) {
    return kpis;
  }

  // Get current period data
  const currentData =
    rawData.periodData?.[rawData.currentPeriod || ""] ||
    rawData.financialData ||
    [];
  const previousData = rawData.periodData?.[rawData.previousPeriod || ""] || [];

  // Calculate total revenue
  const totalRevenue = Math.abs(calculateTotalIncomeBalance(currentData));
  kpis.push({
    label: "TOTAL REVENUE",
    value: totalRevenue,
    format: "currency",
  });

  // Calculate target (could be from budget data or previous period * 1.1)
  // For now, use previous period as target if available
  if (previousData.length > 0) {
    const prevRevenue = Math.abs(calculateTotalIncomeBalance(previousData));
    const target = prevRevenue * 1.234; // Example: 23.4% increase target
    kpis.push({
      label: "TARGET",
      value: target,
      format: "currency",
    });
  }

  // Last month revenue
  if (previousData.length > 0) {
    const lastMonthRevenue = Math.abs(
      calculateTotalIncomeBalance(previousData)
    );
    kpis.push({
      label: "LAST MONTH",
      value: lastMonthRevenue,
      format: "currency",
    });
  }

  return kpis;
}

/**
 * Format value based on format type
 */
export function formatValue(
  value: number | string,
  format?: "currency" | "percentage" | "number"
): string {
  if (typeof value === "string") return value;

  switch (format) {
    case "currency":
      return formatCurrency(value);
    case "percentage":
      return `${value.toFixed(1)}%`;
    case "number":
      return value.toLocaleString();
    default:
      return value.toString();
  }
}

/**
 * Process raw financial data into chart format (last 6 months vs budget)
 * Can optionally filter by dimension type and value
 */
export function processChartData(
  rawData: {
    periodData?: Record<string, IncomeEntry[]>;
    currentPeriod?: string;
  },
  monthsToShow: number = 6,
  dimensionType?: DimensionType | null,
  dimensionValue?: string | null
): ChartDataPoint[] {
  if (!rawData.periodData) {
    return [];
  }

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

  // Get all periods sorted by date
  const periods = Object.keys(rawData.periodData)
    .filter((key) => {
      const parts = key.split("-");
      return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
    })
    .map((key) => {
      const [month, year] = key.split("-");
      const monthIndex = monthNames.indexOf(month.toLowerCase());
      return {
        key,
        month: month.toLowerCase(),
        year: parseInt(year),
        monthIndex,
        date: new Date(parseInt(year), monthIndex),
      };
    })
    .filter((item) => item.monthIndex !== -1 && !isNaN(item.year))
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  // Get last N months
  const lastPeriods = periods.slice(-monthsToShow);

  // Process each period into chart data
  const chartData: ChartDataPoint[] = lastPeriods.map(
    ({ key, month, year, monthIndex }) => {
      let periodData = rawData.periodData![key] || [];

      // Filter by dimension if specified
      if (dimensionType && dimensionValue) {
        const filterField = dimensionFieldMapping[
          dimensionType
        ] as keyof IncomeEntry;
        periodData = periodData.filter((entry) => {
          const entryValue = entry[filterField] as string | undefined;

          // Handle "-No [Dimension]-" special values
          if (
            dimensionValue === "-No Class-" ||
            dimensionValue === "-No Department-" ||
            dimensionValue === "-No Location-"
          ) {
            return (
              entryValue === null ||
              entryValue === undefined ||
              entryValue === "" ||
              !(filterField in entry)
            );
          }

          return entryValue === dimensionValue;
        });
      }

      // Get all income entries for this period (after filtering)
      const incomeEntries = getAllIncomeEntries(periodData);
      const revenue = Math.abs(calculateTotalIncomeBalance(incomeEntries));

      // Budget calculation - for now, use 110% of previous period as budget
      // In a real implementation, this would come from budget data
      const prevPeriodIndex = periods.findIndex((p) => p.key === key) - 1;
      let budget: number | undefined;
      if (prevPeriodIndex >= 0) {
        const prevPeriodKey = periods[prevPeriodIndex].key;
        let prevPeriodData = rawData.periodData![prevPeriodKey] || [];

        // Apply same dimension filter to previous period
        if (dimensionType && dimensionValue) {
          const filterField = dimensionFieldMapping[
            dimensionType
          ] as keyof IncomeEntry;
          prevPeriodData = prevPeriodData.filter((entry) => {
            const entryValue = entry[filterField] as string | undefined;

            if (
              dimensionValue === "-No Class-" ||
              dimensionValue === "-No Department-" ||
              dimensionValue === "-No Location-"
            ) {
              return (
                entryValue === null ||
                entryValue === undefined ||
                entryValue === "" ||
                !(filterField in entry)
              );
            }

            return entryValue === dimensionValue;
          });
        }

        const prevIncomeEntries = getAllIncomeEntries(prevPeriodData);
        const prevRevenue = Math.abs(
          calculateTotalIncomeBalance(prevIncomeEntries)
        );
        budget = prevRevenue * 1.1; // 10% increase target
      }

      // Format month display (e.g., "Feb 25")
      const monthAbbr =
        monthNames[monthIndex].charAt(0).toUpperCase() +
        monthNames[monthIndex].slice(1, 3);
      const yearShort = year.toString().slice(-2);

      return {
        month: `${monthAbbr} ${yearShort}`,
        revenue,
        budget,
        date: key,
      };
    }
  );

  return chartData;
}

export type DimensionType =
  | "accounts"
  | "classes"
  | "departments"
  | "locations"
  | "subsidiaries";

/**
 * Get field name mapping for dimensions
 */
const dimensionFieldMapping: Record<DimensionType, string> = {
  accounts: "account_name",
  classes: "class_name",
  departments: "department_name",
  locations: "location_name",
  subsidiaries: "subsidiary_name",
};

/**
 * Get all available values for a specific dimension from financial data
 */
export function getAvailableDimensionValues(
  rawData: {
    financialData?: IncomeEntry[];
    periodData?: Record<string, IncomeEntry[]>;
    currentPeriod?: string;
  },
  dimensionType: DimensionType
): string[] {
  if (!rawData.financialData && !rawData.periodData) {
    return [];
  }

  // Get current period data
  const currentData =
    rawData.periodData?.[rawData.currentPeriod || ""] ||
    rawData.financialData ||
    [];

  // Get all income entries
  const incomeEntries = getAllIncomeEntries(currentData);

  // Get field name for this dimension
  const fieldName = dimensionFieldMapping[dimensionType] as keyof IncomeEntry;

  // Extract unique values
  const valueSet = new Set<string>();
  incomeEntries.forEach((entry) => {
    const value = entry[fieldName] as string | undefined;
    if (value) {
      valueSet.add(value);
    }
  });

  const values = Array.from(valueSet).sort();

  // Add "-No [Dimension]-" option for eligible dimensions
  if (dimensionType === "classes") {
    values.unshift("-No Class-");
  } else if (dimensionType === "departments") {
    values.unshift("-No Department-");
  } else if (dimensionType === "locations") {
    values.unshift("-No Location-");
  }

  return values;
}

/**
 * Get all available account names from financial data (legacy support)
 */
export function getAvailableAccounts(rawData: {
  financialData?: IncomeEntry[];
  periodData?: Record<string, IncomeEntry[]>;
  currentPeriod?: string;
}): string[] {
  return getAvailableDimensionValues(rawData, "accounts");
}

/**
 * Process raw financial data to extract revenue mix
 * Can filter by dimension type and value, then group by the opposite
 */
export function processRevenueMix(
  rawData: {
    financialData?: IncomeEntry[];
    periodData?: Record<string, IncomeEntry[]>;
    currentPeriod?: string;
  },
  maxItems: number | undefined = 10,
  dimensionType?: DimensionType | null,
  dimensionValue?: string | null
): RevenueMixItem[] {
  if (!rawData.financialData && !rawData.periodData) {
    return [];
  }

  // Get current period data
  const currentData =
    rawData.periodData?.[rawData.currentPeriod || ""] ||
    rawData.financialData ||
    [];

  // Get all income entries
  let incomeEntries = getAllIncomeEntries(currentData);

  // Filter by dimension value if specified
  if (dimensionType && dimensionValue) {
    const filterField = dimensionFieldMapping[
      dimensionType
    ] as keyof IncomeEntry;
    incomeEntries = incomeEntries.filter((entry) => {
      const entryValue = entry[filterField] as string | undefined;

      // Handle "-No [Dimension]-" special values
      if (
        dimensionValue === "-No Class-" ||
        dimensionValue === "-No Department-" ||
        dimensionValue === "-No Location-"
      ) {
        return (
          entryValue === null ||
          entryValue === undefined ||
          entryValue === "" ||
          !(filterField in entry)
        );
      }

      return entryValue === dimensionValue;
    });
  }

  // Determine what to group by
  // If a specific dimension value is selected, filter by that value and group by account_name
  // If dimension type is selected but "all" is selected, group by that dimension type to show all dimension values
  // Otherwise, group by account_name (default)
  const groupByField: keyof IncomeEntry =
    dimensionType && dimensionValue
      ? "account_name" // When filtering by a specific value, show accounts for that value
      : dimensionType
      ? (dimensionFieldMapping[dimensionType] as keyof IncomeEntry) // When "all" is selected, show all values of that dimension type
      : "account_name"; // Default: show accounts

  const accountMap = new Map<
    string,
    { value: number; accountType: string; accountName: string }
  >();

  incomeEntries.forEach((entry) => {
    // Get the value to group by from the selected field
    let groupValue = entry[groupByField] as string | undefined;

    // If grouping by a dimension field and value is null/empty, skip or handle appropriately
    if (!groupValue && groupByField !== "account_name") {
      // For dimension fields, skip entries without values (or could use "Unknown")
      // depending on requirements - for now, skip them to avoid cluttering
      return;
    }

    // Fallback to account_name or name if groupByField value is missing
    if (!groupValue) {
      groupValue = entry.account_name || entry.name || "Unknown";
    }

    const balance = parseFloat(entry.balance?.toString() || "0");
    const accountType = entry.account_type || "";

    if (accountMap.has(groupValue)) {
      const existing = accountMap.get(groupValue)!;
      existing.value += balance;
    } else {
      accountMap.set(groupValue, {
        value: balance,
        accountType,
        accountName: groupValue,
      });
    }
  });

  // Convert to array and sort by absolute value
  const items: RevenueMixItem[] = Array.from(accountMap.entries())
    .map(([name, data]) => ({
      name: data.accountName,
      value: Math.abs(data.value),
      isNegative: data.value < 0,
      accountType: data.accountType,
      accountName: data.accountName,
    }))
    .sort((a, b) => b.value - a.value); // Sort descending

  // Apply maxItems limit only if specified
  if (maxItems !== undefined) {
    return items.slice(0, maxItems);
  }

  return items;
}

/**
 * Format currency with proper negative handling
 */
export function formatCurrencyValue(
  value: number,
  isNegative?: boolean
): string {
  const absValue = Math.abs(value);
  const formatted = formatCurrency(absValue);

  if (isNegative || value < 0) {
    return `(${formatted})`;
  }

  return formatted;
}
