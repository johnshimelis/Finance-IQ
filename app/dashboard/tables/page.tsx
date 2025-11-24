"use client";

import { useEffect, useState } from "react";
import Sidebar, { DashboardView } from "@/components/sidebar";
import TablesAndFinancialsPage from "./components/TablesAndFinancialsPage";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { useTablesTokenSync } from "@/app/hooks/useTablesTokenSync";
import BlurryFeature from "@/app/components/blurryFeature";

export default function TablesPage() {
  const [activeView, setActiveView] = useState<DashboardView>("kpi");

  // Get NetSuite instance context
  const { selectedInstance } = useNetSuiteInstance();

  // Enable automatic Tables sync on token refresh
  useTablesTokenSync();

  // Check if we're in demo mode
  const isDemoMode = selectedInstance?.id === "demo-instance";
  // Monitor selectedInstance changes to update demo mode
  useEffect(() => {
    if (selectedInstance) {
      console.log("Selected instance changed:", selectedInstance.id);
      // The isDemoMode will automatically update since it's derived from selectedInstance
      // You can add any additional logic here if needed when instance changes
    }
  }, [selectedInstance]);

  return (
    <div className="flex-1 overflow-auto bg-muted">
      <BlurryFeature
        message="Add NetSuite company to use financial tables feature"
        subMessage="Connect your NetSuite account to access the full financial tables functionality"
        className={isDemoMode ? "hidden" : ""}
      >
        <TablesAndFinancialsPage />
      </BlurryFeature>
    </div>
  );
}
