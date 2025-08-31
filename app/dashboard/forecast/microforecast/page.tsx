"use client";

import React, { Suspense, useState } from "react";
import { ArrowLeft, Search, BarChart3, Clock, ChevronUp, ChevronDown } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import ForecastDrawer from "../components/ForecastDrawer";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useMicroforecast } from "../hooks/useMicroforecast";

function MicroforecastContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Get the microforecast parameters from URL params
  const title = searchParams.get("title") || "Microforecast Details";
  const category = searchParams.get("category") || "Unknown Category";
  const startDate = searchParams.get("startDate") || "Unknown Date";
  const from = searchParams.get("from") || "forecast"; // Track where user came from

  // Use the microforecast hook
  const {
    microforecastData,
    isLoading,
    error,
    lastFetched,
    refreshData,
    updateScenario,
    filterDataBySearch,
    generateChartData,
  } = useMicroforecast({
    title,
    category,
    startDate,
  });

  // Add state for drawer functionality
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedCellData, setSelectedCellData] = useState<{
    accountName: string;
    accountType: string;
    period: string;
    value: number;
    isHistorical: boolean;
  } | null>(null);

  // Add search functionality
  const [searchQuery, setSearchQuery] = useState("");
  const [isFooterExpanded, setIsFooterExpanded] = useState(false); // Toggle for footer expansion

  // Filter data based on search query
  const filteredData = filterDataBySearch(searchQuery, microforecastData)?.financialData || [];

  const handleGoBack = () => {
    // Navigate back based on where the user came from
    console.log('🔙 Going back from:', from)
    
    if (from === "roadmap") {
      console.log('📍 Navigating to roadmap')
      router.push("/dashboard/forecast?view=roadmap");
    } else if (from === "microforecast-drawer") {
      console.log('📍 Navigating to microforecast drawer')
      router.push("/dashboard/forecast?view=forecast&overlay=microforecast");
    } else {
      // Default fallback to forecast page
      console.log('📍 Navigating to default forecast page')
      router.push("/dashboard/forecast");
    }
  };

  // Handle search input change
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  // Toggle footer expansion
  const handleToggleFooter = () => {
    setIsFooterExpanded(!isFooterExpanded);
    console.log('🔄 Toggling footer expansion:', !isFooterExpanded);
  };

  // Handle cell click with data from hook
  const handleCellClick = (itemName: string, category: string, monthIndex: number, value: number) => {
    if (!microforecastData) return;

    const allPeriods = microforecastData.timeline.flatMap(({ year, months }) => 
      months.map(month => `${month} ${year}`)
    );
    const period = allPeriods[monthIndex];
    const isHistorical = monthIndex < Math.floor(allPeriods.length / 2);

    setSelectedCellData({
      accountName: itemName,
      accountType: category,
      period,
      value,
      isHistorical,
    });
    setIsDrawerOpen(true);
  };

  // Generate chart data using hook
  const getChartData = () => {
    if (!selectedCellData || !microforecastData) return [];
    return generateChartData(selectedCellData.accountName, microforecastData);
  };

  // Show loading state
  if (isLoading) {
    return (
      <div className="flex h-screen bg-muted">
        <div className="w-16 bg-white border-r border-border flex flex-col sticky left-0 z-50">
          <div className="p-4 border-b border-border">
            <button
              onClick={handleGoBack}
              className="flex items-center justify-center w-8 h-8 text-muted-foreground hover:text-foreground hover:bg-secondary rounded transition-colors"
              title="Go back"
            >
              <ArrowLeft size={20} />
            </button>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading microforecast data...</p>
          </div>
        </div>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="flex h-screen bg-muted">
        <div className="w-16 bg-white border-r border-border flex flex-col sticky left-0 z-50">
          <div className="p-4 border-b border-border">
            <button
              onClick={handleGoBack}
              className="flex items-center justify-center w-8 h-8 text-muted-foreground hover:text-foreground hover:bg-secondary rounded transition-colors"
              title="Go back"
            >
              <ArrowLeft size={20} />
            </button>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center">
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
  if (!microforecastData) {
    return (
      <div className="flex h-screen bg-muted">
        <div className="w-16 bg-white border-r border-border flex flex-col sticky left-0 z-50">
          <div className="p-4 border-b border-border">
            <button
              onClick={handleGoBack}
              className="flex items-center justify-center w-8 h-8 text-muted-foreground hover:text-foreground hover:bg-secondary rounded transition-colors"
              title="Go back"
            >
              <ArrowLeft size={20} />
            </button>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-muted-foreground mb-4">No microforecast data available</p>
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

  const totalMonths = microforecastData.timeline.reduce((acc, curr) => acc + curr.months.length, 0);
  const cellWidth = 80; // Fixed cell width

  return (
    <div className="flex h-screen bg-muted">
      {/* Fixed Sidebar */}
      <div className="w-16 bg-white border-r border-border flex flex-col sticky left-0 z-50">
        <div className="p-4 border-b border-border">
          <button
            onClick={handleGoBack}
            className="flex items-center justify-center w-8 h-8 text-muted-foreground hover:text-foreground hover:bg-secondary rounded transition-colors"
            title="Go back"
          >
            <ArrowLeft size={20} />
          </button>
        </div>
      </div>




      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Fixed Header */}
        <div className="bg-white border-b border-border p-6 w-full">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-light text-foreground truncate max-w-xs">
              {title}
            </h1>
            <div className="flex items-center gap-2 flex-shrink-0 ml-4">
              <button className="flex items-center gap-2 px-3 py-1.5 text-sm border border-border rounded hover:bg-muted transition-colors whitespace-nowrap">
                <BarChart3 className="h-4 w-4" />
                <span>Preview</span>
              </button>
            </div>
          </div>
          
          {/* Divider */}
          <div className="flex justify-center my-4">
            <div className="flex-1 border-t border-border"></div>
            <div className="px-4"></div>
            <div className="flex-1 border-t border-border"></div>
          </div>
          
          {/* Info row */}
          <div className="flex justify-between items-center text-sm text-muted-foreground">
            <div className="truncate max-w-md">
              Starting <strong>{startDate}</strong> in <strong>Main Forecast and 3 Scenarios</strong>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0 ml-4">
              <span>Category:</span>
              <span className="font-medium">{category}</span>
            </div>
          </div>
        </div>




        {/* Spreadsheet Body */}
        <div className="flex-1 overflow-hidden">
          <div className="h-full flex flex-col">
            {/* Table Container with proper scroll setup */}
            <div className="flex-1 overflow-auto" style={{ height: 'calc(100vh - 200px)' }}>
              <div className="">
                <table className="w-full border-collapse" style={{ minWidth: `${256 + totalMonths * cellWidth}px` }}>
                  <thead className="sticky top-0  bg-white z-50" style={{ position: 'sticky', top: 0 }}>
                    {/* Year Row */}
                    <tr className="sticky top-0 z-50 bg-white">
                        <th
                            className="w-64 p-4 border-r border-border bg-white sticky top-0 left-0 z-60 shadow-sm"
                            style={{ position: 'sticky', top: 0, left: 0 }}
                            >
                            <div className="flex items-center gap-2 sticky top-0 left-0 z-60">
                                <Search className="h-4 w-4 text-muted-foreground" />
                                <input
                                type="text"
                                placeholder="Type here to search..."
                                className="flex-1 border-none outline-none text-sm"
                                value={searchQuery}
                                onChange={handleSearchChange}
                                />
                            </div>
                        </th>

                      {microforecastData.timeline.map(({ year, months }) => (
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
                      <th className="w-64 p-4 border-r border-border bg-white sticky left-0 shadow-sm" style={{ position: 'sticky', left: 0 }}></th>
                      {microforecastData.timeline.flatMap(({ year, months }) =>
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
                    {filteredData.map((section: any, sectionIdx: number) => (
                      <React.Fragment key={sectionIdx}>
                        {/* Section Header Row */}
                        <tr className="bg-muted border-b border-border">
                          <td className="w-64 p-4 font-medium text-foreground sticky left-0 bg-muted shadow-sm">
                            {section.category}
                          </td>
                          {microforecastData.timeline.flatMap(({ year, months }) =>
                            months.map((month, idx) => (
                              <td key={`${year}-${month}-${idx}`} className="border-border p-4 text-center" style={{ width: `${cellWidth}px` }}>
                                {/* Empty header cells */}
                              </td>
                            ))
                          )}
                        </tr>

                        
                        
                        {/* Section Items */}
                        {section.items.map((item: any, itemIdx: number) => (
                          <tr key={itemIdx} className="border-b border-border hover:bg-muted transition-colors">
                            <td className="w-64 p-4 text-sm text-foreground sticky left-0 bg-card shadow-sm">
                              <div className="flex items-center justify-between">
                                <span className="truncate">{item.name}</span>
                                <div className="flex items-center gap-1">
                                  {item.hasIcon && (
                                    <button className="p-1 hover:bg-secondary rounded">
                                      <Clock className="h-3 w-3 text-muted-foreground" />
                                    </button>
                                  )}
                                  {item.hasExpand && (
                                    <button className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:text-blue-300 underline">
                                      Expand
                                    </button>
                                  )}
                                </div>
                              </div>
                            </td>
                            {microforecastData.timeline.flatMap(({ year, months }) =>
                              months.map((month, idx) => {
                                const valueIndex = microforecastData.timeline.findIndex(t => t.year === year) * 12 + idx;
                                const value = item.values[valueIndex] || 0;
                                return (
                                  <td 
                                    key={`${year}-${month}-${idx}`} 
                                    className="border-r border-border p-4 text-center cursor-pointer hover:bg-blue-200 transition-colors" 
                                    style={{ width: `${cellWidth}px` }}
                                    onClick={() => handleCellClick(item.name, section.category, valueIndex, value)}
                                    title="Click to view details"
                                  >
                                    <span className={`transition-number ${value < 0 ? 'text-red-600 dark:text-red-400' : 'text-foreground'}`}>
                                      {value.toLocaleString()}
                                    </span>
                                  </td>
                                );
                              })
                            )}
                          </tr>
                        ))}
                      </React.Fragment>
                    ))}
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
                <div className="flex justify-between items-center gap-2">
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
              {microforecastData.timeline.flatMap(({ year, months }) =>
                months.map((month, idx) => {
                  const cashValues = [
                    -3813, -7625, -11438, -19000, -22813, -26625, -34188, -38000,
                    -41813, -45625, -53188, -57000, -60813, -64625, -72188, -76000
                  ];
                  return (
                    <td 
                      key={`${year}-${month}-${idx}`} 
                      className="text-sm text-center border-r border-border p-4"
                      style={{ width: `${cellWidth}px` }}
                    >
                      <span className="text-red-600 dark:text-red-400 font-medium">-Br {Math.abs(cashValues[idx] || 0).toLocaleString()}</span>
                    </td>
                  );
                })
              )}
            </tr>
            {isFooterExpanded && (
              <>
                <tr className="border-b border-gray-100">
                  <td className="w-64 p-4 border-r border-border bg-white sticky left-0 z-20" style={{ width: '256px', minWidth: '256px', maxWidth: '256px' }}>
                    <strong className="text-sm">Operating Profit Margin</strong>
                  </td>
                  {microforecastData.timeline.flatMap(({ year, months }) =>
                    months.map((month, idx) => {
                      const marginValues = [
                        15.2, 14.8, 16.1, 15.9, 15.5, 16.3, 15.7, 16.0,
                        15.4, 15.8, 16.2, 15.6, 15.9, 16.1, 15.3, 15.7
                      ];
                      return (
                        <td 
                          key={`${year}-${month}-${idx}`} 
                          className="text-sm text-center border-r border-border p-4"
                          style={{ width: `${cellWidth}px` }}
                        >
                          <span className="text-green-600 dark:text-green-400 font-medium">{marginValues[idx] || 0}%</span>
                        </td>
                      );
                    })
                  )}
                </tr>
                <tr>
                  <td className="w-64 p-4 border-r border-border bg-white sticky left-0 z-20" style={{ width: '256px', minWidth: '256px', maxWidth: '256px' }}>
                    <strong className="text-sm">Gross Profit</strong>
                  </td>
                  {microforecastData.timeline.flatMap(({ year, months }) =>
                    months.map((month, idx) => {
                      const grossProfitValues = [
                        125000, 132000, 128000, 135000, 130000, 138000, 133000, 136000,
                        131000, 134000, 137000, 132000, 135000, 136000, 130000, 133000
                      ];
                      return (
                        <td 
                          key={`${year}-${month}-${idx}`} 
                          className="text-sm text-center border-r border-border p-4"
                          style={{ width: `${cellWidth}px` }}
                        >
                          <span className="text-blue-600 dark:text-blue-400 font-medium">Br {(grossProfitValues[idx] || 0).toLocaleString()}</span>
                        </td>
                      );
                    })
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

      {/* Forecast Drawer */}
      <ForecastDrawer
        isOpen={isDrawerOpen}
        onOpenChange={setIsDrawerOpen}
        selectedCellData={selectedCellData}
        chartData={selectedCellData ? getChartData() : []}
        tabType="profit-loss"
        allPeriods={microforecastData.timeline.flatMap(({ year, months }) => months.map(month => `${month} ${year}`))}
        historicalPeriods={microforecastData.timeline.filter(({ year }) => year === '2024').flatMap(({ year, months }) => months.map(month => `${month} ${year}`))} // Only 2024 as historical
      />
    </div>
  );
}

export default function MicroforecastPage() {
  return (
    <Suspense fallback={
      <div className="flex h-screen bg-muted items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading microforecast...</p>
        </div>
      </div>
    }>
      <MicroforecastContent />
    </Suspense>
  );
}