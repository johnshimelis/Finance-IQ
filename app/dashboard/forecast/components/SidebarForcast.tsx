"use client";

import React, { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import MicroForecasts from './MicroForecasts'
import { 
  TrendingUp, 
  BarChart3, 
  Settings,
  ChevronLeft,
  ChevronRight,
  Play,
  X,
  Microscope
} from "lucide-react";
import ForecastControls from './ForecastControls'
import { useForecastSettings } from '../hooks/useForecastSettings'

export type ForecastView = "forecast" | "roadmap" | "microforecast" | "scenarios" | "generate-forecast";

interface SidebarForcastProps {
  onViewChange?: (view: ForecastView) => void;
  activeView?: ForecastView;
  activeOverlay?: ForecastView | null; // Add this to track overlay state
  previousView?: ForecastView; // Add this to track the previous view
  userId?: string;
  onForecastGenerated?: (data: any) => void;
  onForecastMethodChange?: (method: 'growth' | 'moving_average' | 'linear_regression' | 'seasonal') => void;
  isLoading?: boolean;
  hasFinancialData?: boolean; // New prop to check if historical data is available
  dataSource?: 'supabase' | 'netsuite' | 'loading' | 'none' | 'forecast'; // New prop to track data source
  onSidebarExpandedChange?: (expanded: boolean) => void;
}

interface RecentHistory {
  lastforecast: string;
  methodUsed: string;
  numberOfMonths: string;
  method: string;
  months: number;
  icon: string; 
  description: string;
}

export default function SidebarForcast({
  onViewChange,
  activeView = "forecast",
  activeOverlay = null,
  previousView = "forecast",
  userId,
  onForecastGenerated,
  onForecastMethodChange,
  isLoading,
  hasFinancialData = false,
  dataSource = 'none',
  onSidebarExpandedChange
}: SidebarForcastProps) {
  // Use the forecast settings hook
  const { getRecentHistory } = useForecastSettings()
  
  const [isExpanded, setIsExpanded] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const forecastPanelRef = useRef<HTMLDivElement>(null);

  // Animate settings panel when it becomes active
  useEffect(() => {
    if (activeOverlay === "generate-forecast") {
      setIsSettingsOpen(true);
    } else {
      setIsSettingsOpen(false);
    }
  }, [activeOverlay]);

  // Handle settings button click - toggle the panel
  const handleSettingsClick = () => {
    if (activeOverlay === "generate-forecast") {
      // If settings is already open, close it
      handleSettingsClose();
    } else {
      // If settings is not open, open it
      handleViewChange("generate-forecast");
    }
  };


  
  // Get recent history from forecast settings (replaces hardcoded values)
  const recentHistory: RecentHistory = getRecentHistory();
    // lastforecast: "2024-01-15",
    // methodUsed: "Statistical",
    // numberOfMonths: "12",
    // method: "Growth Rate",
    // months: 12,
    // icon: "��",
    // description: "Last forecast generated"
  // };

  // Notify parent component when sidebar expanded state changes
  useEffect(() => {
    if (onSidebarExpandedChange) {
      onSidebarExpandedChange(isExpanded);
    }
  }, [isExpanded, onSidebarExpandedChange]);

  const handleViewChange = (view: ForecastView) => {
    if (onViewChange) {
      onViewChange(view);
    }
  };

  const handleSettingsClose = () => {
    setIsSettingsOpen(false);
    // Wait for animation to complete before closing
    setTimeout(() => {
      handleViewChange(previousView);
    }, 300);
  };

  const handleMicroforecastClose = () => {
    // Wait for animation to complete before closing
    setTimeout(() => {
      handleViewChange(previousView);
    }, 300);
  };

  // Handle click outside to close forecast panel
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        activeOverlay === "generate-forecast" &&
        forecastPanelRef.current &&
        !forecastPanelRef.current.contains(event.target as Node)
      ) {
        // Check if click is not on the sidebar itself
        const sidebar = document.querySelector('[data-sidebar="main"]');
        if (sidebar && !sidebar.contains(event.target as Node)) {
          // Additional check: don't close if clicking on dropdown content
          const dropdownContent = document.querySelector('[data-radix-popper-content-wrapper]');
          if (dropdownContent && dropdownContent.contains(event.target as Node)) {
            return; // Don't close if clicking on dropdown
          }
          
          // Don't close if clicking on select trigger or content
          const selectElements = document.querySelectorAll('[data-radix-select-trigger], [data-radix-select-content]');
          for (const element of selectElements) {
            if (element.contains(event.target as Node)) {
              return; // Don't close if clicking on select elements
            }
          }
          
          handleSettingsClose();
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [activeOverlay, onViewChange]);

  const menuItems = [
    {
      key: "forecast" as ForecastView,
      icon: TrendingUp,
      label: "Forecast",
    },
    {
      key: "roadmap" as ForecastView,
      icon: BarChart3,
      label: "Roadmap",
    },
    {
      key: "microforecast" as ForecastView,
      icon: Microscope,
      label: "Microforecast",
    },

    {
      key: "generate-forecast" as ForecastView,
      icon: Settings,
      label: "Settings",
    },
  ];



  return (
    <>
      <aside 
        data-sidebar="main"
        className={`${
          isExpanded ? "w-56" : "w-16"
        } flex-shrink-0 border-r border-border bg-card transition-all duration-300 ease-in-out relative group h-full flex flex-col z-50`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className={`${isExpanded ? "px-4 py-4" : "px-4 py-4"} border-b border-border flex items-center justify-center`}>
            { 
            isExpanded ? (
              <div className="flex items-center justify-between w-full">
                <h1 className="text-sm font-semibold text-foreground truncate">
                  Forecasting
                </h1>
                <button
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="p-1 rounded-md hover:bg-accent transition-colors"
                >
                  <ChevronLeft className="h-4 w-4 text-muted-foreground" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="p-1 rounded-md hover:bg-secondary transition-colors"
              >
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </button>
            )
            
            }
          </div>

          {/* Navigation */}
          <nav className="flex-1 py-4 overflow-y-auto min-h-0">
            <ul className={`space-y-1 ${isExpanded ? "px-3" : "px-2"}`}>
              {menuItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.key;
                
                return (
                  <li key={item.key}>
                    <button 
                      onClick={() => {
                        if (item.key === "generate-forecast") {
                          handleSettingsClick();
                        } else {
                          handleViewChange(item.key);
                        }
                      }}
                      className={`
                        group/item relative w-full flex items-center rounded-lg transition-all duration-200
                        ${isExpanded ? "px-3 py-2.5 justify-start" : "p-3 justify-center"}
                        ${
                          isActive
                            ? "bg-gradient-to-r from-[#0074C7] to-[#0074C7]/90 text-white shadow-lg shadow-[#0074C7]/25"
                            : "text-muted-foreground hover:bg-accent hover:text-foreground hover:shadow-sm"
                        }
                      `}
                      title={!isExpanded ? item.label : undefined}
                    >
                      {/* Background glow for active state */}
                      {isActive && (
                        <div className="absolute inset-0 bg-gradient-to-r from-[#0074C7]/10 to-transparent rounded-lg blur-sm -z-10" />
                      )}
                      
                      <Icon 
                        className={`
                          h-5 w-5 flex-shrink-0 transition-all duration-200
                          ${item.key === "microforecast" ? "-scale-x-100" : ""}
                          ${isActive ? "text-white drop-shadow-sm" : "text-muted-foreground group-hover/item:text-[#0074C7]"}
                        `} 
                      />
                      
                      {isExpanded && (
                        <span className={`ml-3 text-sm font-medium truncate transition-all duration-200 ${
                          isActive ? "text-white drop-shadow-sm" : ""
                        }`}>
                          {item.label}
                        </span>
                      )}
                      
                      {/* Modern active indicator for collapsed state */}
                      {isActive && !isExpanded && (
                        <div className="absolute -right-1 top-1/2 transform -translate-y-1/2">
                          <div className="w-1 h-8 bg-[#FFC615] rounded-l-full shadow-sm" />
                          <div className="absolute -right-1 top-1/2 transform -translate-y-1/2 w-3 h-3 bg-[#FFC615] rounded-full shadow-md" />
                        </div>
                      )}
                      
                      {/* Modern active indicator for expanded state */}
                      {isActive && isExpanded && (
                        <div className="absolute -left-1 top-1/2 transform -translate-y-1/2">
                          <div className="w-1 h-8 bg-[#FFC615] rounded-r-full shadow-sm" />
                          <div className="absolute -left-1 top-1/2 transform -translate-y-1/2 w-3 h-3 bg-[#FFC615] rounded-full shadow-md" />
                        </div>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </aside>

      {/* Generate Forecast Panel - Only show when generate-forecast overlay is active */}
      {activeOverlay === "generate-forecast" && (
        <div 
          ref={forecastPanelRef}
          className={`fixed top-16 bg-gradient-to-br from-muted/30 to-card border-r border-border flex flex-col h-[calc(100vh-4rem)] shadow-2xl z-40 transform transition-transform duration-300 ease-in-out ${
            isExpanded ? "left-56 w-96" : "left-16 w-96"
          }`}
          style={{ transform: isSettingsOpen ? 'translateX(0)' : 'translateX(-100%)' }}
        >
          {/* Header with gradient background */}
 
        
          {/* </div> */} 

          {/* Simple header with close button */}
          <div className="bg-card border-b border-border p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-muted rounded-lg">
                <Settings className="h-5 w-5 text-foreground" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-foreground">Forecast Settings</h2>
                <p className="text-muted-foreground text-sm">Configure your forecasting preferences</p>
              </div>
            </div>
            <button
              onClick={handleSettingsClose}
              className="p-2 hover:bg-accent rounded-lg transition-colors"
              title="Close settings panel"
            >
              <X className="h-5 w-5 text-muted-foreground" />
            </button>
          </div>

          {/* Content with better spacing and design */}
          <div className="flex-1 overflow-y-auto">
            <div className="p-6">
              {userId ? (
                <div className="space-y-6">
                  
                  
                  {/* Forecast Controls with enhanced styling */}
                  <div className="bg-card rounded-xl border border-border shadow-sm">
                    <ForecastControls 
                      userId={userId}
                      onForecastGenerated={onForecastGenerated || (() => {})}
                      onForecastMethodChange={onForecastMethodChange}
                      isLoading={isLoading}
                      hasFinancialData={hasFinancialData}
                      dataSource={dataSource}
                    />
                  </div>

                 

                  {/* Recent activity placeholder */}


                  <div className="bg-muted rounded-xl p-4">
                    <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                      <BarChart3 className="h-4 w-4" />
                      Recent Activity
                    </h3>
                    <div className="space-y-2">
                      <div className="flex items-center gap-3 text-sm">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span className="text-muted-foreground">Last forecast {recentHistory.lastforecast}</span>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <span className="text-muted-foreground">{recentHistory.methodUsed} method used</span>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                        <span className="text-muted-foreground">{recentHistory.numberOfMonths} months forecasted</span>
                      </div>
                    </div>
                  </div>



                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                    <Settings className="h-8 w-8 text-red-500" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">Authentication Required</h3>
                  <p className="text-muted-foreground mb-4">Please log in to access forecasting features</p>
                  <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                    Sign In
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Footer with helpful links */}
          
            </div>


      )}

      {activeOverlay === "microforecast" && (
        <MicroForecasts
          onViewChange={onViewChange}
          activeView={activeView}
          isOpen={activeOverlay === "microforecast"}
          onClose={handleMicroforecastClose}
          isSidebarExpanded={isExpanded}
        />
      )}

    </>
  );
}