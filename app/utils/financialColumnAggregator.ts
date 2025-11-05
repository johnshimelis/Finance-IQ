/**
 * Utility functions for aggregating financial data by dimensions
 * Used to calculate amounts for dynamic dimension columns
 */

export interface FinancialDataItem {
  account_name?: string;
  account_id?: string;
  account?: string;
  class_name?: string;
  class?: string;
  department_name?: string;
  department?: string;
  location_name?: string;
  location?: string;
  subsidiary_name?: string;
  subsidiary?: string;
  balance?: number;
  amount?: number;
  signedValue?: number; // For classified data with sign conversion applied
  [key: string]: any;
}

export interface DimensionColumnConfig {
  dimensionType:
    | "accounts"
    | "classes"
    | "departments"
    | "locations"
    | "subsidiaries"
    | null;
  selectedValues: {
    id: string;
    name: string;
  }[];
}

/**
 * Get the field name for a dimension type in the financial data
 */
export function getDimensionFieldName(dimensionType: string): string {
  const fieldMapping: Record<string, string> = {
    accounts: "account_name",
    classes: "class_name",
    departments: "department_name",
    locations: "location_name",
    subsidiaries: "subsidiary_name",
  };

  return fieldMapping[dimensionType] || dimensionType;
}

/**
 * Get the dimension value from a financial data item
 */
export function getDimensionValue(
  item: FinancialDataItem,
  dimensionType: string
): string | null {
  const fieldName = getDimensionFieldName(dimensionType);
  return item[fieldName] || null;
}

/**
 * Check if a financial data item matches a specific dimension value
 */
export function matchesDimensionValue(
  item: FinancialDataItem,
  dimensionType: string,
  dimensionValue: string
): boolean {
  const itemValue = getDimensionValue(item, dimensionType);
  return itemValue === dimensionValue || itemValue === dimensionValue;
}

/**
 * Normalize a string for comparison (trim, lowercase, remove extra spaces)
 */
function normalizeString(str: string | null | undefined): string {
  if (!str) return "";
  return str.toString().trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Check if two strings match (exact or normalized)
 */
function stringsMatch(
  str1: string | null | undefined,
  str2: string | null | undefined
): boolean {
  if (!str1 || !str2) return false;
  // Try exact match first
  if (str1 === str2) return true;
  // Try normalized match
  return normalizeString(str1) === normalizeString(str2);
}

/**
 * Aggregate data by dimension for a specific account
 * Returns the total amount for the given account and dimension value
 * Now works with classified data that has sign conversion already applied
 * Supports case-insensitive matching and optional accountId parameter
 */
export function aggregateDataByDimension(
  data: FinancialDataItem[],
  dimensionType:
    | "accounts"
    | "classes"
    | "departments"
    | "locations"
    | "subsidiaries",
  dimensionValue: string,
  accountName: string,
  accountId?: string | null
): number {
  // Check if this is a "-No [Dimension]-" special value
  const isNoDimensionValue =
    dimensionValue === "-No Class-" ||
    dimensionValue === "-No Department-" ||
    dimensionValue === "-No Location-";

  let matchAttempts = 0;
  let matchSuccesses = 0;

  const filteredItems = data.filter((item) => {
    matchAttempts++;

    // First, match the account (this is the row we're calculating for)
    // Priority: 1) accountId (if provided), 2) exact name match, 3) normalized name match, 4) partial match
    let accountMatch = false;

    // Try accountId match first if provided
    if (accountId) {
      accountMatch =
        item.account_id?.toString() === accountId.toString() ||
        item.id?.toString() === accountId.toString();
    }

    // If no accountId match, try name matching (exact, normalized, partial)
    if (!accountMatch) {
      accountMatch =
        stringsMatch(item.account_name, accountName) ||
        stringsMatch(item.account_id?.toString(), accountName) ||
        stringsMatch(item.account, accountName) ||
        stringsMatch(item.id?.toString(), accountName) ||
        // Partial match: check if accountName contains item.account_name or vice versa
        !!(
          accountName &&
          item.account_name &&
          (normalizeString(item.account_name).includes(
            normalizeString(accountName)
          ) ||
            normalizeString(accountName).includes(
              normalizeString(item.account_name)
            ))
        );
    }

    if (!accountMatch) return false;
    matchSuccesses++;

    // For accounts dimension, we want to find items where the account_name matches the selected account
    // This means we're looking for data where the account_name field equals the dimensionValue
    if (dimensionType === "accounts") {
      return item.account_name === dimensionValue;
    }

    // For other dimensions (classes, departments, locations, subsidiaries)
    if (isNoDimensionValue) {
      // For "-No [Dimension]-", check if dimension field is empty/null/missing
      const fieldName = getDimensionFieldName(dimensionType);
      const itemValue = item[fieldName];
      return (
        itemValue === null ||
        itemValue === undefined ||
        itemValue === "" ||
        !(fieldName in item)
      );
    } else {
      // For regular dimension values, match exactly
      const matches = matchesDimensionValue(
        item,
        dimensionType,
        dimensionValue
      );
      if (!matches && data.length <= 10) {
        // Only log for small datasets to avoid spam
        const fieldName = getDimensionFieldName(dimensionType);
        console.log(
          `aggregateDataByDimension: No match for account "${accountName}"`,
          {
            dimensionType,
            dimensionValue,
            itemValue: item[fieldName],
            fieldName,
            accountName: item.account_name,
          }
        );
      }
      return matches;
    }
  });

  if (filteredItems.length === 0 && data.length > 0) {
    console.log(
      `aggregateDataByDimension: No items found for account "${accountName}"${
        accountId ? ` (ID: ${accountId})` : ""
      } with dimension "${dimensionType}" = "${dimensionValue}"`,
      {
        totalDataItems: data.length,
        matchAttempts,
        matchSuccesses,
        accountId,
        sampleAccountNames: [
          ...new Set(data.slice(0, 10).map((d) => d.account_name)),
        ],
        sampleAccountIds: [
          ...new Set(data.slice(0, 10).map((d) => d.account_id || d.id)),
        ],
        dimensionField: getDimensionFieldName(dimensionType),
        sampleDimensionValues: [
          ...new Set(
            data
              .slice(0, 10)
              .map((d) => d[getDimensionFieldName(dimensionType)])
          ),
        ],
      }
    );
  } else if (filteredItems.length > 0) {
    console.log(
      `aggregateDataByDimension: Found ${
        filteredItems.length
      } items for account "${accountName}"${
        accountId ? ` (ID: ${accountId})` : ""
      } with dimension "${dimensionType}" = "${dimensionValue}"`,
      {
        matchAttempts,
        matchSuccesses,
        accountId,
      }
    );
  }

  const total = filteredItems.reduce((sum, item) => {
    // Use signedValue if available (classified data), otherwise fall back to balance/amount
    const amount = item.signedValue ?? item.balance ?? item.amount ?? 0;
    const numericAmount =
      typeof amount === "string" ? parseFloat(amount) : amount;
    return sum + (isNaN(numericAmount) ? 0 : numericAmount);
  }, 0);

  return total;
}

/**
 * Split financial data by dimension values
 * Groups items by each selected dimension value
 */
export function splitDataByDimension(
  items: FinancialDataItem[],
  dimensionType: string,
  dimensionValues: Array<{ id: string; name: string }>
): Record<string, FinancialDataItem[]> {
  const dimensionMap: Record<string, FinancialDataItem[]> = {};

  // Initialize empty arrays for each dimension value
  dimensionValues.forEach((dv) => {
    dimensionMap[dv.name] = [];
  });

  // Group items by dimension value
  items.forEach((item) => {
    const itemValue = getDimensionValue(item, dimensionType);
    if (itemValue) {
      // Find matching dimension value (by name)
      const matchingDimension = dimensionValues.find(
        (dv) => dv.name === itemValue
      );

      if (matchingDimension) {
        dimensionMap[matchingDimension.name].push(item);
      }
    }
  });

  return dimensionMap;
}

/**
 * Calculate dimension amounts for a row
 * Returns a record of dimension value ID to calculated amount
 * Supports optional accountId for more reliable matching
 */
export function calculateDimensionAmounts(
  data: FinancialDataItem[],
  dimensionConfig: DimensionColumnConfig,
  accountName: string,
  accountId?: string | null
): Record<string, number> {
  const dimensionAmounts: Record<string, number> = {};

  if (
    !dimensionConfig.dimensionType ||
    dimensionConfig.selectedValues.length === 0
  ) {
    console.log("calculateDimensionAmounts: No dimension config or values", {
      dimensionType: dimensionConfig.dimensionType,
      selectedValuesLength: dimensionConfig.selectedValues.length,
    });
    return dimensionAmounts;
  }

  console.log("calculateDimensionAmounts: Starting calculation", {
    accountName,
    accountId,
    dimensionType: dimensionConfig.dimensionType,
    selectedValues: dimensionConfig.selectedValues.map((v) => v.name),
    dataLength: data.length,
    sampleDataFields: data.length > 0 ? Object.keys(data[0]) : [],
  });

  // Initialize all dimension values with 0 to ensure they're present
  dimensionConfig.selectedValues.forEach((dimensionValue) => {
    dimensionAmounts[dimensionValue.name] = 0;
  });

  dimensionConfig.selectedValues.forEach((dimensionValue) => {
    const amount = aggregateDataByDimension(
      data,
      dimensionConfig.dimensionType!,
      dimensionValue.name, // Use name instead of id to match the data structure
      accountName,
      accountId // Pass accountId if available
    );
    dimensionAmounts[dimensionValue.name] = amount; // Use name as key instead of id

    if (amount !== 0) {
      console.log(
        `calculateDimensionAmounts: ${
          dimensionValue.name
        } = ${amount} for account "${accountName}"${
          accountId ? ` (ID: ${accountId})` : ""
        }`
      );
    }
  });

  const totalValue = Object.values(dimensionAmounts).reduce(
    (sum, val) => sum + val,
    0
  );

  console.log("calculateDimensionAmounts: Result", {
    accountName,
    accountId,
    dimensionAmounts,
    totalValue,
    hasValues: totalValue !== 0,
  });

  return dimensionAmounts;
}

/**
 * Format currency amount
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Check if dimension columns are active
 */
export function hasDimensionColumns(
  dimensionConfig: DimensionColumnConfig
): boolean {
  return !!(
    dimensionConfig.dimensionType && dimensionConfig.selectedValues.length > 0
  );
}
