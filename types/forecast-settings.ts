export interface UserForecastSettings {
  id?: string | null
  user_id: string
  default_forecast_method: 'growth' | 'moving_average' | 'linear_regression' | 'seasonal'
  default_statement_type: 'all' | 'income_statement' | 'balance_sheet'
  default_forecast_periods: number
  default_range_type: 'monthly' | 'quarterly' | 'yearly'
  default_growth_rate: number
  default_moving_average_periods: number
  default_seasonality: 'monthly' | 'quarterly' | 'yearly'
  default_fiscal_year: string
  default_fiscal_month: string
  last_forecast_date?: string | null
  last_forecast_method?: string | null
  last_forecast_periods?: number | null
  last_forecast_statement_type?: string | null
  last_forecast_range_type?: string | null
  default_view_mode: 'monthly' | 'quarterly' | 'yearly'
  default_start_period: string
  preferred_data_source: 'supabase' | 'netsuite'
  created_at?: string
  updated_at?: string
}

export interface CreateUserForecastSettings {
  user_id: string
  default_forecast_method: 'growth' | 'moving_average' | 'linear_regression' | 'seasonal'
  default_statement_type: 'all' | 'income_statement' | 'balance_sheet'
  default_forecast_periods: number
  default_range_type: 'monthly' | 'quarterly' | 'yearly'
  default_growth_rate: number
  default_moving_average_periods: number
  default_seasonality: 'monthly' | 'quarterly' | 'yearly'
  default_fiscal_year: string
  default_fiscal_month: string
  default_view_mode: 'monthly' | 'quarterly' | 'yearly'
  default_start_period: string
  preferred_data_source: 'supabase' | 'netsuite'
}

export interface UpdateUserForecastSettings {
  id?: string
  user_id?: string
  default_forecast_method?: 'growth' | 'moving_average' | 'linear_regression' | 'seasonal'
  default_statement_type?: 'all' | 'income_statement' | 'balance_sheet'
  default_forecast_periods?: number
  default_range_type?: 'monthly' | 'quarterly' | 'yearly'
  default_growth_rate?: number
  default_moving_average_periods?: number
  default_seasonality?: 'monthly' | 'quarterly' | 'yearly'
  default_fiscal_year?: string
  default_fiscal_month?: string
  last_forecast_date?: string | null
  last_forecast_method?: string | null
  last_forecast_periods?: number | null
  last_forecast_statement_type?: string | null
  last_forecast_range_type?: string | null
  default_view_mode?: 'monthly' | 'quarterly' | 'yearly'
  default_start_period?: string
  preferred_data_source?: 'supabase' | 'netsuite'
}

export interface RecentHistory {
  lastforecast: string
  methodUsed: string
  numberOfMonths: string
  method: string
  months: number
  icon: string
  description: string
} 