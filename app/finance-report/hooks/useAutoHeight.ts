import { useEffect, useRef, useCallback } from 'react';

interface AutoHeightConfig {
  contentType: 'text' | 'chart' | 'table' | 'media' | 'mixed';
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

  const { contentType, rowHeight, marginY, minHeight = 1, maxHeight = 20, enabled = true } = config;

  const calculateHeight = useCallback((contentHeight: number) => {
    if (!enabled) {
      return;
    }

    // Much stronger throttling to prevent double triggers
    const now = Date.now();
    if (now - lastCalculationRef.current < 2000) {
      return;
    }
    lastCalculationRef.current = now;

    // Check if content height actually changed significantly before calculating
    const heightDifference = Math.abs(contentHeight - currentHeightRef.current);
    if (currentHeightRef.current > 0 && heightDifference < 20) {
      return; // Skip if height change is less than 20px
    }

    // Content-specific height calculation strategies
    let adjustedHeight = contentHeight;

    switch (contentType) {
      case 'chart':
        adjustedHeight = contentHeight + 40;
        break;
      case 'table':
        adjustedHeight = contentHeight + 20;
        break;
      case 'text':
        adjustedHeight = contentHeight + 10;
        break;
      case 'media':
        adjustedHeight = contentHeight;
        break;
      case 'mixed':
        // Reduce padding for metrics and other mixed content to prevent excessive height
        adjustedHeight = contentHeight + 20;
        break;
    }

    const gridUnits = Math.ceil((adjustedHeight + marginY) / (rowHeight + marginY));
    const constrainedGridUnits = Math.max(minHeight, Math.min(maxHeight, gridUnits));

    if (constrainedGridUnits !== currentGridUnitsRef.current) {
      currentHeightRef.current = adjustedHeight;
      currentGridUnitsRef.current = constrainedGridUnits;
      onHeightChange(constrainedGridUnits);
    }
  }, [onHeightChange, contentType, rowHeight, marginY, minHeight, maxHeight, enabled]);

  // Measure content height based on type
  const measureContentHeight = useCallback((element: HTMLElement): number => {
    if (!element) {
      return 0;
    }

    switch (contentType) {
      case 'chart': {
        // For charts, look for canvas or svg elements
        const chartElement = element.querySelector('canvas, svg, .recharts-wrapper');
        return chartElement ? chartElement.getBoundingClientRect().height : element.scrollHeight;
      }
      case 'table': {
        // For tables, measure the actual table element
        const tableElement = element.querySelector('table, .table-container');
        return tableElement ? tableElement.getBoundingClientRect().height : element.scrollHeight;
      }
      case 'text': {
        // For text, use scrollHeight which accounts for line wrapping
        return element.scrollHeight;
      }
      case 'media': {
        // For media, look for img, video elements
        const mediaElement = element.querySelector('img, video, .media-container');
        if (mediaElement) {
          const rect = mediaElement.getBoundingClientRect();
          return rect.height > 0 ? rect.height : element.scrollHeight;
        }
        return element.scrollHeight;
      }
      case 'mixed':
      default: {
        // For mixed content (like metrics), measure the full content including footer text
        // Look for the main content area that includes all elements
        const contentContainer = element.querySelector('.space-y-4, .grid, .flex, [data-content]');
        if (contentContainer) {
          const rect = contentContainer.getBoundingClientRect();
          // Add some buffer for footer text and spacing
          return rect.height + 30;
        }
        // Fallback: use scrollHeight which includes all content including footer
        return element.scrollHeight;
      }
    }
  }, [contentType]);

  const previousWidthRef = useRef<number>(0);
  const isInitializedRef = useRef<boolean>(false);
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleResize = useCallback((entries: ResizeObserverEntry[]) => {
    // COMPLETELY DISABLE ResizeObserver auto-height triggers
    // Auto-height will ONLY be triggered by manual events from BlockEditor
    return;
  }, []);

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
      return;
    }

    // Clear any pending debounced calculation
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
      debounceTimeoutRef.current = null;
    }

    // Reset initialization to force fresh calculation
    isInitializedRef.current = false;

    const contentHeight = measureContentHeight(containerRef.current);
    if (contentHeight > 0) {
      currentGridUnitsRef.current = -1; // Force update
      calculateHeight(contentHeight);
    }
  }, [enabled, contentType, measureContentHeight, calculateHeight]);

  useEffect(() => {
    if (!enabled || !containerRef.current) {
      return;
    }

    const element = containerRef.current;

    observerRef.current = new ResizeObserver(handleResize);
    observerRef.current.observe(element);

    window.addEventListener('resize', handleWindowResize, { passive: true });

    const contentHeight = measureContentHeight(element);
    if (contentHeight > 0) {
      calculateHeight(contentHeight);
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
      window.removeEventListener('resize', handleWindowResize);
    };
  }, [enabled, handleResize, measureContentHeight, calculateHeight, handleWindowResize]);


  return {
    ref: containerRef,
    currentHeight: currentHeightRef.current,
    gridUnits: currentGridUnitsRef.current,
    triggerRecalculation,
  };
};