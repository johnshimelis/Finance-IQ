"use client";

import { useMemo, useState, useRef, useEffect, useCallback } from "react";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartContainer } from "@/components/ui/chart";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
// Add smooth animation helper with improved adaptive easing
const animateValue = (
  start: number,
  end: number,
  duration: number,
  callback: (value: number) => void
) => {
  let startTime: number | null = null;
  let rafId: number | null = null;

  const step = (timestamp: number) => {
    if (!startTime) startTime = timestamp;
    const elapsed = timestamp - startTime;
    const progress = Math.min(elapsed / duration, 1);

    // Enhanced cubic ease-out for smoother, more natural motion
    // Using a blend of easing functions for better feel
    const p = progress;
    // Mix of cubic and exponential easing for natural feel
    const easeProgress =
      p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;

    const currentValue = start + (end - start) * easeProgress;

    callback(currentValue);

    if (progress < 1) {
      rafId = window.requestAnimationFrame(step);
    }
  };

  rafId = window.requestAnimationFrame(step);

  // Return a cancel function to stop animation if needed
  return () => {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
    }
  };
};

interface DataPoint {
  date: string;
  value: number;
  month: number;
  year: number;
  shortDate: string;
  isYearly?: boolean;
}

interface MetricData {
  id: string;
  label: string;
  chartType: "line" | "bar" | "area";
  data: DataPoint[];
  color: string;
  currencyCode?: string;
}

interface ChartComponentProps {
  canEdit?: boolean;
  loggedIn: boolean;
  metrics: MetricData[];
  yearRange: string;
  height?: string | number;
  isLoading?: boolean;
  onDataExport?: () => void;
  showYearlySummary?: boolean;
  showLegend?: boolean;
  showGrid?: boolean;
  disableInteraction?: boolean;
}

// Define interface for the merged data point
interface MergedDataPoint {
  date: string;
  shortDate: string;
  year: number;
  month: number;
  [key: string]: string | number; // Index signature to allow string keys
}

// Define interface for chart config
interface ChartConfig {
  [key: string]: {
    label: string;
    color: string;
  };
}

export default function ChartComponent({
  loggedIn = true,
  canEdit = false,
  metrics = [],
  yearRange,
  height = "100%",
  isLoading = false,
  onDataExport,
  showYearlySummary = true,
  showLegend = true,
  showGrid = true,
  disableInteraction = false,
}: ChartComponentProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const animationCancelRef = useRef<(() => void) | null>(null);

  const [zoomState, setZoomState] = useState({
    left: 0,
    right: 1,
    refAreaLeft: "",
    refAreaRight: "",
    isZooming: false,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
    lastDragTime: 0,
    dragVelocity: 0,
    isAnimating: false,
    momentumActive: false,
    isPinching: false,
    initialPinchDistance: 0,
    lastScale: 1,
  });

  // Track mouse position with more precision, but only for dragging
  const [mousePosition, setMousePosition] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const mouseMoveThrottleRef = useRef<NodeJS.Timeout | null>(null);

  // Update mouse position on move - with better throttling for performance
  const handleMouseMoveForIndicator = useCallback(
    (e: MouseEvent) => {
      if (mouseMoveThrottleRef.current) return;

      // Throttle updates to once every 16ms (~ 60fps) for better performance
      mouseMoveThrottleRef.current = setTimeout(() => {
        mouseMoveThrottleRef.current = null;
      }, 16);

      const chartRect = chartRef.current?.getBoundingClientRect();
      if (!chartRect) return;

      // Check if mouse is within chart boundaries
      if (
        e.clientX >= chartRect.left &&
        e.clientX <= chartRect.right &&
        e.clientY >= chartRect.top &&
        e.clientY <= chartRect.bottom
      ) {
        // Update mouse position without causing too many re-renders
        setMousePosition({
          x: e.clientX - chartRect.left,
          y: e.clientY - chartRect.top,
        });
      } else if (mousePosition !== null) {
        // Only reset if we need to (reduces renders)
        setMousePosition(null);
      }
    },
    [mousePosition]
  );

  // Animate zoom state changes with improved animation timing
  const animateZoomState = useCallback(
    (newLeft: number, newRight: number, duration = 350) => {
      // Cancel any ongoing animations
      if (animationCancelRef.current) {
        animationCancelRef.current();
        animationCancelRef.current = null;
      }

      if (zoomState.isAnimating) {
        // If already animating, just update the target directly to avoid
        // choppy transitions when rapidly changing
        setZoomState((prev) => ({
          ...prev,
          left: newLeft,
          right: newRight,
          isAnimating: false,
        }));
        return;
      }

      // Mark as animating immediately
      setZoomState((prev) => ({ ...prev, isAnimating: true }));

      const startLeft = zoomState.left;
      const startRight = zoomState.right;

      // Start animation
      const cancel = animateValue(0, 1, duration, (progress) => {
        const currentLeft = startLeft + (newLeft - startLeft) * progress;
        const currentRight = startRight + (newRight - startRight) * progress;

        setZoomState((prev) => ({
          ...prev,
          left: currentLeft,
          right: currentRight,
          isAnimating: progress < 1,
          momentumActive: progress < 1,
        }));
      });

      // Store cancel function
      animationCancelRef.current = cancel;
    },
    [zoomState]
  );

  // Merge data from all metrics into a single dataset for the chart
  const mergedData = useMemo(() => {
    // Defensive guards: allow callers to omit metrics or data
    if (!Array.isArray(metrics) || metrics.length === 0) return [];
    const firstData = metrics[0]?.data;
    if (!Array.isArray(firstData) || firstData.length === 0) return [];

    // Use the first metric's data points as the base
    const baseData = [...firstData];

    // Create a map of dates to merged data points
    const dataMap = new Map();

    // Initialize the map with the first metric's data - filter out yearly points if needed
    baseData.forEach((point) => {
      // Skip yearly summary points if showYearlySummary is false
      if (!showYearlySummary && point.isYearly) return;

      dataMap.set(point.date, {
        date: point.date,
        shortDate: point.shortDate,
        year: point.year,
        month: point.month,
        [metrics[0].id]: point.value,
      });
    });

    // Merge in data from other metrics
    for (let i = 1; i < metrics.length; i++) {
      const metric = metrics[i];
      const metricData = Array.isArray(metric?.data) ? metric!.data : [];
      metricData.forEach((point) => {
        // Skip yearly summary points if showYearlySummary is false
        if (!showYearlySummary && point.isYearly) return;

        if (dataMap.has(point.date)) {
          // Add this metric's value to the existing data point
          dataMap.get(point.date)[metric.id] = point.value;
        } else {
          // Create a new data point if this date doesn't exist yet
          const newPoint: MergedDataPoint = {
            date: point.date,
            shortDate: point.shortDate,
            year: point.year,
            month: point.month,
          };
          newPoint[metric.id] = point.value;
          dataMap.set(point.date, newPoint);
        }
      });
    }

    // Convert the map back to an array and sort by year and month
    return Array.from(dataMap.values()).sort((a, b) => {
      // First sort by year
      if (a.year !== b.year) {
        return a.year - b.year;
      }
      // Then sort by month
      return a.month - b.month;
    });
  }, [metrics, showYearlySummary]);

  // Get visible data based on zoom state
  const visibleData = useMemo(() => {
    if (disableInteraction || (zoomState.left === 0 && zoomState.right === 1)) {
      return mergedData;
    }

    const dataLength = mergedData.length;
    const startIndex = Math.floor(zoomState.left * dataLength);
    const endIndex = Math.ceil(zoomState.right * dataLength);

    return mergedData.slice(startIndex, endIndex);
  }, [mergedData, zoomState.left, zoomState.right, disableInteraction]);

  // Derive axis sizing helpers based on visible data density
  const computedXAxisFontSize = useMemo(() => {
    return Math.max(7, Math.min(12, 220 / Math.max(visibleData.length, 1)));
  }, [visibleData.length]);

  const requiresStackedXAxisTicks = useMemo(() => {
    return visibleData.some((point) => {
      const label = point?.shortDate || "";
      return /^Q\d/.test(label) || label.length > 6;
    });
  }, [visibleData]);

  const computedXAxisInterval = useMemo(() => {
    const maxLabels = requiresStackedXAxisTicks ? 6 : 10;
    if (visibleData.length <= maxLabels) {
      return 0;
    }
    return Math.max(0, Math.ceil(visibleData.length / maxLabels) - 1);
  }, [visibleData.length, requiresStackedXAxisTicks]);

  const renderXAxisTick = useCallback(
    (tickProps: any) => {
      const { x = 0, y = 0, payload } = tickProps || {};
      const rawValue = payload?.value ?? "";
      const value =
        typeof rawValue === "string" ? rawValue : String(rawValue ?? "");

      if (!value) {
        return <g />;
      }

      const segments = value.includes(" ") ? value.split(" ") : [value];

      return (
        <g transform={`translate(${x}, ${y + 8})`}>
          {segments.map((segment, index) => (
            <text
              key={`${segment}-${index}`}
              x={0}
              y={index * (computedXAxisFontSize + 2)}
              fill="#6b7280"
              fontSize={computedXAxisFontSize}
              textAnchor="middle"
            >
              {segment}
            </text>
          ))}
        </g>
      );
    },
    [computedXAxisFontSize]
  );

  // Format large numbers with commas
  const formatValue = (value: number, currencyCode = "$") => {
    if (currencyCode === "$") {
      // Format as currency
      if (value >= 1000000) {
        return `${currencyCode}${(value / 1000000).toFixed(1)}M`;
      } else if (value >= 1000) {
        return `${currencyCode}${(value / 1000).toFixed(0)}K`;
      }
      return `${currencyCode}${value.toLocaleString()}`;
    } else if (currencyCode === "days") {
      return `${value} days`;
    } else {
      return formatCurrency(value, currencyCode);
    }
  };

  // Determine if we need a secondary Y-axis (for metrics with very different scales)
  const needsSecondaryAxis = useMemo(() => {
    if (metrics.length < 2) return false;

    // Check if metrics have very different scales
    const firstMetricAvg =
      metrics[0].data.reduce((sum, point) => sum + point.value, 0) /
      metrics[0].data.length;
    const secondMetricAvg =
      metrics[1].data.reduce((sum, point) => sum + point.value, 0) /
      metrics[1].data.length;

    // If one metric is more than 10x larger than the other, use a secondary axis
    return (
      firstMetricAvg > secondMetricAvg * 10 ||
      secondMetricAvg > firstMetricAvg * 10
    );
  }, [metrics]);

  // Create a config object for the ChartContainer
  const chartConfig = useMemo(() => {
    const config: ChartConfig = {};
    metrics.forEach((metric) => {
      config[metric.id] = {
        label: metric.label,
        color: metric.color,
      };
    });
    return config;
  }, [metrics]);

  // Determine if any metric is using the "days" unit (like AR Days)
  const hasDaysMetric = useMemo(() => {
    return metrics.some((metric) => metric.id.toLowerCase().includes("days"));
  }, [metrics]);

  // Reset zoom with animation
  const resetZoom = useCallback(() => {
    animateZoomState(0, 1);
  }, [animateZoomState]);

  // Zoom in centered on current view with smoother animation
  const zoomIn = useCallback(() => {
    if (zoomState.left === zoomState.right || zoomState.isAnimating) return;

    const currentRangeWidth = zoomState.right - zoomState.left;
    // Reduced zoom factor for smoother zooming
    const newRangeWidth = currentRangeWidth * 0.85; // Zoom in by 15% (less aggressive)

    // Ensure we don't zoom in too far
    const adjustedRangeWidth = Math.max(newRangeWidth, 0.05);

    // Calculate center of current view
    const center = zoomState.left + currentRangeWidth / 2;

    // Calculate new bounds centered on current view
    let newLeft = center - adjustedRangeWidth / 2;
    let newRight = center + adjustedRangeWidth / 2;

    // Ensure we don't go out of bounds
    if (newLeft < 0) {
      newLeft = 0;
      newRight = newLeft + adjustedRangeWidth;
    }

    if (newRight > 1) {
      newRight = 1;
      newLeft = newRight - adjustedRangeWidth;
    }

    animateZoomState(newLeft, newRight);
  }, [zoomState, animateZoomState]);

  // Zoom out centered on current view with smoother animation
  const zoomOut = useCallback(() => {
    if (zoomState.isAnimating) return;

    const currentRangeWidth = zoomState.right - zoomState.left;
    // Reduced zoom factor for smoother zooming
    const newRangeWidth = currentRangeWidth * 1.15; // Zoom out by 15% (less aggressive)

    // Ensure we don't zoom out too far
    const adjustedRangeWidth = Math.min(newRangeWidth, 1);

    // Calculate center of current view
    const center = zoomState.left + currentRangeWidth / 2;

    // Calculate new bounds centered on current view
    let newLeft = center - adjustedRangeWidth / 2;
    let newRight = center + adjustedRangeWidth / 2;

    // Ensure we don't go out of bounds
    if (newLeft < 0) {
      newLeft = 0;
    }

    if (newRight > 1) {
      newRight = 1;
    }

    animateZoomState(newLeft, newRight);
  }, [zoomState, animateZoomState]);

  // Export chart data to CSV
  const handleExportData = useCallback(() => {
    if (onDataExport) {
      onDataExport();
      return;
    }

    // Default export implementation
    try {
      // Create CSV header
      const header = ["Date", ...metrics.map((m) => m.label)].join(",");

      // Create CSV rows
      const rows = mergedData.map((dataPoint) => {
        const date = dataPoint.date;
        const values = metrics.map((metric) =>
          dataPoint[metric.id] !== undefined ? dataPoint[metric.id] : ""
        );
        return [date, ...values].join(",");
      });

      // Combine header and rows
      const csvContent = [header, ...rows].join("\n");

      // Create blob and download link
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute(
        "download",
        `financial_data_${yearRange.replace("/", "-")}.csv`
      );
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error("Error exporting data:", error);
    }
  }, [mergedData, metrics, yearRange, onDataExport]);

  // Handle mouse down for dragging with improved physics
  const handleMouseDown = useCallback((e: MouseEvent) => {
    if (e.button !== 0) return; // Only handle left mouse button

    e.preventDefault();
    e.stopPropagation();

    // Cancel any ongoing animations for immediate response
    if (animationCancelRef.current) {
      animationCancelRef.current();
      animationCancelRef.current = null;
    }

    // Enable dragging with timestamp for velocity calculation
    setZoomState((prev) => ({
      ...prev,
      isDragging: true,
      dragStartX: e.clientX,
      dragStartY: e.clientY,
      lastDragTime: Date.now(),
      dragVelocity: 0,
      isAnimating: false,
      momentumActive: false,
    }));

    // Change cursor immediately for feedback
    if (chartRef.current) {
      chartRef.current.style.cursor = "grabbing";
    }
  }, []);

  // Handle mouse move for dragging with physics and inertia
  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!zoomState.isDragging) return;

      const chartRect = chartRef.current?.getBoundingClientRect();
      if (!chartRect) return;

      // Calculate time since last move for velocity
      const now = Date.now();
      const deltaTime = Math.max(now - zoomState.lastDragTime, 16); // At least 16ms (60fps)

      // Calculate drag distance as a percentage of chart width with improved sensitivity
      const dragSensitivity = 1.5; // Lower value means more sensitivity
      const dragDistance =
        (e.clientX - zoomState.dragStartX) / chartRect.width / dragSensitivity;

      // Calculate velocity for momentum (distance/time)
      const velocity = dragDistance / (deltaTime / 1000);

      // If not zoomed in and dragging, start zooming
      if (zoomState.left === 0 && zoomState.right === 1) {
        // Start with a default zoom level when first dragging (75% of view)
        const newWidth = 0.75;
        // Center the view on the current mouse position
        const mouseXPercent = (e.clientX - chartRect.left) / chartRect.width;
        const center = mouseXPercent;

        // Calculate bounds
        let newLeft = Math.max(0, center - newWidth / 2);
        let newRight = Math.min(1, center + newWidth / 2);

        // Adjust if needed to maintain minimum width
        if (newRight - newLeft < 0.1) {
          if (newLeft < 0.1) newRight = newLeft + 0.1;
          else newLeft = newRight - 0.1;
        }

        // Set state immediately without animation for responsive drag start
        setZoomState({
          ...zoomState,
          left: newLeft,
          right: newRight,
          dragStartX: e.clientX,
          lastDragTime: now,
          dragVelocity: velocity,
        });
        return;
      }

      // Calculate current range width
      const currentRangeWidth = zoomState.right - zoomState.left;

      // Calculate new left and right bounds
      let newLeft = zoomState.left - dragDistance;
      let newRight = zoomState.right - dragDistance;

      // Ensure we don't go out of bounds - prevent dragging beyond data boundaries completely
      if (newLeft < 0) {
        newLeft = 0;
        newRight = Math.min(currentRangeWidth, 1);
      }

      if (newRight > 1) {
        newRight = 1;
        newLeft = Math.max(1 - currentRangeWidth, 0);
      }

      // Set state directly without animation for responsive dragging
      setZoomState({
        ...zoomState,
        left: newLeft,
        right: newRight,
        dragStartX: e.clientX,
        lastDragTime: now,
        dragVelocity: velocity,
      });
    },
    [zoomState]
  );

  // Handle mouse up for dragging with momentum effect
  const handleMouseUp = useCallback(
    (e: MouseEvent) => {
      if (!zoomState.isDragging) return;

      e.preventDefault();
      e.stopPropagation();

      // Reset cursor
      if (chartRef.current) {
        chartRef.current.style.cursor = "grab";
      }

      // Check if we need to bounce back from boundaries
      const currentRangeWidth = zoomState.right - zoomState.left;
      let newLeft = zoomState.left;
      let newRight = zoomState.right;
      let needsAnimation = false;

      // Bounce back from left edge
      if (newLeft < 0) {
        newLeft = 0;
        newRight = Math.min(currentRangeWidth, 1);
        needsAnimation = true;
      }

      // Bounce back from right edge
      if (newRight > 1) {
        newRight = 1;
        newLeft = Math.max(1 - currentRangeWidth, 0);
        needsAnimation = true;
      }

      // Apply momentum if velocity is significant
      const absVelocity = Math.abs(zoomState.dragVelocity);
      if (absVelocity > 0.1 && !needsAnimation) {
        // Calculate distance to move based on velocity with decay
        const direction = Math.sign(zoomState.dragVelocity);
        const momentumDistance = direction * Math.min(absVelocity * 0.2, 0.3);

        // Apply momentum movement
        newLeft = zoomState.left - momentumDistance;
        newRight = zoomState.right - momentumDistance;

        // Ensure we don't go out of bounds after momentum
        if (newLeft < 0) {
          newLeft = 0;
          newRight = Math.min(currentRangeWidth, 1);
        }

        if (newRight > 1) {
          newRight = 1;
          newLeft = Math.max(1 - currentRangeWidth, 0);
        }

        needsAnimation = true;
      }

      // Release dragging state
      setZoomState((prev) => ({
        ...prev,
        isDragging: false,
        momentumActive: needsAnimation,
      }));

      // Animate to final position if needed
      if (needsAnimation) {
        animateZoomState(newLeft, newRight);
      }
    },
    [zoomState, animateZoomState]
  );

  // Handle keyboard shortcuts with enhanced accessibility
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // Only handle keyboard events when the chart is focused
      if (
        !chartRef.current?.contains(document.activeElement) ||
        zoomState.isAnimating
      )
        return;

      switch (e.key) {
        case "+":
        case "=":
          e.preventDefault();
          zoomIn();
          break;
        case "-":
          e.preventDefault();
          zoomOut();
          break;
        case "0":
        case "Home":
          e.preventDefault();
          resetZoom();
          break;
        case "ArrowLeft":
          e.preventDefault();
          // Pan left by 5% of current view width (slower)
          const leftShift = (zoomState.right - zoomState.left) * 0.05;
          if (zoomState.left > 0) {
            const newLeft = Math.max(0, zoomState.left - leftShift);
            const newRight = Math.max(
              zoomState.right - leftShift,
              newLeft + 0.05
            );
            animateZoomState(newLeft, newRight);
          }
          break;
        case "ArrowRight":
          e.preventDefault();
          // Pan right by 5% of current view width (slower)
          const rightShift = (zoomState.right - zoomState.left) * 0.05;
          if (zoomState.right < 1) {
            const newRight = Math.min(1, zoomState.right + rightShift);
            const newLeft = Math.min(
              zoomState.left + rightShift,
              newRight - 0.05
            );
            animateZoomState(newLeft, newRight);
          }
          break;
        case "PageUp":
          e.preventDefault();
          // Pan left by 25% of current view width (faster)
          const pageLeftShift = (zoomState.right - zoomState.left) * 0.25;
          if (zoomState.left > 0) {
            const newLeft = Math.max(0, zoomState.left - pageLeftShift);
            const newRight = Math.max(
              zoomState.right - pageLeftShift,
              newLeft + 0.05
            );
            animateZoomState(newLeft, newRight);
          }
          break;
        case "PageDown":
          e.preventDefault();
          // Pan right by 25% of current view width (faster)
          const pageRightShift = (zoomState.right - zoomState.left) * 0.25;
          if (zoomState.right < 1) {
            const newRight = Math.min(1, zoomState.right + pageRightShift);
            const newLeft = Math.min(
              zoomState.left + pageRightShift,
              newRight - 0.05
            );
            animateZoomState(newLeft, newRight);
          }
          break;
        case "End":
          e.preventDefault();
          // Go to the end of the data
          if (zoomState.right < 1) {
            const currentWidth = zoomState.right - zoomState.left;
            animateZoomState(1 - currentWidth, 1);
          }
          break;
      }
    },
    [zoomState, zoomIn, zoomOut, resetZoom, animateZoomState]
  );

  // Touch event handlers with improved pinch-to-zoom
  const handleTouchStart = useCallback((e: TouchEvent) => {
    // Cancel any ongoing animations
    if (animationCancelRef.current) {
      animationCancelRef.current();
      animationCancelRef.current = null;
    }

    if (e.touches.length === 1) {
      // Single touch = pan
      const touch = e.touches[0];
      setZoomState((prev) => ({
        ...prev,
        isDragging: true,
        dragStartX: touch.clientX,
        dragStartY: touch.clientY,
        lastDragTime: Date.now(),
        dragVelocity: 0,
        isPinching: false,
      }));
    } else if (e.touches.length === 2) {
      // Two touches = pinch to zoom
      e.preventDefault();
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];

      // Calculate distance between touches
      const distance = Math.hypot(
        touch2.clientX - touch1.clientX,
        touch2.clientY - touch1.clientY
      );

      // Calculate midpoint between touches (as percentage of chart width)
      const chartRect = chartRef.current?.getBoundingClientRect();
      if (!chartRect) return;

      const midpointX = (touch1.clientX + touch2.clientX) / 2 - chartRect.left;
      const midpointXPercent = midpointX / chartRect.width;

      // Set initial pinch state
      setZoomState((prev) => ({
        ...prev,
        isDragging: false,
        isPinching: true,
        initialPinchDistance: distance,
        lastScale: 1,
        // Store the data point at the center of the pinch
        dragStartX: midpointXPercent,
      }));
    }
  }, []);

  const handleTouchMove = useCallback(
    (e: TouchEvent) => {
      if (e.touches.length === 1 && zoomState.isDragging) {
        // Single touch = pan, similar to mouse drag
        const touch = e.touches[0];
        const chartRect = chartRef.current?.getBoundingClientRect();
        if (!chartRect) return;

        // Calculate time since last move for velocity
        const now = Date.now();
        const deltaTime = Math.max(now - zoomState.lastDragTime, 16);

        // Calculate drag distance as percentage of chart width
        const dragSensitivity = 1.5;
        const dragDistance =
          (touch.clientX - zoomState.dragStartX) /
          chartRect.width /
          dragSensitivity;

        // Calculate velocity for momentum
        const velocity = dragDistance / (deltaTime / 1000);

        // Rest of drag handling similar to mouse drag
        // If not zoomed in yet, start with a default zoom
        if (zoomState.left === 0 && zoomState.right === 1) {
          const newWidth = 0.75;
          const touchXPercent =
            (touch.clientX - chartRect.left) / chartRect.width;
          const center = touchXPercent;

          let newLeft = Math.max(0, center - newWidth / 2);
          let newRight = Math.min(1, center + newWidth / 2);

          if (newRight - newLeft < 0.1) {
            if (newLeft < 0.1) newRight = newLeft + 0.1;
            else newLeft = newRight - 0.1;
          }

          setZoomState({
            ...zoomState,
            left: newLeft,
            right: newRight,
            dragStartX: touch.clientX,
            lastDragTime: now,
            dragVelocity: velocity,
          });
          return;
        }

        // Calculate current range width
        const currentRangeWidth = zoomState.right - zoomState.left;

        // Calculate new bounds
        let newLeft = zoomState.left - dragDistance;
        let newRight = zoomState.right - dragDistance;

        // Prevent going out of bounds completely
        if (newLeft < 0) {
          newLeft = 0;
          newRight = Math.min(currentRangeWidth, 1);
        }

        if (newRight > 1) {
          newRight = 1;
          newLeft = Math.max(1 - currentRangeWidth, 0);
        }

        setZoomState({
          ...zoomState,
          left: newLeft,
          right: newRight,
          dragStartX: touch.clientX,
          lastDragTime: now,
          dragVelocity: velocity,
        });
      } else if (e.touches.length === 2 && zoomState.isPinching) {
        // Pinch to zoom
        e.preventDefault();

        const touch1 = e.touches[0];
        const touch2 = e.touches[1];
        const chartRect = chartRef.current?.getBoundingClientRect();
        if (!chartRect) return;

        // Calculate new distance between touches
        const distance = Math.hypot(
          touch2.clientX - touch1.clientX,
          touch2.clientY - touch1.clientY
        );

        // Calculate scale factor (ratio of new to initial distance)
        const scaleFactor = distance / zoomState.initialPinchDistance;
        const scaleChange = scaleFactor / zoomState.lastScale;

        // Calculate midpoint as percentage of chart width
        const midpointX =
          (touch1.clientX + touch2.clientX) / 2 - chartRect.left;
        const midpointXPercent = midpointX / chartRect.width;

        // Get data point under the pinch center
        const currentRangeWidth = zoomState.right - zoomState.left;
        const dataPointUnderPinch =
          zoomState.left + currentRangeWidth * midpointXPercent;

        // Calculate new range width based on scale factor
        // Use inverse for more intuitive feel (pinch in = zoom out, spread = zoom in)
        let newRangeWidth = currentRangeWidth / scaleChange;

        // Enforce min/max zoom
        newRangeWidth = Math.min(Math.max(newRangeWidth, 0.01), 1);

        // Calculate new left and right while keeping the pinch center at the same data point
        let newLeft = dataPointUnderPinch - midpointXPercent * newRangeWidth;
        let newRight = newLeft + newRangeWidth;

        // Ensure we stay within bounds
        if (newLeft < 0) {
          newLeft = 0;
          newRight = newLeft + newRangeWidth;
        }

        if (newRight > 1) {
          newRight = 1;
          newLeft = newRight - newRangeWidth;
        }

        // Update state
        setZoomState({
          ...zoomState,
          left: newLeft,
          right: newRight,
          lastScale: scaleFactor,
        });
      }
    },
    [zoomState]
  );

  const handleTouchEnd = useCallback(
    (e: TouchEvent) => {
      // Handle momentum and bounce-back for both dragging and pinching
      if (zoomState.isDragging || zoomState.isPinching) {
        const currentRangeWidth = zoomState.right - zoomState.left;
        let newLeft = zoomState.left;
        let newRight = zoomState.right;
        let needsAnimation = false;

        // Bounce back if outside bounds
        if (newLeft < 0) {
          newLeft = 0;
          newRight = Math.min(newLeft + currentRangeWidth, 1);
          needsAnimation = true;
        }

        if (newRight > 1) {
          newRight = 1;
          newLeft = Math.max(newRight - currentRangeWidth, 0);
          needsAnimation = true;
        }

        // Apply momentum for dragging only
        if (zoomState.isDragging) {
          const absVelocity = Math.abs(zoomState.dragVelocity);
          if (absVelocity > 0.1 && !needsAnimation) {
            // Apply momentum with decay
            const direction = Math.sign(zoomState.dragVelocity);
            const momentumDistance =
              direction * Math.min(absVelocity * 0.2, 0.3);

            newLeft = zoomState.left - momentumDistance;
            newRight = zoomState.right - momentumDistance;

            if (newLeft < 0) {
              newLeft = 0;
              newRight = Math.min(newLeft + currentRangeWidth, 1);
            }

            if (newRight > 1) {
              newRight = 1;
              newLeft = Math.max(newRight - currentRangeWidth, 0);
            }

            needsAnimation = true;
          }
        }

        // Reset touch state
        setZoomState((prev) => ({
          ...prev,
          isDragging: false,
          isPinching: false,
          momentumActive: needsAnimation,
        }));

        // Animate to final position if needed
        if (needsAnimation) {
          animateZoomState(newLeft, newRight);
        }
      }
    },
    [zoomState, animateZoomState]
  );

  // Handle double-click to reset zoom
  const handleDoubleClick = useCallback(
    (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();

      // Only reset if we're actually zoomed in
      if (zoomState.left !== 0 || zoomState.right !== 1) {
        resetZoom();
      }
    },
    [zoomState, resetZoom]
  );

  // Set up event listeners
  useEffect(() => {
    const chartElement = chartRef.current;
    if (!chartElement || disableInteraction) return;

    // Add event listeners for mouse interactions - removed wheel listener
    chartElement.addEventListener("mousedown", handleMouseDown);
    chartElement.addEventListener("dblclick", handleDoubleClick);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mousemove", handleMouseMoveForIndicator);
    window.addEventListener("mouseup", handleMouseUp);
    window.addEventListener("keydown", handleKeyDown);

    // Add touch event listeners
    chartElement.addEventListener("touchstart", handleTouchStart, {
      passive: false,
    });
    chartElement.addEventListener("touchmove", handleTouchMove, {
      passive: false,
    });
    chartElement.addEventListener("touchend", handleTouchEnd);
    chartElement.addEventListener("touchcancel", handleTouchEnd);

    // Make chart focusable for keyboard controls
    chartElement.setAttribute("tabindex", "0");

    return () => {
      // Clean up event listeners - removed wheel listener cleanup
      chartElement.removeEventListener("mousedown", handleMouseDown);
      chartElement.removeEventListener("dblclick", handleDoubleClick);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mousemove", handleMouseMoveForIndicator);
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("keydown", handleKeyDown);

      // Clean up touch event listeners
      chartElement.removeEventListener("touchstart", handleTouchStart);
      chartElement.removeEventListener("touchmove", handleTouchMove);
      chartElement.removeEventListener("touchend", handleTouchEnd);
      chartElement.removeEventListener("touchcancel", handleTouchEnd);

      // Cancel any ongoing animations
      if (animationCancelRef.current) {
        animationCancelRef.current();
      }
    };
  }, [
    disableInteraction,
    handleMouseDown,
    handleDoubleClick,
    handleMouseMove,
    handleMouseMoveForIndicator,
    handleMouseUp,
    handleKeyDown,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
  ]);

  // Loading placeholder
  if (isLoading) {
    return (
      <div className="relative h-full flex items-center justify-center bg-muted rounded-md p-4">
        <div className="animate-pulse flex flex-col items-center space-y-4">
          <div className="h-12 w-12 rounded-full bg-secondary"></div>
          <div className="h-4 w-32 bg-secondary rounded"></div>
        </div>
      </div>
    );
  }

  // Error state or no data
  if (metrics.length === 0 || visibleData.length === 0) {
    return (
      <div className="relative h-full flex items-center justify-center bg-muted rounded-md p-4">
        <div className="text-center">
          <h3 className="text-lg font-medium text-foreground">
            No data available
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Select metrics or change the time period to display data.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative h-full w-full ${!disableInteraction ? "select-none" : ""
        } transition-all duration-300 ease-out ${!disableInteraction && zoomState.isDragging
          ? "bg-muted/70 shadow-inner"
          : !disableInteraction && zoomState.momentumActive
            ? "bg-muted/30"
            : ""
        }`}
      ref={chartRef}
      style={{
        cursor: disableInteraction
          ? "default"
          : zoomState.isDragging
            ? "grabbing"
            : "grab",
        touchAction: disableInteraction ? "auto" : "none", // Prevents default touch behaviors for better touch dragging
      }}
      tabIndex={disableInteraction ? -1 : 0} // Make focusable for keyboard navigation only when interactive
      aria-label={`Financial chart showing ${metrics.length} metrics${!disableInteraction
          ? ". Use arrow keys to navigate, + and - to zoom."
          : "."
        }`} // Accessibility label
      role="application" // ARIA role
    >
      {/* Help tooltip for keyboard users */}
      {!disableInteraction && (
        <div className="absolute top-2 left-2 z-10 opacity-0 group-focus-within:opacity-100 transition-opacity">
          <div className="text-xs bg-white/90 backdrop-blur-sm px-2 py-1 rounded shadow-sm text-foreground">
            <span className="font-medium">Keyboard shortcuts:</span>
            <ul className="mt-1 text-muted-foreground text-xs space-y-0.5">
              <li>← → : Pan left/right</li>
              <li>+ - : Zoom in/out</li>
              <li>0 : Reset zoom</li>
              <li>Page Up/Down: Pan faster</li>
              <li>Home/End: Jump to start/end</li>
            </ul>
          </div>
        </div>
      )}

      {/* Zoom and control buttons */}

      {/* Drag hint for edges */}
      {!disableInteraction &&
        (zoomState.left <= 0 || zoomState.right >= 1) &&
        zoomState.isDragging && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div
              className={`absolute top-0 bottom-0 w-12 bg-gradient-to-r from-gray-200/50 to-transparent transition-opacity ${zoomState.left <= 0 ? "opacity-70 left-0" : "opacity-0 -left-12"
                }`}
            ></div>
            <div
              className={`absolute top-0 bottom-0 w-12 bg-gradient-to-l from-gray-200/50 to-transparent transition-opacity ${zoomState.right >= 1
                  ? "opacity-70 right-0"
                  : "opacity-0 -right-12"
                }`}
            ></div>
          </div>
        )}

      <ChartContainer
        config={chartConfig}
        className={`h-full w-full ${zoomState.isDragging ? "pointer-events-none" : ""
          }`}
      >
        <ResponsiveContainer width="100%" height={height}>
          <ComposedChart
            data={visibleData}
            margin={{ top: 20, right: 20, left: 20, bottom: 40 }}
          >
            {/* Robust grid lines with strong visibility */}
            {showGrid && (
              <CartesianGrid
                stroke="#4b5563"
                strokeWidth={0.8}
                strokeOpacity={1}
                horizontal={true}
                vertical={true}
                strokeDasharray="2 2"
              />
            )}

            <XAxis
              dataKey="shortDate"
              tickLine={false}
              axisLine={false}
              tickMargin={requiresStackedXAxisTicks ? 26 : 14}
              interval={computedXAxisInterval}
              allowDataOverflow={false}
              height={requiresStackedXAxisTicks ? 70 : 48}
              tick={renderXAxisTick}
            />

            <YAxis
              yAxisId="left"
              tickFormatter={(value) => {
                // Format based on value range
                if (value >= 1000000) {
                  return `$${(value / 1000000).toFixed(1)}M`;
                } else if (value >= 1000) {
                  return `$${(value / 1000).toFixed(0)}K`;
                }
                return `$${value}`;
              }}
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              domain={["auto", "auto"]}
              allowDataOverflow
              tick={{ fontSize: 12, fill: "#6b7280" }}
            />

            {(needsSecondaryAxis || hasDaysMetric) && (
              <YAxis
                yAxisId="right"
                orientation="right"
                tickFormatter={(value) => `${value} days`}
                tickLine={false}
                axisLine={false}
                tickMargin={10}
                domain={["auto", "auto"]}
                allowDataOverflow
                tick={{ fontSize: 12, fill: "#6b7280" }}
              />
            )}

            <Tooltip
              formatter={(value: number, name: string) => {
                const metric = metrics.find((m) => m.id === name);
                const label = metric ? metric.label : name;
                const currencyCode =
                  metric && metric.id.toLowerCase().includes("days")
                    ? "days"
                    : "USD";

                return [formatValue(value, currencyCode), label];
              }}
              labelFormatter={(label) => `Date: ${label}`}
              contentStyle={{
                backgroundColor: "white",
                borderRadius: "0.375rem",
                borderColor: "#e5e7eb",
                boxShadow:
                  "0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)",
              }}
              itemStyle={{ padding: "2px 0" }}
              wrapperStyle={{ outline: "none" }}
            />

            {showLegend && metrics.length > 0 && (
              <Legend verticalAlign="top" height={36} />
            )}

            {metrics.map((metric) => {
              const yAxisId =
                (needsSecondaryAxis && metrics.indexOf(metric) > 0) ||
                  (hasDaysMetric && metric.id.toLowerCase().includes("days"))
                  ? "right"
                  : "left";

              if (metric.chartType === "bar") {
                return (
                  <Bar
                    key={metric.id}
                    dataKey={metric.id}
                    name={metric.label}
                    fill={metric.color}
                    yAxisId={yAxisId}
                    radius={[4, 4, 0, 0]}
                    barSize={30}
                  />
                );
              } else if (metric.chartType === "line") {
                return (
                  <Line
                    key={metric.id}
                    type="monotone"
                    dataKey={metric.id}
                    name={metric.label}
                    stroke={metric.color}
                    yAxisId={yAxisId}
                    strokeWidth={2.5}
                    dot={{
                      r: 4,
                      fill: metric.color,
                      stroke: "white",
                      strokeWidth: 2,
                    }} // Always visible dots with metric color
                    activeDot={{
                      r: 6,
                      strokeWidth: 2,
                      fill: "white",
                      stroke: metric.color,
                    }} // Larger dot on hover
                  />
                );
              } else if (metric.chartType === "area") {
                return (
                  <Area
                    key={metric.id}
                    type="monotone"
                    dataKey={metric.id}
                    name={metric.label}
                    stroke={metric.color}
                    fill={metric.color}
                    fillOpacity={0.3}
                    yAxisId={yAxisId}
                    strokeWidth={2.5}
                    dot={{
                      r: 4,
                      fill: metric.color,
                      stroke: "white",
                      strokeWidth: 2,
                    }} // Always visible dots with metric color
                    activeDot={{
                      r: 6,
                      strokeWidth: 2,
                      fill: "white",
                      stroke: metric.color,
                    }} // Larger dot on hover
                  />
                );
              }
              return null;
            })}
          </ComposedChart>
        </ResponsiveContainer>
      </ChartContainer>
    </div>
  );
}
