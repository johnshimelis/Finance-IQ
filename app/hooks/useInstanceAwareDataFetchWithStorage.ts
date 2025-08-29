'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useNetSuiteInstance } from '@/app/context/NetSuiteInstanceContext'
import { useDataFetch } from './useDataFetch'
import { useDataFetchOAuth2 } from './useDataFetchOAuth2'
import { useDataFetchHybrid } from './useDataFetchHybrid'

interface UseInstanceAwareDataFetchWithStorageOptions<T> {
  dataType: string // Type of data being fetched (e.g., 'accounts', 'classes', etc.)
  cacheEnabled?: boolean // Whether to use instance-specific caching
  cacheExpiryMinutes?: number // Cache expiry time in minutes
  autoRefreshOnInstanceChange?: boolean // Whether to auto-refresh when instance changes
  initialData?: T | null
  onSuccess?: (data: T) => void
  onError?: (error: string) => void
  disableAutoNotifications?: boolean
}

/**
 * Enhanced instance-aware data fetch hook with instance-specific storage
 */
export function useInstanceAwareDataFetchWithStorage<T>(
  options: UseInstanceAwareDataFetchWithStorageOptions<T>
) {
  const { selectedInstance } = useNetSuiteInstance()
  const { fetchData, data, loading, error, reset } = useDataFetch<T>(options)
  const lastInstanceId = useRef<string | null>(null)
  const [cachedData, setCachedData] = useState<T | null>(null)
  const [isUsingCache, setIsUsingCache] = useState(false)

  const instanceAwareFetchData = useCallback(async (params: any) => {
    if (!selectedInstance?.id) {
      console.warn('No NetSuite instance selected')
      return { success: false, error: 'No NetSuite instance selected' }
    }

    // Check cache first if enabled
    if (options.cacheEnabled && options.dataType) {
      try {
        const cacheKey = `${options.dataType}_${JSON.stringify(params)}`
        const cached = localStorage.getItem(`instance_cache_${selectedInstance.id}_${cacheKey}`)
        
        if (cached) {
          const { data: cachedData, timestamp } = JSON.parse(cached)
          const cacheAge = Date.now() - timestamp
          const cacheExpiry = (options.cacheExpiryMinutes || 60) * 60 * 1000
          
          if (cacheAge < cacheExpiry) {
            console.log('Using cached data for:', options.dataType)
            setCachedData(cachedData)
            setIsUsingCache(true)
            return { success: true, data: cachedData, fromCache: true }
          }
        }
      } catch (error) {
        console.warn('Cache retrieval failed:', error)
      }
    }

    // Fetch fresh data
    setIsUsingCache(false)
    const result = await fetchData({
      ...params,
      instanceId: selectedInstance.id
    })

    // Store in cache if successful and cache is enabled
    if (result.success && result.data && options.cacheEnabled && options.dataType) {
      try {
        const cacheKey = `${options.dataType}_${JSON.stringify(params)}`
        const cacheData = {
          data: result.data,
          timestamp: Date.now()
        }
        localStorage.setItem(`instance_cache_${selectedInstance.id}_${cacheKey}`, JSON.stringify(cacheData))
        console.log('Stored data in cache for:', options.dataType)
      } catch (error) {
        console.warn('Cache storage failed:', error)
      }
    }

    return result
  }, [fetchData, selectedInstance?.id, options])

  // Auto-refresh data when instance changes
  useEffect(() => {
    if (selectedInstance?.id && selectedInstance.id !== lastInstanceId.current) {
      lastInstanceId.current = selectedInstance.id
      console.log('Instance changed, clearing data for fresh fetch:', selectedInstance.id)
      reset() // Reset data to force fresh fetch
      setCachedData(null)
      setIsUsingCache(false)
      
      // Clear old cache entries for previous instance
      if (lastInstanceId.current) {
        try {
          const keys = Object.keys(localStorage)
          keys.forEach(key => {
            if (key.startsWith(`instance_cache_${lastInstanceId.current}_`)) {
              localStorage.removeItem(key)
            }
          })
        } catch (error) {
          console.warn('Cache cleanup failed:', error)
        }
      }
    }
  }, [selectedInstance?.id, reset])

  // Clear cache when component unmounts or instance changes
  useEffect(() => {
    return () => {
      if (selectedInstance?.id) {
        try {
          const keys = Object.keys(localStorage)
          keys.forEach(key => {
            if (key.startsWith(`instance_cache_${selectedInstance.id}_`)) {
              localStorage.removeItem(key)
            }
          })
        } catch (error) {
          console.warn('Cache cleanup failed:', error)
        }
      }
    }
  }, [selectedInstance?.id])

  return {
    data: cachedData || data,
    loading,
    error,
    fetchData: instanceAwareFetchData,
    selectedInstance,
    instanceId: selectedInstance?.id,
    isUsingCache,
    clearCache: () => {
      setCachedData(null)
      setIsUsingCache(false)
      if (selectedInstance?.id) {
        try {
          const keys = Object.keys(localStorage)
          keys.forEach(key => {
            if (key.startsWith(`instance_cache_${selectedInstance.id}_`)) {
              localStorage.removeItem(key)
            }
          })
        } catch (error) {
          console.warn('Cache cleanup failed:', error)
        }
      }
    }
  }
}

/**
 * Enhanced instance-aware OAuth2 data fetch hook with instance-specific storage
 */
export function useInstanceAwareDataFetchOAuth2WithStorage<T>(
  options: UseInstanceAwareDataFetchWithStorageOptions<T>
) {
  const { selectedInstance } = useNetSuiteInstance()
  const { fetchData, data, loading, error, reset } = useDataFetchOAuth2<T>(options)
  const lastInstanceId = useRef<string | null>(null)
  const [cachedData, setCachedData] = useState<T | null>(null)
  const [isUsingCache, setIsUsingCache] = useState(false)

  const instanceAwareFetchData = useCallback(async (params: any) => {
    if (!selectedInstance?.id) {
      console.warn('No NetSuite instance selected')
      return { success: false, error: 'No NetSuite instance selected' }
    }

    // Check cache first if enabled
    if (options.cacheEnabled && options.dataType) {
      try {
        const cacheKey = `${options.dataType}_${JSON.stringify(params)}`
        const cached = localStorage.getItem(`instance_cache_${selectedInstance.id}_${cacheKey}`)
        
        if (cached) {
          const { data: cachedData, timestamp } = JSON.parse(cached)
          const cacheAge = Date.now() - timestamp
          const cacheExpiry = (options.cacheExpiryMinutes || 60) * 60 * 1000
          
          if (cacheAge < cacheExpiry) {
            console.log('Using cached data for:', options.dataType)
            setCachedData(cachedData)
            setIsUsingCache(true)
            return { success: true, data: cachedData, fromCache: true }
          }
        }
      } catch (error) {
        console.warn('Cache retrieval failed:', error)
      }
    }

    // Fetch fresh data
    setIsUsingCache(false)
    const result = await fetchData({
      ...params,
      instanceId: selectedInstance.id
    })

    // Store in cache if successful and cache is enabled
    if (result.success && result.data && options.cacheEnabled && options.dataType) {
      try {
        const cacheKey = `${options.dataType}_${JSON.stringify(params)}`
        const cacheData = {
          data: result.data,
          timestamp: Date.now()
        }
        localStorage.setItem(`instance_cache_${selectedInstance.id}_${cacheKey}`, JSON.stringify(cacheData))
        console.log('Stored data in cache for:', options.dataType)
      } catch (error) {
        console.warn('Cache storage failed:', error)
      }
    }

    return result
  }, [fetchData, selectedInstance?.id, options])

  // Auto-refresh data when instance changes
  useEffect(() => {
    if (selectedInstance?.id && selectedInstance.id !== lastInstanceId.current) {
      lastInstanceId.current = selectedInstance.id
      console.log('Instance changed, clearing data for fresh fetch:', selectedInstance.id)
      reset() // Reset data to force fresh fetch
      setCachedData(null)
      setIsUsingCache(false)
    }
  }, [selectedInstance?.id, reset])

  return {
    data: cachedData || data,
    loading,
    error,
    fetchData: instanceAwareFetchData,
    selectedInstance,
    instanceId: selectedInstance?.id,
    isUsingCache,
    clearCache: () => {
      setCachedData(null)
      setIsUsingCache(false)
    }
  }
}

/**
 * Enhanced instance-aware hybrid data fetch hook with instance-specific storage
 */
export function useInstanceAwareDataFetchHybridWithStorage<T>(
  options: UseInstanceAwareDataFetchWithStorageOptions<T>
) {
  const { selectedInstance } = useNetSuiteInstance()
  const { fetchData, data, loading, error, reset } = useDataFetchHybrid<T>(options)
  const lastInstanceId = useRef<string | null>(null)
  const [cachedData, setCachedData] = useState<T | null>(null)
  const [isUsingCache, setIsUsingCache] = useState(false)

  const instanceAwareFetchData = useCallback(async (params: any) => {
    if (!selectedInstance?.id) {
      console.warn('No NetSuite instance selected')
      return { success: false, error: 'No NetSuite instance selected' }
    }

    // Check cache first if enabled
    if (options.cacheEnabled && options.dataType) {
      try {
        const cacheKey = `${options.dataType}_${JSON.stringify(params)}`
        const cached = localStorage.getItem(`instance_cache_${selectedInstance.id}_${cacheKey}`)
        
        if (cached) {
          const { data: cachedData, timestamp } = JSON.parse(cached)
          const cacheAge = Date.now() - timestamp
          const cacheExpiry = (options.cacheExpiryMinutes || 60) * 60 * 1000
          
          if (cacheAge < cacheExpiry) {
            console.log('Using cached data for:', options.dataType)
            setCachedData(cachedData)
            setIsUsingCache(true)
            return { success: true, data: cachedData, fromCache: true }
          }
        }
      } catch (error) {
        console.warn('Cache retrieval failed:', error)
      }
    }

    // Fetch fresh data
    setIsUsingCache(false)
    const result = await fetchData({
      ...params,
      instanceId: selectedInstance.id
    })

    // Store in cache if successful and cache is enabled
    if (result.success && result.data && options.cacheEnabled && options.dataType) {
      try {
        const cacheKey = `${options.dataType}_${JSON.stringify(params)}`
        const cacheData = {
          data: result.data,
          timestamp: Date.now()
        }
        localStorage.setItem(`instance_cache_${selectedInstance.id}_${cacheKey}`, JSON.stringify(cacheData))
        console.log('Stored data in cache for:', options.dataType)
      } catch (error) {
        console.warn('Cache storage failed:', error)
      }
    }

    return result
  }, [fetchData, selectedInstance?.id, options])

  // Auto-refresh data when instance changes
  useEffect(() => {
    if (selectedInstance?.id && selectedInstance.id !== lastInstanceId.current) {
      lastInstanceId.current = selectedInstance.id
      console.log('Instance changed, clearing data for fresh fetch:', selectedInstance.id)
      reset() // Reset data to force fresh fetch
      setCachedData(null)
      setIsUsingCache(false)
    }
  }, [selectedInstance?.id, reset])

  return {
    data: cachedData || data,
    loading,
    error,
    fetchData: instanceAwareFetchData,
    selectedInstance,
    instanceId: selectedInstance?.id,
    isUsingCache,
    clearCache: () => {
      setCachedData(null)
      setIsUsingCache(false)
    }
  }
} 