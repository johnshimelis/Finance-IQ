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
 * Aggregate data by dimension for a specific account
 * Returns the total amount for the given account and dimension value
 * Now works with classified data that has sign conversion already applied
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
  accountName: string
): number {
  // Check if this is a "-No [Dimension]-" special value
  const isNoDimensionValue =
    dimensionValue === "-No Class-" ||
    dimensionValue === "-No Department-" ||
    dimensionValue === "-No Location-";

  const filteredItems = data.filter((item) => {
    // First, match the account name (this is the row we're calculating for)
    const accountMatch =
      item.account_name === accountName ||
      item.account_id === accountName ||
      item.account === accountName;

    if (!accountMatch) return false;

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
      return matchesDimensionValue(item, dimensionType, dimensionValue);
    }
  });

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
 */
export function calculateDimensionAmounts(
  data: FinancialDataItem[],
  dimensionConfig: DimensionColumnConfig,
  accountName: string
): Record<string, number> {
  const dimensionAmounts: Record<string, number> = {};

  if (
    !dimensionConfig.dimensionType ||
    dimensionConfig.selectedValues.length === 0
  ) {
    return dimensionAmounts;
  }

  dimensionConfig.selectedValues.forEach((dimensionValue) => {
    const amount = aggregateDataByDimension(
      data,
      dimensionConfig.dimensionType!,
      dimensionValue.name, // Use name instead of id to match the data structure
      accountName
    );
    dimensionAmounts[dimensionValue.name] = amount; // Use name as key instead of id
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
