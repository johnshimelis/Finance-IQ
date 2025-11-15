"use client";

import { useState, useEffect } from "react";
import { useTablesData } from "../hooks/useTablesData";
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
  columns: Array<{ key: string; label: string }>;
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
  const [viewMode, setViewMode] = useState<Record<SectionType, "table" | "json">>({
    accounts: "table",
    classes: "table",
    departments: "table",
    locations: "table",
    subsidiaries: "table",
  });
  const [currentPage, setCurrentPage] = useState<Record<SectionType, number>>({
    accounts: 1,
    classes: 1,
    departments: 1,
    locations: 1,
    subsidiaries: 1,
  });
  const [itemsPerPage, setItemsPerPage] = useState<Record<SectionType, number>>({
    accounts: 10,
    classes: 10,
    departments: 10,
    locations: 10,
    subsidiaries: 10,
  });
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

  // Define section configurations with column definitions
  const sections: Record<SectionType, SectionData> = {
    accounts: {
      title: "Accounts",
      fetchUrl: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
      query:
        "SELECT child.id, child.acctnumber, child.accountsearchdisplaynamecopy, child.parent, parentAccount.accountsearchdisplaynamecopy AS parent_account, child.currency, c.name as currency_name, child.issummary, child.isinactive, child.accttype FROM account AS child LEFT JOIN account AS parentAccount ON child.parent = parentAccount.id LEFT JOIN Currency as c ON child.currency = c.id",
      columns: [
        { key: "accountsearchdisplaynamecopy", label: "Account" },
        { key: "acctnumber", label: "Number" },
        { key: "accttype", label: "Type" },
        { key: "currency_name", label: "Currency" },
        { key: "parent_account", label: "Parent" },
        { key: "isinactive", label: "Status" },
      ],
      expandedByDefault: true,
    },
    classes: {
      title: "Classes",
      fetchUrl: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
      query:
        "SELECT child.id, child.name, child.fullname, child.parent, parentClass.name AS parent_name, child.isinactive, child.includechildren FROM classification AS child LEFT JOIN classification AS parentClass ON child.parent = parentClass.id",
      columns: [
        { key: "name", label: "Name" },
        { key: "fullname", label: "Full Name" },
        { key: "parent_name", label: "Parent" },
        { key: "isinactive", label: "Status" },
      ],
    },
    departments: {
      title: "Departments",
      fetchUrl: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
      query:
        "SELECT child.id, child.name, child.fullname, child.parent, parentDept.name AS parent_name, child.isinactive, child.includechildren FROM department AS child LEFT JOIN department AS parentDept ON child.parent = parentDept.id",
      columns: [
        { key: "name", label: "Name" },
        { key: "fullname", label: "Full Name" },
        { key: "parent_name", label: "Parent" },
        { key: "isinactive", label: "Status" },
      ],
    },
    locations: {
      title: "Locations",
      fetchUrl: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
      query:
        "SELECT child.id, child.name, child.fullname, child.parent, parentLoc.name AS parent_name, child.isinactive, child.includechildren FROM location AS child LEFT JOIN location AS parentLoc ON child.parent = parentLoc.id",
      columns: [
        { key: "name", label: "Name" },
        { key: "fullname", label: "Full Name" },
        { key: "parent_name", label: "Parent" },
        { key: "isinactive", label: "Status" },
      ],
    },
    subsidiaries: {
      title: "Subsidiaries",
      fetchUrl: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
      query:
        "SELECT child.id, child.name, child.legalname, child.parent, parentSub.name AS parent_name, child.iselimination, child.isinactive FROM subsidiary AS child LEFT JOIN subsidiary AS parentSub ON child.parent = parentSub.id",
      columns: [
        { key: "name", label: "Name" },
        { key: "legalname", label: "Legal Name" },
        { key: "parent_name", label: "Parent" },
        { key: "iselimination", label: "Elimination" },
        { key: "isinactive", label: "Status" },
      ],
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
    console.log("🔄 [TABLES VIEW] fetchAllData called - syncing all tables");
    await syncData();
  };

  // Filter data based on search query
  const getFilteredData = (section: SectionType) => {
    if (!unifiedData) return null;

    const data = unifiedData[section];
    if (!data || !searchQuery) return data;

    // Filter array of items directly (unifiedData returns arrays)
    if (Array.isArray(data)) {
      return data.filter((item: any) => {
        return Object.values(item).some(
          (value) =>
            typeof value === "string" &&
            value.toLowerCase().includes(searchQuery.toLowerCase())
        );
      });
    }

    return data;
  };

  // Render table for a section
  const renderTable = (sectionKey: SectionType) => {
    const section = sections[sectionKey];
    const filteredData = getFilteredData(sectionKey);
    if (!filteredData || !Array.isArray(filteredData) || filteredData.length === 0) {
      return <div className="text-muted-foreground">No data available</div>;
    }

    const page = currentPage[sectionKey];
    const perPage = itemsPerPage[sectionKey];
    const totalPages = Math.ceil(filteredData.length / perPage);
    const indexOfLastItem = page * perPage;
    const indexOfFirstItem = indexOfLastItem - perPage;
    const currentItems = filteredData.slice(indexOfFirstItem, indexOfLastItem);

    const paginate = (pageNumber: number) => {
      setCurrentPage((prev) => ({ ...prev, [sectionKey]: pageNumber }));
    };

    const currentViewMode = viewMode[sectionKey];
    if (currentViewMode === "json") {
      return (
        <div className="bg-muted p-4 rounded-md">
          <pre className="text-xs overflow-auto max-h-96">
            {JSON.stringify(filteredData, null, 2)}
          </pre>
        </div>
      );
    }

    return (
      <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted text-left text-sm font-medium text-muted-foreground">
                {section.columns.map((col) => (
                  <th key={col.key} className="px-6 py-3">
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {currentItems.map((item: any, idx: number) => (
                <tr
                  key={item.id || idx}
                  className="border-b border-border text-sm text-foreground last:border-0 hover:bg-muted"
                >
                  {section.columns.map((col) => {
                    const value = item[col.key];
                    let displayValue = value || "-";
                    
                    // Special handling for status fields
                    if (col.key === "isinactive") {
                      const isInactive = value === "T" || value === true;
                      return (
                        <td key={col.key} className="px-6 py-4">
                          <span
                            className={`px-2 py-1 rounded-full text-xs ${
                              isInactive
                                ? "bg-red-100 text-red-800"
                                : "bg-green-100 text-green-800 dark:text-green-300 dark:bg-green-900/20"
                            }`}
                          >
                            {isInactive ? "Inactive" : "Active"}
                          </span>
                        </td>
                      );
                    }
                    
                    return (
                      <td key={col.key} className="px-6 py-4">
                        {displayValue}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-6 py-3 bg-muted border-t border-border flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            Showing {indexOfFirstItem + 1}-{Math.min(indexOfLastItem, filteredData.length)} of{" "}
            {filteredData.length}
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => paginate(Math.max(1, page - 1))}
              disabled={page === 1}
              className="px-3 py-1 rounded border border-border bg-white text-foreground disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="text-sm text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => paginate(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
              className="px-3 py-1 rounded border border-border bg-white text-foreground disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
            <select
              value={perPage}
              onChange={(e) => {
                setItemsPerPage((prev) => ({ ...prev, [sectionKey]: Number(e.target.value) }));
                setCurrentPage((prev) => ({ ...prev, [sectionKey]: 1 }));
              }}
              className="text-sm border border-border rounded p-1"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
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

          return (
            <div
              key={sectionKey}
              className="border border-border rounded-lg bg-card shadow-sm overflow-hidden"
            >
              <div className="px-6 py-4 bg-muted flex justify-between items-center">
                <h2 
                  onClick={() => toggleSection(sectionKey)}
                  className="text-xl font-medium text-foreground cursor-pointer hover:text-foreground/80"
                >
                  {section.title}
                </h2>
                <div className="flex items-center gap-4">
                  {isExpanded && (
                    <div className="flex space-x-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => setViewMode((prev) => ({ ...prev, [sectionKey]: "table" as const }))}
                        className={`px-3 py-1 text-sm rounded-md ${
                          viewMode[sectionKey] === "table"
                            ? "bg-blue-500 dark:bg-blue-900/20 text-white"
                            : "bg-secondary text-foreground hover:bg-secondary"
                        }`}
                      >
                        Table View
                      </button>
                      <button
                        onClick={() => setViewMode((prev) => ({ ...prev, [sectionKey]: "json" as const }))}
                        className={`px-3 py-1 text-sm rounded-md ${
                          viewMode[sectionKey] === "json"
                            ? "bg-blue-500 dark:bg-blue-900/20 text-white"
                            : "bg-secondary text-foreground hover:bg-secondary"
                        }`}
                      >
                        JSON View
                      </button>
                    </div>
                  )}
                  <div 
                    onClick={() => toggleSection(sectionKey)}
                    className="cursor-pointer"
                  >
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
              </div>

              {isExpanded && (
                <div className="px-6 py-4">
                  {loading ? (
                    <div className="animate-pulse space-y-4">
                      <div className="h-10 bg-secondary rounded"></div>
                      <div className="h-64 bg-secondary rounded"></div>
                    </div>
                  ) : error ? (
                    <div className="text-red-500">
                      <p>Error: {error}</p>
                    </div>
                  ) : hasData(sectionKey) ? (
                    renderTable(sectionKey)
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
