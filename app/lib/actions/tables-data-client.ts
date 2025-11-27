"use client";

import { createClient } from "@/utils/supabase/client";

export type TablesDataType =
  | "accounts"
  | "classes"
  | "departments"
  | "locations"
  | "subsidiaries";

export interface TablesData {
  data_type: TablesDataType;
  data: any;
  last_synced_at: string;
}

export interface StoreTablesDataParams {
  instanceId: string;
  dataType: TablesDataType;
  data: any;
}

/**
 * Store tables data for a specific instance and data type (Client-side)
 */
export async function storeTablesData({
  instanceId,
  dataType,
  data,
}: StoreTablesDataParams) {
  try {
    const supabase = createClient();

    const { data: result, error } = await supabase.rpc("upsert_tables_data", {
      p_instance_id: instanceId,
      p_data_type: dataType,
      p_data: data,
    });

    if (error) {
      console.error("Error storing tables data:", error);
      throw new Error(`Failed to store ${dataType} data: ${error.message}`);
    }

    return {
      success: true,
      data: result,
      message: `${dataType} data stored successfully`,
    };
  } catch (error) {
    console.error("Error storing tables data:", error);
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to store tables data",
    };
  }
}

/**
 * Get all tables data for a specific instance (Client-side)
 */
export async function getAllTablesData(instanceId: string) {
  try {
    const supabase = createClient();

    const { data, error } = await supabase.rpc("get_tables_data_for_instance", {
      p_instance_id: instanceId,
    });

    if (error) {
      console.error("Error fetching tables data:", error);
      throw new Error(`Failed to fetch tables data: ${error.message}`);
    }

    // Convert array to object for easier access
    const tablesData: Record<TablesDataType, any> = {} as Record<
      TablesDataType,
      any
    >;

    if (data) {
      data.forEach((item: TablesData) => {
        tablesData[item.data_type] = item.data;
      });
    }

    return {
      success: true,
      data: tablesData,
      message: "Tables data fetched successfully",
    };
  } catch (error) {
    console.error("Error fetching tables data:", error);
    return {
      success: false,
      data: null,
      message:
        error instanceof Error ? error.message : "Failed to fetch tables data",
    };
  }
}

/**
 * Get specific table data for an instance (Client-side)
 */
export async function getTableData(
  instanceId: string,
  dataType: TablesDataType
) {
  try {
    const supabase = createClient();

    const { data, error } = await supabase.rpc("get_table_data", {
      p_instance_id: instanceId,
      p_data_type: dataType,
    });

    if (error) {
      console.error("Error fetching table data:", error);
      throw new Error(`Failed to fetch ${dataType} data: ${error.message}`);
    }

    return {
      success: true,
      data: data?.[0]?.data || null,
      lastSyncedAt: data?.[0]?.last_synced_at || null,
      message: `${dataType} data fetched successfully`,
    };
  } catch (error) {
    console.error("Error fetching table data:", error);
    return {
      success: false,
      data: null,
      lastSyncedAt: null,
      message:
        error instanceof Error ? error.message : "Failed to fetch table data",
    };
  }
}

/**
 * Clear all tables data for an instance (Client-side)
 */
export async function clearTablesData(instanceId: string) {
  try {
    const supabase = createClient();

    const { data, error } = await supabase.rpc(
      "clear_tables_data_for_instance",
      {
        p_instance_id: instanceId,
      }
    );

    if (error) {
      console.error("Error clearing tables data:", error);
      throw new Error(`Failed to clear tables data: ${error.message}`);
    }

    return {
      success: true,
      data,
      message: "Tables data cleared successfully",
    };
  } catch (error) {
    console.error("Error clearing tables data:", error);
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to clear tables data",
    };
  }
}

/**
 * Check if tables data exists for an instance (Client-side)
 */
export async function hasTablesData(
  instanceId: string,
  dataType?: TablesDataType
) {
  try {
    const supabase = createClient();

    let query = supabase
      .from("tables_data")
      .select("id, data_type, last_synced_at")
      .eq("instance_id", instanceId);

    if (dataType) {
      query = query.eq("data_type", dataType);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Error checking tables data:", error);
      throw new Error(`Failed to check tables data: ${error.message}`);
    }

    return {
      success: true,
      hasData: data && data.length > 0,
      dataTypes: data?.map((item) => item.data_type) || [],
      lastSyncedAt: data?.[0]?.last_synced_at || null,
    };
  } catch (error) {
    console.error("Error checking tables data:", error);
    return {
      success: false,
      hasData: false,
      dataTypes: [],
      lastSyncedAt: null,
    };
  }
}
