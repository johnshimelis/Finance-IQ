import { parsePeriodKey, formatPeriodKey } from "./topAccountsUtils";

export type PeriodType =
  | "this-month"
  | "this-quarter"
  | "this-year"
  | "last-month"
  | "last-quarter"
  | "last-year"
  | "same-month-last-year"
  | string; // or specific month key like "january-2024"

export type ComparisonPeriodType =
  | "last-month"
  | "last-quarter"
  | "same-month-last-year"
  | "same-quarter-last-year"
  | "last-year"
  | null;

/**
 * Get all available period keys from financial data
 */
export function getAvailablePeriodKeys(
  financialData: Record<string, any[]> | null
): string[] {
  if (!financialData) return [];

  return Object.keys(financialData)
    .filter((key) => {
      const parts = key.split("-");
      return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
    })
    .map((key) => {
      const [monthName, year] = key.split("-");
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
      const monthIndex = monthNames.indexOf(monthName.toLowerCase());

      if (monthIndex === -1 || !year || isNaN(parseInt(year))) return null;

      const date = new Date(parseInt(year), monthIndex);
      return { key, date };
    })
    .filter((item): item is { key: string; date: Date } => item !== null)
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map((item) => item.key);
}

/**
 * Get friendly period options for selection
 */
export function getFriendlyPeriodOptions(
  financialData: Record<string, any[]> | null
): Array<{ value: string; label: string; isFriendly: boolean }> {
  const options: Array<{ value: string; label: string; isFriendly: boolean }> =
    [];

  const periodKeys = getAvailablePeriodKeys(financialData);
  if (periodKeys.length === 0) return options;

  // Get current month
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  const currentMonthKey = formatPeriodKey(currentMonth, currentYear);

  // Get current quarter
  const currentQuarter = Math.floor(currentMonth / 3) + 1;
  const currentQuarterKey = `Q${currentQuarter}-${currentYear}`;

  // Add friendly options
  if (periodKeys.includes(currentMonthKey)) {
    options.push({
      value: "this-month",
      label: "This month",
      isFriendly: true,
    });
  }

  // Last month
  let lastMonth = currentMonth - 1;
  let lastMonthYear = currentYear;
  if (lastMonth < 0) {
    lastMonth = 11;
    lastMonthYear -= 1;
  }
  const lastMonthKey = formatPeriodKey(lastMonth, lastMonthYear);
  if (periodKeys.includes(lastMonthKey)) {
    options.push({
      value: "last-month",
      label: "Last month",
      isFriendly: true,
    });
  }

  // This quarter
  options.push({
    value: "this-quarter",
    label: "This quarter",
    isFriendly: true,
  });

  // Last quarter
  let lastQuarter = currentQuarter - 1;
  let lastQuarterYear = currentYear;
  if (lastQuarter === 0) {
    lastQuarter = 4;
    lastQuarterYear -= 1;
  }
  const lastQuarterKey = `Q${lastQuarter}-${lastQuarterYear}`;
  options.push({
    value: "last-quarter",
    label: "Last quarter",
    isFriendly: true,
  });

  // This year
  options.push({
    value: "this-year",
    label: "This year",
    isFriendly: true,
  });

  // Last year
  options.push({
    value: "last-year",
    label: "Last year",
    isFriendly: true,
  });

  // Same month last year
  const sameMonthLastYearKey = formatPeriodKey(currentMonth, currentYear - 1);
  if (periodKeys.includes(sameMonthLastYearKey)) {
    options.push({
      value: "same-month-last-year",
      label: "Same month last year",
      isFriendly: true,
    });
  }

  // Add all available months as specific options
  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  periodKeys.forEach((key) => {
    const parsed = parsePeriodKey(key);
    if (parsed) {
      options.push({
        value: key,
        label: `${monthNames[parsed.month]} ${parsed.year}`,
        isFriendly: false,
      });
    }
  });

  return options;
}

/**
 * Resolve a period type to an actual period key
 */
export function resolvePeriodKey(
  periodType: PeriodType,
  financialData: Record<string, any[]> | null
): string | null {
  if (!financialData) return null;

  const periodKeys = getAvailablePeriodKeys(financialData);
  if (periodKeys.length === 0) return null;

  // If it's already a specific period key, return it if it exists
  if (periodKeys.includes(periodType)) {
    return periodType;
  }

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  switch (periodType) {
    case "this-month": {
      const currentMonthKey = formatPeriodKey(currentMonth, currentYear);
      return periodKeys.includes(currentMonthKey) ? currentMonthKey : null;
    }

    case "last-month": {
      let lastMonth = currentMonth - 1;
      let lastMonthYear = currentYear;
      if (lastMonth < 0) {
        lastMonth = 11;
        lastMonthYear -= 1;
      }
      const lastMonthKey = formatPeriodKey(lastMonth, lastMonthYear);
      return periodKeys.includes(lastMonthKey) ? lastMonthKey : null;
    }

    case "this-quarter": {
      // Get the latest month in current quarter
      const currentQuarter = Math.floor(currentMonth / 3) + 1;
      const quarterStartMonth = (currentQuarter - 1) * 3;
      // Return the last month of the quarter
      const quarterEndMonth = quarterStartMonth + 2;
      const quarterEndKey = formatPeriodKey(quarterEndMonth, currentYear);
      // Find the latest available period in this quarter
      const quarterMonths = periodKeys.filter((key) => {
        const parsed = parsePeriodKey(key);
        if (!parsed) return false;
        const keyQuarter = Math.floor(parsed.month / 3) + 1;
        return keyQuarter === currentQuarter && parsed.year === currentYear;
      });
      return quarterMonths.length > 0
        ? quarterMonths[quarterMonths.length - 1]
        : null;
    }

    case "last-quarter": {
      const currentQuarter = Math.floor(currentMonth / 3) + 1;
      let lastQuarter = currentQuarter - 1;
      let lastQuarterYear = currentYear;
      if (lastQuarter === 0) {
        lastQuarter = 4;
        lastQuarterYear -= 1;
      }
      const quarterStartMonth = (lastQuarter - 1) * 3;
      const quarterEndMonth = quarterStartMonth + 2;
      const quarterMonths = periodKeys.filter((key) => {
        const parsed = parsePeriodKey(key);
        if (!parsed) return false;
        const keyQuarter = Math.floor(parsed.month / 3) + 1;
        return keyQuarter === lastQuarter && parsed.year === lastQuarterYear;
      });
      return quarterMonths.length > 0
        ? quarterMonths[quarterMonths.length - 1]
        : null;
    }

    case "this-year": {
      // Get latest month of current year
      const yearMonths = periodKeys.filter((key) => {
        const parsed = parsePeriodKey(key);
        return parsed && parsed.year === currentYear;
      });
      return yearMonths.length > 0 ? yearMonths[yearMonths.length - 1] : null;
    }

    case "last-year": {
      const lastYear = currentYear - 1;
      const yearMonths = periodKeys.filter((key) => {
        const parsed = parsePeriodKey(key);
        return parsed && parsed.year === lastYear;
      });
      return yearMonths.length > 0 ? yearMonths[yearMonths.length - 1] : null;
    }

    case "same-month-last-year": {
      const sameMonthKey = formatPeriodKey(currentMonth, currentYear - 1);
      return periodKeys.includes(sameMonthKey) ? sameMonthKey : null;
    }

    default:
      return null;
  }
}

/**
 * Get comparison period options
 */
export function getComparisonPeriodOptions(
  currentPeriodKey: string | null,
  financialData: Record<string, any[]> | null
): Array<{ value: string; label: string }> {
  const options: Array<{ value: string; label: string }> = [
    { value: "none", label: "None" },
  ];

  if (!currentPeriodKey || !financialData) return options;

  const parsed = parsePeriodKey(currentPeriodKey);
  if (!parsed) return options;

  const periodKeys = getAvailablePeriodKeys(financialData);
  const currentIndex = periodKeys.indexOf(currentPeriodKey);
  if (currentIndex === -1) return options;

  // Last month
  if (currentIndex > 0) {
    options.push({
      value: "last-month",
      label: "Last month",
    });
  }

  // Same month last year
  const sameMonthLastYearKey = formatPeriodKey(parsed.month, parsed.year - 1);
  if (periodKeys.includes(sameMonthLastYearKey)) {
    options.push({
      value: "same-month-last-year",
      label: "Same month last year",
    });
  }

  // Get quarter
  const currentQuarter = Math.floor(parsed.month / 3) + 1;
  let lastQuarter = currentQuarter - 1;
  let lastQuarterYear = parsed.year;
  if (lastQuarter === 0) {
    lastQuarter = 4;
    lastQuarterYear -= 1;
  }

  // Check if last quarter exists
  const lastQuarterMonths = periodKeys.filter((key) => {
    const keyParsed = parsePeriodKey(key);
    if (!keyParsed) return false;
    const keyQuarter = Math.floor(keyParsed.month / 3) + 1;
    return keyQuarter === lastQuarter && keyParsed.year === lastQuarterYear;
  });

  if (lastQuarterMonths.length > 0) {
    options.push({
      value: "last-quarter",
      label: "Last quarter",
    });
  }

  // Same quarter last year
  const sameQuarterLastYearMonths = periodKeys.filter((key) => {
    const keyParsed = parsePeriodKey(key);
    if (!keyParsed) return false;
    const keyQuarter = Math.floor(keyParsed.month / 3) + 1;
    return keyQuarter === currentQuarter && keyParsed.year === parsed.year - 1;
  });

  if (sameQuarterLastYearMonths.length > 0) {
    options.push({
      value: "same-quarter-last-year",
      label: "Same quarter last year",
    });
  }

  // Last year
  const lastYearMonths = periodKeys.filter((key) => {
    const keyParsed = parsePeriodKey(key);
    return keyParsed && keyParsed.year === parsed.year - 1;
  });

  if (lastYearMonths.length > 0) {
    options.push({
      value: "last-year",
      label: "Last year",
    });
  }

  return options;
}

/**
 * Resolve comparison period key from comparison type
 */
export function resolveComparisonPeriodKey(
  currentPeriodKey: string,
  comparisonPeriodType: ComparisonPeriodType,
  financialData: Record<string, any[]> | null
): string | null {
  if (!comparisonPeriodType || !financialData || !currentPeriodKey) {
    return null;
  }

  const parsed = parsePeriodKey(currentPeriodKey);
  if (!parsed) return null;

  const periodKeys = getAvailablePeriodKeys(financialData);
  const currentIndex = periodKeys.indexOf(currentPeriodKey);
  if (currentIndex === -1) return null;

  switch (comparisonPeriodType) {
    case "last-month": {
      return currentIndex > 0 ? periodKeys[currentIndex - 1] : null;
    }

    case "same-month-last-year": {
      const sameMonthLastYearKey = formatPeriodKey(
        parsed.month,
        parsed.year - 1
      );
      return periodKeys.includes(sameMonthLastYearKey)
        ? sameMonthLastYearKey
        : null;
    }

    case "last-quarter": {
      const currentQuarter = Math.floor(parsed.month / 3) + 1;
      let lastQuarter = currentQuarter - 1;
      let lastQuarterYear = parsed.year;
      if (lastQuarter === 0) {
        lastQuarter = 4;
        lastQuarterYear -= 1;
      }
      const lastQuarterMonths = periodKeys.filter((key) => {
        const keyParsed = parsePeriodKey(key);
        if (!keyParsed) return false;
        const keyQuarter = Math.floor(keyParsed.month / 3) + 1;
        return keyQuarter === lastQuarter && keyParsed.year === lastQuarterYear;
      });
      return lastQuarterMonths.length > 0
        ? lastQuarterMonths[lastQuarterMonths.length - 1]
        : null;
    }

    case "same-quarter-last-year": {
      const currentQuarter = Math.floor(parsed.month / 3) + 1;
      const sameQuarterLastYearMonths = periodKeys.filter((key) => {
        const keyParsed = parsePeriodKey(key);
        if (!keyParsed) return false;
        const keyQuarter = Math.floor(keyParsed.month / 3) + 1;
        return (
          keyQuarter === currentQuarter && keyParsed.year === parsed.year - 1
        );
      });
      return sameQuarterLastYearMonths.length > 0
        ? sameQuarterLastYearMonths[sameQuarterLastYearMonths.length - 1]
        : null;
    }

    case "last-year": {
      const lastYearMonths = periodKeys.filter((key) => {
        const keyParsed = parsePeriodKey(key);
        return keyParsed && keyParsed.year === parsed.year - 1;
      });
      return lastYearMonths.length > 0
        ? lastYearMonths[lastYearMonths.length - 1]
        : null;
    }

    default:
      return null;
  }
}
