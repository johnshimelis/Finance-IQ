import {
  storeTablesData,
  TablesDataType,
} from "@/app/lib/actions/tables-data-client";
import { createClient } from "@/utils/supabase/client";

export interface TablesSyncResult {
  success: boolean;
  data: any[] | null;
  error?: string;
}

/**
 * Extract and store accounts data from financial_data
 */
async function extractAndStoreAccountsFromFinancialData(
  selectedInstance: any,
  userId: string
): Promise<TablesSyncResult> {
  try {
    const supabase = createClient();
    const { data: financialData, error } = await supabase
      .from("financial_data")
      .select("financial_data")
      .eq("user_id", userId)
      .eq("instance_id", selectedInstance.id)
      .single();

    if (error || !financialData?.financial_data) {
      return {
        success: false,
        data: null,
        error: "No financial data found. Please sync financial data first.",
      };
    }

    // Extract unique accounts from financial data
    const accountsMap = new Map<string, any>();
    const financialDataObj = financialData.financial_data;

    Object.values(financialDataObj).forEach((periodData: any) => {
      if (Array.isArray(periodData)) {
        periodData.forEach((item: any) => {
          if (item.account_name && item.account_id && item.account_number) {
            const key = item.account_id;
            if (!accountsMap.has(key)) {
              accountsMap.set(key, {
                id: item.account_id,
                acctnumber: item.account_number,
                accountsearchdisplaynamecopy: `${item.account_number} - ${item.account_name}`,
                parent: null,
                parent_account: null,
                currency: null,
                currency_name: null,
                issummary: false,
                isinactive: false,
                accttype: item.account_type || null,
              });
            }
          }
        });
      }
    });

    const accountsData = Array.from(accountsMap.values());

    if (accountsData.length > 0) {
      const storeResult = await storeTablesData({
        instanceId: selectedInstance.id,
        dataType: "accounts",
        data: accountsData,
      });

      if (!storeResult.success) {
        console.warn("Failed to store accounts data:", storeResult.message);
      }
    }

    return { success: true, data: accountsData };
  } catch (error) {
    console.error("Error extracting accounts from financial data:", error);
    return {
      success: false,
      data: null,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Extract and store classes data from financial_data
 */
async function extractAndStoreClassesFromFinancialData(
  selectedInstance: any,
  userId: string
): Promise<TablesSyncResult> {
  try {
    const supabase = createClient();
    const { data: financialData, error } = await supabase
      .from("financial_data")
      .select("financial_data")
      .eq("user_id", userId)
      .eq("instance_id", selectedInstance.id)
      .single();

    if (error || !financialData?.financial_data) {
      return {
        success: false,
        data: null,
        error: "No financial data found. Please sync financial data first.",
      };
    }

    // Extract unique classes from financial data
    const classesMap = new Map<string, any>();
    const financialDataObj = financialData.financial_data;

    Object.values(financialDataObj).forEach((periodData: any) => {
      if (Array.isArray(periodData)) {
        periodData.forEach((item: any) => {
          const className = item.class_name;
          if (
            className &&
            className !== "(No Class)" &&
            className.trim() !== ""
          ) {
            if (!classesMap.has(className)) {
              classesMap.set(className, {
                id: `class-${classesMap.size + 1}`,
                name: className,
                fullname: className,
                parent: null,
                parent_name: null,
                isinactive: false,
                includechildren: false,
              });
            }
          }
        });
      }
    });

    const classesData = Array.from(classesMap.values());

    if (classesData.length > 0) {
      const storeResult = await storeTablesData({
        instanceId: selectedInstance.id,
        dataType: "classes",
        data: classesData,
      });

      if (!storeResult.success) {
        console.warn("Failed to store classes data:", storeResult.message);
      }
    }

    return { success: true, data: classesData };
  } catch (error) {
    console.error("Error extracting classes from financial data:", error);
    return {
      success: false,
      data: null,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Extract and store departments data from financial_data
 */
async function extractAndStoreDepartmentsFromFinancialData(
  selectedInstance: any,
  userId: string
): Promise<TablesSyncResult> {
  try {
    const supabase = createClient();
    const { data: financialData, error } = await supabase
      .from("financial_data")
      .select("financial_data")
      .eq("user_id", userId)
      .eq("instance_id", selectedInstance.id)
      .single();

    if (error || !financialData?.financial_data) {
      return {
        success: false,
        data: null,
        error: "No financial data found. Please sync financial data first.",
      };
    }

    // Extract unique departments from financial data
    const departmentsMap = new Map<string, any>();
    const financialDataObj = financialData.financial_data;

    Object.values(financialDataObj).forEach((periodData: any) => {
      if (Array.isArray(periodData)) {
        periodData.forEach((item: any) => {
          const deptName = item.department_name;
          if (
            deptName &&
            deptName !== "(No Department)" &&
            deptName.trim() !== ""
          ) {
            if (!departmentsMap.has(deptName)) {
              departmentsMap.set(deptName, {
                id: `dept-${departmentsMap.size + 1}`,
                name: deptName,
                fullname: deptName,
                parent: null,
                parent_name: null,
                isinactive: false,
                includechildren: false,
              });
            }
          }
        });
      }
    });

    const departmentsData = Array.from(departmentsMap.values());

    if (departmentsData.length > 0) {
      const storeResult = await storeTablesData({
        instanceId: selectedInstance.id,
        dataType: "departments",
        data: departmentsData,
      });

      if (!storeResult.success) {
        console.warn("Failed to store departments data:", storeResult.message);
      }
    }

    return { success: true, data: departmentsData };
  } catch (error) {
    console.error("Error extracting departments from financial data:", error);
    return {
      success: false,
      data: null,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Extract and store locations data from financial_data
 */
async function extractAndStoreLocationsFromFinancialData(
  selectedInstance: any,
  userId: string
): Promise<TablesSyncResult> {
  try {
    const supabase = createClient();
    const { data: financialData, error } = await supabase
      .from("financial_data")
      .select("financial_data")
      .eq("user_id", userId)
      .eq("instance_id", selectedInstance.id)
      .single();

    if (error || !financialData?.financial_data) {
      return {
        success: false,
        data: null,
        error: "No financial data found. Please sync financial data first.",
      };
    }

    // Extract unique locations from financial data
    const locationsMap = new Map<string, any>();
    const financialDataObj = financialData.financial_data;

    Object.values(financialDataObj).forEach((periodData: any) => {
      if (Array.isArray(periodData)) {
        periodData.forEach((item: any) => {
          const locationName = item.location_name;
          if (
            locationName &&
            locationName !== "(No Location)" &&
            locationName.trim() !== ""
          ) {
            if (!locationsMap.has(locationName)) {
              locationsMap.set(locationName, {
                id: `loc-${locationsMap.size + 1}`,
                name: locationName,
                fullname: locationName,
                parent: null,
                parent_name: null,
                isinactive: false,
                includechildren: false,
              });
            }
          }
        });
      }
    });

    const locationsData = Array.from(locationsMap.values());

    if (locationsData.length > 0) {
      const storeResult = await storeTablesData({
        instanceId: selectedInstance.id,
        dataType: "locations",
        data: locationsData,
      });

      if (!storeResult.success) {
        console.warn("Failed to store locations data:", storeResult.message);
      }
    }

    return { success: true, data: locationsData };
  } catch (error) {
    console.error("Error extracting locations from financial data:", error);
    return {
      success: false,
      data: null,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Extract and store subsidiaries data from financial_data
 */
async function extractAndStoreSubsidiariesFromFinancialData(
  selectedInstance: any,
  userId: string
): Promise<TablesSyncResult> {
  try {
    const supabase = createClient();
    const { data: financialData, error } = await supabase
      .from("financial_data")
      .select("financial_data")
      .eq("user_id", userId)
      .eq("instance_id", selectedInstance.id)
      .single();

    if (error || !financialData?.financial_data) {
      return {
        success: false,
        data: null,
        error: "No financial data found. Please sync financial data first.",
      };
    }

    // Extract unique subsidiaries from financial data
    const subsidiariesMap = new Map<string, any>();
    const financialDataObj = financialData.financial_data;

    Object.values(financialDataObj).forEach((periodData: any) => {
      if (Array.isArray(periodData)) {
        periodData.forEach((item: any) => {
          const subName = item.subsidiary_name;
          if (
            subName &&
            subName !== "(No Subsidiary)" &&
            subName.trim() !== ""
          ) {
            if (!subsidiariesMap.has(subName)) {
              subsidiariesMap.set(subName, {
                id: `sub-${subsidiariesMap.size + 1}`,
                name: subName,
                legalname: subName,
                parent: null,
                parent_name: null,
                iselimination: false,
                isinactive: false,
              });
            }
          }
        });
      }
    });

    const subsidiariesData = Array.from(subsidiariesMap.values());

    if (subsidiariesData.length > 0) {
      const storeResult = await storeTablesData({
        instanceId: selectedInstance.id,
        dataType: "subsidiaries",
        data: subsidiariesData,
      });

      if (!storeResult.success) {
        console.warn("Failed to store subsidiaries data:", storeResult.message);
      }
    }

    return { success: true, data: subsidiariesData };
  } catch (error) {
    console.error("Error extracting subsidiaries from financial data:", error);
    return {
      success: false,
      data: null,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Sync and store accounts data
 * Now extracts from financial_data instead of querying NetSuite
 */
export async function syncAndStoreAccountsData(
  selectedInstance: any,
  fetchData?: any // Optional, kept for backward compatibility but not used
): Promise<TablesSyncResult> {
  if (!selectedInstance) {
    return { success: false, data: null, error: "No instance selected" };
  }

  try {
    // Get user ID from session
    const supabase = createClient();
    const { data: sessionData } = await supabase.auth.getSession();
    
    if (!sessionData?.session?.user?.id) {
      return {
        success: false,
        data: null,
        error: "User not authenticated",
      };
    }

    const userId = sessionData.session.user.id;
    return await extractAndStoreAccountsFromFinancialData(selectedInstance, userId);
  } catch (error) {
    console.error("Error syncing accounts:", error);
    return {
      success: false,
      data: null,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Sync and store classes data
 * Now extracts from financial_data instead of querying NetSuite
 */
export async function syncAndStoreClassesData(
  selectedInstance: any,
  fetchData?: any // Optional, kept for backward compatibility but not used
): Promise<TablesSyncResult> {
  if (!selectedInstance) {
    return { success: false, data: null, error: "No instance selected" };
  }

  try {
    // Get user ID from session
    const supabase = createClient();
    const { data: sessionData } = await supabase.auth.getSession();
    
    if (!sessionData?.session?.user?.id) {
      return {
        success: false,
        data: null,
        error: "User not authenticated",
      };
    }

    const userId = sessionData.session.user.id;
    return await extractAndStoreClassesFromFinancialData(selectedInstance, userId);
  } catch (error) {
    console.error("Error syncing classes:", error);
    return {
      success: false,
      data: null,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Sync and store departments data
 * Now extracts from financial_data instead of querying NetSuite
 */
export async function syncAndStoreDepartmentsData(
  selectedInstance: any,
  fetchData?: any // Optional, kept for backward compatibility but not used
): Promise<TablesSyncResult> {
  if (!selectedInstance) {
    return { success: false, data: null, error: "No instance selected" };
  }

  try {
    // Get user ID from session
    const supabase = createClient();
    const { data: sessionData } = await supabase.auth.getSession();
    
    if (!sessionData?.session?.user?.id) {
      return {
        success: false,
        data: null,
        error: "User not authenticated",
      };
    }

    const userId = sessionData.session.user.id;
    return await extractAndStoreDepartmentsFromFinancialData(selectedInstance, userId);
  } catch (error) {
    console.error("Error syncing departments:", error);
    return {
      success: false,
      data: null,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Sync and store locations data
 * Now extracts from financial_data instead of querying NetSuite
 */
export async function syncAndStoreLocationsData(
  selectedInstance: any,
  fetchData?: any // Optional, kept for backward compatibility but not used
): Promise<TablesSyncResult> {
  if (!selectedInstance) {
    return { success: false, data: null, error: "No instance selected" };
  }

  try {
    // Get user ID from session
    const supabase = createClient();
    const { data: sessionData } = await supabase.auth.getSession();
    
    if (!sessionData?.session?.user?.id) {
      return {
        success: false,
        data: null,
        error: "User not authenticated",
      };
    }

    const userId = sessionData.session.user.id;
    return await extractAndStoreLocationsFromFinancialData(selectedInstance, userId);
  } catch (error) {
    console.error("Error syncing locations:", error);
    return {
      success: false,
      data: null,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Sync and store subsidiaries data
 * Now extracts from financial_data instead of querying NetSuite
 */
export async function syncAndStoreSubsidiariesData(
  selectedInstance: any,
  fetchData?: any // Optional, kept for backward compatibility but not used
): Promise<TablesSyncResult> {
  if (!selectedInstance) {
    return { success: false, data: null, error: "No instance selected" };
  }

  try {
    // Get user ID from session
    const supabase = createClient();
    const { data: sessionData } = await supabase.auth.getSession();
    
    if (!sessionData?.session?.user?.id) {
      return {
        success: false,
        data: null,
        error: "User not authenticated",
      };
    }

    const userId = sessionData.session.user.id;
    return await extractAndStoreSubsidiariesFromFinancialData(selectedInstance, userId);
  } catch (error) {
    console.error("Error syncing subsidiaries:", error);
    return {
      success: false,
      data: null,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Sync all tables data and store in database
 * Now extracts from financial_data instead of querying NetSuite
 */
export async function syncAllTablesData(
  selectedInstance: any,
  fetchData?: any // Optional, kept for backward compatibility but not used
): Promise<{
  success: boolean;
  results: Record<string, TablesSyncResult>;
  errors: string[];
}> {
  if (!selectedInstance) {
    return {
      success: false,
      results: {},
      errors: ["No instance selected"],
    };
  }

  const errors: string[] = [];
  const results: Record<string, TablesSyncResult> = {};

  try {
    // Get user ID from session
    const supabase = createClient();
    const { data: sessionData } = await supabase.auth.getSession();
    
    if (!sessionData?.session?.user?.id) {
      return {
        success: false,
        results: {},
        errors: ["User not authenticated"],
      };
    }

    const userId = sessionData.session.user.id;

    // Extract all tables data from financial_data in parallel
    const [
      accountsResult,
      classesResult,
      departmentsResult,
      locationsResult,
      subsidiariesResult,
    ] = await Promise.all([
      extractAndStoreAccountsFromFinancialData(selectedInstance, userId),
      extractAndStoreClassesFromFinancialData(selectedInstance, userId),
      extractAndStoreDepartmentsFromFinancialData(selectedInstance, userId),
      extractAndStoreLocationsFromFinancialData(selectedInstance, userId),
      extractAndStoreSubsidiariesFromFinancialData(selectedInstance, userId),
    ]);

    results.accounts = accountsResult;
    results.classes = classesResult;
    results.departments = departmentsResult;
    results.locations = locationsResult;
    results.subsidiaries = subsidiariesResult;

    // Collect errors
    Object.values(results).forEach((result) => {
      if (!result.success && result.error) {
        errors.push(result.error);
      }
    });

    const success = errors.length === 0;

    return {
      success,
      results,
      errors,
    };
  } catch (error) {
    console.error("Error syncing all tables data:", error);
    return {
      success: false,
      results: {},
      errors: [error instanceof Error ? error.message : "Unknown error"],
    };
  }
}
