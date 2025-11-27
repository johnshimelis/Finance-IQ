import {
  calculateTotalIncomeBalance,
  calculateTotalCOGSBalance,
  calculateTotalExpenseBalance,
  calculateTotalAccountsReceivableBalance,
  calculateTotalAccountsPayableBalance,
  calculateTotalInventoryBalance,
  calculateTotalFixedAssetsBalance,
  calculateTotalOtherCurrentAssetBalance,
  calculateTotalBankAccountBalance,
  calculateTotalShortTermDebtBalance,
  calculateTotalLongTermDebtBalance,
  calculateTotalCreditCardBalance,
  calculateTotalDeferredRevenueBalance,
  calculateTotalTaxLiabilityBalance,
  calculateTotalOtherCurrentLiabilitiesBalance,
  calculateTotalOtherNonCurrentAssetsBalance,
  calculateTotalCOGSDepreciationBalance,
  calculateTotalGeneralDepreciationBalance,
  calculateTotalAmortizationBalance,
  calculateTotalWorkInProgressBalance,
  calculateTotalOtherIncomeBalance,
  calculateTotalDividendsBalance,
  calculateTotalUnbilledReceivableBalance,
  calculateTotalIntangibleAssetsBalance
} from '@/app/dashboard/utils/cashFlowUtils';

// Base interface for financial data entry
export interface FinancialDataEntry {
  balance: string;
  date: string;
  account_type: string;
  abbr?: string;
  statement?: string;
  [key: string]: any;
}

// Interface for monthly financial data
export interface MonthlyFinancialData {
  [monthYear: string]: FinancialDataEntry[];
}

// Interface for calculated financial metrics
export interface FinancialMetrics {
  revenue: number;
  cogs: number;
  grossProfit: number;
  grossProfitMargin: number;
  expenses: number;
  operatingProfit: number;
  operatingProfitMargin: number;
  otherIncome: number;
  otherExpenses: number;
  netProfit: number;
  netProfitMargin: number;
  cashAndEquivalents: number;
  accountsReceivable: number;
  inventory: number;
  currentAssets: number;
  fixedAssets: number;
  totalAssets: number;
  accountsPayable: number;
  shortTermDebt: number;
  currentLiabilities: number;
  longTermDebt: number;
  totalLiabilities: number;
  equity: number;
  workingCapital: number;
  arDays: number;
  dso: number;
  cashConversionCycle: number;
  month: string;
  year: string;
  date: string;
}

/**
 * Calculate comprehensive financial metrics from a financial data set
 */
export function calculateFinancialMetrics(financialData: FinancialDataEntry[]): FinancialMetrics {
  // Calculate all basic metrics directly from the data
  const revenue = Math.abs(calculateTotalIncomeBalance(financialData));
  const cogsBasic = Math.abs(calculateTotalCOGSBalance(financialData));
  const cogsDepreciation = Math.abs(calculateTotalCOGSDepreciationBalance(financialData));
  const cogs = cogsBasic + cogsDepreciation;
  const expensesBasic = Math.abs(calculateTotalExpenseBalance(financialData));
  const generalDepreciation = Math.abs(calculateTotalGeneralDepreciationBalance(financialData));
  const amortization = Math.abs(calculateTotalAmortizationBalance(financialData));
  const expenses = expensesBasic + generalDepreciation + amortization;
  const otherIncome = Math.abs(calculateTotalOtherIncomeBalance(financialData));
  const otherExpenses = 0; // Placeholder for other expenses

  // Calculate profit metrics
  const grossProfit = revenue - cogs;
  const grossProfitMargin = revenue > 0 ? (grossProfit / revenue) * 100 : 0;
  const operatingProfit = grossProfit - expenses;
  const operatingProfitMargin = revenue > 0 ? (operatingProfit / revenue) * 100 : 0;
  const netProfit = operatingProfit + otherIncome - otherExpenses;
  const netProfitMargin = revenue > 0 ? (netProfit / revenue) * 100 : 0;

  // Calculate balance sheet metrics
  const cashAndEquivalents = Math.abs(calculateTotalBankAccountBalance(financialData));
  const accountsReceivable = Math.abs(calculateTotalAccountsReceivableBalance(financialData));
  const unbilledReceivables = Math.abs(calculateTotalUnbilledReceivableBalance(financialData));
  const inventory = Math.abs(calculateTotalInventoryBalance(financialData));
  const workInProgress = Math.abs(calculateTotalWorkInProgressBalance(financialData));
  const otherCurrentAssets = Math.abs(calculateTotalOtherCurrentAssetBalance(financialData));
  
  // Calculate asset totals
  const currentAssets = cashAndEquivalents + accountsReceivable + unbilledReceivables + 
                       inventory + workInProgress + otherCurrentAssets;
  
  const fixedAssets = Math.abs(calculateTotalFixedAssetsBalance(financialData));
  const intangibleAssets = Math.abs(calculateTotalIntangibleAssetsBalance(financialData));
  const otherNonCurrentAssets = Math.abs(calculateTotalOtherNonCurrentAssetsBalance(financialData));
  const totalAssets = currentAssets + fixedAssets + intangibleAssets + otherNonCurrentAssets;

  // Calculate liability metrics
  const accountsPayable = Math.abs(calculateTotalAccountsPayableBalance(financialData));
  const creditCardDebt = Math.abs(calculateTotalCreditCardBalance(financialData));
  const shortTermDebt = Math.abs(calculateTotalShortTermDebtBalance(financialData));
  const deferredRevenue = Math.abs(calculateTotalDeferredRevenueBalance(financialData));
  const taxLiability = Math.abs(calculateTotalTaxLiabilityBalance(financialData));
  const otherCurrentLiabilities = Math.abs(calculateTotalOtherCurrentLiabilitiesBalance(financialData));
  
  // Calculate liability totals
  const currentLiabilities = accountsPayable + creditCardDebt + shortTermDebt + 
                            deferredRevenue + taxLiability + otherCurrentLiabilities;
  
  const longTermDebt = Math.abs(calculateTotalLongTermDebtBalance(financialData));
  const totalLiabilities = currentLiabilities + longTermDebt;

  // Calculate equity (assets - liabilities)
  const equity = totalAssets - totalLiabilities;

  // Calculate working capital (current assets - current liabilities)
  const workingCapital = currentAssets - currentLiabilities;

  // Calculate efficiency ratios
  // AR Days = (Accounts Receivable / (Revenue / 365))
  const arDays = revenue > 0 ? Math.round((accountsReceivable / (revenue / 365)) * 100) / 100 : 45;
  
  // DSO = (Accounts Receivable / (Revenue / 30))
  const dso = revenue > 0 ? Math.round((accountsReceivable / (revenue / 30)) * 100) / 100 : 42;
  
  // Cash Conversion Cycle = DIO + DSO - DPO
  // DIO = Days Inventory Outstanding = (Inventory / (COGS / 365))
  const dio = cogs > 0 ? (inventory / (cogs / 365)) : 30;
  
  // DPO = Days Payable Outstanding = (AP / (COGS / 365))
  const dpo = cogs > 0 ? (accountsPayable / (cogs / 365)) : 25;
  
  const cashConversionCycle = Math.round((dio + dso - dpo) * 100) / 100;

  // Extract date information (assuming it's available in the data)
  let month = "01";
  let year = "2023";
  let date = "January 2023";
  
  if (financialData.length > 0 && financialData[0].date) {
    // Try to extract month/year from the date field if available
    const dateParts = financialData[0].date.split('-');
    if (dateParts.length === 2) {
      const monthStr = dateParts[0];
      year = dateParts[1];
      
      // Convert month name to number
      const monthNames = [
        'january', 'february', 'march', 'april', 'may', 'june',
        'july', 'august', 'september', 'october', 'november', 'december'
      ];
      
      const monthIndex = monthNames.findIndex(m => m === monthStr.toLowerCase());
      if (monthIndex !== -1) {
        month = (monthIndex + 1).toString().padStart(2, '0');
        date = `${monthStr.charAt(0).toUpperCase() + monthStr.slice(1)} ${year}`;
      }
    }
  }

  return {
    revenue,
    cogs,
    grossProfit,
    grossProfitMargin,
    expenses,
    operatingProfit,
    operatingProfitMargin,
    otherIncome,
    otherExpenses,
    netProfit,
    netProfitMargin,
    cashAndEquivalents,
    accountsReceivable,
    inventory,
    currentAssets,
    fixedAssets,
    totalAssets,
    accountsPayable,
    shortTermDebt,
    currentLiabilities,
    longTermDebt,
    totalLiabilities,
    equity,
    workingCapital,
    arDays,
    dso,
    cashConversionCycle,
    month,
    year,
    date
  };
}

/**
 * Calculate financial metrics for all months in the data
 */
export function calculateAllMonthlyMetrics(allFinancialData: MonthlyFinancialData): Record<string, FinancialMetrics> {
  const result: Record<string, FinancialMetrics> = {};
  
  // Process each month's data
  for (const [monthYear, data] of Object.entries(allFinancialData)) {
    result[monthYear] = calculateFinancialMetrics(data);
  }
  
  return result;
}

/**
 * Calculate year-to-date metrics for a specific month/year
 */
export function calculateYTDMetrics(
  allFinancialData: MonthlyFinancialData,
  targetMonth: string,
  targetYear: string
): FinancialMetrics | null {
  // Format target month to match the format in keys (e.g., "january")
  const monthNames = [
    'january', 'february', 'march', 'april', 'may', 'june',
    'july', 'august', 'september', 'october', 'november', 'december'
  ];
  
  const monthIndex = parseInt(targetMonth) - 1;
  if (monthIndex < 0 || monthIndex >= 12) return null;
  
  const targetMonthName = monthNames[monthIndex];
  
  // Get all months in the same year up to and including target month
  const relevantMonths = Object.keys(allFinancialData)
    .filter(key => {
      const [month, year] = key.split('-');
      if (year !== targetYear) return false;
      
      const monthIdx = monthNames.indexOf(month.toLowerCase());
      return monthIdx !== -1 && monthIdx <= monthIndex;
    });
  
  if (relevantMonths.length === 0) return null;
  
  // Combine financial data for all relevant months
  const combinedData: FinancialDataEntry[] = [];
  relevantMonths.forEach(monthKey => {
    combinedData.push(...allFinancialData[monthKey]);
  });
  
  // Calculate metrics for the combined data
  const metrics = calculateFinancialMetrics(combinedData);
  
  // Update date information to reflect this is YTD
  metrics.date = `YTD ${monthNames[monthIndex].charAt(0).toUpperCase() + monthNames[monthIndex].slice(1)} ${targetYear}`;
  
  return metrics;
}

/**
 * Calculate quarterly metrics
 */
export function calculateQuarterlyMetrics(
  allFinancialData: MonthlyFinancialData,
  quarter: 1 | 2 | 3 | 4,
  year: string
): FinancialMetrics | null {
  // Define month ranges for quarters
  const quarterMonths = {
    1: [0, 1, 2],    // Jan, Feb, Mar
    2: [3, 4, 5],    // Apr, May, Jun
    3: [6, 7, 8],    // Jul, Aug, Sep
    4: [9, 10, 11]   // Oct, Nov, Dec
  };
  
  const monthNames = [
    'january', 'february', 'march', 'april', 'may', 'june',
    'july', 'august', 'september', 'october', 'november', 'december'
  ];
  
  // Get months for the requested quarter
  const monthIndices = quarterMonths[quarter];
  
  // Get all months in the quarter
  const relevantMonths = Object.keys(allFinancialData)
    .filter(key => {
      const [month, yr] = key.split('-');
      if (yr !== year) return false;
      
      const monthIdx = monthNames.indexOf(month.toLowerCase());
      return monthIndices.includes(monthIdx);
    });
  
  if (relevantMonths.length === 0) return null;
  
  // Combine financial data for all months in the quarter
  const combinedData: FinancialDataEntry[] = [];
  relevantMonths.forEach(monthKey => {
    combinedData.push(...allFinancialData[monthKey]);
  });
  
  // Calculate metrics for the combined data
  const metrics = calculateFinancialMetrics(combinedData);
  
  // Update date information to reflect this is quarterly
  metrics.date = `Q${quarter} ${year}`;
  
  return metrics;
}

/**
 * Calculate yearly metrics
 */
export function calculateYearlyMetrics(
  allFinancialData: MonthlyFinancialData,
  year: string
): FinancialMetrics | null {
  // Get all months in the year
  const relevantMonths = Object.keys(allFinancialData)
    .filter(key => {
      const [, yr] = key.split('-');
      return yr === year;
    });
  
  if (relevantMonths.length === 0) return null;
  
  // Combine financial data for all months in the year
  const combinedData: FinancialDataEntry[] = [];
  relevantMonths.forEach(monthKey => {
    combinedData.push(...allFinancialData[monthKey]);
  });
  
  // Calculate metrics for the combined data
  const metrics = calculateFinancialMetrics(combinedData);
  
  // Update date information to reflect this is yearly
  metrics.date = `Annual ${year}`;
  
  return metrics;
}

/**
 * Generate DataPoint objects for charting from calculated metrics
 */
export function generateDataPointsFromMetrics(
  metrics: Record<string, FinancialMetrics>,
  metricId: string
): Array<{
  date: string;
  value: number;
  month: number;
  year: number;
  shortDate: string;
  isYearly?: boolean;
}> {
  const dataPoints = [];
  const monthAbbr = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  
  // Process each month's metrics and create data points
  for (const [monthYear, metric] of Object.entries(metrics)) {
    // Parse month and year
    const [monthName, yearStr] = monthYear.split('-');
    if (!monthName || !yearStr) continue;
    
    // Convert month name to index
    const monthNames = [
      'january', 'february', 'march', 'april', 'may', 'june',
      'july', 'august', 'september', 'october', 'november', 'december'
    ];
    
    const monthIndex = monthNames.findIndex(m => m === monthName.toLowerCase());
    if (monthIndex === -1) continue;
    
    const year = parseInt(yearStr);
    
    // Get the value for the requested metric
    let value = 0;
    if (metricId in metric) {
      value = (metric as any)[metricId];
    } else {
      console.warn(`Metric ${metricId} not found in data for ${monthYear}`);
      continue;
    }
    
    // Create the data point
    dataPoints.push({
      date: `${monthAbbr[monthIndex]} ${yearStr}`,
      value,
      month: monthIndex,
      year,
      shortDate: `${monthAbbr[monthIndex]} ${yearStr.substring(2, 4)}`,
      isYearly: false
    });
  }
  
  return dataPoints;
}

/**
 * Generate yearly summary data points
 */
export function generateYearlySummaries(
  allFinancialData: MonthlyFinancialData,
  metricId: string
): Array<{
  date: string;
  value: number;
  month: number;
  year: number;
  shortDate: string;
  isYearly: boolean;
}> {
  // Get all unique years in the data
  const years = new Set<string>();
  Object.keys(allFinancialData).forEach(key => {
    const [, year] = key.split('-');
    if (year) years.add(year);
  });
  
  const dataPoints = [];
  
  // Calculate yearly metrics for each year
  for (const year of Array.from(years).sort()) {
    const yearlyMetrics = calculateYearlyMetrics(allFinancialData, year);
    if (!yearlyMetrics) continue;
    
    // Get the value for the requested metric
    let value = 0;
    if (metricId in yearlyMetrics) {
      value = (yearlyMetrics as any)[metricId];
    } else {
      console.warn(`Metric ${metricId} not found in yearly data for ${year}`);
      continue;
    }
    
    // Create the yearly data point
    dataPoints.push({
      date: year,
      value,
      month: -1, // Special value to indicate yearly data
      year: parseInt(year),
      shortDate: year,
      isYearly: true
    });
  }
  
  return dataPoints;
}

/**
 * Generate all data points (monthly + yearly) for a metric
 */
export function generateAllDataPoints(
  allFinancialData: MonthlyFinancialData,
  metricId: string,
  includeYearly: boolean = true
): Array<{
  date: string;
  value: number;
  month: number;
  year: number;
  shortDate: string;
  isYearly?: boolean;
}> {
  // Calculate metrics for all months
  const monthlyMetrics = calculateAllMonthlyMetrics(allFinancialData);
  
  // Generate monthly data points
  const monthlyDataPoints = generateDataPointsFromMetrics(monthlyMetrics, metricId);
  
  // Generate yearly data points if requested
  const yearlyDataPoints = includeYearly 
    ? generateYearlySummaries(allFinancialData, metricId)
    : [];
  
  // Combine and sort all data points
  const allDataPoints = [...monthlyDataPoints, ...yearlyDataPoints];
  
  // Sort by year and month (yearly data comes before monthly)
  return allDataPoints.sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    if (a.month === -1) return -1; // Yearly data first
    if (b.month === -1) return 1;
    return a.month - b.month;
  });
} 