"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";

export interface DashboardFilter {
  type: "accounts" | "classes" | "departments" | "locations" | "subsidiaries";
  selectedValues: {
    id: string;
    name: string;
  }[];
}

interface DashboardFilterContextType {
  currentFilter: DashboardFilter | null;
  setCurrentFilter: (filter: DashboardFilter | null) => void;
  clearFilter: () => void;
  isFilterActive: boolean;
  getFilterQuery: () => string | null;
  getFilterDescription: () => string;
}

const DashboardFilterContext = createContext<
  DashboardFilterContextType | undefined
>(undefined);

export const useDashboardFilter = () => {
  const context = useContext(DashboardFilterContext);
  if (context === undefined) {
    throw new Error(
      "useDashboardFilter must be used within a DashboardFilterProvider"
    );
  }
  return context;
};

interface DashboardFilterProviderProps {
  children: ReactNode;
  initialFilter?: DashboardFilter | null;
}

export const DashboardFilterProvider: React.FC<
  DashboardFilterProviderProps
> = ({ children, initialFilter = null }) => {
  const [currentFilter, setCurrentFilter] = useState<DashboardFilter | null>(
    initialFilter
  );

  const clearFilter = () => {
    setCurrentFilter(null);
  };

  const isFilterActive =
    currentFilter !== null && currentFilter.selectedValues.length > 0;

  const getFilterQuery = (): string | null => {
    if (!currentFilter || currentFilter.selectedValues.length === 0) {
      return null;
    }

    const ids = currentFilter.selectedValues.map((v) => v.id).join(",");

    switch (currentFilter.type) {
      case "accounts":
        return `account IN (${ids})`;
      case "classes":
        return `class_name IN (${ids})`;
      case "departments":
        return `department_name IN (${ids})`;
      case "locations":
        return `location_name IN (${ids})`;
      case "subsidiaries":
        return `subsidiary_name IN (${ids})`;
      default:
        return null;
    }
  };

  const getFilterDescription = (): string => {
    if (!currentFilter || currentFilter.selectedValues.length === 0) {
      return "No filters applied";
    }

    const typeName =
      currentFilter.type.charAt(0).toUpperCase() +
      currentFilter.type.slice(1, -1);
    const count = currentFilter.selectedValues.length;

    if (count === 1) {
      return `Filtered by ${typeName}: ${currentFilter.selectedValues[0].name}`;
    } else if (count <= 3) {
      const names = currentFilter.selectedValues.map((v) => v.name).join(", ");
      return `Filtered by ${typeName}: ${names}`;
    } else {
      return `Filtered by ${typeName}: ${count} items selected`;
    }
  };

  // Update filter when initialFilter changes
  useEffect(() => {
    setCurrentFilter(initialFilter);
  }, [initialFilter]);

  const value: DashboardFilterContextType = {
    currentFilter,
    setCurrentFilter,
    clearFilter,
    isFilterActive,
    getFilterQuery,
    getFilterDescription,
  };

  return (
    <DashboardFilterContext.Provider value={value}>
      {children}
    </DashboardFilterContext.Provider>
  );
};

// Hook to apply filters to data
export const useApplyDashboardFilter = <T extends Record<string, any>>(
  data: T[] | null,
  filterField: string
): T[] | null => {
  const { currentFilter, isFilterActive } = useDashboardFilter();

  if (!data || !isFilterActive || !currentFilter) {
    return data;
  }

  const selectedIds = new Set(currentFilter.selectedValues.map((v) => v.id));

  return data.filter((item) => {
    const itemValue = item[filterField];
    if (Array.isArray(itemValue)) {
      return itemValue.some((val) => selectedIds.has(val));
    }
    return selectedIds.has(itemValue);
  });
};

// Hook to get filter summary for display
export const useFilterSummary = () => {
  const { currentFilter, isFilterActive, getFilterDescription } =
    useDashboardFilter();

  return {
    isActive: isFilterActive,
    description: getFilterDescription(),
    type: currentFilter?.type,
    selectedCount: currentFilter?.selectedValues.length || 0,
  };
};
