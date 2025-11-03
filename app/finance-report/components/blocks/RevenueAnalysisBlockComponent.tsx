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

  const [previewData, setPreviewData] = useState<RevenueAnalysisBlockType>(
    () => ({
      ...block,
      chartTitle: block.chartTitle || "Last 6 months vs Budget",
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
    })
  );

  useEffect(() => {
    setPreviewData((prev) => ({
      ...prev,
      ...block,
      chartTitle: block.chartTitle || "Last 6 months vs Budget",
      listTitle: block.listTitle || "Revenue Mix - Top 10 Accounts",
      maxListItems: block.maxListItems || 10,
      monthsToShow: block.monthsToShow || 6,
      listViewMode: (block as any).listViewMode || prev.listViewMode || "both",
      chartViewMode:
        (block as any).chartViewMode || prev.chartViewMode || "both",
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

  const handleSave = () => {
    onUpdate(previewData);
    setEditSidebarOpen(false);
  };

  const handleCancelEdit = () => {
    setPreviewData({ ...block });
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

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={previewData.title}
                onChange={(e) =>
                  setPreviewData((prev) => ({ ...prev, title: e.target.value }))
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
              <Label htmlFor="monthsToShow">Months to Show</Label>
              <Input
                id="monthsToShow"
                type="number"
                min="3"
                max="12"
                value={previewData.monthsToShow}
                onChange={(e) =>
                  setPreviewData((prev) => ({
                    ...prev,
                    monthsToShow: parseInt(e.target.value) || 6,
                  }))
                }
              />
            </div>

            <div className="space-y-2">
              <Label>View Mode (applies to chart and list)</Label>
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
                      listViewMode: "revenue",
                    }))
                  }
                >
                  Revenue
                </Button>
                <Button
                  variant={
                    (previewData as any).chartViewMode === "budget"
                      ? "default"
                      : "outline"
                  }
                  size="sm"
                  onClick={() =>
                    setPreviewData((prev) => ({
                      ...prev,
                      chartViewMode: "budget",
                      listViewMode: "budget",
                    }))
                  }
                >
                  Budget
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
                      listViewMode: "both",
                    }))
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
                    (previewData as any).layoutOrientation === "horizontal"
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
              <Label>Compare With</Label>
              <Select
                value={
                  (previewData as any).comparisonPeriodKey ||
                  previewData.comparisonPeriodKey ||
                  "none"
                }
                onValueChange={(value) =>
                  setPreviewData((prev) => ({
                    ...prev,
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
            (previewData as any).comparisonPeriodKey ||
            previewData.comparisonPeriodKey ||
            null
          }
          chartConfig={{
            title: previewData.chartTitle,
            type:
              (previewData as any).chartType || previewData.chartType || "bar",
            legend: true,
            grid: true,
          }}
          listConfig={{
            title: previewData.listTitle,
            maxItems: previewData.maxListItems,
            highlightFirst: true,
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
