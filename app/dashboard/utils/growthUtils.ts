// Helper for formatting currency values
export const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(value);
};

// Helper for formatting percentage values
export const formatPercentage = (value: number): string => {
  return `${value.toFixed(2)}%`;
};

// Interface for financial entries
interface FinancialEntry {
  balance: string;
  date: string;
  account_type: string;
  [key: string]: any;
}

// Calculate revenue from financial entries
export const calculateRevenue = (entries: FinancialEntry[]): number => {
  // Filter for entries with account_type containing "Income"
  const incomeEntries = entries.filter(entry => 
    entry.account_type?.toLowerCase?.().includes('income')
  );
  
  // Calculate sum of all balance values - as absolute value since revenue is typically negative in the books
  const totalRevenue = Math.abs(incomeEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + balance;
  }, 0));

  return totalRevenue;
};

// Calculate growth metrics
export const calculateGrowthMetrics = (
  currentPeriodData: FinancialEntry[], 
  previousPeriodData: FinancialEntry[] = []
) => {
  // Calculate current period revenue
  const currentRevenue = calculateRevenue(currentPeriodData);
  
  // Calculate previous period revenue
  const previousRevenue = previousPeriodData.length > 0 ? calculateRevenue(previousPeriodData) : 0;
  
  // Calculate revenue growth (handle case when no previous data exists)
  let revenueGrowth = 0;
  let revenueGrowthDirection = "up";
  let revenueGrowthStatus = "positive";
  
  if (previousPeriodData.length > 0 && previousRevenue > 0) {
    // Calculate growth percentage when previous data exists and has revenue
    revenueGrowth = ((currentRevenue - previousRevenue) / previousRevenue) * 100;
    revenueGrowthDirection = revenueGrowth >= 0 ? "up" : "down";
    revenueGrowthStatus = revenueGrowth >= 0 ? "positive" : "negative";
  } else {
    // For first month, set growth to 0% with neutral indicators
    revenueGrowth = 0;
    revenueGrowthDirection = "up"; // Default to up for better UI appearance
    revenueGrowthStatus = "positive"; // Default to positive for better UI appearancea
  }
  
  // Format values for display
  const formattedRevenue = formatCurrency(currentRevenue);
  const formattedRevenueGrowth = formatPercentage(revenueGrowth);
  
  return {
    revenue: currentRevenue,
    revenueFormatted: formattedRevenue,
    revenueGrowth: revenueGrowth,
    revenueGrowthFormatted: formattedRevenueGrowth,
    revenueGrowthDirection: revenueGrowthDirection,
    revenueGrowthStatus: revenueGrowthStatus,
    previousRevenue: previousRevenue
  };
}; 