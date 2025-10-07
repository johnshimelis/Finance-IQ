"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { X, Filter, Eye, EyeOff } from "lucide-react";
import { useFilterSummary } from "../contexts/DashboardFilterContext";

interface DashboardFilterDisplayProps {
  onClearFilter?: () => void;
  onToggleFilter?: () => void;
  showToggle?: boolean;
  className?: string;
}

export default function DashboardFilterDisplay({
  onClearFilter,
  onToggleFilter,
  showToggle = false,
  className = "",
}: DashboardFilterDisplayProps) {
  const { isActive, description, type, selectedCount } = useFilterSummary();

  if (!isActive) {
    return null;
  }

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className="flex items-center gap-2">
        <Filter className="w-4 h-4 text-blue-600" />
        <span className="text-sm text-muted-foreground">{description}</span>
        <Badge variant="secondary" className="text-xs">
          {selectedCount} selected
        </Badge>
      </div>

      <div className="flex items-center gap-1">
        {showToggle && onToggleFilter && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleFilter}
            className="h-6 w-6 p-0"
          >
            <Eye className="w-3 h-3" />
          </Button>
        )}

        {onClearFilter && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearFilter}
            className="h-6 w-6 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
          >
            <X className="w-3 h-3" />
          </Button>
        )}
      </div>
    </div>
  );
}
