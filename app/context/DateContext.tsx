"use client";

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
} from "react";

interface DateContextType {
  // Core date state
  year: string;
  month: string;
  viewMode: "monthly" | "quarterly";
  activeQuarter: 1 | 2 | 3 | 4;

  // Date range boundaries (shared globally)
  startDate: string | null;
  endDate: string | null;

  // Synchronization state
  lastUpdated: number;
  updateSource: string | null;

  // Global state management
  isInitialized: boolean;
  hasUserSetDate: boolean;

  // Actions
  setYear: (year: string, source?: string) => void;
  setMonth: (month: string, source?: string) => void;
  setViewMode: (mode: "monthly" | "quarterly", source?: string) => void;
  setActiveQuarter: (quarter: 1 | 2 | 3 | 4, source?: string) => void;
  setDateRange: (
    start: string | null,
    end: string | null,
    source?: string
  ) => void;

  // Batch update for multiple changes at once
  updateDateState: (
    updates: Partial<{
      year: string;
      month: string;
      viewMode: "monthly" | "quarterly";
      activeQuarter: 1 | 2 | 3 | 4;
    }>,
    source?: string
  ) => void;

  // Prevent override during initialization
  preventOverride: () => void;
  allowOverride: () => void;
}

const DateContext = createContext<DateContextType | undefined>(undefined);

export function DateProvider({ children }: { children: React.ReactNode }) {
  // Get current date for defaults
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const currentMonth = String(currentDate.getMonth() + 1).padStart(2, "0");

  const [year, setYearState] = useState(currentYear.toString());
  const [month, setMonthState] = useState(currentMonth);
  const [viewMode, setViewModeState] = useState<"monthly" | "quarterly">(
    "monthly"
  );
  const [activeQuarter, setActiveQuarterState] = useState<1 | 2 | 3 | 4>(1);
  const [startDate, setStartDateState] = useState<string | null>(null);
  const [endDate, setEndDateState] = useState<string | null>(null);

  // Synchronization state
  const [lastUpdated, setLastUpdated] = useState(Date.now());
  const [updateSource, setUpdateSource] = useState<string | null>(null);

  // Global state management
  const [isInitialized, setIsInitialized] = useState(false);
  const [hasUserSetDate, setHasUserSetDate] = useState(false);
  const overridePrevented = useRef(false);

  // Helper function to update timestamp and source
  const updateSyncState = useCallback((source?: string) => {
    setLastUpdated(Date.now());
    setUpdateSource(source || null);
    setHasUserSetDate(true);
  }, []);

  // Prevent override during initialization
  const preventOverride = useCallback(() => {
    overridePrevented.current = true;
  }, []);

  const allowOverride = useCallback(() => {
    overridePrevented.current = false;
  }, []);

  const setYear = useCallback(
    (newYear: string, source?: string) => {
      // Only allow override if not prevented or if user is explicitly setting it
      if (!overridePrevented.current || source) {
        setYearState(newYear);
        updateSyncState(source);
      }
    },
    [updateSyncState]
  );

  const setMonth = useCallback(
    (newMonth: string, source?: string) => {
      if (!overridePrevented.current || source) {
        setMonthState(newMonth);
        updateSyncState(source);
      }
    },
    [updateSyncState]
  );

  const setViewMode = useCallback(
    (newViewMode: "monthly" | "quarterly", source?: string) => {
      if (!overridePrevented.current || source) {
        // Synchronize the period when switching views
        if (newViewMode === "quarterly") {
          // Switching to quarterly: set the quarter based on current month
          const monthNum = parseInt(month);
          let quarter: 1 | 2 | 3 | 4;
          if (monthNum >= 1 && monthNum <= 3) quarter = 1;
          else if (monthNum >= 4 && monthNum <= 6) quarter = 2;
          else if (monthNum >= 7 && monthNum <= 9) quarter = 3;
          else quarter = 4;
          setActiveQuarterState(quarter);
        } else {
          // Switching to monthly: set the month to first month of current quarter
          const quarterMonths: Record<1 | 2 | 3 | 4, string> = {
            1: "01",
            2: "04",
            3: "07",
            4: "10",
          };
          setMonthState(quarterMonths[activeQuarter]);
        }
        setViewModeState(newViewMode);
        updateSyncState(source);
      }
    },
    [updateSyncState, month, activeQuarter]
  );

  const setActiveQuarter = useCallback(
    (newQuarter: 1 | 2 | 3 | 4, source?: string) => {
      if (!overridePrevented.current || source) {
        setActiveQuarterState(newQuarter);
        updateSyncState(source);
      }
    },
    [updateSyncState]
  );

  const setDateRange = useCallback(
    (
      newStartDate: string | null,
      newEndDate: string | null,
      source?: string
    ) => {
      if (!overridePrevented.current || source) {
        setStartDateState(newStartDate);
        setEndDateState(newEndDate);
        updateSyncState(source);
      }
    },
    [updateSyncState]
  );

  // Batch update function for multiple changes at once
  const updateDateState = useCallback(
    (
      updates: Partial<{
        year: string;
        month: string;
        viewMode: "monthly" | "quarterly";
        activeQuarter: 1 | 2 | 3 | 4;
      }>,
      source?: string
    ) => {
      if (!overridePrevented.current || source) {
        if (updates.year !== undefined) setYearState(updates.year);
        if (updates.month !== undefined) setMonthState(updates.month);
        if (updates.viewMode !== undefined) setViewModeState(updates.viewMode);
        if (updates.activeQuarter !== undefined)
          setActiveQuarterState(updates.activeQuarter);
        updateSyncState(source);
      }
    },
    [updateSyncState]
  );

  // Persist date state to localStorage for better synchronization across page refreshes
  useEffect(() => {
    const savedState = localStorage.getItem("financeiq-date-state");
    if (savedState) {
      try {
        const parsed = JSON.parse(savedState);
        if (parsed.year) setYearState(parsed.year);
        if (parsed.month) setMonthState(parsed.month);
        if (parsed.viewMode) setViewModeState(parsed.viewMode);
        if (parsed.activeQuarter) setActiveQuarterState(parsed.activeQuarter);
        if (parsed.startDate) setStartDateState(parsed.startDate);
        if (parsed.endDate) setEndDateState(parsed.endDate);
        if (parsed.lastUpdated) setLastUpdated(parsed.lastUpdated);
        if (parsed.hasUserSetDate) setHasUserSetDate(parsed.hasUserSetDate);
      } catch (error) {
        console.warn("Failed to restore date state from localStorage:", error);
      }
    }
    setIsInitialized(true);
  }, []);

  // Save date state to localStorage whenever it changes
  useEffect(() => {
    if (isInitialized) {
      const stateToSave = {
        year,
        month,
        viewMode,
        activeQuarter,
        startDate,
        endDate,
        lastUpdated,
        hasUserSetDate,
      };
      localStorage.setItem("financeiq-date-state", JSON.stringify(stateToSave));
    }
  }, [
    year,
    month,
    viewMode,
    activeQuarter,
    startDate,
    endDate,
    lastUpdated,
    hasUserSetDate,
    isInitialized,
  ]);

  return (
    <DateContext.Provider
      value={{
        year,
        month,
        viewMode,
        activeQuarter,
        startDate,
        endDate,
        lastUpdated,
        updateSource,
        isInitialized,
        hasUserSetDate,
        setYear,
        setMonth,
        setViewMode,
        setActiveQuarter,
        setDateRange,
        updateDateState,
        preventOverride,
        allowOverride,
      }}
    >
      {children}
    </DateContext.Provider>
  );
}

export function useDateContext() {
  const context = useContext(DateContext);
  if (context === undefined) {
    throw new Error(
      "useDateContext must be used within a DateProvider. Make sure your component is wrapped in <DateProvider>"
    );
  }

  // Validate that all required properties exist
  if (
    !context.year ||
    !context.month ||
    !context.viewMode ||
    !context.activeQuarter
  ) {
    console.warn("DateContext is missing required properties:", {
      year: context.year,
      month: context.month,
      viewMode: context.viewMode,
      activeQuarter: context.activeQuarter,
    });
  }

  return context;
}
