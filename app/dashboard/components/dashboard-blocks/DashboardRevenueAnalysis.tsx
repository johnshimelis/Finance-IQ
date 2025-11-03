import React, { useEffect, useMemo, useState } from "react";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";
import RevenueAnalysisSection from "@/app/components/blocks/sections/RevenueAnalysisSection";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TrendingUp, BarChart3, AreaChart } from "lucide-react";
import { useDrawerPortal } from "@/app/components/portal/DrawerPortalHost";
import {
  getFriendlyComparisonOptions,
  parsePeriodKey,
} from "@/app/finance-report/utils/topAccountsUtils";

interface DashboardRevenueAnalysisProps {
  block?: any; // Block data with title/description (for editing support)
  title?: string;
  description?: string;
  config?: {
    chartTitle?: string;
    listTitle?: string;
    maxListItems?: number;
    monthsToShow?: number;
    listViewMode?: "revenue" | "budget" | "both";
    chartViewMode?: "revenue" | "budget" | "both";
    layoutOrientation?: "horizontal" | "vertical";
    chartType?: "line" | "bar" | "area";
    comparisonPeriodKey?: string | null;
  };
  // Future edit support props
  isEditSidebarOpen?: boolean;
  onEditSidebarChange?: (isOpen: boolean) => void;
  onUpdate?: (block: any) => void;
}

// Chart type options with icons
const chartTypeOptions = [
  { value: "line", label: "Line", icon: TrendingUp },
  { value: "bar", label: "Bar", icon: BarChart3 },
  { value: "area", label: "Area", icon: AreaChart },
];

export default function DashboardRevenueAnalysis({
  block,
  title = "Revenue Analysis",
  description,
  config,
  isEditSidebarOpen,
  onEditSidebarChange,
  onUpdate,
}: DashboardRevenueAnalysisProps) {
  const { financialData } = useBoardFinanceContext();
  const drawerPortal = useDrawerPortal();

  const [localEditOpen, setLocalEditOpen] = useState(false);
  const editOpen = onEditSidebarChange ? !!isEditSidebarOpen : localEditOpen;
  const setEditOpen = onEditSidebarChange || setLocalEditOpen;

  // Listen for global edit event dispatched by board overlay
  useEffect(() => {
    const handler = (e: any) => {
      const targetId = e?.detail?.elementId;
      const thisId = block?.id || block?.blockId || block?.elementId;
      if (!targetId || !thisId) return;
      if (targetId === thisId) {
        setEditOpen(true);
      }
    };
    window.addEventListener("open-revenue-analysis-edit", handler as any);
    return () =>
      window.removeEventListener("open-revenue-analysis-edit", handler as any);
  }, [block, setEditOpen]);

  // Preview form state mirroring report sidebar
  const [preview, setPreview] = useState(() => ({
    title: block?.title || title || "Revenue Analysis",
    chartTitle: config?.chartTitle || "Last 6 months vs Budget",
    listTitle: config?.listTitle || "Revenue Mix - Top 10 Accounts",
    monthsToShow: config?.monthsToShow || 6,
    viewMode: (config?.chartViewMode || config?.listViewMode || "both") as
      | "revenue"
      | "budget"
      | "both",
    layoutOrientation: (config?.layoutOrientation ||
      (block as any)?.layoutOrientation ||
      "horizontal") as "horizontal" | "vertical",
    chartType: (config?.chartType || (block as any)?.chartType || "bar") as
      | "line"
      | "bar"
      | "area",
    comparisonPeriodKey: (config?.comparisonPeriodKey ||
      (block as any)?.comparisonPeriodKey ||
      null) as string | null,
  }));

  useEffect(() => {
    setPreview((p) => ({
      ...p,
      title: block?.title || title || p.title,
      chartTitle: config?.chartTitle || p.chartTitle,
      listTitle: config?.listTitle || p.listTitle,
      monthsToShow: config?.monthsToShow || p.monthsToShow,
      viewMode: (config?.chartViewMode ||
        config?.listViewMode ||
        p.viewMode) as "revenue" | "budget" | "both",
      layoutOrientation: (config?.layoutOrientation ||
        (block as any)?.layoutOrientation ||
        p.layoutOrientation) as "horizontal" | "vertical",
      chartType: (config?.chartType ||
        (block as any)?.chartType ||
        p.chartType) as "line" | "bar" | "area",
      comparisonPeriodKey: (config?.comparisonPeriodKey ||
        (block as any)?.comparisonPeriodKey ||
        p.comparisonPeriodKey) as string | null,
    }));
  }, [
    block,
    title,
    config?.chartTitle,
    config?.listTitle,
    config?.monthsToShow,
    config?.chartViewMode,
    config?.listViewMode,
    config?.layoutOrientation,
    config?.chartType,
    config?.comparisonPeriodKey,
  ]);

  const handleSave = () => {
    const updated = {
      ...block,
      title: preview.title,
      chartTitle: preview.chartTitle,
      listTitle: preview.listTitle,
      monthsToShow: Math.min(
        12,
        Math.max(3, Number(preview.monthsToShow) || 6)
      ),
      chartViewMode: preview.viewMode,
      listViewMode: preview.viewMode,
      layoutOrientation: preview.layoutOrientation,
      chartType: preview.chartType,
      comparisonPeriodKey: preview.comparisonPeriodKey,
    };
    onUpdate?.(updated);
    setEditOpen(false);
  };

  // Process financial data into the format expected by RevenueAnalysisSection
  const processedData = useMemo(() => {
    if (!financialData) return undefined;

    // Get all periods sorted by date
    const monthNames = [
      "january",
      "february",
      "march",
      "april",
      "may",
      "june",
      "july",
      "august",
      "september",
      "october",
      "november",
      "december",
    ];

    const periods = Object.keys(financialData)
      .filter((key) => {
        const parts = key.split("-");
        return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
      })
      .map((key) => {
        const [month, year] = key.split("-");
        const monthIndex = monthNames.indexOf(month.toLowerCase());
        return {
          key,
          month: month.toLowerCase(),
          year: parseInt(year),
          monthIndex,
          date: new Date(parseInt(year), monthIndex >= 0 ? monthIndex : 0),
        };
      })
      .filter((item) => item.monthIndex !== -1 && !isNaN(item.year))
      .sort((a, b) => a.date.getTime() - b.date.getTime());

    if (periods.length === 0) return undefined;

    // Get current period (most recent)
    const currentPeriod = periods[periods.length - 1].key;
    const previousPeriod =
      periods.length > 1 ? periods[periods.length - 2].key : undefined;

    return {
      periodData: financialData,
      currentPeriod,
      previousPeriod,
    };
  }, [financialData]);

  // Get available periods for comparison selector
  const availablePeriodKeys = useMemo(() => {
    if (!financialData) return [];
    return Object.keys(financialData)
      .filter((k) => /-\d{4}$/.test(k))
      .sort((a, b) => {
        const months = [
          "january",
          "february",
          "march",
          "april",
          "may",
          "june",
          "july",
          "august",
          "september",
          "october",
          "november",
          "december",
        ];
        const toDate = (key: string) => {
          const [m, y] = key.split("-");
          return new Date(parseInt(y), months.indexOf(m.toLowerCase()));
        };
        return toDate(a).getTime() - toDate(b).getTime();
      })
      .reverse();
  }, [financialData]);

  // Get comparison options
  const comparisonOptions = useMemo(() => {
    if (!processedData?.currentPeriod || availablePeriodKeys.length === 0) {
      return [{ value: "none", label: "None", isFriendly: true }];
    }
    return getFriendlyComparisonOptions(
      processedData.currentPeriod,
      availablePeriodKeys
    );
  }, [processedData?.currentPeriod, availablePeriodKeys]);

  if (!financialData) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <p className="text-muted-foreground">No financial data available</p>
      </div>
    );
  }

  // Open/close drawer via portal host instead of inline
  useEffect(() => {
    const id = `revenue-analysis-${block?.id || "standalone"}`;
    if (!editOpen) {
      drawerPortal.closeDrawer(id);
      return;
    }
    const node = (
      <>
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-black bg-opacity-25 z-40"
          onClick={() => setEditOpen(false)}
        />
        {/* Right Drawer */}
        <div
          className="fixed top-0 right-0 h-full w-[400px] bg-card shadow-2xl z-50 flex flex-col border-l border-gray-100"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-foreground">
              Edit Revenue Analysis
            </h3>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => setEditOpen(false)}
            >
              ✕
            </Button>
          </div>
          <div className="p-4 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="ra-title">Title</Label>
              <Input
                id="ra-title"
                value={preview.title}
                onChange={(e) =>
                  setPreview((p) => ({ ...p, title: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ra-chart-title">Chart Title</Label>
              <Input
                id="ra-chart-title"
                value={preview.chartTitle}
                onChange={(e) =>
                  setPreview((p) => ({ ...p, chartTitle: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ra-list-title">List Title</Label>
              <Input
                id="ra-list-title"
                value={preview.listTitle}
                onChange={(e) =>
                  setPreview((p) => ({ ...p, listTitle: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ra-months">Months to Show (3–12)</Label>
              <Input
                id="ra-months"
                type="number"
                min={3}
                max={12}
                value={preview.monthsToShow as any}
                onChange={(e) => {
                  const v = Math.min(
                    12,
                    Math.max(3, Number(e.target.value) || 6)
                  );
                  setPreview((p) => ({ ...p, monthsToShow: v }));
                }}
              />
            </div>
            <div className="space-y-2">
              <Label>View Mode</Label>
              <div className="flex gap-2">
                <Button
                  variant={
                    preview.viewMode === "revenue" ? "default" : "outline"
                  }
                  size="sm"
                  onClick={() =>
                    setPreview((p) => ({ ...p, viewMode: "revenue" }))
                  }
                >
                  Revenue
                </Button>
                <Button
                  variant={
                    preview.viewMode === "budget" ? "default" : "outline"
                  }
                  size="sm"
                  onClick={() =>
                    setPreview((p) => ({ ...p, viewMode: "budget" }))
                  }
                >
                  Budget
                </Button>
                <Button
                  variant={preview.viewMode === "both" ? "default" : "outline"}
                  size="sm"
                  onClick={() =>
                    setPreview((p) => ({ ...p, viewMode: "both" }))
                  }
                >
                  Both
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Layout Orientation</Label>
              <div className="flex gap-2">
                <Button
                  variant={
                    preview.layoutOrientation === "horizontal"
                      ? "default"
                      : "outline"
                  }
                  size="sm"
                  onClick={() =>
                    setPreview((p) => ({
                      ...p,
                      layoutOrientation: "horizontal",
                    }))
                  }
                >
                  Horizontal
                </Button>
                <Button
                  variant={
                    preview.layoutOrientation === "vertical"
                      ? "default"
                      : "outline"
                  }
                  size="sm"
                  onClick={() =>
                    setPreview((p) => ({
                      ...p,
                      layoutOrientation: "vertical",
                    }))
                  }
                >
                  Vertical
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Chart Type</Label>
              <Select
                value={preview.chartType}
                onValueChange={(value) =>
                  setPreview((p) => ({
                    ...p,
                    chartType: value as "line" | "bar" | "area",
                  }))
                }
              >
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover border border-border shadow-lg">
                  {chartTypeOptions.map((option) => {
                    const IconComponent = option.icon;
                    return (
                      <SelectItem key={option.value} value={option.value}>
                        <div className="flex items-center space-x-2">
                          <IconComponent className="w-3 h-3" />
                          <span>{option.label}</span>
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Compare With</Label>
              <Select
                value={preview.comparisonPeriodKey || "none"}
                onValueChange={(value) =>
                  setPreview((p) => ({
                    ...p,
                    comparisonPeriodKey: value === "none" ? null : value,
                  }))
                }
              >
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover border border-border shadow-lg">
                  {comparisonOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="border-t border-gray-100 p-3 flex gap-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setEditOpen(false)}
            >
              Cancel
            </Button>
            <Button className="flex-1" onClick={handleSave}>
              Save
            </Button>
          </div>
        </div>
      </>
    );
    drawerPortal.openDrawer(id, node);
    return () => drawerPortal.closeDrawer(id);
  }, [editOpen, block?.id, preview, drawerPortal]);

  return (
    <div className="bg-white dark:bg-gray-900 rounded-lg shadow h-full p-5">
      <RevenueAnalysisSection
        title={editOpen ? preview.title : title}
        rawData={processedData}
        monthsToShow={
          editOpen
            ? Number(preview.monthsToShow) || 6
            : config?.monthsToShow || 6
        }
        listViewMode={
          editOpen
            ? preview.viewMode
            : config?.chartViewMode || config?.listViewMode
        }
        chartViewMode={
          editOpen
            ? preview.viewMode
            : config?.chartViewMode || config?.listViewMode
        }
        layoutOrientation={
          editOpen
            ? preview.layoutOrientation
            : config?.layoutOrientation ||
              (block as any)?.layoutOrientation ||
              "horizontal"
        }
        comparisonPeriodKey={
          editOpen
            ? preview.comparisonPeriodKey
            : config?.comparisonPeriodKey ||
              (block as any)?.comparisonPeriodKey ||
              null
        }
        chartConfig={{
          title: editOpen
            ? preview.chartTitle
            : config?.chartTitle || "Last 6 months vs Budget",
          type: editOpen
            ? preview.chartType
            : config?.chartType || (block as any)?.chartType || "bar",
          legend: true,
          grid: true,
        }}
        listConfig={{
          title: editOpen
            ? preview.listTitle
            : config?.listTitle || "Revenue Mix - Top 10 Accounts",
          highlightFirst: true,
        }}
        canEdit={true}
        loggedIn={true}
      />
    </div>
  );
}
