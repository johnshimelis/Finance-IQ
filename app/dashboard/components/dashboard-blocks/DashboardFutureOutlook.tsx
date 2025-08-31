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
  Target,
  Lightbulb,
  AlertTriangle,
} from "lucide-react";

interface DashboardFutureOutlookProps {
  title?: string;
  description?: string;
}

interface TrendAnalysis {
  metric: string;
  currentValue: number;
  previousValue: number;
  change: number;
  changePercent: number;
  trend: "up" | "down" | "stable";
  projection: number;
  confidence: "high" | "medium" | "low";
}

export default function DashboardFutureOutlook({
  title = "Future Outlook",
  description = "Strategic projections based on financial trends across the selected time period",
}: DashboardFutureOutlookProps) {
  const { financialData } = useBoardFinanceContext();

  // Analyze trends and generate projections
  const trendAnalysis = useMemo(() => {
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

    if (availablePeriods.length < 3) return [];

    // Get the last 3 periods for trend analysis
    const recentPeriods = availablePeriods.slice(-3);
    const currentPeriod = recentPeriods[2];
    const previousPeriod = recentPeriods[1];
    const earlierPeriod = recentPeriods[0];

    const currentData = financialData[currentPeriod!.key];
    const previousData = financialData[previousPeriod!.key];
    const earlierData = financialData[earlierPeriod!.key];

    // Calculate metrics for each period
    const calculatePeriodMetrics = (periodData: any[]) => {
      const revenue = periodData
        .filter((item: any) => item.account_type === "Income")
        .reduce(
          (sum: number, item: any) => sum + Math.abs(Number(item.balance) || 0),
          0
        );

      const expenses = periodData
        .filter(
          (item: any) =>
            item.account_type === "Expense" || item.account_type === "COGS"
        )
        .reduce(
          (sum: number, item: any) => sum + Math.abs(Number(item.balance) || 0),
          0
        );

      const profit = revenue - expenses;
      const profitMargin = revenue > 0 ? (profit / revenue) * 100 : 0;

      const assets = periodData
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

      return { revenue, expenses, profit, profitMargin, assets };
    };

    const current = calculatePeriodMetrics(currentData);
    const previous = calculatePeriodMetrics(previousData);
    const earlier = calculatePeriodMetrics(earlierData);

    // Calculate trends and projections
    const trends: TrendAnalysis[] = [
      {
        metric: "Revenue",
        currentValue: current.revenue,
        previousValue: previous.revenue,
        change: current.revenue - previous.revenue,
        changePercent:
          previous.revenue > 0
            ? ((current.revenue - previous.revenue) / previous.revenue) * 100
            : 0,
        trend:
          current.revenue > previous.revenue
            ? "up"
            : current.revenue < previous.revenue
            ? "down"
            : "stable",
        projection:
          current.revenue *
          (1 + (current.revenue - previous.revenue) / previous.revenue),
        confidence:
          Math.abs(current.revenue - previous.revenue) / previous.revenue > 0.1
            ? "high"
            : "medium",
      },
      {
        metric: "Profit Margin",
        currentValue: current.profitMargin,
        previousValue: previous.profitMargin,
        change: current.profitMargin - previous.profitMargin,
        changePercent:
          previous.profitMargin !== 0
            ? ((current.profitMargin - previous.profitMargin) /
                Math.abs(previous.profitMargin)) *
              100
            : 0,
        trend:
          current.profitMargin > previous.profitMargin
            ? "up"
            : current.profitMargin < previous.profitMargin
            ? "down"
            : "stable",
        projection:
          current.profitMargin + (current.profitMargin - previous.profitMargin),
        confidence:
          Math.abs(current.profitMargin - previous.profitMargin) > 2
            ? "high"
            : "medium",
      },
      {
        metric: "Total Assets",
        currentValue: current.assets,
        previousValue: previous.assets,
        change: current.assets - previous.assets,
        changePercent:
          previous.assets > 0
            ? ((current.assets - previous.assets) / previous.assets) * 100
            : 0,
        trend:
          current.assets > previous.assets
            ? "up"
            : current.assets < previous.assets
            ? "down"
            : "stable",
        projection:
          current.assets *
          (1 + (current.assets - previous.assets) / previous.assets),
        confidence:
          Math.abs(current.assets - previous.assets) / previous.assets > 0.05
            ? "high"
            : "medium",
      },
    ];

    return trends;
  }, [financialData]);

  // Generate strategic insights
  const strategicInsights = useMemo(() => {
    if (trendAnalysis.length === 0) return [];

    const insights = [];

    // Revenue trend insight
    const revenueTrend = trendAnalysis.find((t) => t.metric === "Revenue");
    if (revenueTrend) {
      if (revenueTrend.trend === "up" && revenueTrend.changePercent > 10) {
        insights.push({
          type: "positive",
          icon: TrendingUp,
          title: "Strong Revenue Growth",
          description: `Revenue is growing at ${revenueTrend.changePercent.toFixed(
            1
          )}% month-over-month, indicating strong market demand.`,
        });
      } else if (
        revenueTrend.trend === "down" &&
        revenueTrend.changePercent < -5
      ) {
        insights.push({
          type: "warning",
          icon: TrendingDown,
          title: "Revenue Decline",
          description: `Revenue has decreased by ${Math.abs(
            revenueTrend.changePercent
          ).toFixed(
            1
          )}%. Consider reviewing pricing strategy and market conditions.`,
        });
      }
    }

    // Profit margin insight
    const profitTrend = trendAnalysis.find((t) => t.metric === "Profit Margin");
    if (profitTrend) {
      if (profitTrend.trend === "up" && profitTrend.changePercent > 5) {
        insights.push({
          type: "positive",
          icon: Target,
          title: "Improving Profitability",
          description: `Profit margins are improving, suggesting effective cost management and operational efficiency.`,
        });
      } else if (
        profitTrend.trend === "down" &&
        profitTrend.changePercent < -3
      ) {
        insights.push({
          type: "warning",
          icon: AlertTriangle,
          title: "Margin Pressure",
          description: `Profit margins are declining. Review cost structure and pricing strategy.`,
        });
      }
    }

    // Asset growth insight
    const assetTrend = trendAnalysis.find((t) => t.metric === "Total Assets");
    if (assetTrend && assetTrend.trend === "up") {
      insights.push({
        type: "positive",
        icon: Lightbulb,
        title: "Asset Growth",
        description: `Assets are growing, indicating business expansion and investment in future growth.`,
      });
    }

    return insights;
  }, [trendAnalysis]);

  if (!financialData || trendAnalysis.length === 0) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground py-8">
            Insufficient data for trend analysis and future projections
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Trend Analysis */}
          <div>
            <h3 className="text-lg font-semibold mb-3">Trend Analysis</h3>
            <div className="grid grid-cols-1 gap-3">
              {trendAnalysis.map((trend, index) => (
                <div key={index} className="p-3 bg-muted rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">{trend.metric}</span>
                    <div className="flex items-center gap-2">
                      {trend.trend === "up" && (
                        <TrendingUp className="h-4 w-4 text-green-600 dark:text-green-400" />
                      )}
                      {trend.trend === "down" && (
                        <TrendingDown className="h-4 w-4 text-red-600 dark:text-red-400" />
                      )}
                      {trend.trend === "stable" && (
                        <Minus className="h-4 w-4 text-muted-foreground" />
                      )}
                      <span
                        className={`text-sm px-2 py-1 rounded ${
                          trend.confidence === "high"
                            ? "bg-green-100 text-green-800 dark:text-green-300"
                            : trend.confidence === "medium"
                            ? "bg-yellow-100 text-yellow-800 dark:text-yellow-300"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {trend.confidence} confidence
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Current:</span>
                      <div className="font-medium">
                        {trend.metric === "Profit Margin"
                          ? `${trend.currentValue.toFixed(1)}%`
                          : formatCurrency(trend.currentValue)}
                      </div>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Change:</span>
                      <div
                        className={`font-medium ${
                          trend.change >= 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"
                        }`}
                      >
                        {trend.change >= 0 ? "+" : ""}
                        {trend.metric === "Profit Margin"
                          ? `${trend.change.toFixed(1)}%`
                          : formatCurrency(trend.change)}
                      </div>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Projection:</span>
                      <div className="font-medium">
                        {trend.metric === "Profit Margin"
                          ? `${trend.projection.toFixed(1)}%`
                          : formatCurrency(trend.projection)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Strategic Insights */}
          {strategicInsights.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-3">Strategic Insights</h3>
              <div className="space-y-3">
                {strategicInsights.map((insight, index) => {
                  const IconComponent = insight.icon;
                  return (
                    <div
                      key={index}
                      className={`p-3 rounded-lg border-l-4 ${
                        insight.type === "positive"
                          ? "bg-green-50 dark:bg-green-900/20 border-green-400"
                          : insight.type === "warning"
                          ? "bg-yellow-50 dark:bg-yellow-900/20 border-yellow-400"
                          : "bg-blue-50 dark:bg-blue-900/20 border-blue-400"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <IconComponent
                          className={`h-5 w-5 mt-0.5 ${
                            insight.type === "positive"
                              ? "text-green-600 dark:text-green-400"
                              : insight.type === "warning"
                              ? "text-yellow-600 dark:text-yellow-400"
                              : "text-blue-600 dark:text-blue-400"
                          }`}
                        />
                        <div>
                          <div className="font-medium text-foreground">
                            {insight.title}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {insight.description}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Recommendations */}
          <div>
            <h3 className="text-lg font-semibold mb-3">Recommendations</h3>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>• Continue monitoring key performance indicators monthly</p>
              <p>
                • Review cost structure if profit margins continue to decline
              </p>
              <p>
                • Consider investment opportunities if asset growth is strong
              </p>
              <p>• Develop contingency plans for revenue volatility</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
