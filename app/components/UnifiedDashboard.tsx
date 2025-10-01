"use client";

import { useState, useEffect } from "react";
import { useTablesData } from "../hooks/useTablesData";

// Tables
import AccountsTable from "./AccountsTable";
import ClassesTable from "./ClassesTable";
import DepartmentsTable from "./DepartmentsTable";
import LocationsTable from "./LocationsTable";
import SubsidiariesTable from "./SubsidiariesTable";

// Dashboard Section Components
import AccountsDashboard from "@/app/dashboard/componenets/accounts";
import ClassesDashboard from "@/app/dashboard/componenets/classes";
import DepartmentsDashboard from "@/app/dashboard/componenets/departments";
import LocationsDashboard from "@/app/dashboard/componenets/locations";
import SubsidiariesDashboard from "@/app/dashboard/componenets/subsidiaries";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
type SectionType =
  | "accounts"
  | "classes"
  | "departments"
  | "locations"
  | "subsidiaries";

interface SectionData {
  title: string;
  fetchUrl: string;
  query: string;
  tableComponent: React.ComponentType<any>;
  dashboardComponent: React.ComponentType;
  expandedByDefault?: boolean;
}

export default function UnifiedDashboard() {
  const [expandedSections, setExpandedSections] = useState<
    Record<SectionType, boolean>
  >({
    accounts: true,
    classes: false,
    departments: false,
    locations: false,
    subsidiaries: false,
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"table" | "json">("table");
  const [initialLoading, setInitialLoading] = useState(true);
  const { selectedInstance } = useNetSuiteInstance();

  // Use the new persistent tables data hook
  const {
    data: unifiedData,
    loading,
    error,
    syncState,
    fetchData,
    syncData,
    syncTableData,
    hasData,
    refreshData,
  } = useTablesData();

  // Define section configurations with same APIs used in individual components
  const sections: Record<SectionType, SectionData> = {
    accounts: {
      title: "Accounts",
      fetchUrl: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
      query:
        "SELECT child.id, child.acctnumber, child.accountsearchdisplaynamecopy, child.parent, parentAccount.accountsearchdisplaynamecopy AS parent_account, child.currency, c.name as currency_name, child.issummary, child.isinactive, child.accttype FROM account AS child LEFT JOIN account AS parentAccount ON child.parent = parentAccount.id LEFT JOIN Currency as c ON child.currency = c.id",
      tableComponent: AccountsTable,
      dashboardComponent: AccountsDashboard,
      expandedByDefault: true,
    },
    classes: {
      title: "Classes",
      fetchUrl: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
      query:
        "SELECT child.id, child.name, child.fullname, child.parent, parentClass.name AS parent_name, child.isinactive, child.includechildren FROM classification AS child LEFT JOIN classification AS parentClass ON child.parent = parentClass.id",
      tableComponent: ClassesTable,
      dashboardComponent: ClassesDashboard,
    },
    departments: {
      title: "Departments",
      fetchUrl: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
      query:
        "SELECT child.id, child.name, child.fullname, child.parent, parentDept.name AS parent_name, child.isinactive, child.includechildren FROM department AS child LEFT JOIN department AS parentDept ON child.parent = parentDept.id",
      tableComponent: DepartmentsTable,
      dashboardComponent: DepartmentsDashboard,
    },
    locations: {
      title: "Locations",
      fetchUrl: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
      query:
        "SELECT child.id, child.name, child.fullname, child.parent, parentLoc.name AS parent_name, child.isinactive, child.includechildren FROM location AS child LEFT JOIN location AS parentLoc ON child.parent = parentLoc.id",
      tableComponent: LocationsTable,
      dashboardComponent: LocationsDashboard,
    },
    subsidiaries: {
      title: "Subsidiaries",
      fetchUrl: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
      query:
        "SELECT child.id, child.name, child.legalname, child.parent, parentSub.name AS parent_name, child.iselimination, child.isinactive FROM subsidiary AS child LEFT JOIN subsidiary AS parentSub ON child.parent = parentSub.id",
      tableComponent: SubsidiariesTable,
      dashboardComponent: SubsidiariesDashboard,
    },
  };

  // Fetch data for all sections on mount after a slight delay
  useEffect(() => {
    // Show loading state for a short time
    const loadingTimer = setTimeout(() => {
      setInitialLoading(false);
    }, 800);

    return () => clearTimeout(loadingTimer);
  }, []);

  // Toggle section expansion
  const toggleSection = (section: SectionType) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  // Fetch data for a specific section
  const fetchSectionData = async (section: SectionType) => {
    await syncTableData(section);
  };

  // Fetch all data at once
  const fetchAllData = async () => {
    await syncData();
  };

  // Filter data based on search query
  const getFilteredData = (section: SectionType) => {
    if (!unifiedData) return null;

    const data = unifiedData[section];
    if (!data || !searchQuery) return data;

    // Filter array of items directly
    if (Array.isArray(data)) {
      return data.filter((item: any) => {
        return Object.values(item).some(
          (value) =>
            typeof value === "string" &&
            value.toLowerCase().includes(searchQuery.toLowerCase())
        );
      });
    }

    // Handle NetSuite API response format
    if (data.items && Array.isArray(data.items)) {
      return {
        ...data,
        items: data.items.filter((item: any) => {
          return Object.values(item).some(
            (value) =>
              typeof value === "string" &&
              value.toLowerCase().includes(searchQuery.toLowerCase())
          );
        }),
      };
    }

    return data;
  };

  // Render JSON view for a section
  const renderJsonView = (section: SectionType) => {
    if (!unifiedData || !unifiedData[section]) {
      return <div className="text-muted-foreground">No data available</div>;
    }

    return (
      <div className="bg-muted p-4 rounded-md">
        <pre className="text-xs overflow-auto max-h-96">
          {JSON.stringify(unifiedData[section], null, 2)}
        </pre>
      </div>
    );
  };

  if (initialLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-4">
          <div className="h-10 bg-secondary rounded w-1/4"></div>
          <div className="h-8 bg-secondary rounded w-full"></div>
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-20 bg-secondary rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-4">
        <div className="relative w-full sm:w-64">
          <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
            <svg
              className="w-4 h-4 text-muted-foreground"
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 20 20"
            >
              <path
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M19 19L14.5 14.5M9 16A7 7 0 1 0 9 2a7 7 0 0 0 0 14Z"
              />
            </svg>
          </div>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full p-2 pl-10 text-sm text-foreground border border-border rounded-lg bg-white focus:ring-blue-500 focus:border-blue-500"
            placeholder="Search across all sections..."
          />
        </div>

        <div className="flex items-center gap-2">
          {syncState.lastSyncedAt && (
            <span className="text-xs text-muted-foreground">
              Last synced:{" "}
              {new Date(syncState.lastSyncedAt).toLocaleTimeString()}
            </span>
          )}
          <button
            onClick={fetchAllData}
            disabled={loading || syncState.isSyncing}
            className="px-4 py-2 bg-blue-600 dark:bg-blue-600/20 text-white rounded hover:bg-blue-600 disabled:opacity-50 flex items-center"
          >
            {loading || syncState.isSyncing ? (
              <>
                <svg
                  className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                {syncState.isSyncing ? "Syncing..." : "Refreshing..."}
              </>
            ) : (
              <>
                <svg
                  className="w-4 h-4 mr-2"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                Sync All Tables
              </>
            )}
          </button>
        </div>
      </div>

      {/* Unified accordion-style sections */}
      <div className="space-y-4">
        {(Object.keys(sections) as SectionType[]).map((sectionKey) => {
          const section = sections[sectionKey];
          const isExpanded = expandedSections[sectionKey];
          const SectionComponent = section.dashboardComponent;

          return (
            <div
              key={sectionKey}
              className="border border-border rounded-lg bg-card shadow-sm overflow-hidden"
            >
              <div
                onClick={() => toggleSection(sectionKey)}
                className="px-6 py-4 bg-muted flex justify-between items-center cursor-pointer hover:bg-secondary"
              >
                <h2 className="text-xl font-medium text-foreground">
                  {section.title}
                </h2>
                <div className="flex items-center">
                  {isExpanded ? (
                    <svg
                      className="w-5 h-5 text-muted-foreground"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="w-5 h-5 text-muted-foreground"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  )}
                </div>
              </div>

              {isExpanded && (
                <div className="px-6 py-4">
                  {hasData(sectionKey) ? (
                    <SectionComponent
                      data={{
                        items: getFilteredData(sectionKey) || [],
                        count: (getFilteredData(sectionKey) || []).length,
                        hasMore: false,
                        links: [],
                      }}
                      loading={loading}
                      error={error}
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                      <p className="mb-4">
                        No {section.title.toLowerCase()} data available
                      </p>
                      <button
                        onClick={() => fetchSectionData(sectionKey)}
                        disabled={loading || syncState.isSyncing}
                        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                      >
                        {loading || syncState.isSyncing
                          ? "Loading..."
                          : `Load ${section.title}`}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
