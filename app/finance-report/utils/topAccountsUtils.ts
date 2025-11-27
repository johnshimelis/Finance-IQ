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

// Get current month period key
export function getCurrentMonth(): string {
  const now = new Date();
  const month = now.getMonth();
  const year = now.getFullYear();
  return formatPeriodKey(month, year);
}

// Get current quarter number (1-4)
export function getCurrentQuarter(): number {
  const now = new Date();
  const month = now.getMonth(); // 0-11
  return Math.floor(month / 3) + 1;
}

// Get current quarter to date period key (Q1-2024, Q2-2024, etc.)
export function getCurrentQuarterToDate(): string {
  const now = new Date();
  const quarter = getCurrentQuarter();
  const year = now.getFullYear();
  return `Q${quarter}-${year}`;
}

// Get current year to date period key (2024, 2025, etc.)
export function getCurrentYearToDate(): string {
  const now = new Date();
  return now.getFullYear().toString();
}

// Get friendly comparison period options based on aggregation mode
export function getFriendlyComparisonOptions(
  currentPeriod: string | undefined,
  periodKeys: string[],
  aggregationMode: "month" | "quarter" | "year" = "month"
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

  if (aggregationMode === "month") {
    // Month mode: This month vs. last month, This month vs. same month last year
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
        label: "This month vs. last month",
        isFriendly: true,
      });
    }

    // Get same month last year
    const lastYearKey = formatPeriodKey(current.month, current.year - 1);
    if (periodKeys.includes(lastYearKey)) {
      options.push({
        value: "same-month-last-year",
        label: "This month vs. same month last year",
        isFriendly: true,
      });
    }

    // Add remaining specific periods
    periodKeys.forEach((k) => {
      if (!options.find((o) => o.value === k)) {
        options.push({ value: k, label: k, isFriendly: false });
      }
    });
  } else if (aggregationMode === "quarter") {
    // Quarter mode: This quarter vs. last quarter, This quarter vs. same quarter last year
    // Parse quarter from currentPeriod (Q1-2024 format)
    const quarterMatch = currentPeriod.match(/^Q(\d)-(\d{4})$/);
    if (!quarterMatch) {
      periodKeys.forEach((k) => {
        options.push({ value: k, label: k, isFriendly: false });
      });
      return options;
    }

    const currentQuarter = parseInt(quarterMatch[1]);
    const currentYear = parseInt(quarterMatch[2]);

    // Get previous quarter
    let prevQuarter = currentQuarter - 1;
    let prevYear = currentYear;
    if (prevQuarter === 0) {
      prevQuarter = 4;
      prevYear -= 1;
    }
    const prevQuarterKey = `Q${prevQuarter}-${prevYear}`;
    if (periodKeys.includes(prevQuarterKey)) {
      options.push({
        value: "last-quarter",
        label: "This quarter vs. last quarter",
        isFriendly: true,
      });
    }

    // Get same quarter last year
    const sameQuarterLastYearKey = `Q${currentQuarter}-${currentYear - 1}`;
    if (periodKeys.includes(sameQuarterLastYearKey)) {
      options.push({
        value: "same-quarter-last-year",
        label: "This quarter vs. same quarter last year",
        isFriendly: true,
      });
    }

    // Add remaining specific periods
    periodKeys.forEach((k) => {
      if (!options.find((o) => o.value === k)) {
        options.push({ value: k, label: k, isFriendly: false });
      }
    });
  } else if (aggregationMode === "year") {
    // Year mode: YTD vs. last year YTD
    const currentYearMatch = currentPeriod.match(/^(\d{4})$/);
    if (!currentYearMatch) {
      periodKeys.forEach((k) => {
        options.push({ value: k, label: k, isFriendly: false });
      });
      return options;
    }

    const currentYear = parseInt(currentYearMatch[1]);
    const lastYearKey = (currentYear - 1).toString();

    if (periodKeys.includes(lastYearKey)) {
      options.push({
        value: "ytd-vs-last-year-ytd",
        label: "YTD vs. last year YTD",
        isFriendly: true,
      });
    }

    // Add remaining specific periods
    periodKeys.forEach((k) => {
      if (!options.find((o) => o.value === k)) {
        options.push({ value: k, label: k, isFriendly: false });
      }
    });
  }

  return options;
}

// Parse comparison period option to actual period key
export function parseComparisonPeriod(
  option: string | null | undefined,
  currentPeriod: string | undefined,
  periodKeys: string[],
  aggregationMode: "month" | "quarter" | "year" = "month"
): string | null {
  if (!option || option === "none" || !currentPeriod) return null;

  if (aggregationMode === "month") {
    const current = parsePeriodKey(currentPeriod);
    if (!current) {
      // If option is a valid period key, return it
      if (periodKeys.includes(option)) return option;
      return null;
    }

    // Handle friendly options for month mode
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

    if (option === "same-month-last-year") {
      const key = formatPeriodKey(current.month, current.year - 1);
      return periodKeys.includes(key) ? key : null;
    }
  } else if (aggregationMode === "quarter") {
    // Parse quarter from currentPeriod (Q1-2024 format)
    const quarterMatch = currentPeriod.match(/^Q(\d)-(\d{4})$/);
    if (!quarterMatch) {
      // If option is a valid period key, return it
      if (periodKeys.includes(option)) return option;
      return null;
    }

    const currentQuarter = parseInt(quarterMatch[1]);
    const currentYear = parseInt(quarterMatch[2]);

    if (option === "last-quarter") {
      let prevQuarter = currentQuarter - 1;
      let prevYear = currentYear;
      if (prevQuarter === 0) {
        prevQuarter = 4;
        prevYear -= 1;
      }
      const key = `Q${prevQuarter}-${prevYear}`;
      return periodKeys.includes(key) ? key : null;
    }

    if (option === "same-quarter-last-year") {
      const key = `Q${currentQuarter}-${currentYear - 1}`;
      return periodKeys.includes(key) ? key : null;
    }
  } else if (aggregationMode === "year") {
    // Parse year from currentPeriod (2024 format)
    const yearMatch = currentPeriod.match(/^(\d{4})$/);
    if (!yearMatch) {
      // If option is a valid period key, return it
      if (periodKeys.includes(option)) return option;
      return null;
    }

    const currentYear = parseInt(yearMatch[1]);

    if (option === "ytd-vs-last-year-ytd") {
      const key = (currentYear - 1).toString();
      return periodKeys.includes(key) ? key : null;
    }
  }

  // If it's a direct period key, return it
  if (periodKeys.includes(option)) return option;

  return null;
}

// Convert comparative selection to period key and label
// e.g., "actuals-Last year" -> { periodKey: "january-2024", label: "Last year" }
export function convertComparativeToPeriodKey(
  comparativeKey: string,
  currentPeriodKey: string | undefined,
  periodKeys: string[],
  aggregationMode: "month" | "quarter" | "year" = "month"
): { periodKey: string | null; label: string } | null {
  if (!currentPeriodKey || !periodKeys.length) return null;

  // Extract the type and option from keys like "actuals-Last year" or "budget-YTD"
  const parts = comparativeKey.split("-");
  if (parts.length < 2) return null;

  const type = parts[0]; // "actuals" or "budget"
  const option = parts.slice(1).join("-"); // "Last year" or "YTD"

  let periodKey: string | null = null;
  let label = option;

  if (aggregationMode === "month") {
    const current = parsePeriodKey(currentPeriodKey);
    if (!current) return null;

    if (option === "Last year") {
      // Same month, previous year
      periodKey = formatPeriodKey(current.month, current.year - 1);
      label = "Last year";
    } else if (option === "2 years prior") {
      periodKey = formatPeriodKey(current.month, current.year - 2);
      label = "2 years prior";
    } else if (option === "3 years prior") {
      periodKey = formatPeriodKey(current.month, current.year - 3);
      label = "3 years prior";
    } else if (option === "Rolling 12 months") {
      // This would need more complex logic - for now, use previous month
      let prevMonth = current.month - 1;
      let prevYear = current.year;
      if (prevMonth < 0) {
        prevMonth = 11;
        prevYear -= 1;
      }
      periodKey = formatPeriodKey(prevMonth, prevYear);
      label = "Rolling 12 months";
    } else if (option === "Rolling 12 months average") {
      // Similar to rolling 12 months
      let prevMonth = current.month - 1;
      let prevYear = current.year;
      if (prevMonth < 0) {
        prevMonth = 11;
        prevYear -= 1;
      }
      periodKey = formatPeriodKey(prevMonth, prevYear);
      label = "Rolling 12 months average";
    } else if (option === "Projection (YTD actual + budget)" || option === "Projection (YTD actual budget)") {
      // Use current period for projection
      periodKey = currentPeriodKey;
      label = "Projection";
    }
  } else if (aggregationMode === "quarter") {
    const quarterMatch = currentPeriodKey.match(/^Q(\d)-(\d{4})$/);
    if (!quarterMatch) return null;

    const currentQuarter = parseInt(quarterMatch[1]);
    const currentYear = parseInt(quarterMatch[2]);

    if (option === "Last year") {
      periodKey = `Q${currentQuarter}-${currentYear - 1}`;
      label = "Last year";
    } else if (option === "2 years prior") {
      periodKey = `Q${currentQuarter}-${currentYear - 2}`;
      label = "2 years prior";
    } else if (option === "3 years prior") {
      periodKey = `Q${currentQuarter}-${currentYear - 3}`;
      label = "3 years prior";
    } else if (option === "YTD") {
      periodKey = currentPeriodKey;
      label = "YTD";
    } else if (option === "Full FY") {
      periodKey = currentPeriodKey;
      label = "Full FY";
    }
  } else if (aggregationMode === "year") {
    const yearMatch = currentPeriodKey.match(/^(\d{4})$/);
    if (!yearMatch) return null;

    const currentYear = parseInt(yearMatch[1]);

    if (option === "Last year") {
      periodKey = (currentYear - 1).toString();
      label = "Last year";
    } else if (option === "2 years prior") {
      periodKey = (currentYear - 2).toString();
      label = "2 years prior";
    } else if (option === "3 years prior") {
      periodKey = (currentYear - 3).toString();
      label = "3 years prior";
    }
  }

  // Verify the period key exists in available periods
  if (periodKey && periodKeys.includes(periodKey)) {
    return { periodKey, label: `${type === "budget" ? "Budget: " : ""}${label}` };
  }

  // If we couldn't find a matching period, return null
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
