import { useState, useEffect, useCallback } from 'react'
import { UserForecastSettings, CreateUserForecastSettings, UpdateUserForecastSettings, RecentHistory } from '@/types/forecast-settings'

interface UseForecastSettingsReturn {
  // State
  settings: UserForecastSettings | null
  isLoading: boolean
  error: string | null
  
  // Actions
  fetchSettings: () => Promise<void>
  createSettings: (settings: CreateUserForecastSettings) => Promise<boolean>
  updateSettings: (settings: UpdateUserForecastSettings) => Promise<boolean>
  updateLastForecast: (forecastData: {
    method: string
    periods: number
    statementType: string
    rangeType: string
  }) => Promise<boolean>
  

  // Utility functions
  getRecentHistory: () => RecentHistory
  getDefaultForecastMethod: () => string
  getDefaultStatementType: () => string
  getDefaultForecastPeriods: () => number
  getDefaultRangeType: () => string
  getDefaultGrowthRate: () => number
  getDefaultMovingAveragePeriods: () => number
  getDefaultSeasonality: () => string
  getDefaultFiscalYear: () => string
  getDefaultFiscalMonth: () => string
  getDefaultViewMode: () => string
  getDefaultStartPeriod: () => string
  getPreferredDataSource: () => string
  
  // Reset
  resetError: () => void
}

export function useForecastSettings(): UseForecastSettingsReturn {
  const [settings, setSettings] = useState<UserForecastSettings | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch user's forecast settings
  const fetchSettings = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    
    try {
      const response = await fetch('/api/user-forecast-settings', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      const result = await response.json()
      
      if (result.success) {
        setSettings(result.data)
      } else {
        setError(result.error || 'Failed to fetch forecast settings')
      }
    } catch (err) {
      console.error('Error fetching forecast settings:', err)
      setError('Failed to fetch forecast settings')
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Create new forecast settings
  const createSettings = useCallback(async (newSettings: CreateUserForecastSettings): Promise<boolean> => {
    setIsLoading(true)
    setError(null)
    
    try {
      const response = await fetch('/api/user-forecast-settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newSettings),
      })

      const result = await response.json()
      
      if (result.success) {
        setSettings(result.data)
        return true
      } else {
        setError(result.error || 'Failed to create forecast settings')
        return false
      }
    } catch (err) {
      console.error('Error creating forecast settings:', err)
      setError('Failed to create forecast settings')
      return false
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Update existing forecast settings
  const updateSettings = useCallback(async (updatedSettings: UpdateUserForecastSettings): Promise<boolean> => {
    setIsLoading(true)
    setError(null)
    
    try {
      const response = await fetch('/api/user-forecast-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedSettings),
      })

      const result = await response.json()
      
      if (result.success) {
        setSettings(result.data)
        return true
      } else {
        setError(result.error || 'Failed to update forecast settings')
        return false
      }
    } catch (err) {
      console.error('Error updating forecast settings:', err)
      setError('Failed to update forecast settings')
      return false
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Update last forecast information
  const updateLastForecast = useCallback(async (forecastData: {
    method: string
    periods: number
    statementType: string
    rangeType: string
  }): Promise<boolean> => {
    if (!settings) return false
    
    const updateData: UpdateUserForecastSettings = {
      user_id: settings.user_id,
      last_forecast_date: new Date().toISOString(),
      last_forecast_method: forecastData.method,
      last_forecast_periods: forecastData.periods,
      last_forecast_statement_type: forecastData.statementType,
      last_forecast_range_type: forecastData.rangeType,
    }
    
    return await updateSettings(updateData)
  }, [settings, updateSettings])

  // Utility functions to get default values
  const getDefaultForecastMethod = useCallback(() => {
    return settings?.default_forecast_method || 'growth'
  }, [settings])

  const getDefaultStatementType = useCallback(() => {
    return settings?.default_statement_type || 'all'
  }, [settings])

  const getDefaultForecastPeriods = useCallback(() => {
    return settings?.default_forecast_periods || 6
  }, [settings])

  const getDefaultRangeType = useCallback(() => {
    return settings?.default_range_type || 'monthly'
  }, [settings])

  const getDefaultGrowthRate = useCallback(() => {
    return settings?.default_growth_rate || 5.00
  }, [settings])

  const getDefaultMovingAveragePeriods = useCallback(() => {
    return settings?.default_moving_average_periods || 3
  }, [settings])

  const getDefaultSeasonality = useCallback(() => {
    return settings?.default_seasonality || 'monthly'
  }, [settings])

  const getDefaultFiscalYear = useCallback(() => {
    return settings?.default_fiscal_year || '2024/2025'
  }, [settings])

  const getDefaultFiscalMonth = useCallback(() => {
    return settings?.default_fiscal_month || 'Jul'
  }, [settings])

  const getDefaultViewMode = useCallback(() => {
    return settings?.default_view_mode || 'monthly'
  }, [settings])

  const getDefaultStartPeriod = useCallback(() => {
    return settings?.default_start_period || 'May 2025'
  }, [settings])

  const getPreferredDataSource = useCallback(() => {
    return settings?.preferred_data_source || 'supabase'
  }, [settings])

  // Get recent history in the format expected by the UI
  const getRecentHistory = useCallback((): RecentHistory => {
    if (!settings) {
      return {
        lastforecast: new Date().toISOString().split('T')[0],
        methodUsed: 'Growth Rate',
        numberOfMonths: '6',
        method: 'Growth Rate',
        months: 6,
        icon: '📊',
        description: 'Default settings'
      }
    }

    return {
      lastforecast: settings.last_forecast_date 
        ? new Date(settings.last_forecast_date).toISOString().split('T')[0]
        : new Date().toISOString().split('T')[0],
      methodUsed: settings.last_forecast_method || 'Growth Rate',
      numberOfMonths: settings.last_forecast_periods?.toString() || '6',
      method: settings.last_forecast_method || 'Growth Rate',
      months: settings.last_forecast_periods || 6,
      icon: '📊',
      description: 'Last forecast generated'
    }
  }, [settings])

  // Reset error state
  const resetError = useCallback(() => {
    setError(null)
  }, [])

  // Auto-fetch settings on mount
  useEffect(() => {
    fetchSettings()
  }, [fetchSettings])

  return {
    // State
    settings,
    isLoading,
    error,
    
    // Actions
    fetchSettings,
    createSettings,
    updateSettings,
    updateLastForecast,
    
    // Utility functions
    getRecentHistory,
    getDefaultForecastMethod,
    getDefaultStatementType,
    getDefaultForecastPeriods,
    getDefaultRangeType,
    getDefaultGrowthRate,
    getDefaultMovingAveragePeriods,
    getDefaultSeasonality,
    getDefaultFiscalYear,
    getDefaultFiscalMonth,
    getDefaultViewMode,
    getDefaultStartPeriod,
    getPreferredDataSource,
    
    // Reset
    resetError,
  }
} 