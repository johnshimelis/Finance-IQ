"use client";

import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Settings, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface EditComponentProps {
  className?: string;
  forceOpen?: boolean;
}

export default function EditComponent({
  className = "",
  forceOpen = false,
}: EditComponentProps) {
  const [isOpen, setIsOpen] = useState(forceOpen);
  const [title, setTitle] = useState("");
  const [hideDefaultTitles, setHideDefaultTitles] = useState(false);
  const [timeframe, setTimeframe] = useState<"month" | "quarter" | "year">("month");
  const [selectedMonth] = useState("September 2025");
  const [companyFilter, setCompanyFilter] = useState("All companies");
  const [financialStatements, setFinancialStatements] = useState("Both Financial Statements");
  const [showThisMonth, setShowThisMonth] = useState(false);
  
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Update isOpen when forceOpen changes
  useEffect(() => {
    setIsOpen(forceOpen);
  }, [forceOpen]);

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

  const handleSave = () => {
    // Handle save logic here
    console.log("Saving changes", {
      title,
      hideDefaultTitles,
      timeframe,
      selectedMonth,
      companyFilter,
      financialStatements,
      showThisMonth
    });
    setIsOpen(false);
  };

  const handleCancel = () => {
    setIsOpen(false);
  };

  const charactersRemaining = 300 - title.length;

  return (
    <div className={cn("relative", className)} ref={dropdownRef}>
      {/* Settings Button */}
      <Button
        variant="outline"
        onClick={() => setIsOpen(!isOpen)}
        className="h-10 px-4 gap-2 border-gray-300 hover:border-gray-400 transition-all"
      >
        <Settings className="w-4 h-4" />
        <ChevronDown
          className={cn("w-4 h-4 transition-transform", isOpen && "rotate-180")}
        />
      </Button>

      {/* Dropdown Content */}
      {isOpen && (
        <>
          {/* Mobile Backdrop */}
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
            onClick={() => setIsOpen(false)}
          />

          {/* Dropdown Content */}
          <div className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[calc(100vw-2rem)] max-w-[400px] bg-white border border-gray-200 rounded-lg shadow-lg z-50 overflow-visible min-h-fit md:absolute md:top-full md:left-1/2 md:transform md:-translate-x-1/2 md:translate-y-0 md:mt-2 md:w-[400px] md:max-w-[calc(100vw-2rem)]">
            <div className="p-6 space-y-6">
              {/* Header */}
              <h2 className="text-lg font-semibold text-gray-900">
                Edit component
              </h2>

              {/* Financials title section */}
              <div className="space-y-4">
                <h3 className="text-sm font-medium text-gray-900">
                  Financials title
                </h3>
                
                {/* Add a title (optional) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-sm text-gray-700">
                      Add a title (optional)
                    </label>
                    <span className="text-xs text-gray-500">
                      {charactersRemaining} characters remaining
                    </span>
                  </div>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter title"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                    maxLength={300}
                  />
                </div>

                {/* Hide default financial statement titles */}
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="hideDefaultTitles"
                    checked={hideDefaultTitles}
                    onChange={(e) => setHideDefaultTitles(e.target.checked)}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <label 
                    htmlFor="hideDefaultTitles"
                    className="text-sm text-gray-700"
                  >
                    Hide default financial statement titles
                  </label>
                </div>
              </div>

              <hr className="border-gray-200" />

              {/* Show section */}
              <div className="space-y-3">
                <h3 className="text-sm font-medium text-gray-900">Show</h3>
                <div className="flex space-x-2">
                  <button
                    type="button"
                    onClick={() => setTimeframe("month")}
                    className={cn(
                      "px-3 py-1.5 text-sm font-medium rounded-md transition-colors",
                      timeframe === "month"
                        ? "bg-blue-100 text-blue-700"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    )}
                  >
                    Month
                  </button>
                  <button
                    type="button"
                    onClick={() => setTimeframe("quarter")}
                    className={cn(
                      "px-3 py-1.5 text-sm font-medium rounded-md transition-colors",
                      timeframe === "quarter"
                        ? "bg-blue-100 text-blue-700"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    )}
                  >
                    Quarter
                  </button>
                  <button
                    type="button"
                    onClick={() => setTimeframe("year")}
                    className={cn(
                      "px-3 py-1.5 text-sm font-medium rounded-md transition-colors",
                      timeframe === "year"
                        ? "bg-blue-100 text-blue-700"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    )}
                  >
                    Year
                  </button>
                </div>
                
                {/* Month selection */}
                <div className="text-sm text-gray-900 font-medium">
                  {selectedMonth}
                </div>
              </div>

              {/* Company filter section */}
              <div className="space-y-3">
                <h3 className="text-sm font-medium text-gray-900">
                  Company filter
                </h3>
                
                {/* All companies dropdown */}
                <div className="space-y-2">
                  <div className="text-sm text-gray-700">{companyFilter}</div>
                  <div className="relative">
                    <select 
                      value={companyFilter}
                      onChange={(e) => setCompanyFilter(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md appearance-none focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                    >
                      <option>All companies</option>
                      <option>Company A</option>
                      <option>Company B</option>
                      <option>Company C</option>
                    </select>
                    <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                      <ChevronDown className="w-4 h-4 text-gray-400" />
                    </div>
                  </div>
                </div>

                {/* Both Financial Statements dropdown */}
                <div className="space-y-2">
                  <div className="text-sm text-gray-700">{financialStatements}</div>
                  <div className="relative">
                    <select 
                      value={financialStatements}
                      onChange={(e) => setFinancialStatements(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md appearance-none focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                    >
                      <option>Both Financial Statements</option>
                      <option>Income Statement Only</option>
                      <option>Balance Sheet Only</option>
                    </select>
                    <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                      <ChevronDown className="w-4 h-4 text-gray-400" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Columns/Rows table */}
              <div className="border border-gray-200 rounded-md overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50">
                      <th className="px-4 py-2 text-left font-medium text-gray-700 border-r border-gray-200">
                        Columns
                      </th>
                      <th className="px-4 py-2 text-left font-medium text-gray-700">
                        Rows
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t border-gray-200">
                      <td className="px-4 py-2 border-r border-gray-200">
                        <div className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            id="thisMonth"
                            checked={showThisMonth}
                            onChange={(e) => setShowThisMonth(e.target.checked)}
                            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                          />
                          <label 
                            htmlFor="thisMonth"
                            className="text-gray-700"
                          >
                            This month
                          </label>
                        </div>
                      </td>
                      <td className="px-4 py-2 text-gray-700">
                        {/* Empty cell for rows */}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Save changes and Cancel Buttons */}
            <div className="flex justify-end gap-2 p-4 border-t border-gray-200">
              <Button
                variant="outline"
                onClick={handleCancel}
                className="h-9 px-4"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                className="h-9 px-4 bg-blue-600 hover:bg-blue-700 text-white"
              >
                Save changes
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}