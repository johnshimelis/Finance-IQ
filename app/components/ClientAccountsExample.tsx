"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useDataFetch } from "../hooks/useDataFetch";
import AccountsTable from "./AccountsTable";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";



export default function ClientAccountsExample() {
  const [searchQuery, setSearchQuery] = useState("");
  const { selectedInstance } = useNetSuiteInstance();

  // Stabilize the callbacks to prevent infinite loops
  const onSuccess = useCallback((data: any) => {
    console.log("Accounts data fetched successfully:", data);
  }, []);

  const onError = useCallback((error: string) => {
    console.error("Error fetching accounts data:", error);
  }, []);

  const { data, loading, error, fetchData, reset } = useDataFetch<any>({
    onSuccess,
    onError,
  });

  // Fetch data when selectedInstance changes
  useEffect(() => {
    if (selectedInstance) {
      fetchData({
        url: `https://${selectedInstance.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
        method: "POST",
        body: {
          q: "SELECT child.id, child.acctnumber, child.accountsearchdisplaynamecopy, child.parent, parentAccount.accountsearchdisplaynamecopy AS parent_account, child.currency, c.name as currency_name, child.issummary, child.isinactive, child.accttype FROM account AS child LEFT JOIN account AS parentAccount ON child.parent = parentAccount.id LEFT JOIN Currency as c ON child.currency = c.id",
        },
        instanceId: selectedInstance.id,
      });
    }
  }, [selectedInstance]); // Removed fetchData from dependencies

  const handleRefresh = () => {
    fetchData({
      url: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
      method: "POST",
      body: {
        q: "SELECT child.id, child.acctnumber, child.accountsearchdisplaynamecopy, child.parent, parentAccount.accountsearchdisplaynamecopy AS parent_account, child.currency, c.name as currency_name, child.issummary, child.isinactive, child.accttype FROM account AS child LEFT JOIN account AS parentAccount ON child.parent = parentAccount.id LEFT JOIN Currency as c ON child.currency = c.id",
      },
      instanceId: selectedInstance?.id,
    });
  };

  useEffect(() => {
    console.log("data", data , "selectedInstance", selectedInstance);
  }, [data]);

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
            placeholder="Search accounts..."
          />
        </div>

        <button
          onClick={handleRefresh}
          disabled={loading}
          className="px-4 py-2 bg-blue-600 dark:bg-blue-900/20 text-white rounded hover:bg-blue-600 disabled:opacity-50 flex items-center"
        >
          {loading ? (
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
              Refreshing...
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
              Refresh Data
            </>
          )}
        </button>
      </div>

      <AccountsTable
        data={
          data && searchQuery
            ? {
                ...data,
                items: data.items.filter(
                  (account: any) =>
                    account.accountsearchdisplaynamecopy
                      ?.toLowerCase()
                      .includes(searchQuery.toLowerCase()) ||
                    account.acctnumber
                      ?.toLowerCase()
                      .includes(searchQuery.toLowerCase()) ||
                    account.accttype
                      ?.toLowerCase()
                      .includes(searchQuery.toLowerCase())
                ),
              }
            : data
        }
        loading={loading}
        error={error}
      />
    </div>
  );
}
