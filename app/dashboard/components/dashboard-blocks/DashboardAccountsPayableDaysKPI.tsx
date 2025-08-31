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

interface DashboardAccountsPayableDaysKPIProps {
  title?: string;
  description?: string;
}

interface APDaysData {
  period: string;
  accountsPayable: number;
  cogs: number;
  apDays: number;
  date: Date;
}

interface AggregatedMetrics {
  totalAccountsPayable: number;
  totalCOGS: number;
  aggregatedAPDays: number;
  averageAPDays: number;
  periodCount: number;
  startDate: Date;
  endDate: Date;
}

export default function DashboardAccountsPayableDaysKPI({
  title = "Accounts Payable Days",
  description = "Aggregated accounts payable days across the selected time period",
}: DashboardAccountsPayableDaysKPIProps) {
  const { financialData } = useBoardFinanceContext();

  // Calculate aggregated AP metrics across all periods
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

    // Aggregate AP and COGS across all periods
    let totalAccountsPayable = 0;
    let totalCOGS = 0;
    let totalAPDays = 0;
    let validPeriods = 0;

    availablePeriods.forEach((period) => {
      if (!period) return;

      const periodData = financialData[period.key];

      // Get accounts payable balance for this period
      const periodAP = periodData
        .filter((item: any) => item.account_type === "AcctPay")
        .reduce(
          (sum: number, item: any) => sum + Math.abs(Number(item.balance) || 0),
          0
        );

      // Get COGS for this period
      const periodCOGS = periodData
        .filter((item: any) => item.account_type === "COGS")
        .reduce(
          (sum: number, item: any) => sum + Math.abs(Number(item.balance) || 0),
          0
        );

      // Add to totals
      totalAccountsPayable += periodAP;
      totalCOGS += periodCOGS;

      // Calculate AP days for this period if COGS > 0
      if (periodCOGS > 0) {
        const periodAPDays = (periodAP / periodCOGS) * 30; // Assuming monthly periods
        totalAPDays += periodAPDays;
        validPeriods++;
      }
    });

    // Calculate aggregated metrics
    const aggregatedAPDays =
      totalCOGS > 0
        ? (totalAccountsPayable / totalCOGS) * (availablePeriods.length * 30)
        : 0;
    const averageAPDays = validPeriods > 0 ? totalAPDays / validPeriods : 0;

    return {
      totalAccountsPayable,
      totalCOGS,
      aggregatedAPDays,
      averageAPDays,
      periodCount: availablePeriods.length,
      startDate: availablePeriods[0]!.date,
      endDate: availablePeriods[availablePeriods.length - 1]!.date,
    };
  }, [financialData]);

  // Calculate period-by-period data for trend analysis
  const apDaysData = useMemo(() => {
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

    // Calculate AP days for each period
    const apDaysMetrics: APDaysData[] = availablePeriods
      .map((period) => {
        if (!period) return null;

        const periodData = financialData[period.key];

        // Get accounts payable balance
        const accountsPayable = periodData
          .filter((item: any) => item.account_type === "AcctPay")
          .reduce(
            (sum: number, item: any) =>
              sum + Math.abs(Number(item.balance) || 0),
            0
          );

        // Get COGS for the period
        const cogs = periodData
          .filter((item: any) => item.account_type === "COGS")
          .reduce(
            (sum: number, item: any) =>
              sum + Math.abs(Number(item.balance) || 0),
            0
          );

        // Calculate AP days: (Accounts Payable / COGS) * Days in Period
        // Assuming monthly periods, we use 30 days
        const apDays = cogs > 0 ? (accountsPayable / cogs) * 30 : 0;

        return {
          period: period.key,
          accountsPayable,
          cogs,
          apDays,
          date: period.date,
        };
      })
      .filter((item): item is APDaysData => item !== null);

    return apDaysMetrics;
  }, [financialData]);

  // Calculate trend analysis (first half vs second half of the period)
  const trendAnalysis = useMemo(() => {
    if (apDaysData.length < 2) return null;

    const midPoint = Math.floor(apDaysData.length / 2);
    const firstHalf = apDaysData.slice(0, midPoint);
    const secondHalf = apDaysData.slice(midPoint);

    const firstHalfAvg =
      firstHalf.reduce((sum, item) => sum + item.apDays, 0) / firstHalf.length;
    const secondHalfAvg =
      secondHalf.reduce((sum, item) => sum + item.apDays, 0) /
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
  }, [apDaysData]);

  // Determine performance rating based on aggregated metrics
  const getPerformanceRating = (apDays: number) => {
    if (apDays <= 30)
      return {
        rating: "Excellent",
        color: "text-green-600 dark:text-green-400",
        bg: "bg-green-100",
      };
    if (apDays <= 45)
      return { rating: "Good", color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-100" };
    if (apDays <= 60)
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
            No accounts payable data available for the selected time period
          </div>
        </CardContent>
      </Card>
    );
  }

  const performance = getPerformanceRating(aggregatedMetrics.aggregatedAPDays);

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
              {aggregatedMetrics.aggregatedAPDays.toFixed(1)}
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
          <div className="p-3 bg-muted dark:bg-gray-800 rounded-lg text-center">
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
          </div>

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
                Total AP Balance
              </div>
              <div className="text-lg font-semibold text-blue-900">
                {formatCurrency(aggregatedMetrics.totalAccountsPayable)}
              </div>
            </div>
            <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <div className="text-sm font-medium text-green-600 dark:text-green-400 mb-1">
                Total COGS
              </div>
              <div className="text-lg font-semibold text-green-900">
                {formatCurrency(aggregatedMetrics.totalCOGS)}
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
                {aggregatedMetrics.averageAPDays.toFixed(1)} days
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

          {/* Cash Flow Impact */}
          <div className="p-3 bg-indigo-50 rounded-lg">
            <h3 className="text-sm font-medium text-indigo-800 mb-2">
              Cash Flow Impact
            </h3>
            <div className="text-sm text-indigo-700 space-y-1">
              {aggregatedMetrics.aggregatedAPDays <= 30 && (
                <React.Fragment>
                  <p>• Quick payment terms - positive cash flow impact</p>
                  <p>• Strong supplier relationships maintained</p>
                  <p>• Early payment discounts may be available</p>
                </React.Fragment>
              )}
              {aggregatedMetrics.aggregatedAPDays > 30 &&
                aggregatedMetrics.aggregatedAPDays <= 60 && (
                  <React.Fragment>
                    <p>• Balanced payment terms - moderate cash flow impact</p>
                    <p>• Standard supplier payment practices</p>
                    <p>• Consider optimizing payment timing</p>
                  </React.Fragment>
                )}
              {aggregatedMetrics.aggregatedAPDays > 60 && (
                <React.Fragment>
                  <p>• Extended payment terms - negative cash flow impact</p>
                  <p>• May strain supplier relationships</p>
                  <p>• Review payment policies and cash management</p>
                </React.Fragment>
              )}
            </div>
          </div>

          {/* Trend Chart Data */}
          <div>
            <h3 className="text-sm font-medium text-foreground mb-2">
              AP Days Trend (All Periods)
            </h3>
            <div className="space-y-2">
              {apDaysData.map((item, index) => (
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
                          item.apDays <= 30
                            ? "bg-green-50 dark:bg-green-900/200"
                            : item.apDays <= 45
                            ? "bg-blue-50 dark:bg-blue-900/200"
                            : item.apDays <= 60
                            ? "bg-yellow-50 dark:bg-yellow-900/200"
                            : "bg-red-50 dark:bg-red-900/200"
                        }`}
                        style={{
                          width: `${Math.min((item.apDays / 90) * 100, 100)}%`,
                        }}
                      />
                    </div>
                    <span className="font-medium w-12 text-right">
                      {item.apDays.toFixed(1)}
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
              {aggregatedMetrics.aggregatedAPDays <= 30 && (
                <p>• Excellent overall payment management across the period</p>
              )}
              {aggregatedMetrics.aggregatedAPDays > 30 &&
                aggregatedMetrics.aggregatedAPDays <= 60 && (
                  <p>
                    • Good overall payment practices - consider optimizing
                    payment timing
                  </p>
                )}
              {aggregatedMetrics.aggregatedAPDays > 60 && (
                <p>
                  • Extended payment periods - review cash management and
                  supplier relationships
                </p>
              )}
              {trendAnalysis && trendAnalysis.trend === "up" && (
                <p>
                  • AP days are trending upward - monitor cash flow and supplier
                  relationships
                </p>
              )}
              {trendAnalysis && trendAnalysis.trend === "down" && (
                <p>
                  • AP days are trending downward - payment efficiency is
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
              {aggregatedMetrics.aggregatedAPDays > 60 && (
                <React.Fragment>
                  <p>
                    • Review payment policies and cash management strategies
                  </p>
                  <p>• Negotiate better payment terms with suppliers</p>
                  <p>• Consider early payment discounts where beneficial</p>
                </React.Fragment>
              )}
              {aggregatedMetrics.aggregatedAPDays <= 60 && (
                <React.Fragment>
                  <p>• Maintain current payment practices</p>
                  <p>• Monitor cash flow and supplier relationships</p>
                  <p>• Look for opportunities to optimize payment timing</p>
                </React.Fragment>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
