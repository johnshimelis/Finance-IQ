"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  X,
  ArrowLeft,
  ArrowRight,
  Check,
  AlertCircle,
  Loader2,
} from "lucide-react";
import DashboardMultiFilterSelector from "./DashboardMultiFilterSelector";
import { createClient } from "@/utils/supabase/client";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { blockOptions } from "../../shared/blockOptions";

interface DashboardCreationData {
  filters?: {
    [key: string]: {
      id: string;
      type:
        | "accounts"
        | "classes"
        | "departments"
        | "locations"
        | "subsidiaries";
      selectedValues: {
        id: string;
        name: string;
      }[];
    };
  };
  dashboardName: string;
  description: string;
}

type TemplateStep = 1 | 2;

interface CreateFromTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  templateData: {
    id: string;
    name: string;
    description: string;
    categoryId: string;
    categoryName: string;
    components: any[];
  } | null;
}

const stepTitles = {
  1: "Dashboard Information",
  2: "Configure Filters",
};

const stepDescriptions = {
  1: "Provide basic information for your dashboard",
  2: "Configure filters to focus on specific data (optional)",
};

export default function CreateFromTemplateModal({
  isOpen,
  onClose,
  templateData,
}: CreateFromTemplateModalProps) {
  const [currentStep, setCurrentStep] = useState<TemplateStep>(1);
  const [dashboardData, setDashboardData] = useState<DashboardCreationData>({
    dashboardName: "",
    description: "",
    filters: {},
  });
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [isLoadingUser, setIsLoadingUser] = useState(true);
  const [nameValidation, setNameValidation] = useState<{
    isValidating: boolean;
    isDuplicate: boolean;
    isValid: boolean;
  }>({
    isValidating: false,
    isDuplicate: false,
    isValid: false,
  });

  const router = useRouter();
  const { selectedInstance } = useNetSuiteInstance();

  // Name validation with duplicate checking
  useEffect(() => {
    const checkNameAvailability = async () => {
      if (!dashboardData.dashboardName || !dashboardData.dashboardName.trim()) {
        setNameValidation({
          isValidating: false,
          isDuplicate: false,
          isValid: false,
        });
        return;
      }

      if (!userId || !selectedInstance?.id) {
        // Can't check without user/instance info
        setNameValidation({
          isValidating: false,
          isDuplicate: false,
          isValid: true, // Allow creation, server will validate
        });
        return;
      }

      setNameValidation((prev) => ({ ...prev, isValidating: true }));

      try {
        const response = await fetch("/api/saved-boards/check-name", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            boardName: dashboardData.dashboardName.trim(),
            instanceId: selectedInstance.id,
          }),
        });

        const result = await response.json();

        if (result.success) {
          setNameValidation({
            isValidating: false,
            isDuplicate: result.isDuplicate,
            isValid: !result.isDuplicate,
          });
        } else {
          // If check fails, allow creation (server will validate)
          setNameValidation({
            isValidating: false,
            isDuplicate: false,
            isValid: true,
          });
        }
      } catch (error) {
        console.error("Error checking name availability:", error);
        // If check fails, allow creation (server will validate)
        setNameValidation({
          isValidating: false,
          isDuplicate: false,
          isValid: true,
        });
      }
    };

    // Debounce the check to avoid too many API calls
    const timeoutId = setTimeout(checkNameAvailability, 500);
    return () => clearTimeout(timeoutId);
  }, [dashboardData.dashboardName, userId, selectedInstance?.id]);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase.auth.getSession();
        if (data.session) {
          setUserId(data.session.user.id);
        }
      } catch (error) {
        console.error("Error fetching user:", error);
      } finally {
        setIsLoadingUser(false);
      }
    };
    fetchUser();
  }, []);

  useEffect(() => {
    if (isOpen) {
      // Reset modal state when opened
      setCurrentStep(1);
      setError(null);
      setIsCreating(false);

      // Reset to empty state
      setDashboardData({
        dashboardName: "",
        description: "",
        filters: {},
      });
    }
  }, [isOpen]);

  // Convert template components to dashboard elements
  const convertTemplateComponentToElement = (
    component: any,
    index: number,
    templateCategory: string
  ) => {
    const blockOption = blockOptions.find((opt) => opt.type === component.type);

    return {
      id: `${component.type}_${index}`,
      type: component.type,
      title: component.type
        .replace(/([A-Z])/g, " $1")
        .replace(/^./, (str: string) => str.toUpperCase()),
      description: `${component.type} component`,
      width: component.w,
      height: component.h,
      gridPosition: { x: component.x, y: component.y },
      data: {},
      category: templateCategory,
      isVisible: true,
      layout: "comfortable" as const,
      // Size constraints from blockOptions
      minWidth: blockOption?.minWidth || 2,
      maxWidth: blockOption?.maxWidth || 12,
      minHeight: blockOption?.minHeight || 1,
      maxHeight: blockOption?.maxHeight || 8,
    };
  };

  const handleCreateDashboard = async () => {
    if (isLoadingUser) {
      setError("Please wait while we load your information...");
      return;
    }

    if (!userId) {
      setError("You must be logged in to create a dashboard");
      return;
    }

    if (!selectedInstance?.id) {
      setError("Please select a NetSuite instance");
      return;
    }

    if (!templateData) {
      setError("Template data is missing");
      return;
    }

    // Validate required fields
    if (!dashboardData.dashboardName.trim()) {
      setError("Dashboard name is required");
      return;
    }

    if (nameValidation.isDuplicate) {
      setError(
        "A dashboard with this name already exists. Please choose a different name."
      );
      return;
    }

    setIsCreating(true);
    setError(null);

    try {
      // Convert template components to elements
      const elements = templateData.components.map(
        (component: any, index: number) =>
          convertTemplateComponentToElement(
            component,
            index,
            templateData.categoryId
          )
      );

      const response = await fetch("/api/saved-boards", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          boardName: dashboardData.dashboardName.trim(),
          description: dashboardData.description || "",
          category: templateData.categoryId,
          elements: elements,
          filters: dashboardData.filters || {},
          boardConfig: {
            selectedType: templateData.categoryId,
            selectedValue: "",
            selectedValueName: "Template Dashboard",
          },
          layoutConfig: {
            breakpoints: { lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 },
            cols: { lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 },
            rowHeight: 100,
            resizeConfig: {
              minW: 2,
              minH: 2,
              maxW: 12,
              maxH: 8,
              resizeHandles: ["se", "sw", "ne", "nw", "s", "n", "e", "w"],
              resizeHandleClass: "custom-resize-handle",
              resizeHandleStyle: {
                se: {
                  position: "absolute",
                  bottom: 0,
                  right: 0,
                  width: "20px",
                  height: "20px",
                  background: "rgba(0, 0, 0, 0.1)",
                  cursor: "se-resize",
                },
              },
            },
          },
          periodConfig: {},
          instanceId: selectedInstance.id,
        }),
      });

      const result = await response.json();

      if (result.success) {
        // Close modal and redirect to new dashboard
        onClose();
        router.push(`/dashboard/board/${result.data.id}`);
      } else {
        setError(result.error || "Failed to create dashboard");
      }
    } catch (err: any) {
      console.error("Error creating dashboard:", err);
      setError(err.message || "Failed to create dashboard");
    } finally {
      setIsCreating(false);
    }
  };

  const handleNext = () => {
    if (currentStep === 1) {
      setCurrentStep(2);
    }
  };

  const handleBack = () => {
    if (currentStep === 2) {
      setCurrentStep(1);
    }
  };

  const isStepValid = () => {
    if (currentStep === 1) {
      return dashboardData.dashboardName.trim() && nameValidation.isValid;
    }
    return true; // Step 2 (filters) is optional
  };

  // Memoized callback for filters change to prevent infinite loops
  const handleFiltersChange = useCallback((filters: any) => {
    setDashboardData((prev) => ({
      ...prev,
      filters,
    }));
  }, []);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-card rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-semibold text-foreground">
              Create Dashboard from Template
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              {templateData?.name} - {templateData?.categoryName}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-center mb-8">
          <div className="flex items-center space-x-4">
            {[1, 2].map((step) => (
              <div key={step} className="flex items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                    currentStep >= step
                      ? "bg-[#0074C7] text-white"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {currentStep > step ? <Check className="h-4 w-4" /> : step}
                </div>
                <div className="ml-3 text-left">
                  <p className="text-sm font-medium text-foreground">
                    {stepTitles[step as TemplateStep]}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {stepDescriptions[step as TemplateStep]}
                  </p>
                </div>
                {step < 2 && <div className="w-8 h-px bg-border mx-4" />}
              </div>
            ))}
          </div>
        </div>

        {/* Step Content */}
        {currentStep === 1 && (
          <div className="space-y-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="dashboardName" className="text-sm font-medium">
                  Dashboard Name *
                </Label>
                <Input
                  id="dashboardName"
                  value={dashboardData.dashboardName}
                  onChange={(e) =>
                    setDashboardData((prev) => ({
                      ...prev,
                      dashboardName: e.target.value,
                    }))
                  }
                  placeholder="Enter dashboard name"
                  className="mt-1"
                />
                {nameValidation.isValidating && (
                  <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                    Checking name availability...
                  </p>
                )}
                {nameValidation.isDuplicate && (
                  <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                    A dashboard with this name already exists
                  </p>
                )}
                {nameValidation.isValid && !nameValidation.isValidating && (
                  <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                    ✓ Name is available
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="description" className="text-sm font-medium">
                  Description
                </Label>
                <Textarea
                  id="description"
                  value={dashboardData.description}
                  onChange={(e) =>
                    setDashboardData((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Enter dashboard description (optional)"
                  className="mt-1"
                  rows={3}
                />
              </div>
            </div>
          </div>
        )}

        {currentStep === 2 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium text-foreground mb-2">
                Configure Filters
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                Select filters to focus on specific data. This step is optional.
              </p>
              <DashboardMultiFilterSelector
                key={`filter-selector-${isOpen}`}
                onFiltersChange={handleFiltersChange}
                selectedFilters={dashboardData.filters}
              />
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md p-4 mb-6">
            <div className="flex items-center">
              <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400 mr-2" />
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-between pt-6 border-t border-border">
          <Button
            variant="outline"
            onClick={currentStep === 1 ? onClose : handleBack}
            disabled={isCreating}
          >
            {currentStep === 1 ? (
              "Cancel"
            ) : (
              <>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </>
            )}
          </Button>

          <div className="flex gap-3">
            {currentStep === 1 && (
              <Button
                onClick={handleNext}
                disabled={!isStepValid() || isCreating}
                className="bg-[#0074C7] hover:bg-[#0056a3]"
              >
                Next
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            )}

            {currentStep === 2 && (
              <Button
                onClick={handleCreateDashboard}
                disabled={!isStepValid() || isCreating}
                className="bg-[#0074C7] hover:bg-[#0056a3]"
              >
                {isCreating ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4 mr-2" />
                    Use Template
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
