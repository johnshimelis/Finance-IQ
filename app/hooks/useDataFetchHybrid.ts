'use client';

import { useState, useCallback, useRef } from 'react';
import { getDataHybrid } from '../actions/getDataHybrid';
import { useNotificationSystem } from './useNotificationSystem';

interface UseDataFetchHybridOptions<T> {
  initialData?: T | null;
  onSuccess?: (data: T, authMethod?: 'oauth2') => void;
  onError?: (error: string) => void;
  disableAutoNotifications?: boolean; // Disable automatic error notifications
}

interface FetchParams {
  url: string;
  method?: 'GET' | 'POST';
  body?: any;
  revalidatePath?: string;
  headers?: Record<string, string>;
  backgroundOperation?: boolean;
  operationId?: string;
  instanceId?: string; // Optional instance ID to use specific NetSuite instance
}

export function useDataFetchHybrid<T>(options: UseDataFetchHybridOptions<T> = {}) {
  const [data, setData] = useState<T | null>(options.initialData || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastAuthMethod, setLastAuthMethod] = useState<'oauth2' | null>(null);
  const activeBackgroundOperations = useRef<Set<string>>(new Set());
  const { showNetSuiteError } = useNotificationSystem();

  const fetchData = useCallback(async ({
    url,
    method = 'POST',
    body,
    revalidatePath,
    headers,
    backgroundOperation = false,
    operationId,
    instanceId
  }: FetchParams) => {
    if (backgroundOperation && operationId) {
      activeBackgroundOperations.current.add(operationId);
    }

    if (!backgroundOperation) {
      setLoading(true);
      setError(null);          
    }

    try {
      const result = await getDataHybrid<T>({
        url,
        method,
        body,
        revalidatePath,
        headers,
        instanceId,
      });

      if (!backgroundOperation) {
        setLoading(false);
      }

      if (result.error) {
        if (backgroundOperation && operationId) {
          activeBackgroundOperations.current.delete(operationId);
        }

        // Handle NetSuite errors gracefully - don't set them as errors, just show notifications
        if (result.error.includes('NetSuite') || result.error.includes('netsuite')) {
          // Show NetSuite notification but don't treat as an error
          if (!backgroundOperation && !options.disableAutoNotifications) {
            showNetSuiteError(result.error);
          }
          // Don't call onError for NetSuite issues - they're handled gracefully
          return { success: false, error: null, isNetSuiteIssue: true };
        } else {
          // Handle other errors normally
          setError(result.error);
          
          if (!backgroundOperation && !options.disableAutoNotifications) {
            showNetSuiteError(result.error);
          }
          
          options.onError?.(result.error);
          return { success: false, error: result.error };
        }
      } else if (result.data) {
        setData(result.data);
        setLastAuthMethod(result.authMethod || null);
        options.onSuccess?.(result.data, result.authMethod);
        
        return { 
          success: true, 
          data: result.data,
          authMethod: result.authMethod,
          isBackgroundOperation: backgroundOperation,
          operationId
        };
      }
      
      if (backgroundOperation && operationId) {
        activeBackgroundOperations.current.delete(operationId);
      }
      
      return { success: false, error: 'No data returned' };
    } catch (err) {
      if (!backgroundOperation) {
        setLoading(false);
      }
      
      if (backgroundOperation && operationId) {
        activeBackgroundOperations.current.delete(operationId);
      }
      
      const errMsg = err instanceof Error ? err.message : 'An unknown error occurred';
      
      // Handle NetSuite errors gracefully - don't set them as errors, just show notifications
      if (errMsg.includes('NetSuite') || errMsg.includes('netsuite')) {
        // Show NetSuite notification but don't treat as an error
        if (!backgroundOperation && !options.disableAutoNotifications) {
          showNetSuiteError(errMsg);
        }
        // Don't call onError for NetSuite issues - they're handled gracefully
        return { success: false, error: null, isNetSuiteIssue: true };
      } else {
        // Handle other errors normally
        setError(errMsg);
        
        if (!backgroundOperation && !options.disableAutoNotifications) {
          showNetSuiteError(errMsg);
        }
        
        options.onError?.(errMsg);
        return { success: false, error: errMsg };
      }
    }
  }, [options]);    

  const reset = useCallback(() => {
    setData(options.initialData || null);
    setLoading(false);
    setError(null);
    setLastAuthMethod(null);
  }, [options.initialData]);

  const isBackgroundOperationActive = useCallback((operationId: string) => {
    return activeBackgroundOperations.current.has(operationId);
  }, []);

  const cancelBackgroundOperation = useCallback((operationId: string) => {
    activeBackgroundOperations.current.delete(operationId);
  }, []);

  return {
    data,
    loading,
    error,
    lastAuthMethod,
    fetchData,
    reset,
    isBackgroundOperationActive,
    cancelBackgroundOperation,
    activeBackgroundOperations: [...activeBackgroundOperations.current]
  };
} 