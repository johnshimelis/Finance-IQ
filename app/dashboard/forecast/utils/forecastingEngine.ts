// Cash Flow Forecasting Engine - Revenue-Based Approach
export interface CashFlowForecastConfig {
  // Revenue drivers
  revenueGrowthRates: Record<string, number> // period -> growth rate
  
  // Operating ratios (historical averages or targets)
  cogsAsPercentOfRevenue: number
  opexAsPercentOfRevenue: number
  
  // Working capital ratios
  accountsReceivableDays: number // Days sales outstanding
  inventoryTurnoverDays: number
  accountsPayableDays: number // Days payable outstanding
  
  // Non-cash adjustments
  depreciation: Record<string, number> // period -> depreciation amount
  amortization: Record<string, number> // period -> amortization amount
  
  // Manual overrides for specific items
  manualAdjustments: Record<string, Record<string, number>> // account -> period -> value
}

export interface CashFlowProjection {
  period: string
  
  // Operating Cash Flow Components
  revenue: number
  cogs: number
  grossProfit: number
  operatingExpenses: number
  ebit: number
  
  // Cash adjustments
  depreciation: number
  amortization: number
  workingCapitalChange: number
  
  // Working capital detail
  arChange: number
  inventoryChange: number
  apChange: number
  
  // Final cash flows
  operatingCashFlow: number
  investingCashFlow: number
  financingCashFlow: number
  netCashFlow: number
  
  // Supporting data
  revenueGrowthRate: number
  confidence: 'high' | 'medium' | 'low'
}

export class CashFlowForecastingEngine {
  private config: CashFlowForecastConfig
  private historicalData: any[]
  
  constructor(config: CashFlowForecastConfig, historicalData: any[]) {
    this.config = config
    this.historicalData = historicalData
  }
  
  /**
   * Generate cash flow forecasts for all periods
   */
  generateForecasts(periods: string[]): CashFlowProjection[] {
    const forecasts: CashFlowProjection[] = []
    
    for (const period of periods) {
      const forecast = this.forecastPeriod(period, forecasts)
      forecasts.push(forecast)
    }
    
    return forecasts
  }
  
  /**
   * Forecast a single period using revenue-based approach
   */
  private forecastPeriod(period: string, previousForecasts: CashFlowProjection[]): CashFlowProjection {
    // Get base revenue for this period
    const revenue = this.calculateRevenueForPeriod(period, previousForecasts)
    const revenueGrowthRate = this.config.revenueGrowthRates[period] || 0
    
    // Calculate P&L components using ratios
    const cogs = revenue * (this.config.cogsAsPercentOfRevenue / 100)
    const grossProfit = revenue - cogs
    const operatingExpenses = revenue * (this.config.opexAsPercentOfRevenue / 100)
    const ebit = grossProfit - operatingExpenses
    
    // Non-cash adjustments
    const depreciation = this.config.depreciation[period] || this.estimateDepreciation(period)
    const amortization = this.config.amortization[period] || 0
    
    // Working capital changes
    const workingCapitalChanges = this.calculateWorkingCapitalChanges(period, revenue, previousForecasts)
    
    // Operating cash flow
    const operatingCashFlow = ebit + depreciation + amortization + workingCapitalChanges.total
    
    // Investing and financing (start with zero, allow manual overrides)
    const investingCashFlow = this.getManualAdjustment('investing', period) || 0
    const financingCashFlow = this.getManualAdjustment('financing', period) || 0
    
    // Net cash flow
    const netCashFlow = operatingCashFlow + investingCashFlow + financingCashFlow
    
    return {
      period,
      revenue,
      cogs,
      grossProfit,
      operatingExpenses,
      ebit,
      depreciation,
      amortization,
      workingCapitalChange: workingCapitalChanges.total,
      arChange: workingCapitalChanges.ar,
      inventoryChange: workingCapitalChanges.inventory,
      apChange: workingCapitalChanges.ap,
      operatingCashFlow,
      investingCashFlow,
      financingCashFlow,
      netCashFlow,
      revenueGrowthRate,
      confidence: this.assessConfidence(period, revenueGrowthRate)
    }
  }
  
  /**
   * Calculate revenue for a period based on growth rates
   */
  private calculateRevenueForPeriod(period: string, previousForecasts: CashFlowProjection[]): number {
    const growthRate = this.config.revenueGrowthRates[period] || 0
    
    if (previousForecasts.length === 0) {
      // First period - use last historical revenue as base
      const lastHistoricalRevenue = this.getLastHistoricalRevenue()
      return lastHistoricalRevenue * (1 + growthRate / 100)
    }
    
    // Use previous forecast period as base
    const previousRevenue = previousForecasts[previousForecasts.length - 1].revenue
    return previousRevenue * (1 + growthRate / 100)
  }
  
  /**
   * Calculate working capital changes based on business ratios
   */
  private calculateWorkingCapitalChanges(period: string, revenue: number, previousForecasts: CashFlowProjection[]) {
    // Get previous period revenue for comparison
    const previousRevenue = previousForecasts.length > 0 
      ? previousForecasts[previousForecasts.length - 1].revenue 
      : this.getLastHistoricalRevenue()
    
    const revenueChange = revenue - previousRevenue
    
    // Calculate working capital changes using days outstanding ratios
    const arChange = -(revenueChange * this.config.accountsReceivableDays / 365) // Negative because increase in AR reduces cash
    const inventoryChange = -(revenueChange * this.config.inventoryTurnoverDays / 365) // Negative because increase reduces cash
    const apChange = (revenueChange * this.config.accountsPayableDays / 365) // Positive because increase in AP provides cash
    
    const total = arChange + inventoryChange + apChange
    
    return {
      total,
      ar: arChange,
      inventory: inventoryChange,
      ap: apChange
    }
  }
  
  /**
   * Estimate depreciation based on historical patterns or fixed asset base
   */
  private estimateDepreciation(period: string): number {
    // Get average historical depreciation
    const historicalDepreciation = this.historicalData
      .map(d => this.extractDepreciationFromData(d))
      .filter(d => d > 0)
    
    if (historicalDepreciation.length > 0) {
      return historicalDepreciation.reduce((sum, val) => sum + val, 0) / historicalDepreciation.length
    }
    
    return 0
  }
  
  /**
   * Get manual adjustment for specific categories
   */
  private getManualAdjustment(category: string, period: string): number {
    return this.config.manualAdjustments[category]?.[period] || 0
  }
  
  /**
   * Assess forecast confidence based on various factors
   */
  private assessConfidence(period: string, growthRate: number): 'high' | 'medium' | 'low' {
    // Simple confidence assessment - can be enhanced
    const periodIndex = this.getPeriodIndex(period)
    
    if (periodIndex <= 3 && Math.abs(growthRate) <= 20) return 'high'
    if (periodIndex <= 6 && Math.abs(growthRate) <= 40) return 'medium'
    return 'low'
  }
  
  /**
   * Get last historical revenue as baseline
   */
  private getLastHistoricalRevenue(): number {
    // Implementation depends on your historical data structure
    // This is a placeholder - replace with actual logic
    return 100000 // Default baseline
  }
  
  /**
   * Extract depreciation from historical data
   */
  private extractDepreciationFromData(data: any): number {
    // Implementation depends on your data structure
    return 0
  }
  
  /**
   * Get period index for confidence assessment
   */
  private getPeriodIndex(period: string): number {
    // Convert period to index (0-based)
    // Implementation depends on your period format
    return 0
  }
}

/**
 * Smart ratio calculator that analyzes historical data to suggest ratios
 */
export class HistoricalRatioAnalyzer {
  /**
   * Analyze historical data to calculate average ratios
   */
  static analyzeHistoricalRatios(historicalData: any[]): {
    cogsAsPercentOfRevenue: number
    opexAsPercentOfRevenue: number
    accountsReceivableDays: number
    inventoryTurnoverDays: number
    accountsPayableDays: number
  } {
    // Placeholder implementation - replace with actual analysis
    return {
      cogsAsPercentOfRevenue: 60, // 60% of revenue
      opexAsPercentOfRevenue: 25, // 25% of revenue
      accountsReceivableDays: 45,  // 45 days sales outstanding
      inventoryTurnoverDays: 30,   // 30 days inventory
      accountsPayableDays: 30      // 30 days payable outstanding
    }
  }
  
  /**
   * Calculate trend-adjusted ratios for more accurate forecasting
   */
  static calculateTrendAdjustedRatios(historicalData: any[], periods: number = 12): {
    ratios: any
    trends: any
    seasonality: any
  } {
    // Advanced ratio analysis with trends and seasonality
    // This would include statistical analysis of historical patterns
    return {
      ratios: this.analyzeHistoricalRatios(historicalData),
      trends: {}, // Trend analysis
      seasonality: {} // Seasonal patterns
    }
  }
} 

// Export the missing functions that are being imported
export interface ForecastMethod {
  type: string
  parameters?: Record<string, any>
}

/**
 * Generate forecast for any financial data
 */
export function generateForecast(
  historicalData: Record<string, any[]>, 
  forecastMethod: ForecastMethod, 
  forecastPeriods: number
): any[] {
  // Simple implementation - you can enhance this based on your needs
  const entries: any[] = []
  
  // Process each period in historical data
  Object.entries(historicalData).forEach(([period, data]) => {
    data.forEach((item: any) => {
      const entry = {
        accountName: item.account_name || item.accountName,
        accountType: item.account_type || item.accountType,
        category: item.category || 'Unknown',
        historical: { [period]: item.balance || item.value || 0 },
        forecasted: {} as Record<string, number>,
        forecastMethod: forecastMethod.type,
        growthRate: 0.05 // Default 5% growth
      }
      
      // Generate forecasted values for future periods
      const lastValue = item.balance || item.value || 0
      for (let i = 1; i <= forecastPeriods; i++) {
        const forecastPeriod = `period-${i}`
        entry.forecasted[forecastPeriod] = lastValue * Math.pow(1 + entry.growthRate, i)
      }
      
      entries.push(entry)
    })
  })
  
  return entries
}

/**
 * Generate cash flow forecast from P&L and Balance Sheet data
 */
export function forecastCashFlow(
  pnlForecasts: any[], 
  balanceSheetForecasts: any[], 
  forecastPeriods: number
): any[] {
  // Simple cash flow calculation
  const cashFlowEntries: any[] = []
  
  for (let i = 1; i <= forecastPeriods; i++) {
    const period = `period-${i}`
    
    // Calculate net income from P&L
    const netIncome = pnlForecasts.reduce((sum, entry) => {
      return sum + (entry.forecasted[period] || 0)
    }, 0)
    
    // Calculate working capital changes from Balance Sheet
    const workingCapitalChange = balanceSheetForecasts.reduce((sum, entry) => {
      return sum + (entry.forecasted[period] || 0)
    }, 0)
    
    cashFlowEntries.push({
      accountName: `Operating Cash Flow - ${period}`,
      accountType: 'Cash Flow',
      category: 'Operating Activities',
      historical: {},
      forecasted: { [period]: netIncome + workingCapitalChange },
      forecastMethod: 'cash-flow',
      growthRate: 0
    })
  }
  
  return cashFlowEntries
}

/**
 * Update balance sheet with P&L data
 */
export function forecastBalanceSheet(
  pnlForecasts: any[], 
  balanceSheetForecasts: any[], 
  forecastPeriods: number
): any[] {
  // Update balance sheet with net income impact
  const updatedBalanceSheet = [...balanceSheetForecasts]
  
  for (let i = 1; i <= forecastPeriods; i++) {
    const period = `period-${i}`
    
    // Calculate net income for this period
    const netIncome = pnlForecasts.reduce((sum, entry) => {
      return sum + (entry.forecasted[period] || 0)
    }, 0)
    
    // Add retained earnings entry
    updatedBalanceSheet.push({
      accountName: `Retained Earnings - ${period}`,
      accountType: 'Equity',
      category: 'Retained Earnings',
      historical: {},
      forecasted: { [period]: netIncome },
      forecastMethod: 'balance-sheet',
      growthRate: 0
    })
  }
  
  return updatedBalanceSheet
} 
