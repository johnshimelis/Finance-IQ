"use client";

import { useState, useEffect, useCallback } from "react";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import {
  getAllTablesData,
  getTableData,
  hasTablesData,
  TablesDataType,
} from "@/app/lib/actions/tables-data-client";
import {
  syncAllTablesData,
  syncAndStoreAccountsData,
  syncAndStoreClassesData,
  syncAndStoreDepartmentsData,
  syncAndStoreLocationsData,
  syncAndStoreSubsidiariesData,
} from "@/app/utils/tablesSyncUtils";
import { useDataFetch } from "./useDataFetch";

export interface TablesDataState {
  accounts: any[] | null;
  classes: any[] | null;
  departments: any[] | null;
  locations: any[] | null;
  subsidiaries: any[] | null;
}

export interface TablesSyncState {
  isSyncing: boolean;
  lastSyncedAt: string | null;
  errors: string[];
}

export interface UseTablesDataReturn {
  // Data state
  data: TablesDataState;
  loading: boolean;
  error: string | null;

  // Sync state
  syncState: TablesSyncState;

  // Data operations
  fetchData: () => Promise<void>;
  fetchTableData: (dataType: TablesDataType) => Promise<void>;
  syncData: () => Promise<void>;
  syncTableData: (dataType: TablesDataType) => Promise<void>;

  // Utility functions
  hasData: (dataType?: TablesDataType) => boolean;
  refreshData: () => Promise<void>;
}

export function useTablesData(): UseTablesDataReturn {
  const { selectedInstance } = useNetSuiteInstance();
  const [data, setData] = useState<TablesDataState>({
    accounts: null,
    classes: null,
    departments: null,
    locations: null,
    subsidiaries: null,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncState, setSyncState] = useState<TablesSyncState>({
    isSyncing: false,
    lastSyncedAt: null,
    errors: [],
  });

  // Use the existing fetchData hook for NetSuite API calls
  const { fetchData: fetchDataFromNetSuite } = useDataFetch<any>({
    onSuccess: (response) => {
      console.log("NetSuite data fetched successfully:", response);
    },
    onError: (error) => {
      console.error("Error fetching NetSuite data:", error);
      setError(error);
    },
  });

  // Check if we have data for a specific table type
  const hasData = useCallback(
    (dataType?: TablesDataType): boolean => {
      if (dataType) {
        return data[dataType] !== null && data[dataType]!.length > 0;
      }
      return Object.values(data).some(
        (tableData) => tableData !== null && tableData.length > 0
      );
    },
    [data]
  );

  // Fetch data from database first, fallback to NetSuite API
  const fetchData = useCallback(async () => {
    if (!selectedInstance) {
      setData({
        accounts: null,
        classes: null,
        departments: null,
        locations: null,
        subsidiaries: null,
      });
      return;
    }

    // Handle demo instance
    if (selectedInstance.id === "demo-instance") {
      try {
        // Import demo data dynamically to avoid circular dependencies
        const { getAllDemoTablesData } = await import(
          "@/app/lib/demoDataRegistry"
        );
        const demoData = getAllDemoTablesData();

        setData({
          accounts: demoData.accounts.accounts || [],
          classes: demoData.classes.classes || [],
          departments: demoData.departments.departments || [],
          locations: demoData.locations.locations || [],
          subsidiaries: demoData.subsidiaries.subsidiaries || [],
        });
        setSyncState((prev) => ({
          ...prev,
          lastSyncedAt: new Date().toISOString(),
        }));
        return;
      } catch (error) {
        console.error("Error loading demo data:", error);
        setError("Failed to load demo data");
        return;
      }
    }

    setLoading(true);
    setError(null);

    try {
      // First, try to get data from database
      const dbResult = await getAllTablesData(selectedInstance.id);

      if (dbResult.success && dbResult.data) {
        setData({
          accounts: dbResult.data.accounts || null,
          classes: dbResult.data.classes || null,
          departments: dbResult.data.departments || null,
          locations: dbResult.data.locations || null,
          subsidiaries: dbResult.data.subsidiaries || null,
        });
        setSyncState((prev) => ({
          ...prev,
          lastSyncedAt: new Date().toISOString(),
        }));
      } else {
        // If no database data, extract from financial_data and store
        console.log("No cached data found, extracting from financial_data...");
        await syncData();
      }
    } catch (err) {
      console.error("Error fetching tables data:", err);
      setError(err instanceof Error ? err.message : "Failed to fetch data");
    } finally {
      setLoading(false);
    }
  }, [selectedInstance]);

  // Fetch specific table data
  const fetchTableData = useCallback(
    async (dataType: TablesDataType) => {
      if (!selectedInstance) {
        return;
      }

      // Handle demo instance
      if (selectedInstance.id === "demo-instance") {
        try {
          const { getAllDemoTablesData } = await import(
            "@/app/lib/demoDataRegistry"
          );
          const demoData = getAllDemoTablesData();

          setData((prev) => ({
            ...prev,
            [dataType]: (demoData[dataType] as any)[dataType] || [],
          }));
          setSyncState((prev) => ({
            ...prev,
            lastSyncedAt: new Date().toISOString(),
          }));
          return;
        } catch (error) {
          console.error("Error loading demo data:", error);
          setError("Failed to load demo data");
          return;
        }
      }

      try {
        const result = await getTableData(selectedInstance.id, dataType);

        if (result.success && result.data) {
          setData((prev) => ({
            ...prev,
            [dataType]: result.data,
          }));
        } else {
          // If no database data, sync from NetSuite
          await syncTableData(dataType);
        }
      } catch (err) {
        console.error(`Error fetching ${dataType} data:`, err);
        setError(
          err instanceof Error
            ? err.message
            : `Failed to fetch ${dataType} data`
        );
      }
    },
    [selectedInstance]
  );

  // Sync all data from NetSuite and store in database
  const syncData = useCallback(async () => {
    if (!selectedInstance) {
      return;
    }

    // Handle demo instance - just refresh demo data
    if (selectedInstance.id === "demo-instance") {
      await fetchData();
      return;
    }

    setSyncState((prev) => ({ ...prev, isSyncing: true, errors: [] }));
    setError(null);

    try {
      const result = await syncAllTablesData(
        selectedInstance,
        fetchDataFromNetSuite
      );

      if (result.success) {
        // Update data state with synced results
        setData({
          accounts: result.results.accounts.data,
          classes: result.results.classes.data,
          departments: result.results.departments.data,
          locations: result.results.locations.data,
          subsidiaries: result.results.subsidiaries.data,
        });
        setSyncState((prev) => ({
          ...prev,
          lastSyncedAt: new Date().toISOString(),
          errors: [],
        }));
      } else {
        setSyncState((prev) => ({
          ...prev,
          errors: result.errors,
        }));
        setError(result.errors.join(", "));
      }
    } catch (err) {
      console.error("Error syncing tables data:", err);
      setError(err instanceof Error ? err.message : "Failed to sync data");
      setSyncState((prev) => ({
        ...prev,
        errors: [err instanceof Error ? err.message : "Unknown error"],
      }));
    } finally {
      setSyncState((prev) => ({ ...prev, isSyncing: false }));
    }
  }, [selectedInstance, fetchDataFromNetSuite]);

  // Sync specific table data
  const syncTableData = useCallback(
    async (dataType: TablesDataType) => {
      if (!selectedInstance) {
        return;
      }

      // Handle demo instance - just refresh demo data
      if (selectedInstance.id === "demo-instance") {
        await fetchTableData(dataType);
        return;
      }

      setSyncState((prev) => ({ ...prev, isSyncing: true, errors: [] }));

      try {
        let result;

        switch (dataType) {
          case "accounts":
            result = await syncAndStoreAccountsData(
              selectedInstance,
              fetchDataFromNetSuite
            );
            break;
          case "classes":
            result = await syncAndStoreClassesData(
              selectedInstance,
              fetchDataFromNetSuite
            );
            break;
          case "departments":
            result = await syncAndStoreDepartmentsData(
              selectedInstance,
              fetchDataFromNetSuite
            );
            break;
          case "locations":
            result = await syncAndStoreLocationsData(
              selectedInstance,
              fetchDataFromNetSuite
            );
            break;
          case "subsidiaries":
            result = await syncAndStoreSubsidiariesData(
              selectedInstance,
              fetchDataFromNetSuite
            );
            break;
          default:
            throw new Error(`Unknown data type: ${dataType}`);
        }

        if (result.success) {
          setData((prev) => ({
            ...prev,
            [dataType]: result.data,
          }));
          setSyncState((prev) => ({
            ...prev,
            lastSyncedAt: new Date().toISOString(),
            errors: [],
          }));
        } else {
          setError(result.error || `Failed to sync ${dataType} data`);
          setSyncState((prev) => ({
            ...prev,
            errors: [result.error || `Failed to sync ${dataType} data`],
          }));
        }
      } catch (err) {
        console.error(`Error syncing ${dataType} data:`, err);
        setError(
          err instanceof Error ? err.message : `Failed to sync ${dataType} data`
        );
        setSyncState((prev) => ({
          ...prev,
          errors: [err instanceof Error ? err.message : "Unknown error"],
        }));
      } finally {
        setSyncState((prev) => ({ ...prev, isSyncing: false }));
      }
    },
    [selectedInstance, fetchDataFromNetSuite]
  );

  // Refresh data (fetch from database)
  const refreshData = useCallback(async () => {
    await fetchData();
  }, [fetchData]);

  // Auto-fetch data when instance changes
  useEffect(() => {
    if (selectedInstance) {
      fetchData();
    }
  }, [selectedInstance, fetchData]);

  return {
    data,
    loading,
    error,
    syncState,
    fetchData,
    fetchTableData,
    syncData,
    syncTableData,
    hasData,
    refreshData,
  };
}
