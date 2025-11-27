"use client";

import React, { useState } from "react";
import { Search, ChevronUp, BarChart3, Microscope } from "lucide-react";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";
import { useRouter } from "next/navigation";
import FiscalRangePicker from "./FiscalRangePicker";
import { ChevronDown } from "lucide-react";
import ScenariosDropdown from "./ScenariosDropdown";
import { useRoadmap } from "../hooks/useRoadmap";

interface RoadmapProps {
  onViewChange?: (view: any) => void;
  activeView?: string;
}

const Roadmap: React.FC<RoadmapProps> = ({
  onViewChange,
  activeView = "forecast",
}) => {
  const router = useRouter();
  
  // All hooks must be called at the top level, before any conditional returns
  const [selectedScenario, setSelectedScenario] = useState<string>('base-case');
  const [searchQuery, setSearchQuery] = useState("");
  const [category, setCategory] = useState("All Categories");
  const [selectedFiscalMonth, setSelectedFiscalMonth] = useState("Mar");
  const [selectedFiscalYear, setSelectedFiscalYear] = useState("2024/2025");
  const [isFiscalRangePickerOpen, setIsFiscalRangePickerOpen] = useState(false);
  const [showInactiveItems, setShowInactiveItems] = useState(true); // Toggle for inactive items
  const [isFooterExpanded, setIsFooterExpanded] = useState(false); // Toggle for footer expansion
  
  // Use the roadmap hook
  const {
    roadmapData,
    timeline,
    categories,
    isLoading,
    error,
    lastFetched,
    refreshData,
    updateScenario,
    filterDataBySearch,
    filterDataByCategory,
    getUniqueCategories,
  } = useRoadmap({
    scenario: selectedScenario,
  });
  
  // Add scenario selection handler
  const onScenarioSelect = (scenario: string) => {
    setSelectedScenario(scenario);
    console.log('📊 Scenario selected:', scenario);
    updateScenario(scenario);
  };

  // Debug logging for category changes
  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newCategory = e.target.value;
    console.log('📂 Category changed from', category, 'to', newCategory);
    setCategory(newCategory);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const handleFiscalDateSelect = (year: string, month: string) => {
    setSelectedFiscalYear(year);
    setSelectedFiscalMonth(month);
    setIsFiscalRangePickerOpen(false);
  };

  // Toggle inactive items visibility
  const handleToggleInactiveItems = () => {
    setShowInactiveItems(!showInactiveItems);
    console.log('🔄 Toggling inactive items:', !showInactiveItems);
  };

  // Toggle footer expansion
  const handleToggleFooter = () => {
    setIsFooterExpanded(!isFooterExpanded);
    console.log('🔄 Toggling footer expansion:', !isFooterExpanded);
  };

  // Show loading state
  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col h-full bg-muted">
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading roadmap data...</p>
          </div>
        </div>
      </div>
    );
  }




  // Show error state
  if (error) {
    return (
      <div className="flex-1 flex flex-col h-full bg-muted">
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <p className="text-red-600 dark:text-red-400 mb-4">Error loading data: {error}</p>
            <button
              onClick={refreshData}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Show no data state
  if (!roadmapData) {
    return (
      <div className="flex-1 flex flex-col h-full bg-muted">
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <p className="text-muted-foreground mb-4">No roadmap data available</p>
            <button
              onClick={refreshData}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Refresh
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Calculate total months for width consistency
  const totalMonths = timeline.reduce((acc, curr) => acc + curr.months.length, 0);
  const cellWidth = 80; // Fixed cell width

  // Filter data based on search query and category
  const filteredData = filterDataBySearch(searchQuery, roadmapData);
  const categoryFilteredData = filterDataByCategory(category, filteredData);

  // Filter by active/inactive status
  const finalFilteredData = showInactiveItems 
    ? categoryFilteredData 
    : Object.fromEntries(
        Object.entries(categoryFilteredData || {}).filter(([title, itemData]) => {
          // Consider items as "active" if they are forecasted or have recent activity
          const isActive = itemData.isForecasted || 
                          (itemData.isHistorical && new Date(itemData.endDate) > new Date('2024-12-31'));
          return isActive;
        })
      );

  // Debug logging for filtering
  console.log('📊 Current category:', category, 'Show inactive:', showInactiveItems, 'Filtered items:', Object.keys(finalFilteredData || {}).length, 'Total items:', Object.keys(roadmapData || {}).length);


  // Function to handle dot clicks and redirect to microforecast page
  const handleDotClick = (title: string, category: string, startDate: string) => {
    const params = new URLSearchParams({
      title: title,
      category: category,
      startDate: startDate,
      from: "roadmap"
    });
    router.push(`/dashboard/forecast/microforecast?${params.toString()}`);
  };




  return (
    <div className="flex-1 flex flex-col h-full bg-muted">
      {/* Header Layout */}
      <div className="flex flex-col bg-white border-b border-border p-4">
        <div className="px-6">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-bold text-foreground">Business Roadmap</h2>
            <div className="flex items-center gap-4">
              <ScenariosDropdown onScenarioSelect={onScenarioSelect} selectedScenario={selectedScenario} />
            </div>
          </div>
          
          {/* Divider */}
          <div className="flex justify-center my-4">
            <div className="flex-1 border-t border-border"></div>
            <div className="px-4"></div>
            <div className="flex-1 border-t border-border"></div>
          </div>
          
          {/* Filters */}
          <div className="flex justify-between items-center gap-6 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <span>Showing</span>
              <select
                id="category-select"
                value={category}
                onChange={handleCategoryChange}
                className="px-2 py-1 text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:text-blue-300 border-none bg-transparent cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 rounded"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <span>Rolling from</span>

              <div className="relative">
              <button
                type="button"
                onClick={() => setIsFiscalRangePickerOpen(!isFiscalRangePickerOpen)}
                className="action action-link action-link--dashed smart-text-button flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground px-2 py-1 rounded border-border hover:border-gray-400 transition-colors"
              >
                {selectedFiscalMonth} {selectedFiscalYear.split('/')[1]}
                <ChevronDown className="h-3 w-3" />
              </button>
              <FiscalRangePicker
                isOpen={isFiscalRangePickerOpen}
                onClose={() => setIsFiscalRangePickerOpen(false)}
                onDateSelect={handleFiscalDateSelect}
                selectedYear={selectedFiscalYear}
                selectedMonth={selectedFiscalMonth}
              />
            </div>


            </div>
          </div>
        </div>
      </div>





      {/* Body */}
      <div className="flex-1 overflow-hidden">
        <div className="h-full flex flex-col">
          {/* Table Container with proper scroll setup */}
          <div className="flex-1 overflow-auto" style={{ height: 'calc(100vh - 200px)' }}>
            <div className="min-w-max" style={{ minWidth: `${256 + totalMonths * cellWidth}px` }}>
              <table className="w-full border-collapse" style={{ minWidth: `${256 + totalMonths * cellWidth}px` }}>
                <thead className="sticky top-0 z-30 bg-white" style={{ position: 'sticky', top: 0 }}>
                  {/* Year Row */}
                  <tr className="sticky top-0 z-30 bg-white">
                    <th
                      className="w-64 p-4 border-r border-border bg-white sticky top-0 left-0 z-40 shadow-sm"
                      style={{ position: 'sticky', top: 0, left: 0 }}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 flex-1">
                          <Search className="h-4 w-4 text-muted-foreground" />
                          <input 
                            type="text" 
                            placeholder="Search..." 
                            className="flex-1 border-none outline-none text-sm"
                            value={searchQuery}
                            onChange={handleSearchChange}
                          />
                        </div>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button 
                                type="button" 
                                className={`p-1 rounded transition-colors ${
                                  showInactiveItems 
                                    ? 'bg-blue-100 text-blue-600 dark:text-blue-400 hover:bg-blue-200' 
                                    : 'hover:bg-secondary text-muted-foreground'
                                }`}
                                onClick={handleToggleInactiveItems}
                                title={showInactiveItems ? "hide inactive microforecasts" : "view inactive microforecasts"}
                              >
                                <span className="relative inline-flex h-5 w-5 items-center justify-center">
                                  <Microscope 
                                    className={
                                      "h-5 w-5 flex-shrink-0 transition-all duration-200 -scale-x-100"
                                    } 
                                  />
                                  {!showInactiveItems && (
                                    <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                                      <span className="block h-0.5 w-6 bg-current -rotate-45 rounded" />
                                    </span>
                                  )}
                                </span>
                              </button>
                            </TooltipTrigger>
                            <TooltipContent>
                              {showInactiveItems ? 'hide inactive microforecasts' : 'view inactive microforecasts'}
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    </th>
                    {timeline.map(({ year, months }) => (
                      <th 
                        key={year}
                        className="border-r border-border text-center text-sm font-semibold py-2 bg-white"
                        colSpan={months.length}
                        style={{ width: `${months.length * cellWidth}px` }}
                      >
                        {year}
                      </th>
                    ))}
                  </tr>


                  
                  {/* Month Row */}
                  <tr>
                    <th className="w-64 p-4 border-r border-border bg-white sticky left-0 z-40 shadow-sm" style={{ position: 'sticky', left: 0 }}></th>
                    {timeline.flatMap(({ year, months }) =>
                      months.map((month, idx) => (
                        <th
                          key={`${year}-${month}-${idx}`}
                          className="border-r border-border text-center text-xs py-1 bg-white"
                          style={{ width: `${cellWidth}px` }}
                        >
                          {month}
                        </th>
                      ))
                    )}
                  </tr>
                </thead>
                


                
                <tbody>
                  {/* Dynamic rows based on data structure */}
                  {Object.entries(finalFilteredData || {}).reduce((acc, [title, itemData]) => {
                    const category = itemData.category;
                    
                    // Check if we need to add a category header
                    if (!acc.some(row => row.type === 'category' && row.category === category)) {
                      acc.push({
                        type: 'category',
                        category: category,
                        key: `category-${category}`
                      });
                    }
                    
                    // Add the item row
                    acc.push({
                      type: 'item',
                      title: title,
                      data: itemData,
                      key: `item-${title}`
                    });
                    
                    return acc;
                  }, [] as Array<{type: 'category' | 'item', category?: string, title?: string, data?: any, key: string}>).map((row) => {
                    if (row.type === 'category') {
                      return (
                        <tr key={row.key} className="hover:bg-muted transition-colors duration-200 border-b border-border">
                          <td className="w-64 p-4 border-r border-border bg-muted sticky left-0 shadow-sm">
                            <div className="flex items-end">
                              <strong className="text-foreground truncate">{row.category}</strong>
                            </div>
                          </td>
                          {timeline.flatMap(({ year, months }) =>
                            months.map((month, idx) => (
                              <td key={`${year}-${month}-${idx}`} className="border-border p-0" style={{ width: `${cellWidth}px` }}>
                                {/* Empty cell for category row */}
                              </td>
                            ))
                          )}
                        </tr>
                      );
                    } else {
                      const itemData = row.data;
                      const colorClass = itemData.color === 'purple' ? 'purple' : 
                                       itemData.color === 'blue' ? 'blue' : 
                                       itemData.color === 'teal' ? 'teal' : 
                                       itemData.color === 'green' ? 'green' : 
                                       itemData.color === 'red' ? 'red' : 'blue';
                      
                      return (
                        <tr key={row.key} className={`hover:bg-${colorClass}-50 transition-colors duration-200 border-b border-border group ${
                          !itemData.isForecasted && new Date(itemData.endDate) <= new Date('2024-12-31') ? 'opacity-60' : ''
                        }`}>
                          <td className="w-64 p-4 border-r border-border bg-white sticky left-0 shadow-sm">
                            <div className="flex items-center justify-between">
                              <span className="text-sm text-foreground" title={row.title}>{row.title}</span>
                              {!itemData.isForecasted && new Date(itemData.endDate) <= new Date('2024-12-31') && (
                                <span className="text-xs text-muted-foreground bg-secondary px-2 py-1 rounded">Inactive</span>
                              )}
                            </div>
                          </td>
                          {timeline.flatMap(({ year, months }) =>
                            months.map((month, idx) => {
                              const currentPeriod = `${month} ${year}`;
                              const isInRange = itemData.value.some((v: any) => v.period === currentPeriod);
                              
                              return (
                                <td key={`${year}-${month}-${idx}`} className="border-border p-0 relative" style={{ width: `${cellWidth}px`, height: '48px' }}>
                                  {/* Background color for cells in range - always visible */}
                                  {isInRange && (
                                    <div 
                                      className={`absolute inset-0 bg-${colorClass}-100 opacity-60`}
                                      style={{ zIndex: 0 }}
                                    />
                                  )}
                                  
                                  {/* Timeline bar - only visible on hover */}
                                  {isInRange && (
                                    <div 
                                      className={`absolute top-1/2 transform -translate-y-1/2 h-2 bg-${colorClass}-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-200`}
                                      style={{
                                        left: month === itemData.startDate.split(' ')[0] ? '20%' : '0%',
                                        width: month === itemData.endDate.split(' ')[0] ? '80%' : '100%',
                                        zIndex: 0
                                      }}
                                    />
                                  )}
                                  
                                  {/* Connected line between dots - only visible on hover */}
                                  {isInRange && (
                                    <div 
                                      className={`absolute top-1/2 transform -translate-y-1/2 h-0.5 bg-${colorClass}-500 opacity-0 group-hover:opacity-100 transition-opacity duration-200`}
                                      style={{
                                        left: '50%',
                                        width: '100%',
                                        zIndex: 0
                                      }}
                                    />
                                  )}
                                  
                                  {/* Circular dot in the middle of each cell - only visible on hover */}
                                  {isInRange && (
                                    <div 
                                      className={`absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-3 h-3 bg-${colorClass}-500 rounded-full border-2 border-white shadow-sm opacity-0 group-hover:opacity-100 transition-opacity duration-200 cursor-pointer hover:scale-110`}
                                      style={{ zIndex: 0 }}
                                      onClick={() => handleDotClick(row.title!, itemData.category, itemData.startDate)}
                                    />
                                  )}
                                </td>
                              );
                            })
                          )}
                        </tr>
                      );
                    }
                  })}
                                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Footer - commented out for now */}
      {/*
      <div className="bg-white border-t border-border sticky bottom-0 z-10" style={{ overflowX: 'auto', maxWidth: '100vw' }}>
        <div style={{ minWidth: `${256 + totalMonths * cellWidth}px` }}>
        <table className="w-full border-collapse table-fixed" style={{ minWidth: `${256 + totalMonths * cellWidth}px` }}>
          <tbody>
            <tr className="border-b border-gray-100">
              <td className="w-64 p-4 border-r border-border bg-white sticky left-0 z-20" style={{ width: '256px', minWidth: '256px', maxWidth: '256px' }}>
                <div className="flex  justify-between items-center gap-2">
                  <strong className="text-sm">Cash on Hand</strong>
                  <button 
                    className="p-1 hover:bg-secondary rounded transition-colors"
                    onClick={handleToggleFooter}
                    title={isFooterExpanded ? "Collapse footer" : "Expand footer"}
                  >
                    {isFooterExpanded ? (
                      <ChevronDown className="h-3 w-3 text-muted-foreground" />
                    ) : (
                      <ChevronUp className="h-3 w-3 text-muted-foreground" />
                    )}
                  </button>
                </div>
              </td>
              {timeline.flatMap(({ year, months }) =>
                months.map((month, idx) => (
                  <td 
                    key={`${year}-${month}-${idx}`} 
                    className="text-sm text-center border-r border-border p-4"
                    style={{ width: `${cellWidth}px` }}
                  >
                    <span className="text-red-600 dark:text-red-400 font-medium">Br 50,000</span>
                  </td>
                ))
              )}
            </tr>
            {isFooterExpanded && (
              <>
                <tr className="border-b border-gray-100">
                  <td className="w-64 p-4 border-r border-border bg-white sticky left-0 z-20" style={{ width: '256px', minWidth: '256px', maxWidth: '256px' }}>
                    <strong className="text-sm">Operating Profit Margin</strong>
                  </td>
                  {timeline.flatMap(({ year, months }) =>
                    months.map((month, idx) => (
                      <td 
                        key={`${year}-${month}-${idx}`} 
                        className="text-sm text-center border-r border-border p-4"
                        style={{ width: `${cellWidth}px` }}
                      >
                        <span className="text-green-600 dark:text-green-400 font-medium">30%</span>
                      </td>
                    ))
                  )}
                </tr>
                <tr>
                  <td className="w-64 p-4 border-r border-border bg-white sticky left-0 z-20" style={{ width: '256px', minWidth: '256px', maxWidth: '256px' }}>
                    <strong className="text-sm">Gross Profit</strong>
                  </td>
                  {timeline.flatMap(({ year, months }) =>
                    months.map((month, idx) => (
                      <td 
                        key={`${year}-${month}-${idx}`} 
                        className="text-sm text-center border-r border-border p-4"
                        style={{ width: `${cellWidth}px` }}
                      >
                        <span className="text-blue-600 dark:text-blue-400 font-medium">Br 300,000</span>
                      </td>
                    ))
                  )}
                </tr>
              </>
            )}
          </tbody>
        </table>
        </div>
      </div>
      */}


    </div>
  );
};

export default Roadmap;