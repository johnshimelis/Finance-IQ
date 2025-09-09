"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/app/context/AuthProvider";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  RefreshCw,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
} from "lucide-react";

export default function TokenRefreshTest() {
  const { selectedInstance } = useNetSuiteInstance();
  const { token, isLoading, error, refreshToken } = useAuth();
  const [refreshHistory, setRefreshHistory] = useState<
    Array<{
      timestamp: string;
      success: boolean;
      message: string;
    }>
  >([]);
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  // Add refresh event to history
  const addToHistory = (success: boolean, message: string) => {
    const newEntry = {
      timestamp: new Date().toLocaleTimeString(),
      success,
      message,
    };
    setRefreshHistory((prev) => [newEntry, ...prev.slice(0, 9)]); // Keep last 10 entries
  };

  // Manual refresh function
  const handleManualRefresh = async () => {
    setIsManualRefreshing(true);
    try {
      const success = await refreshToken(true); // Force refresh for manual testing
      if (success) {
        addToHistory(true, "Manual refresh successful");
      } else {
        addToHistory(false, "Manual refresh failed");
      }
    } catch (err: any) {
      addToHistory(false, `Manual refresh error: ${err.message}`);
    } finally {
      setIsManualRefreshing(false);
    }
  };

  // Monitor automatic refreshes
  useEffect(() => {
    if (token?.refreshed) {
      addToHistory(true, "Automatic refresh completed");
    }
  }, [token?.refreshed]);

  // Monitor errors
  useEffect(() => {
    if (error) {
      addToHistory(false, `Error: ${error}`);
    }
  }, [error]);

  if (!selectedInstance || selectedInstance.id === "demo-instance") {
    return (
      <Card className="w-full max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5" />
            Token Refresh Test
          </CardTitle>
          <CardDescription>
            Test the automatic token refresh system
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground">
            <AlertTriangle className="h-8 w-8 mx-auto mb-2" />
            <p>Please select a NetSuite instance to test token refresh</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const getTokenStatus = () => {
    if (isLoading || isManualRefreshing) return "loading";
    if (error) return "error";
    if (token) return "success";
    return "idle";
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "loading":
        return <RefreshCw className="h-4 w-4 animate-spin" />;
      case "error":
        return <XCircle className="h-4 w-4 text-red-500" />;
      case "success":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "loading":
        return "bg-yellow-100 text-yellow-800";
      case "error":
        return "bg-red-100 text-red-800";
      case "success":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const status = getTokenStatus();

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {/* Main Test Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5" />
            Token Refresh Test
          </CardTitle>
          <CardDescription>
            Test the automatic token refresh system for{" "}
            {selectedInstance.netsuite_company}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Current Status */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-3">
              {getStatusIcon(status)}
              <div>
                <p className="font-medium">Current Status</p>
                <p className="text-sm text-muted-foreground">
                  {status === "loading" && "Refreshing token..."}
                  {status === "error" && `Error: ${error}`}
                  {status === "success" && "Token is valid"}
                  {status === "idle" && "No token loaded"}
                </p>
              </div>
            </div>
            <Badge className={getStatusColor(status)}>
              {status.toUpperCase()}
            </Badge>
          </div>

          {/* Token Information */}
          {token && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 border rounded-lg">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Token Type
                </p>
                <p className="text-sm">{token.token_type}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Expires In
                </p>
                <p className="text-sm">{token.expires_in} seconds</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Last Refreshed
                </p>
                <p className="text-sm">{token.refreshed ? "Yes" : "No"}</p>
              </div>
            </div>
          )}

          {/* Manual Refresh Button */}
          <div className="flex gap-2">
            <Button
              onClick={handleManualRefresh}
              disabled={isLoading || isManualRefreshing}
              className="flex items-center gap-2"
            >
              <RefreshCw
                className={`h-4 w-4 ${
                  isLoading || isManualRefreshing ? "animate-spin" : ""
                }`}
              />
              {isManualRefreshing ? "Refreshing..." : "Manual Refresh"}
            </Button>
            <Button
              variant="outline"
              onClick={() => setRefreshHistory([])}
              disabled={refreshHistory.length === 0}
            >
              Clear History
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Refresh History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Refresh History
          </CardTitle>
          <CardDescription>
            Recent refresh attempts and automatic refreshes
          </CardDescription>
        </CardHeader>
        <CardContent>
          {refreshHistory.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              <Clock className="h-8 w-8 mx-auto mb-2" />
              <p>No refresh history yet</p>
            </div>
          ) : (
            <div className="space-y-2">
              {refreshHistory.map((entry, index) => (
                <div
                  key={index}
                  className={`flex items-center justify-between p-3 rounded-lg border ${
                    entry.success
                      ? "bg-green-50 border-green-200"
                      : "bg-red-50 border-red-200"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {entry.success ? (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-500" />
                    )}
                    <div>
                      <p className="text-sm font-medium">{entry.message}</p>
                      <p className="text-xs text-muted-foreground">
                        {entry.timestamp}
                      </p>
                    </div>
                  </div>
                  <Badge variant={entry.success ? "default" : "destructive"}>
                    {entry.success ? "Success" : "Failed"}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* System Information */}
      <Card>
        <CardHeader>
          <CardTitle>System Information</CardTitle>
          <CardDescription>
            Details about the automatic refresh system
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Instance ID
              </p>
              <p className="text-sm font-mono">{selectedInstance.id}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Company
              </p>
              <p className="text-sm">{selectedInstance.netsuite_company}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Role</p>
              <p className="text-sm">{selectedInstance.netsuite_role}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Entity
              </p>
              <p className="text-sm">{selectedInstance.netsuite_entity}</p>
            </div>
          </div>

          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <h4 className="text-sm font-medium text-blue-900 mb-2">
              How it works:
            </h4>
            <ul className="text-xs text-blue-800 space-y-1">
              <li>• Automatic refresh runs every 55 minutes</li>
              <li>• Manual refresh can be triggered anytime</li>
              <li>• Multi-tab coordination prevents duplicate refreshes</li>
              <li>• Banner shows refresh token expiry (7 days)</li>
              <li>• Access token expiry is handled automatically</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
