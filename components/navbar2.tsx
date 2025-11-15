"use client";

import { ChevronDown, LogOut, User, UserCog, Menu, X } from "lucide-react";
import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";
import { useRouter, usePathname } from "next/navigation";
import NetSuiteInstanceSelector from "@/app/components/NetSuiteInstanceSelector";
import { NotificationIcon } from "@/app/components/NotificationIcon";
import { useOptimisticNavigation } from "@/app/context/OptimisticNavigationContext";
import { ThemeToggle } from "@/components/theme-toggle";

export default function Navbar() {
  const [activeTab, setActiveTab] = useState("ANALYSIS");
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [displayName, setDisplayName] = useState("");
  const userMenuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();

  const { optimisticPathname, setOptimisticPathname, isNavigating } =
    useOptimisticNavigation();

  useEffect(() => {
    const fetchUser = async () => {
      const supabase = createClient();
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        setUser(data.session.user);

        // Extract username from email (everything before @)
        const email = data.session.user.email || "";
        const username = email.split("@")[0];
        setDisplayName(username);

        // Calculate trial period
        const createdDate = new Date(data.session.user.created_at);
        const currentDate = new Date();
        const trialDays = 14;
        const trialEndDate = new Date(createdDate);
        trialEndDate.setDate(createdDate.getDate() + trialDays);

        if (currentDate <= trialEndDate) {
          const remainingDays = Math.ceil(
            (trialEndDate.getTime() - currentDate.getTime()) /
              (1000 * 60 * 60 * 24)
          );
          setDisplayName(`${username} (${remainingDays} days left)`);
        } else {
          setDisplayName(`${username} (Trial expired)`);
        }
      }
    };

    fetchUser();
  }, []);

  // Helper function to check if current route is a report detail/editor page
  const isReportDetailPage = () => {
    // Use both pathname and optimisticPathname to ensure we catch the current route
    // pathname takes precedence as it's the actual current path
    let currentPath = pathname || optimisticPathname || '';
    
    // Fallback to window.location if available (client-side only)
    if (!currentPath && typeof window !== 'undefined') {
      currentPath = window.location.pathname;
    }
    
    if (!currentPath) return false;
    
    // Remove query parameters and normalize
    currentPath = currentPath.split('?')[0].trim();
    
    // Check for report detail/editor page (hide nav tabs on these):
    // - /finance-report/[reportId] (from app/finance-report folder) - e.g., /finance-report/abc123
    // - /finance-report/new (new report creation/editor)
    // - /dashboard/finance-report/[reportId] (from app/dashboard/finance-report folder) - e.g., /dashboard/finance-report/abc123
    // - /dashboard/finance-report/new (new report creation/editor)
    // But NOT (show nav tabs on these):
    // - /finance-report or /dashboard/finance-report (list pages)
    
    // Pattern matches both /finance-report/[reportId] and /dashboard/finance-report/[reportId]
    // Also matches /finance-report/new and /dashboard/finance-report/new
    // The (?:dashboard\/)? makes "dashboard/" optional in the path
    const reportDetailMatch = currentPath.match(/^\/(?:dashboard\/)?finance-report\/(.+)$/);
    if (reportDetailMatch && reportDetailMatch[1]) {
      // Any path that has something after /finance-report/ or /dashboard/finance-report/
      // should hide nav tabs (including 'new')
      const segment = reportDetailMatch[1];
      if (segment && segment !== '' && segment !== undefined) {
        return true;
      }
    }
    
    return false;
  };

  // Set active tab based on current route (using optimistic pathname for instant updates)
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
    // } else if (path.includes("/tables")) {
    //   setActiveTab("TABLES");
    } else if (path.includes("/board")) {
      setActiveTab("DASHBOARD");
    } else if (path.includes("/cfo-chat")) {
      setActiveTab("CHATBOT");
    } else if (path.includes("/profile")) {
      setActiveTab("");
    } else if (path === "/dashboard" || path === "/") {
      setActiveTab("ANALYSIS");
    } else {
      setActiveTab("");
    }
  }, [optimisticPathname]);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(event.target as Node)
      ) {
        setUserMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setUserMenuOpen(false);
    router.push("/log-in"); // Redirect to login page
  };

  const toggleUserMenu = () => {
    setUserMenuOpen(!userMenuOpen);
  };

  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen);
  };

  // Get the href for each tab
  const getTabHref = (tab: string) => {
    switch (tab) {
      case "ANALYSIS":
        return "/dashboard";
      case "DASHBOARD":
        return "/dashboard/board";
      case "SETTINGS":
        return "/dashboard/settings";
      // case "TABLES":
      //   return "/dashboard/tables";
      case "REPORTS":
        return "/dashboard/finance-report";
      case "FORECAST":
        return "/dashboard/forecast";
      case "BUDGET":
        return "/dashboard/budget";
      case "CHATBOT":
        return "/dashboard/cfo-chat";
      default:
        return "/dashboard";
    }
  };

  const handleTabClick = (tab: string) => {
    setActiveTab(tab);
    setMobileMenuOpen(false); // Close mobile menu when tab is clicked
  };

  const navItems = [
    "ANALYSIS",
    "DASHBOARD",
    // "TABLES",
    "SETTINGS",
    "REPORTS",
    "FORECAST",
    "BUDGET",
    "CHATBOT",
  ];

  return (
    <header className="relative flex h-14 items-center justify-between bg-[#081D40] dark:bg-gray-900 px-4 text-white dark:text-gray-100">
      {/* Navigation Progress Bar */}
      {isNavigating && (
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-[#0074C7]/20 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-[#0074C7] to-[#59C1E8] animate-pulse"></div>
        </div>
      )}
      <div className="flex items-center min-w-0 flex-1">
        <Link href="/" className="flex items-center flex-shrink-0">
          <span className="mr-2 xl:mr-4 font-bold text-lg">
            Finance<span className="text-[#FFC615]">IQ</span>
          </span>
        </Link>

        {/* NetSuite Instance Selector - Only show on screens 640px and above */}
        <div className="ml-2 xl:ml-4 hidden sm:block">
          <NetSuiteInstanceSelector />
        </div>

        {/* Desktop Navigation - Only visible above 1080px (using lg breakpoint which is 1024px) and not on report detail pages */}
        {!isReportDetailPage() && (
          <nav className="ml-4 xl:ml-8 hidden lg:block">
            <ul className="flex space-x-2 2xl:space-x-6">
              {navItems.map((tab) => (
                <li key={tab}>
                  <Link
                    href={getTabHref(tab)}
                    prefetch={true}
                    onClick={(e) => {
                      e.preventDefault();
                      handleTabClick(tab);
                      setOptimisticPathname(getTabHref(tab));

                      // Dispatch navigation event for unsaved changes check
                      const event = new CustomEvent("navigate-to-tab", {
                        detail: { path: getTabHref(tab) },
                      });
                      window.dispatchEvent(event);
                    }}
                    className={`px-2 2xl:px-3 py-2 rounded-md text-xs 2xl:text-sm font-medium transition-colors ${
                      activeTab === tab
                        ? "bg-[#0074C7] dark:bg-blue-600 text-white"
                        : "text-gray-300 dark:text-gray-300 hover:text-[#FFC615] dark:hover:text-yellow-400 hover:bg-[#0074C7]/20 dark:hover:bg-blue-600/20"
                    } ${isNavigating && activeTab === tab ? "opacity-70" : ""}`}
                  >
                    {tab}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {/* Mobile Menu Button - Only visible below 1080px (using lg breakpoint which is 1024px) and not on report detail pages */}
        {!isReportDetailPage() && (
          <button
            onClick={toggleMobileMenu}
            className="ml-4 lg:hidden p-2 rounded-md hover:bg-[#0074C7]/20 dark:hover:bg-blue-600/20 transition-colors"
            aria-label="Toggle mobile menu"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        )}
      </div>

      <div className="flex items-center space-x-2 xl:space-x-4 flex-shrink-0">
        <ThemeToggle />
        <NotificationIcon />
        {user && (
          <div className="hidden sm:block text-xs text-[#59C1E8] truncate max-w-[100px] 2xl:max-w-[120px] 3xl:max-w-none">
            {displayName.includes("days left")
              ? displayName.split("(")[1].replace(")", "")
              : "Trial expired"}
          </div>
        )}
        <div className="relative" ref={userMenuRef}>
          <button
            onClick={toggleUserMenu}
            className={`flex items-center justify-center rounded-full h-8 w-8 bg-[#0074C7] dark:bg-blue-600 hover:bg-[#59C1E8] dark:hover:bg-blue-700 transition-colors ${
              optimisticPathname.includes('/profile')
                ? 'ring-2 ring-[#fff] ring-offset-1 ring-offset-[#081D40] dark:ring-offset-gray-900'
                : ''
            }`}
            aria-label="User menu"
          >
            <User className="h-5 w-5" />
          </button>

          {userMenuOpen && (
            <div className="absolute right-0 mt-2 w-48 rounded-md shadow-lg bg-[#081D40] dark:bg-gray-800 border border-[#0074C7]/20 dark:border-gray-600 ring-1 ring-black dark:ring-gray-700 ring-opacity-5 z-[999999999]">
              <div className="py-1">
                {user && (
                  <div className="px-4 py-2 text-sm text-[#59C1E8] dark:text-blue-400 border-b border-[#0074C7]/20 dark:border-gray-600">
                    <p className="font-medium truncate">{displayName}</p>
                  </div>
                )}
                <Link
                  href="/profile"
                  className="flex items-center px-4 py-2 text-sm text-gray-300 dark:text-gray-300 hover:bg-[#0074C7]/20 dark:hover:bg-blue-600/20 hover:text-[#FFC615] dark:hover:text-yellow-400 transition-colors"
                  onClick={() => setUserMenuOpen(false)}
                >
                  <UserCog className="mr-2 h-4 w-4" />
                  <span>Edit Profile</span>
                </Link>
                <button
                  onClick={handleSignOut}
                  className="flex w-full items-center px-4 py-2 text-sm text-gray-300 dark:text-gray-300 hover:bg-[#0074C7]/20 dark:hover:bg-blue-600/20 hover:text-[#FFC615] dark:hover:text-yellow-400 transition-colors"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Navigation Menu - Only visible below 1080px (using lg breakpoint which is 1024px) when hamburger is open and not on report detail pages */}
      {mobileMenuOpen && !isReportDetailPage() && (
        <div className="absolute top-14 left-0 right-0 bg-[#081D40] dark:bg-gray-800 border-t border-[#0074C7]/20 dark:border-gray-600 lg:hidden z-[999999999]">
          <nav className="px-4 py-2">
            <ul className="space-y-2">
              {navItems.map((tab) => (
                <li key={tab}>
                  <Link
                    href={getTabHref(tab)}
                    prefetch={true}
                    onClick={(e) => {
                      e.preventDefault();
                      handleTabClick(tab);
                      setOptimisticPathname(getTabHref(tab));
                      setMobileMenuOpen(false);

                      // Dispatch navigation event for unsaved changes check
                      const event = new CustomEvent("navigate-to-tab", {
                        detail: { path: getTabHref(tab) },
                      });
                      window.dispatchEvent(event);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      activeTab === tab
                        ? "bg-[#0074C7] dark:bg-blue-600 text-white"
                        : "text-gray-300 dark:text-gray-300 hover:text-[#FFC615] dark:hover:text-yellow-400 hover:bg-[#0074C7]/20 dark:hover:bg-blue-600/20"
                    } ${isNavigating && activeTab === tab ? "opacity-70" : ""}`}
                  >
                    {tab}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )}
    </header>
  );
}
