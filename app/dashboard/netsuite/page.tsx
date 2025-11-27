"use client";

import { useState, useEffect, useCallback } from "react";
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
  CheckCircle,
  AlertCircle,
  ExternalLink,
  Download,
  Upload,
  RefreshCw,
} from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import Navbar from "@/components/navbar2";
import { toast } from "sonner";
import { useDataFetch } from "@/app/hooks/useDataFetch";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import DuplicateInstanceModal from "@/app/components/DuplicateInstanceModal";
interface NetSuiteConnection {
  id: string;
  netsuite_company: string;
  netsuite_role: string;
  created_at: string;
  updated_at: string;
}

interface SyncedData {
  accounts?: any[];
  classes?: any[];
  departments?: any[];
  locations?: any[];
  subsidiaries?: any[];
  financials?: any[];
}

export default function NetSuitePage() {
  const [loading, setLoading] = useState(false);
  const [connection, setConnection] = useState<NetSuiteConnection | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [syncedData, setSyncedData] = useState<SyncedData>({});
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const { selectedInstance } = useNetSuiteInstance();
  const { fetchData } = useDataFetch<any>({
    onSuccess: (response) => {
      console.log("Data fetched successfully:", response);
    },
    onError: (error) => {
      console.error("Error fetching data:", error);
      toast.error("Failed to fetch data from NetSuite");
    },
  });

  useEffect(() => {
    checkExistingConnection();
    loadSyncedData();
    handleUrlParams();
  }, []);

  const handleUrlParams = () => {
    const urlParams = new URLSearchParams(window.location.search);
    const success = urlParams.get("success");
    const error = urlParams.get("error");

    if (success === "netsuite_connected") {
      toast.success("NetSuite account connected successfully!");
      // Clean up URL
      window.history.replaceState({}, "", "/dashboard/netsuite");
    }

    if (error) {
      // Handle duplicate instance error with modal
      if (error === "duplicate_instance") {
        setShowDuplicateModal(true);
        // Clean up URL immediately to prevent showing the modal again on refresh
        window.history.replaceState({}, "", "/dashboard/netsuite");
        return;
      }

      let errorMessage = "NetSuite connection failed";
      switch (error) {
        case "netsuite_auth_failed":
          errorMessage = "NetSuite authorization failed. Please try again.";
          break;
        case "invalid_callback":
          errorMessage =
            "Invalid callback parameters. Please try connecting again.";
          break;
        case "token_exchange_failed":
          errorMessage = "Failed to exchange authorization code for tokens.";
          break;
        case "token_storage_failed":
          const errorCode = urlParams.get("error_code");
          const errorMessageParam = urlParams.get("error_message");
          const operation = urlParams.get("operation");

          if (errorCode || errorMessageParam) {
            errorMessage = `Failed to store authentication tokens (${
              operation || "unknown operation"
            }). Error: ${errorCode || "unknown"} - ${
              errorMessageParam || "No details available"
            }.`;
          } else {
            errorMessage = "Failed to store authentication tokens.";
          }
          break;
        case "callback_failed":
          errorMessage = "Authentication callback failed.";
          break;
      }
      toast.error(errorMessage);
      setError(errorMessage);
      // Clean up URL
      window.history.replaceState({}, "", "/dashboard/netsuite");
    }
  };

  const checkExistingConnection = async () => {
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      const { data, error } = await supabase
        .from("user_netsuite_tokens")
        .select("id, netsuite_company, netsuite_role, created_at, updated_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (data && data.length > 0 && !error) {
        // Use the most recent connection
        setConnection(data[0]);
      }
    } catch (err) {
      console.error("Error checking connection:", err);
    }
  };

  const loadSyncedData = () => {
    try {
      const savedData = localStorage.getItem("netsuite_synced_data");
      const lastSync = localStorage.getItem("netsuite_last_sync");

      if (savedData) {
        setSyncedData(JSON.parse(savedData));
      }
      if (lastSync) {
        setLastSyncTime(lastSync);
      }
    } catch (err) {
      console.error("Error loading synced data:", err);
    }
  };

  const saveSyncedData = (data: SyncedData) => {
    try {
      localStorage.setItem("netsuite_synced_data", JSON.stringify(data));
      localStorage.setItem("netsuite_last_sync", new Date().toISOString());
      setSyncedData(data);
      setLastSyncTime(new Date().toISOString());
    } catch (err) {
      console.error("Error saving synced data:", err);
      toast.error("Failed to save synced data");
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

  const handleDisconnect = async () => {
    if (!connection) return;

    if (
      !confirm(
        `Are you sure you want to disconnect this NetSuite instance (${connection.netsuite_company})? This will also clear all synced data.`
      )
    ) {
      return;
    }

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      const { error } = await supabase
        .from("user_netsuite_tokens")
        .delete()
        .eq("id", connection.id);

      if (!error) {
        setConnection(null);
        // Clear synced data
        localStorage.removeItem("netsuite_synced_data");
        localStorage.removeItem("netsuite_last_sync");
        setSyncedData({});
        setLastSyncTime(null);
        toast.success("NetSuite instance disconnected successfully");
      } else {
        setError("Failed to disconnect NetSuite instance");
      }
    } catch (err) {
      setError("Failed to disconnect NetSuite instance");
    }
  };

  const syncAccountsData = useCallback(async () => {
    if (!connection) return null;
    if (selectedInstance) {
      try {
        const query =
          "SELECT child.id, child.acctnumber, child.accountsearchdisplaynamecopy, child.parent, parentAccount.accountsearchdisplaynamecopy AS parent_account, child.currency, c.name as currency_name, child.issummary, child.isinactive, child.accttype FROM account AS child LEFT JOIN account AS parentAccount ON child.parent = parentAccount.id LEFT JOIN Currency as c ON child.currency = c.id";

        const response = await fetchData({
          url: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
          method: "POST",
          body: { q: query },
          instanceId: selectedInstance?.id,
        });

        return response?.data?.items || [];
      } catch (error) {
        console.error("Error syncing accounts:", error);
        return null;
      }
    }
  }, [connection, selectedInstance, fetchData]);

  const syncClassesData = useCallback(async () => {
    if (!connection) return null;

    try {
      const query =
        "SELECT child.id, child.name, child.fullname, child.parent, parentClass.name AS parent_name, child.isinactive, child.includechildren FROM classification AS child LEFT JOIN classification AS parentClass ON child.parent = parentClass.id";

      const response = await fetchData({
        url: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
        method: "POST",
        body: { q: query },
        instanceId: selectedInstance?.id,
      });

      return response?.data?.items || [];
    } catch (error) {
      console.error("Error syncing classes:", error);
      return null;
    }
  }, [connection, selectedInstance, fetchData]);

  const syncDepartmentsData = useCallback(async () => {
    if (!connection) return null;

    try {
      const query =
        "SELECT child.id, child.name, child.fullname, child.parent, parentDept.name AS parent_name, child.isinactive, child.includechildren FROM department AS child LEFT JOIN department AS parentDept ON child.parent = parentDept.id";

      const response = await fetchData({
        url: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
        method: "POST",
        body: { q: query },
        instanceId: selectedInstance?.id,
      });

      return response?.data?.items || [];
    } catch (error) {
      console.error("Error syncing departments:", error);
      return null;
    }
  }, [connection, selectedInstance, fetchData]);

  const syncLocationsData = useCallback(async () => {
    if (!connection) return null;

    try {
      const query =
        "SELECT child.id, child.name, child.fullname, child.parent, parentLoc.name AS parent_name, child.isinactive, child.includechildren FROM location AS child LEFT JOIN location AS parentLoc ON child.parent = parentLoc.id";

      const response = await fetchData({
        url: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
        method: "POST",
        body: { q: query },
        instanceId: selectedInstance?.id,
      });

      return response?.data?.items || [];
    } catch (error) {
      console.error("Error syncing locations:", error);
      return null;
    }
  }, [connection, fetchData]);

  const syncSubsidiariesData = useCallback(async () => {
    if (!connection) return null;

    try {
      const query =
        "SELECT child.id, child.name, child.fullname, child.parent, parentSub.name AS parent_name, child.isinactive, child.includechildren FROM subsidiary AS child LEFT JOIN subsidiary AS parentSub ON child.parent = parentSub.id";

      const response = await fetchData({
        url: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
        method: "POST",
        body: { q: query },
        instanceId: selectedInstance?.id,
      });

      return response?.data?.items || [];
    } catch (error) {
      console.error("Error syncing subsidiaries:", error);
      return null;
    }
  }, [connection, selectedInstance, fetchData]);

  const syncAllData = async () => {
    if (!connection) {
      toast.error("Please connect to NetSuite first");
      return;
    }

    setIsSyncing(true);
    toast.info("Starting data synchronization...");

    try {
      const [accounts, classes, departments, locations, subsidiaries] =
        await Promise.all([
          syncAccountsData(),
          syncClassesData(),
          syncDepartmentsData(),
          syncLocationsData(),
          syncSubsidiariesData(),
        ]);

      const newSyncedData: SyncedData = {};

      if (accounts) newSyncedData.accounts = accounts;
      if (classes) newSyncedData.classes = classes;
      if (departments) newSyncedData.departments = departments;
      if (locations) newSyncedData.locations = locations;
      if (subsidiaries) newSyncedData.subsidiaries = subsidiaries;

      saveSyncedData(newSyncedData);
      toast.success("Data synchronized successfully!");
    } catch (error) {
      console.error("Error during sync:", error);
      toast.error("Failed to synchronize data");
    } finally {
      setIsSyncing(false);
    }
  };

  const exportData = () => {
    try {
      const dataStr = JSON.stringify(syncedData, null, 2);
      const dataBlob = new Blob([dataStr], { type: "application/json" });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `netsuite-data-${
        new Date().toISOString().split("T")[0]
      }.json`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success("Data exported successfully!");
    } catch (error) {
      toast.error("Failed to export data");
    }
  };

  const importData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const importedData = JSON.parse(e.target?.result as string);
        saveSyncedData(importedData);
        toast.success("Data imported successfully!");
      } catch (error) {
        toast.error("Invalid JSON file");
      }
    };
    reader.readAsText(file);
  };

  const getDataCount = (dataType: keyof SyncedData) => {
    return syncedData[dataType]?.length || 0;
  };

  return (
    <div className="flex flex-col min-h-screen">
      <DuplicateInstanceModal
        isOpen={showDuplicateModal}
        onClose={() => setShowDuplicateModal(false)}
      />
      <main className="flex-1 p-8 bg-muted">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold">NetSuite Integration</h1>
            {connection && (
              <div className="flex gap-4">
                <Button
                  onClick={syncAllData}
                  disabled={isSyncing}
                  className="flex items-center gap-2"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${isSyncing ? "animate-spin" : ""}`}
                  />
                  {isSyncing ? "Syncing..." : "Sync Data"}
                </Button>
                <Button
                  variant="outline"
                  onClick={exportData}
                  disabled={Object.keys(syncedData).length === 0}
                  className="flex items-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  Export Data
                </Button>
                <label className="cursor-pointer">
                  <Button variant="outline" asChild>
                    <span className="flex items-center gap-2">
                      <Upload className="h-4 w-4" />
                      Import Data
                    </span>
                  </Button>
                  <input
                    type="file"
                    accept=".json"
                    onChange={importData}
                    className="hidden"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Connection Status Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                NetSuite Connection
                {connection ? (
                  <Badge
                    variant="secondary"
                    className="flex items-center gap-1"
                  >
                    <CheckCircle className="h-3 w-3" />
                    Connected
                  </Badge>
                ) : (
                  <Badge variant="outline" className="flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    Not Connected
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>
                Connect your NetSuite account using OAuth 2.0 for secure access
                to your financial data.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              {error && (
                <div className="p-3 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 rounded-md">
                  {error}
                </div>
              )}

              {connection ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <strong>Company:</strong> {connection.netsuite_company}
                    </div>
                    <div>
                      <strong>Role:</strong> {connection.netsuite_role}
                    </div>
                    <div>
                      <strong>Connected:</strong>{" "}
                      {new Date(connection.created_at).toLocaleDateString()}
                    </div>
                    {lastSyncTime && (
                      <div>
                        <strong>Last Sync:</strong>{" "}
                        {new Date(lastSyncTime).toLocaleString()}
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleConnect}
                      disabled={loading}
                    >
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Reconnect
                    </Button>

                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={handleDisconnect}
                    >
                      Disconnect
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  onClick={handleConnect}
                  disabled={loading}
                  className="w-full"
                >
                  {loading ? "Connecting..." : "Connect NetSuite Account"}
                </Button>
              )}

              <div className="text-xs text-muted-foreground space-y-1">
                <p>• Uses OAuth 2.0 for secure authentication</p>
                <p>• No passwords stored</p>
                <p>• Automatically refreshes tokens</p>
                <p>• Required for accessing NetSuite data</p>
              </div>
            </CardContent>
          </Card>

          {/* Data Summary Cards */}
          {connection && (
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Accounts</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {getDataCount("accounts")}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Chart of accounts
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Classes</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {getDataCount("classes")}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Classifications
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Departments</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {getDataCount("departments")}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Department list
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Locations</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {getDataCount("locations")}
                  </div>
                  <p className="text-xs text-muted-foreground">Location list</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Subsidiaries</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {getDataCount("subsidiaries")}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Company subsidiaries
                  </p>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Detailed Data View */}
          {connection && Object.keys(syncedData).length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Synced Data Details</CardTitle>
                <CardDescription>
                  Preview of your synchronized NetSuite data. All data is stored
                  locally as JSON.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {Object.entries(syncedData).map(([dataType, data]) => (
                    <div key={dataType} className="border rounded-lg p-4">
                      <h3 className="font-semibold capitalize mb-2">
                        {dataType} ({data.length} records)
                      </h3>
                      <div className="bg-muted rounded p-3 max-h-40 overflow-y-auto">
                        <pre className="text-xs">
                          {JSON.stringify(data.slice(0, 3), null, 2)}
                          {data.length > 3 &&
                            "\n... and " + (data.length - 3) + " more records"}
                        </pre>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
