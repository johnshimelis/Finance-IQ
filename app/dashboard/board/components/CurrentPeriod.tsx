import React, { useMemo } from "react";
import { cn } from "@/lib/utils";
import { FeedbackButton } from "@/components/ui/feedback-button";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";

interface CurrentPeriodProps {
  className?: string;
}

export default function CurrentPeriod({ className }: CurrentPeriodProps) {
  const { financialData, loadingFinancialData } = useBoardFinanceContext();

  // Analyze available data to determine the actual period range
  const dataPeriod = useMemo(() => {
    if (!financialData || loadingFinancialData) {
      return {
        label: "Current Period",
        period: "Loading...",
      };
    }

    // Get all available periods with actual data and sort them chronologically
    const availablePeriods = Object.keys(financialData)
      .filter((key) => {
        const parts = key.split("-");
        // Check if key format is valid
        if (parts.length !== 2 || !parts[1] || isNaN(parseInt(parts[1]))) {
          return false;
        }
        // Check if period actually has data
        const periodData = financialData[key];
        return Array.isArray(periodData) && periodData.length > 0;
      })
      .map((key) => {
        const [monthName, year] = key.split("-");
        const monthNames = [
          "january",
          "february",
          "march",
          "april",
          "may",
          "june",
          "july",
          "august",
          "september",
          "october",
          "november",
          "december",
        ];
        const monthIndex = monthNames.indexOf(monthName.toLowerCase());
        if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
          return null;
        }
        const date = new Date(parseInt(year), monthIndex);
        return { key, date, monthIndex, year: parseInt(year), monthName };
      })
      .filter((item) => item !== null)
      .sort((a, b) => a!.date.getTime() - b!.date.getTime());

    if (availablePeriods.length === 0) {
      return {
        label: "Current Period",
        period: "No Data Available",
      };
    }

    // Format start and end periods
    const startPeriod = availablePeriods[0]!;
    const endPeriod = availablePeriods[availablePeriods.length - 1]!;

    const formatPeriod = (period: any) => {
      const monthName =
        period.monthName.charAt(0).toUpperCase() + period.monthName.slice(1, 3);
      return `${monthName} ${period.year}`;
    };

    if (startPeriod.key === endPeriod.key) {
      // Single month data
      return {
        label: "Data Period",
        period: formatPeriod(startPeriod),
      };
    } else {
      // Range of data
      return {
        label: "Data Period",
        period: `${formatPeriod(startPeriod)} - ${formatPeriod(endPeriod)}`,
      };
    }
  }, [financialData, loadingFinancialData]);

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <FeedbackButton
        feedbackType="component"
        targetId="current-period-header"
        targetName="Current Period header section"
        variant="ghost"
        size="sm"
        iconOnly
        className="h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors"
      />
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">
          {dataPeriod.label}:
        </span>
        <span className="text-lg font-semibold text-foreground">
          {dataPeriod.period}
        </span>
      </div>
    </div>
  );
}
