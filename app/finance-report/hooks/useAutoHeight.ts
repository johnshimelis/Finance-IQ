import { useEffect, useRef, useCallback, useMemo } from 'react';

// Simple debounce implementation
function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): T & { cancel: () => void } {
  let timeout: NodeJS.Timeout | null = null;
  
  const debounced = ((...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  }) as T & { cancel: () => void };
  
  debounced.cancel = () => {
    if (timeout) {
      clearTimeout(timeout);
      timeout = null;
    }
  };
  
  return debounced;
}

interface AutoHeightConfig {
  contentType: 'text' | 'chart' | 'table' | 'media' | 'mixed';
  rowHeight: number;
  marginY: number;
  minHeight?: number;
  maxHeight?: number;
  enabled?: boolean;
}

interface AutoHeightResult {
  ref: React.RefObject<HTMLDivElement>;
  currentHeight: number;
  gridUnits: number;
}

export const useAutoHeight = (
  onHeightChange: (gridUnits: number) => void,
  config: AutoHeightConfig,
  dependencies: any[] = []
): AutoHeightResult => {
  console.log(`[useAutoHeight] Hook initialized for ${config.contentType}, enabled: ${config.enabled}`);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<ResizeObserver | null>(null);
  const intersectionObserverRef = useRef<IntersectionObserver | null>(null);
  const currentHeightRef = useRef<number>(0);
  const currentGridUnitsRef = useRef<number>(-1); // Start with -1 to force initial update
  const isVisibleRef = useRef<boolean>(true); // Start as visible by default

  const { contentType, rowHeight, marginY, minHeight = 1, maxHeight = 20, enabled = true } = config;

  // Immediate height calculation (no debounce for faster response)
  const calculateHeight = useCallback((contentHeight: number) => {
    if (!enabled || !isVisibleRef.current) {
      console.log(`[AutoHeight] Skipped - enabled: ${enabled}, visible: ${isVisibleRef.current}`);
      return;
    }

    console.log(`[AutoHeight] Calculating height for ${contentType}: ${contentHeight}px`);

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
        adjustedHeight = contentHeight + 30;
        break;
    }

    // Convert to grid units with margin consideration
    const gridUnits = Math.ceil((adjustedHeight + marginY) / (rowHeight + marginY));
    
    // Apply min/max constraints
    const constrainedGridUnits = Math.max(minHeight, Math.min(maxHeight, gridUnits));

    console.log(`[AutoHeight] ${adjustedHeight}px → ${constrainedGridUnits} units (current: ${currentGridUnitsRef.current})`);

    // Only trigger update if height actually changed
    if (constrainedGridUnits !== currentGridUnitsRef.current) {
      currentHeightRef.current = adjustedHeight;
      currentGridUnitsRef.current = constrainedGridUnits;
      console.log(`[AutoHeight] ✅ Triggering onHeightChange: ${constrainedGridUnits} units`);
      onHeightChange(constrainedGridUnits);
    } else {
      console.log(`[AutoHeight] ❌ No change needed`);
    }
  }, [onHeightChange, contentType, rowHeight, marginY, minHeight, maxHeight, enabled]);

  // Light debounce only for rapid fire changes
  const debouncedCalculateHeight = useMemo(
    () => debounce(calculateHeight, 50), // Much faster: 50ms instead of 16ms
    [calculateHeight]
  );

  // Measure content height based on type
  const measureContentHeight = useCallback((element: HTMLElement): number => {
    if (!element) {
      console.log(`[AutoHeight] ❌ No element provided to measureContentHeight`);
      return 0;
    }

    console.log(`[AutoHeight] Measuring ${contentType} element:`, element.className, `scrollHeight: ${element.scrollHeight}px`);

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
        // For mixed content, use scrollHeight (fastest measurement)
        return element.scrollHeight;
      }
    }
  }, [contentType]);

  // ResizeObserver callback with layout settling delay for width changes
  const handleResize = useCallback((entries: ResizeObserverEntry[]) => {
    for (const entry of entries) {
      const element = entry.target as HTMLElement;
      
      // For width changes, add small delay to let grid layout settle
      setTimeout(() => {
        const contentHeight = measureContentHeight(element);
        if (contentHeight > 0) {
          calculateHeight(contentHeight);
        }
      }, 100); // Let grid layout settle before measuring
    }
  }, [measureContentHeight, calculateHeight]);

  // Intersection Observer callback for performance optimization (non-blocking)
  const handleIntersection = useCallback((entries: IntersectionObserverEntry[]) => {
    for (const entry of entries) {
      // Only set to false if element is completely out of view, but don't block calculations
      const wasVisible = isVisibleRef.current;
      isVisibleRef.current = entry.isIntersecting || entry.intersectionRatio > 0.01;
      
      console.log(`[AutoHeight] Visibility changed: ${wasVisible} → ${isVisibleRef.current} (ratio: ${entry.intersectionRatio})`);
      
      // Trigger measurement when element becomes visible OR if it was already supposed to be visible
      if (isVisibleRef.current && containerRef.current) {
        const contentHeight = measureContentHeight(containerRef.current);
        if (contentHeight > 0) {
          calculateHeight(contentHeight);
        }
      }
    }
  }, [measureContentHeight, calculateHeight]);

  // Setup observers
  useEffect(() => {
    console.log(`[useAutoHeight] Setup useEffect for ${contentType}, enabled: ${enabled}, element: ${containerRef.current ? 'found' : 'null'}`);
    
    if (!enabled || !containerRef.current) {
      console.log(`[useAutoHeight] ❌ Setup aborted - enabled: ${enabled}, element: ${containerRef.current ? 'found' : 'null'}`);
      return;
    }

    const element = containerRef.current;

    // Setup ResizeObserver
    observerRef.current = new ResizeObserver(handleResize);
    observerRef.current.observe(element);

    // Temporarily disable IntersectionObserver - it was blocking measurements
    // intersectionObserverRef.current = new IntersectionObserver(
    //   handleIntersection,
    //   { 
    //     threshold: [0, 0.01],
    //     rootMargin: '200px'
    //   }
    // );
    // intersectionObserverRef.current.observe(element);

    // Initial measurement (immediate)
    const contentHeight = measureContentHeight(element);
    console.log(`[AutoHeight] Initial measurement for ${contentType}: ${contentHeight}px`);
    if (contentHeight > 0) {
      calculateHeight(contentHeight); // Direct call for immediate response
    } else {
      console.log(`[AutoHeight] ❌ Zero content height detected - will rely on ResizeObserver`);
    }

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
        observerRef.current = null;
      }
      if (intersectionObserverRef.current) {
        intersectionObserverRef.current.disconnect();
        intersectionObserverRef.current = null;
      }
      debouncedCalculateHeight.cancel();
    };
  }, [enabled, handleResize, handleIntersection, measureContentHeight, calculateHeight]);

  // Re-measure when dependencies change
  useEffect(() => {
    if (!enabled || !containerRef.current) return;

    // Reset to force update
    currentGridUnitsRef.current = -1;

    // Immediate re-measurement when dependencies change
    if (containerRef.current) {
      const contentHeight = measureContentHeight(containerRef.current);
      console.log(`[AutoHeight] Dependency change measurement: ${contentHeight}px`);
      if (contentHeight > 0) {
        calculateHeight(contentHeight);
      } else {
        console.log(`[AutoHeight] Zero content height on dependency change - will rely on ResizeObserver`);
      }
    }

  }, [enabled, measureContentHeight, calculateHeight, ...dependencies]);

  return {
    ref: containerRef,
    currentHeight: currentHeightRef.current,
    gridUnits: currentGridUnitsRef.current,
  };
};