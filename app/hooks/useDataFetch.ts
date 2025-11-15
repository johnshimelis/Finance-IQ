'use client';

import { useState, useCallback, useRef } from 'react';
import { getDataOAuth2 } from '@/app/actions/getDataOAuth2';
import { useNotificationSystem } from '@/app/hooks/useNotificationSystem';

interface UseDataFetchOptions<T> {
  initialData?: T;
  onSuccess?: (data: T) => void;
  onError?: (error: string) => void;
  disableAutoNotifications?: boolean;
  source?: string;
}

interface FetchParams {
  url: string;
  method?: 'GET' | 'POST';
  body?: any;
  revalidatePath?: string;
  headers?: Record<string, string>;
  backgroundOperation?: boolean;
  operationId?: string;
  instanceId?: string;
}




export function useDataFetch<T>(options: UseDataFetchOptions<T> = {}) {
  const [data, setData] = useState<T | null>(options.initialData || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const activeBackgroundOperations = useRef<Set<string>>(new Set());
  const { showNetSuiteError, showDataFetchError, showConnectionStatus } = useNotificationSystem();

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
    console.log("🔄 [USE DATA FETCH] fetchData called", {
      url,
      method,
      instanceId,
      source: options.source || 'unknown',
      body: body ? JSON.stringify(body).substring(0, 200) : null,
      stackTrace: new Error().stack?.split('\n').slice(1, 6).join('\n'),
    });

    if (backgroundOperation && operationId) {
      activeBackgroundOperations.current.add(operationId);
    }

    if (!backgroundOperation) {
      setLoading(true);
      setError(null);
    }

    try {
      console.log("📡 [USE DATA FETCH] Calling getDataOAuth2 server action...");
      const result = await getDataOAuth2<T>({
        url,
        method,
        body,
        revalidatePath,
        headers,
        instanceId,
      });
      console.log("📡 [USE DATA FETCH] getDataOAuth2 result", {
        hasData: !!result.data,
        hasError: !!result.error,
        dataType: result.data ? typeof result.data : null,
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
            showNetSuiteError(result.error, options.source || 'data-fetch');
          }
          // Don't call onError for NetSuite issues - they're handled gracefully
          return { success: false, error: null, isNetSuiteIssue: true };
        } else {
          // Handle other errors normally
          setError(result.error);

          if (!backgroundOperation && !options.disableAutoNotifications) {
            if (result.error.includes('Failed to fetch') || result.error.includes('network')) {
              showDataFetchError(result.error, 'fetch data', options.source || 'data-fetch');
            } else if (result.error.includes('permission') || result.error.includes('access denied')) {
              showDataFetchError(result.error, 'access data', options.source || 'data-fetch');
            } else if (result.error.includes('timeout') || result.error.includes('request timeout')) {
              showDataFetchError(result.error, 'fetch data', options.source || 'data-fetch');
            } else {
              showDataFetchError(result.error, 'fetch data', options.source || 'data-fetch');
            }
          }

          options.onError?.(result.error);
          return { success: false, error: result.error };
        }
      } else if (result.data) {
        setData(result.data);

        // Show success notification for important operations
        if (!backgroundOperation && !options.disableAutoNotifications && options.source) {
          // Only show success for significant operations
          if (options.source.includes('financial') || options.source.includes('forecast')) {
            // Success notifications are handled by the calling component
          }
        }

        options.onSuccess?.(result.data);

        return {
          success: true,
          data: result.data,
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
          showNetSuiteError(errMsg, options.source || 'data-fetch');
        }
        // Don't call onError for NetSuite issues - they're handled gracefully
        return { success: false, error: null, isNetSuiteIssue: true };
      } else {
        // Handle other errors normally
        setError(errMsg);

        if (!backgroundOperation && !options.disableAutoNotifications) {
          if (errMsg.includes('Failed to fetch') || errMsg.includes('network')) {
            showDataFetchError(errMsg, 'fetch data', options.source || 'data-fetch');
          } else if (errMsg.includes('permission') || errMsg.includes('access denied')) {
            showDataFetchError(errMsg, 'access data', options.source || 'data-fetch');
          } else if (errMsg.includes('timeout') || errMsg.includes('request timeout')) {
            showDataFetchError(errMsg, 'fetch data', options.source || 'data-fetch');
          } else {
            showDataFetchError(errMsg, 'fetch data', options.source || 'data-fetch');
          }
        }

        options.onError?.(errMsg);
        return { success: false, error: errMsg };
      }
    }
  }, [options, showNetSuiteError, showDataFetchError, showConnectionStatus]);

  const reset = useCallback(() => {
    setData(options.initialData || null);
    setLoading(false);
    setError(null);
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
    fetchData,
    reset,
    isBackgroundOperationActive,
    cancelBackgroundOperation,
    activeBackgroundOperations: [...activeBackgroundOperations.current]
  };
}