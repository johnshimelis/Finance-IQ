import React from "react";
import { formatCurrency } from "@/lib/utils";

interface DataPoint {
  date: string;
  value: number;
  month: number;
  year: number;
  shortDate: string;
  isYearly?: boolean;
}

interface DataTableProps {
  metrics: {
    id: string;
    label: string;
    data: DataPoint[];
    currencyCode: string;
  }[];
  showYearlySummary?: boolean;
}

export default function DataTable({
  metrics,
  showYearlySummary = true,
}: DataTableProps) {
  // Get all unique dates from all metrics
  const allDates = new Set<string>();
  metrics.forEach((metric) => {
    metric.data.forEach((point) => {
      // Skip isYearly data points if they exist and we're not showing yearly summaries
      if (point.isYearly && !showYearlySummary) return;
      allDates.add(point.date);
    });
  });

  // Sort dates in chronological order
  const sortedDates = Array.from(allDates).sort((a, b) => {
    const [monthA, yearA] = a.split(" ");
    const [monthB, yearB] = b.split(" ");

    const yearDiff = parseInt(yearA) - parseInt(yearB);
    if (yearDiff !== 0) return yearDiff;

    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    return months.indexOf(monthA) - months.indexOf(monthB);
  });

  // Group dates by year for better organization
  const datesByYear: Record<string, string[]> = {};
  sortedDates.forEach((date) => {
    const year = date.split(" ")[1];
    if (!datesByYear[year]) {
      datesByYear[year] = [];
    }
    datesByYear[year].push(date);
  });

  // Get years in chronological order
  const years = Object.keys(datesByYear).sort(
    (a, b) => parseInt(a) - parseInt(b)
  );

  // Format value based on metric type (currency or percentage)
  const formatValue = (value: number, currencyCode: string) => {
    if (currencyCode === "days") {
      return `${value}`;
    } else if (currencyCode === "%") {
      return `${value.toFixed(2)}%`;
    } else {
      return currencyCode === "USD"
        ? `$ ${value.toLocaleString()}`
        : `${value.toLocaleString()}`;
    }
  };

  // Calculate year totals for each metric
  const yearTotals: Record<string, Record<string, number>> = {};

  years.forEach((year) => {
    yearTotals[year] = {};
    metrics.forEach((metric) => {
      // Filter data to exclude isYearly points if we're not showing yearly summaries
      const yearData = metric.data.filter(
        (d) => d.year === parseInt(year) && !(d.isYearly && !showYearlySummary)
      );
      if (yearData.length > 0) {
        // For non-average metrics (like revenue), sum the values
        if (
          !metric.id.toLowerCase().includes("days") &&
          !metric.id.toLowerCase().includes("dso") &&
          !metric.id.toLowerCase().includes("conversion")
        ) {
          yearTotals[year][metric.id] = yearData.reduce(
            (sum, d) => sum + d.value,
            0
          );
        } else {
          // For metrics that are averages (like AR days), take the average
          yearTotals[year][metric.id] =
            yearData.reduce((sum, d) => sum + d.value, 0) / yearData.length;
        }
      }
    });
  });

  return (
    <div className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-md mt-4 w-full overflow-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-muted border-b dark:border-gray-600">
            <th className="py-3 px-4 text-left font-medium text-muted-foreground">
              Period
            </th>
            {metrics.map((metric) => (
              <th
                key={metric.id}
                className="py-3 px-4 text-right font-medium text-muted-foreground"
              >
                {metric.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {years.map((year) => (
            <React.Fragment key={year}>
              {/* Year header with totals - only show if showYearlySummary is true */}
              {showYearlySummary && (
                <tr className="bg-secondary dark:bg-gray-600 border-t border-b dark:border-gray-500">
                  <td className="py-3 px-4 text-foreground font-semibold">
                    {year} Summary
                  </td>
                  {metrics.map((metric) => (
                    <td
                      key={`${year}-${metric.id}-total`}
                      className="py-3 px-4 text-right font-semibold text-foreground"
                    >
                      {yearTotals[year][metric.id] !== undefined
                        ? formatValue(
                            yearTotals[year][metric.id],
                            metric.currencyCode
                          )
                        : "-"}
                    </td>
                  ))}
                </tr>
              )}

              {/* Monthly data for this year */}
              {datesByYear[year].map((date, index) => (
                <tr
                  key={date}
                  className={
                    index % 2 === 0
                      ? "bg-white dark:bg-gray-800 hover:bg-muted dark:hover:bg-gray-700"
                      : "bg-muted hover:bg-secondary dark:hover:bg-gray-600"
                  }
                >
                  <td className="py-2 px-4 border-t dark:border-gray-600 text-foreground font-medium pl-8">
                    {date.split(" ")[0]}
                  </td>
                  {metrics.map((metric) => {
                    const dataPoint = metric.data.find((d) => d.date === date);
                    return (
                      <td
                        key={`${date}-${metric.id}`}
                        className="py-2 px-4 border-t dark:border-gray-600 text-right text-foreground"
                      >
                        {dataPoint
                          ? formatValue(dataPoint.value, metric.currencyCode)
                          : "-"}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </React.Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
