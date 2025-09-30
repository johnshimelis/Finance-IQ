import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

if (!supabaseUrl || !supabaseAnonKey) {
  console.error("Supabase URL or anonymous key is missing");
}

// Create a Supabase client with anonymous key
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true, // Enable session persistence
    autoRefreshToken: true, // Enable automatic token refresh
    detectSessionInUrl: true, // Detect session in URL
  },
});

export interface FinancialData {
  id?: string;
  user_id: string;
  company_name: string;
  date_range: string;
  start_date: string;
  end_date: string;
  last_updated: string;
  financial_data: Record<string, any[]>;
  accounts?: any[];
  instance_id?: string;
}

export async function upsertFinancialData(data: FinancialData) {
  try {
    console.log("=== SUPABASE UPSERT FINANCIAL DATA ===");
    console.log("Upserting data for userId:", data.user_id);
    console.log("Instance ID:", data.instance_id);

    // Check if data already exists for this user and instance (fetch full row for merge)
    let query = supabase
      .from("financial_data")
      .select(
        "id, financial_data, start_date, end_date, date_range, last_updated, company_name, instance_id"
      )
      .eq("user_id", data.user_id);

    if (data.instance_id) {
      query = query.eq("instance_id", data.instance_id);
    } else {
      query = query.is("instance_id", null);
    }

    const { data: existingData, error: fetchError } = await query.single();

    if (fetchError && fetchError.code !== "PGRST116") {
      console.error("Error checking for existing data:", fetchError);
      throw fetchError;
    }

    let result;
    if (existingData) {
      // Update existing record with MERGE of financial_data for incremental saving
      console.log("Updating existing financial data record (merging months)");
      const mergedFinancialData = {
        ...(existingData.financial_data || {}),
        ...(data.financial_data || {}),
      } as Record<string, any[]>;

      result = await supabase
        .from("financial_data")
        .update({
          // Keep identity fields
          company_name: data.company_name || existingData.company_name,
          // Persist the selected period; do not shrink if partial updates arrive
          date_range: data.date_range || existingData.date_range,
          start_date: data.start_date || existingData.start_date,
          end_date: data.end_date || existingData.end_date,
          last_updated: data.last_updated || existingData.last_updated,
          financial_data: mergedFinancialData,
          accounts: data.accounts,
          instance_id: data.instance_id ?? existingData.instance_id,
        })
        .eq("id", existingData.id);
    } else {
      // Insert new record
      console.log("Creating new financial data record");
      result = await supabase.from("financial_data").insert({
        user_id: data.user_id,
        company_name: data.company_name,
        date_range: data.date_range,
        start_date: data.start_date,
        end_date: data.end_date,
        last_updated: data.last_updated,
        financial_data: data.financial_data,
        accounts: data.accounts,
        instance_id: data.instance_id,
      });
    }

    if (result.error) {
      console.error("Error upserting financial data:", result.error);
      throw result.error;
    }

    console.log("Financial data upserted successfully");
    return { success: true, data: result.data };
  } catch (error) {
    console.error("Error in upsertFinancialData:", error);
    throw error;
  }
}

export async function getFinancialDataForUser(
  userId: string,
  instanceId?: string
) {
  try {
    console.log("=== SUPABASE DATABASE QUERY ===");
    console.log(
      "Querying financial_data table for userId:",
      userId,
      "instanceId:",
      instanceId
    );

    let query = supabase
      .from("financial_data")
      .select("*")
      .eq("user_id", userId);

      console.log("finance Data", query);


    if (instanceId && instanceId !== "undefined" && instanceId !== "null") {
      // Query for specific instance
      query = query.eq("instance_id", instanceId);
    } else {
      // Query for legacy data (no instance_id) - just get the user's data
      query = query.is("instance_id", null);
    }

    const { data, error } = await query.single();

    console.log("=== SUPABASE QUERY RESULT ===");
    console.log("Query error:", error);
    console.log("Data found:", !!data);
    console.log("finance Data", data.financial_data);
    if (data) {
      console.log("Data keys:", Object.keys(data));
      console.log("Has financial_data property:", !!data.financial_data);
      if (data.financial_data) {
        console.log(
          "Number of periods in financial_data:",
          Object.keys(data.financial_data).length
        );
        console.log("Available periods:", Object.keys(data.financial_data));
      }
    }
    console.log("=== END SUPABASE QUERY ===");

    if (error) {
      console.error("Error fetching financial data:", error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error("Error in getFinancialDataForUser:", error);
    throw error;
  }
}

/**
 * Deletes all financial data for a specific user
 * @param userId The ID of the user whose data should be deleted
 * @returns The result of the delete operation
 */
export async function deleteFinancialDataForUser(
  userId: string,
  instanceId?: string
) {
  try {
    console.log("=== SUPABASE DELETE FINANCIAL DATA ===");
    console.log("Deleting data for userId:", userId, "instanceId:", instanceId);

    // First check if the user has data
    let query = supabase
      .from("financial_data")
      .select("id")
      .eq("user_id", userId);

    if (instanceId) {
      query = query.eq("instance_id", instanceId);
    } else {
      query = query.is("instance_id", null);
    }


    const { data: existingData, error: fetchError } = await query.single();

    if (fetchError && fetchError.code !== "PGRST116") {
      console.error("Error checking for existing data:", fetchError);
      throw fetchError;
    }

    // If no data exists for this user, throw error
    if (!existingData) {
      const error = new Error("No financial data found for this user");
      (error as any).code = "PGRST116"; // Use the same code for consistency
      throw error;
    }

    // Delete the user's financial data
    let deleteQuery = supabase
      .from("financial_data")
      .delete()
      .eq("user_id", userId);

    if (instanceId) {
      deleteQuery = deleteQuery.eq("instance_id", instanceId);
    } else {
      deleteQuery = deleteQuery.is("instance_id", null);
    }

    const { error: deleteError } = await deleteQuery;

    if (deleteError) {
      console.error("Error deleting financial data:", deleteError);
      throw deleteError;
    }

    console.log("Financial data deleted successfully");
    return { success: true };
  } catch (error) {
    console.error("Error in deleteFinancialDataForUser:", error);
    throw error;
  }
}