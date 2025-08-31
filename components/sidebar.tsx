"use client";

import Link from "next/link";
import {
  Activity,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  DollarSign,
  MessageCircle,
  Settings,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useState } from "react";

export type DashboardView =
  | "kpi"
  | "financials"
  | "profitability"
  | "cashflow"
  | "trend"
  | "tasks"
  | "cfo-chat"
  | "settings";

interface SidebarProps {
  onViewChange?: (view: DashboardView) => void;
  activeView?: DashboardView;
}

export default function Sidebar({
  onViewChange,
  activeView = "kpi",
}: SidebarProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [hoverTimeout, setHoverTimeout] = useState<NodeJS.Timeout | null>(null);

  const handleViewChange = (view: DashboardView) => {
    if (onViewChange) {
      onViewChange(view);
    }
  };

  const menuItems = [
    {
      key: "kpi" as DashboardView,
      icon: Activity,
      label: "KPI Dashboard",
    },
    {
      key: "financials" as DashboardView,
      icon: DollarSign,
      label: "Financials",
    },
    {
      key: "profitability" as DashboardView,
      icon: BarChart3,
      label: "Profitability",
    },
    {
      key: "cashflow" as DashboardView,
      icon: Wallet,
      label: "Cash Flow",
    },
    {
      key: "trend" as DashboardView,
      icon: TrendingUp,
      label: "Trends",
    },
    {
      key: "cfo-chat" as DashboardView,
      icon: MessageCircle,
      label: "CFO Chat",
    },
    {
      key: "settings" as DashboardView,
      icon: Settings,
      label: "Settings",
    },
  ];

  return (
    <aside
      className={`${
        isExpanded ? "w-56" : "w-16"
      } flex-shrink-0 border-r border-border bg-white dark:bg-gray-800 transition-all duration-300 ease-in-out relative group`}
      onMouseEnter={() => {
        if (hoverTimeout) {
          clearTimeout(hoverTimeout);
          setHoverTimeout(null);
        }
        setIsExpanded(true);
      }}
      onMouseLeave={() => {
        const timeout = setTimeout(() => setIsExpanded(false), 300);
        setHoverTimeout(timeout);
      }}
      onFocus={() => setIsExpanded(true)}
      onBlur={() => setIsExpanded(false)}
    >
      <div className="h-full flex flex-col">
        {/* Header */}
        <div
          className={`${
            isExpanded ? "px-4 py-4" : "px-4 py-4"
          } border-b border-border flex items-center justify-center`}
        >
          {isExpanded ? (
            <div className="flex items-center justify-between w-full">
              <h1 className="text-sm font-semibold text-[#081D40] dark:text-white truncate">
                Analytics
              </h1>
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="p-1 rounded-md hover:bg-secondary transition-colors"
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
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4">
          <ul className={`space-y-1 ${isExpanded ? "px-3" : "px-2"}`}>
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.key;

              return (
                <li key={item.key}>
                  <button
                    onClick={() => handleViewChange(item.key)}
                    className={`
                      group/item relative w-full flex items-center rounded-lg transition-all duration-200
                      ${
                        isExpanded
                          ? "px-3 py-2.5 justify-start"
                          : "p-3 justify-center"
                      }
                      ${
                        isActive
                          ? "bg-gradient-to-r from-[#0074C7] to-[#0074C7]/90 text-white shadow-lg shadow-[#0074C7]/25"
                          : "text-muted-foreground hover:bg-muted hover:text-[#081D40] dark:hover:text-white hover:shadow-sm"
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
                        ${
                          isActive
                            ? "text-white drop-shadow-sm"
                            : "text-muted-foreground group-hover/item:text-[#0074C7] dark:group-hover/item:text-blue-400"
                        }
                      `}
                    />

                    {isExpanded && (
                      <span
                        className={`ml-3 text-sm font-medium truncate transition-all duration-200 ${
                          isActive ? "text-white drop-shadow-sm" : ""
                        }`}
                      >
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

        {/* Tooltip for collapsed state */}
        {!isExpanded && (
          <div className="px-2 py-3 border-t border-border">
            <div className="flex justify-center">
              <div className="w-2 h-2 bg-[#0074C7] rounded-full animate-pulse"></div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
