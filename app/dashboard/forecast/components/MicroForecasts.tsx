"use client";

import React, { useState, useRef, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { useRouter } from "next/navigation";
import {
  X,
  Search,
  Maximize2,
  Minimize2,
  Eye,
  ChevronDown,
  ChevronRight,
  BarChart3,
  Calendar,
} from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export type ForecastView =
  | "forecast"
  | "roadmap"
  | "microforecast"
  | "scenarios"
  | "generate-forecast";

interface MicroForecastItem {
  id: string;
  title: string;
  date: string;
  category: string;
  status: "active" | "completed" | "pending";
  value?: number;
  change?: number;
  childValues?: { title: string; date: string; status: string }[];
}

interface MicroForecastsProps {
  onViewChange?: (view: ForecastView) => void;
  activeView?: ForecastView;
  isOpen?: boolean;
  onClose?: () => void;
  isSidebarExpanded?: boolean;
}

const MicroForecasts: React.FC<MicroForecastsProps> = ({
  onViewChange,
  activeView = "forecast",
  isOpen = false,
  onClose,
  isSidebarExpanded = false,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isMicroforecastOpen, setIsMicroforecastOpen] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [category, setCategory] = useState("All Categories");
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const forecastPanelRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // Animate in when component becomes active
  useEffect(() => {
    if (isOpen) {
      setIsMicroforecastOpen(true);
    } else {
      setIsMicroforecastOpen(false);
    }
  }, [isOpen]);

  // Category options
  const categories = [
    "All Categories",
    "Hiring Events",
    "Office Purchase",
    "Contracts",
    "Capital Expenditure",
  ];

  // Mock data
  const items: MicroForecastItem[] = [
    {
      id: "1",
      title: "Hire a Consultant",
      date: "2024-01-15",
      category: "Hiring Events",
      status: "active",
      value: 1250000,
      change: 12.5,
      childValues: [
        { title: "main forecast", date: "2024-01-15", status: "active" },
        { title: "best case scenario", date: "2024-01-15", status: "active" },
        { title: "worest case scenario", date: "2024-01-15", status: "inactive" },
        { title: "120 day Collection", date: "2024-01-15", status: "active" },
        { title: "60 day Collection", date: "2024-01-15", status: "active" },
      ],
    },
    {
      id: "2",
      title: "Hire Junior Staff",
      date: "2024-01-14",
      category: "Hiring Events",
      status: "completed",
      value: 850000,
      change: -8.2,
      childValues: [
        { title: "main forecast", date: "2024-01-15", status: "active" },
        { title: "best case scenario", date: "2024-01-15", status: "active" },
        { title: "worest case scenario", date: "2024-01-15", status: "inactive" },
        { title: "120 day Collection", date: "2024-01-15", status: "active" },
        { title: "60 day Collection", date: "2024-01-15", status: "active" },
      ],
    },
    {
      id: "3",
      title: "Office Purchase",
      date: "2024-01-14",
      category: "Office Purchase",
      status: "completed",
      value: 850000,
      change: -8.2,
      childValues: [
        { title: "main forecast", date: "2024-01-15", status: "active" },
        { title: "best case scenario", date: "2024-01-15", status: "active" },
        { title: "worest case scenario", date: "2024-01-15", status: "inactive" },
        { title: "120 day Collection", date: "2024-01-15", status: "active" },
        { title: "60 day Collection", date: "2024-01-15", status: "active" },
      ],
    },
    {
      id: "4",
      title: "Office Fitout",
      date: "2024-01-14",
      category: "Office Purchase",
      status: "completed",
      value: 850000,
      change: -8.2,
    },
    {
      id: "5",
      title: "Government Contract",
      date: "2024-01-13",
      category: "Contracts",
      status: "pending",
      value: 450000,
      change: 5.1,
    },
    {
      id: "6",
      title: "Purchase Delivery Truck",
      date: "2024-01-12",
      category: "Capital Expenditure",
      status: "active",
      value: 320000,
      change: 15.3,
    },
  ];


  // Filter items
  const filteredItems = items.filter((item) => {
    const matchCat =
      category === "All Categories" || item.category === category;
    const matchSearch = item.title
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  const handleExpand = () => setIsExpanded((prev) => !prev);
  const handleClose = () => {
    setIsMicroforecastOpen(false);
    // Wait for animation to complete before closing
    setTimeout(() => {
      if (onClose) {
        onClose();
      }
    }, 300);
  };
  const handleSearchToggle = () => setShowSearch((prev) => !prev);
  




  const handleRowToggle = (itemId: string) => {
    setExpandedRows((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        // If clicking the same row, collapse it
        newSet.delete(itemId);
      } else {
        // If clicking a different row, collapse all others and expand this one
        newSet.clear();
        newSet.add(itemId);
      }
      return newSet;
    });
  };



  const handleViewClick = (item: MicroForecastItem, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent row expansion when clicking view
    const params = new URLSearchParams({
      title: item.title,
      category: item.category,
      startDate: item.date,
      from: "microforecast-drawer"
    });
    router.push(`/dashboard/forecast/microforecast?${params.toString()}`);
  };

  // Close when clicking outside
  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (
        isOpen &&
        !isExpanded &&
        forecastPanelRef.current &&
        !forecastPanelRef.current.contains(e.target as Node)
      ) {
        handleClose();
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [isOpen, isExpanded]);

  return (
    <div
      ref={forecastPanelRef}
      className={`layer drawer drawer--left for-microforecast-manager-drawer fixed top-16 z-40 transform transition-transform duration-300 ease-in-out ${
        isSidebarExpanded ? "left-56" : "left-16"
      }`}
      style={{
        display: "flex",
        flexDirection: "column",
        background: isExpanded ? "rgba(0,0,0,0.5)" : "transparent",
        height: "calc(100vh - 4rem)",
        width: isExpanded ? "calc(100vw - 4rem)" : "20rem",
        transform: isMicroforecastOpen ? 'translateX(0)' : 'translateX(-100%)'
      }}
    >
      <div
        className="panel bg-white flex flex-col"
        style={{ 
          height: "calc(100vh - 4rem)",
          width: isExpanded ? "calc(100vw - 4rem)" : "20rem"
        }}
      >
        <div className="header p-4 flex items-center justify-between border-b border-border flex-shrink-0">
          <h4>Microforecasts</h4>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExpand}
              title={isExpanded ? "Minimize" : "Expand"}
              className="transform rotate-270"
            >
              {isExpanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
            <button onClick={handleClose} title="Close">
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="controls p-4 border-b border-border flex-shrink-0">
          {showSearch ? (
            <div className="flex w-full">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
                className="
                    flex-1
                    px-3 py-2
                    focus:outline-none focus:ring-0 focus:border-border
                    placeholder-gray-400
                  "
              />
              <button
                onClick={handleSearchToggle}
                className="
                    px-4 py-2
                    hover:bg-secondary
                    focus:outline-none
                  "
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="flex justify-between items-center gap-2">
              <div className="min-w-[12rem]">
                <Select value={category} onValueChange={(val) => setCategory(val)}>
                  <SelectTrigger className="h-9 bg-white border border-border text-sm text-foreground hover:border-gray-400">
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent className="bg-card">
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <button
                onClick={handleSearchToggle}
                className="p-1 hover:bg-secondary flex-shrink-0 rounded"
                title="Show Search"
              >
                <Search size={16} />
              </button>
            </div>
          )}
        </div>

        <div
          className="body flex-1 overflow-y-auto bg-secondary"
          style={{
            minHeight: 0,
          }}
        >
          <div className="p-4">
            {filteredItems.length ? (
              // Both expanded and collapsed views show categories and their members
              Object.entries(
                filteredItems.reduce((groups, item) => {
                  const cat = item.category;
                  if (!groups[cat]) groups[cat] = [];
                  groups[cat].push(item);
                  return groups;
                }, {} as Record<string, MicroForecastItem[]>)
              ).map(([cat, categoryItems]) => (
                <div key={cat} className="mb-6">
                  <p className="text-md text-foreground mb-3 pb-2">{cat}</p>
                  <div className="space-y-2">
                    {categoryItems.map((item) =>
                      isExpanded ? (
                        // Expanded view with row layout
                        <div key={item.id}>
                          <div
                            className="p-4 border bg-white rounded cursor-pointer hover:shadow-lg transition-shadow duration-150 ease-in-out"
                            onClick={() => handleRowToggle(item.id)}
                          >
                            <div className="grid grid-cols-6 items-center gap-4">
                              <div className="col-span-2 font-medium truncate">
                                {item.title}
                              </div>
                              <div className="col-span-1 flex items-center text-sm text-muted-foreground gap-1">
                                <Calendar size={14} className="text-muted-foreground" />
                                <small>Starting: {item.date}</small>
                              </div>
                              <div className="col-span-1">
                                <Badge
                                  variant={
                                    item.status === "active"
                                      ? "default"
                                      : item.status === "completed"
                                      ? "secondary"
                                      : "outline"
                                  }
                                >
                                  {item.status}
                                </Badge>
                              </div>
                              <button 
                                className="col-span-1 flex items-center gap-1 text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700"
                                onClick={(e) => handleViewClick(item, e)}
                              >
                                <Eye size={16} />
                                View
                              </button>
                              <button className="col-span-1 flex justify-end text-muted-foreground">
                                {expandedRows.has(item.id) ? (
                                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                ) : (
                                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                )}
                              </button>
                            </div>
                          </div>
                          
                          {/* Child values display */}
                          {expandedRows.has(item.id) && item.childValues && (
                            <div className="ml-0 mt-0  bg-white space-y-2">
                              {item.childValues.map((child, index) => (
                                <div
                                  key={index}
                                  className="p-3 border rounded transition-colors"
                                >
                                  <div className="grid grid-cols-6 items-center gap-4">
                                    <div className="col-span-2 font-medium truncate text-sm flex items-center gap-2">
                                      <div className="flex items-center justify-center w-5 h-5 bg-blue-100 rounded-full">
                                        <BarChart3 size={12} className="text-blue-600 dark:text-blue-400" />
                                      </div>
                                      {child.title}
                                    </div>
                                      <div className="col-span-1 flex items-center text-sm text-muted-foreground gap-1">
                                        {/* <Calendar size={12} className="text-muted-foreground" />  */}
                                        <small>Starting: {child.date}</small>
                                      </div>
                                    <div className="col-span-1">
                                      <Badge
                                        variant={
                                          child.status === "active"
                                            ? "default"
                                            : child.status === "inactive"
                                            ? "secondary"
                                            : "outline"
                                        }
                                        className="text-xs"
                                      >
                                        {child.status}
                                      </Badge>
                                    </div>
                                    {/* <button className="col-span-1 flex items-center gap-1 text-sm text-blue-600 dark:text-blue-400">
                                      <Eye size={14} />
                                      View
                                    </button> */}
                                    <div className="col-span-1"></div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        // Collapsed view with compact cards
                        <div
                          key={item.id}
                          className="card p-3 border rounded bg-white cursor-pointer  hover:shadow-lg transition-shadow duration-150 ease-in-out"
                          onClick={(e) => handleViewClick(item, e)}

                        >
                          <h5 className="font-semibold text-foreground">
                            {item.title}
                          </h5>
                          <div className="flex items-center justify-between mt-2">
                            <small className="text-muted-foreground">
                              on {item.date}
                            </small>
                          </div>
                        </div>
                      )
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-center text-muted-foreground">
                No microforecasts found.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MicroForecasts;




