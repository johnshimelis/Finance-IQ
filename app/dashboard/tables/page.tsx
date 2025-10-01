"use client";

import { useEffect, useState } from "react";
import Sidebar, { DashboardView } from "@/components/sidebar";
import UnifiedDashboardSection from "@/app/dashboard/componenets/UnifiedDashboardSection";
import Accounts from "@/app/dashboard/componenets/accounts";
import Subsidiaries from "@/app/dashboard/componenets/subsidiaries";
import Locations from "@/app/dashboard/componenets/locations";
import Departments from "@/app/dashboard/componenets/departments";
import Classes from "@/app/dashboard/componenets/classes";
import Placeholder from "@/app/dashboard/componenets/placeholder";
import KPIDashboard from "@/app/dashboard/componenets/kpi-dashboard";
import Financials from "@/app/dashboard/componenets/financials";
import Profitability from "@/app/components/profitability";
import { ClipboardList, DatabaseBackup } from "lucide-react";
import AccountReclassification from "@/components/AccountReclassification";
import FinancialDashboard from "@/components/financial-dashboard";
import CashFlowOverall from "../componenets/cash-flow-overall";
import BlurryFeature from "@/app/components/blurryFeature";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { useTablesTokenSync } from "@/app/hooks/useTablesTokenSync";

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
    <div className="flex-1 overflow-auto bg-muted p-6">
      {/*<BlurryFeature
        message="Add netsuite company to use finacial tables feature"
        subMessage="Connect your NetSuite account to access the full financial tables functionality"
        className={isDemoMode ? "hidden" : ""}
      >*/}
      <UnifiedDashboardSection />
      {/*</BlurryFeature>*/}
    </div>
  );
}
