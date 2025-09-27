import React, { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

interface CurrentPeriodProps {
  className?: string;
}

export default function CurrentPeriod({ className }: CurrentPeriodProps) {
  // Get current date for display
  const getCurrentPeriod = () => {
    const now = new Date();
    const month = now.toLocaleDateString('en-US', { month: 'long' });
    const year = now.getFullYear();
    return `${month} ${year}`;
  };

  return (
    <div className={cn("text-right", className)}>
      <div className="flex items-center justify-end gap-2 mb-1">
        <div className="text-sm text-muted-foreground">
          Current Period
        </div>
      </div>
      <div className="text-lg font-semibold text-foreground">
        {getCurrentPeriod()}
      </div>
    </div>
  );
}