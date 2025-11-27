"use client";

import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  useFinanceData,
  type DimensionColumnConfig,
} from "../contexts/FinanceDataContext";
import ReportDimensionRow from "./ReportDimensionRow";

interface ReportColumnDropdownProps {
  tableType: "balanceSheet" | "incomeStatement";
  className?: string;
}

export default function ReportColumnDropdown({
  tableType,
  className = "",
}: ReportColumnDropdownProps) {
  const {
    getDimensionColumns,
    setDimensionColumnType,
    setDimensionColumnValues,
    clearDimensionColumns,
  } = useFinanceData();

  const [isOpen, setIsOpen] = useState(false);
  const [stagedDimensionColumns, setStagedDimensionColumns] =
    useState<DimensionColumnConfig>({
      dimensionType: null,
      selectedValues: [],
    });

  const dropdownRef = useRef<HTMLDivElement>(null);

  // Get current column configuration
  const dimensionColumns = getDimensionColumns(tableType);

  // Calculate hasDimensionColumns early
  const hasDimensionColumns =
    dimensionColumns.dimensionType &&
    dimensionColumns.selectedValues.length > 0;

  // Initialize staged state from context when dropdown opens
  useEffect(() => {
    if (isOpen) {
      setStagedDimensionColumns(getDimensionColumns(tableType));
    }
  }, [isOpen, getDimensionColumns, tableType]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Staged change handlers
  const handleStagedColumnChange = (
    type: string,
    values: { id: string; name: string }[]
  ) => {
    if (values.length > 0) {
      setStagedDimensionColumns({
        dimensionType: type as any,
        selectedValues: values,
      });
    } else if (stagedDimensionColumns.dimensionType === type) {
      setStagedDimensionColumns({ dimensionType: null, selectedValues: [] });
    }
  };

  const handleApply = () => {
    // Apply staged dimension columns
    if (stagedDimensionColumns.dimensionType) {
      setDimensionColumnType(tableType, stagedDimensionColumns.dimensionType);
      setDimensionColumnValues(
        tableType,
        stagedDimensionColumns.selectedValues
      );
    } else {
      clearDimensionColumns(tableType);
    }

    setIsOpen(false);
  };

  const handleCancel = () => {
    setIsOpen(false);
    // Staged changes are discarded
  };

  return (
    <div className={cn("relative", className)} ref={dropdownRef}>
      {/* Column Button */}
      <Button
        type="button"
        variant="outline"
        draggable={false}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsOpen(!isOpen);
        }}
        onMouseDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onDragStart={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        className={cn(
          "h-10 px-4 gap-2 border-[#0074C7]/20 hover:border-[#0074C7]/40 transition-all",
          hasDimensionColumns && "border-[#0074C7] bg-[#0074C7]/5"
        )}
      >
        <div className="flex items-center gap-2">
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2h2a2 2 0 002-2z"
            />
          </svg>
          <span className="text-sm font-medium">Columns</span>
          {hasDimensionColumns && (
            <span className="bg-[#0074C7] text-white text-xs px-2 py-0.5 rounded-full">
              {dimensionColumns.selectedValues.length}
            </span>
          )}
          <svg
            className={cn(
              "w-4 h-4 transition-transform",
              isOpen && "rotate-180"
            )}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </div>
      </Button>

      {/* Dropdown Content */}
      {isOpen && (
        <div
          className="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 w-[400px] max-w-[calc(100vw-2rem)] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-50 overflow-visible min-h-fit"
          onMouseDown={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
          draggable={false}
        >
          {/* Header */}
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Column Configuration
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Select a dimension type and values to add as columns. Only one
              dimension type can be active at a time.
            </p>
          </div>

          {/* Content */}
          <div
            className="p-4 pb-12"
            onMouseDown={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
            draggable={false}
          >
            <div
              className="space-y-3"
              onMouseDown={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
              draggable={false}
            >
              <ReportDimensionRow
                dimensionType="accounts"
                label="Accounts"
                selectedValues={
                  stagedDimensionColumns.dimensionType === "accounts"
                    ? stagedDimensionColumns.selectedValues
                    : []
                }
                onValuesChange={(vals) =>
                  handleStagedColumnChange("accounts", vals)
                }
                mode="column"
              />
              <ReportDimensionRow
                dimensionType="classes"
                label="Classes"
                selectedValues={
                  stagedDimensionColumns.dimensionType === "classes"
                    ? stagedDimensionColumns.selectedValues
                    : []
                }
                onValuesChange={(vals) =>
                  handleStagedColumnChange("classes", vals)
                }
                mode="column"
              />
              <ReportDimensionRow
                dimensionType="departments"
                label="Departments"
                selectedValues={
                  stagedDimensionColumns.dimensionType === "departments"
                    ? stagedDimensionColumns.selectedValues
                    : []
                }
                onValuesChange={(vals) =>
                  handleStagedColumnChange("departments", vals)
                }
                mode="column"
              />
              <ReportDimensionRow
                dimensionType="locations"
                label="Locations"
                selectedValues={
                  stagedDimensionColumns.dimensionType === "locations"
                    ? stagedDimensionColumns.selectedValues
                    : []
                }
                onValuesChange={(vals) =>
                  handleStagedColumnChange("locations", vals)
                }
                mode="column"
              />
              <ReportDimensionRow
                dimensionType="subsidiaries"
                label="Subsidiaries"
                selectedValues={
                  stagedDimensionColumns.dimensionType === "subsidiaries"
                    ? stagedDimensionColumns.selectedValues
                    : []
                }
                onValuesChange={(vals) =>
                  handleStagedColumnChange("subsidiaries", vals)
                }
                mode="column"
              />
            </div>
          </div>

          {/* Footer with Apply/Cancel buttons */}
          <div
            className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50"
            onMouseDown={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
            draggable={false}
          >
            <div
              className="flex justify-end gap-2"
              onMouseDown={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
              draggable={false}
            >
              <Button
                type="button"
                variant="outline"
                draggable={false}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleCancel();
                }}
                className="px-4 py-2"
              >
                Cancel
              </Button>
              <Button
                type="button"
                draggable={false}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleApply();
                }}
                className="px-4 py-2 bg-[#0074C7] hover:bg-[#0074C7]/90 text-white"
              >
                Apply
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
