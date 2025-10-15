import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/utils/supabase/client'
import { ForecastData, ForecastEntry } from '../components/ForecastTypes'

export function useForecastData(instanceId?: string) {
  const [userId, setUserId] = useState<string | null>(null)
  const [allFinancialData, setAllFinancialData] = useState<Record<string, any[]>>({})
  const [forecastData, setForecastData] = useState<ForecastData>({ entries: [], forecastPeriods: [] })
  const [isLoading, setIsLoading] = useState(true)
  const [dataError, setDataError] = useState<string | null>(null)
  const [dataSource, setDataSource] = useState<'forecast' | 'supabase' | 'loading'>('loading')
  const [isLoadingFromSavedForecast, setIsLoadingFromSavedForecast] = useState(false)
  const [allPeriods, setAllPeriods] = useState<string[]>([])
  const [historicalPeriods, setHistoricalPeriods] = useState<string[]>([])
  const [existingForecastedPeriods, setExistingForecastedPeriods] = useState<string[]>([])

  const supabase = createClient()

  const fetchUserAndFinancialData = useCallback(async () => {
    try {
      setIsLoading(true)
      setDataError(null)

      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      if (userError || !user) {
        throw new Error('User not authenticated')
      }
      setUserId(user.id)

      // First try to fetch saved forecast data (API returns { success, data })
      const forecastResponse = await fetch(`/api/forecast?userId=${user.id}`)
      if (forecastResponse.ok) {
        const json = await forecastResponse.json()
        if (json && json.success && json.data && typeof json.data === 'object') {
          console.log('📊 Loading saved forecast data:', json.data)
          setDataSource('forecast')
          setIsLoadingFromSavedForecast(true)
          setAllFinancialData(json.data)

          // Analyze the structure of saved data
          const allPeriodsFromData = Object.keys(json.data)
          const samplePeriod = allPeriodsFromData[0]
          const sampleData = json.data[samplePeriod] || []
          const historicalItemsInSample = sampleData.filter((item: any) => item.is_historical === true)
          const forecastedItemsInSample = sampleData.filter((item: any) => item.is_historical === false)
          
          console.log('📊 Historical Periods Analysis:', {
            allPeriodsFromData,
            samplePeriod,
            historicalItemsInSample: historicalItemsInSample.length,
            forecastedItemsInSample: forecastedItemsInSample.length,
            sampleHistoricalItems: historicalItemsInSample.slice(0, 3),
            sampleForecastedItems: forecastedItemsInSample.slice(0, 3)
          })
          
          return
        }
      }

      // Fallback to historical data
      console.log('📊 No saved forecast found, fetching historical data')
      setDataSource('supabase')
      setIsLoadingFromSavedForecast(false)
      
      const response = await fetch(`/api/financial-data?userId=${user.id}${instanceId ? `&instanceId=${instanceId}` : ''}`)
      if (!response.ok) {
        throw new Error('Failed to fetch financial data')
      }
      
      const userData = await response.json()
      if (!userData.data || !userData.data.financial_data) {
        throw new Error('No financial data available')
      }


      setAllFinancialData(userData.data.financial_data)
      
    } catch (error) {
      console.error('❌ Error fetching data:', error)
      setDataError(error instanceof Error ? error.message : 'Unknown error occurred')
    } finally {
      setIsLoading(false)
    }
  }, [supabase, instanceId])

  const convertFinancialDataToForecastData = useCallback((financialData: Record<string, any[]>): ForecastData => {
    if (!financialData || typeof financialData !== 'object' || Array.isArray(financialData)) {
      console.warn('⚠️ Invalid financial data structure:', financialData)
      return { entries: [], forecastPeriods: [] }
    }

    const entries: ForecastEntry[] = []
    const periods = Object.keys(financialData)
    
    console.log('📊 Converting financial data to forecast data:', {
      totalPeriods: periods.length,
      samplePeriod: periods[0],
      accountTypes: financialData[periods[0]]?.map((item: any) => item.account_type).slice(0, 5)
    })

    // Process each period
    periods.forEach(period => {
      const periodData = financialData[period]
      if (!Array.isArray(periodData)) return

      periodData.forEach((item: any) => {
        if (!item.account_name || !item.account_type) return

        // Check if entry already exists
        let existingEntry = entries.find(entry => 
          entry.accountName === item.account_name && 
          entry.accountType === item.account_type
        )

        if (!existingEntry) {
          existingEntry = {
            accountName: item.account_name,
            accountType: item.account_type,
            category: item.category || 'Unknown',
            historical: {},
            forecasted: {},
            forecastMethod: 'manual',
            classCode: item.class_code,
            normalBalance: item.normal_balance
          }
          entries.push(existingEntry)
        }

        // Add value to appropriate period (support both 'value' and 'balance' fields)
        const rawValue = item.value !== undefined ? item.value : item.balance
        const value = parseFloat(rawValue) || 0
        if (item.is_historical === true) {
          existingEntry.historical[period] = value
        } else {
          existingEntry.forecasted[period] = value
        }
      })
    })




    console.log('📊 Converted to forecast data:', {
      totalEntries: entries.length,
      sampleEntries: entries.slice(0, 3).map(entry => ({
        accountName: entry.accountName,
        accountType: entry.accountType,
        historicalPeriods: Object.keys(entry.historical).length,
        forecastedPeriods: Object.keys(entry.forecasted).length
      }))
    })

    // Determine forecast periods: any period whose entries have is_historical === false
    const forecastPeriods = periods.filter(period => {
      const data = financialData[period]
      return Array.isArray(data) && data.some((item: any) => item.is_historical === false)
    })

    return {
      entries,
      forecastPeriods
    }
  }, [])

  const getDataPeriods = useCallback(() => {
    if (!allFinancialData || Object.keys(allFinancialData).length === 0) {
      return { historicalPeriods: [], existingForecastedPeriods: [] }
    }

    const availablePeriods = Object.keys(allFinancialData)
    const historicalPeriods: string[] = []
    const existingForecastedPeriods: string[] = []

    console.log('🔍 getDataPeriods - Analyzing periods for historical vs forecasted classification')
    
    availablePeriods.forEach(period => {
      const periodData = allFinancialData[period]
      if (!Array.isArray(periodData)) return

      // Check if this period has any historical data
      const hasHistoricalData = periodData.some((item: any) => item.is_historical === true)
      const hasForecastedData = periodData.some((item: any) => item.is_historical === false)
      
      let isHistoricalPeriod = hasHistoricalData
      
      // If no explicit is_historical flag, use fallback logic
      if (!hasHistoricalData && !hasForecastedData) {
        // Fallback: assume it's historical if it's in the original data
        isHistoricalPeriod = true
      }

      if (isHistoricalPeriod) {
        historicalPeriods.push(period)
        console.log(`  ✅ ${period}: Classified as HISTORICAL (has is_historical=true items)`)
      } else {
        existingForecastedPeriods.push(period)
        console.log(`  📈 ${period}: Classified as FORECASTED (all items have is_historical=false)`)
      }
    })

    console.log('🔍 getDataPeriods - Final classification:', {
      historicalPeriods,
      existingForecastedPeriods,
      isLoadingFromSavedForecast
    })

    return { historicalPeriods, existingForecastedPeriods }
  }, [allFinancialData, isLoadingFromSavedForecast])

  // Update periods when data changes
  useEffect(() => {
    const { historicalPeriods: hist, existingForecastedPeriods: existing } = getDataPeriods()
    setHistoricalPeriods(hist)
    setExistingForecastedPeriods(existing)
    
    // Combine all periods
    const allPeriodsSet = new Set([...hist, ...existing])
    setAllPeriods(Array.from(allPeriodsSet).sort())
  }, [getDataPeriods])

  // Convert data when allFinancialData changes
  useEffect(() => {
    if (Object.keys(allFinancialData).length > 0) {
      const convertedData = convertFinancialDataToForecastData(allFinancialData)
      setForecastData(convertedData)
    }
  }, [allFinancialData, convertFinancialDataToForecastData])

  return {
    userId,
    allFinancialData,
    forecastData,
    isLoading,
    dataError,
    dataSource,
    isLoadingFromSavedForecast,
    allPeriods,
    historicalPeriods,
    existingForecastedPeriods,
    fetchUserAndFinancialData,
    setAllFinancialData,
    setForecastData
  }
} 
