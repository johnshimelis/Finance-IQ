import React, { useEffect } from "react";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";

// ===== Types =====
export type NumberFormat = "currency" | "percent" | "days" | "times" | "number";

export interface Delta {
  value: string; // e.g., "28%"
  direction: "up" | "down";
  tone?: "positive" | "negative" | "neutral"; // controls color independent of direction
  note?: string; // e.g., "from last month"
}

export interface KpiItem {
  id: string;
  label: string; // small uppercase label
  value: number; // raw numeric value
  format: NumberFormat;
  decimals?: number; // decimals for percent/number/times
  sparkline?: number[]; // array of values for tiny chart
  delta?: Delta; // optional last-month comparator
}

export interface KpiResultsProps {
  title?: string;
  items: KpiItem[];
  className?: string;
}

// ===== Utils =====
const formatValue = (value: number, fmt: NumberFormat, decimals = 2) => {
  switch (fmt) {
    case "currency":
      return value.toLocaleString(undefined, {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
      });
    case "percent":
      return `${value.toFixed(decimals)}%`;
    case "days":
      return `${value.toFixed(0)} days`;
    case "times":
      return `${value.toFixed(decimals)} times`;
    default:
      return value.toLocaleString(undefined, {
        maximumFractionDigits: decimals,
      });
  }
};

const toneClasses = (tone: Delta["tone"]) => {
  if (tone === "negative") return "text-rose-600 dark:text-rose-400";
  if (tone === "neutral") return "text-muted-foreground";
  return "text-emerald-600 dark:text-emerald-400"; // positive default
};

// ===== Tiny Sparkline SVG =====
function Sparkline({ values = [] as number[] }) {
  if (!values || values.length < 2) {
    return <svg viewBox="0 0 200 48" className="w-full h-12" aria-hidden />;
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const stepX = 200 / (values.length - 1); // Increased from 120 to 200 for wider graphs
  const points = values.map((v, i) => [
    i * stepX,
    46 - ((v - min) / span) * 40,
  ]);
  const pathD = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${p[0]},${p[1]}`)
    .join(" ");
  const areaD = `${pathD} L200,48 L0,48 Z`; // Increased from 120 to 200

  return (
    <svg className="w-full h-12" preserveAspectRatio="none" aria-hidden>
      <path d={areaD} className="fill-emerald-100 dark:fill-emerald-900/20" />
      <path
        d={pathD}
        className="stroke-emerald-600 dark:stroke-emerald-400"
        strokeWidth={2}
        fill="none"
      />
    </svg>
  );
}

// ===== Single KPI Card =====
function KpiCard({ item }: { item: KpiItem }) {
  const display = formatValue(
    item.value,
    item.format,
    item.decimals ?? (item.format === "percent" ? 2 : 2)
  );
  const note = item.delta?.note ?? "from last month";
  const Icon = item.delta?.direction === "down" ? ArrowDownRight : ArrowUpRight;
  const deltaTone = toneClasses(item.delta?.tone);

  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <div className="text-xs border-b border-border font-semibold tracking-wider text-muted-foreground uppercase">
        {item.label.toUpperCase()}
      </div>
      <div className="mt-2 text-3xl font-semibold text-foreground">
        {display}
      </div>
      {item.delta && (
        <div className="mt-2 flex items-center gap-2 text-sm">
          <span className={`inline-flex items-center gap-1 ${deltaTone}`}>
            <Icon className="h-4 w-4" />
            {item.delta.value}
          </span>
          <span className="text-muted-foreground">{note}</span>
        </div>
      )}
      <div className="mt-4 items-center justify-center border-border pt-3">
        <Sparkline values={item.sparkline ?? []} />
      </div>
    </div>
  );
}

export default function KpiResults({
  title = "KPI Results",
  items,
  className,
}: KpiResultsProps) {
  useEffect(() => {
    console.log("items", items);
  }, [items]);

  return (
    <section
      className={`w-full ${className ?? ""}`}
      aria-labelledby="kpi-results-title"
    >
      <header>
        {/* <h2 id="kpi-results-title" className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
          {title}
          
        </h2> */}

        <div className="mt-3 h-px w-full bg-border" />
      </header>

      <div
        className="mt-6 grid gap-4 mb-8"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}
      >
        {items.map((it) => (
          <KpiCard key={it.id} item={it} />
        ))}
      </div>
    </section>
  );
}

// ===== Example usage =====
export function ExampleKpiResults() {
  const items: KpiItem[] = [
    {
      id: "total-revenue",
      label: "TOTAL REVENUE",
      value: 1152583,
      format: "currency",
      sparkline: [12, 11, 13, 12, 12, 12, 14, 13, 14, 15, 15, 16, 16, 17, 18],
      delta: { value: "28%", direction: "up", tone: "positive" },
    },
    {
      id: "revenue-growth",
      label: "REVENUE GROWTH",
      value: 28,
      format: "percent",
      decimals: 0,
      sparkline: [7, 8, 7, 9, 8, 10, 9, 9, 11, 12, 11, 12],
      delta: { value: "79.92%", direction: "up", tone: "positive" },
    },
    {
      id: "gross-margin",
      label: "GROSS PROFIT MARGIN (%)",
      value: 65.59,
      format: "percent",
      sparkline: [62, 63, 64, 64, 65, 65, 66, 65, 66, 66, 65],
      delta: { value: "3.18%", direction: "up", tone: "positive" },
    },
    {
      id: "npatm",
      label: "NET PROFIT AFTER TAX MARGIN",
      value: -15.56,
      format: "percent",
      sparkline: [-10, -11, -12, -11, -13, -12, -14, -15, -14, -15, -16],
      delta: { value: "20.12%", direction: "up", tone: "positive" },
    },
    {
      id: "marketing-efficiency",
      label: "MARKETING EFFICIENCY RATIO",
      value: 3.6,
      format: "number",
      decimals: 1,
      sparkline: [2.4, 2.6, 2.8, 2.7, 3.0, 3.2, 3.4, 3.3, 3.5, 3.6],
      delta: { value: "27.4%", direction: "up", tone: "positive" },
    },
    {
      id: "inventory-days",
      label: "INVENTORY DAYS",
      value: 61,
      format: "days",
      sparkline: [70, 72, 68, 69, 66, 64, 63, 62, 63, 61],
      delta: { value: "-18%", direction: "down", tone: "positive" },
    },
    {
      id: "ap-days",
      label: "ACCOUNTS PAYABLE DAYS",
      value: 92,
      format: "days",
      sparkline: [75, 80, 82, 84, 85, 90, 92, 94],
      delta: { value: "-28%", direction: "down", tone: "negative" },
    },
    {
      id: "asset-turnover",
      label: "ASSET TURNOVER",
      value: 4.52,
      format: "times",
      decimals: 2,
      sparkline: [3.4, 3.6, 3.7, 3.9, 4.0, 4.1, 4.2, 4.3, 4.4, 4.5],
      delta: { value: "39%", direction: "up", tone: "positive" },
    },
    {
      id: "cash-on-hand",
      label: "CASH ON HAND",
      value: 300785,
      format: "currency",
      sparkline: [560, 520, 480, 430, 380, 340, 320, 310, 300, 290].map(
        (v) => v / 10
      ),
      delta: { value: "-69.3%", direction: "down", tone: "negative" },
    },
    {
      id: "nvcf",
      label: "NET VARIABLE CASH FLOW",
      value: 35.91,
      format: "percent",
      sparkline: [22, 24, 26, 27, 28, 30, 31, 33, 34, 36],
      delta: { value: "14.82%", direction: "up", tone: "positive" },
    },
    {
      id: "expense-change",
      label: "EXPENSE CHANGE",
      value: 6.88,
      format: "percent",
      sparkline: [4.0, 4.2, 4.5, 5.0, 5.6, 6.0, 6.4, 6.7],
      delta: { value: "25.28%", direction: "up", tone: "negative" },
    },
    {
      id: "ar-days",
      label: "ACCOUNTS RECEIVABLE DAYS",
      value: 21,
      format: "days",
      sparkline: [17, 18, 19, 19, 20, 20, 21, 21, 22],
      delta: { value: "5%", direction: "up", tone: "negative" },
    },
  ];

  return (
    <div className="mx-auto max-w-6xl p-6">
      <KpiResults items={items} />
    </div>
  );
}
