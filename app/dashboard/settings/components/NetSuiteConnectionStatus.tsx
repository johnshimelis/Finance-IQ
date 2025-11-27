"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  CheckCircle,
  AlertCircle,
  ExternalLink,
  RefreshCw,
  Power,
  Shield,
  Building2,
  Calendar,
  Lock,
  Zap,
  Database,
  Loader2,
  RotateCcw,
  Unlink,
  Plus,
} from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { toast } from "sonner";
import { FeedbackButton } from "@/components/ui/feedback-button";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";

interface NetSuiteConnection {
  id: string;
  netsuite_company: string;
  netsuite_role?: string;
  netsuite_entity?: string;
  created_at: string;
  updated_at: string;
}

interface NetSuiteConnectionStatusProps {
  onConnectionChange?: (connected: boolean) => void;
}

export default function NetSuiteConnectionStatus({
  onConnectionChange,
}: NetSuiteConnectionStatusProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [disconnectModalOpen, setDisconnectModalOpen] = useState(false);
  const {
    selectedInstance,
    instances,
    loading: contextLoading,
  } = useNetSuiteInstance();

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  // Use selectedInstance from context instead of local state
  const connection = selectedInstance
    ? {
        id: selectedInstance.id,
        netsuite_company: selectedInstance.netsuite_company,
        netsuite_role: selectedInstance.netsuite_role,
        netsuite_entity: selectedInstance.netsuite_entity,
        created_at: selectedInstance.created_at,
        updated_at: selectedInstance.updated_at,
      }
    : null;

  useEffect(() => {
    onConnectionChange?.(!!connection);
  }, [connection, onConnectionChange]);

  const handleConnect = async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      params.set('returnTo', '/dashboard/settings');
      
      // Only pass instance parameters if we're reconnecting an existing instance
      // (not when creating a new connection)
      if (connection && selectedInstance?.id === connection.id) {
        // Reconnecting existing instance - pass instance details for targeted reconnection
        if (selectedInstance?.id) params.set('instanceId', selectedInstance.id);
        if (selectedInstance?.netsuite_company) params.set('instanceCompany', selectedInstance.netsuite_company);
        if (selectedInstance?.netsuite_entity) params.set('instanceEntity', selectedInstance.netsuite_entity); 
        if (selectedInstance?.netsuite_role) params.set('instanceRole', selectedInstance.netsuite_role);
      }
      // For new connections, don't pass any instance parameters - this ensures
      // the authorize route uses system.netsuite.com instead of instance-specific URL
      
      window.location.href = `/api/auth/netsuite/authorize?${params.toString()}`;
    } catch (err) {
      setError("Failed to initiate NetSuite connection");
      setLoading(false);
    }
  };

  const handleDisconnect = async () => {
    setDisconnectModalOpen(true);
  };

  const confirmDisconnect = async () => {
    setDisconnectModalOpen(false);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user || !connection) return;

      const { error } = await supabase
        .from("user_netsuite_tokens")
        .delete()
        .eq("id", connection.id);

      if (!error) {
        // Refresh the context to update the instances list
        window.location.reload();
        toast.success("NetSuite instance disconnected successfully");
      } else {
        setError("Failed to disconnect NetSuite instance");
        toast.error("Failed to disconnect NetSuite instance");
      }
    } catch (err) {
      setError("Failed to disconnect NetSuite instance");
      toast.error("Failed to disconnect NetSuite instance");
    }
  };

  return (
    <div className="bg-white border border-border rounded-lg shadow-sm">
      <div className="px-4 sm:px-6 py-4 border-b border-border">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-[#0074C7]/10 rounded-lg">
              <Database className="w-5 h-5 text-[#0074C7]" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-semibold text-foreground">
                  NetSuite Integration
                </h2>
                <FeedbackButton
                  feedbackType="component"
                  targetId="netsuite-integration-feature"
                  targetName="netsuite integration feature"
                  variant="outline"
                  size="sm"
                  iconOnly
                />
              </div>
              <p className="text-sm text-muted-foreground">
                Connect your NetSuite account for financial data synchronization
              </p>
            </div>
          </div>
          <div
            className={`px-3 py-1 rounded-full text-sm font-medium self-start sm:self-center ${
              !!connection
                ? "bg-[#0074C7]/10 text-[#0074C7] border border-[#0074C7]/20"
                : "bg-red-100 text-red-800 border border-red-200 dark:border-red-800"
            }`}
          >
            {!!connection
              ? instances.length > 1
                ? `Connected (${instances.length} instances)`
                : "Connected"
              : "Not Connected"}
          </div>
        </div>
      </div>

      <div className="p-4 sm:p-6">
        {contextLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-[#0074C7]" />
            <span className="ml-2 text-muted-foreground">
              Checking connection status...
            </span>
          </div>
        ) : error ? (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
            <div className="flex items-start">
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mr-3 mt-0.5 flex-shrink-0" />
              <div className="min-w-0">
                <p className="font-medium text-red-900">Connection Error</p>
                <p className="text-sm text-red-800 mt-1 break-words">{error}</p>
              </div>
            </div>
          </div>
        ) : connection ? (
          <div className="space-y-4">
            <div className="bg-[#0074C7]/10 border border-[#0074C7]/20 rounded-lg p-4">
              <div className="flex items-center">
                <CheckCircle className="w-5 h-5 text-[#0074C7] mr-3 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="font-medium text-[#081D40]">
                    NetSuite Connected
                  </p>
                  <p className="text-sm text-[#0074C7] mt-1">
                    Your account is connected and ready for data synchronization
                  </p>
                </div>
              </div>
            </div>

            {connection && (
              <div className="space-y-4">
                {/* Current Instance Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-muted border border-border rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-foreground">
                        Company
                      </span>
                      <span className="text-sm text-foreground truncate max-w-24">
                        {connection.netsuite_company}
                      </span>
                    </div>
                  </div>
                  <div className="bg-muted border border-border rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-foreground">
                        Connected
                      </span>
                      <span className="text-sm text-foreground">
                        {formatDate(connection.created_at)}
                      </span>
                    </div>
                  </div>
                  {connection.netsuite_role && (
                    <div className="bg-muted border border-border rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-foreground">
                          Role
                        </span>
                        <span className="text-sm text-foreground truncate max-w-24">
                          {connection.netsuite_role}
                        </span>
                      </div>
                    </div>
                  )}

                  {connection.netsuite_entity && (
                    <div className="bg-muted border border-border rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-foreground">
                          Entity
                        </span>
                        <span className="text-sm text-foreground truncate max-w-24">
                          {connection.netsuite_entity}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* All Instances List */}
                {instances.length > 1 && (
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-blue-900 mb-3">
                      All Connected Instances
                    </h4>
                    <div className="space-y-2">
                      {instances.map((instance) => (
                        <div
                          key={instance.id}
                          className={`flex items-center justify-between p-2 rounded ${
                            instance.id === connection.id
                              ? "bg-blue-100 border border-blue-300 dark:border-blue-800 dark:bg-blue-900/20"
                              : "bg-white border border-blue-200 dark:border-blue-800"
                          }`}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium text-foreground truncate">
                              {instance.netsuite_company}
                              {instance.id === connection.id && (
                                <span className="ml-2 text-xs bg-blue-600 text-white px-2 py-1 rounded">
                                  Current
                                </span>
                              )}
                            </div>
                            {instance.netsuite_role && (
                              <div className="text-xs text-muted-foreground truncate">
                                Role: {instance.netsuite_role}
                              </div>
                            )}
                          </div>
                          <div className="text-xs text-muted-foreground ml-2">
                            {formatDate(instance.created_at)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-4 border-t border-border">
              <Button
                onClick={handleConnect}
                variant="outline"
                disabled={loading}
                className="flex-1 border-border text-foreground hover:bg-muted"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Reconnecting...
                  </>
                ) : (
                  <>
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Reconnect
                  </>
                )}
              </Button>
              <Button
                onClick={handleDisconnect}
                variant="outline"
                disabled={loading}
                className="flex-1 border-red-300 text-red-700 hover:bg-red-50 dark:bg-red-900/20"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Disconnecting...
                  </>
                ) : (
                  <>
                    <Unlink className="w-4 h-4 mr-2" />
                    Disconnect
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : (
          <div className="text-center py-8">
            <div className="w-12 h-12 bg-secondary rounded-lg flex items-center justify-center mx-auto mb-4">
              <Database className="w-6 h-6 text-muted-foreground" />
            </div>
            <h3 className="font-semibold text-foreground mb-2">
              Connect to NetSuite
            </h3>
            <p className="text-muted-foreground mb-6 px-4">
              Connect your NetSuite account to enable financial data
              synchronization and reporting
            </p>
            <Button
              onClick={handleConnect}
              disabled={loading}
              className="w-full sm:w-auto bg-[#0074C7] hover:bg-[#081D40] text-white px-6"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Connecting...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-2" />
                  Connect NetSuite
                </>
              )}
            </Button>
          </div>
        )}
      </div>

      <Dialog open={disconnectModalOpen} onOpenChange={setDisconnectModalOpen}>
        <DialogContent className="bg-white mx-4">
          <DialogHeader>
            <DialogTitle>Are you sure?</DialogTitle>
            <DialogDescription className="break-words">
              Are you sure you want to disconnect this NetSuite instance (
              {connection?.netsuite_company})? This will prevent data
              synchronization for this specific instance.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex flex-col sm:flex-row gap-3">
            <Button
              variant="outline"
              onClick={() => setDisconnectModalOpen(false)}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDisconnect}
              className="w-full sm:w-auto"
            >
              Disconnect
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
