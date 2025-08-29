"use client";

import { useOptimisticNavigation } from "@/app/context/OptimisticNavigationContext";
import { HtmlHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface NavigationWrapperProps extends HtmlHTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  showLoadingState?: boolean;
}

/**
 * Wrapper component that provides navigation-aware loading states.
 * Can be used to fade out content during navigation or show loading indicators.
 */
export function NavigationWrapper({ 
  children, 
  showLoadingState = false,
  className,
  ...props 
}: NavigationWrapperProps) {
  const { isNavigating } = useOptimisticNavigation();

  return (
    <div 
      className={cn(
        "transition-opacity duration-200",
        {
          "opacity-50": isNavigating && showLoadingState,
          "opacity-100": !isNavigating || !showLoadingState
        },
        className
      )} 
      {...props}
    >
      {children}
    </div>
  );
}