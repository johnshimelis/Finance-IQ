"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { useNetSuiteInstance } from "./NetSuiteInstanceContext";

interface TokenData {
  access_token: string;
  expires_in: number;
  token_type: string;
  refreshed: boolean;
}

interface AuthContextType {
  token: TokenData | null;
  isLoading: boolean;
  error: string | null;
  refreshToken: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Global counter for NetSuite token refreshes
let netsuiteRefreshCount = 0;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { selectedInstance } = useNetSuiteInstance();
  const [token, setToken] = useState<TokenData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshInterval, setRefreshInterval] = useState<NodeJS.Timeout | null>(
    null
  );

  // Function to refresh token
  const refreshToken = useCallback(
    async (force: boolean = false): Promise<boolean> => {
      if (!selectedInstance || selectedInstance.id === "demo-instance") {
        console.log(
          `⚠️ [NETSUITE] Skipping refresh - no instance or demo instance`
        );
        return false;
      }

      netsuiteRefreshCount++;
      const timestamp = new Date().toISOString();
      console.log(
        `🔄 [NETSUITE] Token refresh #${netsuiteRefreshCount} at ${timestamp} (force: ${force}) for instance: ${selectedInstance.id}`
      );

      try {
        setIsLoading(true);
        setError(null);

        const response = await fetch("/api/auth/netsuite/refresh", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            instanceId: selectedInstance.id,
            force: force,
          }),
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          console.warn(
            `⚠️ [NETSUITE] Token refresh #${netsuiteRefreshCount} failed:`,
            result.error
          );
          // Don't throw error - just return false to indicate failure
          return false;
        }

        setToken(result.data);

        if (result.data.refreshed) {
          console.log(
            `✅ [NETSUITE] Token refreshed successfully #${netsuiteRefreshCount} at ${timestamp}`
          );
          // Broadcast to other tabs that token was refreshed
          if (typeof window !== "undefined" && window.BroadcastChannel) {
            const channel = new BroadcastChannel("netsuite-token-refresh");
            channel.postMessage({
              type: "TOKEN_REFRESHED",
              instanceId: selectedInstance.id,
              token: result.data,
            });
            channel.close();
          }
        } else {
          console.log(
            `ℹ️ [NETSUITE] Token refresh #${netsuiteRefreshCount} - token was still valid, no refresh needed`
          );
        }

        return true;
      } catch (err: any) {
        console.warn(
          `⚠️ [NETSUITE] Token refresh error #${netsuiteRefreshCount}:`,
          err.message || err
        );
        // Silently handle the error - don't set error state to avoid breaking the UI
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [selectedInstance]
  );

  // Function to get initial token
  const getInitialToken = useCallback(async () => {
    if (!selectedInstance || selectedInstance.id === "demo-instance") {
      console.log(
        `⚠️ [NETSUITE] Skipping initial token - no instance or demo instance`
      );
      setToken(null);
      return;
    }

    netsuiteRefreshCount++;
    const timestamp = new Date().toISOString();
    console.log(
      `🔄 [NETSUITE] Initial token fetch #${netsuiteRefreshCount} at ${timestamp} for instance: ${selectedInstance.id}`
    );

    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch("/api/auth/netsuite/refresh", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          instanceId: selectedInstance.id,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        console.log(
          `❌ [NETSUITE] Initial token fetch #${netsuiteRefreshCount} failed:`,
          result.error
        );
        throw new Error(result.error || "Failed to get token");
      }

      console.log(
        `✅ [NETSUITE] Initial token fetched successfully #${netsuiteRefreshCount} at ${timestamp}`
      );
      setToken(result.data);
    } catch (err: any) {
      console.warn(
        `⚠️ [NETSUITE] Get initial token error #${netsuiteRefreshCount}:`,
        err.message || err
      );
      // Silently handle the error - don't set error state to avoid breaking the UI
      // The app will continue to work, just without fresh NetSuite token
      setToken(null);
    } finally {
      setIsLoading(false);
    }
  }, [selectedInstance]);

  // Set up automatic refresh timer (55 minutes)
  useEffect(() => {
    if (!selectedInstance || selectedInstance.id === "demo-instance") {
      return;
    }

    // Clear existing interval
    if (refreshInterval) {
      clearInterval(refreshInterval);
    }

    // Get initial token
    getInitialToken();

    // Set up 55-minute refresh interval
    const interval = setInterval(() => {
      console.log(
        `🔄 [NETSUITE] Automatic token refresh triggered at ${new Date().toISOString()}`
      );
      refreshToken();
    }, 55 * 60 * 1000); // 55 minutes in milliseconds

    setRefreshInterval(interval);

    // Cleanup
    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [selectedInstance, getInitialToken, refreshToken]);

  // Listen for token refresh broadcasts from other tabs
  useEffect(() => {
    if (typeof window === "undefined" || !window.BroadcastChannel) {
      return;
    }

    const channel = new BroadcastChannel("netsuite-token-refresh");

    channel.onmessage = (event) => {
      const {
        type,
        instanceId: broadcastInstanceId,
        token: newToken,
      } = event.data;

      if (
        type === "TOKEN_REFRESHED" &&
        selectedInstance &&
        broadcastInstanceId === selectedInstance.id
      ) {
        console.log("Received token refresh from another tab");
        setToken(newToken);
      }
    };

    return () => {
      channel.close();
    };
  }, [selectedInstance]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (refreshInterval) {
        clearInterval(refreshInterval);
      }
    };
  }, [refreshInterval]);

  const value: AuthContextType = {
    token,
    isLoading,
    error,
    refreshToken,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
