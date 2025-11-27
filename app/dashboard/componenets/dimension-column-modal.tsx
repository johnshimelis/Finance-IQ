"use client";

import { ArrowUp, ArrowDown, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface DimensionColumnModalProps {
  isOpen: boolean;
  onClose: () => void;
  kpiName: string;
  dimensions: Array<{
    name: string;
    value: string;
    direction: "up" | "down";
    status: "positive" | "negative";
  }>;
}

export function DimensionColumnModal({
  isOpen,
  onClose,
  kpiName,
  dimensions,
}: DimensionColumnModalProps) {
  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 z-50 md:hidden"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 md:hidden flex items-end">
        <div className="w-full bg-white dark:bg-gray-800 rounded-t-lg max-h-[80vh] overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border">
            <h2 className="text-lg font-semibold text-foreground truncate">
              {kpiName}
            </h2>
            <button
              onClick={onClose}
              className="p-2 rounded-md hover:bg-muted transition-colors flex-shrink-0"
              aria-label="Close details"
            >
              <X className="h-5 w-5 text-muted-foreground" />
            </button>
          </div>

          {/* Content */}
          <div className="p-4 space-y-4 overflow-y-auto">
            {dimensions.map((dimension, index) => (
              <div
                key={index}
                className="p-4 border border-border rounded-lg bg-muted/50"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-foreground truncate">
                      {dimension.name}
                    </h3>
                  </div>
                  <div className="flex items-center space-x-3">
                    {/* Value */}
                    <span className="font-semibold text-lg text-foreground">
                      {dimension.value}
                    </span>

                    {/* Arrow Indicator */}
                    <div
                      className={cn(
                        "flex items-center justify-center w-8 h-8 rounded-full",
                        dimension.status === "positive"
                          ? "bg-[#0074C7]/10"
                          : "bg-red-100 dark:bg-red-900/20"
                      )}
                    >
                      {dimension.direction === "up" ? (
                        <ArrowUp
                          className={cn(
                            "h-4 w-4",
                            dimension.status === "positive"
                              ? "text-[#0074C7]"
                              : "text-red-600 dark:text-red-400"
                          )}
                        />
                      ) : (
                        <ArrowDown
                          className={cn(
                            "h-4 w-4",
                            dimension.status === "positive"
                              ? "text-[#0074C7]"
                              : "text-red-600 dark:text-red-400"
                          )}
                        />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-border">
            <button
              onClick={onClose}
              className="w-full py-3 px-4 bg-primary text-primary-foreground rounded-md font-medium"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
