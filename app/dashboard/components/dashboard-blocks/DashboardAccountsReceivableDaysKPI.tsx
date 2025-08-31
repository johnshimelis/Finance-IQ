import React, { useMemo } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";
import { formatCurrency } from "@/lib/utils";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Clock,
  DollarSign,
} from "lucide-react";

interface DashboardAccountsReceivableDaysKPIProps {
  title?: string;
  description?: string;
}

interface ARDaysData {
  period: string;
  accountsReceivable: number;
  revenue: number;
  arDays: number;
  date: Date;
}

interface AggregatedMetrics {
  totalAccountsReceivable: number;
  totalRevenue: number;
  aggregatedARDays: number;
  averageARDays: number;
  periodCount: number;
  startDate: Date;
  endDate: Date;
}

export default function DashboardAccountsReceivableDaysKPI({
  title = "Accounts Receivable Days",
  description = "Aggregated accounts receivable days across the selected time period",
}: DashboardAccountsReceivableDaysKPIProps) {
  const { financialData } = useBoardFinanceContext();

  // Calculate aggregated AR metrics across all periods
  const aggregatedMetrics = useMemo(() => {
    if (!financialData) return null;

    // Get all available periods and sort them chronologically
    const availablePeriods = Object.keys(financialData)
      .filter((key) => {
        const parts = key.split("-");
        return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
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
        if (monthIndex === -1 || !year || isNaN(parseInt(year))) return null;

        const monthNumber = monthIndex + 1;
        const yearNumber = parseInt(year);
        const date = new Date(yearNumber, monthIndex);
        return { key, monthNumber, yearNumber, date };
      })
      .filter((item) => item !== null)
      .sort((a, b) => a!.date.getTime() - b!.date.getTime());

    if (availablePeriods.length === 0) return null;

    // Aggregate AR and revenue across all periods
    let totalAccountsReceivable = 0;
    let totalRevenue = 0;
    let totalARDays = 0;
    let validPeriods = 0;

    availablePeriods.forEach((period) => {
      if (!period) return;

      const periodData = financialData[period.key];

      // Get accounts receivable balance for this period
      const periodAR = periodData
        .filter((item: any) => item.account_type === "AcctRec")
        .reduce(
          (sum: number, item: any) => sum + Math.abs(Number(item.balance) || 0),
          0
        );

      // Get revenue for this period
      const periodRevenue = periodData
        .filter((item: any) => item.account_type === "Income")
        .reduce(
          (sum: number, item: any) => sum + Math.abs(Number(item.balance) || 0),
          0
        );

      // Add to totals
      totalAccountsReceivable += periodAR;
      totalRevenue += periodRevenue;

      // Calculate AR days for this period if revenue > 0
      if (periodRevenue > 0) {
        const periodARDays = (periodAR / periodRevenue) * 30; // Assuming monthly periods
        totalARDays += periodARDays;
        validPeriods++;
      }
    });

    // Calculate aggregated metrics
    const aggregatedARDays =
      totalRevenue > 0
        ? (totalAccountsReceivable / totalRevenue) *
          (availablePeriods.length * 30)
        : 0;
    const averageARDays = validPeriods > 0 ? totalARDays / validPeriods : 0;

    return {
      totalAccountsReceivable,
      totalRevenue,
      aggregatedARDays,
      averageARDays,
      periodCount: availablePeriods.length,
      startDate: availablePeriods[0]!.date,
      endDate: availablePeriods[availablePeriods.length - 1]!.date,
    };
  }, [financialData]);

  // Calculate period-by-period data for trend analysis
  const arDaysData = useMemo(() => {
    if (!financialData) return [];

    // Get all available periods and sort them chronologically
    const availablePeriods = Object.keys(financialData)
      .filter((key) => {
        const parts = key.split("-");
        return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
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
        if (monthIndex === -1 || !year || isNaN(parseInt(year))) return null;

        const monthNumber = monthIndex + 1;
        const yearNumber = parseInt(year);
        const date = new Date(yearNumber, monthIndex);
        return { key, monthNumber, yearNumber, date };
      })
      .filter((item) => item !== null)
      .sort((a, b) => a!.date.getTime() - b!.date.getTime());

    // Calculate AR days for each period
    const arDaysMetrics: ARDaysData[] = availablePeriods
      .map((period) => {
        if (!period) return null;

        const periodData = financialData[period.key];

        // Get accounts receivable balance
        const accountsReceivable = periodData
          .filter((item: any) => item.account_type === "AcctRec")
          .reduce(
            (sum: number, item: any) =>
              sum + Math.abs(Number(item.balance) || 0),
            0
          );

        // Get revenue for the period
        const revenue = periodData
          .filter((item: any) => item.account_type === "Income")
          .reduce(
            (sum: number, item: any) =>
              sum + Math.abs(Number(item.balance) || 0),
            0
          );

        // Calculate AR days: (Accounts Receivable / Revenue) * Days in Period
        // Assuming monthly periods, we use 30 days
        const arDays = revenue > 0 ? (accountsReceivable / revenue) * 30 : 0;

        return {
          period: period.key,
          accountsReceivable,
          revenue,
          arDays,
          date: period.date,
        };
      })
      .filter((item): item is ARDaysData => item !== null);

    return arDaysMetrics;
  }, [financialData]);

  // Calculate trend analysis (first half vs second half of the period)
  const trendAnalysis = useMemo(() => {
    if (arDaysData.length < 2) return null;

    const midPoint = Math.floor(arDaysData.length / 2);
    const firstHalf = arDaysData.slice(0, midPoint);
    const secondHalf = arDaysData.slice(midPoint);

    const firstHalfAvg =
      firstHalf.reduce((sum, item) => sum + item.arDays, 0) / firstHalf.length;
    const secondHalfAvg =
      secondHalf.reduce((sum, item) => sum + item.arDays, 0) /
      secondHalf.length;

    const change = secondHalfAvg - firstHalfAvg;
    const changePercent = firstHalfAvg > 0 ? (change / firstHalfAvg) * 100 : 0;
    const trend = change > 0 ? "up" : change < 0 ? "down" : "stable";

    return {
      firstHalf: firstHalfAvg,
      secondHalf: secondHalfAvg,
      change,
      changePercent,
      trend,
    };
  }, [arDaysData]);

  // Determine performance rating based on aggregated metrics
  const getPerformanceRating = (arDays: number) => {
    if (arDays <= 30)
      return {
        rating: "Excellent",
        color: "text-green-600 dark:text-green-400",
        bg: "bg-green-100",
      };
    if (arDays <= 45)
      return { rating: "Good", color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-100" };
    if (arDays <= 60)
      return { rating: "Fair", color: "text-yellow-600 dark:text-yellow-400", bg: "bg-yellow-100" };
    return { rating: "Poor", color: "text-red-600 dark:text-red-400", bg: "bg-red-100" };
  };

  if (!financialData || !aggregatedMetrics) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground py-8">
            No accounts receivable data available for the selected time period
          </div>
        </CardContent>
      </Card>
    );
  }

  const performance = getPerformanceRating(aggregatedMetrics.aggregatedARDays);

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Main KPI Display - Aggregated */}
          <div className="text-center">
            <div className="text-4xl font-bold text-foreground mb-2">
              {aggregatedMetrics.aggregatedARDays.toFixed(1)}
            </div>
            <div className="text-lg text-muted-foreground mb-3">Days (Aggregated)</div>
            <div
              className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${performance.bg} ${performance.color}`}
            >
              {performance.rating}
            </div>
            <div className="text-sm text-muted-foreground mt-2">
              Across {aggregatedMetrics.periodCount} periods
            </div>
          </div>

          {/* Period Range */}
          {/* <div className="p-3 bg-muted dark:bg-gray-800 rounded-lg text-center">
            <div className="text-sm font-medium text-muted-foreground mb-1">
              Time Period
            </div>
            <div className="text-sm text-foreground">
              {aggregatedMetrics.startDate.toLocaleDateString("en-US", {
                month: "short",
                year: "numeric",
              })}{" "}
              -{" "}
              {aggregatedMetrics.endDate.toLocaleDateString("en-US", {
                month: "short",
                year: "numeric",
              })}
            </div>
          </div> */}

          {/* Trend Analysis */}
          {trendAnalysis && (
            <div className="p-4 bg-muted rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-muted-foreground">
                  Trend Analysis (First Half vs Second Half)
                </span>
                <div className="flex items-center gap-2">
                  {trendAnalysis.trend === "up" && (
                    <TrendingUp className="h-4 w-4 text-red-600 dark:text-red-400" />
                  )}
                  {trendAnalysis.trend === "down" && (
                    <TrendingDown className="h-4 w-4 text-green-600 dark:text-green-400" />
                  )}
                  {trendAnalysis.trend === "stable" && (
                    <Minus className="h-4 w-4 text-muted-foreground" />
                  )}
                </div>
              </div>
              <div
                className={`text-lg font-semibold ${
                  trendAnalysis.change >= 0 ? "text-red-600 dark:text-red-400" : "text-green-600 dark:text-green-400"
                }`}
              >
                {trendAnalysis.change >= 0 ? "+" : ""}
                {trendAnalysis.change.toFixed(1)} days
              </div>
              <div className="text-sm text-muted-foreground">
                {trendAnalysis.changePercent >= 0 ? "+" : ""}
                {trendAnalysis.changePercent.toFixed(1)}% change
              </div>
            </div>
          )}

          {/* Aggregated Key Metrics */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <div className="text-sm font-medium text-blue-600 dark:text-blue-400 mb-1">
                Total AR Balance
              </div>
              <div className="text-lg font-semibold text-blue-900">
                {formatCurrency(aggregatedMetrics.totalAccountsReceivable)}
              </div>
            </div>
            <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <div className="text-sm font-medium text-green-600 dark:text-green-400 mb-1">
                Total Revenue
              </div>
              <div className="text-lg font-semibold text-green-900">
                {formatCurrency(aggregatedMetrics.totalRevenue)}
              </div>
            </div>
          </div>

          {/* Additional Metrics */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 bg-purple-50 rounded-lg">
              <div className="text-sm font-medium text-purple-600 mb-1">
                Average Days
              </div>
              <div className="text-lg font-semibold text-purple-900">
                {aggregatedMetrics.averageARDays.toFixed(1)} days
              </div>
            </div>
            <div className="p-3 bg-orange-50 rounded-lg">
              <div className="text-sm font-medium text-orange-600 mb-1">
                Periods Analyzed
              </div>
              <div className="text-lg font-semibold text-orange-900">
                {aggregatedMetrics.periodCount}
              </div>
            </div>
          </div>

          {/* Trend Chart Data */}
          <div>
            <h3 className="text-sm font-medium text-foreground mb-2">
              AR Days Trend (All Periods)
            </h3>
            <div className="space-y-2">
              {arDaysData.map((item, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between text-sm"
                >
                  <span className="text-muted-foreground">
                    {item.date.toLocaleDateString("en-US", {
                      month: "short",
                      year: "2-digit",
                    })}
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="w-20 bg-secondary rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${
                          item.arDays <= 30
                            ? "bg-green-50 dark:bg-green-900/200"
                            : item.arDays <= 45
                            ? "bg-blue-50 dark:bg-blue-900/200"
                            : item.arDays <= 60
                            ? "bg-yellow-50 dark:bg-yellow-900/200"
                            : "bg-red-50 dark:bg-red-900/200"
                        }`}
                        style={{
                          width: `${Math.min((item.arDays / 90) * 100, 100)}%`,
                        }}
                      />
                    </div>
                    <span className="font-medium w-12 text-right">
                      {item.arDays.toFixed(1)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Insights */}
          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <h3 className="text-sm font-medium text-blue-800 dark:text-blue-300 mb-2">
              Key Insights
            </h3>
            <div className="text-sm text-blue-700 space-y-1">
              {aggregatedMetrics.aggregatedARDays <= 30 && (
                <p>
                  • Excellent overall collection efficiency across the period
                </p>
              )}
              {aggregatedMetrics.aggregatedARDays > 30 &&
                aggregatedMetrics.aggregatedARDays <= 45 && (
                  <p>
                    • Good overall collection management - consider optimizing
                    collection processes
                  </p>
                )}
              {aggregatedMetrics.aggregatedARDays > 45 &&
                aggregatedMetrics.aggregatedARDays <= 60 && (
                  <p>
                    • Overall collection period is acceptable but could be
                    improved
                  </p>
                )}
              {aggregatedMetrics.aggregatedARDays > 60 && (
                <p>
                  • Slow overall collection period - review credit policies and
                  collection procedures
                </p>
              )}
              {trendAnalysis && trendAnalysis.trend === "up" && (
                <p>
                  • AR days are trending upward - monitor collection efficiency
                  and credit policies
                </p>
              )}
              {trendAnalysis && trendAnalysis.trend === "down" && (
                <p>
                  • AR days are trending downward - collection efficiency is
                  improving
                </p>
              )}
            </div>
          </div>

          {/* Recommendations */}
          <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
            <h3 className="text-sm font-medium text-yellow-800 dark:text-yellow-300 mb-2">
              Recommendations
            </h3>
            <div className="text-sm text-yellow-700 space-y-1">
              {aggregatedMetrics.aggregatedARDays > 60 && (
                <React.Fragment>
                  <p>• Review credit policies and customer payment terms</p>
                  <p>• Implement stricter collection procedures</p>
                  <p>• Consider offering early payment discounts</p>
                </React.Fragment>
              )}
              {aggregatedMetrics.aggregatedARDays <= 60 && (
                <React.Fragment>
                  <p>• Maintain current collection practices</p>
                  <p>• Monitor for credit risk indicators</p>
                  <p>• Continue optimizing collection processes</p>
                </React.Fragment>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
