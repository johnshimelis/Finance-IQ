"use client";

import React from "react";
import {
  useApplyDashboardFilter,
  useFilterSummary,
} from "../contexts/DashboardFilterContext";

// Example component showing how to use the dashboard filtering system
interface FilteredDataExampleProps {
  data: any[];
  filterField: string; // e.g., 'account', 'class', 'department', etc.
  children: (filteredData: any[]) => React.ReactNode;
}

export default function FilteredDataExample({
  data,
  filterField,
  children,
}: FilteredDataExampleProps) {
  const { isActive, description, selectedCount } = useFilterSummary();
  const filteredData = useApplyDashboardFilter(data, filterField);

  return (
    <div className="space-y-4">
      {/* Filter Status Display */}
      {isActive && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-medium text-blue-900 dark:text-blue-100">
              Filtered Data:
            </span>
            <span className="text-blue-700 dark:text-blue-300">
              {description}
            </span>
            <span className="text-blue-600 dark:text-blue-400">
              ({selectedCount} items selected)
            </span>
          </div>
        </div>
      )}

      {/* Data Display */}
      <div>{children(filteredData || data)}</div>

      {/* Debug Information (remove in production) */}
      {process.env.NODE_ENV === "development" && (
        <div className="text-xs text-muted-foreground bg-gray-100 dark:bg-gray-800 p-2 rounded">
          <div>Original data count: {data?.length || 0}</div>
          <div>Filtered data count: {filteredData?.length || 0}</div>
          <div>Filter field: {filterField}</div>
          <div>Filter active: {isActive ? "Yes" : "No"}</div>
        </div>
      )}
    </div>
  );
}

// Example usage in a dashboard component:
/*
import FilteredDataExample from './FilteredDataExample';

function MyDashboardComponent() {
  const [financialData, setFinancialData] = useState([]);

  return (
    <FilteredDataExample 
      data={financialData} 
      filterField="account" // or "class", "department", etc.
    >
      {(filteredData) => (
        <div>
          {filteredData.map(item => (
            <div key={item.id}>
              {item.name} - {item.amount}
            </div>
          ))}
        </div>
      )}
    </FilteredDataExample>
  );
}
*/
