"use client";

import React from "react";
import clsx from "clsx";

export type RankedBarItem = {
  id: string;
  name: string;
  value: number;
};

type AccentPreset = "blue" | "red" | { bg: string; text: string; soft: string };

export type RankedBarListProps = {
  items: RankedBarItem[];
  title?: string;
  accent: AccentPreset;
  maxItems?: number;
  className?: string;
  loading?: boolean;
  emptyText?: string;
  valueAdornment?: (item: RankedBarItem) => React.ReactNode;
};

const getAccentClasses = (accent: AccentPreset) => {
  if (typeof accent === "string") {
    if (accent === "blue") {
      return {
        bg: "bg-sky-500",
        text: "text-white",
        soft: "bg-sky-100",
      };
    }
    if (accent === "red") {
      return {
        bg: "bg-red-500",
        text: "text-white",
        soft: "bg-red-100",
      };
    }
  }
  return accent;
};

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

function formatCurrency(value: number): string {
  const formatted = usd.format(Math.abs(value));
  return value < 0 ? `(${formatted})` : formatted;
}

function SkeletonRow({ accentSoft }: { accentSoft: string }) {
  return (
    <li className={clsx("relative h-9 rounded-md overflow-hidden", accentSoft)}>
      <div className="absolute inset-0 animate-pulse bg-black/5" />
    </li>
  );
}

export default function RankedBarList({
  items,
  title,
  accent,
  maxItems = 10,
  className,
  loading,
  emptyText = "No data",
  valueAdornment,
}: RankedBarListProps) {
  const accentClasses = getAccentClasses(accent);

  const visibleItems = React.useMemo(() => {
    const sorted = [...(items || [])].sort((a, b) => b.value - a.value);
    return sorted.slice(0, maxItems);
  }, [items, maxItems]);

  const maxAbs = React.useMemo(() => {
    return visibleItems.reduce((m, i) => Math.max(m, Math.abs(i.value)), 0);
  }, [visibleItems]);

  // Small minimum bar width to keep zero values visible
  const MIN_BAR_PCT = 6;

  return (
    <section
      className={clsx(
        "w-full rounded-xl border border-black/10 bg-white p-3 md:p-4",
        className
      )}
    >
      {title ? (
        <h3 className="mb-3 text-sm font-semibold text-gray-800 md:text-base">
          {title}
        </h3>
      ) : null}

      {loading ? (
        <ul role="list" className="space-y-1.5">
          {Array.from({ length: maxItems }).map((_, i) => (
            <SkeletonRow key={i} accentSoft={accentClasses.soft} />
          ))}
        </ul>
      ) : visibleItems.length === 0 ? (
        <div className="text-sm text-gray-500">{emptyText}</div>
      ) : (
        <ul role="list" className="space-y-1.5">
          {visibleItems.map((item) => {
            let widthPct =
              maxAbs === 0
                ? MIN_BAR_PCT
                : Math.round((Math.abs(item.value) / maxAbs) * 100);
            if (item.value === 0) {
              widthPct = Math.max(widthPct, MIN_BAR_PCT);
            }
            const isNegative = item.value < 0;
            return (
              <li
                key={item.id}
                className={clsx(
                  "relative h-9 rounded-md border border-black/5",
                  isNegative ? "bg-gray-50" : accentClasses.soft
                )}
                aria-label={`${item.name} ${formatCurrency(item.value)}`}
                title={`${item.name} ${formatCurrency(item.value)}`}
              >
                {/* Bar */}
                <div
                  className={clsx(
                    "absolute inset-y-0 left-0 transition-[width]",
                    isNegative ? "bg-gray-200" : accentClasses.bg
                  )}
                  style={{ width: `${widthPct}%` }}
                />
                {/* Content */}
                <div className="relative z-10 grid h-full grid-cols-[1fr_auto] items-center gap-2 px-2 text-xs md:text-sm">
                  <span className={clsx("truncate", "text-black")}>
                    {item.name}
                  </span>
                  <span
                    className={clsx(
                      "tabular-nums",
                      "text-black",
                      "flex items-center"
                    )}
                  >
                    {formatCurrency(item.value)}
                    {valueAdornment ? valueAdornment(item) : null}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
