// Types for forecasting data
export interface ForecastEntry {
  accountName: string
  accountType: string
  category: string
  historical: Record<string, number> // monthYear -> value
  forecasted: Record<string, number> // monthYear -> forecasted value
  forecastMethod: 'manual' | 'growth' | 'statistical' | 'revenue-driven'
  growthRate?: number
  classCode?: string
  normalBalance?: string
}




export interface ForecastData {
  entries: ForecastEntry[]
  forecastPeriods: string[] // Array of future month-year strings
}

export type ActiveTab = 'profit-loss' | 'balance-sheet' | 'cash-flow'
export type RangeType = 'monthly' | 'quarterly' | 'yearly'
export type ForecastView = 'forecast' | 'settings' | 'help'

export interface CellData {
  accountName: string
  accountType: string
  period: string
  value: number
  isHistorical: boolean
}





export interface SelectedAccount {
  name: string
  type: string
  category: string
  historical: Record<string, number>
  forecasted: Record<string, number>
  forecastMethod: 'manual' | 'growth' | 'statistical' | 'revenue-driven'
  growthRate?: number
}




export interface ClassifiedAccount {
  accountName: string
  accountType: string
  category: string
  classCode: string
  normalBalance: string
} 