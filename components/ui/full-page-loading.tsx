"use client";

import React, { useEffect, useState } from "react";
import { useOptimisticNavigation } from "@/app/context/OptimisticNavigationContext";
import { useLoading } from "@/app/context/LoadingContext";

export function FullPageLoading() {
  const { isNavigating } = useOptimisticNavigation();
  const { isLoading, loadingMessage } = useLoading();
  const [visible, setVisible] = useState(false);

  // Show loading if either navigation is happening OR data is loading
  const shouldShow = false;

  // const shouldShow = isNavigating || isLoading;

  useEffect(() => {
    // Small delay before showing the full-page loader to avoid flashing for very quick operations
    let timeout: NodeJS.Timeout;

    if (shouldShow) {
      timeout = setTimeout(() => {
        setVisible(true);
      }, 300);
    } else {
      // Add a small delay before hiding to ensure smooth transitions
      timeout = setTimeout(() => {
        setVisible(false);
      }, 100);
    }

    return () => {
      clearTimeout(timeout);
    };
  }, [shouldShow]);

  if (!visible && !shouldShow) return null;

  return (
    <div className="fixed inset-0 top-14 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center">
      <div className="flex flex-col items-center space-y-6">
        {/* Sophisticated loading animation with three dots */}
        <div className="relative w-16 h-16">
          {/* Outer ring */}
          <div className="absolute inset-0 rounded-full border-2 border-border"></div>

          {/* Animated ring */}
          <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#0074C7] border-r-[#59C1E8] animate-spin"></div>

          {/* Inner pulsing dots */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex gap-1">
              <div
                className="w-2.5 h-2.5 rounded-full bg-[#0074C7] animate-pulse"
                style={{ animationDelay: "0ms", animationDuration: "1500ms" }}
              ></div>
              <div
                className="w-2.5 h-2.5 rounded-full bg-[#59C1E8] animate-pulse"
                style={{ animationDelay: "150ms", animationDuration: "1500ms" }}
              ></div>
              <div
                className="w-2.5 h-2.5 rounded-full bg-[#FFC615] animate-pulse"
                style={{ animationDelay: "300ms", animationDuration: "1500ms" }}
              ></div>
            </div>
          </div>

          {/* Subtle shadow */}
          <div className="absolute inset-0 rounded-full shadow-lg opacity-20"></div>
        </div>

        {/* Loading text - only show if there's a custom message */}
        {loadingMessage && (
          <div className="text-center">
            <p className="font-medium text-foreground tracking-wide text-lg">
              {loadingMessage}
            </p>
            <div className="flex justify-center mt-2 gap-1">
              <div
                className="w-1 h-1 rounded-full bg-[#0074C7] animate-bounce"
                style={{ animationDelay: "0ms" }}
              ></div>
              <div
                className="w-1 h-1 rounded-full bg-[#59C1E8] animate-bounce"
                style={{ animationDelay: "100ms" }}
              ></div>
              <div
                className="w-1 h-1 rounded-full bg-[#FFC615] animate-bounce"
                style={{ animationDelay: "200ms" }}
              ></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
