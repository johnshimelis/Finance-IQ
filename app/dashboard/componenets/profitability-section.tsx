"use client";

import { cn } from "@/lib/utils";
import { ArrowUp, ArrowDown } from "lucide-react";
import { type DimensionColumnConfig } from "../board/contexts/AnalysisFilterContext";

// Define KPI interface to match the one in kpi-dashboard.tsx
interface KPI {
  name: string;
  result: string;
  status: string;
  direction: string;
  percentile: number | null;
  alert?: boolean;
  comparisonValue?: string;
  difference?: string;
}

interface ProfitabilitySectionProps {
  data: KPI[];
  period: string;
  onKpiClick: (kpi: KPI) => void;
  isComparing?: boolean;
  comparisonPeriod?: string;
  dimensionColumns?: DimensionColumnConfig;
  dimensionKPIs?: Record<string, any>;
}

export function ProfitabilitySection({
  data,
  period,
  onKpiClick,
  isComparing = false,
  comparisonPeriod = "",
  dimensionColumns,
  dimensionKPIs = {},
}: ProfitabilitySectionProps) {
  // Check if we're comparing with Target
  const isTargetComparison = comparisonPeriod === "Target";

  return (
    <div>
      {/* Section Header */}
      <div className="sticky top-0 border-b bg-muted px-2 md:px-4 py-2 z-10">
        <div className="flex items-center">
          <div className="mr-2 flex h-6 w-6 items-center justify-center rounded text-xs font-bold text-white bg-blue-50 dark:bg-blue-900/200">
            A
          </div>
          <span className="font-medium text-sm md:text-base text-foreground">
            PROFITABILITY
          </span>

          {/* Show dimension columns headers */}
          {dimensionColumns && dimensionColumns.selectedValues.length > 0 ? (
            <>
              {/* Desktop: Show all columns */}
              <div className="hidden md:flex ml-auto gap-4 min-w-0">
                {dimensionColumns.selectedValues.map((item) => (
                  <div
                    key={item.id}
                    className="w-32 text-center text-xs font-medium flex-shrink-0"
                  >
                    {item.name}
                  </div>
                ))}
              </div>
              {/* Mobile: Show tap indicator */}
              <div className="md:hidden ml-auto">
                <button className="text-xs text-muted-foreground hover:text-foreground">
                  Tap for details
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Standard period display when not comparing */}
              {period && !isComparing && (
                <div className="ml-auto text-center text-xs font-medium">
                  <div>{period}</div>
                </div>
              )}

              {/* Three-column header when comparing */}
              {period && isComparing && (
                <div className="ml-auto w-[300px] md:w-[450px] grid grid-cols-3 gap-2 md:gap-4 text-center text-xs font-medium">
                  <div>{period}</div>
                  <div>{isTargetComparison ? "Target" : comparisonPeriod}</div>
                  <div>Difference</div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Section Data */}
      {data.map((item, index) => (
        <div
          key={index}
          className={cn(
            "border-b py-3 md:py-4 text-sm cursor-pointer hover:bg-secondary transition-colors",
            index % 2 === 0 ? "bg-white" : "bg-muted"
          )}
          onClick={() => onKpiClick(item)}
        >
          {/* Metric Name and Result */}
          <div className="flex items-center px-4 md:px-8">
            {/* Metric Name - on the left */}
            <div className="flex items-center flex-1">
              {item.alert && (
                <div className="mr-2 h-2 w-2 rounded-full bg-red-50 dark:bg-red-900/200"></div>
              )}
              <div className="font-medium text-sm md:text-base">
                {item.name}
              </div>
            </div>

            {/* Dimension column values */}
            {dimensionColumns && dimensionColumns.selectedValues.length > 0 ? (
              <>
                {/* Desktop: Show all dimension values */}
                <div className="hidden md:flex ml-auto gap-4 min-w-0">
                  {dimensionColumns.selectedValues.map((dimValue) => {
                    const dimensionData =
                      dimensionKPIs[dimValue.name]?.profitability;
                    const kpiData = Array.isArray(dimensionData)
                      ? dimensionData.find((kpi) => kpi.name === item.name)
                      : null;

                    return (
                      <div
                        key={dimValue.id}
                        className="w-32 text-center flex-shrink-0"
                      >
                        <span className="font-medium text-base md:text-lg">
                          {kpiData?.result || "—"}
                        </span>
                      </div>
                    );
                  })}
                </div>
                {/* Mobile: Show tap indicator */}
                <div className="md:hidden ml-auto">
                  <button className="text-xs text-muted-foreground hover:text-foreground">
                    Tap for details
                  </button>
                </div>
              </>
            ) : (
              <>
                {/* Three-column layout for values when comparing */}
                {isComparing && item.comparisonValue ? (
                  <div className="w-[300px] md:w-[450px] grid grid-cols-3 gap-2 md:gap-4">
                    {/* Current month value */}
                    <div className="text-center">
                      <span className="font-medium text-lg">{item.result}</span>
                    </div>

                    {/* Comparison month value */}
                    <div className="text-center">
                      <span className="font-medium text-lg text-muted-foreground">
                        {isTargetComparison ? "—" : item.comparisonValue}
                      </span>
                    </div>

                    {/* Difference */}
                    <div className="text-center">
                      {!isTargetComparison && item.difference && (
                        <span
                          className={`font-medium text-lg ${
                            item.difference.startsWith("+")
                              ? "text-[#0074C7]"
                              : "text-red-500"
                          }`}
                        >
                          {item.difference}
                        </span>
                      )}
                      {isTargetComparison && (
                        <span className="font-medium text-lg text-muted-foreground">
                          —
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  /* Standard single-column layout when not comparing */
                  <div className="w-[300px] flex">
                    {/* Indicator column - fixed position */}
                    <div className="w-[60px] flex justify-center">
                      <div
                        className={cn(
                          "flex items-center justify-center w-7 h-7 rounded-full",
                          item.status === "positive"
                            ? "bg-[#0074C7]/10"
                            : "bg-red-100"
                        )}
                      >
                        {item.direction === "up" ? (
                          <ArrowUp
                            className={cn(
                              "h-3 w-3",
                              item.status === "positive"
                                ? "text-[#0074C7]"
                                : "text-red-600 dark:text-red-400"
                            )}
                          />
                        ) : (
                          <ArrowDown
                            className={cn(
                              "h-3 w-3",
                              item.status === "positive"
                                ? "text-[#0074C7]"
                                : "text-red-600 dark:text-red-400"
                            )}
                          />
                        )}
                      </div>
                    </div>

                    {/* Value column */}
                    <div className="flex-1">
                      <span className="font-medium text-lg">{item.result}</span>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
