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
  customColor?: string; // Custom hex color that overrides accent
  maxItems?: number;
  className?: string;
  loading?: boolean;
  emptyText?: string;
  valueAdornment?: (item: RankedBarItem) => React.ReactNode;
};

// Convert hex color to rgba with opacity for soft background
const hexToRgba = (hex: string, alpha: number = 1): string => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const getAccentClasses = (accent: AccentPreset, customColor?: string) => {
  // If custom color is provided, use it
  if (customColor) {
    return {
      bg: customColor,
      text: "text-white",
      soft: hexToRgba(customColor, 0.1),
    };
  }

  // Otherwise use preset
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
  customColor,
  maxItems = 10,
  className,
  loading,
  emptyText = "No data",
  valueAdornment,
}: RankedBarListProps) {
  const accentClasses = getAccentClasses(accent, customColor);

  const visibleItems = React.useMemo(() => {
    const sorted = [...(items || [])].sort((a, b) => b.value - a.value);
    return sorted.slice(0, maxItems);
  }, [items, maxItems]);

  const maxAbs = React.useMemo(() => {
    return visibleItems.reduce((m, i) => Math.max(m, Math.abs(i.value)), 0);
  }, [visibleItems]);

  // Small minimum bar width to keep zero values visible
  const MIN_BAR_PCT = 6;

  // Extract scroll-related classes from className prop
  const scrollClasses =
    className?.includes("overflow") || className?.includes("max-h")
      ? className
          .split(" ")
          .filter((c) => c.includes("overflow") || c.includes("max-h"))
          .join(" ")
      : "";
  const otherClasses =
    className
      ?.split(" ")
      .filter((c) => !c.includes("overflow") && !c.includes("max-h"))
      .join(" ") || "";

  return (
    <section
      className={clsx(
        "w-full rounded-xl border border-black/10 bg-white p-3 md:p-4",
        otherClasses
      )}
    >
      {title ? (
        <h3 className="mb-3 text-sm font-semibold text-gray-800 md:text-base">
          {title}
        </h3>
      ) : null}

      <div className={clsx(scrollClasses || "max-h-96 overflow-auto")}>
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
                    isNegative
                      ? "bg-gray-50"
                      : customColor
                      ? ""
                      : accentClasses.soft
                  )}
                  style={{
                    backgroundColor:
                      !isNegative && customColor
                        ? accentClasses.soft
                        : undefined,
                  }}
                  aria-label={`${item.name} ${formatCurrency(item.value)}`}
                  title={`${item.name} ${formatCurrency(item.value)}`}
                >
                  {/* Bar */}
                  <div
                    className={clsx(
                      "absolute inset-y-0 left-0 transition-[width]",
                      isNegative
                        ? "bg-gray-200"
                        : customColor
                        ? ""
                        : accentClasses.bg
                    )}
                    style={{
                      width: `${widthPct}%`,
                      backgroundColor:
                        !isNegative && customColor ? customColor : undefined,
                    }}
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
      </div>
    </section>
  );
}
