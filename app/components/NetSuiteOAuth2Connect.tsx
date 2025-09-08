"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { createClient } from "@/utils/supabase/client";

interface NetSuiteConnection {
  id: string;
  netsuite_company: string;
  netsuite_role: string;
  netsuite_entity: string;
  created_at: string;
  updated_at: string;
}

export default function NetSuiteOAuth2Connect() {
  const [loading, setLoading] = useState(false);
  const [connections, setConnections] = useState<NetSuiteConnection[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    checkExistingConnections();
  }, []);

  const checkExistingConnections = async () => {
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      const { data, error } = await supabase
        .from("user_netsuite_tokens")
        .select(
          "id, netsuite_company, netsuite_role, netsuite_entity, created_at, updated_at"
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (data && !error) {
        setConnections(data);
      }
    } catch (err) {
      console.error("Error checking connections:", err);
    }
  };

  const handleConnect = async () => {
    setLoading(true);
    setError(null);

    try {
      // Redirect to the authorization endpoint with return URL
      const params = new URLSearchParams({
        returnTo: "/dashboard/settings",
      });
      window.location.href = `/api/auth/netsuite/authorize?${params.toString()}`;
    } catch (err) {
      setError("Failed to initiate NetSuite connection");
      setLoading(false);
    }
  };

  const handleDisconnect = async (connectionId: string) => {
    if (
      !confirm("Are you sure you want to disconnect this NetSuite instance?")
    ) {
      return;
    }

    try {
      const supabase = createClient();

      const { error } = await supabase
        .from("user_netsuite_tokens")
        .delete()
        .eq("id", connectionId);

      if (!error) {
        setConnections((prev) =>
          prev.filter((conn) => conn.id !== connectionId)
        );
      } else {
        setError("Failed to disconnect NetSuite instance");
      }
    } catch (err) {
      setError("Failed to disconnect NetSuite instance");
    }
  };

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <span className="text-lg">NetSuite Integration</span>
        </CardTitle>
        <CardDescription>
          Connect your NetSuite accounts to access financial data
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          </div>
        )}

        {connections.length > 0 ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
              <div className="w-2 h-2 bg-green-50 dark:bg-green-900/200 rounded-full"></div>
              <span className="text-sm font-medium">
                {connections.length} NetSuite instance
                {connections.length > 1 ? "s" : ""} connected
              </span>
            </div>

            <div className="space-y-3">
              {connections.map((connection) => (
                <div key={connection.id} className="bg-muted p-3 rounded-md">
                  <div className="flex justify-between items-start">
                    <div className="space-y-2 flex-1">
                      <div className="text-xs text-muted-foreground">
                        <strong>Company:</strong>{" "}
                        {connection.netsuite_company || "Not specified"}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        <strong>Role:</strong>{" "}
                        {connection.netsuite_role || "Not specified"}
                      </div>
                      {connection.netsuite_entity && (
                        <div className="text-xs text-muted-foreground">
                          <strong>Entity:</strong> {connection.netsuite_entity}
                        </div>
                      )}
                      <div className="text-xs text-muted-foreground">
                        <strong>Connected:</strong>{" "}
                        {new Date(connection.created_at).toLocaleDateString()}
                      </div>
                    </div>

                    <Button
                      onClick={() => handleDisconnect(connection.id)}
                      variant="outline"
                      size="sm"
                      className="text-red-600 dark:text-red-400 border-red-200 dark:border-red-800 hover:bg-red-50 dark:bg-red-900/20"
                    >
                      Disconnect
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-center py-6">
            <p className="text-sm text-muted-foreground mb-4">
              No NetSuite instances connected
            </p>
          </div>
        )}

        <Button
          onClick={handleConnect}
          disabled={loading}
          className="w-full bg-[#0074C7] hover:bg-[#0074C7]/90"
        >
          {loading ? "Connecting..." : "Add NetSuite Connection"}
        </Button>
      </CardContent>
    </Card>
  );
}
