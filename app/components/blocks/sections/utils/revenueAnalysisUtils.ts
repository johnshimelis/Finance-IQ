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
  percent?: number;
}

export interface RevenueMixItemWithBudget {
  name: string;
  actual: number;
  budget: number;
  actualPercent: number;
  budgetPercent: number;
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
 * Mirror of processRevenueMix but constrained to expense-side accounts.
 * Groups by account_name (or selected dimension when grouping "all"),
 * aggregates absolute balances, sorts desc, and returns top N.
 */
export function processExpenseMix(
  rawData: {
    financialData?: IncomeEntry[];
    periodData?: Record<string, IncomeEntry[]>;
    currentPeriod?: string;
  },
  maxItems: number | undefined = 10,
  dimensionType?: DimensionType | null,
  dimensionValue?: string | null
): RevenueMixItem[] {
  if (!rawData.financialData && !rawData.periodData) return [];

  const currentData =
    rawData.periodData?.[rawData.currentPeriod || ""] ||
    rawData.financialData ||
    [];

  // Start from all income entries, then filter to expense-side accounts by account_type
  let incomeEntries = getAllIncomeEntries(currentData).filter((e) =>
    (e.account_type || "").toLowerCase().includes("expense")
  );

  if (dimensionType && dimensionValue) {
    const filterField = dimensionFieldMapping[
      dimensionType
    ] as keyof IncomeEntry;
    incomeEntries = incomeEntries.filter((entry) => {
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

  const groupByField: keyof IncomeEntry =
    dimensionType && dimensionValue
      ? "account_name"
      : dimensionType
      ? (dimensionFieldMapping[dimensionType] as keyof IncomeEntry)
      : "account_name";

  const totals = new Map<
    string,
    { value: number; accountName: string; accountType: string }
  >();
  for (const entry of incomeEntries) {
    let key =
      (entry[groupByField] as string | undefined) ||
      entry.account_name ||
      entry.name ||
      "Unknown";
    if (!key && groupByField !== "account_name") continue;
    const balance = parseFloat(entry.balance?.toString() || "0");
    const acc = totals.get(key) || {
      value: 0,
      accountName: key,
      accountType: entry.account_type || "",
    };
    acc.value += balance;
    totals.set(key, acc);
  }

  const items: RevenueMixItem[] = Array.from(totals.values())
    .map((d) => ({
      name: d.accountName,
      value: Math.abs(d.value),
      isNegative: d.value < 0,
      accountType: d.accountType,
      accountName: d.accountName,
    }))
    .sort((a, b) => b.value - a.value);

  return maxItems !== undefined ? items.slice(0, maxItems) : items;
}

/**
 * Get last N period keys from periodData sorted by date ascending
 */
function getLastNPeriodKeys(
  periodData: Record<string, IncomeEntry[]>,
  n: number
): string[] {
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

  const periods = Object.keys(periodData)
    .filter((key) => {
      const parts = key.split("-");
      return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
    })
    .map((key) => {
      const [month, year] = key.split("-");
      const monthIndex = monthNames.indexOf(month.toLowerCase());
      return {
        key,
        monthIndex,
        date: new Date(parseInt(year), monthIndex >= 0 ? monthIndex : 0),
      };
    })
    .filter((p) => p.monthIndex !== -1)
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  return periods.slice(-n).map((p) => p.key);
}

/**
 * Aggregate revenue mix across the last N months and include percentage.
 * When grouping by a dimension type (All selected), include zero-valued entries for
 * all availableValues provided (from tables_data).
 * When filtering to a specific dimensionValue, group by account_name.
 */
export function processRevenueMixAcrossPeriods(
  rawData: {
    financialData?: IncomeEntry[];
    periodData?: Record<string, IncomeEntry[]>;
    currentPeriod?: string;
  },
  monthsToShow: number = 6,
  dimensionType?: DimensionType | null,
  dimensionValue?: string | null,
  availableValues: string[] = [],
  topN: number = 10
): RevenueMixItem[] {
  if (!rawData.periodData && !rawData.financialData) {
    return [];
  }

  // Determine periods to include
  const periodKeys = rawData.periodData
    ? getLastNPeriodKeys(rawData.periodData, monthsToShow)
    : [];

  // Determine grouping
  const groupingByDimension = Boolean(dimensionType) && !dimensionValue; // All values of a dimension
  const groupByField: keyof IncomeEntry = groupingByDimension
    ? (dimensionFieldMapping[
        dimensionType as DimensionType
      ] as unknown as keyof IncomeEntry)
    : ("account_name" as keyof IncomeEntry);

  // Initialize map; include zeros for available values when grouping by dimension
  const totals = new Map<string, number>();
  if (groupingByDimension) {
    for (const val of availableValues) {
      totals.set(val, 0);
    }
  }

  // Helper to test special "-No [Dimension]-" filter values
  const isNoSpecial = (val: string | null | undefined) =>
    val === "-No Class-" ||
    val === "-No Department-" ||
    val === "-No Location-";

  // Iterate over selected periods
  for (const key of periodKeys) {
    let entries = (rawData.periodData?.[key] || []) as IncomeEntry[];

    // Apply filter when a specific dimension value is selected
    if (dimensionType && dimensionValue) {
      const filterField = dimensionFieldMapping[
        dimensionType
      ] as keyof IncomeEntry;
      entries = entries.filter((entry) => {
        const entryValue = entry[filterField] as string | undefined;
        if (isNoSpecial(dimensionValue)) {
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

    // Accumulate by groupByField
    for (const entry of getAllIncomeEntries(entries)) {
      let keyName =
        (entry[groupByField] as string | undefined) ||
        entry.account_name ||
        entry.name ||
        "Unknown";

      // If grouping by dimension and value is missing for dimension fields, map to special labels if provided in availableValues
      if (groupingByDimension && !entry[groupByField]) {
        // Try to map to a special "-No X-" if it exists in availableValues; otherwise keep "Unknown"
        if (
          dimensionType === "classes" &&
          availableValues.includes("-No Class-")
        ) {
          keyName = "-No Class-";
        } else if (
          dimensionType === "departments" &&
          availableValues.includes("-No Department-")
        ) {
          keyName = "-No Department-";
        } else if (
          dimensionType === "locations" &&
          availableValues.includes("-No Location-")
        ) {
          keyName = "-No Location-";
        }
      }

      const amount = Math.abs(parseFloat(entry.balance?.toString() || "0"));
      totals.set(keyName, (totals.get(keyName) || 0) + amount);
    }
  }

  // Compute overall total for percentages
  const overallTotal = Array.from(totals.values()).reduce((s, v) => s + v, 0);

  // Build items including zeros (if no totals entry exists after accumulation and groupingByDimension)
  let items: RevenueMixItem[] = [];
  if (groupingByDimension) {
    const names = new Set<string>([...availableValues, ...totals.keys()]);
    items = Array.from(names).map((name) => {
      const value = Math.abs(totals.get(name) || 0);
      const percent = overallTotal > 0 ? (value / overallTotal) * 100 : 0;
      return { name, value, percent, isNegative: false, accountName: name };
    });
  } else {
    items = Array.from(totals.entries()).map(([name, value]) => {
      const v = Math.abs(value);
      const percent = overallTotal > 0 ? (v / overallTotal) * 100 : 0;
      return { name, value: v, percent, isNegative: false, accountName: name };
    });
  }

  // Sort by value desc and take Top N
  items.sort((a, b) => b.value - a.value);
  return items.slice(0, topN);
}

/**
 * Aggregate revenue mix across last N months computing both actual and budget.
 * Budget for period i is approximated as previous period's group total * 1.1.
 */
export function processRevenueMixAcrossPeriodsWithBudget(
  rawData: {
    financialData?: IncomeEntry[];
    periodData?: Record<string, IncomeEntry[]>;
    currentPeriod?: string;
  },
  monthsToShow: number = 6,
  dimensionType?: DimensionType | null,
  dimensionValue?: string | null,
  availableValues: string[] = [],
  topN: number = 10,
  rankingMode: "revenue" | "budget" | "both" = "revenue"
): RevenueMixItemWithBudget[] {
  if (!rawData.periodData && !rawData.financialData) {
    return [];
  }

  const periodKeys = rawData.periodData
    ? getLastNPeriodKeys(rawData.periodData, monthsToShow)
    : [];

  const groupingByDimension = Boolean(dimensionType) && !dimensionValue;
  const groupByField: keyof IncomeEntry = groupingByDimension
    ? (dimensionFieldMapping[
        dimensionType as DimensionType
      ] as unknown as keyof IncomeEntry)
    : ("account_name" as keyof IncomeEntry);

  const actualTotals = new Map<string, number>();
  const budgetTotals = new Map<string, number>();

  // Initialize zeros for dimension values
  if (groupingByDimension) {
    for (const v of availableValues) {
      actualTotals.set(v, 0);
      budgetTotals.set(v, 0);
    }
  }

  const isNoSpecial = (val: string | null | undefined) =>
    val === "-No Class-" ||
    val === "-No Department-" ||
    val === "-No Location-";

  // Keep track of previous period group totals to build budget
  let prevGroupTotals = new Map<string, number>();

  periodKeys.forEach((key, idx) => {
    let entries = (rawData.periodData?.[key] || []) as IncomeEntry[];

    if (dimensionType && dimensionValue) {
      const filterField = dimensionFieldMapping[
        dimensionType
      ] as keyof IncomeEntry;
      entries = entries.filter((entry) => {
        const entryValue = entry[filterField] as string | undefined;
        if (isNoSpecial(dimensionValue)) {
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

    // Compute this period's group totals (actual)
    const thisGroupTotals = new Map<string, number>();
    for (const entry of getAllIncomeEntries(entries)) {
      let keyName =
        (entry[groupByField] as string | undefined) ||
        entry.account_name ||
        entry.name ||
        "Unknown";

      if (groupingByDimension && !entry[groupByField]) {
        if (
          dimensionType === "classes" &&
          availableValues.includes("-No Class-")
        ) {
          keyName = "-No Class-";
        } else if (
          dimensionType === "departments" &&
          availableValues.includes("-No Department-")
        ) {
          keyName = "-No Department-";
        } else if (
          dimensionType === "locations" &&
          availableValues.includes("-No Location-")
        ) {
          keyName = "-No Location-";
        }
      }

      const amount = Math.abs(parseFloat(entry.balance?.toString() || "0"));
      thisGroupTotals.set(
        keyName,
        (thisGroupTotals.get(keyName) || 0) + amount
      );
    }

    // Apply to cumulative actual totals (include zeros for missing keys when groupingByDimension)
    const names = new Set<string>([
      ...thisGroupTotals.keys(),
      ...(groupingByDimension ? availableValues : []),
    ]);
    names.forEach((name) => {
      actualTotals.set(
        name,
        (actualTotals.get(name) || 0) + (thisGroupTotals.get(name) || 0)
      );
    });

    // Build budget using previous period totals * 1.1
    if (idx > 0) {
      const allNames = new Set<string>([
        ...prevGroupTotals.keys(),
        ...thisGroupTotals.keys(),
        ...(groupingByDimension ? availableValues : []),
      ]);
      allNames.forEach((name) => {
        const prevVal = prevGroupTotals.get(name) || 0;
        const budgetAdd = prevVal * 1.1;
        budgetTotals.set(name, (budgetTotals.get(name) || 0) + budgetAdd);
      });
    } else {
      // first period, no prior budget contribution
      if (groupingByDimension) {
        for (const name of availableValues) {
          budgetTotals.set(name, (budgetTotals.get(name) || 0) + 0);
        }
      }
    }

    // Set prev for next iteration
    prevGroupTotals = thisGroupTotals;
  });

  const overallActual = Array.from(actualTotals.values()).reduce(
    (s, v) => s + v,
    0
  );
  const overallBudget = Array.from(budgetTotals.values()).reduce(
    (s, v) => s + v,
    0
  );

  let items: RevenueMixItemWithBudget[] = [];
  const namesAll = new Set<string>([
    ...actualTotals.keys(),
    ...budgetTotals.keys(),
    ...(groupingByDimension ? availableValues : []),
  ]);
  namesAll.forEach((name) => {
    const actual = Math.abs(actualTotals.get(name) || 0);
    const budget = Math.abs(budgetTotals.get(name) || 0);
    const actualPercent =
      overallActual > 0 ? (actual / overallActual) * 100 : 0;
    const budgetPercent =
      overallBudget > 0 ? (budget / overallBudget) * 100 : 0;
    items.push({ name, actual, budget, actualPercent, budgetPercent });
  });

  // Ranking
  items.sort((a, b) => {
    const aRank =
      rankingMode === "revenue"
        ? a.actual
        : rankingMode === "budget"
        ? a.budget
        : (a.actual + a.budget) / 2;
    const bRank =
      rankingMode === "revenue"
        ? b.actual
        : rankingMode === "budget"
        ? b.budget
        : (b.actual + b.budget) / 2;
    return bRank - aRank;
  });

  return items.slice(0, topN);
}

/**
 * Compute YTD totals (calendar year) for Actual, Budget (heuristic), and Last Year Actual.
 * Respects optional dimension filter (dimensionType + dimensionValue).
 */
export function computeYTDTotals(
  rawData: {
    periodData?: Record<string, IncomeEntry[]>;
  },
  dimensionType?: DimensionType | null,
  dimensionValue?: string | null
): {
  ytdActual: number;
  ytdBudget: number;
  ytdLastYear: number;
  currentYear: number;
} {
  if (!rawData.periodData) {
    return {
      ytdActual: 0,
      ytdBudget: 0,
      ytdLastYear: 0,
      currentYear: new Date().getFullYear(),
    };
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

  // Build sorted periods with year/month
  const periods = Object.keys(rawData.periodData)
    .filter((key) => {
      const parts = key.split("-");
      return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
    })
    .map((key) => {
      const [month, yearStr] = key.split("-");
      const year = parseInt(yearStr);
      const monthIndex = monthNames.indexOf(month.toLowerCase());
      return {
        key,
        year,
        monthIndex,
        date: new Date(year, monthIndex >= 0 ? monthIndex : 0),
      };
    })
    .filter((p) => p.monthIndex !== -1 && !isNaN(p.year))
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  if (periods.length === 0) {
    return {
      ytdActual: 0,
      ytdBudget: 0,
      ytdLastYear: 0,
      currentYear: new Date().getFullYear(),
    };
  }

  const latest = periods[periods.length - 1];
  const currentYear = latest.year;
  const latestMonthIndex = latest.monthIndex;
  const lastYear = currentYear - 1;

  // Helper to filter dimension value
  const isNoSpecial = (val: string | null | undefined) =>
    val === "-No Class-" ||
    val === "-No Department-" ||
    val === "-No Location-";

  const applyDimensionFilter = (entries: IncomeEntry[]): IncomeEntry[] => {
    if (!dimensionType || !dimensionValue) return entries;
    const filterField = dimensionFieldMapping[
      dimensionType
    ] as keyof IncomeEntry;
    return entries.filter((e) => {
      const v = e[filterField] as string | undefined;
      if (isNoSpecial(dimensionValue)) {
        return v === null || v === undefined || v === "" || !(filterField in e);
      }
      return v === dimensionValue;
    });
  };

  // Compute YTD Actual (current year Jan..latest month)
  let ytdActual = 0;
  let ytdBudget = 0;
  let ytdLastYear = 0;

  // For budget heuristic we need previous period totals as we iterate
  let prevTotalForBudget: number | undefined = undefined;

  periods.forEach((p) => {
    const entries = applyDimensionFilter(rawData.periodData![p.key] || []);
    const incomeEntries = getAllIncomeEntries(entries);
    const actual = Math.abs(calculateTotalIncomeBalance(incomeEntries));

    if (p.year === currentYear && p.monthIndex <= latestMonthIndex) {
      ytdActual += actual;
      const budgetToAdd =
        prevTotalForBudget !== undefined ? prevTotalForBudget * 1.1 : 0;
      ytdBudget += budgetToAdd;
    }
    if (p.year === lastYear && p.monthIndex <= latestMonthIndex) {
      ytdLastYear += actual;
    }

    // Update previous period total for heuristic (independent of year window)
    prevTotalForBudget = actual;
  });

  return { ytdActual, ytdBudget, ytdLastYear, currentYear };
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
