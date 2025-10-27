import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format a number as currency
 * @param value - Number to format
 * @param currencyCode - Currency code (default: 'USD' for US Dollar)
 * @param locale - Locale for formatting (default: 'en-US')
 * @returns Formatted currency string
 */
export function formatCurrency(
  value: number | string,
  currencyCode: string = "USD",
  locale: string = "en-US"
): string {
  const numValue = typeof value === "string" ? parseFloat(value) : value;

  if (isNaN(numValue)) {
    return "N/A";
  }

  // For US Dollar, use a custom prefix with commas and 0 decimal places (rounded to nearest integer)
  if (currencyCode === "USD") {
    return `$${numValue.toLocaleString(locale, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })}`;
  }

  if (currencyCode === "days") {
    return `${numValue.toLocaleString(locale, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })} days`;
  }

  if (currencyCode === "%") {
    return `${numValue.toLocaleString(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}%`;
  }

  // For other currencies, use the standard formatting but with $ symbol and 0 decimal places
  return `$${numValue.toLocaleString(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}
