"use client";

import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import DataFiltersDropdown from "../board/components/DataFiltersDropdown";
import { FeedbackButton } from "@/components/ui/feedback-button";

interface MobileControlsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  children?: React.ReactNode;
  datePicker?: React.ReactNode;
  tableType?: "incomeStatement" | "balanceSheet" | "cashFlow" | "kpiDashboard";
}

export function MobileControlsDrawer({
  isOpen,
  onClose,
  children,
  datePicker,
  tableType = "kpiDashboard",
}: MobileControlsDrawerProps) {
  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
          onClick={onClose}
        />
      )}

      {/* Drawer */}
      <div
        className={cn(
          "fixed right-0 top-0 h-full w-96 bg-white dark:bg-gray-800 border-l border-border z-50 transform transition-transform duration-300 ease-in-out md:hidden",
          isOpen ? "translate-x-0" : "translate-x-full"
        )}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border">
            <h2 className="text-lg font-semibold text-foreground">Controls</h2>
            <button
              onClick={onClose}
              className="p-2 rounded-md hover:bg-muted transition-colors"
              aria-label="Close controls"
            >
              <X className="h-5 w-5 text-muted-foreground" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 p-4 space-y-6 overflow-y-auto">
            {/* Date Selection */}
            {datePicker && (
              <div className="space-y-3">
                <h3 className="text-sm font-medium text-foreground">
                  Date Selection
                </h3>
                {datePicker}
              </div>
            )}

            {/* Data Filters */}
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-foreground">
                Data Filters
              </h3>
              <DataFiltersDropdown tableType={tableType} />
            </div>

            {/* Column Configuration removed for mobile drawer */}

            {/* Feedback Buttons */}
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-foreground">Feedback</h3>
              <div className="space-y-2">
                <FeedbackButton
                  feedbackType="component"
                  targetId="date-selecting-component"
                  targetName="date selecting component"
                  variant="outline"
                  size="sm"
                  className="w-full justify-start"
                />
                <FeedbackButton
                  feedbackType="component"
                  targetId="filter-selector-component"
                  targetName="filter selector component"
                  variant="outline"
                  size="sm"
                  className="w-full justify-start"
                />
              </div>
            </div>

            {/* Custom children */}
            {children}
          </div>
        </div>
      </div>
    </>
  );
}
