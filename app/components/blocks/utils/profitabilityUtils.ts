interface IncomeEntry {
  balance: string;
  date: string;
  account_type: string;
  abbr?: string;
  statement?: string;
  [key: string]: any;
}

// ==================== REVENUE FUNCTIONS ====================

export const getRevenueEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  return entries.filter(entry => 
    entry.account_type?.toLowerCase?.().includes('income')
  );
};

export const calculateTotalRevenueBalance = (entries: IncomeEntry[]): number => {
  const revenueEntries = getRevenueEntries(entries);
  
  // Calculate sum of all balance values - make sure revenue is always positive
  const totalBalance = revenueEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + Math.abs(balance); // Always positive for revenue
  }, 0);

  return totalBalance;
};

// ==================== VARIABLE COSTS (COGS) FUNCTIONS ====================

export const getVariableCostEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  const cogsEntries = entries.filter(entry => 
    (entry.account_type?.toLowerCase?.().includes('cogs') || 
    entry.account_type?.toLowerCase?.().includes('cost of goods sold')) && 
    (
      entry.statement?.toLowerCase() === 'income statement' || // Include from Income Statement
      entry.statement === undefined || // For backward compatibility
      (entry.statement && entry.statement.toLowerCase() !== 'balance sheet') // Exclude from Balance Sheet
    )
  );
  
  return cogsEntries;
};

export const calculateTotalVariableCostBalance = (entries: IncomeEntry[]): number => {
  const variableCostEntries = getVariableCostEntries(entries);
  
  // Calculate sum of all balance values - make sure costs are always negative
  const totalBalance = variableCostEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum - Math.abs(balance); // Always negative for costs
  }, 0);

  return totalBalance;
};

// ==================== FIXED COSTS (EXPENSES) FUNCTIONS ====================

export const getFixedCostEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  return entries.filter(entry => 
    entry.account_type?.toLowerCase?.().includes('expense')
  );
};

export const calculateTotalFixedCostBalance = (entries: IncomeEntry[]): number => {
  const fixedCostEntries = getFixedCostEntries(entries);
  
  // Calculate sum of all balance values - make sure costs are always negative
  const totalBalance = fixedCostEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum - Math.abs(balance); // Always negative for costs
  }, 0);

  return totalBalance;
};

// ==================== PROFITABILITY CALCULATIONS ====================

export interface ProfitabilityMetrics {
  revenue: number;
  variableCosts: number;
  fixedCosts: number;
  totalCosts: number;
  grossProfit: number;
  operatingProfit: number;
  grossProfitMargin: number;
  operatingProfitMargin: number;
  contributionMargin: number;
  contributionMarginRatio: number;
  variableCostsRatio: number;
}

export const calculateProfitabilityMetrics = (entries: IncomeEntry[]): ProfitabilityMetrics => {
  console.log('=== PROFITABILITY CALCULATION START ===');
  console.log('Total entries received:', entries.length);
  
  // Calculate individual components
  const revenue = calculateTotalRevenueBalance(entries); // Always positive
  const variableCosts = calculateTotalVariableCostBalance(entries); // Always negative
  const fixedCosts = calculateTotalFixedCostBalance(entries); // Always negative
  const totalCosts = variableCosts + fixedCosts; // Sum of negative values = negative total
  
  // Calculate profitability metrics
  const grossProfit = revenue + variableCosts; // Revenue (positive) + Variable Costs (negative)
  const operatingProfit = revenue + totalCosts; // Revenue (positive) + Total Costs (negative)
  const contributionMargin = revenue + variableCosts; // Same as gross profit for this context
  
  // Calculate ratios (avoid division by zero)
  const grossProfitMargin = revenue !== 0 ? (grossProfit / revenue) * 100 : 0;
  const operatingProfitMargin = revenue !== 0 ? (operatingProfit / revenue) * 100 : 0;
  const contributionMarginRatio = revenue !== 0 ? (contributionMargin / revenue) * 100 : 0;
  
  // Log detailed breakdown
  console.log('--- REVENUE BREAKDOWN ---');
  const revenueEntries = getRevenueEntries(entries);
  console.log('Revenue entries count:', revenueEntries.length);
  console.log('Revenue entries:', revenueEntries.map(entry => ({
    account_type: entry.account_type,
    balance: entry.balance,
    statement: entry.statement
  })));
  console.log('Total Revenue (positive):', revenue);
  
  console.log('--- VARIABLE COSTS (COGS) BREAKDOWN ---');
  const variableCostEntries = getVariableCostEntries(entries);
  console.log('Variable cost entries count:', variableCostEntries.length);
  console.log('Variable cost entries:', variableCostEntries.map(entry => ({
    account_type: entry.account_type,
    balance: entry.balance,
    statement: entry.statement
  })));
  console.log('Total Variable Costs (negative):', variableCosts);
  
  console.log('--- FIXED COSTS (EXPENSES) BREAKDOWN ---');
  const fixedCostEntries = getFixedCostEntries(entries);
  console.log('Fixed cost entries count:', fixedCostEntries.length);
  console.log('Fixed cost entries:', fixedCostEntries.map(entry => ({
    account_type: entry.account_type,
    balance: entry.balance,
    statement: entry.statement
  })));
  console.log('Total Fixed Costs (negative):', fixedCosts);
  
  console.log('--- CALCULATED METRICS ---');
  console.log('Total Costs (negative):', totalCosts);
  console.log('Gross Profit (Revenue + Variable Costs):', grossProfit);
  console.log('Operating Profit (Revenue + Total Costs):', operatingProfit);
  console.log('Contribution Margin:', contributionMargin);
  console.log('Gross Profit Margin (%):', grossProfitMargin);
  console.log('Operating Profit Margin (%):', operatingProfitMargin);
  console.log('Contribution Margin Ratio (%):', contributionMarginRatio);
  
  // ============= DETAILED RATIO & MARGIN CALCULATIONS =============
  console.log('');
  console.log('🧮 === DETAILED CALCULATIONS BREAKDOWN ===');
  
  // Variable Costs Ratio Calculation
  console.log('');
  console.log('📊 VARIABLE COSTS RATIO CALCULATION:');
  console.log(`Formula: Variable Costs ÷ Revenue`);
  console.log(`Calculation: ${variableCosts} ÷ ${revenue}`);
  const variableCostsRatio = revenue !== 0 ? variableCosts / revenue : 0;
  console.log(`Result: ${variableCostsRatio}`);
  console.log(`Rounded to 2 decimals: ${variableCostsRatio.toFixed(2)}`);
  console.log(`Interpretation: For every $1 of revenue, there are $${Math.abs(variableCostsRatio).toFixed(2)} of variable costs`);
  console.log(`Display format: "${variableCostsRatio.toFixed(2)} per $ 1 of Revenue"`);
  console.log(`This ratio is calculated from ACTUAL DATABASE DATA - not hardcoded!`);
  
  // Gross Profit Margin Calculation
  console.log('');
  console.log('📊 GROSS PROFIT MARGIN CALCULATION:');
  console.log(`Formula: (Gross Profit ÷ Revenue) × 100`);
  console.log(`Step 1 - Gross Profit calculation:`);
  console.log(`  Revenue + Variable Costs = ${revenue} + (${variableCosts}) = ${grossProfit}`);
  console.log(`Step 2 - Margin calculation:`);
  console.log(`  (${grossProfit} ÷ ${revenue}) × 100 = ${grossProfitMargin.toFixed(2)}%`);
  console.log(`Interpretation: Gross profit represents ${grossProfitMargin.toFixed(2)}% of total revenue`);
  
  // Operating Profit Margin Calculation
  console.log('');
  console.log('📊 OPERATING PROFIT MARGIN CALCULATION:');
  console.log(`Formula: (Operating Profit ÷ Revenue) × 100`);
  console.log(`Step 1 - Operating Profit calculation:`);
  console.log(`  Revenue + Total Costs = ${revenue} + (${totalCosts}) = ${operatingProfit}`);
  console.log(`Step 2 - Margin calculation:`);
  console.log(`  (${operatingProfit} ÷ ${revenue}) × 100 = ${operatingProfitMargin.toFixed(2)}%`);
  console.log(`Interpretation: Operating profit represents ${operatingProfitMargin.toFixed(2)}% of total revenue`);
  
  // Contribution Margin Calculation
  console.log('');
  console.log('📊 CONTRIBUTION MARGIN CALCULATION:');
  console.log(`Formula: Revenue + Variable Costs (same as Gross Profit in this context)`);
  console.log(`Calculation: ${revenue} + (${variableCosts}) = ${contributionMargin}`);
  console.log(`This represents the amount available to cover fixed costs and profit`);
  
  // Contribution Margin Ratio Calculation
  console.log('');
  console.log('📊 CONTRIBUTION MARGIN RATIO CALCULATION:');
  console.log(`Formula: (Contribution Margin ÷ Revenue) × 100`);
  console.log(`Calculation: (${contributionMargin} ÷ ${revenue}) × 100 = ${contributionMarginRatio.toFixed(2)}%`);
  console.log(`Interpretation: ${contributionMarginRatio.toFixed(2)}% of each sales dollar contributes to covering fixed costs and profit`);
  
  // Additional insights
  console.log('');
  console.log('💡 INSIGHTS:');
  console.log(`• Variable Cost Ratio: ${Math.abs(variableCostsRatio * 100).toFixed(1)}% of revenue goes to variable costs`);
  console.log(`• Contribution Margin Ratio: ${contributionMarginRatio.toFixed(1)}% of revenue remains after variable costs`);
  console.log(`• Fixed Costs Coverage: $${Math.abs(fixedCosts).toLocaleString()} in fixed costs need to be covered`);
  if (contributionMargin > 0) {
    const breakevenRevenue = Math.abs(fixedCosts) / (contributionMarginRatio / 100);
    console.log(`• Breakeven Revenue Needed: $${breakevenRevenue.toLocaleString()}`);
    console.log(`• Current Revenue vs Breakeven: ${revenue > breakevenRevenue ? 'PROFITABLE' : 'NEEDS MORE REVENUE'}`);
  }
  
  console.log('🧮 === END DETAILED CALCULATIONS ===');
  console.log('');
  console.log('=== PROFITABILITY CALCULATION END ===');
  
  const metrics: ProfitabilityMetrics = {
    revenue,
    variableCosts,
    fixedCosts,
    totalCosts,
    grossProfit,
    operatingProfit,
    grossProfitMargin,
    operatingProfitMargin,
    contributionMargin,
    contributionMarginRatio,
    variableCostsRatio
  };
  
  return metrics;
};

// ==================== HELPER FUNCTIONS ====================

export const formatCurrency = (value: number): string => {
  return `$${value.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
};

export const formatPercentage = (value: number): string => {
  return `${value.toFixed(1)}%`;
};

// Function to calculate breakeven point
export const calculateBreakevenPoint = (fixedCosts: number, contributionMarginRatio: number): number => {
  if (contributionMarginRatio === 0) return 0;
  return fixedCosts / (contributionMarginRatio / 100);
};

// Function to calculate margin of safety
export const calculateMarginOfSafety = (actualRevenue: number, breakevenRevenue: number): number => {
  return actualRevenue - breakevenRevenue;
}; 