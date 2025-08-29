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
  BarChart3,
  Target,
} from "lucide-react";

interface DashboardAssetTurnoverKPIProps {
  title?: string;
  description?: string;
}

interface AssetTurnoverData {
  period: string;
  revenue: number;
  totalAssets: number;
  assetTurnover: number;
  date: Date;
}

interface AggregatedMetrics {
  totalRevenue: number;
  totalAssets: number;
  aggregatedAssetTurnover: number;
  averageAssetTurnover: number;
  periodCount: number;
  startDate: Date;
  endDate: Date;
}

export default function DashboardAssetTurnoverKPI({
  title = "Asset Turnover",
  description = "Aggregated asset turnover ratio across the selected time period",
}: DashboardAssetTurnoverKPIProps) {
  const { financialData } = useBoardFinanceContext();

  // Calculate aggregated asset turnover metrics across all periods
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

    // Aggregate revenue and assets across all periods
    let totalRevenue = 0;
    let totalAssets = 0;
    let totalAssetTurnover = 0;
    let validPeriods = 0;

    availablePeriods.forEach((period) => {
      if (!period) return;

      const periodData = financialData[period.key];

      // Get revenue for this period
      const periodRevenue = periodData
        .filter((item: any) => item.account_type === "Income")
        .reduce(
          (sum: number, item: any) => sum + Math.abs(Number(item.balance) || 0),
          0
        );

      // Get total assets for this period
      const periodAssets = periodData
        .filter(
          (item: any) =>
            item.account_type === "Bank" ||
            item.account_type === "AcctRec" ||
            item.account_type === "OthCurrAsset" ||
            item.account_type === "FixedAsset" ||
            item.account_type === "Asset"
        )
        .reduce(
          (sum: number, item: any) => sum + Math.abs(Number(item.balance) || 0),
          0
        );

      // Add to totals
      totalRevenue += periodRevenue;
      totalAssets += periodAssets;

      // Calculate asset turnover for this period if assets > 0
      if (periodAssets > 0) {
        const periodAssetTurnover = periodRevenue / periodAssets;
        totalAssetTurnover += periodAssetTurnover;
        validPeriods++;
      }
    });

    // Calculate aggregated metrics
    const aggregatedAssetTurnover =
      totalAssets > 0 ? totalRevenue / totalAssets : 0;
    const averageAssetTurnover =
      validPeriods > 0 ? totalAssetTurnover / validPeriods : 0;

    return {
      totalRevenue,
      totalAssets,
      aggregatedAssetTurnover,
      averageAssetTurnover,
      periodCount: availablePeriods.length,
      startDate: availablePeriods[0]!.date,
      endDate: availablePeriods[availablePeriods.length - 1]!.date,
    };
  }, [financialData]);

  // Calculate period-by-period data for trend analysis
  const assetTurnoverData = useMemo(() => {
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

    // Calculate asset turnover for each period
    const assetTurnoverMetrics: AssetTurnoverData[] = availablePeriods
      .map((period) => {
        if (!period) return null;

        const periodData = financialData[period.key];

        // Get revenue for the period
        const revenue = periodData
          .filter((item: any) => item.account_type === "Income")
          .reduce(
            (sum: number, item: any) =>
              sum + Math.abs(Number(item.balance) || 0),
            0
          );

        // Get total assets for the period
        const totalAssets = periodData
          .filter(
            (item: any) =>
              item.account_type === "Bank" ||
              item.account_type === "AcctRec" ||
              item.account_type === "OthCurrAsset" ||
              item.account_type === "FixedAsset" ||
              item.account_type === "Asset"
          )
          .reduce(
            (sum: number, item: any) =>
              sum + Math.abs(Number(item.balance) || 0),
            0
          );

        // Calculate asset turnover: Revenue / Total Assets
        const assetTurnover = totalAssets > 0 ? revenue / totalAssets : 0;

        return {
          period: period.key,
          revenue,
          totalAssets,
          assetTurnover,
          date: period.date,
        };
      })
      .filter((item): item is AssetTurnoverData => item !== null);

    return assetTurnoverMetrics;
  }, [financialData]);

  // Calculate trend analysis (first half vs second half of the period)
  const trendAnalysis = useMemo(() => {
    if (assetTurnoverData.length < 2) return null;

    const midPoint = Math.floor(assetTurnoverData.length / 2);
    const firstHalf = assetTurnoverData.slice(0, midPoint);
    const secondHalf = assetTurnoverData.slice(midPoint);

    const firstHalfAvg =
      firstHalf.reduce((sum, item) => sum + item.assetTurnover, 0) /
      firstHalf.length;
    const secondHalfAvg =
      secondHalf.reduce((sum, item) => sum + item.assetTurnover, 0) /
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
  }, [assetTurnoverData]);

  // Determine performance rating based on aggregated metrics
  const getPerformanceRating = (assetTurnover: number) => {
    if (assetTurnover >= 2.0)
      return {
        rating: "Excellent",
        color: "text-green-600",
        bg: "bg-green-100",
      };
    if (assetTurnover >= 1.5)
      return { rating: "Good", color: "text-blue-600", bg: "bg-blue-100" };
    if (assetTurnover >= 1.0)
      return { rating: "Fair", color: "text-yellow-600", bg: "bg-yellow-100" };
    return { rating: "Poor", color: "text-red-600", bg: "bg-red-100" };
  };

  if (!financialData || !aggregatedMetrics) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center text-gray-500 py-8">
            No asset turnover data available for the selected time period
          </div>
        </CardContent>
      </Card>
    );
  }

  const performance = getPerformanceRating(
    aggregatedMetrics.aggregatedAssetTurnover
  );

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Main KPI Display - Aggregated */}
          <div className="text-center">
            <div className="text-4xl font-bold text-gray-900 mb-2">
              {aggregatedMetrics.aggregatedAssetTurnover.toFixed(2)}
            </div>
            <div className="text-lg text-gray-600 mb-3">
              Asset Turnover Ratio
            </div>
            <div
              className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${performance.bg} ${performance.color}`}
            >
              {performance.rating}
            </div>
            <div className="text-sm text-gray-500 mt-2">
              Across {aggregatedMetrics.periodCount} periods
            </div>
          </div>

          {/* Period Range */}
          <div className="p-3 bg-gray-50 rounded-lg text-center">
            <div className="text-sm font-medium text-gray-600 mb-1">
              Time Period
            </div>
            <div className="text-sm text-gray-900">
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
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-600">
                  Trend Analysis (First Half vs Second Half)
                </span>
                <div className="flex items-center gap-2">
                  {trendAnalysis.trend === "up" && (
                    <TrendingUp className="h-4 w-4 text-green-600" />
                  )}
                  {trendAnalysis.trend === "down" && (
                    <TrendingDown className="h-4 w-4 text-red-600" />
                  )}
                  {trendAnalysis.trend === "stable" && (
                    <Minus className="h-4 w-4 text-gray-400" />
                  )}
                </div>
              </div>
              <div
                className={`text-lg font-semibold ${
                  trendAnalysis.change >= 0 ? "text-green-600" : "text-red-600"
                }`}
              >
                {trendAnalysis.change >= 0 ? "+" : ""}
                {trendAnalysis.change.toFixed(2)}
              </div>
              <div className="text-sm text-gray-500">
                {trendAnalysis.changePercent >= 0 ? "+" : ""}
                {trendAnalysis.changePercent.toFixed(1)}% change
              </div>
            </div>
          )}

          {/* Aggregated Key Metrics */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 bg-blue-50 rounded-lg">
              <div className="text-sm font-medium text-blue-600 mb-1">
                Total Revenue
              </div>
              <div className="text-lg font-semibold text-blue-900">
                {formatCurrency(aggregatedMetrics.totalRevenue)}
              </div>
            </div>
            <div className="p-3 bg-green-50 rounded-lg">
              <div className="text-sm font-medium text-green-600 mb-1">
                Total Assets
              </div>
              <div className="text-lg font-semibold text-green-900">
                {formatCurrency(aggregatedMetrics.totalAssets)}
              </div>
            </div>
          </div>

          {/* Additional Metrics */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 bg-purple-50 rounded-lg">
              <div className="text-sm font-medium text-purple-600 mb-1">
                Average Turnover
              </div>
              <div className="text-lg font-semibold text-purple-900">
                {aggregatedMetrics.averageAssetTurnover.toFixed(2)}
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

          {/* Asset Efficiency Metrics */}
          <div className="p-3 bg-indigo-50 rounded-lg">
            <h3 className="text-sm font-medium text-indigo-800 mb-2">
              Asset Efficiency
            </h3>
            <div className="text-sm text-indigo-700 space-y-1">
              <p>
                • Revenue per dollar of assets:{" "}
                {formatCurrency(aggregatedMetrics.aggregatedAssetTurnover)}
              </p>
              <p>
                • Asset utilization across {aggregatedMetrics.periodCount}{" "}
                periods
              </p>
              <p>
                • Average monthly turnover:{" "}
                {aggregatedMetrics.averageAssetTurnover.toFixed(2)}
              </p>
            </div>
          </div>

          {/* Industry Context */}
          <div className="p-3 bg-amber-50 rounded-lg">
            <h3 className="text-sm font-medium text-amber-800 mb-2">
              Industry Context
            </h3>
            <div className="text-sm text-amber-700 space-y-1">
              {aggregatedMetrics.aggregatedAssetTurnover >= 2.0 && (
                <p>• Excellent asset efficiency - above industry average</p>
              )}
              {aggregatedMetrics.aggregatedAssetTurnover >= 1.5 &&
                aggregatedMetrics.aggregatedAssetTurnover < 2.0 && (
                  <p>
                    • Good asset efficiency - competitive with industry
                    standards
                  </p>
                )}
              {aggregatedMetrics.aggregatedAssetTurnover >= 1.0 &&
                aggregatedMetrics.aggregatedAssetTurnover < 1.5 && (
                  <p>• Moderate asset efficiency - room for improvement</p>
                )}
              {aggregatedMetrics.aggregatedAssetTurnover < 1.0 && (
                <p>
                  • Below average asset efficiency - consider asset optimization
                </p>
              )}
            </div>
          </div>

          {/* Trend Chart Data */}
          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">
              Asset Turnover Trend (All Periods)
            </h3>
            <div className="space-y-2">
              {assetTurnoverData.map((item, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between text-sm"
                >
                  <span className="text-gray-600">
                    {item.date.toLocaleDateString("en-US", {
                      month: "short",
                      year: "2-digit",
                    })}
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="w-20 bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${
                          item.assetTurnover >= 2.0
                            ? "bg-green-500"
                            : item.assetTurnover >= 1.5
                            ? "bg-blue-500"
                            : item.assetTurnover >= 1.0
                            ? "bg-yellow-500"
                            : "bg-red-500"
                        }`}
                        style={{
                          width: `${Math.min(
                            (item.assetTurnover / 3.0) * 100,
                            100
                          )}%`,
                        }}
                      />
                    </div>
                    <span className="font-medium w-12 text-right">
                      {item.assetTurnover.toFixed(2)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recommendations */}
          <div className="p-3 bg-yellow-50 rounded-lg">
            <h3 className="text-sm font-medium text-yellow-800 mb-2">
              Recommendations
            </h3>
            <div className="text-sm text-yellow-700 space-y-1">
              {aggregatedMetrics.aggregatedAssetTurnover < 1.5 && (
                <React.Fragment>
                  <p>• Review asset utilization and efficiency</p>
                  <p>• Consider divesting underperforming assets</p>
                  <p>• Optimize revenue generation from existing assets</p>
                </React.Fragment>
              )}
              {aggregatedMetrics.aggregatedAssetTurnover >= 1.5 && (
                <React.Fragment>
                  <p>• Maintain current asset management practices</p>
                  <p>• Continue monitoring asset efficiency</p>
                  <p>
                    • Look for opportunities to further optimize asset
                    utilization
                  </p>
                </React.Fragment>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
