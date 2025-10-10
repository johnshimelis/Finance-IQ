"use client";

import React, { useState, useCallback, useMemo, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Block } from "@/app/components/blocks/types/blocks";
import { Button } from "@/components/ui/button";
import { Trash2, GripVertical, X, BarChart3 } from "lucide-react";
import { cn } from "@/lib/utils";
import EditableContent from "@/app/components/blocks/EditableContent";
import { useFinanceData } from "@/app/finance-report/contexts/FinanceDataContext";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createPortal } from "react-dom";
import { Permissions } from '@/app/components/blocks/types/permissions'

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

interface ProfitabilityGraphBlock {
  id: string;
  type: "profitabilityGraph";
  position: number;
  title: string;
  description: string;
  h: number;
  showLegend?: boolean;
  showGrid?: boolean;
  lineThickness?: number;
  colorScheme?: string;
}

interface ProfitabilityGraphBlockComponentProps {
  // Mode selection
  mode?: 'block' | 'standalone';

  // Block-specific props (optional in standalone mode)
  permissions?: Permissions | null;
  block?: ProfitabilityGraphBlock;
  onUpdate?: (block: ProfitabilityGraphBlock) => void;
  onDelete?: (blockId: string) => void;
  isSelected?: boolean;
  onSelect?: () => void;
  onDragStart?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
  isDragging?: boolean;
  selectedPeriod?: any;
  isInColumn?: boolean;
  loggedIn?: boolean;
  isEditSidebarOpen?: boolean;
  onEditSidebarChange?: (isOpen: boolean) => void;

  // Standalone-specific props
  calculatedMetrics?: ProfitabilityMetrics | null;
  onHoveredPointChange?: (point: HoveredPoint | null) => void;
  showAllMetrics?: boolean; // Show all 8 metrics in standalone mode (for dashboard)
}

export default function ProfitabilityGraphBlockComponent({
  mode = 'block',
  permissions,
  block,
  onUpdate,
  onDelete,
  isSelected = false,
  onSelect,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging = false,
  selectedPeriod,
  loggedIn = true,
  isInColumn = false,
  isEditSidebarOpen = false,
  onEditSidebarChange,
  calculatedMetrics,
  onHoveredPointChange,
  showAllMetrics = false,
}: ProfitabilityGraphBlockComponentProps) {
  const { financialData: contextFinancialData } = useFinanceData();
  const [isAnimating, setIsAnimating] = useState(true);
  const [hoveredPoint, setHoveredPoint] = useState<HoveredPoint | null>(null);
  const [shadingColor, setShadingColor] = useState("rgba(132, 204, 22, 0.1)");
  const [mousePosition, setMousePosition] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [isBreakevenHovered, setIsBreakevenHovered] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [localEditSidebarOpen, setLocalEditSidebarOpen] = useState(false);
  const [showHelpTooltip, setShowHelpTooltip] = useState(false);
  const [previewData, setPreviewData] = useState({
    title: mode === 'block' && block ? block.title : "Profitability Graph",
    description:
      mode === 'block' && block
        ? block.description
        : "Break-even analysis and profitability visualization",
    showLegend: mode === 'block' && block ? (block.showLegend ?? true) : true,
    showGrid: mode === 'block' && block ? (block.showGrid ?? true) : true,
    lineThickness: mode === 'block' && block ? (block.lineThickness ?? 2) : 2,
    colorScheme: mode === 'block' && block ? (block.colorScheme ?? "default") : "default",
  });

  // Store period data in local state to break dependency cycle
  const [currentPeriodData, setCurrentPeriodData] = useState<any[]>([]);

  const canEdit = permissions?.canEdit;

  // Color scheme helper function
  const getColorScheme = (scheme: string) => {
    switch (scheme) {
      case "blue":
        return {
          revenue: "#3b82f6",
          variableCosts: "#f59e0b",
          fixedCosts: "#6b7280",
          breakeven: "#8b5cf6",
          profitShading: "rgba(59, 130, 246, 0.5)",
          lossShading: "rgba(245, 158, 11, 0.5)",
        };
      case "monochrome":
        return {
          revenue: "#374151",
          variableCosts: "#6b7280",
          fixedCosts: "#9ca3af",
          breakeven: "#1f2937",
          profitShading: "rgba(55, 65, 81, 0.3)",
          lossShading: "rgba(107, 114, 128, 0.3)",
        };
      default: // "default"
        return {
          revenue: "#84cc16",
          variableCosts: "#ef4444",
          fixedCosts: "#1f2937",
          breakeven: "#6366f1",
          profitShading: "rgba(132, 204, 22, 0.5)",
          lossShading: "rgba(248, 113, 113, 0.5)",
        };
    }
  };

  const currentColors = getColorScheme(previewData.colorScheme);

  // Use external sidebar state if provided, otherwise use local state
  const editSidebarOpen = onEditSidebarChange
    ? isEditSidebarOpen
    : localEditSidebarOpen;
  const setEditSidebarOpen = onEditSidebarChange
    ? onEditSidebarChange
    : setLocalEditSidebarOpen;

  // Helper to get the current period key in the format stored in the data
  const getCurrentPeriodKey = (period: any): string => {
    if (!period) return "";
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
    let month: string;
    if (period.viewMode === "quarterly") {
      const quarterStartMonths = { 1: 0, 2: 3, 3: 6, 4: 9 };
      month =
        monthNames[quarterStartMonths[period.activeQuarter as 1 | 2 | 3 | 4]];
    } else {
      month = monthNames[parseInt(period.month) - 1];
    }
    return `${month}-${period.year}`;
  };

  // Update period data when period changes (only in block mode)
  useEffect(() => {
    if (mode === 'block' && selectedPeriod && contextFinancialData) {
      const periodKey = getCurrentPeriodKey(selectedPeriod);
      const data = contextFinancialData[periodKey] || [];
      setCurrentPeriodData(data);
    }
  }, [mode, selectedPeriod, contextFinancialData]);

  // Validation helper to ensure no NaN values
  const validateNumber = useCallback(
    (value: number, fallback: number = 0): number => {
      return isNaN(value) || !isFinite(value) ? fallback : value;
    },
    []
  );

  // Validate array of numbers
  const validateNumberArray = useCallback(
    (arr: number[], fallback: number = 0): number[] => {
      return arr.map((val) => validateNumber(val, fallback));
    },
    [validateNumber]
  );

  // Calculate profitability metrics from financial data
  const calculateProfitabilityMetrics = useCallback(
    (data: any[]): ProfitabilityMetrics | null => {
      if (!Array.isArray(data) || data.length === 0) return null;

      // Filter entries by type
      const revenueEntries = data.filter((entry) =>
        entry.account_type?.toLowerCase?.().includes("income")
      );

      const variableCostEntries = data.filter(
        (entry) =>
          (entry.account_type?.toLowerCase?.().includes("cogs") ||
            entry.account_type
              ?.toLowerCase?.()
              .includes("cost of goods sold")) &&
          (entry.statement?.toLowerCase() === "income statement" ||
            entry.statement === undefined ||
            (entry.statement &&
              entry.statement.toLowerCase() !== "balance sheet"))
      );

      const fixedCostEntries = data.filter((entry) =>
        entry.account_type?.toLowerCase?.().includes("expense")
      );

      // Calculate totals
      const revenue = revenueEntries.reduce((sum, entry) => {
        const balance = parseFloat(entry.balance);
        return sum + Math.abs(balance);
      }, 0);

      const variableCosts = variableCostEntries.reduce((sum, entry) => {
        const balance = parseFloat(entry.balance);
        return sum - Math.abs(balance);
      }, 0);

      const fixedCosts = fixedCostEntries.reduce((sum, entry) => {
        const balance = parseFloat(entry.balance);
        return sum - Math.abs(balance);
      }, 0);

      const totalCosts = variableCosts + fixedCosts;
      const grossProfit = revenue + variableCosts;
      const operatingProfit = revenue + totalCosts;
      const contributionMargin = revenue + variableCosts;

      // Calculate ratios
      const grossProfitMargin =
        revenue !== 0 ? (grossProfit / revenue) * 100 : 0;
      const operatingProfitMargin =
        revenue !== 0 ? (operatingProfit / revenue) * 100 : 0;
      const contributionMarginRatio =
        revenue !== 0 ? (contributionMargin / revenue) * 100 : 0;
      const variableCostsRatio = revenue !== 0 ? variableCosts / revenue : 0;

      return {
        revenue,
        variableCosts,
        fixedCosts,
        totalCosts,
        grossProfit,
        operatingProfit,
        grossProfitMargin,
        operatingProfitMargin,
        contributionMargin,
        contributionMarginRatio,
        variableCostsRatio,
      };
    },
    []
  );

  // Generate chart data based on calculated metrics or use fallback
  const generateChartData = useCallback(() => {
    // Use calculatedMetrics prop in standalone mode, or calculate from context in block mode
    const metricsToUse = mode === 'standalone'
      ? calculatedMetrics
      : (currentPeriodData.length > 0 ? calculateProfitabilityMetrics(currentPeriodData) : null);

    if (!metricsToUse) {
      // Fallback demo data when no real data is available
      const revenue = [
        0, 100000, 200000, 300000, 400000, 500000, 600000, 700000, 800000,
        900000, 1000000, 1088555, 1200000, 1300000, 1400000, 1483550, 1600000,
        1700000, 1800000, 1900000, 2000000, 2100000, 2200000, 2300000,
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

        if (
          (rev1 <= cost1 && rev2 >= cost2) ||
          (rev1 >= cost1 && rev2 <= cost2)
        ) {
          const slope1 = rev2 - rev1;
          const slope2 = cost2 - cost1;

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
          0, 54000, 108000, 162000, 216000, 270000, 324000, 378000, 432000,
          486000, 540000, 583555, 648000, 702000, 756000, 794995, 864000,
          918000, 972000, 1026000, 1080000, 1134000, 1188000, 1242000,
        ]),
        fixedCosts: validateNumberArray(Array(24).fill(505265)),
        totalCosts: validateNumberArray(totalCosts),
        breakEvenPoint,
        revenueHighlight: { x: 15, y: 1483550 },
        actualGrossProfit: 660931,
        operatingProfit: 183342,
        hasReachedBreakeven: true,
      };
    }

    // Use real calculated metrics
    const actualRevenue = validateNumber(metricsToUse.revenue, 100000);
    const actualVariableCosts = validateNumber(
      Math.abs(metricsToUse.variableCosts),
      50000
    );
    const actualFixedCosts = validateNumber(
      Math.abs(metricsToUse.fixedCosts),
      50000
    );
    const actualGrossProfit = validateNumber(metricsToUse.grossProfit, 0);
    const actualOperatingProfit = validateNumber(
      metricsToUse.operatingProfit,
      0
    );
    const actualTotalCosts = actualVariableCosts + actualFixedCosts;

    const variableCostRatio = validateNumber(
      Math.abs(metricsToUse.variableCostsRatio),
      0.5
    );

    if (actualRevenue <= 0) {
      return {
        xPoints: Array.from({ length: 24 }, (_, i) => i),
        revenue: validateNumberArray(
          Array.from({ length: 24 }, (_, i) => i * 10000)
        ),
        variableCosts: validateNumberArray(
          Array.from({ length: 24 }, (_, i) => i * 5000)
        ),
        fixedCosts: validateNumberArray(Array(24).fill(50000)),
        totalCosts: validateNumberArray(
          Array.from({ length: 24 }, (_, i) => i * 5000 + 50000)
        ),
        breakEvenPoint: { x: 10, y: 100000 },
        revenueHighlight: { x: 15, y: 150000 },
        actualGrossProfit: 0,
        operatingProfit: 0,
        hasReachedBreakeven: false,
      };
    }

    const contributionMarginRatio = validateNumber(
      metricsToUse.contributionMarginRatio / 100,
      0.4
    );
    const safeContributionMarginRatio = Math.max(contributionMarginRatio, 0.01);
    const breakEvenRevenue =
      Math.abs(actualFixedCosts) / safeContributionMarginRatio;

    const totalPoints = 24;
    const breakEvenPointIndex = 12;
    const revenueScale = breakEvenRevenue / breakEvenPointIndex;

    const xPoints = Array.from({ length: totalPoints }, (_, i) => i);
    const revenue = validateNumberArray(xPoints.map((i) => i * revenueScale));
    const variableCosts = validateNumberArray(
      revenue.map((rev) => rev * variableCostRatio)
    );
    const fixedCosts = validateNumberArray(
      Array(totalPoints).fill(actualFixedCosts)
    );
    const totalCosts = validateNumberArray(
      variableCosts.map((varCost) => varCost + actualFixedCosts)
    );

    const breakEvenPoint = {
      x: breakEvenPointIndex,
      y: breakEvenRevenue,
    };

    const actualRevenueIndex = Math.round(actualRevenue / revenueScale);
    const hasReachedBreakeven = actualOperatingProfit >= 0;

    return {
      xPoints,
      revenue,
      variableCosts,
      fixedCosts,
      totalCosts,
      breakEvenPoint,
      revenueHighlight: { x: actualRevenueIndex, y: actualRevenue },
      actualGrossProfit,
      operatingProfit: actualOperatingProfit,
      hasReachedBreakeven,
    };
  }, [
    mode,
    calculatedMetrics,
    currentPeriodData,
    calculateProfitabilityMetrics,
    validateNumber,
    validateNumberArray,
  ]);

  const chartData = useMemo(() => generateChartData(), [generateChartData]);

  // Set initial shading color based on chart data and color scheme
  useEffect(() => {
    if (chartData && chartData.revenueHighlight && chartData.breakEvenPoint) {
      const colors = getColorScheme(previewData.colorScheme);
      if (chartData.revenueHighlight.x < chartData.breakEvenPoint.x) {
        setShadingColor(colors.lossShading); // Loss color
      } else {
        setShadingColor(colors.profitShading); // Profit color
      }
    }
  }, [chartData, previewData.colorScheme]);

  // Chart dimensions and padding
  const chartWidth = 800;
  const chartHeight = 500;
  const padding = { top: 50, right: 50, bottom: 50, left: 80 };

  // Scale functions
  const xScale = (i: number): number => {
    return (
      padding.left +
      (i / (chartData.xPoints.length - 1)) *
        (chartWidth - padding.left - padding.right)
    );
  };

  const yScale = (value: number): number => {
    const maxValue = Math.max(...chartData.revenue, ...chartData.totalCosts);
    return (
      chartHeight -
      padding.bottom -
      (value / maxValue) * (chartHeight - padding.top - padding.bottom)
    );
  };

  const formatCurrency = (value: number): string => {
    if (typeof value !== "number" || isNaN(value)) return "$0";
    return `$${value.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
  };

  const generateLinePath = (data: number[]): string => {
    return data
      .map((value, i) => {
        const x = xScale(i);
        const y = yScale(value);
        return i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`;
      })
      .join(" ");
  };

  // Helper function to interpolate values for fractional indices
  const interpolateValue = (arr: number[], index: number): number => {
    if (index <= 0) return arr[0];
    if (index >= arr.length - 1) return arr[arr.length - 1];
    const lowerIndex = Math.floor(index);
    const upperIndex = Math.ceil(index);
    const fraction = index - lowerIndex;
    if (lowerIndex === upperIndex) return arr[lowerIndex];
    return arr[lowerIndex] + (arr[upperIndex] - arr[lowerIndex]) * fraction;
  };

  // Updated area shading logic to match original ProfitabilityChart
  const generateProfitAreaPath = (): string => {
    const highlightX = hoveredPoint
      ? hoveredPoint.x
      : chartData.revenueHighlight.x;
    const breakEvenX = chartData.breakEvenPoint.x;

    // If before breakeven, shade from current to breakeven (loss area)
    if (!chartData.hasReachedBreakeven || highlightX < breakEvenX) {
      const currentX = highlightX;
      const startX = xScale(currentX);
      const startRevenueY = yScale(
        interpolateValue(chartData.revenue, currentX)
      );
      const startCostsY = yScale(
        interpolateValue(chartData.totalCosts, currentX)
      );
      const endX = xScale(breakEvenX);
      const endRevenueY = yScale(
        interpolateValue(chartData.revenue, breakEvenX)
      );
      const endCostsY = yScale(
        interpolateValue(chartData.totalCosts, breakEvenX)
      );
      return `M ${startX} ${startRevenueY} L ${endX} ${endRevenueY} L ${endX} ${endCostsY} L ${startX} ${startCostsY} Z`;
    }
    // After breakeven, shade from breakeven to current (profit area)
    const startX = xScale(breakEvenX);
    const startRevenueY = yScale(
      interpolateValue(chartData.revenue, breakEvenX)
    );
    const startCostsY = yScale(
      interpolateValue(chartData.totalCosts, breakEvenX)
    );
    const endX = xScale(highlightX);
    const endRevenueY = yScale(interpolateValue(chartData.revenue, highlightX));
    const endCostsY = yScale(
      interpolateValue(chartData.totalCosts, highlightX)
    );
    return `M ${startX} ${startRevenueY} L ${endX} ${endRevenueY} L ${endX} ${endCostsY} L ${startX} ${startCostsY} Z`;
  };

  // Update shading color on hover to match original
  const handlePointHover = (index: number): void => {
    const revenueY = chartData.revenue[index];
    const costsY = chartData.totalCosts[index];
    const profit = revenueY - costsY;
    const point = { x: index, revenueY, costsY, profit };
    setHoveredPoint(point);
    onSelect?.();

    // Call hover callback in standalone mode
    if (mode === 'standalone' && onHoveredPointChange) {
      onHoveredPointChange(point);
    }

    // Set shading color based on before/after breakeven
    if (index < chartData.breakEvenPoint.x) {
      setShadingColor(currentColors.lossShading); // Loss color
    } else {
      setShadingColor(currentColors.profitShading); // Profit color
    }
  };

  const handleBreakevenHover = () => {
    setIsBreakevenHovered(true);
    setShadingColor(currentColors.profitShading); // Profit color for breakeven
  };

  const handleBreakevenLeave = () => {
    setIsBreakevenHovered(false);
    setShadingColor(currentColors.profitShading); // Reset to profit color
  };

  const handlePointLeave = (): void => {
    setHoveredPoint(null);

    // Call hover callback in standalone mode
    if (mode === 'standalone' && onHoveredPointChange) {
      onHoveredPointChange(null);
    }

    // Reset shading color based on default highlight point
    if (chartData.revenueHighlight.x < chartData.breakEvenPoint.x) {
      setShadingColor(currentColors.lossShading); // Loss color
    } else {
      setShadingColor(currentColors.profitShading); // Profit color
    }
  };

  const handleMouseMove = (event: React.MouseEvent<SVGElement>) => {
    // Get the SVG element's bounding box (not the rect's)
    const svg = event.currentTarget.ownerSVGElement || event.currentTarget as SVGSVGElement;
    const rect = svg.getBoundingClientRect();

    // Convert screen coordinates to viewBox coordinates
    const scaleX = chartWidth / rect.width;
    const scaleY = chartHeight / rect.height;
    const mouseX = (event.clientX - rect.left) * scaleX;
    const mouseY = (event.clientY - rect.top) * scaleY;

    const index = Math.round(
      (mouseX - padding.left) /
        ((chartWidth - padding.left - padding.right) /
          (chartData.xPoints.length - 1))
    );

    if (index >= 0 && index < chartData.xPoints.length) {
      const revenueY = chartData.revenue[index];
      const costsY = chartData.totalCosts[index];
      const profit = revenueY - costsY;

      setHoveredPoint({ x: index, revenueY, costsY, profit });
      setMousePosition({ x: mouseX, y: mouseY });
    }
  };

  const handleMouseLeave = () => {
    setHoveredPoint(null);
    setMousePosition(null);
  };

  const getXAxisLabel = (index: number): string => {
    const revenue = chartData.revenue[index];
    return formatCurrency(revenue);
  };


  const handleSaveEdit = () => {
    if (block && onUpdate) {
      onUpdate({
        ...block,
        title: previewData.title,
        description: previewData.description,
        showLegend: previewData.showLegend,
        showGrid: previewData.showGrid,
        lineThickness: previewData.lineThickness,
        colorScheme: previewData.colorScheme,
      });
    }
    setEditSidebarOpen(false);
  };

  const handleCancelEdit = () => {
    setPreviewData({
      title: block?.title || "Profitability Graph",
      description:
        block?.description ||
        "Break-even analysis and profitability visualization",
      showLegend: block?.showLegend ?? true,
      showGrid: block?.showGrid ?? true,
      lineThickness: block?.lineThickness ?? 2,
      colorScheme: block?.colorScheme ?? "default",
    });
    setEditSidebarOpen(false);
  };

  const updatePreviewData = (field: string, value: any) => {
    setPreviewData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (block && onDelete) {
      onDelete(block.id);
    }
  };

  const toggleHelpTooltip = () => {
    setShowHelpTooltip(!showHelpTooltip);
  };

  // Function to render sidebar outside of any wrapper elements (only in block mode)
  const renderSidebar = () => {
    if (mode !== 'block' || !editSidebarOpen) return null;

    return createPortal(
      <>
        {/* Backdrop overlay */}
        <div
          className="fixed inset-0 bg-black bg-opacity-25 z-40"
          onClick={handleCancelEdit}
        />

        {/* Right Sidebar - Full height of the page */}
        <div className="fixed top-0 right-0 h-full w-[400px] bg-card shadow-2xl z-50 flex flex-col border-l border-gray-100" onMouseDown={(e) => e.stopPropagation()}>
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h2 className="text-base font-semibold text-foreground">
              Chart Settings
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCancelEdit}
              className="h-8 w-8 p-0 text-muted-foreground hover:text-muted-foreground hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            <div className="p-6 space-y-8">
              {/* Chart Title */}
              <div className="space-y-3">
                <Label className="text-sm font-medium text-foreground">
                  Title
                </Label>
                <Input
                  value={previewData.title}
                  onChange={(e) => updatePreviewData("title", e.target.value)}
                  placeholder="Chart title"
                  className="h-9 text-sm border-border focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Description */}
              <div className="space-y-3">
                <Label className="text-sm font-medium text-foreground">
                  Description
                </Label>
                <Input
                  value={previewData.description}
                  onChange={(e) =>
                    updatePreviewData("description", e.target.value)
                  }
                  placeholder="Chart description"
                  className="h-9 text-sm border-border focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="h-px bg-secondary" />

              {/* Chart Options */}
              <div className="space-y-4">
                <Label className="text-sm font-medium text-foreground">
                  Display Options
                </Label>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Legend</span>
                    <button
                      onClick={() =>
                        updatePreviewData("showLegend", !previewData.showLegend)
                      }
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                        previewData.showLegend ? "bg-green-50 dark:bg-green-900/200" : "bg-gray-400"
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          previewData.showLegend
                            ? "translate-x-6"
                            : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Grid lines</span>
                    <button
                      onClick={() =>
                        updatePreviewData("showGrid", !previewData.showGrid)
                      }
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                        previewData.showGrid ? "bg-green-50 dark:bg-green-900/200" : "bg-gray-400"
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          previewData.showGrid
                            ? "translate-x-6"
                            : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground uppercase tracking-wide">
                      Line thickness
                    </Label>
                    <Select
                      value={previewData.lineThickness.toString()}
                      onValueChange={(value) =>
                        updatePreviewData("lineThickness", parseInt(value))
                      }
                    >
                      <SelectTrigger className="h-9 text-sm border-border bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                        <SelectValue placeholder="Select thickness" />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-border shadow-lg">
                        <SelectItem value="1">Thin (1px)</SelectItem>
                        <SelectItem value="2">Medium (2px)</SelectItem>
                        <SelectItem value="3">Thick (3px)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground uppercase tracking-wide">
                      Color scheme
                    </Label>
                    <Select
                      value={previewData.colorScheme}
                      onValueChange={(value) =>
                        updatePreviewData("colorScheme", value)
                      }
                    >
                      <SelectTrigger className="h-9 text-sm border-border bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                        <SelectValue placeholder="Select color scheme" />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-border shadow-lg">
                        <SelectItem value="default">
                          Default (Green/Red)
                        </SelectItem>
                        <SelectItem value="blue">Blue theme</SelectItem>
                        <SelectItem value="monochrome">Monochrome</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="border-t border-gray-100 p-6">
            <div className="flex space-x-3">
              <Button
                onClick={handleSaveEdit}
                className="flex-1 h-9 bg-green-600 hover:bg-green-700 text-white text-sm font-medium"
              >
                Apply
              </Button>
              <Button
                variant="outline"
                onClick={handleCancelEdit}
                className="flex-1 h-9 text-sm font-medium border-border text-foreground hover:bg-muted"
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      </>,
      document.body
    );
  };

  return (
    <>
      <div
        className={`group relative rounded-lg bg-white transition-all duration-200 ${
          isSelected
            ? "ring-2 ring-blue-500"
            : ""
        } ${isDragging ? "opacity-50" : ""}`}
        onClick={onSelect}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Header with controls - Only show in block mode */}
        {mode === 'block' && (
          <div className="flex items-center justify-between border-b border-gray-100">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center">
                <BarChart3 className="w-4 h-4 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <h3 className="text-sm font-medium text-foreground">
                  {previewData.title}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {previewData.description}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
            </div>
          </div>
        )}

        {/* Data source indicator with help button - Only in standalone mode */}
        {mode === 'standalone' && (
          <div className="m-4 mt-0 text-xs text-muted-foreground flex items-center">
            <span className="p-5 pl-0">
              {calculatedMetrics
                ? "📊 Chart data from your financial records"
                : "📊 Demo data (no financial data available)"}
            </span>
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
                    <span className="font-bold text-sm text-foreground">
                      How This Chart Works
                    </span>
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
        )}

        {/* Block content */}
        <div className={mode === 'standalone' ? 'p-4' : 'p-2'}>
          {/* Metrics summary card (matches original) */}
          <div className="rounded-md bg-white p-4 mb-4 ">
            <div className={`grid gap-4 ${mode === 'standalone' && !showAllMetrics ? 'grid-cols-2 md:grid-cols-3' : 'grid-cols-2 md:grid-cols-4'}`}>
              {/* Revenue */}
              <div className="flex flex-col items-start">
                <div className="flex items-center mb-1">
                  <div className="mr-2 h-3 w-3 rounded-full" style={{ backgroundColor: currentColors.revenue }}></div>
                  <span className="text-xs font-medium uppercase text-muted-foreground">
                    Revenue
                  </span>
                </div>
                <span className="text-lg font-semibold text-foreground">
                  {hoveredPoint
                    ? `$${hoveredPoint.revenueY.toLocaleString()}`
                    : `$${(chartData && chartData.revenue
                        ? chartData.revenue[chartData.revenue.length - 1]
                        : 0
                      ).toLocaleString()}`}
                </span>
              </div>
              {/* Total Costs */}
              <div className="flex flex-col items-start">
                <div className="flex items-center mb-1">
                  <div className="mr-2 h-3 w-3 rounded-full" style={{ backgroundColor: currentColors.variableCosts }}></div>
                  <span className="text-xs font-medium uppercase text-muted-foreground">
                    Total Costs
                  </span>
                </div>
                <span className="text-lg font-semibold text-foreground">
                  {hoveredPoint
                    ? `$${hoveredPoint.costsY.toLocaleString()}`
                    : `$${(chartData && chartData.totalCosts
                        ? chartData.totalCosts[chartData.totalCosts.length - 1]
                        : 0
                      ).toLocaleString()}`}
                </span>
              </div>

              {/* Gross Profit - Show in block mode or when showAllMetrics is true */}
              {(mode === 'block' || showAllMetrics) && (
                <div className="flex flex-col items-start">
                  <div className="flex items-center mb-1">
                    <div className="mr-2 h-3 w-3 rounded-full bg-indigo-500"></div>
                    <span className="text-xs font-medium uppercase text-muted-foreground">
                      Gross Profit
                    </span>
                  </div>
                  <span className="text-lg font-semibold text-foreground">
                    {hoveredPoint
                      ? `$${(
                          hoveredPoint.revenueY - hoveredPoint.costsY
                        ).toLocaleString()}`
                      : `$${(chartData && chartData.actualGrossProfit
                          ? chartData.actualGrossProfit
                          : 0
                        ).toLocaleString()}`}
                  </span>
                </div>
              )}

              {/* Operating Profit - Show in block mode or when showAllMetrics is true */}
              {(mode === 'block' || showAllMetrics) && (
                <div className="flex flex-col items-start">
                  <div className="flex items-center mb-1">
                    <div className="mr-2 h-3 w-3 rounded-full bg-yellow-50 dark:bg-yellow-900/200"></div>
                    <span className="text-xs font-medium uppercase text-muted-foreground">
                      Operating Profit
                    </span>
                  </div>
                  <span className="text-lg font-semibold text-foreground">
                    {chartData && chartData.operatingProfit !== undefined
                      ? `$${chartData.operatingProfit.toLocaleString()}`
                      : "$0"}
                  </span>
                </div>
              )}

              {/* Breakeven Point */}
              <div className="flex flex-col items-start">
                <div className="flex items-center mb-1">
                  <div className="mr-2 h-3 w-3 rounded-full bg-indigo-600"></div>
                  <span className="text-xs font-medium uppercase text-muted-foreground">
                    Breakeven
                  </span>
                </div>
                <span className="text-lg font-semibold text-foreground">
                  {chartData && chartData.breakEvenPoint
                    ? `$${chartData.breakEvenPoint.y.toLocaleString()}`
                    : "$0"}
                </span>
              </div>
              {/* Margin of Safety (difference between revenue and breakeven) */}
              <div className="flex flex-col items-start">
                <div className="flex items-center mb-1">
                  <div className="mr-2 h-3 w-3 rounded-full bg-green-700"></div>
                  <span className="text-xs font-medium uppercase text-muted-foreground">
                    Margin of Safety
                  </span>
                </div>
                <span className="text-lg font-semibold text-foreground">
                  {chartData && chartData.revenue && chartData.breakEvenPoint
                    ? `$${(
                        chartData.revenue[chartData.revenue.length - 1] -
                        chartData.breakEvenPoint.y
                      ).toLocaleString()}`
                    : "$0"}
                </span>
              </div>
              {/* Variable Costs Ratio */}
              <div className="flex flex-col items-start">
                <div className="flex items-center mb-1">
                  <div className="mr-2 h-3 w-3 rounded-full bg-red-400"></div>
                  <span className="text-xs font-medium uppercase text-muted-foreground">
                    Variable Costs Ratio
                  </span>
                </div>
                <span className="text-lg font-semibold text-foreground">
                  {chartData && chartData.variableCosts && chartData.revenue
                    ? `${(
                        chartData.variableCosts[
                          chartData.variableCosts.length - 1
                        ] / chartData.revenue[chartData.revenue.length - 1]
                      ).toFixed(2)} per $1`
                    : "0.00 per $1"}
                </span>
              </div>
              {/* Fixed Costs */}
              <div className="flex flex-col items-start">
                <div className="flex items-center mb-1">
                  <div className="mr-2 h-3 w-3 rounded-full bg-gray-700"></div>
                  <span className="text-xs font-medium uppercase text-muted-foreground">
                    Fixed Costs
                  </span>
                </div>
                <span className="text-lg font-semibold text-foreground">
                  {chartData && chartData.fixedCosts
                    ? `$${chartData.fixedCosts[0].toLocaleString()}`
                    : "$0"}
                </span>
              </div>
            </div>
          </div>

          <div
            className="relative max-w-full max-h-full flex"
            style={{
              aspectRatio: "16/9",
              minWidth: 0,
              minHeight: 0,
            }}
          >
            {/* Chart grid */}
            <svg
              width="100%"
              height="100%"
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              preserveAspectRatio="none"
              style={{ width: "100%", height: "100%", display: "block" }}
            >
              {/* Transparent overlay to capture all mouse events */}
              <rect
                x={padding.left}
                y={padding.top}
                width={chartWidth - padding.left - padding.right}
                height={chartHeight - padding.top - padding.bottom}
                fill="transparent"
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
                style={{ pointerEvents: "all" }}
              />

              {/* Grid lines */}
              {previewData.showGrid && (
                <>
                  {Array.from({ length: 6 }).map((_, i) => (
                    <line
                      key={`horizontal-${i}`}
                      x1={padding.left}
                      y1={yScale(
                        i *
                          (Math.max(...chartData.revenue, ...chartData.totalCosts) /
                            5)
                      )}
                      x2={chartWidth - padding.right}
                      y2={yScale(
                        i *
                          (Math.max(...chartData.revenue, ...chartData.totalCosts) /
                            5)
                      )}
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
                </>
              )}

              {/* Y-axis labels */}
              {Array.from({ length: 6 }).map((_, i) => (
                <text
                  key={`y-label-${i}`}
                  x={padding.left - 15}
                  y={yScale(
                    i *
                      (Math.max(...chartData.revenue, ...chartData.totalCosts) /
                        5)
                  )}
                  textAnchor="end"
                  alignmentBaseline="middle"
                  fontSize={Math.max(9, Math.min(13, chartWidth / 50))}
                  fill="#6b7280"
                  fontFamily="system-ui, -apple-system, sans-serif"
                  className=""
                  style={{
                    userSelect: "none",
                    pointerEvents: "none",
                  }}
                >
                  {formatCurrency(
                    i *
                      (Math.max(...chartData.revenue, ...chartData.totalCosts) /
                        5)
                  )}
                </text>
              ))}

              {/* X-axis labels */}
              {Array.from({ length: 7 }).map((_, i) => (
                <text
                  key={`x-label-${i}`}
                  x={xScale(i * 4)}
                  y={chartHeight - padding.bottom + 20}
                  textAnchor="middle"
                  alignmentBaseline="middle"
                  fontSize={Math.max(8, Math.min(12, chartWidth / 60))}
                  fill="#6b7280"
                  fontFamily="system-ui, -apple-system, sans-serif"
                  className=""
                  style={{
                    userSelect: "none",
                    pointerEvents: "none",
                  }}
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
                fontSize={Math.max(9, Math.min(13, chartWidth / 50))}
                fill="#6b7280"
                fontFamily="system-ui, -apple-system, sans-serif"
                transform={`rotate(-90, 20, ${chartHeight / 2})`}
                className=""
                style={{
                  userSelect: "none",
                  pointerEvents: "none",
                }}
              >
                Revenue / Costs ($)
              </text>

              {/* X-axis title */}
              <text
                x={chartWidth / 2}
                y={chartHeight - 15}
                textAnchor="middle"
                alignmentBaseline="middle"
                fontSize={Math.max(9, Math.min(13, chartWidth / 50))}
                fill="#6b7280"
                fontFamily="system-ui, -apple-system, sans-serif"
                className=""
                style={{
                  userSelect: "none",
                  pointerEvents: "none",
                }}
              >
                Revenue Scale (Relative to Breakeven)
              </text>

              {/* Legend (moved inside SVG for pixel-perfect match) */}
              {previewData.showLegend && (
                <g>
                  <rect
                    x={padding.left + 20}
                    y={padding.top + 20}
                    width={Math.max(100, chartWidth * 0.18)}
                    height={Math.max(70, chartHeight * 0.18)}
                    rx="8"
                    fill="white"
                    stroke="#e5e7eb"
                    strokeWidth="1"
                    fillOpacity="0.95"
                  />
                  <text
                    x={padding.left + 30}
                    y={padding.top + 40}
                    fontSize={Math.max(10, Math.min(14, chartWidth / 45))}
                    fontWeight="bold"
                    fill="#374151"
                    alignmentBaseline="middle"
                  >
                    Legend
                  </text>
                  {/* Revenue legend item */}
                  <line
                    x1={padding.left + 30}
                    y1={padding.top + 55}
                    x2={padding.left + 50}
                    y2={padding.top + 55}
                    stroke={currentColors.revenue}
                    strokeWidth="3"
                  />
                  <circle
                    cx={padding.left + 40}
                    cy={padding.top + 55}
                    r="3"
                    fill={currentColors.revenue}
                  />
                  <text
                    x={padding.left + 60}
                    y={padding.top + 55}
                    fontSize={Math.max(9, Math.min(13, chartWidth / 55))}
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
                    stroke={currentColors.variableCosts}
                    strokeWidth="3"
                  />
                  <circle
                    cx={padding.left + 40}
                    cy={padding.top + 75}
                    r="3"
                    fill={currentColors.variableCosts}
                  />
                  <text
                    x={padding.left + 60}
                    y={padding.top + 75}
                    fontSize={Math.max(9, Math.min(13, chartWidth / 55))}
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
                    stroke={currentColors.fixedCosts}
                    strokeWidth="3"
                  />
                  <circle
                    cx={padding.left + 40}
                    cy={padding.top + 95}
                    r="3"
                    fill={currentColors.fixedCosts}
                  />
                  <text
                    x={padding.left + 60}
                    y={padding.top + 95}
                    fontSize={Math.max(9, Math.min(13, chartWidth / 55))}
                    fill="#374151"
                    alignmentBaseline="middle"
                  >
                    Fixed Costs
                  </text>
                </g>
              )}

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

              {/* Profit margin area (dynamic color) and chart lines/dots */}
              <g style={{ pointerEvents: "none" }}>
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
                  stroke={currentColors.fixedCosts}
                  strokeWidth={previewData.lineThickness}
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
                    fill={currentColors.fixedCosts}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: isAnimating ? 1 : 0 }}
                    transition={{ duration: 0.2, delay: 1.5 + i * 0.05 }}
                  />
                ))}

                {/* Variable/Total costs line (red) */}
                <motion.path
                  d={generateLinePath(chartData.totalCosts)}
                  fill="none"
                  stroke={currentColors.variableCosts}
                  strokeWidth={previewData.lineThickness}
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
                      fill={currentColors.variableCosts}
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
                  stroke={currentColors.revenue}
                  strokeWidth={previewData.lineThickness}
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
                      fill={currentColors.revenue}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: isAnimating ? 1 : 0 }}
                      transition={{ duration: 0.2, delay: 2.1 + i * 0.05 }}
                      onMouseEnter={() => handlePointHover(i)}
                      onMouseLeave={handlePointLeave}
                      style={{ cursor: "pointer" }}
                    />
                  </g>
                ))}
              </g>

              {/* Breakeven Point Circular Highlighter with hover/click interaction */}
              <g style={{ pointerEvents: "all" }}>
                {/* Interactive breakeven point circle */}
                <circle
                  cx={xScale(chartData.breakEvenPoint.x)}
                  cy={yScale(chartData.breakEvenPoint.y)}
                  r={isBreakevenHovered ? 10 : 8}
                  fill={currentColors.breakeven}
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
                      fill={currentColors.revenue}
                      fontWeight="bold"
                    >
                      Revenue: {formatCurrency(chartData.breakEvenPoint.y)}
                    </text>
                    <text
                      x={xScale(chartData.breakEvenPoint.x) + 25}
                      y={yScale(chartData.breakEvenPoint.y) - 20}
                      fontSize="14"
                      fill={currentColors.variableCosts}
                      fontWeight="bold"
                    >
                      Costs: {formatCurrency(chartData.breakEvenPoint.y)}
                    </text>
                    <text
                      x={xScale(chartData.breakEvenPoint.x) + 25}
                      y={yScale(chartData.breakEvenPoint.y) + 5}
                      fontSize="14"
                      fill={currentColors.breakeven}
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

              {/* Highlight current points that intersect with the line */}
              {mousePosition && hoveredPoint && (
                <>
                  {/* Revenue point highlight */}
                  <circle
                    cx={xScale(hoveredPoint.x)}
                    cy={yScale(hoveredPoint.revenueY)}
                    r="6"
                    fill={currentColors.revenue}
                    stroke="white"
                    strokeWidth="2"
                  />

                  {/* Total costs point highlight */}
                  <circle
                    cx={xScale(hoveredPoint.x)}
                    cy={yScale(hoveredPoint.costsY)}
                    r="6"
                    fill={currentColors.variableCosts}
                    stroke="white"
                    strokeWidth="2"
                  />

                  {/* Fixed costs point highlight */}
                  {chartData.fixedCosts[hoveredPoint.x] && (
                    <circle
                      cx={xScale(hoveredPoint.x)}
                      cy={yScale(chartData.fixedCosts[hoveredPoint.x])}
                      r="6"
                      fill={currentColors.fixedCosts}
                      stroke="white"
                      strokeWidth="2"
                    />
                  )}
                </>
              )}

              {/* Tooltip for hovered point - drawn on top */}
              {hoveredPoint && mousePosition && !isBreakevenHovered && (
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
                      // Use actual mouse position for smoother tracking
                      mousePosition.x + 10 + 150 > chartWidth - padding.right
                        ? Math.max(padding.left, mousePosition.x - 160) // Left side, but not off screen
                        : mousePosition.x + 10 // Right side
                    }
                    y={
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
                      // Use actual mouse position for smoother tracking
                      mousePosition.x + 10 + 150 > chartWidth - padding.right
                        ? Math.max(padding.left + 15, mousePosition.x - 145) // Left side, but not off screen
                        : mousePosition.x + 15 // Right side
                    }
                    y={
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
                    fill={currentColors.revenue}
                    fontWeight="bold"
                    dominantBaseline="middle"
                  >
                    Revenue: {formatCurrency(hoveredPoint.revenueY)}
                  </text>
                  <text
                    x={
                      // Use actual mouse position for smoother tracking
                      mousePosition.x + 10 + 150 > chartWidth - padding.right
                        ? Math.max(padding.left + 15, mousePosition.x - 145) // Left side, but not off screen
                        : mousePosition.x + 15 // Right side
                    }
                    y={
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
                    fill={currentColors.variableCosts}
                    fontWeight="bold"
                    dominantBaseline="middle"
                  >
                    Costs: {formatCurrency(hoveredPoint.costsY)}
                  </text>
                  <text
                    x={
                      // Use actual mouse position for smoother tracking
                      mousePosition.x + 10 + 150 > chartWidth - padding.right
                        ? Math.max(padding.left + 15, mousePosition.x - 145) // Left side, but not off screen
                        : mousePosition.x + 15 // Right side
                    }
                    y={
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
                        ? currentColors.variableCosts
                        : currentColors.breakeven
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
          {previewData.showLegend && (
            <div className="mt-4 flex justify-center items-center space-x-6 ">
              <div className="flex items-center">
                <div className="w-4 h-0.5 mr-2" style={{ backgroundColor: currentColors.revenue }}></div>
                <span className="text-sm font-medium text-foreground">Revenue</span>
              </div>
              <div className="flex items-center">
                <div className="w-4 h-0.5 mr-2" style={{ backgroundColor: currentColors.variableCosts }}></div>
                <span className="text-sm font-medium text-foreground">
                  Variable Costs
                </span>
              </div>
              <div className="flex items-center">
                <div className="w-4 h-0.5 mr-2" style={{ backgroundColor: currentColors.fixedCosts }}></div>
                <span className="text-sm font-medium text-foreground">
                  Fixed Costs
                </span>
              </div>
              <div className="flex items-center">
                <div className="h-3 w-3 rounded-full mr-2" style={{ backgroundColor: currentColors.breakeven }}></div>
                <span className="text-sm font-medium text-foreground">
                  Breakeven
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Render sidebar using portal */}
      {renderSidebar()}
    </>
  );
}
