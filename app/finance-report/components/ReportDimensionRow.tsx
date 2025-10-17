"use client";

import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { useFinanceData } from "../contexts/FinanceDataContext";

interface TableItem {
  id: string;
  name: string;
}

interface ReportDimensionRowProps {
  dimensionType: string;
  label: string;
  selectedValues: { id: string; name: string }[];
  onValuesChange: (values: { id: string; name: string }[]) => void;
  mode: "column";
}

export default function ReportDimensionRow({
  dimensionType,
  label,
  selectedValues,
  onValuesChange,
  mode,
}: ReportDimensionRowProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [items, setItems] = useState<TableItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<TableItem[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { rawFinancialData } = useFinanceData();
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Extract dimension values from raw financial data
  useEffect(() => {
    if (!rawFinancialData || Object.keys(rawFinancialData).length === 0) {
      console.log(
        `ReportDimensionRow [${dimensionType}]: No rawFinancialData available`
      );
      setItems([]);
      return;
    }

    const allItems: TableItem[] = [];
    const seen = new Set<string>();

    // Map dimension types to actual field names in the data
    const fieldNameMap: Record<string, string> = {
      accounts: "account_name",
      classes: "class_name",
      departments: "department_name",
      locations: "location_name",
      subsidiaries: "subsidiary_name",
    };

    const fieldName = fieldNameMap[dimensionType];
    if (!fieldName) {
      console.log(
        `ReportDimensionRow [${dimensionType}]: Unknown dimension type`
      );
      return;
    }

    try {
      Object.values(rawFinancialData).forEach((periodData) => {
        if (!Array.isArray(periodData)) {
          console.log(
            `ReportDimensionRow [${dimensionType}]: Period data is not an array:`,
            periodData
          );
          return;
        }

        periodData.forEach((item) => {
          if (!item || typeof item !== "object") return;

          const value = item[fieldName];

          if (
            value &&
            typeof value === "string" &&
            value.trim() !== "" &&
            !seen.has(value)
          ) {
            seen.add(value);
            allItems.push({
              id: value,
              name: value,
            });
          }
        });
      });

      setItems(allItems.sort((a, b) => a.name.localeCompare(b.name)));

      // Debug logging
      console.log(`ReportDimensionRow [${dimensionType}]:`, {
        fieldName,
        totalItems: allItems.length,
        sampleItems: allItems.slice(0, 3),
        rawDataKeys: Object.keys(rawFinancialData),
        firstPeriodData: Object.values(rawFinancialData)[0]?.slice(0, 2),
        allFieldNames: Object.values(rawFinancialData)[0]?.[0]
          ? Object.keys(Object.values(rawFinancialData)[0][0])
          : [],
      });
    } catch (error) {
      console.error(
        `ReportDimensionRow [${dimensionType}]: Error processing data:`,
        error
      );
      setError("Error processing dimension data");
    }
  }, [rawFinancialData, dimensionType]);

  // Filter items based on search term
  useEffect(() => {
    if (!searchTerm) {
      setFilteredItems(items);
    } else {
      const filtered = items.filter((item) => {
        return item.name.toLowerCase().includes(searchTerm.toLowerCase());
      });
      setFilteredItems(filtered);
    }
  }, [searchTerm, items]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleItemToggle = (item: TableItem) => {
    const isSelected = selectedValues.some((v) => v.id === item.id);

    if (isSelected) {
      // Remove item
      const newValues = selectedValues.filter((v) => v.id !== item.id);
      onValuesChange(newValues);
    } else {
      // Add item
      const newValues = [...selectedValues, item];
      onValuesChange(newValues);
    }
  };

  const handleSelectAll = () => {
    onValuesChange([...filteredItems]);
  };

  const handleClearAll = () => {
    onValuesChange([]);
  };

  const isAllSelected =
    filteredItems.length > 0 &&
    filteredItems.every((item) => selectedValues.some((v) => v.id === item.id));

  return (
    <div
      className="space-y-2"
      onMouseDown={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      draggable={false}
    >
      <div
        className="flex items-center justify-between"
        onMouseDown={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        draggable={false}
      >
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
          {label}
        </label>
        <div className="flex gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            draggable={false}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleSelectAll();
            }}
            disabled={filteredItems.length === 0}
            className="text-xs px-2 py-1 h-6"
          >
            Select All
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            draggable={false}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleClearAll();
            }}
            disabled={selectedValues.length === 0}
            className="text-xs px-2 py-1 h-6"
          >
            Clear All
          </Button>
        </div>
      </div>

      <div
        className="relative"
        ref={dropdownRef}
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
            setIsDropdownOpen(!isDropdownOpen);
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
            "w-full justify-between text-left",
            selectedValues.length > 0 && "border-[#0074C7] bg-[#0074C7]/5"
          )}
        >
          <span className="truncate">
            {selectedValues.length === 0
              ? `Select ${label.toLowerCase()}...`
              : `${selectedValues.length} selected`}
          </span>
          <svg
            className={cn(
              "w-4 h-4 transition-transform",
              isDropdownOpen && "rotate-180"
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
        </Button>

        {isDropdownOpen && (
          <div
            className="absolute z-[200] w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg"
            onMouseDown={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
            draggable={false}
          >
            <div
              className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-2 space-y-2"
              onMouseDown={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
              draggable={false}
            >
              <Input
                placeholder={`Search ${label.toLowerCase()}...`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="h-8"
                onMouseDown={(e) => e.preventDefault()}
                onDragStart={(e) => e.preventDefault()}
                draggable={false}
              />
              <div className="flex justify-between text-xs text-gray-500">
                <span>
                  {filteredItems.length}{" "}
                  {filteredItems.length === 1 ? "item" : "items"}
                </span>
                {isAllSelected && (
                  <span className="text-[#0074C7]">All selected</span>
                )}
              </div>
            </div>
            <div
              className="max-h-48 overflow-y-auto"
              onMouseDown={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
              draggable={false}
            >
              {loading ? (
                <div className="p-3 text-center text-sm text-gray-500">
                  Loading...
                </div>
              ) : error ? (
                <div className="p-3 text-center text-sm text-red-500">
                  {error}
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="p-3 text-center text-sm text-gray-500">
                  No {label.toLowerCase()} found
                </div>
              ) : (
                filteredItems.map((item) => {
                  const isSelected = selectedValues.some(
                    (v) => v.id === item.id
                  );
                  return (
                    <div
                      key={item.id}
                      className="flex items-center space-x-2 p-2 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer"
                      onClick={() => handleItemToggle(item)}
                      onMouseDown={(e) => e.preventDefault()}
                      onDragStart={(e) => e.preventDefault()}
                      draggable={false}
                    >
                      <Checkbox
                        checked={isSelected}
                        onChange={() => handleItemToggle(item)}
                        className="flex-shrink-0"
                        onMouseDown={(e) => e.preventDefault()}
                        onDragStart={(e) => e.preventDefault()}
                        draggable={false}
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300 truncate">
                        {item.name}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
