import React, { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { FeedbackButton } from "@/components/ui/feedback-button";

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
        <FeedbackButton
          feedbackType="component"
          targetId="current-period-header"
          targetName="Current Period header section"
          variant="ghost"
          size="sm"
          iconOnly
          className="h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors"
        />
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