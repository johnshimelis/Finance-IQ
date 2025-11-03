import { classificationRules, sectionMap } from "./glAccountClassification";

// Chart colors matching the pattern from GLAccountChartBlockComponent
export const chartColors = [
  { value: "#3b82f6", label: "Blue", color: "#3b82f6" },
  { value: "#10b981", label: "Green", color: "#10b981" },
  { value: "#f59e0b", label: "Amber", color: "#f59e0b" },
  { value: "#ef4444", label: "Red", color: "#ef4444" },
  { value: "#8b5cf6", label: "Purple", color: "#8b5cf6" },
  { value: "#06b6d4", label: "Cyan", color: "#06b6d4" },
  { value: "#f97316", label: "Orange", color: "#f97316" },
  { value: "#ec4899", label: "Pink", color: "#ec4899" },
  { value: "#84cc16", label: "Lime", color: "#84cc16" },
  { value: "#6366f1", label: "Indigo", color: "#6366f1" },
];

// Account classification options based on block type
export function getAccountClassificationOptions(
  blockType: "topRevenueAccounts" | "topExpenseAccounts"
) {
  if (blockType === "topRevenueAccounts") {
    return [
      { value: "REVENUE", label: "Revenue", codes: sectionMap.REVENUE },
      { value: "COGS", label: "Cost of Goods Sold", codes: sectionMap.COGS },
      {
        value: "OTHER_INCOME",
        label: "Other Income",
        codes: sectionMap.OTHER_INCOME,
      },
    ];
  } else {
    // topExpenseAccounts
    return [
      { value: "OPEX", label: "Operating Expenses", codes: sectionMap.OPEX },
      { value: "COGS", label: "Cost of Goods Sold", codes: sectionMap.COGS },
      {
        value: "OTHER_EXPENSES",
        label: "Other Expenses",
        codes: sectionMap.OTHER_EXPENSES,
      },
      { value: "TAX", label: "Tax Expenses", codes: sectionMap.TAX },
    ];
  }
}

// Classify an account entry and return its classCode
export function classifyAccountEntry(entry: any): string | null {
  if (!entry) return null;

  const accountType = entry.account_type || "";
  const accountName = (entry.account_name || entry.name || "").toLowerCase();

  // Find matching classification rule
  const ruleCandidates = classificationRules.filter(
    (r) => r.netSuiteType === accountType
  );

  // Try non-default rules first (more specific)
  let rule = ruleCandidates.find(
    (r) =>
      !r.isDefault &&
      (accountName.includes(r.name.toLowerCase()) ||
        accountName.includes(r.abbreviation.toLowerCase()) ||
        (r.abbreviation === "IINC" &&
          accountName.includes("interest income")) ||
        (r.abbreviation === "IEXP" &&
          accountName.includes("interest expense")) ||
        (r.abbreviation === "TEXP" && accountName.includes("tax")))
  );

  // Fall back to default rule
  if (!rule) {
    rule = ruleCandidates.find((r) => r.isDefault);
  }

  return rule ? rule.abbreviation : null;
}

// Parse period key to extract month and year (export for use in components)
export function parsePeriodKey(
  periodKey: string
): { month: number; year: number } | null {
  const [monthName, year] = periodKey.split("-");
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
  const monthIndex = months.indexOf(monthName.toLowerCase());
  if (monthIndex === -1 || !year || isNaN(parseInt(year))) return null;
  return { month: monthIndex, year: parseInt(year) };
}

// Format period key from month and year (export for use in components)
export function formatPeriodKey(month: number, year: number): string {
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
  return `${months[month]}-${year}`;
}

// Get friendly comparison period options
export function getFriendlyComparisonOptions(
  currentPeriod: string | undefined,
  periodKeys: string[]
): Array<{ value: string; label: string; isFriendly: boolean }> {
  const options: Array<{ value: string; label: string; isFriendly: boolean }> =
    [{ value: "none", label: "None", isFriendly: true }];

  if (!currentPeriod || periodKeys.length === 0) {
    // Add specific period options
    periodKeys.forEach((k) => {
      options.push({ value: k, label: k, isFriendly: false });
    });
    return options;
  }

  const current = parsePeriodKey(currentPeriod);
  if (!current) {
    periodKeys.forEach((k) => {
      options.push({ value: k, label: k, isFriendly: false });
    });
    return options;
  }

  // Get previous month
  let prevMonth = current.month - 1;
  let prevYear = current.year;
  if (prevMonth < 0) {
    prevMonth = 11;
    prevYear -= 1;
  }
  const prevMonthKey = formatPeriodKey(prevMonth, prevYear);
  if (periodKeys.includes(prevMonthKey)) {
    options.push({
      value: "last-month",
      label: "Last month",
      isFriendly: true,
    });
    options.push({
      value: prevMonthKey,
      label: prevMonthKey,
      isFriendly: false,
    });
  }

  // Get previous quarter (3 months ago)
  let prevQuarterMonth = current.month - 3;
  let prevQuarterYear = current.year;
  if (prevQuarterMonth < 0) {
    prevQuarterMonth += 12;
    prevQuarterYear -= 1;
  }
  const prevQuarterKey = formatPeriodKey(prevQuarterMonth, prevQuarterYear);
  if (periodKeys.includes(prevQuarterKey)) {
    options.push({
      value: "previous-quarter",
      label: "Previous quarter",
      isFriendly: true,
    });
    if (prevQuarterKey !== prevMonthKey) {
      options.push({
        value: prevQuarterKey,
        label: prevQuarterKey,
        isFriendly: false,
      });
    }
  }

  // Get same period last year
  const lastYearKey = formatPeriodKey(current.month, current.year - 1);
  if (periodKeys.includes(lastYearKey)) {
    options.push({
      value: "same-period-last-year",
      label: "Same period last year",
      isFriendly: true,
    });
    if (lastYearKey !== prevQuarterKey && lastYearKey !== prevMonthKey) {
      options.push({
        value: lastYearKey,
        label: lastYearKey,
        isFriendly: false,
      });
    }
  }

  // Add remaining specific periods
  periodKeys.forEach((k) => {
    if (!options.find((o) => o.value === k)) {
      options.push({ value: k, label: k, isFriendly: false });
    }
  });

  return options;
}

// Parse comparison period option to actual period key
export function parseComparisonPeriod(
  option: string | null | undefined,
  currentPeriod: string | undefined,
  periodKeys: string[]
): string | null {
  if (!option || option === "none" || !currentPeriod) return null;

  const current = parsePeriodKey(currentPeriod);
  if (!current) {
    // If option is a valid period key, return it
    if (periodKeys.includes(option)) return option;
    return null;
  }

  // Handle friendly options
  if (option === "last-month") {
    let prevMonth = current.month - 1;
    let prevYear = current.year;
    if (prevMonth < 0) {
      prevMonth = 11;
      prevYear -= 1;
    }
    const key = formatPeriodKey(prevMonth, prevYear);
    return periodKeys.includes(key) ? key : null;
  }

  if (option === "previous-quarter") {
    let prevQuarterMonth = current.month - 3;
    let prevQuarterYear = current.year;
    if (prevQuarterMonth < 0) {
      prevQuarterMonth += 12;
      prevQuarterYear -= 1;
    }
    const key = formatPeriodKey(prevQuarterMonth, prevQuarterYear);
    return periodKeys.includes(key) ? key : null;
  }

  if (option === "same-period-last-year") {
    const key = formatPeriodKey(current.month, current.year - 1);
    return periodKeys.includes(key) ? key : null;
  }

  // If it's a direct period key, return it
  if (periodKeys.includes(option)) return option;

  return null;
}

// Format period key to display text (e.g., "July 2025", "Q1 2024", "2024")
export function formatPeriodDisplay(periodKey: string | undefined): string {
  if (!periodKey) return "";

  // Handle quarter format: Q1-2024, Q2-2024, etc.
  if (periodKey.startsWith("Q") && periodKey.includes("-")) {
    const [quarter, year] = periodKey.split("-");
    return `${quarter} ${year}`;
  }

  // Handle year format: 2024, 2025, etc.
  if (/^\d{4}$/.test(periodKey)) {
    return periodKey;
  }

  // Handle month format: january-2024, etc.
  const parsed = parsePeriodKey(periodKey);
  if (!parsed) return periodKey;

  const months = [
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
  return `${months[parsed.month]} ${parsed.year}`;
}

// Aggregate financial data by month/quarter/year
export function aggregateFinancialData(
  financialData: Record<string, any[]> | null,
  mode: "month" | "quarter" | "year",
  currentPeriod?: string
): Record<string, any[]> {
  if (!financialData || mode === "month") {
    return financialData || {};
  }

  const aggregated: Record<string, any[]> = {};

  const periodKeys = Object.keys(financialData)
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
    });

  if (mode === "quarter") {
    // Group by quarter
    const quarterMap: Record<string, string[]> = {};
    periodKeys.forEach((key) => {
      const parsed = parsePeriodKey(key);
      if (!parsed) return;
      const quarter = Math.floor(parsed.month / 3) + 1;
      const quarterKey = `Q${quarter}-${parsed.year}`;
      if (!quarterMap[quarterKey]) {
        quarterMap[quarterKey] = [];
      }
      quarterMap[quarterKey].push(key);
    });

    Object.entries(quarterMap).forEach(([quarterKey, monthKeys]) => {
      // Sum all months in the quarter
      const quarterData: any[] = [];
      const accountMap = new Map<string, any>();

      monthKeys.forEach((monthKey) => {
        const monthData = financialData[monthKey] || [];
        monthData.forEach((item: any) => {
          const accountKey = item.account_name || item.account || item.id;
          if (!accountMap.has(accountKey)) {
            accountMap.set(accountKey, {
              ...item,
              balance: 0,
              amount: 0,
            });
          }
          const existing = accountMap.get(accountKey)!;
          const balance = parseFloat(item.balance || item.amount || 0) || 0;
          existing.balance = (parseFloat(existing.balance) || 0) + balance;
          existing.amount = (parseFloat(existing.amount) || 0) + balance;
        });
      });

      aggregated[quarterKey] = Array.from(accountMap.values());
    });
  } else if (mode === "year") {
    // Group by year
    const yearMap: Record<string, string[]> = {};
    periodKeys.forEach((key) => {
      const parsed = parsePeriodKey(key);
      if (!parsed) return;
      const yearKey = `${parsed.year}`;
      if (!yearMap[yearKey]) {
        yearMap[yearKey] = [];
      }
      yearMap[yearKey].push(key);
    });

    Object.entries(yearMap).forEach(([yearKey, monthKeys]) => {
      // Sum all months in the year
      const yearData: any[] = [];
      const accountMap = new Map<string, any>();

      monthKeys.forEach((monthKey) => {
        const monthData = financialData[monthKey] || [];
        monthData.forEach((item: any) => {
          const accountKey = item.account_name || item.account || item.id;
          if (!accountMap.has(accountKey)) {
            accountMap.set(accountKey, {
              ...item,
              balance: 0,
              amount: 0,
            });
          }
          const existing = accountMap.get(accountKey)!;
          const balance = parseFloat(item.balance || item.amount || 0) || 0;
          existing.balance = (parseFloat(existing.balance) || 0) + balance;
          existing.amount = (parseFloat(existing.amount) || 0) + balance;
        });
      });

      aggregated[yearKey] = Array.from(accountMap.values());
    });
  }

  return aggregated;
}

// Convert period key to aggregated format based on mode
export function convertPeriodToAggregatedFormat(
  periodKey: string | undefined,
  mode: "month" | "quarter" | "year"
): string | undefined {
  if (!periodKey || mode === "month") return periodKey;

  const parsed = parsePeriodKey(periodKey);
  if (!parsed) return periodKey;

  if (mode === "quarter") {
    const quarter = Math.floor(parsed.month / 3) + 1;
    return `Q${quarter}-${parsed.year}`;
  } else if (mode === "year") {
    return `${parsed.year}`;
  }

  return periodKey;
}

// Get all available period keys in aggregated format
export function getAggregatedPeriodKeys(
  periodKeys: string[],
  mode: "month" | "quarter" | "year"
): string[] {
  if (mode === "month") return periodKeys;

  const aggregatedSet = new Set<string>();

  periodKeys.forEach((key) => {
    const converted = convertPeriodToAggregatedFormat(key, mode);
    if (converted) aggregatedSet.add(converted);
  });

  // Sort aggregated keys appropriately
  const aggregated = Array.from(aggregatedSet);

  if (mode === "quarter") {
    return aggregated
      .sort((a, b) => {
        // Sort Q1-2024, Q2-2024, etc.
        const [qA, yA] = a.split("-");
        const [qB, yB] = b.split("-");
        const yearA = parseInt(yA);
        const yearB = parseInt(yB);
        if (yearA !== yearB) return yearA - yearB;
        const quarterA = parseInt(qA.substring(1));
        const quarterB = parseInt(qB.substring(1));
        return quarterA - quarterB;
      })
      .reverse(); // Newest first
  } else if (mode === "year") {
    return aggregated.sort((a, b) => parseInt(a) - parseInt(b)).reverse(); // Newest first
  }

  return aggregated;
}
