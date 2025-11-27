"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
  useCallback,
  useMemo,
} from "react";

export interface DashboardFilter {
  type: "accounts" | "classes" | "departments" | "locations" | "subsidiaries";
  selectedValues: {
    id: string;
    name: string;
  }[];
}

export interface FilterGroup {
  [key: string]: DashboardFilter; // key is the filter id
}

interface DashboardFilterContextType {
  // Multiple filters support
  filters: FilterGroup;
  addFilter: (filter: DashboardFilter) => void;
  updateFilter: (filterId: string, filter: Partial<DashboardFilter>) => void;
  removeFilter: (filterId: string) => void;
  clearAllFilters: () => void;

  // Legacy single filter support (for backward compatibility)
  currentFilter: DashboardFilter | null;
  setCurrentFilter: (filter: DashboardFilter | null) => void;
  clearFilter: () => void;

  // Common properties
  isFilterActive: boolean;
  getFilterQuery: () => string | null;
  getFilterDescription: () => string;
  getActiveFiltersCount: () => number;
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
  initialFilters?: FilterGroup;
}

export const DashboardFilterProvider: React.FC<
  DashboardFilterProviderProps
> = ({ children, initialFilter = null, initialFilters = {} }) => {
  // Multiple filters state
  const [filters, setFilters] = useState<FilterGroup>(initialFilters);

  // Legacy single filter state (for backward compatibility)
  const [currentFilter, setCurrentFilter] = useState<DashboardFilter | null>(
    initialFilter
  );

  // Multiple filters management
  const addFilter = useCallback((filter: DashboardFilter) => {
    setFilters((prev) => ({
      ...prev,
      [filter.type]: filter,
    }));
  }, []);

  const updateFilter = useCallback(
    (filterId: string, filterUpdate: Partial<DashboardFilter>) => {
      setFilters((prev) => ({
        ...prev,
        [filterId]: {
          ...prev[filterId],
          ...filterUpdate,
        },
      }));
    },
    []
  );

  const removeFilter = useCallback((filterId: string) => {
    setFilters((prev) => {
      const newFilters = { ...prev };
      delete newFilters[filterId];
      return newFilters;
    });
  }, []);

  const clearAllFilters = useCallback(() => {
    setFilters({});
  }, []);

  const clearFilter = useCallback(() => {
    setCurrentFilter(null);
  }, []);

  const isFilterActive = useMemo(() => {
    const hasActiveFilters = Object.values(filters).some(
      (filter) => filter.selectedValues.length > 0
    );
    const hasLegacyFilter =
      currentFilter !== null && currentFilter.selectedValues.length > 0;
    return hasActiveFilters || hasLegacyFilter;
  }, [filters, currentFilter]);

  const getActiveFiltersCount = useCallback(() => {
    return Object.values(filters).filter(
      (filter) => filter.selectedValues.length > 0
    ).length;
  }, [filters]);

  const getFilterQuery = useCallback((): string | null => {
    const activeFilters = Object.values(filters).filter(
      (filter) => filter.selectedValues.length > 0
    );

    if (activeFilters.length === 0) {
      // Fallback to legacy single filter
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
    }

    // Build query for multiple filters
    const conditions = activeFilters
      .map((filter) => {
        const ids = filter.selectedValues.map((v) => v.id).join(",");
        switch (filter.type) {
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
      })
      .filter(Boolean);

    return conditions.length > 0 ? conditions.join(" AND ") : null;
  }, [filters, currentFilter]);

  const getFilterDescription = useCallback((): string => {
    const activeFilters = Object.values(filters).filter(
      (filter) => filter.selectedValues.length > 0
    );

    if (activeFilters.length === 0) {
      // Fallback to legacy single filter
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
        const names = currentFilter.selectedValues
          .map((v) => v.name)
          .join(", ");
        return `Filtered by ${typeName}: ${names}`;
      } else {
        return `Filtered by ${typeName}: ${count} items selected`;
      }
    }

    // Multiple filters description
    if (activeFilters.length === 1) {
      const filter = activeFilters[0];
      const typeName =
        filter.type.charAt(0).toUpperCase() + filter.type.slice(1, -1);
      const count = filter.selectedValues.length;

      if (count === 1) {
        return `${typeName}: ${filter.selectedValues[0].name}`;
      } else if (count <= 3) {
        const names = filter.selectedValues.map((v) => v.name).join(", ");
        return `${typeName}: ${names}`;
      } else {
        return `${typeName}: ${count} items`;
      }
    } else {
      const filterTypes = activeFilters.map((filter) => {
        const typeName =
          filter.type.charAt(0).toUpperCase() + filter.type.slice(1, -1);
        return `${typeName} (${filter.selectedValues.length})`;
      });
      return `${filterTypes.join(", ")}`;
    }
  }, [filters, currentFilter]);

  // Update filter when initialFilter changes
  useEffect(() => {
    setCurrentFilter(initialFilter);
  }, [initialFilter]);

  // Update filters when initialFilters changes
  // Only update if actually different to prevent infinite loops
  useEffect(() => {
    if (initialFilters && Object.keys(initialFilters).length > 0) {
      // Only update if actually different
      const isDifferent =
        JSON.stringify(filters) !== JSON.stringify(initialFilters);
      if (isDifferent) {
        setFilters(initialFilters);
      }
    }
  }, [initialFilters]); // Removed filters from dependencies to prevent loop

  const value: DashboardFilterContextType = {
    // Multiple filters
    filters,
    addFilter,
    updateFilter,
    removeFilter,
    clearAllFilters,

    // Legacy single filter
    currentFilter,
    setCurrentFilter,
    clearFilter,

    // Common
    isFilterActive,
    getFilterQuery,
    getFilterDescription,
    getActiveFiltersCount,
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
