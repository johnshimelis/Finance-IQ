import React from "react";
import { TrendingUp, TrendingDown } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface GrossProfitMarginCardProps {
  value?: number;
  change?: number;
  sparkline?: number[];
}

export default function GrossProfitMargincard({
  value = 40.01,
  change = 2.07,
  sparkline = [35, 36.5, 37.2, 38.1, 39.2, 40.01],
}: GrossProfitMarginCardProps) {
  const isPositive = change >= 0;
  
  // Render sparkline
  const renderSparkline = (values: number[]) => {
    if (!values || values.length < 2) {
      return <div className="w-full h-full bg-secondary rounded opacity-50" />;
    }

    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const stepX = 100 / (values.length - 1);
    const points = values.map((v, i) => [
      i * stepX,
      20 - ((v - min) / span) * 16,
    ]);
    const pathD = points
      .map((p, i) => `${i === 0 ? "M" : "L"}${p[0]},${p[1]}`)
      .join(" ");

    return (
      <div className="w-full h-full relative">
        <svg 
          className="w-full h-full absolute inset-0" 
          preserveAspectRatio="none" 
          viewBox="0 0 100 20"
          aria-hidden
        >
          <path
            d={pathD}
            className="stroke-green-600"
            strokeWidth={1.5}
            fill="none"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={`${pathD} L100,20 L0,20 Z`}
            className="fill-green-600"
            fillOpacity={0.1}
          />
        </svg>
      </div>
    );
  };

  return (
    <Card className="h-full">
      <CardContent className="p-4 flex flex-col h-full">
        <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase mb-2">
          GROSS PROFIT MARGIN (%)
        </div>
        <div className="text-2xl font-semibold text-foreground mb-2">
          {value.toFixed(2)}%
        </div>
        <div className="flex items-center gap-2 text-sm mb-3">
          <span className={`inline-flex items-center gap-1 ${
            isPositive ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"
          }`}>
            {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            {isPositive ? "↑" : "↓"} {Math.abs(change).toFixed(2)}%
          </span>
          <span className="text-muted-foreground">from last month</span>
        </div>
        <div className="mt-auto flex-1 min-h-0">
          {renderSparkline(sparkline)}
        </div>
      </CardContent>
    </Card>
  );
}
