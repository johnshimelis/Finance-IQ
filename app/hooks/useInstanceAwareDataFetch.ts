'use client'

import { useCallback, useEffect, useRef } from 'react'
import { useNetSuiteInstance } from '@/app/context/NetSuiteInstanceContext'
import { useDataFetch } from './useDataFetch'
import { useDataFetchOAuth2 } from './useDataFetchOAuth2'
import { useDataFetchHybrid } from './useDataFetchHybrid'

// Wrapper hook for useDataFetch that automatically uses selected instance
export function useInstanceAwareDataFetch<T>(options: any = {}) {
  const { selectedInstance } = useNetSuiteInstance()
  const { fetchData, data, loading, error, reset } = useDataFetch<T>(options)
  const lastInstanceId = useRef<string | null>(null)

  const instanceAwareFetchData = useCallback(async (params: any) => {
    if (!selectedInstance?.id) {
      console.warn('No NetSuite instance selected')
      return { success: false, error: 'No NetSuite instance selected' }
    }

    return fetchData({
      ...params,
      instanceId: selectedInstance.id
    })
  }, [fetchData, selectedInstance?.id])

  // Auto-refresh data when instance changes
  useEffect(() => {
    if (selectedInstance?.id && selectedInstance.id !== lastInstanceId.current) {
      lastInstanceId.current = selectedInstance.id
      console.log('Instance changed, clearing data for fresh fetch:', selectedInstance.id)
      reset() // Reset data to force fresh fetch
    }
  }, [selectedInstance?.id, reset])

  return {
    data,
    loading,
    error,
    fetchData: instanceAwareFetchData,
    selectedInstance,
    instanceId: selectedInstance?.id
  }
}

// Wrapper hook for useDataFetchOAuth2 that automatically uses selected instance
export function useInstanceAwareDataFetchOAuth2<T>(options: any = {}) {
  const { selectedInstance } = useNetSuiteInstance()
  const { fetchData, data, loading, error, reset } = useDataFetchOAuth2<T>(options)
  const lastInstanceId = useRef<string | null>(null)

  const instanceAwareFetchData = useCallback(async (params: any) => {
    if (!selectedInstance?.id) {
      console.warn('No NetSuite instance selected')
      return { success: false, error: 'No NetSuite instance selected' }
    }

    return fetchData({
      ...params,
      instanceId: selectedInstance.id
    })
  }, [fetchData, selectedInstance?.id])

  // Auto-refresh data when instance changes
  useEffect(() => {
    if (selectedInstance?.id && selectedInstance.id !== lastInstanceId.current) {
      lastInstanceId.current = selectedInstance.id
      console.log('Instance changed, clearing data for fresh fetch:', selectedInstance.id)
      reset() // Reset data to force fresh fetch
    }
  }, [selectedInstance?.id, reset])

  return {
    data,
    loading,
    error,
    fetchData: instanceAwareFetchData,
    selectedInstance,
    instanceId: selectedInstance?.id
  }
}

// Wrapper hook for useDataFetchHybrid that automatically uses selected instance
export function useInstanceAwareDataFetchHybrid<T>(options: any = {}) {
  const { selectedInstance } = useNetSuiteInstance()
  const { fetchData, data, loading, error, reset } = useDataFetchHybrid<T>(options)
  const lastInstanceId = useRef<string | null>(null)

  const instanceAwareFetchData = useCallback(async (params: any) => {
    if (!selectedInstance?.id) {
      console.warn('No NetSuite instance selected')
      return { success: false, error: 'No NetSuite instance selected' }
    }

    return fetchData({
      ...params,
      instanceId: selectedInstance.id
    })
  }, [fetchData, selectedInstance?.id])

  // Auto-refresh data when instance changes
  useEffect(() => {
    if (selectedInstance?.id && selectedInstance.id !== lastInstanceId.current) {
      lastInstanceId.current = selectedInstance.id
      console.log('Instance changed, clearing data for fresh fetch:', selectedInstance.id)
      reset() // Reset data to force fresh fetch
    }
  }, [selectedInstance?.id, reset])

  return {
    data,
    loading,
    error,
    fetchData: instanceAwareFetchData,
    selectedInstance,
    instanceId: selectedInstance?.id
  }
} 