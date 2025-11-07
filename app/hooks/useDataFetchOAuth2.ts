"use client";

import { useState, useCallback, useRef } from "react";
import { getDataOAuth2 } from "../actions/getDataOAuth2";
import { useNotificationSystem } from "./useNotificationSystem";

interface UseDataFetchOAuth2Options<T> {
  initialData?: T | null;
  onSuccess?: (data: T) => void;
  onError?: (error: string) => void;
  disableAutoNotifications?: boolean; // Disable automatic error notifications
}

interface FetchParams {
  url: string;
  method?: "GET" | "POST";
  body?: any;
  revalidatePath?: string;
  headers?: Record<string, string>;
  backgroundOperation?: boolean;
  operationId?: string;
  instanceId?: string; // Optional instance ID to use specific NetSuite instance
}

export function useDataFetchOAuth2<T>(
  options: UseDataFetchOAuth2Options<T> = {}
) {
  const [data, setData] = useState<T | null>(options.initialData || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const activeBackgroundOperations = useRef<Set<string>>(new Set());
  const { showNetSuiteError } = useNotificationSystem();

  const fetchData = useCallback(
    async ({
      url,
      method = "POST",
      body,
      revalidatePath,
      headers,
      backgroundOperation = false,
      operationId,
      instanceId,
    }: FetchParams) => {
      if (backgroundOperation && operationId) {
        activeBackgroundOperations.current.add(operationId);
      }

      if (!backgroundOperation) {
        setLoading(true);
        setError(null);
      }

      try {
        const result = await getDataOAuth2<T>({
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
          // Exception: 403 errors (REST Web Services not enabled) should still trigger onError
          const is403Error = result.error.includes(
            "REST Web Services not enabled"
          );

          if (
            (result.error.includes("NetSuite") ||
              result.error.includes("netsuite")) &&
            !is403Error
          ) {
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
          options.onSuccess?.(result.data);

          return {
            success: true,
            data: result.data,
            isBackgroundOperation: backgroundOperation,
            operationId,
          };
        }

        if (backgroundOperation && operationId) {
          activeBackgroundOperations.current.delete(operationId);
        }

        return { success: false, error: "No data returned" };
      } catch (err) {
        if (!backgroundOperation) {
          setLoading(false);
        }

        if (backgroundOperation && operationId) {
          activeBackgroundOperations.current.delete(operationId);
        }

        const errMsg =
          err instanceof Error ? err.message : "An unknown error occurred";

        // Handle NetSuite errors gracefully - don't set them as errors, just show notifications
        // Exception: 403 errors (REST Web Services not enabled) should still trigger onError
        const is403Error = errMsg.includes("REST Web Services not enabled");

        if (
          (errMsg.includes("NetSuite") || errMsg.includes("netsuite")) &&
          !is403Error
        ) {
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
    },
    [options]
  );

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
    activeBackgroundOperations: [...activeBackgroundOperations.current],
  };
}
