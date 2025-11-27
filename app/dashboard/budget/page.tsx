"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
// Import our new components
import LoadingScreen from "./components/LoadingScreen";
import BudgetFilters from "./components/BudgetFilters";
import BudgetSummaryCard from "./components/BudgetSummaryCard";
import BudgetTable from "./components/BudgetTable";
import { useBudgetData } from "./hooks/useBudgetData";
import BlurryFeature from "@/app/components/blurryFeature";

export default function BudgetAnalysisPage() {
  // Set to false when page is ready for production
  const isUnderConstruction = true;

  const {
    budgetData,
    loading,
    selectedYear,
    selectedBudgetType,
    availableYears,
    monthOrder,
    monthlyBudgetByAccount,
    monthlyBudgetByDepartment,
    monthlyBudgetByClass,
    accountTotal,
    departmentTotal,
    classTotal,
    setSelectedYear,
    setSelectedBudgetType,
    loadBudgetData,
    exportToCSV,
  } = useBudgetData({ enabled: !isUnderConstruction });

  // Show loading screen on initial load
  if (loading && budgetData.length === 0) {
    return <LoadingScreen />;
  }

  // Get current view data and totals
  const getCurrentViewData = () => {
    switch (selectedBudgetType) {
      case "accounts":
        return {
          data: monthlyBudgetByAccount,
          total: accountTotal,
          count: Object.keys(monthlyBudgetByAccount).length,
          title: "Budget by Account",
          type: "accounts" as const,
          bgColor: "bg-[#0074C7]/5",
          countLabel: "accounts",
        };
      case "departments":
        return {
          data: monthlyBudgetByDepartment,
          total: departmentTotal,
          count: Object.keys(monthlyBudgetByDepartment).length,
          title: "Budget by Department",
          type: "departments" as const,
          bgColor: "bg-[#59C1E8]/10",
          countLabel: "departments",
        };
      case "timeline":
        return {
          data: monthlyBudgetByClass,
          total: classTotal,
          count: Object.keys(monthlyBudgetByClass).length,
          title: "Budget by Class",
          type: "classes" as const,
          bgColor: "bg-[#59C1E8]/15",
          countLabel: "classes",
        };
      default:
        return {
          data: monthlyBudgetByAccount,
          total: accountTotal,
          count: Object.keys(monthlyBudgetByAccount).length,
          title: "Budget by Account",
          type: "accounts" as const,
          bgColor: "bg-[#0074C7]/5",
          countLabel: "accounts",
        };
    }
  };

  const currentView = getCurrentViewData();

  return (
    <div className="min-h-screen bg-muted">
      <BlurryFeature
        message="Budget page under construction"
        subMessage="Budget analysis feature is currently being developed"
        className="hidden"
      >
        <div className="container mx-auto px-2 sm:px-4 py-2 sm:py-4 max-w-none">
          {/* Budget Filters */}
          <BudgetFilters
            availableYears={availableYears}
            selectedYear={selectedYear}
            selectedBudgetType={selectedBudgetType}
            loading={loading}
            onYearChange={setSelectedYear}
            onBudgetTypeChange={setSelectedBudgetType}
            onRefresh={loadBudgetData}
          />

          {budgetData.length > 0 ? (
            <div className="space-y-4">
              {/* Summary Card */}
              <BudgetSummaryCard
                title={`Total ${
                  currentView.title.split(" ")[2]
                } Budget - ${selectedYear}`}
                amount={currentView.total}
                count={currentView.count}
                countLabel={currentView.countLabel}
                bgColor={currentView.bgColor}
              />

              {/* Budget Table */}
              <BudgetTable
                title={currentView.title}
                type={currentView.type}
                data={currentView.data}
                monthOrder={monthOrder}
                selectedYear={selectedYear}
              />
            </div>
          ) : (
            !loading && (
              <div className="flex justify-center py-8 sm:py-12">
                <Alert className="max-w-md">
                  <AlertCircle className="w-4 h-4" />
                  <AlertDescription>
                    Click "Refresh" to fetch your NetSuite budget information.
                  </AlertDescription>
                </Alert>
              </div>
            )
          )}
        </div>
      </BlurryFeature>
    </div>
  );
}
