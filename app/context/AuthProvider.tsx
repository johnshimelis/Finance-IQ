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
        return false;
      }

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
          throw new Error(result.error || "Token refresh failed");
        }

        setToken(result.data);

        if (result.data.refreshed) {
          console.log("Token refreshed successfully");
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
        }

        return true;
      } catch (err: any) {
        console.error("Token refresh error:", err);
        setError(err.message);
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
      setToken(null);
      return;
    }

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
        throw new Error(result.error || "Failed to get token");
      }

      setToken(result.data);
    } catch (err: any) {
      console.error("Get initial token error:", err);
      setError(err.message);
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
      console.log("Automatic token refresh triggered");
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
