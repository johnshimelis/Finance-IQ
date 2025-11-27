"use client";

import React, { useMemo, useState } from "react";
import { calculateProfitabilityMetrics, formatCurrency } from "../../../dashboard/utils/profitabilityUtils";
import { motion } from "framer-motion";

interface HoveredPoint {
  x: number;
  revenueY: number;
  costsY: number;
  profit?: number;
}

interface ProfitabilityChartBlockSharedProps {
  financialData: any[];
}

export default function ProfitabilityChartBlockShared({ financialData }: ProfitabilityChartBlockSharedProps) {
  const [hoveredPoint, setHoveredPoint] = useState<HoveredPoint | null>(null);
  const [isAnimating, setIsAnimating] = useState(true);
  const [shadingColor, setShadingColor] = useState("rgba(132, 204, 22, 0.1)");
  const [mousePosition, setMousePosition] = useState<{ x: number; y: number } | null>(null);
  const [isBreakevenHovered, setIsBreakevenHovered] = useState(false);
  const [showHelpTooltip, setShowHelpTooltip] = useState(false);

  // Calculate metrics using the shared utility
  const calculatedMetrics = useMemo(() => {
    if (!Array.isArray(financialData) || financialData.length === 0) return null;
    return calculateProfitabilityMetrics(financialData);
  }, [financialData]);

  // Chart data generation (copied from ProfitabilityChart)
  const validateNumber = (value: number, fallback: number = 0): number => {
    return isNaN(value) || !isFinite(value) ? fallback : value;
  };
  const validateNumberArray = (arr: number[], fallback: number = 0): number[] => {
    return arr.map(val => validateNumber(val, fallback));
  };
  const generateChartData = () => {
    if (!calculatedMetrics) {
      // Fallback demo data
      const revenue = [
        0, 100000, 200000, 300000, 400000, 500000, 600000, 700000, 800000, 900000,
        1000000, 1088555, 1200000, 1300000, 1400000, 1483550, 1600000, 1700000,
        1800000, 1900000, 2000000, 2100000, 2200000, 2300000,
      ];
      const totalCosts = [
        505265, 559265, 613265, 667265, 721265, 775265, 829265, 883265, 937265,
        991265, 1045265, 1088555, 1153265, 1207265, 1261265, 1300208, 1369265,
        1423265, 1477265, 1531265, 1585265, 1639265, 1693265, 1747265,
      ];
      let breakEvenPoint = { x: 11, y: 1088555 };
      for (let i = 0; i < revenue.length - 1; i++) {
        const rev1 = revenue[i];
        const rev2 = revenue[i + 1];
        const cost1 = totalCosts[i];
        const cost2 = totalCosts[i + 1];
        if ((rev1 <= cost1 && rev2 >= cost2) || (rev1 >= cost1 && rev2 <= cost2)) {
          const slope1 = (rev2 - rev1);
          const slope2 = (cost2 - cost1);
          if (slope1 !== slope2) {
            const t = (cost1 - rev1) / (slope1 - slope2);
            const intersectionX = validateNumber(i + t, 11);
            const intersectionY = validateNumber(rev1 + slope1 * t, 1088555);
            breakEvenPoint = { x: intersectionX, y: intersectionY };
            break;
          }
        }
      }
      return {
        xPoints: Array.from({ length: 24 }, (_, i) => i),
        revenue: validateNumberArray(revenue),
        variableCosts: validateNumberArray([
          0, 54000, 108000, 162000, 216000, 270000, 324000, 378000, 432000, 486000,
          540000, 583555, 648000, 702000, 756000, 794995, 864000, 918000, 972000,
          1026000, 1080000, 1134000, 1188000, 1242000,
        ]),
        fixedCosts: validateNumberArray(Array(24).fill(505265)),
        totalCosts: validateNumberArray(totalCosts),
        breakEvenPoint,
        revenueHighlight: { x: 15, y: 1483550 },
        actualGrossProfit: 660931,
        operatingProfit: 183342,
        hasReachedBreakeven: true
      };
    }
    // Use real calculated metrics
    const actualRevenue = validateNumber(calculatedMetrics.revenue, 100000);
    const actualVariableCosts = validateNumber(Math.abs(calculatedMetrics.variableCosts), 50000);
    const actualFixedCosts = validateNumber(Math.abs(calculatedMetrics.fixedCosts), 50000);
    const actualGrossProfit = validateNumber(calculatedMetrics.grossProfit, 0);
    const actualOperatingProfit = validateNumber(calculatedMetrics.operatingProfit, 0);
    const variableCostRatio = validateNumber(Math.abs(calculatedMetrics.variableCostsRatio), 0.5);
    if (actualRevenue <= 0) {
      return {
        xPoints: Array.from({ length: 24 }, (_, i) => i),
        revenue: validateNumberArray(Array.from({ length: 24 }, (_, i) => i * 10000)),
        variableCosts: validateNumberArray(Array.from({ length: 24 }, (_, i) => i * 5000)),
        fixedCosts: validateNumberArray(Array(24).fill(50000)),
        totalCosts: validateNumberArray(Array.from({ length: 24 }, (_, i) => i * 5000 + 50000)),
        breakEvenPoint: { x: 10, y: 100000 },
        revenueHighlight: { x: 15, y: 150000 },
        actualGrossProfit: 0,
        operatingProfit: 0,
        hasReachedBreakeven: false
      };
    }
    const contributionMarginRatio = validateNumber(calculatedMetrics.contributionMarginRatio / 100, 0.4);
    const safeContributionMarginRatio = Math.max(contributionMarginRatio, 0.01);
    const breakEvenRevenue = Math.abs(actualFixedCosts) / safeContributionMarginRatio;
    const totalPoints = 24;
    const breakEvenPointIndex = 12;
    const revenueScale = breakEvenRevenue / breakEvenPointIndex;
    const xPoints = Array.from({ length: totalPoints }, (_, i) => i);
    const revenue = validateNumberArray(xPoints.map(i => i * revenueScale));
    const variableCosts = validateNumberArray(revenue.map(rev => rev * variableCostRatio));
    const fixedCosts = validateNumberArray(Array(totalPoints).fill(actualFixedCosts));
    const totalCosts = validateNumberArray(variableCosts.map(varCost => varCost + actualFixedCosts));
    const breakEvenPoint = { x: breakEvenPointIndex, y: breakEvenRevenue };
    const actualRevenueIndex = Math.round(actualRevenue / revenueScale);
    const hasReachedBreakeven = actualOperatingProfit >= 0;
    return {
      xPoints,
      revenue,
      variableCosts,
      fixedCosts,
      totalCosts,
      breakEvenPoint,
      revenueHighlight: { x: validateNumber(actualRevenueIndex, breakEvenPointIndex + 3), y: validateNumber(actualRevenue, actualRevenue) },
      actualGrossProfit: actualGrossProfit,
      operatingProfit: actualOperatingProfit,
      hasReachedBreakeven: hasReachedBreakeven
    };
  };
  const chartData = generateChartData();

  // Metrics summary (copied from ProfitabilityMetrics)
  // ... (copy the metrics summary logic from ProfitabilityMetrics.tsx)

  // Render both the metrics summary and the chart
  return (
    <div>
      {/* Metrics summary here */}
      {/* Chart here */}
    </div>
  );
} 