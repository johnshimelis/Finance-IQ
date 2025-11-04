import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { X, BarChart3, TrendingUp, AreaChart } from "lucide-react";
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
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import RevenueAnalysisSection from "@/app/components/blocks/sections/RevenueAnalysisSection";
import { useFinanceData } from "../../contexts/FinanceDataContext";
import { getFriendlyComparisonOptions } from "../../utils/topAccountsUtils";
import { Permissions } from "../../types/permissions";
import { RevenueAnalysisBlock as RevenueAnalysisBlockType } from "@/app/components/blocks/types/blocks";

interface RevenueAnalysisBlockComponentProps {
  permissions: Permissions | null;
  block: RevenueAnalysisBlockType;
  onUpdate: (block: RevenueAnalysisBlockType) => void;
  onDelete: (blockId: string) => void;
  isSelected?: boolean;
  onSelect?: () => void;
  onDragStart?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
  isDragging?: boolean;
  reportData: any;
  onContentChange: (field: string, value: string) => void;
  financialData: any;
  selectedPeriod: any;
  isEditSidebarOpen?: boolean;
  onEditSidebarChange?: (isOpen: boolean) => void;
  onDragEnter?: (e: React.DragEvent) => void;
  onDragLeave?: (e: React.DragEvent) => void;
  isDropTarget?: boolean;
  loggedIn?: boolean;
}

// Chart type options with icons
const chartTypeOptions = [
  { value: "line", label: "Line", icon: TrendingUp },
  { value: "bar", label: "Bar", icon: BarChart3 },
  { value: "area", label: "Area", icon: AreaChart },
];

// Available chart colors - Green theme for Revenue Analysis
const chartColors = [
  { value: "#10b981", label: "Green 500", color: "#10b981" },
  { value: "#059669", label: "Green 600", color: "#059669" },
  { value: "#047857", label: "Green 700", color: "#047857" },
  { value: "#065f46", label: "Green 800", color: "#065f46" },
  { value: "#34d399", label: "Green 400", color: "#34d399" },
  { value: "#6ee7b7", label: "Green 300", color: "#6ee7b7" },
  { value: "#16a34a", label: "Green 600 Alt", color: "#16a34a" },
  { value: "#15803d", label: "Green 700 Alt", color: "#15803d" },
  { value: "#e5e7eb", label: "Gray 200", color: "#e5e7eb" },
  { value: "#d1d5db", label: "Gray 300", color: "#d1d5db" },
  { value: "#9ca3af", label: "Gray 400", color: "#9ca3af" },
  { value: "#6b7280", label: "Gray 500", color: "#6b7280" },
];

export default function RevenueAnalysisBlockComponent({
  permissions,
  block,
  onUpdate,
  onDelete,
  isSelected = false,
  onSelect,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging = false,
  reportData,
  onContentChange,
  financialData,
  selectedPeriod,
  isEditSidebarOpen = false,
  onEditSidebarChange,
  onDragEnter,
  onDragLeave,
  isDropTarget,
  loggedIn = true,
}: RevenueAnalysisBlockComponentProps) {
  const { financialData: contextFinancialData, loadingFinancialData } =
    useFinanceData();
  const canEdit = permissions?.canEdit;

  // Use external sidebar state if provided, otherwise use local state
  const [localEditSidebarOpen, setLocalEditSidebarOpen] = useState(false);
  const editSidebarOpen = onEditSidebarChange
    ? isEditSidebarOpen
    : localEditSidebarOpen;
  const setEditSidebarOpen = onEditSidebarChange
    ? onEditSidebarChange
    : setLocalEditSidebarOpen;

  const [previewData, setPreviewData] = useState<
    RevenueAnalysisBlockType & {
      listViewMode?: "revenue" | "expense" | "both";
      chartViewMode?: "revenue" | "expense" | "both";
      chartLegend?: boolean;
      chartGrid?: boolean;
      chartPrimaryColor?: string;
      chartSecondaryColor?: string;
      chartComparisonPeriodKey?: string | null;
      listSortBy?: "value" | "name";
      listHighlightFirst?: boolean;
      listComparisonPeriodKey?: string | null;
    }
  >(() => ({
    ...block,
    chartTitle: block.chartTitle || "Last 6 months vs Expense",
    listTitle: block.listTitle || "Revenue Mix - Top 10 Accounts",
    maxListItems: block.maxListItems || 10,
    monthsToShow: block.monthsToShow || 6,
    listViewMode: (block as any).listViewMode || "both",
    chartViewMode: (block as any).chartViewMode || "both",
    layoutOrientation:
      (block as any).layoutOrientation ||
      block.layoutOrientation ||
      "horizontal",
    chartType: (block as any).chartType || block.chartType || "bar",
    comparisonPeriodKey:
      (block as any).comparisonPeriodKey || block.comparisonPeriodKey || null,
    // Chart-specific settings with defaults
    chartLegend: (block as any).chartLegend !== false,
    chartGrid: (block as any).chartGrid !== false,
    chartPrimaryColor: (block as any).chartPrimaryColor || "#10b981",
    chartSecondaryColor: (block as any).chartSecondaryColor || "#e5e7eb",
    chartComparisonPeriodKey:
      (block as any).chartComparisonPeriodKey ||
      (block as any).comparisonPeriodKey ||
      block.comparisonPeriodKey ||
      null,
    // List-specific settings with defaults
    listSortBy: (block as any).listSortBy || "value",
    listHighlightFirst: (block as any).listHighlightFirst !== false,
    listComparisonPeriodKey: (block as any).listComparisonPeriodKey || null,
  }));

  useEffect(() => {
    setPreviewData((prev) => ({
      ...prev,
      ...block,
      chartTitle: block.chartTitle || "Last 6 months vs Expense",
      listTitle: block.listTitle || "Revenue Mix - Top 10 Accounts",
      maxListItems: block.maxListItems || 10,
      monthsToShow: block.monthsToShow || 6,
      listViewMode:
        (block as any).listViewMode || (prev as any).listViewMode || "both",
      chartViewMode:
        (block as any).chartViewMode || (prev as any).chartViewMode || "both",
      layoutOrientation:
        (block as any).layoutOrientation ||
        block.layoutOrientation ||
        prev.layoutOrientation ||
        "horizontal",
      chartType:
        (block as any).chartType || block.chartType || prev.chartType || "bar",
      comparisonPeriodKey:
        (block as any).comparisonPeriodKey ||
        block.comparisonPeriodKey ||
        prev.comparisonPeriodKey ||
        null,
      // Chart-specific settings
      chartLegend:
        (block as any).chartLegend !== false
          ? (block as any).chartLegend !== undefined
            ? (block as any).chartLegend
            : prev.chartLegend !== false
          : false,
      chartGrid:
        (block as any).chartGrid !== false
          ? (block as any).chartGrid !== undefined
            ? (block as any).chartGrid
            : prev.chartGrid !== false
          : false,
      chartPrimaryColor:
        (block as any).chartPrimaryColor || prev.chartPrimaryColor || "#10b981",
      chartSecondaryColor:
        (block as any).chartSecondaryColor ||
        prev.chartSecondaryColor ||
        "#e5e7eb",
      chartComparisonPeriodKey:
        (block as any).chartComparisonPeriodKey !== undefined
          ? (block as any).chartComparisonPeriodKey
          : (block as any).comparisonPeriodKey ||
            block.comparisonPeriodKey ||
            prev.chartComparisonPeriodKey ||
            null,
      // List-specific settings
      listSortBy: (block as any).listSortBy || prev.listSortBy || "value",
      listHighlightFirst:
        (block as any).listHighlightFirst !== false
          ? (block as any).listHighlightFirst !== undefined
            ? (block as any).listHighlightFirst
            : prev.listHighlightFirst !== false
          : false,
      listComparisonPeriodKey:
        (block as any).listComparisonPeriodKey !== undefined
          ? (block as any).listComparisonPeriodKey
          : prev.listComparisonPeriodKey || null,
    }));
  }, [block]);

  // Process financial data into the format expected by RevenueAnalysisSection
  const processedData = useMemo(() => {
    const dataSource = contextFinancialData || financialData;
    if (!dataSource) return undefined;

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

    const periods = Object.keys(dataSource)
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

    // Get current period from selectedPeriod or use most recent
    let currentPeriod: string;
    if (selectedPeriod) {
      // Convert selectedPeriod to the format used in financialData
      if (typeof selectedPeriod === "string") {
        currentPeriod = selectedPeriod;
      } else if (selectedPeriod.month && selectedPeriod.year) {
        const monthIndex = selectedPeriod.month - 1;
        const monthName = monthNames[monthIndex];
        currentPeriod = `${monthName}-${selectedPeriod.year}`;
      } else {
        currentPeriod = periods[periods.length - 1].key;
      }
    } else {
      currentPeriod = periods[periods.length - 1].key;
    }

    const currentPeriodIndex = periods.findIndex(
      (p) => p.key === currentPeriod
    );
    const previousPeriod =
      currentPeriodIndex > 0 ? periods[currentPeriodIndex - 1].key : undefined;

    return {
      periodData: dataSource,
      currentPeriod,
      previousPeriod,
    };
  }, [contextFinancialData, financialData, selectedPeriod]);

  // Get available periods for comparison selector
  const availablePeriodKeys = useMemo(() => {
    const dataSource = contextFinancialData || financialData;
    if (!dataSource) return [];
    return Object.keys(dataSource)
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
  }, [contextFinancialData, financialData]);

  // Get comparison options for chart
  const chartComparisonOptions = useMemo(() => {
    if (!processedData?.currentPeriod || availablePeriodKeys.length === 0) {
      return [{ value: "none", label: "None", isFriendly: true }];
    }
    return getFriendlyComparisonOptions(
      processedData.currentPeriod,
      availablePeriodKeys
    );
  }, [processedData?.currentPeriod, availablePeriodKeys]);

  // Get comparison options for list
  const listComparisonOptions = useMemo(() => {
    if (!processedData?.currentPeriod || availablePeriodKeys.length === 0) {
      return [{ value: "none", label: "None", isFriendly: true }];
    }
    return getFriendlyComparisonOptions(
      processedData.currentPeriod,
      availablePeriodKeys
    );
  }, [processedData?.currentPeriod, availablePeriodKeys]);

  const handleSave = () => {
    onUpdate(previewData);
    setEditSidebarOpen(false);
  };

  const handleCancelEdit = () => {
    setPreviewData({
      ...block,
      chartTitle: block.chartTitle || "Last 6 months vs Expense",
      listTitle: block.listTitle || "Revenue Mix - Top 10 Accounts",
      maxListItems: block.maxListItems || 10,
      monthsToShow: block.monthsToShow || 6,
      listViewMode: (block as any).listViewMode || "both",
      chartViewMode: (block as any).chartViewMode || "both",
      layoutOrientation:
        (block as any).layoutOrientation ||
        block.layoutOrientation ||
        "horizontal",
      chartType: (block as any).chartType || block.chartType || "bar",
      comparisonPeriodKey:
        (block as any).comparisonPeriodKey || block.comparisonPeriodKey || null,
      chartLegend: (block as any).chartLegend !== false,
      chartGrid: (block as any).chartGrid !== false,
      chartPrimaryColor: (block as any).chartPrimaryColor || "#10b981",
      chartSecondaryColor: (block as any).chartSecondaryColor || "#e5e7eb",
      chartComparisonPeriodKey:
        (block as any).chartComparisonPeriodKey ||
        (block as any).comparisonPeriodKey ||
        block.comparisonPeriodKey ||
        null,
      listSortBy: (block as any).listSortBy || "value",
      listHighlightFirst: (block as any).listHighlightFirst !== false,
      listComparisonPeriodKey: (block as any).listComparisonPeriodKey || null,
    });
    setEditSidebarOpen(false);
  };

  const handleDelete = () => {
    if (window.confirm("Are you sure you want to delete this block?")) {
      onDelete(block.id);
    }
  };

  // Render the edit sidebar via portal for consistent full-page overlay
  const renderSidebar = () => {
    if (!editSidebarOpen || !canEdit) return null;

    return createPortal(
      <>
        {/* Backdrop overlay */}
        <div
          className="fixed inset-0 bg-black bg-opacity-25 z-40"
          onClick={handleCancelEdit}
        />

        {/* Right Drawer - Full height of the page */}
        <div
          className="fixed top-0 right-0 h-full w-[400px] bg-card shadow-2xl z-50 flex flex-col border-l border-gray-100"
          onMouseDown={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h2 className="text-base font-semibold text-foreground">
              Edit Revenue Analysis
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCancelEdit}
              className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Content with Tabs */}
          <div className="flex-1 overflow-y-auto">
            <Tabs defaultValue="component" className="w-full">
              <div className="px-6 pt-4 border-b border-gray-100">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="component">Component</TabsTrigger>
                  <TabsTrigger value="chart">Chart</TabsTrigger>
                  <TabsTrigger value="list">List</TabsTrigger>
                </TabsList>
              </div>

              <div className="p-6">
                {/* Tab 1: Component Settings */}
                <TabsContent value="component" className="space-y-6 mt-0">
                  <div className="space-y-2">
                    <Label htmlFor="title">Title</Label>
                    <Input
                      id="title"
                      value={previewData.title}
                      onChange={(e) =>
                        setPreviewData((prev) => ({
                          ...prev,
                          title: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Description (optional)</Label>
                    <Input
                      id="description"
                      value={previewData.description || ""}
                      onChange={(e) =>
                        setPreviewData((prev) => ({
                          ...prev,
                          description: e.target.value,
                        }))
                      }
                      placeholder="Optional description"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Layout Orientation</Label>
                    <div className="flex gap-2">
                      <Button
                        variant={
                          (previewData as any).layoutOrientation ===
                          "horizontal"
                            ? "default"
                            : "outline"
                        }
                        size="sm"
                        onClick={() =>
                          setPreviewData((prev) => ({
                            ...prev,
                            layoutOrientation: "horizontal",
                          }))
                        }
                      >
                        Horizontal
                      </Button>
                      <Button
                        variant={
                          (previewData as any).layoutOrientation === "vertical"
                            ? "default"
                            : "outline"
                        }
                        size="sm"
                        onClick={() =>
                          setPreviewData((prev) => ({
                            ...prev,
                            layoutOrientation: "vertical",
                          }))
                        }
                      >
                        Vertical
                      </Button>
                    </div>
                  </div>
                </TabsContent>

                {/* Tab 2: Chart Settings */}
                <TabsContent value="chart" className="space-y-6 mt-0">
                  <div className="space-y-2">
                    <Label htmlFor="chartTitle">Chart Title</Label>
                    <Input
                      id="chartTitle"
                      value={previewData.chartTitle}
                      onChange={(e) =>
                        setPreviewData((prev) => ({
                          ...prev,
                          chartTitle: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Chart Type</Label>
                    <Select
                      value={
                        (previewData as any).chartType ||
                        previewData.chartType ||
                        "bar"
                      }
                      onValueChange={(value) =>
                        setPreviewData((prev) => ({
                          ...prev,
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
                    <Label>Chart View Mode</Label>
                    <div className="flex gap-2">
                      <Button
                        variant={
                          (previewData as any).chartViewMode === "revenue"
                            ? "default"
                            : "outline"
                        }
                        size="sm"
                        onClick={() =>
                          setPreviewData((prev) => ({
                            ...prev,
                            chartViewMode: "revenue",
                          }))
                        }
                      >
                        Revenue
                      </Button>
                      <Button
                        variant={
                          (previewData as any).chartViewMode === "expense"
                            ? "default"
                            : "outline"
                        }
                        size="sm"
                        onClick={() =>
                          setPreviewData((prev) => ({
                            ...prev,
                            chartViewMode: "expense",
                          }))
                        }
                      >
                        Expense
                      </Button>
                      <Button
                        variant={
                          (previewData as any).chartViewMode === "both"
                            ? "default"
                            : "outline"
                        }
                        size="sm"
                        onClick={() =>
                          setPreviewData((prev) => ({
                            ...prev,
                            chartViewMode: "both",
                          }))
                        }
                      >
                        Both
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <Label htmlFor="chartLegend" className="cursor-pointer">
                      Legend
                    </Label>
                    <Switch
                      id="chartLegend"
                      checked={previewData.chartLegend !== false}
                      onCheckedChange={(checked) =>
                        setPreviewData((prev) => ({
                          ...prev,
                          chartLegend: checked,
                        }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <Label htmlFor="chartGrid" className="cursor-pointer">
                      Grid Lines
                    </Label>
                    <Switch
                      id="chartGrid"
                      checked={previewData.chartGrid !== false}
                      onCheckedChange={(checked) =>
                        setPreviewData((prev) => ({
                          ...prev,
                          chartGrid: checked,
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-3">
                    <Label>Primary Color</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <button
                          className="w-full h-9 rounded border border-border hover:border-muted-foreground transition-colors flex items-center justify-between px-3"
                          style={{
                            backgroundColor:
                              previewData.chartPrimaryColor || "#10b981",
                          }}
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                          }}
                        >
                          <span className="text-sm text-foreground">
                            {chartColors.find(
                              (c) =>
                                c.color ===
                                (previewData.chartPrimaryColor || "#10b981")
                            )?.label || "Green 500"}
                          </span>
                          <div
                            className="w-4 h-4 rounded border border-border"
                            style={{
                              backgroundColor:
                                previewData.chartPrimaryColor || "#10b981",
                            }}
                          />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent
                        className="w-48 p-3 bg-popover border border-border shadow-lg"
                        side="right"
                        align="start"
                        sideOffset={10}
                      >
                        <div className="grid grid-cols-4 gap-1.5">
                          {chartColors.map((color) => (
                            <button
                              key={color.value}
                              onClick={() =>
                                setPreviewData((prev) => ({
                                  ...prev,
                                  chartPrimaryColor: color.value,
                                }))
                              }
                              onMouseDown={(e) => {
                                e.stopPropagation();
                                e.preventDefault();
                              }}
                              className={`w-7 h-7 rounded border transition-all hover:scale-105 ${
                                (previewData.chartPrimaryColor || "#10b981") ===
                                color.value
                                  ? "border-gray-900 ring-2 ring-blue-500"
                                  : "border-border"
                              }`}
                              style={{ backgroundColor: color.color }}
                              title={color.label}
                            />
                          ))}
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div className="space-y-3">
                    <Label>Secondary Color</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <button
                          className="w-full h-9 rounded border border-border hover:border-muted-foreground transition-colors flex items-center justify-between px-3"
                          style={{
                            backgroundColor:
                              previewData.chartSecondaryColor || "#e5e7eb",
                          }}
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                          }}
                        >
                          <span className="text-sm text-foreground">
                            {chartColors.find(
                              (c) =>
                                c.color ===
                                (previewData.chartSecondaryColor || "#e5e7eb")
                            )?.label || "Gray 200"}
                          </span>
                          <div
                            className="w-4 h-4 rounded border border-border"
                            style={{
                              backgroundColor:
                                previewData.chartSecondaryColor || "#e5e7eb",
                            }}
                          />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent
                        className="w-48 p-3 bg-popover border border-border shadow-lg"
                        side="right"
                        align="start"
                        sideOffset={10}
                      >
                        <div className="grid grid-cols-4 gap-1.5">
                          {chartColors.map((color) => (
                            <button
                              key={color.value}
                              onClick={() =>
                                setPreviewData((prev) => ({
                                  ...prev,
                                  chartSecondaryColor: color.value,
                                }))
                              }
                              onMouseDown={(e) => {
                                e.stopPropagation();
                                e.preventDefault();
                              }}
                              className={`w-7 h-7 rounded border transition-all hover:scale-105 ${
                                (previewData.chartSecondaryColor ||
                                  "#e5e7eb") === color.value
                                  ? "border-gray-900 ring-2 ring-blue-500"
                                  : "border-border"
                              }`}
                              style={{ backgroundColor: color.color }}
                              title={color.label}
                            />
                          ))}
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div className="space-y-2">
                    <Label>Compare With</Label>
                    <Select
                      value={previewData.chartComparisonPeriodKey || "none"}
                      onValueChange={(value) =>
                        setPreviewData((prev) => ({
                          ...prev,
                          chartComparisonPeriodKey:
                            value === "none" ? null : value,
                        }))
                      }
                    >
                      <SelectTrigger className="h-9 text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-popover border border-border shadow-lg">
                        {chartComparisonOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </TabsContent>

                {/* Tab 3: List Settings */}
                <TabsContent value="list" className="space-y-6 mt-0">
                  <div className="space-y-2">
                    <Label htmlFor="listTitle">List Title</Label>
                    <Input
                      id="listTitle"
                      value={previewData.listTitle}
                      onChange={(e) =>
                        setPreviewData((prev) => ({
                          ...prev,
                          listTitle: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="maxListItems">Max List Items</Label>
                    <Input
                      id="maxListItems"
                      type="number"
                      min="1"
                      max="20"
                      value={previewData.maxListItems}
                      onChange={(e) =>
                        setPreviewData((prev) => ({
                          ...prev,
                          maxListItems: parseInt(e.target.value) || 10,
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>List View Mode</Label>
                    <div className="flex gap-2">
                      <Button
                        variant={
                          (previewData as any).listViewMode === "revenue"
                            ? "default"
                            : "outline"
                        }
                        size="sm"
                        onClick={() =>
                          setPreviewData((prev) => ({
                            ...prev,
                            listViewMode: "revenue",
                          }))
                        }
                      >
                        Revenue
                      </Button>
                      <Button
                        variant={
                          (previewData as any).listViewMode === "expense"
                            ? "default"
                            : "outline"
                        }
                        size="sm"
                        onClick={() =>
                          setPreviewData((prev) => ({
                            ...prev,
                            listViewMode: "expense",
                          }))
                        }
                      >
                        Expense
                      </Button>
                      <Button
                        variant={
                          (previewData as any).listViewMode === "both"
                            ? "default"
                            : "outline"
                        }
                        size="sm"
                        onClick={() =>
                          setPreviewData((prev) => ({
                            ...prev,
                            listViewMode: "both",
                          }))
                        }
                      >
                        Both
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Sort By</Label>
                    <Select
                      value={previewData.listSortBy || "value"}
                      onValueChange={(value) =>
                        setPreviewData((prev) => ({
                          ...prev,
                          listSortBy: value as "value" | "name",
                        }))
                      }
                    >
                      <SelectTrigger className="h-9 text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-popover border border-border shadow-lg">
                        <SelectItem value="value">Value</SelectItem>
                        <SelectItem value="name">Name</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center justify-between">
                    <Label
                      htmlFor="listHighlightFirst"
                      className="cursor-pointer"
                    >
                      Highlight First
                    </Label>
                    <Switch
                      id="listHighlightFirst"
                      checked={previewData.listHighlightFirst !== false}
                      onCheckedChange={(checked) =>
                        setPreviewData((prev) => ({
                          ...prev,
                          listHighlightFirst: checked,
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Compare With</Label>
                    <Select
                      value={previewData.listComparisonPeriodKey || "none"}
                      onValueChange={(value) =>
                        setPreviewData((prev) => ({
                          ...prev,
                          listComparisonPeriodKey:
                            value === "none" ? null : value,
                        }))
                      }
                    >
                      <SelectTrigger className="h-9 text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-popover border border-border shadow-lg">
                        {listComparisonOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </TabsContent>
              </div>
            </Tabs>
          </div>

          {/* Footer */}
          <div className="border-t border-gray-100 p-4 flex gap-2">
            <Button
              variant="outline"
              onClick={handleDelete}
              className="flex-1 text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              Delete
            </Button>
            <Button
              variant="outline"
              onClick={handleCancelEdit}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button onClick={handleSave} className="flex-1">
              Save
            </Button>
          </div>
        </div>
      </>,
      document.body
    );
  };

  const isLoading = loadingFinancialData;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4 animate-pulse" />
          <p className="text-muted-foreground">Loading revenue data...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div
        className={`relative bg-card border rounded-lg p-6 ${
          isSelected ? "ring-2 ring-[#0074C7]" : ""
        } ${isDragging ? "opacity-50" : ""} ${
          isDropTarget ? "border-[#0074C7]" : ""
        }`}
        draggable={canEdit}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDrop={onDrop}
        onDragEnter={onDragEnter}
        onDragLeave={onDragLeave}
        onClick={onSelect}
      >
        {canEdit && (
          <div className="absolute top-2 right-2 flex gap-2 z-10">
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                setEditSidebarOpen(true);
              }}
              className="h-8 w-8 p-0"
            >
              <span className="text-xs">✎</span>
            </Button>
          </div>
        )}

        <RevenueAnalysisSection
          title={previewData.title}
          rawData={processedData}
          monthsToShow={previewData.monthsToShow || 6}
          listViewMode={(previewData as any).listViewMode}
          chartViewMode={(previewData as any).chartViewMode}
          layoutOrientation={
            (previewData as any).layoutOrientation ||
            previewData.layoutOrientation ||
            "horizontal"
          }
          comparisonPeriodKey={
            previewData.chartComparisonPeriodKey ||
            (previewData as any).comparisonPeriodKey ||
            previewData.comparisonPeriodKey ||
            null
          }
          chartConfig={{
            title: previewData.chartTitle,
            type:
              (previewData as any).chartType || previewData.chartType || "bar",
            legend: previewData.chartLegend !== false,
            grid: previewData.chartGrid !== false,
            colors: {
              primary: previewData.chartPrimaryColor || "#10b981",
              secondary: previewData.chartSecondaryColor || "#e5e7eb",
            },
          }}
          listConfig={{
            title: previewData.listTitle,
            maxItems: previewData.maxListItems,
            highlightFirst: previewData.listHighlightFirst !== false,
            sortBy: previewData.listSortBy || "value",
          }}
          canEdit={canEdit}
          loggedIn={loggedIn}
          onContentChange={onContentChange}
        />
      </div>

      {editSidebarOpen && renderSidebar()}
    </>
  );
}
