"use client";

import { useState } from "react";
import { ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
import ColumnConfigDropdown from "../board/components/ColumnConfigDropdown";

interface FilterOptionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedShowing: string;
  onShowingChange: (value: string) => void;
  selectedCompare: string;
  onCompareChange: (value: string) => void;
  totalAlerts: number;
}

export function FilterOptionsModal({
  isOpen,
  onClose,
  selectedShowing,
  onShowingChange,
  selectedCompare,
  onCompareChange,
  totalAlerts,
}: FilterOptionsModalProps) {
  const [showingFilter, setShowingFilter] = useState(false);
  const [compareFilter, setCompareFilter] = useState(false);

  const showingOptions = [
    "All KPIs",
    "Profitability",
    "Liquidity",
    "Efficiency",
    "Cash Flow",
    "Growth",
  ];

  const compareOptions = ["Target", "Previous Period", "Next Period"];

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 z-50 md:hidden"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 border-t border-border z-50 md:hidden rounded-t-lg">
        <div className="p-4">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-foreground">
              Filter Options
            </h2>
            <button
              onClick={onClose}
              className="p-2 rounded-md hover:bg-muted transition-colors"
              aria-label="Close filters"
            >
              <X className="h-5 w-5 text-muted-foreground" />
            </button>
          </div>

          {/* Filter Controls */}
          <div className="space-y-6 overflow-y-auto flex-1">
            {/* Showing Filter */}
            <div className="space-y-3">
              <label className="text-sm font-medium text-foreground">
                Showing:
              </label>
              <div className="relative">
                <button
                  className="w-full flex items-center justify-between p-3 border border-border rounded-md bg-white dark:bg-gray-800"
                  onClick={() => setShowingFilter(!showingFilter)}
                >
                  <span className="text-sm">{selectedShowing}</span>
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </button>

                {showingFilter && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 border border-border rounded-md shadow-lg z-10 max-h-48 overflow-y-auto">
                    {showingOptions.map((option) => (
                      <button
                        key={option}
                        className={cn(
                          "w-full px-3 py-2 text-sm text-left hover:bg-muted transition-colors",
                          selectedShowing === option && "bg-muted font-medium"
                        )}
                        onClick={() => {
                          onShowingChange(option);
                          setShowingFilter(false);
                        }}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Compare Filter */}
            <div className="space-y-3">
              <label className="text-sm font-medium text-foreground">
                Comparing with:
              </label>
              <div className="relative">
                <button
                  className="w-full flex items-center justify-between p-3 border border-border rounded-md bg-white dark:bg-gray-800"
                  onClick={() => setCompareFilter(!compareFilter)}
                >
                  <span className="text-sm">{selectedCompare}</span>
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </button>

                {compareFilter && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 border border-border rounded-md shadow-lg z-10 max-h-48 overflow-y-auto">
                    {compareOptions.map((option) => (
                      <button
                        key={option}
                        className={cn(
                          "w-full px-3 py-2 text-sm text-left hover:bg-muted transition-colors",
                          selectedCompare === option && "bg-muted font-medium"
                        )}
                        onClick={() => {
                          onCompareChange(option);
                          setCompareFilter(false);
                        }}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Column Configuration */}
            <div className="space-y-3">
              <label className="text-sm font-medium text-foreground">
                Columns:
              </label>
              <ColumnConfigDropdown tableType="kpiDashboard" />
            </div>

            {/* Alerts */}
            {totalAlerts > 0 && (
              <div className="flex items-center space-x-2 text-red-500 p-3 bg-red-50 dark:bg-red-900/20 rounded-md">
                <div className="h-2 w-2 rounded-full bg-red-500"></div>
                <span className="text-sm font-medium">
                  {totalAlerts} alert{totalAlerts !== 1 ? "s" : ""}
                </span>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-3 mt-6 pt-4 border-t border-border">
            <button
              onClick={onClose}
              className="flex-1 py-2 px-4 bg-primary text-primary-foreground rounded-md font-medium"
            >
              Apply Filters
            </button>
            <button
              onClick={onClose}
              className="flex-1 py-2 px-4 border border-border rounded-md font-medium"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
