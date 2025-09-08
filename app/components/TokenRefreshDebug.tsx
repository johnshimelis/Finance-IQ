"use client";

import React, { useState } from "react";
import { useAuth } from "@/app/context/AuthProvider";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, CheckCircle, XCircle, Clock } from "lucide-react";

export default function TokenRefreshDebug() {
  const { selectedInstance } = useNetSuiteInstance();
  const { token, isLoading, error, refreshToken } = useAuth();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<string | null>(null);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const success = await refreshToken(true); // Force refresh for manual testing
      if (success) {
        setLastRefresh(new Date().toLocaleTimeString());
      }
    } catch (err) {
      console.error("Refresh failed:", err);
    } finally {
      setIsRefreshing(false);
    }
  };

  if (!selectedInstance || selectedInstance.id === "demo-instance") {
    return (
      <div className="p-4 border rounded-lg bg-gray-50">
        <p className="text-sm text-gray-600">
          Select a NetSuite instance to test token refresh
        </p>
      </div>
    );
  }

  const getStatus = () => {
    if (isLoading || isRefreshing)
      return {
        text: "Loading...",
        color: "bg-yellow-100 text-yellow-800",
        icon: <RefreshCw className="h-3 w-3 animate-spin" />,
      };
    if (error)
      return {
        text: "Error",
        color: "bg-red-100 text-red-800",
        icon: <XCircle className="h-3 w-3" />,
      };
    if (token)
      return {
        text: "Valid",
        color: "bg-green-100 text-green-800",
        icon: <CheckCircle className="h-3 w-3" />,
      };
    return {
      text: "No Token",
      color: "bg-gray-100 text-gray-800",
      icon: <Clock className="h-3 w-3" />,
    };
  };

  const status = getStatus();

  return (
    <div className="p-4 border rounded-lg bg-white shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-medium">Token Refresh Debug</h3>
        <Badge className={`${status.color} text-xs`}>
          <span className="flex items-center gap-1">
            {status.icon}
            {status.text}
          </span>
        </Badge>
      </div>

      <div className="space-y-2 text-xs">
        <div>
          <span className="text-gray-600">Instance:</span>{" "}
          {selectedInstance.netsuite_company}
        </div>
        {token && (
          <>
            <div>
              <span className="text-gray-600">Expires:</span> {token.expires_in}
              s
            </div>
            <div>
              <span className="text-gray-600">Type:</span> {token.token_type}
            </div>
          </>
        )}
        {error && (
          <div className="text-red-600">
            <span className="text-gray-600">Error:</span> {error}
          </div>
        )}
        {lastRefresh && (
          <div>
            <span className="text-gray-600">Last Refresh:</span> {lastRefresh}
          </div>
        )}
      </div>

      <Button
        size="sm"
        onClick={handleRefresh}
        disabled={isLoading || isRefreshing}
        className="w-full mt-3"
      >
        <RefreshCw
          className={`h-3 w-3 mr-1 ${
            isLoading || isRefreshing ? "animate-spin" : ""
          }`}
        />
        {isRefreshing ? "Refreshing..." : "Test Refresh"}
      </Button>
    </div>
  );
}
