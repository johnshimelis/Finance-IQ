"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { motion } from "framer-motion";

// Define type for hovered point
interface HoveredPoint {
  x: number;
  revenueY: number;
  costsY: number;
  profit?: number;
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

interface ProfitabilityChartProps {
  onHoveredPointChange?: (point: HoveredPoint | null) => void;
  calculatedMetrics?: ProfitabilityMetrics | null;
}

export default function ProfitabilityChart({ onHoveredPointChange, calculatedMetrics }: ProfitabilityChartProps) {
  const [isAnimating, setIsAnimating] = useState(true);
  const [hoveredPoint, setHoveredPoint] = useState<HoveredPoint | null>(null);
  const [shadingColor, setShadingColor] = useState("rgba(132, 204, 22, 0.1)");
  const [mousePosition, setMousePosition] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const chartRef = useRef<SVGSVGElement | null>(null);
  const [isBreakevenHovered, setIsBreakevenHovered] = useState(false);
  const [showHelpTooltip, setShowHelpTooltip] = useState(false);

  // Validation helper to ensure no NaN values
  const validateNumber = useCallback((value: number, fallback: number = 0): number => {
    return isNaN(value) || !isFinite(value) ? fallback : value;
  }, []);

  // Validate array of numbers
  const validateNumberArray = useCallback((arr: number[], fallback: number = 0): number[] => {
    return arr.map(val => validateNumber(val, fallback));
  }, [validateNumber]);

  // Generate chart data based on calculated metrics or use fallback
  const generateChartData = useCallback(() => {
    if (!calculatedMetrics) {
      // Fallback demo data when no real data is available
      console.log("📊 Using fallback demo data for chart");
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
      
      // Find exact breakeven crossing point
      let breakEvenPoint = { x: 11, y: 1088555 };
      for (let i = 0; i < revenue.length - 1; i++) {
        const rev1 = revenue[i];
        const rev2 = revenue[i + 1];
        const cost1 = totalCosts[i];
        const cost2 = totalCosts[i + 1];
        
        // Check if lines cross between these two points
        if ((rev1 <= cost1 && rev2 >= cost2) || (rev1 >= cost1 && rev2 <= cost2)) {
          // Calculate exact intersection point using linear interpolation
          const slope1 = (rev2 - rev1); // Revenue slope
          const slope2 = (cost2 - cost1); // Cost slope
          
          if (slope1 !== slope2) {
            // Find intersection: rev1 + slope1 * t = cost1 + slope2 * t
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
        actualGrossProfit: 660931, // Demo gross profit
        operatingProfit: 183342,   // Demo operating profit
        hasReachedBreakeven: true
      };
    }

    console.log("📊 Generating chart data from real calculated metrics");
    console.log("📊 Real metrics:", calculatedMetrics);
    console.log("📊 Real Gross Profit:", calculatedMetrics.grossProfit);
    console.log("📊 Real Operating Profit:", calculatedMetrics.operatingProfit);

    // Validate input metrics to prevent NaN values
    const actualRevenue = validateNumber(calculatedMetrics.revenue, 100000);
    const actualVariableCosts = validateNumber(Math.abs(calculatedMetrics.variableCosts), 50000);
    const actualFixedCosts = validateNumber(Math.abs(calculatedMetrics.fixedCosts), 50000);
    const actualGrossProfit = validateNumber(calculatedMetrics.grossProfit, 0);
    const actualOperatingProfit = validateNumber(calculatedMetrics.operatingProfit, 0);
    const actualTotalCosts = actualVariableCosts + actualFixedCosts;
    
    // Variable cost ratio for projections
    const variableCostRatio = validateNumber(Math.abs(calculatedMetrics.variableCostsRatio), 0.5);
    
    console.log("📊 Validated actual revenue:", actualRevenue);
    console.log("📊 Validated variable cost ratio:", variableCostRatio);
    console.log("🎯 VALIDATED ACTUAL GROSS PROFIT FROM BACKEND:", actualGrossProfit);
    console.log("🎯 VALIDATED ACTUAL OPERATING PROFIT FROM BACKEND:", actualOperatingProfit);

    // Ensure we have valid data to prevent division by zero
    if (actualRevenue <= 0) {
      console.warn("📊 Invalid revenue data, using fallback");
      // Return fallback data structure with minimal valid values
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

    // Calculate theoretical breakeven revenue first - this is where revenue equals total costs
    const contributionMarginRatio = validateNumber(calculatedMetrics.contributionMarginRatio / 100, 0.4);
    
    // Ensure contribution margin ratio is not zero to prevent division by zero
    const safeContributionMarginRatio = Math.max(contributionMarginRatio, 0.01);
    
    // Calculate breakeven revenue: Fixed Costs ÷ Contribution Margin Ratio
    const breakEvenRevenue = Math.abs(actualFixedCosts) / safeContributionMarginRatio;
    console.log(`📊 Calculated breakeven revenue: $${breakEvenRevenue.toLocaleString()}`);
    
    // IMPROVED: Center breakeven in our chart
    // Create a scale where breakeven is always at the middle point (index 12 of 24)
    const totalPoints = 24;
    const breakEvenPointIndex = 12; // We want breakeven at this index (middle of chart)
    
    // Determine what revenue scale to use to make breakeven appear in the middle
    // and ensure we show enough before and after breakeven
    const revenueScale = breakEvenRevenue / breakEvenPointIndex;
    console.log(`📊 Using revenue scale: $${revenueScale.toLocaleString()} per point to center breakeven`);
    
    // Generate chart points with breakeven in the middle
    const xPoints = Array.from({ length: totalPoints }, (_, i) => i);
    
    // Create revenue progression with breakeven at the middle point
    const revenue = validateNumberArray(xPoints.map(i => i * revenueScale));
    
    // Calculate costs based on the contribution margin and fixed costs
    const variableCosts = validateNumberArray(revenue.map(rev => rev * variableCostRatio));
    const fixedCosts = validateNumberArray(Array(totalPoints).fill(actualFixedCosts));
    const totalCosts = validateNumberArray(variableCosts.map(varCost => varCost + actualFixedCosts));
    
    // Define breakeven point at the middle of the chart
    const breakEvenPoint = { 
      x: breakEvenPointIndex, 
      y: breakEvenRevenue 
    };
    
    console.log(`📊 Breakeven positioned at index: ${breakEvenPointIndex} (value: $${breakEvenRevenue.toLocaleString()})`);
    
    // Find where the actual revenue fits in this progression
    const actualRevenueIndex = Math.round(actualRevenue / revenueScale);
    console.log(`📊 Actual revenue ($${actualRevenue.toLocaleString()}) at index: ${actualRevenueIndex}`);
    
    // Determine if business has reached breakeven based on operating profit (not just gross profit)
    // This gives a more accurate picture of true profitability
    const hasReachedBreakeven = actualOperatingProfit >= 0;
    console.log(`📊 Business has ${hasReachedBreakeven ? 'reached' : 'NOT YET reached'} breakeven (Operating Profit: ${actualOperatingProfit})`);
    
    return {
      xPoints,
      revenue,
      variableCosts,
      fixedCosts,
      totalCosts,
      breakEvenPoint,
      revenueHighlight: { 
        x: validateNumber(actualRevenueIndex, breakEvenPointIndex + 3), 
        y: validateNumber(actualRevenue, actualRevenue) 
      },
      actualGrossProfit: actualGrossProfit,
      operatingProfit: actualOperatingProfit,
      hasReachedBreakeven: hasReachedBreakeven
    };
  }, [calculatedMetrics, validateNumber, validateNumberArray]);

  const chartData = generateChartData();

  // Helper function to calculate appropriate shading color based on gross profit
  const calculateShadingColor = useCallback((grossProfit: number): string => {
    if (grossProfit < 0 || !chartData.hasReachedBreakeven) {
      // Negative gross profit (loss) - use consistent red shading
      return "rgba(248, 113, 113, 0.5)"; // Increased opacity from 0.3 to 0.5
    } else {
      // Positive gross profit - use consistent green shading
      return "rgba(132, 204, 22, 0.5)"; // Increased opacity from 0.3 to 0.5
    }
  }, [chartData.hasReachedBreakeven]);

  // Set initial shading color based on gross profit (positive/negative)
  useEffect(() => {
    // Check if the business has reached breakeven
    if (!chartData.hasReachedBreakeven) {
      // Always use red for businesses that haven't reached breakeven
      setShadingColor("rgba(248, 113, 113, 0.5)"); // Increased opacity from 0.3 to 0.5
      console.log("📊 Initial chart color set: RED (business has not reached breakeven)");
    } else {
      // Use green for businesses past breakeven
      setShadingColor("rgba(132, 204, 22, 0.5)"); // Increased opacity from 0.3 to 0.5
      console.log("📊 Initial chart color set: GREEN (business has reached breakeven)");
    }
  }, [chartData.hasReachedBreakeven]);

  // Chart dimensions
  const chartWidth = 700;
  const chartHeight = 500;
  const padding = { top: 30, right: 30, bottom: 60, left: 80 }; // Increased left padding for labels

  // Calculate scales with validation
  const xScale = (i: number): number => {
    const validI = validateNumber(i, 0);
    const validLength = Math.max(chartData.xPoints.length - 1, 1);
    return validateNumber(
      (validI / validLength) *
        (chartWidth - padding.left - padding.right) +
      padding.left,
      padding.left
    );
  };

  const yScale = (value: number): number => {
    const validValue = validateNumber(value, 0);
    
    // Find the maximum value to use for scaling
    // Make sure we include both revenue and cost values to ensure proper scaling
    const maxRevenue = Math.max(...chartData.revenue, 1);
    const maxCost = Math.max(...chartData.totalCosts, 1);
    const maxValue = Math.max(maxRevenue, maxCost);
    
    const validMaxValue = validateNumber(maxValue, 1);
    
    return validateNumber(
      chartHeight -
      padding.bottom -
      (validValue / validMaxValue) * (chartHeight - padding.top - padding.bottom),
      chartHeight - padding.bottom
    );
  };

  // Smart label positioning with collision detection
  const calculateSmartLabelPositions = useCallback(() => {
    const lastIndex = chartData.xPoints.length - 1;
    const midIndex = Math.floor(chartData.xPoints.length / 2);
    const quarterIndex = Math.floor(chartData.xPoints.length / 4);
    
    // Find empty spaces in the chart by analyzing the data
    const maxValue = Math.max(...chartData.revenue, 1);
    const minValue = Math.min(...chartData.fixedCosts, 0);
    const chartRange = maxValue - minValue;
    
    // Use empty space areas for better label placement
    const topEmptySpace = yScale(maxValue * 0.8); // Upper empty area - Revenue closer
    const middleEmptySpace = yScale(maxValue * 0.45); // Middle empty area - Variable costs further
    const bottomEmptySpace = yScale(maxValue * 0.15); // Lower empty area (above fixed costs)
    
    const minSafeDistance = 40; // Spacing between labels
    
    // Position labels in empty spaces
    let revenueY = validateNumber(topEmptySpace, 100); // Top area for revenue
    let costsY = validateNumber(middleEmptySpace, 200); // Middle area for costs
    let fixedY = validateNumber(bottomEmptySpace, 300); // Bottom area but above fixed costs line
    
    // Check and resolve collisions
    const labels = [
      { name: 'revenue', y: revenueY, priority: 1, x: xScale(quarterIndex) },
      { name: 'costs', y: costsY, priority: 2, x: xScale(midIndex) },
      { name: 'fixed', y: fixedY, priority: 3, x: xScale(quarterIndex * 3) }
    ];
    
    // Sort by Y position to check overlaps
    labels.sort((a, b) => a.y - b.y);
    
    // Resolve overlaps by pushing lower priority labels away
    for (let i = 0; i < labels.length - 1; i++) {
      const current = labels[i];
      const next = labels[i + 1];
      
      // Only check for overlap if labels are on similar X positions (within 150px)
      if (Math.abs(next.x - current.x) < 150 && Math.abs(next.y - current.y) < minSafeDistance) {
        // Push the lower priority label away
        if (current.priority > next.priority) {
          current.y = next.y - minSafeDistance;
        } else {
          next.y = current.y + minSafeDistance;
        }
      }
    }
    
    // Ensure labels stay within chart bounds and avoid line intersections
    const topBound = padding.top + 30;
    const bottomBound = chartHeight - padding.bottom - 40;
    
    labels.forEach(label => {
      if (label.y < topBound) label.y = topBound;
      if (label.y > bottomBound) label.y = bottomBound;
      
      // Additional check: make sure labels are in truly empty spaces
      // Push labels away from any line that might be close
      const labelIndex = Math.round((label.x - padding.left) / (chartWidth - padding.left - padding.right) * (chartData.xPoints.length - 1));
      const revenueAtX = yScale(chartData.revenue[labelIndex] || 0);
      const costsAtX = yScale(chartData.totalCosts[labelIndex] || 0);
      const fixedAtX = yScale(chartData.fixedCosts[labelIndex] || 0);
      
      // Ensure 50px buffer from any line
      const lineBuffer = 50;
      if (Math.abs(label.y - revenueAtX) < lineBuffer) {
        label.y = revenueAtX > label.y ? revenueAtX - lineBuffer : revenueAtX + lineBuffer;
      }
      if (Math.abs(label.y - costsAtX) < lineBuffer) {
        label.y = costsAtX > label.y ? costsAtX - lineBuffer : costsAtX + lineBuffer;
      }
      if (Math.abs(label.y - fixedAtX) < lineBuffer) {
        label.y = fixedAtX > label.y ? fixedAtX - lineBuffer : fixedAtX + lineBuffer;
      }
    });
    
    // Find updated positions from sorted array with null checks
    const revenueLabel = labels.find(l => l.name === 'revenue');
    const costsLabel = labels.find(l => l.name === 'costs');
    const fixedLabel = labels.find(l => l.name === 'fixed');
    
    return {
      revenue: {
        x: xScale(quarterIndex), // Left quarter position in empty space
        y: validateNumber(revenueLabel?.y || revenueY, revenueY)
      },
      costs: {
        x: xScale(midIndex), // Middle position in empty space
        y: validateNumber(costsLabel?.y || costsY, costsY)
      },
      fixed: {
        x: xScale(quarterIndex * 3), // Right quarter position in empty space
        y: validateNumber(fixedLabel?.y || fixedY, fixedY)
      }
    };
  }, [chartData, yScale, xScale, chartHeight, chartWidth, padding, validateNumber]);

  const smartPositions = calculateSmartLabelPositions();

  // Format currency with dynamic formatting based on value size
  const formatCurrency = (value: number): string => {
    const validValue = validateNumber(value, 0);
    if (validValue >= 1000000) {
      return `$${(validValue / 1000000).toFixed(1)}M`;
    } else if (validValue >= 1000) {
      return `$${(validValue / 1000).toFixed(0)}K`;
    } else {
      return `$${validValue.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
    }
  };

  // Generate path for a line with validation
  const generateLinePath = (data: number[]): string => {
    return data
      .map((value: number, i: number) => {
        const validX = validateNumber(xScale(i), padding.left);
        const validY = validateNumber(yScale(value), chartHeight - padding.bottom);
        return `${i === 0 ? "M" : "L"} ${validX} ${validY}`;
      })
      .join(" ");
  };

  // Generate shaded area path for profit margin with validation
  const generateProfitAreaPath = (): string => {
    // If hovering, use the hovered point instead of the default highlight point
    const highlightX = validateNumber(
      hoveredPoint ? hoveredPoint.x : chartData.revenueHighlight.x,
      chartData.revenueHighlight.x
    );

    // Helper function to interpolate values for fractional indices
    const interpolateValue = (arr: number[], index: number): number => {
      const validIndex = validateNumber(index, 0);
      if (validIndex <= 0) return validateNumber(arr[0], 0);
      if (validIndex >= arr.length - 1) return validateNumber(arr[arr.length - 1], 0);
      
      const lowerIndex = Math.floor(validIndex);
      const upperIndex = Math.ceil(validIndex);
      const fraction = validIndex - lowerIndex;
      
      if (lowerIndex === upperIndex) return validateNumber(arr[lowerIndex], 0);
      
      const lowerValue = validateNumber(arr[lowerIndex], 0);
      const upperValue = validateNumber(arr[upperIndex], 0);
      
      return validateNumber(lowerValue + (upperValue - lowerValue) * fraction, 0);
    };

    const breakEvenX = validateNumber(chartData.breakEvenPoint.x, 10);

    // For businesses that haven't reached breakeven yet (operating at a loss)
    if (!chartData.hasReachedBreakeven || highlightX < breakEvenX) {
      // For points before the breakeven point, show the red loss area
      // Always shade between current point and breakeven to show distance to profitability
      
      // Use actual revenue point for default view
      const currentX = highlightX;
      
      // Get coordinates using interpolated data for exact positioning
      const startX = validateNumber(xScale(currentX), padding.left);
      const startRevenueY = validateNumber(yScale(interpolateValue(chartData.revenue, currentX)), 0);
      const startCostsY = validateNumber(yScale(interpolateValue(chartData.totalCosts, currentX)), 0);

      const endX = validateNumber(xScale(breakEvenX), padding.left);
      const endRevenueY = validateNumber(yScale(interpolateValue(chartData.revenue, breakEvenX)), 0);
      const endCostsY = validateNumber(yScale(interpolateValue(chartData.totalCosts, breakEvenX)), 0);

      // Create a polygon that shows the area between current point and breakeven
      return `
        M ${startX} ${startRevenueY}
        L ${endX} ${endRevenueY}
        L ${endX} ${endCostsY}
        L ${startX} ${startCostsY}
        Z
      `;
    }

    // Past breakeven point (positive profit)
    // For businesses that have reached breakeven, shade from breakeven to current point
    const startX = validateNumber(xScale(breakEvenX), padding.left);
    const startRevenueY = validateNumber(yScale(interpolateValue(chartData.revenue, breakEvenX)), 0);
    const startCostsY = validateNumber(yScale(interpolateValue(chartData.totalCosts, breakEvenX)), 0);

    // End at current revenue point or hovered point using interpolated data
    const endX = validateNumber(xScale(highlightX), padding.left);
    const endRevenueY = validateNumber(yScale(interpolateValue(chartData.revenue, highlightX)), 0);
    const endCostsY = validateNumber(yScale(interpolateValue(chartData.totalCosts, highlightX)), 0);

    // Create a path that forms a polygon between these points using actual coordinates
    return `
      M ${startX} ${startRevenueY}
      L ${endX} ${endRevenueY}
      L ${endX} ${endCostsY}
      L ${startX} ${startCostsY}
      Z
    `;
  };

  // Handle hover on data points
  const handlePointHover = (index: number): void => {
    // Skip handling if we're hovering the breakeven point (will be handled separately)
    if (index === Math.round(chartData.breakEvenPoint.x)) {
      return;
    }
    
    // Get actual values at this point
    const revenueY = chartData.revenue[index];
    const costsY = chartData.totalCosts[index];
    const variableCostsY = chartData.variableCosts[index];
    
    // Calculate profit based on real data relationships
    let profit = revenueY - costsY;
    
    // If we're at the current revenue point, use actual gross profit from backend
    if (calculatedMetrics && Math.abs(revenueY - calculatedMetrics.revenue) < (calculatedMetrics.revenue * 0.05)) {
      profit = chartData.actualGrossProfit;
      console.log("🎯 Using ACTUAL Gross Profit from backend:", profit);
    } else {
      // For other points, calculate based on real ratios from your data
      const grossProfitAtPoint = revenueY - variableCostsY - chartData.fixedCosts[0]; // More accurate gross profit calculation
      profit = grossProfitAtPoint;
      console.log("📊 Calculated gross profit for point:", profit);
    }

    // Check if we're in the negative area (before breakeven point)
    const isInNegativeArea = index < chartData.breakEvenPoint.x;
    
    // Set shading color based on whether we're in profit or loss area
    if (isInNegativeArea) {
      // Use consistent red for negative areas
      setShadingColor("rgba(248, 113, 113, 0.5)"); // Increased opacity from 0.3 to 0.5
    } else {
      // Use consistent green for positive areas
      setShadingColor("rgba(132, 204, 22, 0.5)"); // Increased opacity from 0.3 to 0.5
    }

    // Update the hovered point state with real data
    const point = {
      x: index,
      revenueY,
      costsY,
      profit, // This now reflects your real gross profit data
    };
    
    setHoveredPoint(point);
    
    // Notify parent component with real data
    if (onHoveredPointChange) {
      onHoveredPointChange(point);
    }
  };

  // Handle hover on breakeven point specifically
  const handleBreakevenHover = () => {
    setIsBreakevenHovered(true);
    
    // Calculate the actual values at the breakeven point
    const breakEvenX = chartData.breakEvenPoint.x;
    const breakEvenRevenue = chartData.breakEvenPoint.y;
    
    // At breakeven, revenue equals costs, and profit is zero
    const point = {
      x: breakEvenX,
      revenueY: breakEvenRevenue,
      costsY: breakEvenRevenue,
      profit: 0,
    };
    
    // Set this as the hovered point so the parent component can use it
    setHoveredPoint(point);
    
    // Notify parent component
    if (onHoveredPointChange) {
      onHoveredPointChange(point);
    }
  };
  
  // Handle mouse leave for breakeven point
  const handleBreakevenLeave = () => {
    setIsBreakevenHovered(false);
    handlePointLeave();
  };

  // Reset hover state
  const handlePointLeave = (): void => {
    setHoveredPoint(null);
    
    // Check if the default highlight point is in negative area
    const highlightX = chartData.revenueHighlight.x;
    const isInNegativeArea = highlightX < chartData.breakEvenPoint.x;
    
    if (isInNegativeArea) {
      // Use consistent red for negative areas
      setShadingColor("rgba(248, 113, 113, 0.5)"); // Increased opacity from 0.3 to 0.5
    } else {
      // Use consistent green for positive areas
      setShadingColor("rgba(132, 204, 22, 0.5)"); // Increased opacity from 0.3 to 0.5
    }
    
    // Notify parent component
    if (onHoveredPointChange) {
      onHoveredPointChange(null);
    }
  };

  // Reset animation when component mounts or data changes
  useEffect(() => {
    setIsAnimating(true);
    console.log("📊 Chart animation reset - new data loaded");
  }, [calculatedMetrics]);

  // Handle mouse move over the chart area
  const handleMouseMove = (event: React.MouseEvent<SVGSVGElement>) => {
    if (!chartRef.current) return;

    const svgRect = chartRef.current.getBoundingClientRect();
    const x = event.clientX - svgRect.left;
    const y = event.clientY - svgRect.top;

    // Only track mouse if it's in the chart area
    if (
      x >= padding.left &&
      x <= chartWidth - padding.right &&
      y >= padding.top &&
      y <= chartHeight - padding.bottom
    ) {
      setMousePosition({ x, y });

      // Find the closest x coordinate in our data points
      const xValue = Math.round(
        ((x - padding.left) / (chartWidth - padding.left - padding.right)) *
          (chartData.xPoints.length - 1)
      );

      // If it's a valid point, handle it (now allowing points before breakeven)
      if (xValue >= 0 && xValue < chartData.xPoints.length) {
        handlePointHover(xValue);
      }
    } else {
      setMousePosition(null);
      handlePointLeave();
    }
  };

  const handleMouseLeave = () => {
    setMousePosition(null);
    handlePointLeave();
  };

  // Update X-axis labels to show relative to breakeven
  const getXAxisLabel = (index: number): string => {
    const breakEvenIndex = chartData.breakEvenPoint.x;
    const difference = index - breakEvenIndex;
    
    if (index === breakEvenIndex) {
      return "BE"; // Mark breakeven point
    } else if (difference < 0) {
      return `BE${difference}`; // Before breakeven (e.g., BE-4)
    } else {
      return `BE+${difference}`; // After breakeven (e.g., BE+4)
    }
  };

  // Toggle help tooltip visibility
  const toggleHelpTooltip = () => {
    setShowHelpTooltip(!showHelpTooltip);
  };

  return (
    <div className="rounded-md bg-white p-4">
      {/* Data source indicator with help button */}
      <div className="mb-2 text-xs text-muted-foreground flex items-center">
        <span>{calculatedMetrics ? "📊 Chart data from your financial records" : "📊 Demo data (no financial data available)"}</span>
        <div className="relative ml-2">
          <div 
            className="inline-flex justify-center items-center w-5 h-5 rounded-full bg-white border border-indigo-500 cursor-pointer"
            onClick={toggleHelpTooltip}
          >
            <span className="text-xs font-bold text-indigo-500">?</span>
          </div>
          
          {/* Help tooltip - positioned below the button */}
          {showHelpTooltip && (
            <div className="absolute z-10 top-6 left-0 bg-white p-3 rounded-md shadow-lg border border-border w-[280px]">
              <div className="flex justify-between items-start mb-2">
                <span className="font-bold text-sm text-foreground">How This Chart Works</span>
                <button 
                  onClick={toggleHelpTooltip}
                  className="text-muted-foreground hover:text-foreground"
                >
                  ×
                </button>
              </div>
              <ul className="text-xs text-muted-foreground space-y-1.5">
                <li>• Green Line: Revenue (starts at 0)</li>
                <li>• Red Line: Total Costs (Fixed + Variable)</li>
                <li>• Black Line: Your Fixed Costs</li>
                <li>• Variable Costs = Revenue × Cost Ratio</li>
                <li>• Breakeven = Fixed Costs ÷ (1 - Cost Ratio)</li>
                <li>• Hover anywhere to see exact numbers</li>
              </ul>
            </div>
          )}
        </div>
      </div>
      
      <div className="relative h-[500px] w-full">
        {/* Chart grid */}
        <svg
          width="100%"
          height="100%"
          ref={chartRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        >
          {/* Grid lines */}
          {Array.from({ length: 6 }).map((_, i) => (
            <line
              key={`horizontal-${i}`}
              x1={padding.left}
              y1={yScale(i * (Math.max(...chartData.revenue, ...chartData.totalCosts) / 5))}
              x2={chartWidth - padding.right}
              y2={yScale(i * (Math.max(...chartData.revenue, ...chartData.totalCosts) / 5))}
              stroke="#e5e7eb"
              strokeWidth="1"
            />
          ))}
          {Array.from({ length: 7 }).map((_, i) => (
            <line
              key={`vertical-${i}`}
              x1={xScale(i * 4)}
              y1={padding.top}
              x2={xScale(i * 4)}
              y2={chartHeight - padding.bottom}
              stroke="#e5e7eb"
              strokeWidth="1"
            />
          ))}

          {/* Y-axis labels */}
          {Array.from({ length: 6 }).map((_, i) => (
            <text
              key={`y-label-${i}`}
              x={padding.left - 15}
              y={yScale(i * (Math.max(...chartData.revenue, ...chartData.totalCosts) / 5))}
              textAnchor="end"
              alignmentBaseline="middle"
              fontSize="11"
              fill="#6b7280"
              fontFamily="system-ui, -apple-system, sans-serif"
            >
              {formatCurrency(i * (Math.max(...chartData.revenue, ...chartData.totalCosts) / 5))}
            </text>
          ))}

          {/* X-axis labels - updated to show relative to breakeven */}
          {Array.from({ length: 7 }).map((_, i) => (
            <text
              key={`x-label-${i}`}
              x={xScale(i * 4)}
              y={chartHeight - padding.bottom + 20}
              textAnchor="middle"
              alignmentBaseline="middle"
              fontSize="10"
              fill="#6b7280"
              fontFamily="system-ui, -apple-system, sans-serif"
            >
              {getXAxisLabel(i * 4)}
            </text>
          ))}

          {/* Y-axis title */}
          <text
            x={20}
            y={chartHeight / 2}
            textAnchor="middle"
            alignmentBaseline="middle"
            fontSize="11"
            fill="#6b7280"
            fontFamily="system-ui, -apple-system, sans-serif"
            transform={`rotate(-90, 20, ${chartHeight / 2})`}
          >
            Revenue / Costs ($)
          </text>

          {/* X-axis title */}
          <text
            x={chartWidth / 2}
            y={chartHeight - 15}
            textAnchor="middle"
            alignmentBaseline="middle"
            fontSize="11"
            fill="#6b7280"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            Revenue Scale (Relative to Breakeven)
          </text>

          {/* Vertical line following mouse position */}
          {mousePosition && (
            <line
              x1={mousePosition.x}
              y1={padding.top}
              x2={mousePosition.x}
              y2={chartHeight - padding.bottom}
              stroke="#9ca3af"
              strokeWidth="1"
              strokeDasharray="4,4"
            />
          )}

          {/* Smart labels positioned to avoid line intersections */}
          <g>
            {/* Legend background */}
            <rect
              x={padding.left + 20}
              y={padding.top + 20}
              width="140"
              height="90"
              rx="8"
              fill="white"
              stroke="#e5e7eb"
              strokeWidth="1"
              fillOpacity="0.95"
            />
            
            {/* Legend title */}
            <text
              x={padding.left + 30}
              y={padding.top + 40}
              fontSize="12"
              fontWeight="bold"
              fill="#374151"
            >
              Legend
            </text>

            {/* Revenue legend item */}
            <line
              x1={padding.left + 30}
              y1={padding.top + 55}
              x2={padding.left + 50}
              y2={padding.top + 55}
              stroke="#84cc16"
              strokeWidth="3"
            />
            <circle
              cx={padding.left + 40}
              cy={padding.top + 55}
              r="3"
              fill="#84cc16"
            />
            <text
              x={padding.left + 60}
              y={padding.top + 55}
              fontSize="11"
              fill="#374151"
              alignmentBaseline="middle"
            >
              Revenue
            </text>

            {/* Variable costs legend item */}
            <line
              x1={padding.left + 30}
              y1={padding.top + 75}
              x2={padding.left + 50}
              y2={padding.top + 75}
              stroke="#ef4444"
              strokeWidth="3"
            />
            <circle
              cx={padding.left + 40}
              cy={padding.top + 75}
              r="3"
              fill="#ef4444"
            />
            <text
              x={padding.left + 60}
              y={padding.top + 75}
              fontSize="11"
              fill="#374151"
              alignmentBaseline="middle"
            >
              Variable Costs
            </text>

            {/* Fixed costs legend item */}
            <line
              x1={padding.left + 30}
              y1={padding.top + 95}
              x2={padding.left + 50}
              y2={padding.top + 95}
              stroke="#1f2937"
              strokeWidth="3"
            />
            <circle
              cx={padding.left + 40}
              cy={padding.top + 95}
              r="3"
              fill="#1f2937"
            />
            <text
              x={padding.left + 60}
              y={padding.top + 95}
              fontSize="11"
              fill="#374151"
              alignmentBaseline="middle"
            >
              Fixed Costs
            </text>
          </g>

          {/* Profit margin area (dynamic color) */}
          <path
            d={generateProfitAreaPath()}
            fill={shadingColor}
            opacity={isAnimating ? 1 : 0}
          />

          {/* Fixed costs line (black) */}
          <motion.path
            d={generateLinePath(chartData.fixedCosts)}
            fill="none"
            stroke="#1f2937"
            strokeWidth="2"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: isAnimating ? 1 : 0 }}
            transition={{ duration: 1.5, ease: "easeInOut" }}
          />

          {/* Fixed costs dots */}
          {chartData.fixedCosts.map((value, i) => (
            <motion.circle
              key={`fixed-dot-${i}`}
              cx={xScale(i)}
              cy={yScale(value)}
              r="3"
              fill="#1f2937"
              initial={{ opacity: 0 }}
              animate={{ opacity: isAnimating ? 1 : 0 }}
              transition={{ duration: 0.2, delay: 1.5 + i * 0.05 }}
            />
          ))}

          {/* Variable/Total costs line (red) */}
          <motion.path
            d={generateLinePath(chartData.totalCosts)}
            fill="none"
            stroke="#ef4444"
            strokeWidth="2"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: isAnimating ? 1 : 0 }}
            transition={{ duration: 1.5, ease: "easeInOut", delay: 0.3 }}
          />

          {/* Variable/Total costs dots with larger hit areas */}
          {chartData.totalCosts.map((value, i) => (
            <g key={`variable-dot-group-${i}`}>
              {/* Invisible larger hit area for better hover detection */}
              <circle
                cx={xScale(i)}
                cy={yScale(value)}
                r="15"
                fill="transparent"
                onMouseEnter={() => handlePointHover(i)}
                onMouseLeave={handlePointLeave}
                style={{ cursor: "pointer" }}
              />
              <motion.circle
                key={`variable-dot-${i}`}
                cx={xScale(i)}
                cy={yScale(value)}
                r="3"
                fill="#ef4444"
                initial={{ opacity: 0 }}
                animate={{ opacity: isAnimating ? 1 : 0 }}
                transition={{ duration: 0.2, delay: 1.8 + i * 0.05 }}
                onMouseEnter={() => handlePointHover(i)}
                onMouseLeave={handlePointLeave}
                style={{ cursor: "pointer" }}
              />
            </g>
          ))}

          {/* Revenue line (green) */}
          <motion.path
            d={generateLinePath(chartData.revenue)}
            fill="none"
            stroke="#84cc16"
            strokeWidth="2"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: isAnimating ? 1 : 0 }}
            transition={{ duration: 1.5, ease: "easeInOut", delay: 0.6 }}
          />

          {/* Revenue dots with larger hit areas */}
          {chartData.revenue.map((value, i) => (
            <g key={`revenue-dot-group-${i}`}>
              {/* Invisible larger hit area for better hover detection */}
              <circle
                cx={xScale(i)}
                cy={yScale(value)}
                r="15"
                fill="transparent"
                onMouseEnter={() => handlePointHover(i)}
                onMouseLeave={handlePointLeave}
                style={{ cursor: "pointer" }}
              />
              <motion.circle
                key={`revenue-dot-${i}`}
                cx={xScale(i)}
                cy={yScale(value)}
                r="3"
                fill="#84cc16"
                initial={{ opacity: 0 }}
                animate={{ opacity: isAnimating ? 1 : 0 }}
                transition={{ duration: 0.2, delay: 2.1 + i * 0.05 }}
                onMouseEnter={() => handlePointHover(i)}
                onMouseLeave={handlePointLeave}
                style={{ cursor: "pointer" }}
              />
            </g>
          ))}

          {/* Highlight current points that intersect with the line */}
          {mousePosition && hoveredPoint && (
            <>
              {/* Revenue point highlight */}
              <circle
                cx={xScale(hoveredPoint.x)}
                cy={yScale(hoveredPoint.revenueY)}
                r="6"
                fill="#84cc16"
                stroke="white"
                strokeWidth="2"
              />

              {/* Total costs point highlight */}
              <circle
                cx={xScale(hoveredPoint.x)}
                cy={yScale(hoveredPoint.costsY)}
                r="6"
                fill="#ef4444"
                stroke="white"
                strokeWidth="2"
              />

              {/* Fixed costs point highlight */}
              {chartData.fixedCosts[hoveredPoint.x] && (
                <circle
                  cx={xScale(hoveredPoint.x)}
                  cy={yScale(chartData.fixedCosts[hoveredPoint.x])}
                  r="6"
                  fill="#1f2937"
                  stroke="white"
                  strokeWidth="2"
                />
              )}
            </>
          )}

          {/* Breakeven Point Circular Highlighter with hover/click interaction */}
          <g>
            {/* Interactive breakeven point circle */}
            <circle
              cx={xScale(chartData.breakEvenPoint.x)}
              cy={yScale(chartData.breakEvenPoint.y)}
              r={isBreakevenHovered ? 10 : 8} // Grow slightly when hovered
              fill="#6366f1"
              stroke="white"
              strokeWidth="2"
              style={{ cursor: "pointer", transition: "r 0.2s ease" }}
              onMouseEnter={handleBreakevenHover}
              onMouseLeave={handleBreakevenLeave}
            />
            
            {/* Tooltip for breakeven point - only show when hovered */}
            {isBreakevenHovered && (
              <g style={{ pointerEvents: "none" }}>
                <filter
                  id="breakeven-shadow"
                  x="-20%"
                  y="-20%"
                  width="140%"
                  height="140%"
                >
                  <feDropShadow
                    dx="0"
                    dy="0"
                    stdDeviation="2"
                    floodOpacity="0.3"
                  />
                </filter>
                <rect
                  x={xScale(chartData.breakEvenPoint.x) + 15}
                  y={yScale(chartData.breakEvenPoint.y) - 70}
                  width="200"
                  height="100"
                  rx="5"
                  fill="white"
                  stroke="#e5e7eb"
                  strokeWidth="1.5"
                  opacity="1"
                  filter="url(#breakeven-shadow)"
                />
                <text
                  x={xScale(chartData.breakEvenPoint.x) + 25}
                  y={yScale(chartData.breakEvenPoint.y) - 45}
                  fontSize="14"
                  fill="#84cc16"
                  fontWeight="bold"
                >
                  Revenue: {formatCurrency(chartData.breakEvenPoint.y)}
                </text>
                <text
                  x={xScale(chartData.breakEvenPoint.x) + 25}
                  y={yScale(chartData.breakEvenPoint.y) - 20}
                  fontSize="14"
                  fill="#ef4444"
                  fontWeight="bold"
                >
                  Costs: {formatCurrency(chartData.breakEvenPoint.y)}
                </text>
                <text
                  x={xScale(chartData.breakEvenPoint.x) + 25}
                  y={yScale(chartData.breakEvenPoint.y) + 5}
                  fontSize="14"
                  fill="#6366f1"
                  fontWeight="bold"
                >
                  Gross Profit: $0
                </text>
                <text
                  x={xScale(chartData.breakEvenPoint.x) + 25}
                  y={yScale(chartData.breakEvenPoint.y) + 30}
                  fontSize="12"
                  fill="#6b7280"
                >
                  Revenue = Total Costs
                </text>
              </g>
            )}
          </g>

          {/* Tooltip for hovered point - drawn LAST so it appears on top of EVERYTHING */}
          {hoveredPoint && !isBreakevenHovered && (
            <g style={{ pointerEvents: "none" }}>
              <filter
                id="hover-shadow"
                x="-20%"
                y="-20%"
                width="140%"
                height="140%"
              >
                <feDropShadow
                  dx="0"
                  dy="0"
                  stdDeviation="2"
                  floodOpacity="0.3"
                />
              </filter>
              <rect
                x={
                  hoveredPoint.revenueY - hoveredPoint.costsY < 0
                    ? xScale(hoveredPoint.x) - 160 // Position to the left when negative
                    : xScale(hoveredPoint.x) + 10
                } // Position to the right when positive
                y={
                  // Dynamic positioning to ensure tooltip is always visible
                  // If we're near the top of the chart, position below the point instead
                  yScale(
                    Math.max(hoveredPoint.revenueY, hoveredPoint.costsY)
                  ) < 100
                    ? yScale(
                        Math.min(
                          hoveredPoint.revenueY,
                          hoveredPoint.costsY
                        )
                      ) + 10
                    : yScale(
                        Math.max(
                          hoveredPoint.revenueY,
                          hoveredPoint.costsY
                        )
                      ) - 80
                }
                width="150"
                height="75"
                rx="5"
                fill="white"
                stroke="#e5e7eb"
                strokeWidth="1.5"
                opacity="1"
                filter="url(#hover-shadow)"
              />
              <text
                x={
                  hoveredPoint.revenueY - hoveredPoint.costsY < 0
                    ? xScale(hoveredPoint.x) - 145 // Position to the left when negative
                    : xScale(hoveredPoint.x) + 15
                } // Position to the right when positive
                y={
                  // Match the rect positioning
                  yScale(
                    Math.max(hoveredPoint.revenueY, hoveredPoint.costsY)
                  ) < 100
                    ? yScale(
                        Math.min(
                          hoveredPoint.revenueY,
                          hoveredPoint.costsY
                        )
                      ) + 30
                    : yScale(
                        Math.max(
                          hoveredPoint.revenueY,
                          hoveredPoint.costsY
                        )
                      ) - 60
                }
                fontSize="12"
                fill="#84cc16"
                fontWeight="bold"
                dominantBaseline="middle"
              >
                Revenue: {formatCurrency(hoveredPoint.revenueY)}
              </text>
              <text
                x={
                  hoveredPoint.revenueY - hoveredPoint.costsY < 0
                    ? xScale(hoveredPoint.x) - 145 // Position to the left when negative
                    : xScale(hoveredPoint.x) + 15
                } // Position to the right when positive
                y={
                  // Match the rect positioning
                  yScale(
                    Math.max(hoveredPoint.revenueY, hoveredPoint.costsY)
                  ) < 100
                    ? yScale(
                        Math.min(
                          hoveredPoint.revenueY,
                          hoveredPoint.costsY
                        )
                      ) + 50
                    : yScale(
                        Math.max(
                          hoveredPoint.revenueY,
                          hoveredPoint.costsY
                        )
                      ) - 40
                }
                fontSize="12"
                fill="#ef4444"
                fontWeight="bold"
                dominantBaseline="middle"
              >
                Costs: {formatCurrency(hoveredPoint.costsY)}
              </text>
              <text
                x={
                  hoveredPoint.revenueY - hoveredPoint.costsY < 0
                    ? xScale(hoveredPoint.x) - 145 // Position to the left when negative
                    : xScale(hoveredPoint.x) + 15
                } // Position to the right when positive
                y={
                  // Match the rect positioning
                  yScale(
                    Math.max(hoveredPoint.revenueY, hoveredPoint.costsY)
                  ) < 100
                    ? yScale(
                        Math.min(
                          hoveredPoint.revenueY,
                          hoveredPoint.costsY
                        )
                      ) + 70
                    : yScale(
                        Math.max(
                          hoveredPoint.revenueY,
                          hoveredPoint.costsY
                        )
                      ) - 20
                }
                fontSize="13"
                fill={
                  (hoveredPoint.profit || 0) < 0
                    ? "#ef4444"
                    : "#6366f1"
                }
                fontWeight="bold"
                dominantBaseline="middle"
              >
                {(hoveredPoint.profit || 0) < 0
                  ? `Loss: ${formatCurrency(Math.abs(hoveredPoint.profit || 0))}`
                  : `Gross Profit: ${formatCurrency(hoveredPoint.profit || 0)}`}
              </text>
            </g>
          )}
        </svg>
      </div>
      
      {/* Legend positioned below the chart */}
      <div className="mt-4 flex justify-center items-center space-x-6">
        <div className="flex items-center">
          <div className="w-4 h-0.5 bg-green-50 dark:bg-green-900/200 mr-2"></div>
          <span className="text-sm font-medium text-foreground">Revenue</span>
        </div>
        <div className="flex items-center">
          <div className="w-4 h-0.5 bg-red-50 dark:bg-red-900/200 mr-2"></div>
          <span className="text-sm font-medium text-foreground">Variable Costs</span>
        </div>
        <div className="flex items-center">
          <div className="w-4 h-0.5 bg-gray-800 mr-2"></div>
          <span className="text-sm font-medium text-foreground">Fixed Costs</span>
        </div>
        <div className="flex items-center">
          <div className="h-3 w-3 rounded-full bg-indigo-500 mr-2"></div>
          <span className="text-sm font-medium text-foreground">Breakeven</span>
        </div>
      </div>
    </div>
  );
} 