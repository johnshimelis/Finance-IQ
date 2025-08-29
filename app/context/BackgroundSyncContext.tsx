"use client";

import { createContext, useContext, useMemo, useState, ReactNode } from "react";

export type BackgroundSyncState = {
  isActive: boolean;
  totalMonths: number;
  allMonths: string[];
  completedMonths: string[];
  failedMonths: string[];
  currentMonth: string | null;
  startedAt?: number;
  instanceId?: string;
};

type BackgroundSyncContextType = {
  state: BackgroundSyncState;
  start: (allMonths: string[], instanceId?: string) => void;
  markCompleted: (monthKey: string) => void;
  markFailed: (monthKey: string) => void;
  setCurrent: (monthKey: string | null) => void;
  stop: () => void;
};

const BackgroundSyncContext = createContext<
  BackgroundSyncContextType | undefined
>(undefined);

export function BackgroundSyncProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<BackgroundSyncState>({
    isActive: false,
    totalMonths: 0,
    allMonths: [],
    completedMonths: [],
    failedMonths: [],
    currentMonth: null,
    startedAt: undefined,
    instanceId: undefined,
  });

  const api: BackgroundSyncContextType = useMemo(
    () => ({
      state,
      start: (allMonths: string[], instanceId?: string) =>
        setState({
          isActive: true,
          totalMonths: allMonths.length,
          allMonths,
          completedMonths: [],
          failedMonths: [],
          currentMonth: null,
          startedAt: Date.now(),
          instanceId,
        }),
      markCompleted: (monthKey: string) =>
        setState((prev) => ({
          ...prev,
          completedMonths: Array.from(
            new Set([...prev.completedMonths, monthKey])
          ),
          failedMonths: prev.failedMonths.filter((m) => m !== monthKey),
        })),
      markFailed: (monthKey: string) =>
        setState((prev) => ({
          ...prev,
          failedMonths: Array.from(new Set([...prev.failedMonths, monthKey])),
        })),
      setCurrent: (monthKey: string | null) =>
        setState((prev) => ({ ...prev, currentMonth: monthKey })),
      stop: () =>
        setState((prev) => ({
          ...prev,
          isActive: false,
          currentMonth: null,
        })),
    }),
    [state]
  );

  return (
    <BackgroundSyncContext.Provider value={api}>
      {children}
    </BackgroundSyncContext.Provider>
  );
}

export function useBackgroundSync() {
  const ctx = useContext(BackgroundSyncContext);
  if (!ctx)
    throw new Error(
      "useBackgroundSync must be used within BackgroundSyncProvider"
    );
  return ctx;
}