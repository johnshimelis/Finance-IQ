"use client";

import Link from "next/link";
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  Table,
  Settings,
  FileText,
  TrendingUp,
  Wallet,
  X,
  Menu,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useOptimisticNavigation } from "@/app/context/OptimisticNavigationContext";
import { useRouter } from "next/navigation";

export type NavTab =
  | "ANALYSIS"
  | "DASHBOARD"
  | "TABLES"
  | "SETTINGS"
  | "REPORTS"
  | "FORECAST"
  | "BUDGET";

interface NavigationDrawerProps {
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
}

export default function NavigationDrawer({
  isMobileOpen = false,
  onMobileClose,
}: NavigationDrawerProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [hoverTimeout, setHoverTimeout] = useState<NodeJS.Timeout | null>(
    null
  );
  const [isMobile, setIsMobile] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>("ANALYSIS");
  const router = useRouter();

  const { optimisticPathname, setOptimisticPathname, isNavigating } =
    useOptimisticNavigation();

  // Detect mobile screen size
  useEffect(() => {
    const checkIsMobile = () => {
      setIsMobile(window.innerWidth < 1024);
    };

    checkIsMobile();
    window.addEventListener("resize", checkIsMobile);

    return () => window.removeEventListener("resize", checkIsMobile);
  }, []);

  // Set active tab based on current route
  useEffect(() => {
    const path = optimisticPathname;
    if (path.includes("/settings")) {
      setActiveTab("SETTINGS");
    } else if (path.includes("/finance-report")) {
      setActiveTab("REPORTS");
    } else if (path.includes("/forecast")) {
      setActiveTab("FORECAST");
    } else if (path.includes("/budget")) {
      setActiveTab("BUDGET");
    } else if (path.includes("/tables")) {
      setActiveTab("TABLES");
    } else if (path.includes("/board")) {
      setActiveTab("DASHBOARD");
    } else if (path === "/dashboard" || path === "/") {
      setActiveTab("ANALYSIS");
    }
  }, [optimisticPathname]);

  // Get the href for each tab
  const getTabHref = (tab: NavTab): string => {
    switch (tab) {
      case "ANALYSIS":
        return "/dashboard";
      case "DASHBOARD":
        return "/dashboard/board";
      case "SETTINGS":
        return "/dashboard/settings";
      case "TABLES":
        return "/dashboard/tables";
      case "REPORTS":
        return "/dashboard/finance-report";
      case "FORECAST":
        return "/dashboard/forecast";
      case "BUDGET":
        return "/dashboard/budget";
      default:
        return "/dashboard";
    }
  };

  const handleTabClick = (tab: NavTab) => {
    setActiveTab(tab);
    const href = getTabHref(tab);
    setOptimisticPathname(href);

    // Dispatch navigation event for unsaved changes check
    const event = new CustomEvent("navigate-to-tab", {
      detail: { path: href },
    });
    window.dispatchEvent(event);

    // Close mobile drawer when navigating
    if (isMobile && onMobileClose) {
      onMobileClose();
    }
  };

  const navItems = [
    {
      key: "ANALYSIS" as NavTab,
      icon: BarChart3,
      label: "Analysis",
    },
    {
      key: "DASHBOARD" as NavTab,
      icon: LayoutDashboard,
      label: "Dashboard",
    },
    {
      key: "TABLES" as NavTab,
      icon: Table,
      label: "Tables",
    },
    {
      key: "SETTINGS" as NavTab,
      icon: Settings,
      label: "Settings",
    },
    {
      key: "REPORTS" as NavTab,
      icon: FileText,
      label: "Reports",
    },
    {
      key: "FORECAST" as NavTab,
      icon: TrendingUp,
      label: "Forecast",
    },
    {
      key: "BUDGET" as NavTab,
      icon: Wallet,
      label: "Budget",
    },
  ];

  // Sidebar content component
  const DrawerContent = () => (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div
        className={`${
          isExpanded ? "px-4 py-4" : "px-4 py-4"
        } border-b border-border flex items-center justify-center`}
      >
        {isExpanded ? (
          <div className="flex items-center justify-between w-full">
            <Link
              href="/"
              className="text-sm font-semibold text-[#081D40] dark:text-white truncate"
            >
              Finance<span className="text-[#FFC615]">IQ</span>
            </Link>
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

      {/* Mobile close button */}
      {isMobile && (
        <div className="px-4 py-4 border-b border-border flex items-center justify-between">
          <h1 className="text-sm font-semibold text-[#081D40] dark:text-white">
            Navigation
          </h1>
          <button
            onClick={onMobileClose}
            className="p-1 rounded-md hover:bg-secondary transition-colors"
          >
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>
      )}

      {/* Navigation Progress Bar */}
      {isNavigating && (
        <div className="h-0.5 bg-[#0074C7]/20 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-[#0074C7] to-[#59C1E8] animate-pulse"></div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 py-4">
        <ul className={`space-y-1 ${isExpanded || isMobile ? "px-3" : "px-2"}`}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;

            return (
              <li key={item.key}>
                <Link
                  href={getTabHref(item.key)}
                  prefetch={true}
                  onClick={(e) => {
                    e.preventDefault();
                    handleTabClick(item.key);
                  }}
                  className={`
                    group/item relative w-full flex items-center rounded-lg transition-all duration-200
                    ${
                      isExpanded || isMobile
                        ? "px-3 py-2.5 justify-start"
                        : "p-3 justify-center"
                    }
                    ${
                      isActive
                        ? "bg-gradient-to-r from-[#0074C7] to-[#0074C7]/90 text-white shadow-lg shadow-[#0074C7]/25"
                        : "text-muted-foreground hover:bg-muted hover:text-[#081D40] dark:hover:text-white hover:shadow-sm"
                    }
                    ${isNavigating && isActive ? "opacity-70" : ""}
                  `}
                  title={!isExpanded && !isMobile ? item.label : undefined}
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

                  {(isExpanded || isMobile) && (
                    <span
                      className={`ml-3 text-sm font-medium truncate transition-all duration-200 ${
                        isActive ? "text-white drop-shadow-sm" : ""
                      }`}
                    >
                      {item.label}
                    </span>
                  )}

                  {/* Modern active indicator for collapsed state */}
                  {isActive && !isExpanded && !isMobile && (
                    <div className="absolute -right-1 top-1/2 transform -translate-y-1/2">
                      <div className="w-1 h-8 bg-[#FFC615] rounded-l-full shadow-sm" />
                      <div className="absolute -right-1 top-1/2 transform -translate-y-1/2 w-3 h-3 bg-[#FFC615] rounded-full shadow-md" />
                    </div>
                  )}

                  {/* Modern active indicator for expanded state */}
                  {isActive && (isExpanded || isMobile) && (
                    <div className="absolute -left-1 top-1/2 transform -translate-y-1/2">
                      <div className="w-1 h-8 bg-[#FFC615] rounded-r-full shadow-sm" />
                      <div className="absolute -left-1 top-1/2 transform -translate-y-1/2 w-3 h-3 bg-[#FFC615] rounded-full shadow-md" />
                    </div>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Tooltip for collapsed state */}
      {!isExpanded && !isMobile && (
        <div className="px-2 py-3 border-t border-border">
          <div className="flex justify-center">
            <div className="w-2 h-2 bg-[#0074C7] rounded-full animate-pulse"></div>
          </div>
        </div>
      )}
    </div>
  );

  // Mobile backdrop
  if (isMobile && isMobileOpen) {
    return (
      <>
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={onMobileClose}
          style={{ top: "var(--navbar-height, 56px)" }}
        />
        {/* Mobile Drawer */}
        <aside
          className={`fixed left-0 w-80 bg-white dark:bg-gray-800 border-r border-border z-50 transform transition-transform duration-300 ease-in-out lg:hidden ${
            isMobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
          style={{
            top: "var(--navbar-height, 56px)",
            height: "calc(100vh - var(--navbar-height, 56px))",
          }}
        >
          <DrawerContent />
        </aside>
      </>
    );
  }

  // Desktop drawer
  return (
    <aside
      className={`${
        isExpanded ? "w-56" : "w-16"
      } flex-shrink-0 border-r border-border bg-white dark:bg-gray-800 transition-all duration-300 ease-in-out relative group hidden lg:block`}
      onMouseEnter={() => {
        if (!isMobile) {
          if (hoverTimeout) {
            clearTimeout(hoverTimeout);
            setHoverTimeout(null);
          }
          setIsExpanded(true);
        }
      }}
      onMouseLeave={() => {
        if (!isMobile) {
          const timeout = setTimeout(() => setIsExpanded(false), 300);
          setHoverTimeout(timeout);
        }
      }}
      onFocus={() => !isMobile && setIsExpanded(true)}
      onBlur={() => !isMobile && setIsExpanded(false)}
    >
      <DrawerContent />
    </aside>
  );
}

