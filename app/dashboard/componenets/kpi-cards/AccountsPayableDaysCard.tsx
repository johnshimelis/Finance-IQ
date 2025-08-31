import React from "react";
import { TrendingUp, TrendingDown } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface AccountsPayableDaysCardProps {
  value?: number;
  change?: number;
  sparkline?: number[];
}

export default function AccountsPayableDaysCard({
  value = 0,
  change = 0,
  sparkline = [0, 0, 0, 0, 0, 0],
}: AccountsPayableDaysCardProps) {
  const isPositive = change >= 0;
  
  // Render sparkline
  const renderSparkline = (values: number[]) => {
    if (!values || values.length < 2) {
      return <div className="w-full h-full bg-secondary rounded opacity-50" />;
    }

    // For flat line at 0
    return (
      <div className="w-full h-full relative">
        <svg 
          className="w-full h-full absolute inset-0" 
          preserveAspectRatio="none" 
          viewBox="0 0 100 20"
          aria-hidden
        >
          <line
            x1="0"
            y1="10"
            x2="100"
            y2="10"
            className="stroke-green-600"
            strokeWidth={1.5}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
    );
  };

  return (
    <Card className="h-full">
      <CardContent className="p-4 flex flex-col h-full">
        <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase mb-2">
          ACCOUNTS PAYABLE DAYS
        </div>
        <div className="text-2xl font-semibold text-foreground mb-2">
          {value} days
        </div>
        <div className="flex items-center gap-2 text-sm mb-3">
          <span className="text-muted-foreground">
            No change
          </span>
        </div>
        <div className="mt-auto flex-1 min-h-0">
          {renderSparkline(sparkline)}
        </div>
      </CardContent>
    </Card>
  );
}
