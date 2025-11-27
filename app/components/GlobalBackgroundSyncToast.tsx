"use client";

import { useBackgroundSync } from "@/app/context/BackgroundSyncContext";
import { usePathname } from "next/navigation";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";

export function GlobalBackgroundSyncToast() {
  const { state } = useBackgroundSync();
  const pathname = usePathname();
  const { selectedInstance } = useNetSuiteInstance();

  const isOnDashboard = pathname?.startsWith("/dashboard");
  const isSameInstance =
    !!selectedInstance?.id &&
    state.instanceId &&
    state.instanceId === selectedInstance.id;

  if (!(state.isActive && isOnDashboard && isSameInstance)) return null;

  const completed = state.completedMonths.length;
  const total = state.totalMonths;
  const remaining = Math.max(total - completed, 0);
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <div className="fixed bottom-4 right-4 z-[100] max-w-sm w-full">
      <div className="bg-white border border-border shadow-lg rounded-lg p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="font-medium text-foreground">Sync in progress</div>
          <div className="text-sm text-muted-foreground">{percent}%</div>
        </div>
        <div className="w-full h-2 bg-secondary rounded-full mb-2">
          <div
            className="h-2 bg-[#0074C7] rounded-full transition-all"
            style={{ width: `${percent}%` }}
          />
        </div>
        <div className="text-xs text-muted-foreground">
          Completed: {completed} • Remaining: {remaining}
          {state.currentMonth ? (
            <span className="ml-2 text-[#0074C7]">
              Now: {state.currentMonth}
            </span>
          ) : null}
          {state.failedMonths.length > 0 ? (
            <span className="ml-2 text-amber-700">
              Failed: {state.failedMonths.length}
            </span>
          ) : null}
          {state.allMonths.length > 0 ? (
            <div className="mt-1 max-h-24 overflow-auto text-[10px] text-muted-foreground">
              {state.allMonths.map((m) => {
                const done = state.completedMonths.includes(m);
                const failed = state.failedMonths.includes(m);
                return (
                  <span
                    key={m}
                    className={`mr-2 ${
                      done
                        ? "text-green-700"
                        : failed
                        ? "text-amber-700"
                        : "text-muted-foreground"
                    }`}
                  >
                    {done ? "✓" : failed ? "!" : "…"} {m}
                  </span>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}