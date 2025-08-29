import { upsertFinancialData, FinancialData } from "../supabase";
import { toast } from "sonner";

export type StoreFinancialDataParams = {
  userId: string;
  instanceId?: string;
  companyName: string;
  dateRange: string;
  startDate: string;
  endDate: string;
  lastUpdated: string;
  financialData: Record<string, any>;
};

/**
 * Stores financial data to Supabase for a specific user and instance
 * If user already has data for this instance, deletes previous data and stores new data
 */
export async function storeFinancialData({
  userId,
  instanceId,
  companyName,
  dateRange,
  startDate,
  endDate,
  lastUpdated,
  financialData,
}: StoreFinancialDataParams) {
  try {
    if (!userId) {
      throw new Error("User ID is required to store financial data");
    }

    // Prepare data for storage (supports incremental merging at the DB layer)
    const data: FinancialData = {
      user_id: userId,
      company_name: companyName,
      date_range: dateRange,
      start_date: startDate,
      end_date: endDate,
      last_updated: lastUpdated,
      financial_data: financialData,
      instance_id: instanceId,
    };

    // This will handle both new records and updates
    const result = await upsertFinancialData(data);

    // Return the result
    return {
      success: true,
      data: result.data,
      message: "Financial data stored successfully",
    };
  } catch (error) {
    console.error("Error storing financial data:", error);

    // Provide user-friendly error message
    if (error instanceof Error) {
      return {
        success: false,
        message: `Failed to store financial data: ${error.message}`,
      };
    }

    return {
      success: false,
      message: "Failed to store financial data due to an unknown error",
    };
  }
}