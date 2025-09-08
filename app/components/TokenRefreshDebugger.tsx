"use client";

import React, { useState, useEffect } from "react";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { createClient } from "@/utils/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, Database, Eye } from "lucide-react";

interface TokenData {
  id: string;
  access_token: string;
  refresh_token: string;
  expires_in: number;
  updated_at: string;
  created_at: string;
  netsuite_company: string;
  netsuite_role: string;
}

export default function TokenRefreshDebugger() {
  const { selectedInstance } = useNetSuiteInstance();
  const [tokenData, setTokenData] = useState<TokenData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [lastChecked, setLastChecked] = useState<string | null>(null);

  const fetchTokenData = async () => {
    if (!selectedInstance || selectedInstance.id === "demo-instance") {
      return;
    }

    setIsLoading(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      const { data, error } = await supabase
        .from("user_netsuite_tokens")
        .select("*")
        .eq("id", selectedInstance.id)
        .eq("user_id", user.id)
        .single();

      if (error) {
        console.error("Error fetching token data:", error);
        return;
      }

      setTokenData(data);
      setLastChecked(new Date().toLocaleTimeString());
    } catch (err) {
      console.error("Error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTokenData();
  }, [selectedInstance]);

  if (!selectedInstance || selectedInstance.id === "demo-instance") {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Database Token Debugger
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Select a NetSuite instance to debug
          </p>
        </CardContent>
      </Card>
    );
  }

  const getTokenAge = () => {
    if (!tokenData) return null;
    const age = Date.now() - new Date(tokenData.updated_at).getTime();
    return Math.round(age / 1000);
  };

  const getTimeUntilExpiry = () => {
    if (!tokenData) return null;
    const age = Date.now() - new Date(tokenData.updated_at).getTime();
    const timeUntilExpiry = tokenData.expires_in * 1000 - age;
    return Math.round(timeUntilExpiry / 1000);
  };

  const getTokenPreview = (token: string) => {
    return token
      ? `${token.substring(0, 20)}...${token.substring(token.length - 10)}`
      : "N/A";
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="h-5 w-5" />
          Database Token Debugger
        </CardTitle>
        <CardDescription>
          Real-time view of token data in the database
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Button
            onClick={fetchTokenData}
            disabled={isLoading}
            size="sm"
            className="flex items-center gap-2"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
            />
            {isLoading ? "Loading..." : "Refresh Data"}
          </Button>
          {lastChecked && (
            <Badge variant="outline">Last checked: {lastChecked}</Badge>
          )}
        </div>

        {tokenData ? (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Instance ID
                </p>
                <p className="text-sm font-mono">{tokenData.id}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Company
                </p>
                <p className="text-sm">{tokenData.netsuite_company}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Role
                </p>
                <p className="text-sm">{tokenData.netsuite_role}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Expires In
                </p>
                <p className="text-sm">{tokenData.expires_in} seconds</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Updated At
                </p>
                <p className="text-sm">
                  {new Date(tokenData.updated_at).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Created At
                </p>
                <p className="text-sm">
                  {new Date(tokenData.created_at).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Token Age
                </p>
                <p className="text-sm">{getTokenAge()} seconds ago</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Time Until Expiry
                </p>
                <p className="text-sm">{getTimeUntilExpiry()} seconds</p>
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Access Token
              </p>
              <p className="text-xs font-mono bg-gray-100 p-2 rounded break-all">
                {getTokenPreview(tokenData.access_token)}
              </p>
            </div>

            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Refresh Token
              </p>
              <p className="text-xs font-mono bg-gray-100 p-2 rounded break-all">
                {getTokenPreview(tokenData.refresh_token)}
              </p>
            </div>
          </div>
        ) : (
          <div className="text-center text-muted-foreground py-4">
            <Eye className="h-8 w-8 mx-auto mb-2" />
            <p>No token data found</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
