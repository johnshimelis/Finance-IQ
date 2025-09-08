"use client";

import { cn } from "@/lib/utils";

interface LoadingProps {
  size?: "sm" | "md" | "lg";
  text?: string;
  className?: string;
}

export function Loading({
  size = "md",
  text = "Loading...",
  className = "",
}: LoadingProps) {
  const sizeClasses = {
    sm: "w-8 h-8",
    md: "w-12 h-12",
    lg: "w-16 h-16",
  };

  const dotSizeClasses = {
    sm: "w-1.5 h-1.5",
    md: "w-2 h-2",
    lg: "w-2.5 h-2.5",
  };

  const textSizeClasses = {
    sm: "text-sm",
    md: "text-base",
    lg: "text-lg",
  };

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-6",
        className
      )}
    >
      {/* Sophisticated loading animation */}
      <div className={cn("relative", sizeClasses[size])}>
        {/* Outer ring */}
        <div className="absolute inset-0 rounded-full border-2 border-border"></div>

        {/* Animated ring */}
        <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#0074C7] border-r-[#59C1E8] animate-spin"></div>

        {/* Inner pulsing dots */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex gap-1">
            <div
              className={cn(
                "rounded-full bg-[#0074C7] animate-pulse",
                dotSizeClasses[size]
              )}
              style={{ animationDelay: "0ms", animationDuration: "1500ms" }}
            ></div>
            <div
              className={cn(
                "rounded-full bg-[#59C1E8] animate-pulse",
                dotSizeClasses[size]
              )}
              style={{ animationDelay: "150ms", animationDuration: "1500ms" }}
            ></div>
            <div
              className={cn(
                "rounded-full bg-[#FFC615] animate-pulse",
                dotSizeClasses[size]
              )}
              style={{ animationDelay: "300ms", animationDuration: "1500ms" }}
            ></div>
          </div>
        </div>

        {/* Subtle shadow */}
        <div className="absolute inset-0 rounded-full shadow-lg opacity-20"></div>
      </div>

      {/* Elegant text with subtle animation */}
      {/* {text && (
        <div className="text-center">
          <p className={cn(
            "font-medium text-[#081D40] tracking-wide animate-pulse",
            textSizeClasses[size]
          )} style={{ animationDuration: '2000ms' }}>
            {text}
          </p>
          <div className="flex justify-center mt-2 gap-1">
            <div className="w-1 h-1 rounded-full bg-[#0074C7] animate-bounce" style={{ animationDelay: '0ms' }}></div>
            <div className="w-1 h-1 rounded-full bg-[#59C1E8] animate-bounce" style={{ animationDelay: '100ms' }}></div>
            <div className="w-1 h-1 rounded-full bg-[#FFC615] animate-bounce" style={{ animationDelay: '200ms' }}></div>
          </div>
        </div>
      )} */}
    </div>
  );
}

export function LoadingScreen({
  text = "Loading...",
  className = "",
}: {
  text?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "min-h-screen bg-gradient-to-br from-muted/30 via-background to-muted/20 flex items-center justify-center p-4",
        className
      )}
    >
      <div className="text-center">
        <Loading size="lg" text={text} />

        {/* Subtle background pattern */}
        <div className="absolute inset-0 opacity-5 pointer-events-none">
          <div
            className="w-full h-full"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23081D40' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='1'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
            }}
          ></div>
        </div>
      </div>
    </div>
  );
}
