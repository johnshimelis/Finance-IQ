import {
  storeTablesData,
  TablesDataType,
} from "@/app/lib/actions/tables-data-client";

export interface TablesSyncResult {
  success: boolean;
  data: any[] | null;
  error?: string;
}

/**
 * Sync and store accounts data
 */
export async function syncAndStoreAccountsData(
  selectedInstance: any,
  fetchData: any
): Promise<TablesSyncResult> {
  if (!selectedInstance) {
    return { success: false, data: null, error: "No instance selected" };
  }

  try {
    const query =
      "SELECT child.id, child.acctnumber, child.accountsearchdisplaynamecopy, child.parent, parentAccount.accountsearchdisplaynamecopy AS parent_account, child.currency, c.name as currency_name, child.issummary, child.isinactive, child.accttype FROM account AS child LEFT JOIN account AS parentAccount ON child.parent = parentAccount.id LEFT JOIN Currency as c ON child.currency = c.id";

    const response = await fetchData({
      url: `https://${selectedInstance.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
      method: "POST",
      body: { q: query },
      instanceId: selectedInstance.id,
    });

    const accountsData = response?.data?.items || [];

    if (accountsData.length > 0) {
      // Store in database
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
 */
export async function syncAndStoreClassesData(
  selectedInstance: any,
  fetchData: any
): Promise<TablesSyncResult> {
  if (!selectedInstance) {
    return { success: false, data: null, error: "No instance selected" };
  }

  try {
    const query =
      "SELECT child.id, child.name, child.fullname, child.parent, parentClass.name AS parent_name, child.isinactive, child.includechildren FROM classification AS child LEFT JOIN classification AS parentClass ON child.parent = parentClass.id";

    const response = await fetchData({
      url: `https://${selectedInstance.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
      method: "POST",
      body: { q: query },
      instanceId: selectedInstance.id,
    });

    const classesData = response?.data?.items || [];

    if (classesData.length > 0) {
      // Store in database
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
 */
export async function syncAndStoreDepartmentsData(
  selectedInstance: any,
  fetchData: any
): Promise<TablesSyncResult> {
  if (!selectedInstance) {
    return { success: false, data: null, error: "No instance selected" };
  }

  try {
    const query =
      "SELECT child.id, child.name, child.fullname, child.parent, parentDept.name AS parent_name, child.isinactive, child.includechildren FROM department AS child LEFT JOIN department AS parentDept ON child.parent = parentDept.id";

    const response = await fetchData({
      url: `https://${selectedInstance.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
      method: "POST",
      body: { q: query },
      instanceId: selectedInstance.id,
    });

    const departmentsData = response?.data?.items || [];

    if (departmentsData.length > 0) {
      // Store in database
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
 */
export async function syncAndStoreLocationsData(
  selectedInstance: any,
  fetchData: any
): Promise<TablesSyncResult> {
  if (!selectedInstance) {
    return { success: false, data: null, error: "No instance selected" };
  }

  try {
    const query =
      "SELECT child.id, child.name, child.fullname, child.parent, parentLoc.name AS parent_name, child.isinactive, child.includechildren FROM location AS child LEFT JOIN location AS parentLoc ON child.parent = parentLoc.id";

    const response = await fetchData({
      url: `https://${selectedInstance.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
      method: "POST",
      body: { q: query },
      instanceId: selectedInstance.id,
    });

    const locationsData = response?.data?.items || [];

    if (locationsData.length > 0) {
      // Store in database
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
 */
export async function syncAndStoreSubsidiariesData(
  selectedInstance: any,
  fetchData: any
): Promise<TablesSyncResult> {
  if (!selectedInstance) {
    return { success: false, data: null, error: "No instance selected" };
  }

  try {
    const query =
      "SELECT child.id, child.name, child.legalname, child.parent, parentSub.name AS parent_name, child.iselimination, child.isinactive FROM subsidiary AS child LEFT JOIN subsidiary AS parentSub ON child.parent = parentSub.id";

    const response = await fetchData({
      url: `https://${selectedInstance.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
      method: "POST",
      body: { q: query },
      instanceId: selectedInstance.id,
    });

    console.log("THE RESPONSE FOR SUBSIDIARIES");

    console.log(response);

    const subsidiariesData = response?.data?.items || [];

    console.log("SUBSIDIARIES DATA TO STORE:", subsidiariesData);
    console.log("SUBSIDIARIES DATA LENGTH:", subsidiariesData.length);

    if (subsidiariesData.length > 0) {
      console.log("ATTEMPTING TO STORE SUBSIDIARIES DATA...");
      // Store in database
      const storeResult = await storeTablesData({
        instanceId: selectedInstance.id,
        dataType: "subsidiaries",
        data: subsidiariesData,
      });

      console.log("STORE RESULT:", storeResult);

      if (!storeResult.success) {
        console.warn("Failed to store subsidiaries data:", storeResult.message);
      } else {
        console.log("Successfully stored subsidiaries data!");
      }
    } else {
      console.log("No subsidiaries data to store");
    }

    return { success: true, data: subsidiariesData };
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
 */
export async function syncAllTablesData(
  selectedInstance: any,
  fetchData: any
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
    // Sync all tables data in parallel
    const [
      accountsResult,
      classesResult,
      departmentsResult,
      locationsResult,
      subsidiariesResult,
    ] = await Promise.all([
      syncAndStoreAccountsData(selectedInstance, fetchData),
      syncAndStoreClassesData(selectedInstance, fetchData),
      syncAndStoreDepartmentsData(selectedInstance, fetchData),
      syncAndStoreLocationsData(selectedInstance, fetchData),
      syncAndStoreSubsidiariesData(selectedInstance, fetchData),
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
