// Central registry for all demo data
// Provides unified access to all demo data types

import { getDemoFinancialData, getDemoClassificationsData } from "./demoData";
import { getDemoAccountsData } from "./demoAccountsData";
import { getDemoClassesData } from "./demoClassesData";
import { getDemoDepartmentsData } from "./demoDepartmentsData";
import { getDemoLocationsData } from "./demoLocationsData";
import { getDemoSubsidiariesData } from "./demoSubsidiariesData";
import { getDemoBoardsData } from "./demoBoardsData";
import { getDemoReportsData } from "./demoReportsData";
import { getDemoNotificationsData } from "./demoNotificationsData";

export type DemoDataType =
  | "financial"
  | "accounts"
  | "classes"
  | "departments"
  | "locations"
  | "subsidiaries"
  | "boards"
  | "reports"
  | "notifications"
  | "classifications";

/**
 * Get demo data by type
 * @param dataType - The type of demo data to retrieve
 * @param userId - Optional user ID for personalized demo data
 * @returns Demo data for the specified type
 */
export const getDemoData = (dataType: DemoDataType, userId?: string): any => {
  switch (dataType) {
    case "financial":
      return getDemoFinancialData(userId);

    case "accounts":
      return getDemoAccountsData();

    case "classes":
      return getDemoClassesData();

    case "departments":
      return getDemoDepartmentsData();

    case "locations":
      return getDemoLocationsData();

    case "subsidiaries":
      return getDemoSubsidiariesData();

    case "boards":
      return getDemoBoardsData(userId);

    case "reports":
      return getDemoReportsData(userId);

    case "notifications":
      return getDemoNotificationsData(userId);

    case "classifications":
      return getDemoClassificationsData();

    default:
      console.warn(`Unknown demo data type: ${dataType}`);
      return null;
  }
};

/**
 * Check if an instance ID is a demo instance
 * @param instanceId - The instance ID to check
 * @returns True if the instance is a demo instance
 */
export const isDemoInstance = (instanceId?: string | null): boolean => {
  return instanceId === "demo-instance" || instanceId === "demo";
};

/**
 * Get all demo tables data (accounts, classes, departments, locations, subsidiaries)
 * Useful for the Tables page to get all reference data at once
 * @returns Object containing all table types
 */
export const getAllDemoTablesData = () => {
  return {
    accounts: getDemoAccountsData(),
    classes: getDemoClassesData(),
    departments: getDemoDepartmentsData(),
    locations: getDemoLocationsData(),
    subsidiaries: getDemoSubsidiariesData(),
  };
};

/**
 * Get demo data summary for logging/debugging
 * @returns Summary of available demo data
 */
export const getDemoDataSummary = () => {
  return {
    financial: {
      periods: Object.keys(getDemoFinancialData().financial_data).length,
      accounts:
        Object.values(getDemoFinancialData().financial_data)[0]?.length || 0,
    },
    accounts: getDemoAccountsData().length,
    classes: getDemoClassesData().length,
    departments: getDemoDepartmentsData().length,
    locations: getDemoLocationsData().length,
    subsidiaries: getDemoSubsidiariesData().length,
    boards: getDemoBoardsData().length,
    reports: getDemoReportsData().length,
    notifications: getDemoNotificationsData().length,
  };
};

// Export individual getters for direct access
export {
  getDemoFinancialData,
  getDemoAccountsData,
  getDemoClassesData,
  getDemoDepartmentsData,
  getDemoLocationsData,
  getDemoSubsidiariesData,
  getDemoBoardsData,
  getDemoReportsData,
  getDemoNotificationsData,
  getDemoClassificationsData,
};
