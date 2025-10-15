"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { X, ArrowLeft, ArrowRight, Check, AlertCircle } from "lucide-react";
import MultiSelectTableValueSelector from "./MultiSelectTableValueSelector";
import ComponentSelector from "./ComponentSelector";
import { createClient } from "@/utils/supabase/client";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { blockOptions } from "../../shared/blockOptions";

interface DashboardCreationData {
  type?: "accounts" | "classes" | "departments" | "locations" | "subsidiaries";
  selectedValues?: {
    id: string;
    name: string;
  }[];
  dashboardName: string;
  description: string;
  selectedComponents?: string[];
}

type OnboardingStep = 1 | 2 | 3;

interface EnhancedCreateDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  duplicateId?: string;
  typeFromUrl?: string;
}

const stepTitles = {
  1: "Dashboard Type & Information",
  2: "Select Items",
  3: "Add Elements",
};

const stepDescriptions = {
  1: "Choose the dashboard type and provide basic information",
  2: "Select which specific items to include in your dashboard",
  3: "Choose dashboard elements and components to display",
};

export default function EnhancedCreateDashboardModal({
  isOpen,
  onClose,
  duplicateId,
  typeFromUrl,
}: EnhancedCreateDashboardModalProps) {
  const [currentStep, setCurrentStep] = useState<OnboardingStep>(1);
  const [dashboardData, setDashboardData] = useState<DashboardCreationData>({
    dashboardName: "",
    description: "",
    selectedValues: [],
  });
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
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

  // Debounced name validation
  useEffect(() => {
    const validateName = async () => {
      if (!dashboardData.dashboardName.trim() || !userId) {
        setNameValidation({
          isValidating: false,
          isDuplicate: false,
          isValid: false,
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
            excludeId: duplicateId, // Exclude current board when duplicating
          }),
        });

        const result = await response.json();

        if (response.ok) {
          setNameValidation({
            isValidating: false,
            isDuplicate: result.isDuplicate,
            isValid: !result.isDuplicate,
          });
        } else {
          setNameValidation({
            isValidating: false,
            isDuplicate: false,
            isValid: false,
          });
        }
      } catch (error) {
        console.error("Error validating name:", error);
        setNameValidation({
          isValidating: false,
          isDuplicate: false,
          isValid: false,
        });
      }
    };

    const timeoutId = setTimeout(validateName, 500); // 500ms debounce
    return () => clearTimeout(timeoutId);
  }, [dashboardData.dashboardName, userId, duplicateId]);

  useEffect(() => {
    const fetchUser = async () => {
      const supabase = createClient();
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        setUserId(data.session.user.id);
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

      if (duplicateId) {
        loadDuplicateData();
      } else if (typeFromUrl) {
        setDashboardData((prev) => ({
          ...prev,
          type: typeFromUrl as any,
        }));
      } else {
        // Reset to empty state
        setDashboardData({
          dashboardName: "",
          description: "",
          selectedValues: [],
        });
      }
    }
  }, [isOpen, duplicateId, typeFromUrl]);

  const loadDuplicateData = async () => {
    if (!duplicateId) return;

    try {
      const response = await fetch(`/api/saved-boards?boardId=${duplicateId}`);
      const data = await response.json();

      if (data.success) {
        const board = data.data;
        setDashboardData({
          type: board.category,
          selectedValues:
            board.board_config?.selectedValues ||
            (board.board_config?.selectedValue
              ? [board.board_config.selectedValue]
              : []),
          dashboardName: `Copy of ${board.board_name}`,
          description: board.description,
          selectedComponents: board.elements?.map((el: any) => el.type) || [],
        });

        // If duplicating with elements, skip to step 3
        if (board.elements && board.elements.length > 0) {
          setCurrentStep(3);
        } else if (
          board.board_config?.selectedValues ||
          board.board_config?.selectedValue
        ) {
          setCurrentStep(2);
        }
      }
    } catch (err) {
      console.error("Error loading duplicate data:", err);
      setError("Failed to load dashboard data");
    }
  };

  const handleNext = () => {
    if (currentStep === 1) {
      if (!dashboardData.type || !dashboardData.dashboardName) {
        setError("Please complete all required fields");
        return;
      }
      if (nameValidation.isDuplicate) {
        setError(
          "Dashboard name already exists. Please choose a different name."
        );
        return;
      }
      if (nameValidation.isValidating) {
        setError("Please wait while we validate the dashboard name.");
        return;
      }
      if (!nameValidation.isValid) {
        setError("Please enter a valid dashboard name.");
        return;
      }
      setError(null);
      setCurrentStep(2);
    } else if (currentStep === 2) {
      if (
        !dashboardData.selectedValues ||
        dashboardData.selectedValues.length === 0
      ) {
        setError("Please select at least one item");
        return;
      }
      setError(null);
      setCurrentStep(3);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep((currentStep - 1) as OnboardingStep);
      setError(null);
    }
  };

  const handleCreateDashboard = async (withElements: boolean = false) => {
    if (
      !userId ||
      !dashboardData.type ||
      !dashboardData.selectedValues ||
      dashboardData.selectedValues.length === 0 ||
      !dashboardData.dashboardName
    ) {
      setError("Please complete all required fields");
      return;
    }

    // Skip validation checks in demo mode
    if (selectedInstance?.id !== "demo-instance") {
      if (nameValidation.isDuplicate) {
        setError(
          "Dashboard name already exists. Please choose a different name."
        );
        return;
      }

      if (nameValidation.isValidating) {
        setError("Please wait while we validate the dashboard name.");
        return;
      }

      if (!nameValidation.isValid) {
        setError("Please enter a valid dashboard name.");
        return;
      }
    }

    setIsCreating(true);
    setError(null);

    // Handle demo mode - redirect to existing demo board instead of creating new one
    if (selectedInstance?.id === "demo-instance") {
      console.log(
        "Demo mode: Redirecting to existing demo board instead of creating new one"
      );

      try {
        // Get available demo boards
        const { getDemoData } = await import("@/app/lib/demoDataRegistry");
        const demoBoards = getDemoData("boards");

        // Select a demo board based on the dashboard type or default to first one
        let targetBoard = demoBoards[0]; // Default to Executive Dashboard

        // Try to match dashboard type if possible
        if (dashboardData.type && demoBoards.length > 1) {
          const matchingBoard = demoBoards.find(
            (board: any) =>
              board.category === dashboardData.type ||
              board.tags.includes(dashboardData.type)
          );
          if (matchingBoard) {
            targetBoard = matchingBoard;
          }
        }

        if (targetBoard) {
          // Redirect to the existing demo board
          onClose();
          router.push(`/dashboard/board/${targetBoard.id}?demo=true`);
          return;
        } else {
          // Fallback: show error if no demo boards available
          setError("No demo boards available");
          setIsCreating(false);
          return;
        }
      } catch (error) {
        console.error("Error loading demo data:", error);
        setError("Failed to load demo data");
        setIsCreating(false);
        return;
      }
    }

    try {
      const response = await fetch("/api/saved-boards", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          boardName: dashboardData.dashboardName,
          description: dashboardData.description || "",
          category: dashboardData.type,
          elements: withElements ? generateElements() : [],
          boardConfig: {
            selectedValues: dashboardData.selectedValues,
            type: dashboardData.type,
            // For backward compatibility, also include the first selected value
            selectedValue: dashboardData.selectedValues[0]?.id,
            selectedValueName: dashboardData.selectedValues[0]?.name,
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
                se: { bottom: 0, right: 0, cursor: "se-resize" },
                sw: { bottom: 0, left: 0, cursor: "sw-resize" },
                ne: { top: 0, right: 0, cursor: "ne-resize" },
                nw: { top: 0, left: 0, cursor: "nw-resize" },
                s: {
                  bottom: 0,
                  left: "50%",
                  transform: "translateX(-50%)",
                  cursor: "s-resize",
                },
                n: {
                  top: 0,
                  left: "50%",
                  transform: "translateY(-50%)",
                  cursor: "n-resize",
                },
                e: {
                  top: "50%",
                  right: 0,
                  transform: "translateY(-50%)",
                  cursor: "e-resize",
                },
                w: {
                  top: "50%",
                  left: 0,
                  transform: "translateY(-50%)",
                  cursor: "e-resize",
                },
              },
            },
          },
          periodConfig: {},
          instanceId: selectedInstance?.id,
        }),
      });

      const result = await response.json();

      if (result.success) {
        onClose();
        router.push(`/dashboard/board/${result.data.id}`);
      } else {
        setError(result.error || "Failed to create dashboard");
      }
    } catch (err) {
      console.error("Error creating dashboard:", err);
      setError("Failed to create dashboard. Please try again.");
    } finally {
      setIsCreating(false);
    }
  };

  const generateElements = () => {
    const createdElements: any[] = [];

    const findOptimalPosition = (newWidth: number, newHeight: number) => {
      if (createdElements.length === 0) {
        return { x: 0, y: 0 };
      }

      for (let y = 0; y < 20; y++) {
        for (let x = 0; x <= 12 - newWidth; x++) {
          let canPlace = true;

          for (const element of createdElements) {
            if (
              x < element.gridPosition.x + element.width &&
              x + newWidth > element.gridPosition.x &&
              y < element.gridPosition.y + element.height &&
              y + newHeight > element.gridPosition.y
            ) {
              canPlace = false;
              break;
            }
          }

          if (canPlace) {
            return { x, y };
          }
        }
      }

      return { x: 0, y: 20 };
    };

    return (dashboardData.selectedComponents || []).map((componentType) => {
      const block = blockOptions.find((b) => b.type === componentType);
      const width = block?.defaultWidth || 4;
      const height = block?.defaultHeight || 3;

      const uniqueId = `${componentType}-${Date.now()}-${Math.random()
        .toString(36)
        .substr(2, 9)}`;

      const element = {
        id: uniqueId,
        type: componentType,
        title: block?.label || "",
        description: block?.description || "",
        width: width,
        height: height,
        gridPosition: findOptimalPosition(width, height),
        category: block?.category || "General",
        isVisible: true,
        layout: "comfortable",
        minWidth: block?.minWidth,
        maxWidth: block?.maxWidth,
        minHeight: block?.minHeight,
        maxHeight: block?.maxHeight,
      };

      createdElements.push(element);
      return element;
    });
  };

  const canProceedToNext = () => {
    switch (currentStep) {
      case 1:
        return (
          dashboardData.type &&
          dashboardData.dashboardName &&
          nameValidation.isValid &&
          !nameValidation.isValidating
        );
      case 2:
        return (
          dashboardData.selectedValues &&
          dashboardData.selectedValues.length > 0
        );
      case 3:
        return true; // Elements are optional
      default:
        return false;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-5xl max-h-[100vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              {duplicateId ? "Duplicate Dashboard" : "Create New Dashboard"}
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Step {currentStep} of 3: {stepTitles[currentStep]}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0 text-gray-400 hover:text-gray-600"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Progress Bar */}
        <div className="px-6 py-4 bg-gray-50 dark:bg-gray-900">
          <div className="flex items-center justify-between mb-3">
            {[1, 2, 3].map((step) => (
              <div key={step} className="flex items-center gap-2">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                    currentStep >= step
                      ? "bg-blue-600 text-white"
                      : "bg-gray-200 text-gray-500"
                  }`}
                >
                  {currentStep > step ? <Check className="w-4 h-4" /> : step}
                </div>
                <span
                  className={`text-sm font-medium ${
                    currentStep >= step ? "text-blue-600" : "text-gray-400"
                  }`}
                >
                  {stepTitles[step as OnboardingStep]}
                </span>
              </div>
            ))}
          </div>
          <div className="flex items-center">
            {[1, 2, 3].map((step, index) => (
              <React.Fragment key={step}>
                <div className="flex-1 relative">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{
                        width:
                          currentStep > step
                            ? "100%"
                            : currentStep === step
                            ? "50%"
                            : "0%",
                      }}
                    />
                  </div>
                </div>
                {index < 2 && (
                  <div className="w-8 mx-2">
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: currentStep > step ? "100%" : "0%" }}
                      />
                    </div>
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Content */}
        <div
          className="flex-1 p-6 overflow-y-auto"
          style={{ maxHeight: "calc(95vh - 240px)" }}
        >
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm">
              {error}
            </div>
          )}

          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              {stepTitles[currentStep]}
            </h3>
            <p className="text-gray-500">{stepDescriptions[currentStep]}</p>
          </div>

          {currentStep === 1 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label
                    htmlFor="dashboardName"
                    className="text-gray-700 dark:text-gray-300 font-medium"
                  >
                    Dashboard Name *
                  </Label>
                  <div className="relative mt-2">
                    <Input
                      id="dashboardName"
                      type="text"
                      value={dashboardData.dashboardName}
                      onChange={(e) =>
                        setDashboardData({
                          ...dashboardData,
                          dashboardName: e.target.value,
                        })
                      }
                      placeholder="Enter dashboard name"
                      className={`bg-white dark:bg-gray-800 pr-10 ${
                        nameValidation.isValidating
                          ? "border-yellow-300 dark:border-yellow-600"
                          : nameValidation.isDuplicate
                          ? "border-red-300 dark:border-red-600"
                          : nameValidation.isValid
                          ? "border-green-300 dark:border-green-600"
                          : "border-gray-300 dark:border-gray-600"
                      }`}
                    />
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                      {nameValidation.isValidating ? (
                        <div className="w-4 h-4 border-2 border-yellow-400 border-t-transparent rounded-full animate-spin"></div>
                      ) : nameValidation.isDuplicate ? (
                        <AlertCircle className="w-4 h-4 text-red-500" />
                      ) : nameValidation.isValid ? (
                        <Check className="w-4 h-4 text-green-500" />
                      ) : null}
                    </div>
                  </div>
                  {nameValidation.isValidating && (
                    <p className="text-sm text-yellow-600 mt-1">
                      Checking name availability...
                    </p>
                  )}
                  {nameValidation.isDuplicate && (
                    <p className="text-sm text-red-600 mt-1">
                      This name is already taken. Please choose a different
                      name.
                    </p>
                  )}
                  {nameValidation.isValid && !nameValidation.isValidating && (
                    <p className="text-sm text-green-600 mt-1">
                      Name is available!
                    </p>
                  )}
                </div>

                <div>
                  <Label
                    htmlFor="dashboardType"
                    className="text-gray-700 dark:text-gray-300 font-medium"
                  >
                    Dashboard Type *
                  </Label>
                  <Select
                    onValueChange={(value) =>
                      setDashboardData({
                        ...dashboardData,
                        type: value as any,
                        selectedValues: [], // Reset selected values when type changes
                      })
                    }
                    value={dashboardData.type}
                  >
                    <SelectTrigger className="mt-2 bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600">
                      <SelectValue placeholder="Select a dashboard type" />
                    </SelectTrigger>
                    <SelectContent className="max-h-[200px] overflow-y-auto">
                      <SelectItem value="accounts">Account</SelectItem>
                      <SelectItem value="classes">Class</SelectItem>
                      <SelectItem value="departments">Department</SelectItem>
                      <SelectItem value="locations">Location</SelectItem>
                      <SelectItem value="subsidiaries">Subsidiary</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label
                  htmlFor="description"
                  className="text-gray-700 dark:text-gray-300 font-medium"
                >
                  Description (Optional)
                </Label>
                <Textarea
                  id="description"
                  value={dashboardData.description}
                  onChange={(e) =>
                    setDashboardData({
                      ...dashboardData,
                      description: e.target.value,
                    })
                  }
                  rows={3}
                  placeholder="Enter dashboard description"
                  className="mt-2 bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600"
                />
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <MultiSelectTableValueSelector
              type={dashboardData.type}
              selectedValues={dashboardData.selectedValues || []}
              onValuesSelect={(values) =>
                setDashboardData({ ...dashboardData, selectedValues: values })
              }
              useFinancialDataSource={true}
            />
          )}

          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="text-center mb-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  Add Dashboard Elements
                </h3>
                <p className="text-gray-500">
                  Choose components to add to your dashboard. You can skip this
                  step and add elements later.
                </p>
              </div>

              <div className="relative">
                <div className="max-h-[45vh] overflow-y-auto pr-2 border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-900">
                  <ComponentSelector
                    selectedComponents={dashboardData.selectedComponents || []}
                    onComponentsSelect={(components) =>
                      setDashboardData({
                        ...dashboardData,
                        selectedComponents: components,
                      })
                    }
                  />
                </div>
                <div className="absolute bottom-2 right-4 text-xs text-gray-400 pointer-events-none">
                  ↓ Scroll for more options
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center p-6 border-t border-gray-200 dark:border-gray-700">
          <div className="flex gap-3">
            {currentStep > 1 && (
              <Button variant="outline" onClick={handleBack}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
            )}
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
          </div>

          <div className="flex gap-3">
            {currentStep < 3 ? (
              <Button
                onClick={handleNext}
                disabled={!canProceedToNext()}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                Next Step
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            ) : (
              <>
                <Button
                  variant="outline"
                  onClick={() => handleCreateDashboard(false)}
                  disabled={isCreating}
                >
                  Create Empty Dashboard
                </Button>
                <Button
                  onClick={() => handleCreateDashboard(true)}
                  disabled={
                    isCreating || !dashboardData.selectedComponents?.length
                  }
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {isCreating ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Creating...
                    </>
                  ) : (
                    <>
                      Create Dashboard (
                      {dashboardData.selectedComponents?.length || 0} elements)
                    </>
                  )}
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
