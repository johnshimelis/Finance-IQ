import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { SavedReport } from "@/app/api/saved-reports/route";
import { useSavedReports } from "@/app/hooks/useSavedReports";
import { SelectedPeriod } from "../utils/financialDataService";
import { useFinanceData } from "../contexts/FinanceDataContext";
import { Loader2, Save, AlertCircle } from "lucide-react";

interface SaveReportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveSuccess: (savedReport: SavedReport) => void;
  blocks: any[];
  reportConfig?: {
    title?: string;
    subtitle?: string;
    description?: string;
    header?: any;
  };
  periodConfig: SelectedPeriod | null;
  userId?: string | null;
  existingReport?: SavedReport | null;
  isUpdating?: boolean;
  currentTitle?: string;
  currentDescription?: string;
}

type Category = "standard" | "executive" | "analysis" | "custom";

interface CategoryOption {
  value: Category;
  label: string;
  description: string;
  color: string;
}

const categoryOptions: CategoryOption[] = [
  {
    value: "standard",
    label: "Standard Report",
    description: "Regular financial reports",
    color:
      "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800",
  },
  {
    value: "executive",
    label: "Executive Report",
    description: "High-level overview for executives",
    color:
      "bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800",
  },
  {
    value: "analysis",
    label: "Analysis Report",
    description: "Detailed financial analysis",
    color:
      "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800",
  },
  {
    value: "custom",
    label: "Custom Report",
    description: "Custom-built reports",
    color:
      "bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800",
  },
];

const estimatedTimeOptions = [
  "2-3 minutes",
  "3-5 minutes",
  "5-10 minutes",
  "10-15 minutes",
  "15+ minutes",
];

const getColorForCategory = (category: Category): string => {
  return (
    categoryOptions.find((opt) => opt.value === category)?.color ||
    "bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800"
  );
};

export default function SaveReportDialog({
  isOpen,
  onClose,
  onSaveSuccess,
  blocks,
  reportConfig = {},
  periodConfig,
  userId,
  existingReport = null,
  isUpdating = false,
  currentTitle = "",
  currentDescription = "",
}: SaveReportDialogProps) {
  // Get filters and column configuration from context
  const { filters, columnSelections } = useFinanceData();
  const [reportName, setReportName] = useState(
    reportConfig.title || existingReport?.report_name || ""
  );
  const [description, setDescription] = useState(
    // For saved reports, prefer existing description
    isUpdating && existingReport?.description !== undefined
      ? existingReport.description
      : // Otherwise use the current subtitle, but avoid the default value
      reportConfig.subtitle === ""
      ? ""
      : reportConfig.subtitle || ""
  );
  const [category, setCategory] = useState<Category>(
    (existingReport?.category || "custom") as Category
  );
  const [estimatedTime, setEstimatedTime] = useState(
    existingReport?.estimated_time || "5-10 minutes"
  );
  const [tags, setTags] = useState<string[]>(existingReport?.tags || []);
  const [newTag, setNewTag] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { createSavedReport, updateSavedReport } = useSavedReports(
    userId || undefined
  );

  // Update form when props change
  useEffect(() => {
    if (isOpen) {
      // Always use the current report title and subtitle
      setReportName(reportConfig.title || existingReport?.report_name || "");
      // For saved reports, prefer existing description
      setDescription(
        isUpdating && existingReport?.description !== undefined
          ? existingReport.description
          : // Otherwise use the current subtitle, but avoid the default value
          reportConfig.subtitle === ""
          ? ""
          : reportConfig.subtitle || ""
      );
      setCategory((existingReport?.category || "custom") as Category);
      setEstimatedTime(existingReport?.estimated_time || "5-10 minutes");
      setTags(existingReport?.tags || []);
    }
  }, [
    isOpen,
    reportConfig.title,
    reportConfig.subtitle,
    existingReport,
    isUpdating,
  ]);

  const handleClose = () => {
    if (isSaving) return; // Prevent closing while saving

    // Dispatch event that save dialog closed without saving
    const saveDialogClosedEvent = new CustomEvent("saveDialogClosed", {
      detail: {
        success: false,
        reason: "cancelled",
      },
    });
    window.dispatchEvent(saveDialogClosedEvent);

    // Reset form to current values if updating, or clear if new
    if (isUpdating && existingReport) {
      setReportName(reportConfig.title || existingReport.report_name || "");
      // Don't use default subtitle for saved reports
      setDescription(
        reportConfig.subtitle === "" && existingReport.description !== undefined
          ? existingReport.description || ""
          : reportConfig.subtitle || existingReport.description || ""
      );
      setCategory((existingReport.category || "custom") as Category);
      setEstimatedTime(existingReport.estimated_time || "5-10 minutes");
      setTags(existingReport.tags || []);
    } else {
      setReportName(reportConfig.title || "");
      setDescription(reportConfig.subtitle || "");
      setCategory("custom" as Category);
      setEstimatedTime("5-10 minutes");
      setTags([]);
    }
    setNewTag("");
    setError(null);

    onClose();
  };

  const handleAddTag = () => {
    if (newTag.trim() && !tags.includes(newTag.trim())) {
      setTags([...tags, newTag.trim()]);
      setNewTag("");
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((tag) => tag !== tagToRemove));
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddTag();
    }
  };

  const handleSave = async () => {
    if (!reportName.trim()) {
      setError("Report name is required");
      return;
    }

    if (!userId) {
      setError("You must be logged in to save reports");
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      // Ensure all blocks have IDs and are properly structured
      const processedBlocks = blocks.map((block) => ({
        ...block,
        id: block.id || crypto.randomUUID(),
        // Ensure any nested configurations are included
        ...(block.chartConfig && { chartConfig: block.chartConfig }),
        ...(block.tableConfig && { tableConfig: block.tableConfig }),
        ...(block.gridConfig && { gridConfig: block.gridConfig }),
        ...(block.mediaConfig && { mediaConfig: block.mediaConfig }),
      }));

      const reportData = {
        report_name: reportName.trim(),
        description: description.trim() || "", // Always use empty string instead of undefined
        category: category as Category,
        report_config: {
          ...reportConfig,
          title: reportName.trim(),
          subtitle: description.trim() || "", // Always use empty string instead of undefined
          header: (reportConfig as any)?.header || ({} as any),
          // Financial statement titles
          cashFlowTitle: (reportConfig as any)?.cashFlowTitle || "",
          balanceSheetTitle: (reportConfig as any)?.balanceSheetTitle || "",
          incomeStatementTitle:
            (reportConfig as any)?.incomeStatementTitle || "",
          // Financial statement descriptions
          cashFlowDescription: (reportConfig as any)?.cashFlowDescription || "",
          balanceSheetDescription:
            (reportConfig as any)?.balanceSheetDescription || "",
          incomeStatementDescription:
            (reportConfig as any)?.incomeStatementDescription || "",
        },
        blocks: processedBlocks,
        period_config: periodConfig || undefined,
        estimated_time: estimatedTime,
        tags: tags.length > 0 ? tags : [],
        color: getColorForCategory(category as Category),
        filters: filters,
        columns: columnSelections,
      };

      // Log the outgoing payload so it is visible in the browser console
      console.log("[SaveReportDialog] Sending save request", {
        mode:
          isUpdating && existingReport?.id
            ? "PUT /api/saved-reports"
            : "POST /api/saved-reports",
        payload: reportData,
      });

      let savedReport: SavedReport | null = null;

      if (isUpdating && existingReport?.id) {
        // Update existing report
        savedReport = await updateSavedReport(existingReport.id, reportData);
      } else {
        // Create new report
        savedReport = await createSavedReport(reportData);
      }

      console.log("[SaveReportDialog] Save request finished", {
        success: !!savedReport,
        id: savedReport?.id,
      });

      if (savedReport) {
        // Show success message only for new reports (not updates)
        setError(null);
        if (!isUpdating) {
          // Add success message div only for new reports
          const successDiv = document.createElement("div");
          successDiv.className =
            "flex items-center gap-2 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-md";
          successDiv.innerHTML = `
            <svg class="w-4 h-4 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
            </svg>
            <p class="text-sm text-green-600 dark:text-green-400">Report saved successfully! Redirecting...</p>
          `;
          const errorElement = document.querySelector('[role="alert"]');
          if (errorElement) {
            errorElement.replaceWith(successDiv);
          } else {
            document.querySelector(".space-y-6")?.prepend(successDiv);
          }
        }

        // Ensure the saved report has the latest blocks
        savedReport = {
          ...savedReport,
          blocks: processedBlocks,
        };

        // For updates, close immediately without showing redirect message
        // For new reports, show success message briefly before closing
        const delay = isUpdating ? 0 : 500;

        setTimeout(() => {
          // Dispatch custom event to notify that save dialog closed successfully
          const saveSuccessEvent = new CustomEvent("saveDialogClosed", {
            detail: {
              success: true,
              savedReport: savedReport,
              isUpdating: isUpdating,
            },
          });
          window.dispatchEvent(saveSuccessEvent);

          onSaveSuccess(savedReport!);
          handleClose();
        }, delay);
      } else {
        setError(
          isUpdating ? "Failed to update report" : "Failed to save report"
        );
      }
    } catch (err: any) {
      console.error("Error saving report:", err);
      setError(
        err.message ||
          (isUpdating ? "Failed to update report" : "Failed to save report")
      );
    } finally {
      setIsSaving(false);
    }
  };

  // Update category and sync color
  const handleCategoryChange = (newCategory: Category) => {
    setCategory(newCategory);
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto bg-background dark:bg-gray-800 border-border dark:border-gray-700">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Save className="w-5 h-5" />
            {isUpdating ? "Update Report" : "Save Report"}
          </DialogTitle>
          <DialogDescription>
            {isUpdating
              ? "Update the details for your saved report."
              : "Save your financial report to access it later and share with others."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
              <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
          )}

          {/* Report Name */}
          <div className="space-y-2">
            <Label htmlFor="reportName">Report Name *</Label>
            <Input
              id="reportName"
              value={reportName}
              onChange={(e) => setReportName(e.target.value)}
              placeholder="e.g., Q3 2024 Financial Analysis"
              disabled={isSaving}
              className="bg-background dark:bg-gray-900 border-border dark:border-gray-600"
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="description" className="text-base font-medium">
                Description
              </Label>
              <span className="text-xs text-blue-600 dark:text-blue-400">
                This will be used as the report subtitle
              </span>
            </div>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter a description for your report"
              rows={3}
              disabled={isSaving}
              className="bg-background border-border dark:border-gray-600 text-foreground dark:text-foreground focus-visible:ring-blue-500"
              style={{
                backgroundColor: "var(--background)",
                "--tw-bg-opacity": "1",
              }}
              data-theme="dark"
            />
            <p className="text-xs text-muted-foreground">
              The description will be shown as the subtitle in the report and
              displayed on the report card in the dashboard.
            </p>
          </div>

          {/* Category */}
          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Select
              value={category}
              onValueChange={handleCategoryChange}
              disabled={isSaving}
            >
              <SelectTrigger className="bg-background dark:bg-gray-900 border-border dark:border-gray-600">
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent className="bg-background dark:bg-gray-800 border-border dark:border-gray-700">
                {categoryOptions.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className={`${option.color.split(" ")[0]} rounded-md my-1`}
                  >
                    <div className="flex flex-col">
                      <span>{option.label}</span>
                      <span className="text-xs text-muted-foreground">
                        {option.description}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Estimated Time */}
          <div className="space-y-2">
            <Label htmlFor="estimatedTime">Estimated Reading Time</Label>
            <Select
              value={estimatedTime}
              onValueChange={setEstimatedTime}
              disabled={isSaving}
            >
              <SelectTrigger className="bg-background dark:bg-gray-900 border-border dark:border-gray-600">
                <SelectValue placeholder="Select estimated time" />
              </SelectTrigger>
              <SelectContent className="bg-background dark:bg-gray-800 border-border dark:border-gray-700">
                {estimatedTimeOptions.map((time) => (
                  <SelectItem key={time} value={time}>
                    {time}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <Label htmlFor="tags">Tags</Label>
            <div className="space-y-2">
              <div className="flex gap-2">
                <Input
                  id="tags"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Add a tag (press Enter)"
                  disabled={isSaving}
                  className="bg-background dark:bg-gray-900 border-border dark:border-gray-600"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleAddTag}
                  disabled={isSaving || !newTag.trim()}
                  className="bg-background dark:bg-gray-700 hover:bg-muted dark:hover:bg-gray-600 border-border dark:border-gray-600"
                >
                  Add
                </Button>
              </div>
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className={`cursor-pointer hover:bg-red-100 dark:hover:bg-red-900/30 ${
                        categoryOptions
                          .find((c) => c.value === category)
                          ?.color.split(" ")[0] || "bg-orange-50"
                      }`}
                      onClick={() => !isSaving && handleRemoveTag(tag)}
                    >
                      {tag} ×
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Report Statistics */}
          <div
            className={`p-4 rounded-lg space-y-2 border ${
              categoryOptions.find((c) => c.value === category)?.color ||
              "bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800"
            }`}
          >
            <h4 className="font-medium text-sm text-foreground">
              Report Summary
            </h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Blocks:</span>
                <span className="ml-2 font-medium">{blocks.length}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Period:</span>
                <span className="ml-2 font-medium">
                  {periodConfig
                    ? `${periodConfig.viewMode} ${periodConfig.year}`
                    : "Not specified"}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">Category:</span>
                <span className="ml-2 font-medium">
                  {categoryOptions.find((c) => c.value === category)?.label}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">Est. Time:</span>
                <span className="ml-2 font-medium">{estimatedTime}</span>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isSaving}
            className="bg-background dark:bg-gray-700 hover:bg-muted dark:hover:bg-gray-600 border-border dark:border-gray-600"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSaving || !reportName.trim()}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                {isUpdating ? "Updating..." : "Saving..."}
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                {isUpdating ? "Update Report" : "Save Report"}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
