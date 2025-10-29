"use client";

import { useState, useMemo, useEffect } from "react";
import Navbar from "@/components/navbar2";
import Sidebar, { DashboardView } from "@/components/sidebar";
import Placeholder from "./componenets/placeholder";
import KPIDashboard from "./componenets/kpi-dashboard";
import Financials from "./componenets/financials";
import Profitability from "@/app/components/profitability";
import AccountReclassification from "@/components/AccountReclassification";
import CashFlowOverall from "./componenets/cash-flow-overall";
import FinancialDashboard from "@/components/financial-dashboard";
import CFOChatbot from "./componenets/cfo-chatbot";
import { useDateContext } from "@/app/context/DateContext";
import { AnalysisFilterProvider } from "./board/contexts/AnalysisFilterContext";
import {
  BarChart3,
  ClipboardList,
  LineChart,
  PieChart,
  Target,
  Wallet,
  Menu,
} from "lucide-react";
import NetSuiteExpirationBar from "@/components/netsuite-expiration-bar";

export default function Dashboard() {
  const [activeView, setActiveView] = useState<DashboardView>("kpi");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const { year, month, viewMode, activeQuarter, isInitialized } =
    useDateContext();

  // State persistence for components
  const [componentStates, setComponentStates] = useState<Record<string, any>>(
    {}
  );

  // Detect mobile screen size
  useEffect(() => {
    const checkIsMobile = () => {
      setIsMobile(window.innerWidth < 1024);
    };

    checkIsMobile();
    window.addEventListener("resize", checkIsMobile);

    return () => window.removeEventListener("resize", checkIsMobile);
  }, []);

  // Save component state when switching away
  const handleViewChange = (newView: DashboardView) => {
    // Save current component state before switching
    if (activeView !== newView) {
      setComponentStates((prev) => ({
        ...prev,
        [activeView]: {
          timestamp: Date.now(),
          dateContext: { year, month, viewMode, activeQuarter },
        },
      }));
    }
    setActiveView(newView);
  };

  // Render only the active component with state restoration
  const renderActiveComponent = useMemo(() => {
    const component = (() => {
      switch (activeView) {
        case "kpi":
          return <KPIDashboard key="kpi-stable" />;
        case "financials":
          return <Financials key="financials-stable" />;
        case "profitability":
          return <Profitability key="profitability-stable" />;
        case "cashflow":
          return <CashFlowOverall key="cashflow-stable" />;
        case "trend":
          return <FinancialDashboard key="trend-stable" />;
        case "tasks":
          return (
            <Placeholder
              key="tasks-stable"
              title="Tasks & Activities"
              icon={<ClipboardList className="h-12 w-12" />}
            />
          );
        case "cfo-chat":
          return <CFOChatbot key="cfo-chat-stable" />;
        case "settings":
          return (
            <div key="settings-stable" className="space-y-6">
              <h1 className="text-2xl font-semibold">Settings</h1>
              <AccountReclassification />
            </div>
          );
        default:
          return <KPIDashboard key="kpi-default-stable" />;
      }
    })();

    return component;
  }, [activeView]);

  // Debug logging for state persistence
  useEffect(() => {
    if (isInitialized) {
      console.log("🔄 Dashboard View Changed:", {
        from: activeView,
        componentStates: Object.keys(componentStates),
        currentDateContext: { year, month, viewMode, activeQuarter },
      });
    }
  }, [
    activeView,
    componentStates,
    year,
    month,
    viewMode,
    activeQuarter,
    isInitialized,
  ]);

  return (
    <AnalysisFilterProvider>
      <div className="flex h-screen flex-col">
        {/* <NetSuiteExpirationBar />
        <Navbar /> */}
        <div className="flex flex-1 overflow-hidden">
          <Sidebar
            onViewChange={handleViewChange}
            activeView={activeView}
            isMobileOpen={isMobileSidebarOpen}
            onMobileClose={() => setIsMobileSidebarOpen(false)}
          />
          <main
            className={`flex-1 overflow-auto bg-muted ${
              isMobile ? "p-6" : "p-6"
            } relative`}
          >
            {/* Floating menu button for mobile */}
            {isMobile && (
              <button
                onClick={() => setIsMobileSidebarOpen(true)}
                className="fixed left-4 z-30 p-3 bg-white dark:bg-gray-800 rounded-full shadow-lg border border-border hover:bg-muted transition-colors"
                style={{ top: "calc(var(--navbar-height, 56px) + 1rem)" }}
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5 text-muted-foreground" />
              </button>
            )}
            {renderActiveComponent}
          </main>
        </div>
      </div>
    </AnalysisFilterProvider>
  );
}
