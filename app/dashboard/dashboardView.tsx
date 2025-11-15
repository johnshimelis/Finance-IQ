"use client";

import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { DashboardView } from "@/components/sidebar";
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
import { ClipboardList } from "lucide-react";
import AnalysisTabs from "./components/analysis-tabs";

export default function Dashboard() {
  const searchParams = useSearchParams();
  const [activeView, setActiveView] = useState<DashboardView>("kpi");
  const { year, month, viewMode, activeQuarter, isInitialized } =
    useDateContext();

  // State persistence for components
  const [componentStates, setComponentStates] = useState<Record<string, any>>(
    {}
  );

  // Initialize view from URL parameter
  useEffect(() => {
    const viewParam = searchParams.get("view") as DashboardView | null;
    if (viewParam && ["kpi", "financials", "profitability", "cashflow", "trend", "tasks", "cfo-chat", "settings"].includes(viewParam)) {
      setActiveView(viewParam);
    }
  }, [searchParams]);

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
      <div className="flex flex-col h-full">
        <main className="flex-1 overflow-auto bg-muted relative">
          {/* Discovery Header Section */}
          <div className="bg-muted px-6 pt-6 pb-4">
            <h1 className="text-3xl font-bold text-[#081D40] dark:text-white mb-2">
              Discovery
            </h1>
            <p className="text-base text-muted-foreground">
              Comprehensive financial insights and performance metrics
            </p>
          </div>
          <AnalysisTabs
            activeView={activeView}
            onViewChange={handleViewChange}
          />
          <div className="p-6">{renderActiveComponent}</div>
        </main>
      </div>
    </AnalysisFilterProvider>
  );
}
