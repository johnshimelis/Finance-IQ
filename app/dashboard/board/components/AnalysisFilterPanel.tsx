"use client";

import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Filter,
  X,
  Settings,
  ChevronDown,
  Check,
  Eye,
  EyeOff,
} from "lucide-react";
import { useAnalysisFilter } from "../contexts/AnalysisFilterContext";
import MultiSelectTableValueSelector from "./MultiSelectTableValueSelector";
import { cn } from "@/lib/utils";

interface AnalysisFilterPanelProps {
  tableType: "incomeStatement" | "balanceSheet" | "cashFlow";
  className?: string;
}

// Define available columns for each table type
const getAvailableColumns = (
  tableType: "incomeStatement" | "balanceSheet" | "cashFlow"
) => {
  const baseColumns = [
    { id: "account_name", label: "Account Name", defaultVisible: true },
    { id: "amount", label: "Amount", defaultVisible: true },
    { id: "previous_amount", label: "Previous Amount", defaultVisible: true },
    { id: "variance", label: "Variance", defaultVisible: true },
    { id: "variance_percent", label: "Variance %", defaultVisible: true },
  ];

  if (tableType === "incomeStatement") {
    return [
      ...baseColumns,
      { id: "account_type", label: "Account Type", defaultVisible: false },
      { id: "subsidiary", label: "Subsidiary", defaultVisible: false },
    ];
  } else if (tableType === "balanceSheet") {
    return [
      ...baseColumns,
      { id: "account_type", label: "Account Type", defaultVisible: false },
      { id: "subsidiary", label: "Subsidiary", defaultVisible: false },
      { id: "current_assets", label: "Current Assets", defaultVisible: false },
    ];
  } else {
    // cashFlow
    return [
      ...baseColumns,
      { id: "activity_type", label: "Activity Type", defaultVisible: false },
      { id: "subsidiary", label: "Subsidiary", defaultVisible: false },
    ];
  }
};

export default function AnalysisFilterPanel({
  tableType,
  className = "",
}: AnalysisFilterPanelProps) {
  const {
    currentFilter,
    setCurrentFilter,
    clearFilter,
    isFilterActive,
    getFilterDescription,
    columnSelections,
    setColumnSelection,
    resetColumnSelections,
  } = useAnalysisFilter();

  const [isFilterSelectorOpen, setIsFilterSelectorOpen] = useState(false);
  const [isColumnSelectorOpen, setIsColumnSelectorOpen] = useState(false);

  const availableColumns = getAvailableColumns(tableType);
  const currentColumnSelection = columnSelections[tableType];

  const handleFilterValuesChange = (values: { id: string; name: string }[]) => {
    if (currentFilter) {
      setCurrentFilter({
        ...currentFilter,
        selectedValues: values,
      });
    } else {
      // Create new filter with default type
      setCurrentFilter({
        type: "accounts",
        selectedValues: values,
      });
    }
  };

  const handleFilterTypeChange = (
    type: "accounts" | "classes" | "departments" | "locations" | "subsidiaries"
  ) => {
    if (currentFilter) {
      setCurrentFilter({
        ...currentFilter,
        type,
        selectedValues: [], // Clear selections when type changes
      });
    } else {
      setCurrentFilter({
        type,
        selectedValues: [],
      });
    }
  };

  const handleColumnToggle = (columnId: string) => {
    const isCurrentlyVisible = currentColumnSelection[columnId] || false;
    setColumnSelection(tableType, columnId, !isCurrentlyVisible);
  };

  const handleResetColumns = () => {
    resetColumnSelections(tableType);
  };

  const visibleColumnsCount = Object.values(currentColumnSelection).filter(
    Boolean
  ).length;
  const totalColumnsCount = availableColumns.length;

  return (
    <Card className={cn("mb-4 border-[#0074C7]/20", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-[#081D40] flex items-center gap-2">
            <Filter className="w-5 h-5 text-[#0074C7]" />
            Filters & Columns
          </CardTitle>
          <div className="flex items-center gap-2">
            {isFilterActive && (
              <Badge
                variant="secondary"
                className="bg-[#0074C7]/10 text-[#0074C7]"
              >
                {getFilterDescription()}
              </Badge>
            )}
            <Badge variant="outline" className="text-xs">
              {visibleColumnsCount}/{totalColumnsCount} columns
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Filter Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium text-[#081D40]">Data Filters</h4>
            {isFilterActive && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilter}
                className="h-6 px-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <X className="w-3 h-3 mr-1" />
                Clear
              </Button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {/* Filter Type Selector */}
            <div className="flex items-center gap-2">
              <select
                value={currentFilter?.type || "accounts"}
                onChange={(e) => handleFilterTypeChange(e.target.value as any)}
                className="px-3 py-1.5 text-sm border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring bg-background text-foreground"
              >
                <option value="accounts">Account</option>
                <option value="classes">Class</option>
                <option value="departments">Department</option>
                <option value="locations">Location</option>
                <option value="subsidiaries">Subsidiary</option>
              </select>
            </div>

            {/* Filter Value Selector */}
            <div className="relative">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsFilterSelectorOpen(!isFilterSelectorOpen)}
                className="h-8 px-3"
              >
                <Filter className="w-4 h-4 mr-1" />
                Select Values
                <ChevronDown className="w-4 h-4 ml-1" />
              </Button>

              {isFilterSelectorOpen && (
                <div className="absolute left-0 top-full mt-1 z-50 w-96">
                  <MultiSelectTableValueSelector
                    type={currentFilter?.type || "accounts"}
                    selectedValues={currentFilter?.selectedValues || []}
                    onValuesSelect={handleFilterValuesChange}
                    useFinancialDataSource={true}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Column Selection Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium text-[#081D40]">
              Visible Columns
            </h4>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetColumns}
              className="h-6 px-2 text-xs text-[#0074C7] hover:text-[#0074C7] hover:bg-[#0074C7]/10"
            >
              Reset
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {availableColumns.map((column) => {
              const isVisible = currentColumnSelection[column.id] || false;
              return (
                <div
                  key={column.id}
                  className="flex items-center space-x-2 p-2 rounded-md hover:bg-muted/50 cursor-pointer"
                  onClick={() => handleColumnToggle(column.id)}
                >
                  <div className="flex items-center space-x-2">
                    {isVisible ? (
                      <Eye className="w-4 h-4 text-green-600" />
                    ) : (
                      <EyeOff className="w-4 h-4 text-gray-400" />
                    )}
                    <span
                      className={cn(
                        "text-sm",
                        isVisible ? "text-foreground" : "text-muted-foreground"
                      )}
                    >
                      {column.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
