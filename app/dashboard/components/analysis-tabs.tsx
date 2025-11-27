"use client";

import {
  Activity,
  BarChart3,
  DollarSign,
  MessageCircle,
  Settings,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { DashboardView } from "@/components/sidebar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

interface AnalysisTabsProps {
  activeView: DashboardView;
  onViewChange: (view: DashboardView) => void;
}

const tabItems = [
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
  // {
  //   key: "cfo-chat" as DashboardView,
  //   icon: MessageCircle,
  //   label: "CFO Chat",
  // },
  {
    key: "settings" as DashboardView,
    icon: Settings,
    label: "Settings",
  },
];

export default function AnalysisTabs({
  activeView,
  onViewChange,
}: AnalysisTabsProps) {
  return (
    <div className="sticky top-0 z-10 bg-muted border-b border-border">
      <div className="px-6 py-2">
        <Tabs
          value={activeView}
          onValueChange={(value) => onViewChange(value as DashboardView)}
          className="w-full"
        >
          <TabsList className="w-full justify-start bg-transparent h-auto p-0 gap-1 overflow-x-auto snap-x [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {tabItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.key;

              return (
                <TabsTrigger
                  key={item.key}
                  value={item.key}
                  className={cn(
                    "inline-flex items-center gap-2 whitespace-nowrap rounded-md px-4 py-2.5 text-sm font-medium transition-all duration-200 snap-start",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                    "data-[state=active]:bg-[#0074C7] data-[state=active]:text-white data-[state=active]:shadow-md",
                    "data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:bg-muted data-[state=inactive]:hover:text-[#081D40] dark:data-[state=inactive]:hover:text-white",
                    "min-w-fit flex-shrink-0"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 flex-shrink-0 transition-colors",
                      isActive
                        ? "text-white"
                        : "text-muted-foreground"
                    )}
                  />
                  <span className="hidden sm:inline">{item.label}</span>
                  <span className="sm:hidden">{item.label.split(" ")[0]}</span>
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>
      </div>
    </div>
  );
}

