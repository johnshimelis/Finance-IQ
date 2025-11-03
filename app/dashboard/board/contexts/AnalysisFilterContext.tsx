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

export interface AnalysisFilter {
  id: string;
  type: "accounts" | "classes" | "departments" | "locations" | "subsidiaries";
  selectedValues: {
    id: string;
    name: string;
  }[];
}

export interface FilterGroup {
  [key: string]: AnalysisFilter; // key is the filter id
}

export interface ColumnSelection {
  [key: string]: boolean; // columnId: isVisible
}

export interface DimensionColumnConfig {
  dimensionType:
    | "accounts"
    | "classes"
    | "departments"
    | "locations"
    | "subsidiaries"
    | null;
  selectedValues: {
    id: string;
    name: string;
  }[];
}

export type DetailLevel = "summary" | "moderate" | "detailed";

export interface TableColumnSelections {
  baseColumns: ColumnSelection; // existing boolean columns
  dimensionColumns: DimensionColumnConfig;
  detailLevel?: DetailLevel; // Detail view level
}

interface AnalysisFilterContextType {
  // Multiple filters support
  filters: FilterGroup;
  addFilter: (filter: AnalysisFilter) => void;
  updateFilter: (filterId: string, filter: Partial<AnalysisFilter>) => void;
  removeFilter: (filterId: string) => void;
  clearAllFilters: () => void;

  // Legacy single filter support (for backward compatibility)
  currentFilter: AnalysisFilter | null;
  setCurrentFilter: (filter: AnalysisFilter | null) => void;
  clearFilter: () => void;

  isFilterActive: boolean;
  getFilterQuery: () => string | null;
  getFilterDescription: () => string;
  getActiveFiltersCount: () => number;

  // Column selection for each table type
  columnSelections: {
    incomeStatement: TableColumnSelections;
    balanceSheet: TableColumnSelections;
    cashFlow: TableColumnSelections;
    kpiDashboard: TableColumnSelections;
    profitability: TableColumnSelections;
  };
  setColumnSelection: (
    tableType:
      | "incomeStatement"
      | "balanceSheet"
      | "cashFlow"
      | "kpiDashboard"
      | "profitability",
    columnId: string,
    isVisible: boolean
  ) => void;
  resetColumnSelections: (
    tableType?:
      | "incomeStatement"
      | "balanceSheet"
      | "cashFlow"
      | "kpiDashboard"
      | "profitability"
  ) => void;

  // Dimension column management
  setDimensionColumnType: (
    tableType:
      | "incomeStatement"
      | "balanceSheet"
      | "cashFlow"
      | "kpiDashboard"
      | "profitability",
    dimensionType:
      | "accounts"
      | "classes"
      | "departments"
      | "locations"
      | "subsidiaries"
      | null
  ) => void;
  setDimensionColumnValues: (
    tableType:
      | "incomeStatement"
      | "balanceSheet"
      | "cashFlow"
      | "kpiDashboard"
      | "profitability",
    values: { id: string; name: string }[]
  ) => void;
  clearDimensionColumns: (
    tableType:
      | "incomeStatement"
      | "balanceSheet"
      | "cashFlow"
      | "kpiDashboard"
      | "profitability"
  ) => void;
  getDimensionColumns: (
    tableType:
      | "incomeStatement"
      | "balanceSheet"
      | "cashFlow"
      | "kpiDashboard"
      | "profitability"
  ) => DimensionColumnConfig;
  setDimensionColumns: (
    tableType:
      | "incomeStatement"
      | "balanceSheet"
      | "cashFlow"
      | "kpiDashboard"
      | "profitability",
    config: DimensionColumnConfig
  ) => void;

  // Detail level management
  setDetailLevel: (
    tableType:
      | "incomeStatement"
      | "balanceSheet"
      | "cashFlow"
      | "kpiDashboard"
      | "profitability",
    level: DetailLevel
  ) => void;
  getDetailLevel: (
    tableType:
      | "incomeStatement"
      | "balanceSheet"
      | "cashFlow"
      | "kpiDashboard"
      | "profitability"
  ) => DetailLevel;

  // Filter synchronization
  syncFiltersAcrossTabs: () => void;

  // Column configuration management
  setColumnSelections: (selections: {
    incomeStatement: TableColumnSelections;
    balanceSheet: TableColumnSelections;
    cashFlow: TableColumnSelections;
    kpiDashboard: TableColumnSelections;
    profitability: TableColumnSelections;
  }) => void;
}

const AnalysisFilterContext = createContext<
  AnalysisFilterContextType | undefined
>(undefined);

export const useAnalysisFilter = () => {
  const context = useContext(AnalysisFilterContext);
  if (context === undefined) {
    throw new Error(
      "useAnalysisFilter must be used within an AnalysisFilterProvider"
    );
  }
  return context;
};

interface AnalysisFilterProviderProps {
  children: ReactNode;
  initialFilter?: AnalysisFilter | null;
  initialColumns?: {
    incomeStatement: TableColumnSelections;
    balanceSheet: TableColumnSelections;
    cashFlow: TableColumnSelections;
    kpiDashboard: TableColumnSelections;
    profitability: TableColumnSelections;
  };
}

// Default column selections for each table type
const getDefaultColumnSelections = (): {
  incomeStatement: TableColumnSelections;
  balanceSheet: TableColumnSelections;
  cashFlow: TableColumnSelections;
  kpiDashboard: TableColumnSelections;
  profitability: TableColumnSelections;
} => ({
  incomeStatement: {
    baseColumns: {
      account_name: true,
      amount: true,
      previous_amount: true,
      variance: true,
      variance_percent: true,
    },
    dimensionColumns: {
      dimensionType: null,
      selectedValues: [],
    },
    detailLevel: "detailed",
  },
  balanceSheet: {
    baseColumns: {
      account_name: true,
      amount: true,
      previous_amount: true,
      variance: true,
      variance_percent: true,
    },
    dimensionColumns: {
      dimensionType: null,
      selectedValues: [],
    },
    detailLevel: "detailed",
  },
  cashFlow: {
    baseColumns: {
      account_name: true,
      amount: true,
      previous_amount: true,
      variance: true,
      variance_percent: true,
    },
    dimensionColumns: {
      dimensionType: null,
      selectedValues: [],
    },
    detailLevel: "detailed",
  },
  kpiDashboard: {
    baseColumns: {
      name: true,
      result: true,
      status: true,
      direction: true,
    },
    dimensionColumns: {
      dimensionType: null,
      selectedValues: [],
    },
  },
  profitability: {
    baseColumns: {
      name: true,
      result: true,
      status: true,
      direction: true,
    },
    dimensionColumns: {
      dimensionType: null,
      selectedValues: [],
    },
  },
});

export const AnalysisFilterProvider: React.FC<AnalysisFilterProviderProps> = ({
  children,
  initialFilter = null,
  initialColumns,
}) => {
  // Load filters from localStorage on mount
  const [filters, setFilters] = useState<FilterGroup>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("analysisFilters");
        return saved ? JSON.parse(saved) : {};
      } catch (error) {
        console.error("Error loading filters from localStorage:", error);
        return {};
      }
    }
    return {};
  });

  // Legacy single filter state (for backward compatibility)
  const [currentFilter, setCurrentFilter] = useState<AnalysisFilter | null>(
    initialFilter
  );

  const [columnSelections, setColumnSelections] = useState(
    () => initialColumns || getDefaultColumnSelections()
  );

  // Save filters to localStorage whenever they change
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("analysisFilters", JSON.stringify(filters));
        console.log("💾 Saved filters to localStorage:", filters);

        // Dispatch custom event to notify other components
        window.dispatchEvent(
          new CustomEvent("analysisFiltersChanged", { detail: filters })
        );
      } catch (error) {
        console.error("Error saving filters to localStorage:", error);
      }
    }
  }, [filters]);

  // Reload filters from localStorage when page becomes visible or on focus
  useEffect(() => {
    if (typeof window === "undefined") return;

    const reloadFilters = () => {
      try {
        const saved = localStorage.getItem("analysisFilters");
        if (saved) {
          const parsed = JSON.parse(saved);
          // Only update if different from current state
          if (JSON.stringify(parsed) !== JSON.stringify(filters)) {
            console.log("🔄 Reloading filters from localStorage:", parsed);
            setFilters(parsed);
          }
        }
      } catch (error) {
        console.error("Error reloading filters from localStorage:", error);
      }
    };

    // Reload on visibility change (when tab becomes visible)
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        console.log("👁️ Page visible, checking for filter updates...");
        reloadFilters();
      }
    };

    // Reload on window focus
    const handleFocus = () => {
      console.log("🎯 Window focused, checking for filter updates...");
      reloadFilters();
    };

    // Listen for custom event from other components/pages
    const handleCustomEvent = (e: Event) => {
      const customEvent = e as CustomEvent;
      console.log("📡 Received filter change event:", customEvent.detail);
      reloadFilters();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleFocus);
    window.addEventListener("analysisFiltersChanged", handleCustomEvent);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("analysisFiltersChanged", handleCustomEvent);
    };
  }, [filters]);

  // Multiple filters management
  const addFilter = useCallback((filter: AnalysisFilter) => {
    setFilters((prev) => ({
      ...prev,
      [filter.id]: filter,
    }));
  }, []);

  const updateFilter = useCallback(
    (filterId: string, filterUpdate: Partial<AnalysisFilter>) => {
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
    if (typeof window !== "undefined") {
      localStorage.removeItem("analysisFilters");
    }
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

  const setColumnSelection = useCallback(
    (
      tableType:
        | "incomeStatement"
        | "balanceSheet"
        | "cashFlow"
        | "kpiDashboard"
        | "profitability",
      columnId: string,
      isVisible: boolean
    ) => {
      setColumnSelections((prev) => ({
        ...prev,
        [tableType]: {
          ...prev[tableType],
          baseColumns: {
            ...prev[tableType].baseColumns,
            [columnId]: isVisible,
          },
        },
      }));
    },
    []
  );

  const resetColumnSelections = useCallback(
    (
      tableType?:
        | "incomeStatement"
        | "balanceSheet"
        | "cashFlow"
        | "kpiDashboard"
        | "profitability"
    ) => {
      if (tableType) {
        setColumnSelections((prev) => ({
          ...prev,
          [tableType]: getDefaultColumnSelections()[tableType],
        }));
      } else {
        setColumnSelections(getDefaultColumnSelections());
      }
    },
    []
  );

  // Dimension column management functions
  const setDimensionColumnType = useCallback(
    (
      tableType:
        | "incomeStatement"
        | "balanceSheet"
        | "cashFlow"
        | "kpiDashboard"
        | "profitability",
      dimensionType:
        | "accounts"
        | "classes"
        | "departments"
        | "locations"
        | "subsidiaries"
        | null
    ) => {
      setColumnSelections((prev) => {
        const newSelections = { ...prev };

        // Apply to all table types for synchronization
        Object.keys(newSelections).forEach((key) => {
          const tableKey = key as
            | "incomeStatement"
            | "balanceSheet"
            | "cashFlow"
            | "kpiDashboard"
            | "profitability";
          newSelections[tableKey] = {
            ...newSelections[tableKey],
            dimensionColumns: {
              ...newSelections[tableKey].dimensionColumns,
              dimensionType,
              selectedValues: [], // Clear selected values when changing type
            },
          };
        });

        return newSelections;
      });
    },
    []
  );

  const setDimensionColumnValues = useCallback(
    (
      tableType:
        | "incomeStatement"
        | "balanceSheet"
        | "cashFlow"
        | "kpiDashboard"
        | "profitability",
      values: { id: string; name: string }[]
    ) => {
      setColumnSelections((prev) => {
        const newSelections = { ...prev };

        // Apply to all table types for synchronization
        Object.keys(newSelections).forEach((key) => {
          const tableKey = key as
            | "incomeStatement"
            | "balanceSheet"
            | "cashFlow"
            | "kpiDashboard"
            | "profitability";
          newSelections[tableKey] = {
            ...newSelections[tableKey],
            dimensionColumns: {
              ...newSelections[tableKey].dimensionColumns,
              selectedValues: values,
            },
          };
        });

        return newSelections;
      });
    },
    []
  );

  const clearDimensionColumns = useCallback(
    (
      tableType:
        | "incomeStatement"
        | "balanceSheet"
        | "cashFlow"
        | "kpiDashboard"
        | "profitability"
    ) => {
      setColumnSelections((prev) => {
        const newSelections = { ...prev };

        // Apply to all table types for synchronization
        Object.keys(newSelections).forEach((key) => {
          const tableKey = key as
            | "incomeStatement"
            | "balanceSheet"
            | "cashFlow"
            | "kpiDashboard"
            | "profitability";
          newSelections[tableKey] = {
            ...newSelections[tableKey],
            dimensionColumns: {
              dimensionType: null,
              selectedValues: [],
            },
          };
        });

        return newSelections;
      });
    },
    []
  );

  const getDimensionColumns = useCallback(
    (
      tableType:
        | "incomeStatement"
        | "balanceSheet"
        | "cashFlow"
        | "kpiDashboard"
        | "profitability"
    ): DimensionColumnConfig => {
      return columnSelections[tableType].dimensionColumns;
    },
    [columnSelections]
  );

  const setDimensionColumns = useCallback(
    (
      tableType:
        | "incomeStatement"
        | "balanceSheet"
        | "cashFlow"
        | "kpiDashboard"
        | "profitability",
      config: DimensionColumnConfig
    ) => {
      setColumnSelections((prev) => {
        const newSelections = { ...prev };

        // Apply to all table types for synchronization
        Object.keys(newSelections).forEach((key) => {
          const tableKey = key as
            | "incomeStatement"
            | "balanceSheet"
            | "cashFlow"
            | "kpiDashboard"
            | "profitability";
          newSelections[tableKey] = {
            ...newSelections[tableKey],
            dimensionColumns: config,
          };
        });

        return newSelections;
      });
    },
    []
  );

  // Detail level management functions
  const setDetailLevel = useCallback(
    (
      tableType:
        | "incomeStatement"
        | "balanceSheet"
        | "cashFlow"
        | "kpiDashboard"
        | "profitability",
      level: DetailLevel
    ) => {
      console.log(
        `[AnalysisFilterContext] Setting detail level for ${tableType} to ${level}`
      );
      setColumnSelections((prev) => {
        const updated = {
          ...prev,
          [tableType]: {
            ...prev[tableType],
            detailLevel: level,
          },
        };
        console.log(
          `[AnalysisFilterContext] Updated columnSelections for ${tableType}:`,
          updated[tableType]
        );
        return updated;
      });
    },
    []
  );

  const getDetailLevel = useCallback(
    (
      tableType:
        | "incomeStatement"
        | "balanceSheet"
        | "cashFlow"
        | "kpiDashboard"
        | "profitability"
    ): DetailLevel => {
      return columnSelections[tableType].detailLevel || "detailed";
    },
    [columnSelections]
  );

  const syncFiltersAcrossTabs = useCallback(() => {
    // This function can be used to trigger re-renders across all tabs
    // when filter state changes
    console.log("Syncing filters across tabs:", currentFilter);
  }, [currentFilter]);

  // Method to update column selections from external data
  const updateColumnSelections = useCallback(
    (selections: {
      incomeStatement: TableColumnSelections;
      balanceSheet: TableColumnSelections;
      cashFlow: TableColumnSelections;
      kpiDashboard: TableColumnSelections;
      profitability: TableColumnSelections;
    }) => {
      setColumnSelections(selections);
    },
    []
  );

  // Update filter when initialFilter changes
  useEffect(() => {
    setCurrentFilter(initialFilter);
  }, [initialFilter]);

  // Update column selections when initialColumns changes
  useEffect(() => {
    if (initialColumns) {
      // Ensure profitability is included in initialColumns
      const completeColumns = {
        ...getDefaultColumnSelections(),
        ...initialColumns,
      };
      setColumnSelections(completeColumns);
    }
  }, [initialColumns]);

  // Memoize context value to ensure proper reactivity
  // This prevents unnecessary re-renders while ensuring components update when relevant state changes
  const value: AnalysisFilterContextType = useMemo(
    () => ({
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
      columnSelections,
      setColumnSelection,
      resetColumnSelections,

      // Dimension column management
      setDimensionColumnType,
      setDimensionColumnValues,
      clearDimensionColumns,
      getDimensionColumns,
      setDimensionColumns,

      // Detail level management
      setDetailLevel,
      getDetailLevel,

      // Column configuration management
      setColumnSelections: updateColumnSelections,

      syncFiltersAcrossTabs,
    }),
    [
      filters,
      addFilter,
      updateFilter,
      removeFilter,
      clearAllFilters,
      currentFilter,
      setCurrentFilter,
      clearFilter,
      isFilterActive,
      getFilterQuery,
      getFilterDescription,
      getActiveFiltersCount,
      columnSelections, // This is the key dependency - when this changes, context updates
      setColumnSelection,
      resetColumnSelections,
      setDimensionColumnType,
      setDimensionColumnValues,
      clearDimensionColumns,
      getDimensionColumns,
      setDimensionColumns,
      setDetailLevel,
      getDetailLevel,
      updateColumnSelections,
      syncFiltersAcrossTabs,
    ]
  );

  return (
    <AnalysisFilterContext.Provider value={value}>
      {children}
    </AnalysisFilterContext.Provider>
  );
};
