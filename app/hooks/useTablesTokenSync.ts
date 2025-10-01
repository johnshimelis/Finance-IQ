"use client";

import { useEffect, useRef } from "react";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { syncAllTablesData } from "@/app/utils/tablesSyncUtils";
import { useDataFetch } from "./useDataFetch";

/**
 * Hook that listens for token refresh events and automatically syncs Tables data
 * This ensures Tables data is always up-to-date when tokens are refreshed
 */
export function useTablesTokenSync() {
  const { selectedInstance } = useNetSuiteInstance();
  const syncInProgress = useRef(false);
  const lastSyncInstanceId = useRef<string | null>(null);

  // Use the existing fetchData hook for NetSuite API calls
  const { fetchData } = useDataFetch<any>({
    onSuccess: (response) => {
      console.log("Tables sync data fetched successfully:", response);
    },
    onError: (error) => {
      console.error("Error fetching Tables sync data:", error);
    },
  });

  // Function to sync Tables data
  const syncTablesData = async (instanceId: string) => {
    if (syncInProgress.current) {
      console.log("Tables sync already in progress, skipping...");
      return;
    }

    if (lastSyncInstanceId.current === instanceId) {
      console.log("Tables data already synced for this instance, skipping...");
      return;
    }

    syncInProgress.current = true;
    lastSyncInstanceId.current = instanceId;

    try {
      console.log("Starting automatic Tables sync for instance:", instanceId);

      const result = await syncAllTablesData(
        {
          id: instanceId,
          netsuite_company: selectedInstance?.netsuite_company,
        },
        fetchData
      );

      if (result.success) {
        console.log("Tables data synced successfully");
      } else {
        console.warn("Tables sync completed with errors:", result.errors);
      }
    } catch (error) {
      console.error("Error during automatic Tables sync:", error);
    } finally {
      syncInProgress.current = false;
    }
  };

  // Listen for token refresh events and instance changes via BroadcastChannel
  useEffect(() => {
    if (typeof window === "undefined" || !window.BroadcastChannel) {
      return;
    }

    const tokenChannel = new BroadcastChannel("netsuite-token-refresh");
    const instanceChannel = new BroadcastChannel("netsuite-instance-change");

    const handleTokenMessage = (event: MessageEvent) => {
      const { type, instanceId } = event.data;

      if (
        type === "TOKEN_REFRESHED" &&
        instanceId &&
        selectedInstance?.id === instanceId
      ) {
        console.log("Token refresh detected, syncing Tables data...");
        syncTablesData(instanceId);
      }
    };

    const handleInstanceMessage = (event: MessageEvent) => {
      const { type, instanceId } = event.data;

      if (
        type === "INSTANCE_CHANGED" &&
        instanceId &&
        selectedInstance?.id === instanceId
      ) {
        console.log("Instance change detected, syncing Tables data...");
        syncTablesData(instanceId);
      }
    };

    tokenChannel.addEventListener("message", handleTokenMessage);
    instanceChannel.addEventListener("message", handleInstanceMessage);

    return () => {
      tokenChannel.removeEventListener("message", handleTokenMessage);
      instanceChannel.removeEventListener("message", handleInstanceMessage);
      tokenChannel.close();
      instanceChannel.close();
    };
  }, [selectedInstance?.id]);

  // Listen for instance changes
  useEffect(() => {
    if (selectedInstance && selectedInstance.id !== "demo-instance") {
      // Reset sync tracking when instance changes
      if (lastSyncInstanceId.current !== selectedInstance.id) {
        lastSyncInstanceId.current = null;
        // Optionally sync immediately on instance change
        // syncTablesData(selectedInstance.id);
      }
    }
  }, [selectedInstance?.id]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      syncInProgress.current = false;
      lastSyncInstanceId.current = null;
    };
  }, []);

  return {
    syncTablesData: () =>
      selectedInstance?.id
        ? syncTablesData(selectedInstance.id)
        : Promise.resolve(),
  };
}
