"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LoadingScreen } from "@/components/ui/loading";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { ArrowLeft, Plus, Settings } from "lucide-react";
import TableValueSelector from "../components/TableValueSelector";
import ComponentSelector from "../components/ComponentSelector";
import { createClient } from "@/utils/supabase/client";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { blockOptions } from "../../shared/blockOptions";

interface DashboardCreationData {
  type?: "accounts" | "classes" | "departments" | "locations" | "subsidiaries";
  selectedValue?: {
    id: string;
    name: string;
  };
  dashboardName: string;
  description: string;
  selectedComponents?: string[];
  addElementsNow: boolean;
}

export default function NewDashboardPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dashboardData, setDashboardData] = useState<DashboardCreationData>({
    dashboardName: "",
    description: "",
    addElementsNow: false,
  });
  const [isCreating, setIsCreating] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  const router = useRouter();
  const searchParams = useSearchParams();
  const duplicateId = searchParams.get("duplicate");
  const typeFromUrl = searchParams.get("type") as "accounts" | "classes" | "departments" | "locations" | "subsidiaries" | null;

  // Get NetSuite instance context
  const { selectedInstance } = useNetSuiteInstance();

  useEffect(() => {
    const checkProfileAndLoadData = async () => {
      try {
        // Check profile status
        const response = await fetch("/api/user-profile/status");
        if (response.status === 401) {
          router.push("/log-in");
          return;
        }
        const data = await response.json();

        if (!data.authenticated) {
          router.push("/log-in");
          return;
        }

        if (data.setupRequired) {
          router.push("/onboarding?setup=required");
          return;
        }

        if (!data.profileCompleted) {
          router.push("/onboarding");
          return;
        }

        // Get user ID
        const supabase = createClient();
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData.session) {
          setUserId(sessionData.session.user.id);
        }

        // If duplicating, load the dashboard data
        if (duplicateId) {
          const dashboardResponse = await fetch(
            `/api/saved-boards?boardId=${duplicateId}`
          );
          const dashboardData = await dashboardResponse.json();

          if (dashboardData.success) {
            const board = dashboardData.data;
            setDashboardData({
              type: board.category,
              selectedValue: board.board_config?.selectedValue
                ? {
                    id: board.board_config.selectedValue,
                    name: board.board_config.selectedValueName || "Unknown",
                  }
                : undefined,
              dashboardName: `Copy of ${board.board_name}`,
              description: board.description,
              selectedComponents: board.elements?.map((el: any) => el.type) || [],
              addElementsNow: false,
            });
          }
        }

        // Set dashboard type from URL parameter if available and not duplicating
        if (typeFromUrl && !duplicateId) {
          setDashboardData(prev => ({
            ...prev,
            type: typeFromUrl
          }));
        }

        setIsLoading(false);
      } catch (err) {
        console.error("Error checking profile status:", err);
        setError("Failed to load dashboard creation. Please try again.");
        setIsLoading(false);
      }
    };

    checkProfileAndLoadData();
  }, [router, duplicateId, typeFromUrl]);

  const handleCancel = () => {
    router.push("/dashboard/board");
  };

  const handleCreateDashboard = async () => {
    if (
      !userId ||
      !dashboardData.type ||
      !dashboardData.selectedValue ||
      !dashboardData.dashboardName
    ) {
      setError("Please complete all required fields");
      return;
    }

    setIsCreating(true);
    setError(null);

    try {
      // Create the dashboard using the saved-boards API
      const response = await fetch("/api/saved-boards", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          boardName: dashboardData.dashboardName,
          description: dashboardData.description || "",
          category: dashboardData.type,
          elements: (() => {
            const createdElements: any[] = [];

            // Helper function to find optimal position without overlap
            const findOptimalPosition = (newWidth: number, newHeight: number) => {
              if (createdElements.length === 0) {
                return { x: 0, y: 0 };
              }

              // Try positions row by row
              for (let y = 0; y < 20; y++) { // Max 20 rows
                for (let x = 0; x <= 12 - newWidth; x++) { // Ensure element fits within 12 columns
                  let canPlace = true;

                  // Check if this position overlaps with any existing element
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

              // Fallback: place at bottom
              return { x: 0, y: 20 };
            };

            return (dashboardData.selectedComponents || []).map((componentType) => {
              const block = blockOptions.find((b) => b.type === componentType);
              const width = block?.defaultWidth || 4;
              const height = block?.defaultHeight || 3;

              // Generate unique ID to avoid duplicates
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
                // Include size constraints from the block option
                minWidth: block?.minWidth,
                maxWidth: block?.maxWidth,
                minHeight: block?.minHeight,
                maxHeight: block?.maxHeight,
              };

              createdElements.push(element);
              return element;
            });
          })(),
          boardConfig: {
            selectedValue: dashboardData.selectedValue.id,
            selectedValueName: dashboardData.selectedValue.name,
            type: dashboardData.type,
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
                s: { bottom: 0, left: "50%", transform: "translateX(-50%)", cursor: "s-resize" },
                n: { top: 0, left: "50%", transform: "translateY(-50%)", cursor: "n-resize" },
                e: { top: "50%", right: 0, transform: "translateY(-50%)", cursor: "e-resize" },
                w: { top: "50%", left: 0, transform: "translateY(-50%)", cursor: "e-resize" },
              },
            },
          },
          periodConfig: {},
          instanceId: selectedInstance?.id,
        }),
      });

      const result = await response.json();

      if (result.success) {
        // Navigate to the new dashboard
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

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-muted flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
          <Button onClick={() => window.location.reload()}>Try Again</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted">
      {/* Header */}
      <div className="bg-background border-b border-border sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                onClick={handleCancel}
                className="flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Dashboards
              </Button>
              <div className="h-6 w-px bg-border" />
              <div>
                <h1 className="text-xl font-semibold text-foreground">
                  {duplicateId ? "Duplicate Dashboard" : "Create New Dashboard"}
                </h1>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="bg-card rounded-lg p-6 w-full">
          <div className="space-y-4 max-h-[calc(100vh-250px)] overflow-y-auto pr-4 thin-scrollbar">
            <div>
              <Label htmlFor="dashboardName">Dashboard Name *</Label>
              <Input
                id="dashboardName"
                type="text"
                value={dashboardData.dashboardName || ""}
                onChange={(e) =>
                  setDashboardData({
                    ...dashboardData,
                    dashboardName: e.target.value,
                  })
                }
                placeholder="Enter dashboard name"
              />
            </div>
            <div>
              <Label htmlFor="description">Description (Optional)</Label>
              <Textarea
                id="description"
                value={dashboardData.description || ""}
                onChange={(e) =>
                  setDashboardData({
                    ...dashboardData,
                    description: e.target.value,
                  })
                }
                rows={3}
                placeholder="Enter dashboard description"
              />
            </div>
            <div>
              <Label htmlFor="dashboardType">Dashboard Type *</Label>
              <Select
                onValueChange={(value) =>
                  setDashboardData({
                    ...dashboardData,
                    type: value as any,
                    selectedValue: undefined,
                  })
                }
                value={dashboardData.type}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a dashboard type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="accounts">Account</SelectItem>
                  <SelectItem value="classes">Class</SelectItem>
                  <SelectItem value="departments">Department</SelectItem>
                  <SelectItem value="locations">Location</SelectItem>
                  <SelectItem value="subsidiaries">Subsidiary</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {dashboardData.type && (
              <TableValueSelector
                type={dashboardData.type}
                selectedValue={dashboardData.selectedValue}
                onValueSelect={(value) =>
                  setDashboardData({ ...dashboardData, selectedValue: value })
                }
              />
            )}

            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="addElementsNow"
                checked={dashboardData.addElementsNow}
                onChange={(e) =>
                  setDashboardData({
                    ...dashboardData,
                    addElementsNow: e.target.checked,
                  })
                }
              />
              <Label htmlFor="addElementsNow">
                Add elements to the dashboard now
              </Label>
            </div>

            {dashboardData.addElementsNow && (
              <ComponentSelector
                selectedComponents={dashboardData.selectedComponents || []}
                onComponentsSelect={(components) =>
                  setDashboardData({
                    ...dashboardData,
                    selectedComponents: components,
                  })
                }
              />
            )}
          </div>
          {/* Navigation */}
          <div className="flex justify-end gap-2 mt-6 pt-4 border-t">
            <Button variant="ghost" onClick={handleCancel}>
              Cancel
            </Button>

            <Button
              onClick={handleCreateDashboard}
              disabled={
                !dashboardData.type ||
                !dashboardData.selectedValue ||
                !dashboardData.dashboardName ||
                isCreating
              }
              className="bg-[#0074C7] hover:bg-[#0056a3] text-white"
            >
              {isCreating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  Creating...
                </>
              ) : (
                "Create Dashboard"
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
