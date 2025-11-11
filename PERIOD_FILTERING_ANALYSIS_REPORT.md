# Period Filtering Analysis Report

## Finance Report Components - How They Use selectedPeriod

**Date:** Generated Analysis  
**Purpose:** Document which elements use the cover page header period (`selectedPeriod`) to filter data, and how they do it.

---

## Executive Summary

The cover page header period (`selectedPeriod`) is currently being used by **most financial data blocks** to filter the data they display. When a user sets the period to "Sep 2025", these components will only show data for that specific period.

**Key Finding:** Almost all financial statement blocks and chart components use `selectedPeriod` to filter data by converting it to a period key (e.g., "september-2025") and looking up data from `contextFinancialData[periodKey]`.

---

## Components That Filter Data Using selectedPeriod

### 1. Income Statement Block

**File:** `app/finance-report/components/sections/IncomeStatementSection.tsx`

**How it filters:**

- Converts `selectedPeriod` to period key using `getCurrentPeriodKey(selectedPeriod)` → `"september-2025"`
- Looks up data: `contextFinancialData[currentPeriodKey]`
- Filters data by statement type: `item.statement === "income"`
- Supports aggregation modes (month/quarter/year) that can aggregate multiple periods

**Code Pattern:**

```typescript
const getCurrentPeriodKey = (period: SelectedPeriod): string => {
  // Converts month/year to "september-2025" format
  return `${month}-${period.year}`;
};

const currentPeriodKey = getCurrentPeriodKey(selectedPeriod);
const currentPeriodData = aggregatedFinancialData[currentPeriodKey];
```

**Impact:** ✅ **FILTERS DATA** - Only shows income statement data for the selected period

---

### 2. Balance Sheet Block

**File:** `app/finance-report/components/sections/BalanceSheetSection.tsx`

**How it filters:**

- Same pattern as Income Statement
- Converts `selectedPeriod` to period key: `getCurrentPeriodKey(selectedPeriod)`
- Looks up: `contextFinancialData[currentPeriodKey]`
- Filters by statement: `item.statement === "balance"`
- Supports aggregation modes

**Impact:** ✅ **FILTERS DATA** - Only shows balance sheet data for the selected period

---

### 3. Cash Flow Statement Block

**File:** `app/finance-report/components/sections/CashFlowSection.tsx`

**How it filters:**

- Converts `selectedPeriod` to period key
- Gets current period data: `contextFinancialData[currentPeriodKey]`
- Also gets previous period data for calculations (looks back 2-4 months if needed)
- Filters by statement: `item.statement === "cashflow"`

**Code Pattern:**

```typescript
const currentPeriodKey = getCurrentPeriodKey(selectedPeriod);
const currentPeriodData = contextFinancialData[currentPeriodKey] || [];
// Also gets previous period for calculations
const previousPeriodKey = getPreviousPeriodKey(selectedPeriod);
const previousPeriodData = contextFinancialData[previousPeriodKey] || [];
```

**Impact:** ✅ **FILTERS DATA** - Shows cash flow data for selected period (and previous period for calculations)

---

### 4. Revenue Chart Block

**File:** `app/finance-report/components/sections/RevenueChartSection.tsx`

**How it filters:**

- Converts `selectedPeriod` to period key: `getCurrentPeriodKey(selectedPeriod)`
- Extracts metrics from: `contextFinancialData[currentPeriodKey]`
- Can show multiple periods in chart (if configured), but uses selectedPeriod as the primary filter

**Impact:** ✅ **FILTERS DATA** - Primary data filtered by selected period

---

### 5. Expenses Chart Block

**File:** `app/finance-report/components/sections/ExpensesChartSection.tsx`

**How it filters:**

- Converts `selectedPeriod` to period key: `getCurrentPeriodKey(selectedPeriod)`
- Gets current period data: `contextFinancialData[currentPeriodKey]`
- Extracts expense metrics from that period
- Can show historical trends, but current period summary uses selectedPeriod

**Code Pattern:**

```typescript
const currentPeriodKey = getCurrentPeriodKey(selectedPeriod);
const currentPeriodData = contextFinancialData?.[currentPeriodKey];
const summaryStats = {
  totalExpenses: currentPeriodData
    ? extractMetricValue(currentPeriodData, "expenses")
    : 0,
};
```

**Impact:** ✅ **FILTERS DATA** - Summary stats filtered by selected period

---

### 6. COGS Chart Block

**File:** `app/finance-report/components/sections/COGSChartSection.tsx`

**How it filters:**

- Same pattern as Expenses Chart
- Converts `selectedPeriod` to period key
- Gets: `contextFinancialData[currentPeriodKey]`
- Extracts COGS metrics from that period

**Impact:** ✅ **FILTERS DATA** - Summary stats filtered by selected period

---

### 7. Quarterly Table Block

**File:** `app/finance-report/components/sections/QuarterlyTableSection.tsx`

**How it filters:**

- Converts `selectedPeriod` to period key: `getCurrentPeriodKey(selectedPeriod)`
- Can aggregate multiple periods (quarterly/yearly views)
- Uses selectedPeriod as the starting point for aggregation

**Impact:** ✅ **FILTERS DATA** - Table data filtered/aggregated based on selected period

---

### 8. Metrics Block

**File:** `app/finance-report/components/blocks/MetricsBlockComponent.tsx`

**How it filters:**

- Converts `selectedPeriod` to period key
- Gets: `contextFinancialData[currentPeriodKey]`
- Filters income statement items: `item.statement === 'income'`
- Calculates metrics (revenue, expenses, profit) from that period's data

**Code Pattern:**

```typescript
const getCurrentPeriodData = React.useMemo(() => {
  const currentPeriodKey = `${month}-${selectedPeriod.year}`;
  const currentPeriodData = contextFinancialData[currentPeriodKey];
  return currentPeriodData
    .filter((item) => item.statement === "income")
    .map((item) => {
      /* transform data */
    });
}, [contextFinancialData, selectedPeriod]);
```

**Impact:** ✅ **FILTERS DATA** - All metric calculations use data from selected period

---

### 9. Individual Metric Block

**File:** `app/finance-report/components/blocks/IndividualMetricBlockComponent.tsx`

**How it filters:**

- Has its own `getCurrentPeriodKey` function
- Converts `selectedPeriod` to period key
- Gets: `contextFinancialData[currentPeriodKey]`
- Calculates specific metric value from that period

**Impact:** ✅ **FILTERS DATA** - Metric value calculated from selected period

---

### 10. KPI Results Block

**File:** `app/finance-report/components/blocks/KpiResultsBlockComponent.tsx`

**How it filters:**

- Converts `selectedPeriod` to period key using custom `getKey()` function
- Gets: `contextFinancialData[key]` where `key = "september-2025"`
- Calculates all KPI items from that period's data
- Can also get previous periods for comparisons

**Code Pattern:**

```typescript
const getKey = (period: any): string => {
  if (period.viewMode === "quarterly") {
    const qStart = { 1: 0, 2: 3, 3: 6, 4: 9 };
    return `${monthNames[qStart[period.activeQuarter]]}-${period.year}`;
  }
  return `${monthNames[parseInt(period.month) - 1]}-${period.year}`;
};

const key = getKey(selectedPeriod);
const periodData = contextFinancialData[key];
```

**Impact:** ✅ **FILTERS DATA** - All KPI calculations use selected period

---

### 11. Executive Summary Block

**File:** `app/finance-report/components/sections/ExecutiveSummarySection.tsx`

**How it filters:**

- Converts `selectedPeriod` to period key: `getPeriodKey(selectedPeriod)`
- Gets current period data: `contextFinancialData[periodKey]`
- Also gets previous period for comparisons
- Calculates summary items from that period's data

**Code Pattern:**

```typescript
const getPeriodKey = (period: any): string => {
  const month = monthNames[parseInt(period.month) - 1];
  return `${month}-${period.year}`;
};

const periodKey = getPeriodKey(selectedPeriod);
const currentData = contextFinancialData[periodKey];
```

**Impact:** ✅ **FILTERS DATA** - Summary items calculated from selected period

---

### 12. GL Account Comparison Block

**File:** `app/finance-report/components/blocks/GLAccountComparisonBlockComponent.tsx`

**How it filters:**

- Converts `selectedPeriod` to period key: `getCurrentPeriod()`
- Gets: `contextFinancialData[periodKey]`
- Uses selected period as the base for comparisons

**Code Pattern:**

```typescript
const getCurrentPeriod = () => {
  const month = monthNames[parseInt(selectedPeriod.month) - 1];
  const periodKey = `${month}-${selectedPeriod.year}`;
  return periodKey;
};

const currentPeriod = getCurrentPeriod();
const currentData = contextFinancialData[currentPeriod];
```

**Impact:** ✅ **FILTERS DATA** - Comparison data filtered by selected period

---

### 13. Classification Chart Block

**File:** `app/finance-report/components/blocks/ClassificationChartBlockComponent.tsx`

**How it filters:**

- Converts `selectedPeriod` to period key: `getCurrentPeriodKey(selectedPeriod)`
- Gets: `financialData[periodKey]`
- Filters income statement items from that period

**Code Pattern:**

```typescript
const periodKey = getCurrentPeriodKey(selectedPeriod);
const monthData = financialData[periodKey];
const relevantData = monthData.filter(
  (item) => item.statement === "income" || item.statement === "Income Statement"
);
```

**Impact:** ✅ **FILTERS DATA** - Chart data filtered by selected period

---

### 14. Profitability Graph Block

**File:** `app/finance-report/components/blocks/ProfitabilityGraphBlockComponent.tsx`

**How it filters:**

- Converts `selectedPeriod` to period key: `getCurrentPeriodKey(selectedPeriod)`
- Gets: `contextFinancialData[periodKey]`
- Uses that data for profitability calculations

**Code Pattern:**

```typescript
const periodKey = getCurrentPeriodKey(selectedPeriod);
const data = contextFinancialData[periodKey] || [];
setCurrentPeriodData(data);
```

**Impact:** ✅ **FILTERS DATA** - Graph data filtered by selected period

---

### 15. Revenue Analysis Block

**File:** `app/finance-report/components/blocks/RevenueAnalysisBlockComponent.tsx`

**How it filters:**

- Uses `selectedPeriod` to determine which periods to show in charts
- Can show multiple periods, but uses selectedPeriod as reference point
- Filters account data by period keys

**Impact:** ⚠️ **PARTIALLY FILTERS** - Uses selectedPeriod as reference, but can show multiple periods

---

## Components That Do NOT Filter by selectedPeriod

### 1. Editable KPI Card Block

**File:** `app/finance-report/components/blocks/EditableKpiCardBlockComponent.tsx`

**How it works:**

- Uses `block.periodType` instead of `selectedPeriod`
- `periodType` can be: "this-month", "last-month", "this-quarter", or a specific period key
- Resolves period using: `resolvePeriodKey(block.periodType, dataSource)`
- **Does NOT use the cover page header period**

**Code Pattern:**

```typescript
const currentPeriodKey = useMemo(() => {
  if (!dataSource) return null;
  return resolvePeriodKey(block.periodType, dataSource); // Uses block.periodType, not selectedPeriod
}, [block.periodType, dataSource]);
```

**Impact:** ❌ **DOES NOT USE selectedPeriod** - Uses its own `block.periodType` setting

---

## Summary Statistics

| Category                                         | Count               |
| ------------------------------------------------ | ------------------- |
| **Components that filter by selectedPeriod**     | 15                  |
| **Components that use their own period setting** | 1 (EditableKpiCard) |
| **Total components analyzed**                    | 16                  |

---

## Common Patterns

### Pattern 1: Direct Period Key Conversion

Most components follow this pattern:

```typescript
const getCurrentPeriodKey = (period: SelectedPeriod): string => {
  const monthNames = ["january", "february", ..., "december"];
  let month: string;
  if (period.viewMode === "quarterly") {
    const quarterStartMonths = { 1: 0, 2: 3, 3: 6, 4: 9 };
    month = monthNames[quarterStartMonths[period.activeQuarter]];
  } else {
    month = monthNames[parseInt(period.month) - 1];
  }
  return `${month}-${period.year}`;
};

const currentPeriodKey = getCurrentPeriodKey(selectedPeriod);
const currentPeriodData = contextFinancialData[currentPeriodKey];
```

### Pattern 2: Data Lookup

All filtering components do:

```typescript
const periodData = contextFinancialData[periodKey] || [];
```

### Pattern 3: Statement Filtering

Many components also filter by statement type:

```typescript
const filteredData = periodData.filter(
  (item) =>
    item.statement === "income" ||
    item.statement === "balance" ||
    item.statement === "cashflow"
);
```

---

## Issues Identified

1. **Code Duplication:** The `getCurrentPeriodKey` function is duplicated in at least 15+ files with slight variations
2. **Inconsistent Behavior:** EditableKpiCard uses its own period setting, not the header period
3. **No Centralized Filtering:** Each component implements its own filtering logic
4. **Period Key Format:** All use the same format (`"september-2025"`), but conversion logic is duplicated

---

## Recommendations

1. **Centralize Period Key Conversion:** Create a single utility function for converting `SelectedPeriod` to period key
2. **Standardize Data Filtering:** Create a hook or utility that handles period-based data filtering
3. **Make Period Usage Explicit:** Document which components should use the header period vs. their own period settings
4. **Consider User Intent:** If the header period should only be a "reference" and not filter data, all these components need to be refactored

---

## Conclusion

**Current State:** The cover page header period (`selectedPeriod`) is actively used by 15 out of 16 analyzed components to filter the data they display. When a user sets the period to "Sep 2025", almost all financial blocks will show only data for that period.

**User Intent:** The user wants the header period to serve as a reference only, not to filter data. This means a major refactoring is needed to:

1. Remove period-based filtering from all these components
2. Allow each component to use its own period settings or show all available data
3. Keep the header period only for display/reference purposes

