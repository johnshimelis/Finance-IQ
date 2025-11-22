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
  MessageCircle,
  X,
  Menu,
  Plus,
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
  | "BUDGET"
  | "CHATBOT"
  | "NewREPORTS"; // Added New Reports tab

interface NavigationDrawerProps {
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
}

export default function NavigationDrawer({
  isMobileOpen = false,
  onMobileClose,
}: NavigationDrawerProps) {
  const [isExpanded, setIsExpanded] = useState(true);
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
    } else if (path.includes("/finance-report/new-report")) {
      setActiveTab("NewREPORTS"); // Set active tab for new report page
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
    } else if (path.includes("/cfo-chat")) {
      setActiveTab("CHATBOT");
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
      case "CHATBOT":
        return "/dashboard/cfo-chat";
      case "NewREPORTS":
        return "/finance-report/new-report"; // Added route for new reports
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

    // Navigate to the route
    router.push(href);
  };

  const navItems = [
    {
      key: "ANALYSIS" as NavTab,
      icon: BarChart3,
      label: "Discovery",
    },
    {
      key: "DASHBOARD" as NavTab,
      icon: LayoutDashboard,
      label: "Dashboard",
    },
    // {
    //   key: "TABLES" as NavTab,
    //   icon: Table,
    //   label: "Tables",
    // },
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
      key: "NewREPORTS" as NavTab,
      icon: Plus, // Using Plus icon for New Reports
      label: "New Reports",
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
    {
      key: "CHATBOT" as NavTab,
      icon: MessageCircle,
      label: "Finley AI CFO",
    },
  ];

  // Sidebar content component
  const DrawerContent = () => (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div
        className={`${
          isExpanded ? "px-4 py-4" : "pl-3 pr-2 py-4"
        } border-b border-[#0074C7]/20 dark:border-gray-600 flex items-center ${isExpanded ? "justify-between" : "justify-start"} w-full`}
      >
        {isExpanded ? (
          <>
            <div className="flex items-center gap-3 flex-1 min-w-0">
              {/* Yellow FI Logo Box */}
              <Link
                href="/"
                className="flex-shrink-0 h-8 w-8 bg-[#FFC615] rounded-md flex items-center justify-center hover:bg-[#FFC615]/90 transition-colors"
              >
                <span className="text-white font-bold text-sm">FI</span>
              </Link>
              {/* FinanceIQ Text */}
              <Link
                href="/"
                className="text-sm font-semibold text-white dark:text-white truncate hover:text-[#FFC615] transition-colors"
              >
                Finance<span className="text-[#FFC615]">IQ</span>
              </Link>
            </div>
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1 rounded-md hover:bg-[#0074C7]/20 dark:hover:bg-gray-700 transition-colors flex-shrink-0"
            >
              <ChevronLeft className="h-4 w-4 text-gray-300 dark:text-gray-300" />
            </button>
          </>
        ) : (
          <div className="flex items-center gap-2 w-full">
            {/* Yellow FI Logo Box - Centered */}
            <Link
              href="/"
              className="flex-shrink-0 h-8 w-8 bg-[#FFC615] rounded-md flex items-center justify-center hover:bg-[#FFC615]/90 transition-colors"
            >
              <span className="text-white font-bold text-sm">FI</span>
            </Link>
            {/* Chevron Right Button */}
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-0.5 rounded-md hover:bg-[#0074C7]/20 dark:hover:bg-gray-700 transition-colors flex-shrink-0"
            >
              <ChevronRight className="h-3.5 w-3.5 text-gray-300 dark:text-gray-300" />
            </button>
          </div>
        )}
      </div>

      {/* Mobile close button */}
      {isMobile && (
        <div className="px-4 py-4 border-b border-[#0074C7]/20 dark:border-gray-600 flex items-center justify-between">
          <h1 className="text-sm font-semibold text-white dark:text-white">
            Navigation
          </h1>
          <button
            onClick={onMobileClose}
            className="p-1 rounded-md hover:bg-[#0074C7]/20 dark:hover:bg-gray-700 transition-colors"
          >
            <X className="h-4 w-4 text-gray-300 dark:text-gray-300" />
          </button>
        </div>
      )}

      {/* Navigation Progress Bar */}
      {isNavigating && (
        <div className="h-0.5 bg-[#FFC615]/20 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-[#FFC615] to-[#FFD700] animate-pulse"></div>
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
                        ? "bg-gradient-to-r from-[#FFC615] to-[#FFC615]/90 text-[#081D40] shadow-lg shadow-[#FFC615]/25"
                        : "text-gray-300 dark:text-gray-300 hover:bg-[#0074C7]/20 dark:hover:bg-gray-700 hover:text-white dark:hover:text-white hover:shadow-sm"
                    }
                    ${isNavigating && isActive ? "opacity-70" : ""}
                  `}
                  title={!isExpanded && !isMobile ? item.label : undefined}
                >
                  {/* Background glow for active state */}
                  {isActive && (
                    <div className="absolute inset-0 bg-gradient-to-r from-[#FFC615]/10 to-transparent rounded-lg blur-sm -z-10" />
                  )}

                  <Icon
                    className={`
                      h-5 w-5 flex-shrink-0 transition-all duration-200
                      ${
                        isActive
                          ? "text-[#081D40] drop-shadow-sm"
                          : "text-gray-300 dark:text-gray-300 group-hover/item:text-[#FFC615] dark:group-hover/item:text-[#FFC615]"
                      }
                    `}
                  />

                  {(isExpanded || isMobile) && (
                    <span
                      className={`ml-3 text-sm font-medium truncate transition-all duration-200 ${
                        isActive ? "text-[#081D40] drop-shadow-sm" : "text-gray-300 dark:text-gray-300"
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
        <div className="px-2 py-3 border-t border-[#0074C7]/20 dark:border-gray-600">
          <div className="flex justify-center">
            <div className="w-2 h-2 bg-[#FFC615] rounded-full animate-pulse"></div>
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
          className={`fixed left-0 w-80 bg-[#081D40] dark:bg-gray-900 border-r border-[#0074C7]/20 dark:border-gray-600 z-50 transform transition-transform duration-300 ease-in-out lg:hidden ${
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
      } flex-shrink-0 border-r border-[#0074C7]/20 dark:border-gray-600 bg-[#081D40] dark:bg-gray-900 transition-all duration-300 ease-in-out relative group hidden lg:block`}
    >
      <DrawerContent />
    </aside>
  );
}
