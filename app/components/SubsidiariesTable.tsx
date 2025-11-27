"use client";

import { useState } from "react";

interface Subsidiary {
  id: string;
  name: string;
  parent?: string;
  parent_name?: string;
  iselimination: string;
  currency: string;
  currency_name: string;
  country: string;
  links?: any[];
}

interface SubsidiariesTableProps {
  data: {
    items: Subsidiary[];
    count: number;
    hasMore: boolean;
    links: any[];
  } | null;
  loading: boolean;
  error: string | null;
}

export default function SubsidiariesTable({
  data,
  loading,
  error,
}: SubsidiariesTableProps) {
  const [viewMode, setViewMode] = useState<"table" | "json">("table");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [activeTab, setActiveTab] = useState<"all" | "active" | "elimination">(
    "all"
  );

  if (loading) {
    return (
      <div className="w-full p-4 bg-white rounded-lg border border-border shadow-sm">
        <div className="animate-pulse flex space-x-4">
          <div className="flex-1 space-y-6 py-1">
            <div className="h-4 bg-secondary rounded w-3/4"></div>
            <div className="space-y-3">
              <div className="grid grid-cols-6 gap-4">
                <div className="h-4 bg-secondary rounded col-span-1"></div>
                <div className="h-4 bg-secondary rounded col-span-1"></div>
                <div className="h-4 bg-secondary rounded col-span-1"></div>
                <div className="h-4 bg-secondary rounded col-span-1"></div>
                <div className="h-4 bg-secondary rounded col-span-1"></div>
                <div className="h-4 bg-secondary rounded col-span-1"></div>
              </div>
              <div className="h-4 bg-secondary rounded"></div>
              <div className="h-4 bg-secondary rounded"></div>
              <div className="h-4 bg-secondary rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full p-4 bg-white rounded-lg border border-red-200 dark:border-red-800 text-red-500 shadow-sm">
        <h2 className="text-lg font-medium mb-2">Error Loading Subsidiaries</h2>
        <p>{error}</p>
      </div>
    );
  }

  if (!data || !data.items || data.items.length === 0) {
    return (
      <div className="w-full p-4 bg-white rounded-lg border border-border shadow-sm">
        <h2 className="text-lg font-medium text-foreground">
          No subsidiaries data available
        </h2>
      </div>
    );
  }

  // Filter subsidiaries based on active tab
  const filteredSubsidiaries = data.items.filter((subsidiary) => {
    if (activeTab === "all") return true;
    if (activeTab === "active") return subsidiary.iselimination !== "T";
    if (activeTab === "elimination") return subsidiary.iselimination === "T";
    return true;
  });

  // Pagination logic
  const totalPages = Math.ceil(filteredSubsidiaries.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredSubsidiaries.slice(
    indexOfFirstItem,
    indexOfLastItem
  );

  // Pagination controls
  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);
  const nextPage = () =>
    setCurrentPage((prev) => Math.min(prev + 1, totalPages));
  const prevPage = () => setCurrentPage((prev) => Math.max(prev - 1, 1));

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
      <div className="px-6 py-4 border-b border-border flex justify-between items-center">
        <h2 className="text-lg font-medium text-foreground">SUBSIDIARIES</h2>
        <div className="flex space-x-2">
          <button
            onClick={() => setViewMode("table")}
            className={`px-3 py-1 text-sm rounded-md ${
              viewMode === "table"
                ? "bg-blue-500 dark:bg-blue-900/20 text-white"
                : "bg-secondary text-foreground hover:bg-secondary"
            }`}
          >
            Table View
          </button>
          <button
            onClick={() => setViewMode("json")}
            className={`px-3 py-1 text-sm rounded-md ${
              viewMode === "json"
                ? "bg-blue-500 dark:bg-blue-900/20 text-white"
                : "bg-secondary text-foreground hover:bg-secondary"
            }`}
          >
            JSON View
          </button>
        </div>
      </div>

      {viewMode === "table" ? (
        <>
          <div className="px-6 py-3 bg-muted border-b border-border">
            <div className="flex items-center">
              <div className="flex space-x-1">
                <button
                  onClick={() => {
                    setActiveTab("all");
                    setCurrentPage(1);
                  }}
                  className={`px-3 py-1 text-sm rounded-md ${
                    activeTab === "all"
                      ? "bg-blue-500 dark:bg-blue-900/20 text-white"
                      : "bg-white text-foreground hover:bg-secondary"
                  }`}
                >
                  All
                </button>
                <button
                  onClick={() => {
                    setActiveTab("active");
                    setCurrentPage(1);
                  }}
                  className={`px-3 py-1 text-sm rounded-md ${
                    activeTab === "active"
                      ? "bg-blue-500 dark:bg-blue-900/20 text-white"
                      : "bg-white text-foreground hover:bg-secondary"
                  }`}
                >
                  Active
                </button>
                <button
                  onClick={() => {
                    setActiveTab("elimination");
                    setCurrentPage(1);
                  }}
                  className={`px-3 py-1 text-sm rounded-md ${
                    activeTab === "elimination"
                      ? "bg-blue-500 dark:bg-blue-900/20 text-white"
                      : "bg-white text-foreground hover:bg-secondary"
                  }`}
                >
                  Elimination
                </button>
              </div>

              <div className="ml-auto flex items-center space-x-2">
                <span className="text-sm text-muted-foreground">Show:</span>
                <select
                  value={itemsPerPage}
                  onChange={(e) => {
                    setItemsPerPage(Number(e.target.value));
                    setCurrentPage(1);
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

          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted text-left text-sm font-medium text-muted-foreground">
                  <th className="px-6 py-3">Name</th>
                  <th className="px-6 py-3">Country</th>
                  <th className="px-6 py-3">Currency</th>
                  <th className="px-6 py-3">Parent</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {currentItems.map((subsidiary) => (
                  <tr
                    key={subsidiary.id}
                    className="border-b border-border text-sm text-foreground last:border-0 hover:bg-muted"
                  >
                    <td className="px-6 py-4 font-medium">{subsidiary.name}</td>
                    <td className="px-6 py-4">{subsidiary.country}</td>
                    <td className="px-6 py-4">{subsidiary.currency_name}</td>
                    <td className="px-6 py-4">
                      {subsidiary.parent_name || "-"}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-1 rounded-full text-xs ${
                          subsidiary.iselimination === "T"
                            ? "bg-amber-100 text-amber-800 dark:text-amber-300 dark:bg-amber-900/20"
                            : "bg-green-100 text-green-800 dark:text-green-300 dark:bg-green-900/20"
                        }`}
                      >
                        {subsidiary.iselimination === "T"
                          ? "Elimination"
                          : "Active"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-6 py-3 bg-muted border-t border-border flex items-center justify-between">
            <div className="text-sm text-muted-foreground">
              Showing {indexOfFirstItem + 1}-
              {Math.min(indexOfLastItem, filteredSubsidiaries.length)} of{" "}
              {filteredSubsidiaries.length} subsidiaries
            </div>
            <div className="flex space-x-1">
              <button
                onClick={prevPage}
                disabled={currentPage === 1}
                className="px-3 py-1 rounded border border-border bg-white text-foreground disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                // Show 5 pages max, centered around current page
                let pageNum;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (currentPage <= 3) {
                  pageNum = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = currentPage - 2 + i;
                }

                return (
                  <button
                    key={pageNum}
                    onClick={() => paginate(pageNum)}
                    className={`w-8 h-8 flex items-center justify-center rounded ${
                      currentPage === pageNum
                        ? "bg-blue-500 dark:bg-blue-900/20 text-white"
                        : "border border-border bg-white text-foreground hover:bg-secondary"
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                onClick={nextPage}
                disabled={currentPage === totalPages}
                className="px-3 py-1 rounded border border-border bg-white text-foreground disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="p-4">
          <pre className="bg-muted p-4 rounded overflow-auto text-xs max-h-[500px]">
            {JSON.stringify(data, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
