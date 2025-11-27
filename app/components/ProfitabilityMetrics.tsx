"use client";

import { useState } from "react";

// Define type for hovered point
interface HoveredPoint {
  x: number;
  revenueY: number;
  costsY: number;
  profit?: number;
}

// Define type for profitability data
interface ProfitabilityData {
  grossProfit: string;
  operatingProfit: string;
  ebit: string;
  revenue: string;
  totalCosts: string;
  breakEvenPoint: string;
  marginOfSafety: string;
  variableCostsRatio: string;
  fixedCosts: string;
}

// Define type for profitability metrics
interface ProfitabilityMetrics {
  revenue: number;
  variableCosts: number;
  fixedCosts: number;
  totalCosts: number;
  grossProfit: number;
  operatingProfit: number;
  grossProfitMargin: number;
  operatingProfitMargin: number;
  contributionMargin: number;
  contributionMarginRatio: number;
  variableCostsRatio: number;
}

interface ProfitabilityMetricsProps {
  hoveredPoint?: HoveredPoint | null;
  profitabilityData: ProfitabilityData;
  calculatedMetrics?: ProfitabilityMetrics | null;
}

export default function ProfitabilityMetrics({
  hoveredPoint,
  profitabilityData,
  calculatedMetrics,
}: ProfitabilityMetricsProps) {
  const [showInfoPopups, setShowInfoPopups] = useState({
    revenue: false,
    totalCosts: false,
    breakeven: false,
    marginOfSafety: false,
    variableCosts: false,
    fixedCosts: false,
  });

  const toggleInfoPopup = (metric: keyof typeof showInfoPopups) => {
    setShowInfoPopups((prev) => ({
      ...prev,
      [metric]: !prev[metric],
    }));
  };

  // Calculate breakeven point from real data if available
  const getBreakevenPoint = () => {
    if (!calculatedMetrics) {
      return { x: 11, y: 1088555 }; // Fallback values
    }

    const contributionMarginPerUnit =
      calculatedMetrics.contributionMarginRatio / 100;
    const breakevenRevenue =
      contributionMarginPerUnit > 0
        ? Math.abs(calculatedMetrics.fixedCosts) / contributionMarginPerUnit
        : 0;

    return {
      x: 12, // Approximate position for calculation purposes
      y: breakevenRevenue,
    };
  };

  const chartData = {
    breakEvenPoint: getBreakevenPoint(),
    revenueHighlight: {
      x: 15,
      y: calculatedMetrics?.revenue || 1483550,
    },
  };

  // Get profit/loss value for display
  const getProfitLossDisplay = () => {
    if (!hoveredPoint) return profitabilityData.marginOfSafety;

    const profit = hoveredPoint.revenueY - hoveredPoint.costsY;

    if (profit < 0) {
      return `Loss: $ ${Math.abs(profit).toLocaleString()}`;
    } else if (hoveredPoint.x <= chartData.breakEvenPoint.x) {
      return `Approaching Breakeven`;
    } else {
      return `$ ${profit.toLocaleString()}`;
    }
  };

  // Get the correct variable costs ratio display
  const getVariableCostsRatioDisplay = () => {
    if (calculatedMetrics) {
      // Use the actual calculated ratio, formatted consistently
      return `${calculatedMetrics.variableCostsRatio.toFixed(
        2
      )} per $ 1 of Revenue`;
    }
    return profitabilityData.variableCostsRatio;
  };

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="rounded-md bg-white p-3 md:p-4">
        {/* Data source indicator */}
        <div className="mb-3 text-xs text-muted-foreground">
          {calculatedMetrics
            ? "📊 Metrics from your financial records"
            : "📊 Demo metrics (no financial data)"}
        </div>

        <h2 className="mb-4 text-lg md:text-xl font-semibold">Breakeven</h2>

        {/* Revenue */}
        <div className="mb-4">
          <div className="flex items-center">
            <div className="mr-2 h-3 w-3 rounded-full bg-green-50 dark:bg-green-900/200"></div>
            <div className="text-sm font-medium uppercase text-muted-foreground">
              Revenue
            </div>
            <button
              onClick={() => toggleInfoPopup("revenue")}
              className="ml-2 h-4 w-4 rounded-full bg-blue-100 hover:bg-blue-200 flex items-center justify-center transition-colors"
              title="How is revenue calculated?"
            >
              <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                ?
              </span>
            </button>
          </div>
          <div className="mt-1 text-lg md:text-xl font-semibold">
            {hoveredPoint
              ? `$ ${hoveredPoint.revenueY.toLocaleString()}`
              : profitabilityData.revenue}
          </div>
          <div className="mt-1 text-xs text-muted-foreground underline">
            Top ten Revenue accounts
          </div>

          {/* Revenue calculation explanation */}
          {showInfoPopups.revenue && (
            <div className="mt-3 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg text-xs">
              <div className="font-semibold text-green-800 dark:text-green-300 mb-2">
                💰 Revenue Calculation:
              </div>
              <div className="space-y-1 text-green-700">
                <div>
                  <strong>Formula:</strong> Sum of all Income account balances
                </div>
                {calculatedMetrics && (
                  <div>
                    <strong>Your Data:</strong> $
                    {calculatedMetrics.revenue.toLocaleString()}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Total Costs */}
        <div className="mb-4">
          <div className="flex items-center">
            <div className="mr-2 h-3 w-3 rounded-full bg-red-50 dark:bg-red-900/200"></div>
            <div className="text-sm font-medium uppercase text-muted-foreground">
              Total Costs
            </div>
            <button
              onClick={() => toggleInfoPopup("totalCosts")}
              className="ml-2 h-4 w-4 rounded-full bg-blue-100 hover:bg-blue-200 flex items-center justify-center transition-colors"
              title="How are total costs calculated?"
            >
              <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                ?
              </span>
            </button>
          </div>
          <div className="mt-1 text-lg md:text-xl font-semibold">
            {hoveredPoint
              ? `$ ${hoveredPoint.costsY.toLocaleString()}`
              : profitabilityData.totalCosts}
          </div>
          <div className="mt-1 text-xs text-muted-foreground underline">
            Top ten Expense and COS accounts
          </div>

          {/* Total Costs calculation explanation */}
          {showInfoPopups.totalCosts && (
            <div className="mt-3 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-xs">
              <div className="font-semibold text-red-800 mb-2">
                💸 Total Costs Calculation:
              </div>
              <div className="space-y-1 text-red-700">
                <div>
                  <strong>Formula:</strong> Variable Costs + Fixed Costs
                </div>
                {calculatedMetrics && (
                  <>
                    <div>
                      <strong>Variable Costs:</strong> $
                      {Math.abs(
                        calculatedMetrics.variableCosts
                      ).toLocaleString()}
                    </div>
                    <div>
                      <strong>Fixed Costs:</strong> $
                      {Math.abs(calculatedMetrics.fixedCosts).toLocaleString()}
                    </div>
                    <div>
                      <strong>Total:</strong> $
                      {Math.abs(calculatedMetrics.totalCosts).toLocaleString()}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Breakeven Point */}
        <div className="mb-4">
          <div className="flex items-center">
            <div className="mr-2 h-3 w-3 rounded-full bg-gray-800"></div>
            <div className="text-sm font-medium uppercase text-muted-foreground">
              Breakeven Point
            </div>
            <button
              onClick={() => toggleInfoPopup("breakeven")}
              className="ml-2 h-4 w-4 rounded-full bg-blue-100 hover:bg-blue-200 flex items-center justify-center transition-colors"
              title="How is breakeven calculated?"
            >
              <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                ?
              </span>
            </button>
          </div>
          <div className="mt-1 text-lg md:text-xl font-semibold">
            {profitabilityData.breakEvenPoint}
          </div>

          {/* Breakeven calculation explanation */}
          {showInfoPopups.breakeven && (
            <div className="mt-3 p-3 bg-muted border border-border rounded-lg text-xs">
              <div className="font-semibold text-foreground mb-2">
                ⚖️ Breakeven Point Calculation:
              </div>
              <div className="space-y-1 text-foreground">
                <div>
                  <strong>Formula:</strong> Fixed Costs ÷ Contribution Margin
                  Ratio
                </div>
                {calculatedMetrics && (
                  <>
                    <div>
                      <strong>Fixed Costs:</strong> $
                      {Math.abs(calculatedMetrics.fixedCosts).toLocaleString()}
                    </div>
                    <div>
                      <strong>Contribution Margin Ratio:</strong>{" "}
                      {calculatedMetrics.contributionMarginRatio.toFixed(1)}%
                    </div>
                    <div>
                      <strong>Breakeven Revenue:</strong> $
                      {(
                        Math.abs(calculatedMetrics.fixedCosts) /
                        (calculatedMetrics.contributionMarginRatio / 100)
                      ).toLocaleString()}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Margin of Safety */}
        <div className="mb-4">
          <div className="flex items-center">
            <div className="text-sm font-medium uppercase text-muted-foreground">
              {hoveredPoint && hoveredPoint.revenueY - hoveredPoint.costsY < 0
                ? "Loss Amount"
                : hoveredPoint && hoveredPoint.x <= chartData.breakEvenPoint.x
                ? "Distance to Breakeven"
                : "Margin of Safety"}
            </div>
            <button
              onClick={() => toggleInfoPopup("marginOfSafety")}
              className="ml-2 h-4 w-4 rounded-full bg-blue-100 hover:bg-blue-200 flex items-center justify-center transition-colors"
              title="How is margin of safety calculated?"
            >
              <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                ?
              </span>
            </button>
          </div>
          <div
            className={`mt-1 text-lg md:text-xl font-semibold ${
              hoveredPoint && hoveredPoint.revenueY - hoveredPoint.costsY < 0
                ? "text-red-500"
                : ""
            }`}
          >
            {getProfitLossDisplay()}
          </div>

          {/* Margin of Safety calculation explanation */}
          {showInfoPopups.marginOfSafety && (
            <div className="mt-3 p-3 bg-purple-50 border border-purple-200 rounded-lg text-xs">
              <div className="font-semibold text-purple-800 mb-2">
                🛡️ Margin of Safety Calculation:
              </div>
              <div className="space-y-1 text-purple-700">
                <div>
                  <strong>Formula:</strong> Current Revenue - Breakeven Revenue
                </div>
                {calculatedMetrics && (
                  <>
                    <div>
                      <strong>Current Revenue:</strong> $
                      {calculatedMetrics.revenue.toLocaleString()}
                    </div>
                    <div>
                      <strong>Breakeven Revenue:</strong> $
                      {(
                        Math.abs(calculatedMetrics.fixedCosts) /
                        (calculatedMetrics.contributionMarginRatio / 100)
                      ).toLocaleString()}
                    </div>
                    <div>
                      <strong>Margin of Safety:</strong> $
                      {(
                        calculatedMetrics.revenue -
                        Math.abs(calculatedMetrics.fixedCosts) /
                          (calculatedMetrics.contributionMarginRatio / 100)
                      ).toLocaleString()}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Variable Costs */}
        <div className="mb-4">
          <div className="flex items-center">
            <div className="mr-2 h-1 w-4 bg-red-50 dark:bg-red-900/200"></div>
            <div className="text-sm font-medium uppercase text-muted-foreground">
              Variable Costs
            </div>
            <button
              onClick={() => toggleInfoPopup("variableCosts")}
              className="ml-2 h-4 w-4 rounded-full bg-blue-100 hover:bg-blue-200 flex items-center justify-center transition-colors"
              title="How is variable costs ratio calculated?"
            >
              <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                ?
              </span>
            </button>
          </div>
          <div className="mt-1 text-xs md:text-sm">
            {getVariableCostsRatioDisplay()}
          </div>

          {/* Variable Costs calculation explanation */}
          {showInfoPopups.variableCosts && (
            <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg text-xs">
              <div className="font-semibold text-blue-800 dark:text-blue-300 mb-2">
                📊 Variable Costs Ratio Calculation:
              </div>
              <div className="space-y-1 text-blue-700">
                <div>
                  <strong>Formula:</strong> Variable Costs ÷ Revenue
                </div>
                {calculatedMetrics && (
                  <>
                    <div>
                      <strong>Variable Costs:</strong> $
                      {Math.abs(
                        calculatedMetrics.variableCosts
                      ).toLocaleString()}
                    </div>
                    <div>
                      <strong>Revenue:</strong> $
                      {calculatedMetrics.revenue.toLocaleString()}
                    </div>
                    <div>
                      <strong>Result:</strong>{" "}
                      {calculatedMetrics.variableCostsRatio.toFixed(2)} per $ 1
                      of Revenue
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Fixed Costs */}
        <div>
          <div className="flex items-center">
            <div className="mr-2 h-1 w-4 bg-gray-800"></div>
            <div className="text-sm font-medium uppercase text-muted-foreground">
              Fixed Costs
            </div>
            <button
              onClick={() => toggleInfoPopup("fixedCosts")}
              className="ml-2 h-4 w-4 rounded-full bg-blue-100 hover:bg-blue-200 flex items-center justify-center transition-colors"
              title="How are fixed costs calculated?"
            >
              <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                ?
              </span>
            </button>
          </div>
          <div className="mt-1 text-xs md:text-sm">
            {profitabilityData.fixedCosts}
          </div>

          {/* Fixed Costs calculation explanation */}
          {showInfoPopups.fixedCosts && (
            <div className="mt-3 p-3 bg-muted border border-border rounded-lg text-xs">
              <div className="font-semibold text-foreground mb-2">
                🏢 Fixed Costs Calculation:
              </div>
              <div className="space-y-1 text-foreground">
                <div>
                  <strong>Formula:</strong> Sum of all Expense account balances
                </div>
                {calculatedMetrics && (
                  <div>
                    <strong>Your Data:</strong> $
                    {Math.abs(calculatedMetrics.fixedCosts).toLocaleString()}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
