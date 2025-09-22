import { useEffect, useRef, useCallback } from "react";

interface AutoHeightConfig {
  contentType: "text" | "chart" | "table" | "media" | "mixed";
  rowHeight: number;
  marginY: number;
  minHeight?: number;
  maxHeight?: number;
  enabled?: boolean;
}

interface AutoHeightResult {
  ref: React.RefObject<HTMLDivElement | null>;
  currentHeight: number;
  gridUnits: number;
  triggerRecalculation: () => void;
}

export const useAutoHeight = (
  onHeightChange: (gridUnits: number) => void,
  config: AutoHeightConfig,
  _dependencies: any[] = []
): AutoHeightResult => {
  const containerRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<ResizeObserver | null>(null);
  const currentHeightRef = useRef<number>(0);
  const currentGridUnitsRef = useRef<number>(-1); // Start with -1 to force initial update
  const lastCalculationRef = useRef<number>(0); // Prevent rapid-fire calculations

  const {
    contentType,
    rowHeight,
    marginY,
    minHeight = 1,
    maxHeight = 20,
    enabled = true,
  } = config;

  const calculateHeight = useCallback(
    (contentHeight: number) => {
      if (!enabled) {
        console.log("[useAutoHeight] Auto-height disabled");
        return;
      }

      console.log(
        `[useAutoHeight] Calculating height for ${contentType}: ${contentHeight}px`
      );

      // Throttling to prevent double triggers - increased for charts
      const now = Date.now();
      const throttleTime = contentType === "chart" ? 1000 : 100;
      if (now - lastCalculationRef.current < throttleTime) {
        console.log(`[useAutoHeight] Throttled (${contentType}), skipping calculation`);
        return;
      }
      lastCalculationRef.current = now;

      // Check if content height actually changed significantly before calculating
      const heightDifference = Math.abs(
        contentHeight - currentHeightRef.current
      );

      // For charts, require larger height changes to prevent async loading loops
      const minHeightChange = contentType === "chart" ? 50 : 5;
      if (currentHeightRef.current > 0 && heightDifference < minHeightChange) {
        console.log(`[useAutoHeight] Height change too small (${heightDifference}px < ${minHeightChange}px), skipping`);
        return;
      }

      // Content-specific height calculation strategies
      let adjustedHeight = contentHeight;

      switch (contentType) {
        case "chart":
          adjustedHeight = contentHeight + 40;
          break;
        case "table":
          // Minimal padding since we're measuring container scrollHeight which includes margins
          adjustedHeight = contentHeight + 5;
          break;
        case "text":
          adjustedHeight = contentHeight + 10;
          break;
        case "media":
          adjustedHeight = contentHeight;
          break;
        case "mixed":
          // Reduce padding for metrics and other mixed content to prevent excessive height
          adjustedHeight = contentHeight + 15;
          break;
      }

      // Use Math.round for tables to get better fit, Math.ceil for others
      const gridUnits = contentType === "table"
        ? Math.round((adjustedHeight + marginY) / (rowHeight + marginY))
        : Math.ceil((adjustedHeight + marginY) / (rowHeight + marginY));

      // Ensure height is at least minimum, but allow growth when content needs it
      const constrainedGridUnits = Math.max(
        minHeight, // Always respect minimum height
        Math.min(maxHeight, gridUnits) // But allow growth up to maximum
      );

      console.log(
        `[useAutoHeight] Height calculation: ${contentHeight}px → ${adjustedHeight}px → ${gridUnits} grid units → ${constrainedGridUnits} grid units (current: ${currentGridUnitsRef.current})`
      );

      // Debug: Show if we're hitting constraints
      if (gridUnits > maxHeight) {
        console.log(
          `[useAutoHeight] Content needs ${gridUnits} grid units but max is ${maxHeight}`
        );
      }
      if (gridUnits < minHeight) {
        console.log(
          `[useAutoHeight] Content needs ${gridUnits} grid units but min is ${minHeight}`
        );
      }

      if (constrainedGridUnits !== currentGridUnitsRef.current) {
        console.log(
          `[useAutoHeight] Height changed: ${currentGridUnitsRef.current} → ${constrainedGridUnits} grid units`
        );
        currentHeightRef.current = adjustedHeight;
        currentGridUnitsRef.current = constrainedGridUnits;
        onHeightChange(constrainedGridUnits);
      } else {
        console.log(
          `[useAutoHeight] No height change needed: ${constrainedGridUnits} grid units (same as current)`
        );
      }
    },
    [
      onHeightChange,
      contentType,
      rowHeight,
      marginY,
      minHeight,
      maxHeight,
      enabled,
    ]
  );

  // Measure content height based on type
  const measureContentHeight = useCallback(
    (element: HTMLElement): number => {
      if (!element) {
        return 0;
      }

      switch (contentType) {
        case "chart": {
          // For charts, use container's full height to capture loading states and dynamic content
          const containerScrollHeight = element.scrollHeight;
          const containerClientHeight = element.clientHeight;
          const containerBoundingHeight = element.getBoundingClientRect().height;

          // Also check for chart elements specifically
          const chartElement = element.querySelector(
            "canvas, svg, .recharts-wrapper"
          );
          const chartHeight = chartElement
            ? chartElement.getBoundingClientRect().height
            : 0;

          console.log(
            `[useAutoHeight] Chart measurement: containerScroll=${containerScrollHeight}px, containerClient=${containerClientHeight}px, containerBounding=${containerBoundingHeight}px, chartElement=${chartHeight}px`
          );

          // Use the largest measurement to ensure we capture all content
          return Math.max(containerScrollHeight, containerClientHeight, containerBoundingHeight, chartHeight);
        }
        case "table": {
          // For tables, always use the container's full scrollHeight
          // This ensures we capture all content including what's below the table
          const containerScrollHeight = element.scrollHeight;
          const containerClientHeight = element.clientHeight;
          const containerBoundingHeight = element.getBoundingClientRect().height;
          
          return Math.max(containerScrollHeight, containerClientHeight, containerBoundingHeight);
        }
        case "text": {
          // For text, use scrollHeight which accounts for line wrapping
          return element.scrollHeight;
        }
        case "media": {
          // For media, look for img, video elements
          const mediaElement = element.querySelector(
            "img, video, .media-container"
          );
          if (mediaElement) {
            const rect = mediaElement.getBoundingClientRect();
            return rect.height > 0 ? rect.height : element.scrollHeight;
          }
          return element.scrollHeight;
        }
        case "mixed":
        default: {
          // Force container to show all content by temporarily removing height constraints
          const originalStyle = element.style.cssText;
          element.style.height = 'auto';
          element.style.maxHeight = 'none';
          element.style.overflow = 'visible';

          // Wait a moment for layout to settle
          setTimeout(() => {
            if (element) {
              element.style.cssText = originalStyle;
            }
          }, 10);

          const containerScrollHeight = element.scrollHeight;
          const containerClientHeight = element.clientHeight;
          const containerBoundingHeight = element.getBoundingClientRect().height;

          // For KPI Results, look for specific content patterns
          const kpiCards = element.querySelectorAll('[class*="grid"], [class*="space-y"], .grid');
          let kpiContentHeight = 0;
          kpiCards.forEach(card => {
            const rect = card.getBoundingClientRect();
            kpiContentHeight = Math.max(kpiContentHeight, rect.height);
          });

          console.log(
            `[useAutoHeight] Mixed content measurement: scrollHeight=${containerScrollHeight}px, clientHeight=${containerClientHeight}px, boundingHeight=${containerBoundingHeight}px, kpiContent=${kpiContentHeight}px`
          );

          // Use the largest measurement to ensure we capture all content
          return Math.max(containerScrollHeight, containerClientHeight, containerBoundingHeight, kpiContentHeight);
        }
      }
    },
    [contentType]
  );

  const previousWidthRef = useRef<number>(0);
  const isInitializedRef = useRef<boolean>(false);
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleResize = useCallback((entries: ResizeObserverEntry[]) => {
    if (!enabled) return;

    // Only trigger for tables to handle expand/collapse
    // Charts should only use initial measurement to avoid feedback loops
    if (contentType !== "table") return;

    // Debounce to prevent excessive calculations
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }

    debounceTimeoutRef.current = setTimeout(() => {
      const element = containerRef.current;
      if (!element) return;

      const contentHeight = measureContentHeight(element);
      if (contentHeight > 0) {
        calculateHeight(contentHeight);
      }
    }, 150);
  }, [enabled, contentType, measureContentHeight, calculateHeight]);

  const handleWindowResize = useCallback(() => {
    if (!enabled || !containerRef.current) return;

    isInitializedRef.current = false;
    const contentHeight = measureContentHeight(containerRef.current);
    if (contentHeight > 0) {
      calculateHeight(contentHeight);
    }
  }, [enabled, measureContentHeight, calculateHeight, contentType]);
  const triggerRecalculation = useCallback(() => {
    if (!enabled || !containerRef.current) {
      console.log(
        "[useAutoHeight] triggerRecalculation: disabled or no container"
      );
      return;
    }

    console.log("[useAutoHeight] triggerRecalculation: manual trigger");

    // Clear any pending debounced calculation
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
      debounceTimeoutRef.current = null;
    }

    // Reset initialization to force fresh calculation
    isInitializedRef.current = false;

    const contentHeight = measureContentHeight(containerRef.current);
    if (contentHeight > 0) {
      console.log(
        `[useAutoHeight] Content height measured: ${contentHeight}px`
      );
      currentGridUnitsRef.current = -1; // Force update
      calculateHeight(contentHeight);
    } else {
      console.log("[useAutoHeight] No content height measured");
    }
  }, [enabled, contentType, measureContentHeight, calculateHeight]);

  useEffect(() => {
    if (!enabled || !containerRef.current) {
      return;
    }

    const element = containerRef.current;

    observerRef.current = new ResizeObserver(handleResize);
    observerRef.current.observe(element);

    window.addEventListener("resize", handleWindowResize, { passive: true });

    // For initial measurement, wait a bit for the DOM to settle
    // Only for tables, charts will use manual triggers only
    if (contentType === "table") {
      setTimeout(() => {
        if (containerRef.current) {
          const contentHeight = measureContentHeight(containerRef.current);
          if (contentHeight > 0) {
            calculateHeight(contentHeight);
          }
        }
      }, 500);
    } else {
      // For charts and other content, measure immediately without timeout
      const contentHeight = measureContentHeight(element);
      if (contentHeight > 0) {
        calculateHeight(contentHeight);
      }
    }

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
        observerRef.current = null;
      }
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
        debounceTimeoutRef.current = null;
      }
      window.removeEventListener("resize", handleWindowResize);
    };
  }, [
    enabled,
    handleResize,
    measureContentHeight,
    calculateHeight,
    handleWindowResize,
  ]);

  return {
    ref: containerRef,
    currentHeight: currentHeightRef.current,
    gridUnits: currentGridUnitsRef.current,
    triggerRecalculation,
  };
};
