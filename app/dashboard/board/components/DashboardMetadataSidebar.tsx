"use client";

import React, { useState, useEffect } from "react";
import { SavedBoard } from "@/app/api/saved-boards/route";
import { useDashboardFilter } from "../contexts/DashboardFilterContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Info,
  Filter,
  Calendar,
  Clock,
  User,
  Users,
  X,
  Menu,
  Crown,
  Edit3,
  Save,
  Loader2,
  UserPlus,
  CheckCircle,
  XCircle,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { FeedbackButton } from "@/components/ui/feedback-button";
import MultiSelectTableValueSelector from "./MultiSelectTableValueSelector";

interface DashboardMetadataSidebarProps {
  dashboard: SavedBoard & {
    financial_data?: any;
    financial_data_metadata?: {
      start_date?: string;
      end_date?: string;
      date_range?: string;
      last_updated?: string;
    };
    owner_info?: {
      name: string;
      email: string;
    };
  };
  currentUser?: {
    id: string;
    email?: string;
    name?: string;
  } | null;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  className?: string;
  onDashboardUpdate?: () => void; // Callback to refresh dashboard data
}

export default function DashboardMetadataSidebar({
  dashboard,
  currentUser,
  isCollapsed = false,
  onToggleCollapse,
  className = "",
  onDashboardUpdate,
}: DashboardMetadataSidebarProps) {
  const { currentFilter, getFilterDescription, setCurrentFilter } =
    useDashboardFilter();

  // Fallback filter from board data if context doesn't have it
  const getBoardFilter = () => {
    if (currentFilter) return currentFilter;

    // Try to get filter from board config
    if (dashboard.board_config?.selectedValues) {
      return {
        type: dashboard.category as any,
        selectedValues: dashboard.board_config.selectedValues,
      };
    } else if (dashboard.board_config?.selectedValue) {
      return {
        type: dashboard.category as any,
        selectedValues: [
          {
            id: dashboard.board_config.selectedValue,
            name:
              dashboard.board_config.selectedValueName ||
              dashboard.board_config.selectedValue,
          },
        ],
      };
    }
    return null;
  };

  const effectiveFilter = getBoardFilter();

  // Extract time frame from financial data
  const getTimeFrameFromFinancialData = () => {
    // For public boards, time frame info is in financial_data_metadata
    // For private/dashboard boards, it might be in financial_data or need to be fetched from context
    const timeFrameSource =
      dashboard.financial_data_metadata || dashboard.financial_data;

    if (timeFrameSource) {
      const { start_date, end_date, date_range, last_updated } =
        timeFrameSource;

      if (date_range) {
        return {
          displayText: date_range,
          startDate: start_date,
          endDate: end_date,
          lastUpdated: last_updated,
        };
      } else if (start_date && end_date) {
        // Format date range if date_range is not available
        const formatDate = (dateStr: string) => {
          try {
            return new Date(dateStr).toLocaleDateString("en-US", {
              year: "numeric",
              month: "short",
              day: "numeric",
            });
          } catch {
            return dateStr;
          }
        };

        return {
          displayText: `${formatDate(start_date)} - ${formatDate(end_date)}`,
          startDate: start_date,
          endDate: end_date,
          lastUpdated: last_updated,
        };
      }
    }

    return null;
  };

  const timeFrameInfo = getTimeFrameFromFinancialData();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [ownerInfo, setOwnerInfo] = useState<{
    name: string;
    email: string;
  } | null>(null);
  const [isLoadingOwner, setIsLoadingOwner] = useState(false);
  const [showAllFilters, setShowAllFilters] = useState(false);

  // Filter editing state
  const [isEditingFilters, setIsEditingFilters] = useState(false);
  const [editingFilters, setEditingFilters] = useState<{
    type: "accounts" | "classes" | "departments" | "locations" | "subsidiaries";
    selectedValues: { id: string; name: string }[];
  } | null>(null);
  const [isSavingFilters, setIsSavingFilters] = useState(false);
  const [filterSaveError, setFilterSaveError] = useState<string | null>(null);

  // Edit requests state
  const [editRequests, setEditRequests] = useState<any[]>([]);
  const [isLoadingRequests, setIsLoadingRequests] = useState(false);
  const [requestsError, setRequestsError] = useState<string | null>(null);

  // Listen for custom event to open sidebar on mobile
  React.useEffect(() => {
    const handleOpenSidebar = () => {
      setIsMobileOpen(true);
    };

    window.addEventListener("open-dashboard-sidebar", handleOpenSidebar);
    return () => {
      window.removeEventListener("open-dashboard-sidebar", handleOpenSidebar);
    };
  }, []);

  // Check if current user is the owner
  const isCurrentUserOwner =
    currentUser && dashboard.user_id === currentUser.id;

  // Fetch owner information if user is not the owner
  useEffect(() => {
    const fetchOwnerInfo = async () => {
      // Only fetch owner info if current user is not the owner and we have a user_id
      if (!isCurrentUserOwner && dashboard.user_id) {
        // Check if owner info is already available in the dashboard data (for public boards)
        if (dashboard.owner_info) {
          setOwnerInfo(dashboard.owner_info);
          setIsLoadingOwner(false);
          return;
        }

        setIsLoadingOwner(true);
        try {
          const response = await fetch(`/api/user/${dashboard.user_id}`);
          if (response.ok) {
            const userData = await response.json();
            setOwnerInfo({
              name: userData.name || userData.email || "Unknown User",
              email: userData.email || "No email available",
            });
          } else if (response.status === 401) {
            // User is not authenticated (public view) - show generic owner info
            setOwnerInfo({
              name: "Dashboard Owner",
              email: "Owner information unavailable",
            });
          } else {
            // Other API errors - show a generic message
            setOwnerInfo({
              name: "Dashboard Owner",
              email: "Owner information unavailable",
            });
          }
        } catch (error) {
          console.error("Error fetching owner info:", error);
          // Fallback if API call fails - show a generic message
          setOwnerInfo({
            name: "Dashboard Owner",
            email: "Owner information unavailable",
          });
        } finally {
          setIsLoadingOwner(false);
        }
      } else if (isCurrentUserOwner) {
        // If current user is the owner, clear owner info
        setOwnerInfo(null);
        setIsLoadingOwner(false);
      }
    };

    fetchOwnerInfo();
  }, [isCurrentUserOwner, dashboard.user_id, dashboard.owner_info]);

  // Format dashboard type for display
  const getDashboardTypeDisplay = (category: string) => {
    const typeMap: Record<string, string> = {
      accounts: "Account",
      classes: "Class",
      departments: "Department",
      locations: "Location",
      subsidiaries: "Subsidiary",
      dashboard: "General",
    };
    return (
      typeMap[category] || category.charAt(0).toUpperCase() + category.slice(1)
    );
  };

  // Format date for display
  const formatDate = (dateString?: string) => {
    if (!dateString) return "Not available";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // Get ownership status
  const getOwnershipStatus = () => {
    if (isCurrentUserOwner) {
      return {
        label: "Owned by you",
        icon: User,
        variant: "default" as const,
      };
    } else if (dashboard.is_shared) {
      return {
        label: "Shared with you",
        icon: Users,
        variant: "secondary" as const,
      };
    } else {
      return {
        label: "Not owned by you",
        icon: User,
        variant: "outline" as const,
      };
    }
  };

  const ownership = getOwnershipStatus();

  // Filter editing functions
  const handleEditFilters = () => {
    const currentFilterData = getBoardFilter();
    if (currentFilterData) {
      setEditingFilters({
        type: currentFilterData.type,
        selectedValues: [...currentFilterData.selectedValues],
      });
    } else {
      // If no current filter, start with the dashboard's category type
      setEditingFilters({
        type: dashboard.category as any,
        selectedValues: [],
      });
    }
    setIsEditingFilters(true);
    setFilterSaveError(null);
  };

  const handleCancelEditFilters = () => {
    setIsEditingFilters(false);
    setEditingFilters(null);
    setFilterSaveError(null);
  };

  const handleSaveFilters = async () => {
    if (!editingFilters || !dashboard.id) return;

    setIsSavingFilters(true);
    setFilterSaveError(null);

    try {
      const response = await fetch("/api/saved-boards", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          boardId: dashboard.id,
          category: editingFilters.type, // Update the main category field
          boardConfig: {
            ...dashboard.board_config,
            selectedValues: editingFilters.selectedValues,
            type: editingFilters.type,
            // For backward compatibility
            selectedValue: editingFilters.selectedValues[0]?.id || "",
            selectedValueName: editingFilters.selectedValues[0]?.name || "",
          },
        }),
      });

      const result = await response.json();

      if (result.success) {
        // Update the filter context
        setCurrentFilter(editingFilters);

        // Exit edit mode
        setIsEditingFilters(false);
        setEditingFilters(null);

        // Trigger a custom event to refresh the dashboard data with updated category
        const refreshEvent = new CustomEvent("dashboard-filters-updated", {
          detail: {
            newFilters: editingFilters,
            newCategory: editingFilters.type,
          },
        });
        window.dispatchEvent(refreshEvent);
      } else {
        setFilterSaveError(result.error || "Failed to save filters");
      }
    } catch (error) {
      console.error("Error saving filters:", error);
      setFilterSaveError("Failed to save filters. Please try again.");
    } finally {
      setIsSavingFilters(false);
    }
  };

  const handleFilterValuesChange = (values: { id: string; name: string }[]) => {
    if (editingFilters) {
      setEditingFilters({
        ...editingFilters,
        selectedValues: values,
      });
    }
  };

  // Fetch edit requests for board owners
  const fetchEditRequests = async () => {
    if (!isCurrentUserOwner || !dashboard?.id) return;

    setIsLoadingRequests(true);
    setRequestsError(null);

    try {
      const response = await fetch(
        `/api/board-edit-requests?board_id=${dashboard.id}`
      );
      if (response.ok) {
        const data = await response.json();
        setEditRequests(data.requests || []);
      } else {
        setRequestsError("Failed to load edit requests");
      }
    } catch (error) {
      console.error("Error fetching edit requests:", error);
      setRequestsError("Failed to load edit requests");
    } finally {
      setIsLoadingRequests(false);
    }
  };

  // Handle approve/reject edit requests
  const handleRequestAction = async (
    requestId: string,
    action: "approve" | "reject"
  ) => {
    try {
      const response = await fetch("/api/board-edit-requests", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          request_id: requestId,
          action: action,
        }),
      });

      if (response.ok) {
        // Refresh the requests list
        await fetchEditRequests();

        // If approved, refresh dashboard data to update permissions
        if (action === "approve" && onDashboardUpdate) {
          onDashboardUpdate();
        }
      } else {
        console.error(`Failed to ${action} request`);
      }
    } catch (error) {
      console.error(`Error ${action}ing request:`, error);
    }
  };

  // Fetch edit requests when component mounts and user is owner
  useEffect(() => {
    if (isCurrentUserOwner && dashboard?.id) {
      fetchEditRequests();
    }
  }, [isCurrentUserOwner, dashboard?.id]);

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        {!isCollapsed && (
          <h3 className="text-sm font-semibold text-foreground">
            Dashboard Details
          </h3>
        )}
        <div className="flex items-center gap-2">
          {!isCollapsed && (
            <FeedbackButton
              feedbackType="component"
              targetId={`dashboard-sidebar-${dashboard.id}`}
              targetName="Dashboard Sidebar"
              variant="outline"
              size="sm"
              iconOnly
            />
          )}
          {/* Mobile close button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsMobileOpen(false)}
            className="h-6 w-6 p-0 lg:hidden"
          >
            <X className="h-4 w-4" />
          </Button>
          {onToggleCollapse && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggleCollapse}
              className="h-6 w-6 p-0 hidden lg:flex"
            >
              {isCollapsed ? (
                <ChevronLeft className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </Button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {isCollapsed ? (
          /* Collapsed State - Show key info vertically */
          <div className="space-y-6">
            {/* Dashboard Type */}
            <div className="flex flex-col items-center space-y-2">
              <Info className="h-5 w-5 text-muted-foreground" />
              <Badge variant="outline" className="text-xs text-center">
                {getDashboardTypeDisplay(dashboard.category)}
              </Badge>
            </div>

            {/* Filters Count */}
            <div className="flex flex-col items-center space-y-2">
              <Filter className="h-5 w-5 text-muted-foreground" />
              <div className="text-center">
                <div className="text-xs font-medium text-foreground">
                  {effectiveFilter ? effectiveFilter.selectedValues.length : 0}
                </div>
                <div className="text-xs text-muted-foreground">filters</div>
              </div>
              {dashboard.user_permission?.can_edit && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleEditFilters}
                  className="h-6 w-6 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                  title="Edit filters"
                >
                  <Edit3 className="h-3 w-3" />
                </Button>
              )}
            </div>

            {/* Time Frame */}
            {timeFrameInfo && (
              <div className="flex flex-col items-center space-y-2">
                <Clock className="h-5 w-5 text-muted-foreground" />
                <div className="text-center">
                  <div className="text-xs text-muted-foreground">
                    {timeFrameInfo.displayText.length > 12
                      ? `${timeFrameInfo.displayText.substring(0, 12)}...`
                      : timeFrameInfo.displayText}
                  </div>
                </div>
              </div>
            )}

            {/* Elements Count */}
            <div className="flex flex-col items-center space-y-2">
              <div className="h-5 w-5 rounded-full bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
                <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                  {dashboard.elements?.length || 0}
                </span>
              </div>
              <div className="text-xs text-muted-foreground text-center">
                elements
              </div>
            </div>

            {/* Ownership Status */}
            <div className="flex flex-col items-center space-y-2">
              <ownership.icon className="h-5 w-5 text-muted-foreground" />
              <div className="w-2 h-2 rounded-full bg-green-500"></div>
              {!isCurrentUserOwner && ownerInfo && (
                <div className="text-center">
                  <div className="text-xs text-muted-foreground">by</div>
                  <div className="text-xs font-medium text-foreground truncate max-w-[60px]">
                    {ownerInfo.name}
                  </div>
                </div>
              )}
            </div>

            {/* Edit Requests Count - Only for owners */}
            {isCurrentUserOwner && (
              <div className="flex flex-col items-center space-y-2">
                <UserPlus className="h-5 w-5 text-muted-foreground" />
                <div className="text-center">
                  <div className="text-xs font-medium text-foreground">
                    {editRequests.filter((r) => r.status === "pending").length}
                  </div>
                  <div className="text-xs text-muted-foreground">requests</div>
                </div>
              </div>
            )}

            {/* Last Updated */}
            <div className="flex flex-col items-center space-y-2">
              <Calendar className="h-5 w-5 text-muted-foreground" />
              <div className="text-xs text-muted-foreground text-center">
                {dashboard.updated_at
                  ? new Date(dashboard.updated_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })
                  : "N/A"}
              </div>
            </div>
          </div>
        ) : (
          /* Expanded State - Show full details */
          <>
            {/* Dashboard Type */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Info className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium text-foreground">
                  Dashboard Type
                </span>
              </div>
              <Badge variant="outline" className="text-xs">
                {getDashboardTypeDisplay(dashboard.category)}
              </Badge>
            </div>

            {/* Filters/Subtypes */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Filter className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium text-foreground">
                    Filters Applied
                  </span>
                </div>
                {dashboard.user_permission?.can_edit && !isEditingFilters && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleEditFilters}
                    className="h-6 px-2 text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                  >
                    <Edit3 className="h-3 w-3 mr-1" />
                    Edit
                  </Button>
                )}
              </div>

              {isEditingFilters ? (
                <div className="space-y-3">
                  {filterSaveError && (
                    <div className="p-2 bg-red-50 border border-red-200 rounded text-red-700 text-xs">
                      {filterSaveError}
                    </div>
                  )}
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-foreground">
                      Filter Type
                    </label>
                    <select
                      value={editingFilters?.type || dashboard.category}
                      onChange={(e) => {
                        if (editingFilters) {
                          setEditingFilters({
                            ...editingFilters,
                            type: e.target.value as any,
                            selectedValues: [], // Clear selections when type changes
                          });
                        }
                      }}
                      className="w-full px-2 py-1 text-xs border border-border rounded bg-background text-foreground"
                    >
                      <option value="accounts">Account</option>
                      <option value="classes">Class</option>
                      <option value="departments">Department</option>
                      <option value="locations">Location</option>
                      <option value="subsidiaries">Subsidiary</option>
                    </select>
                  </div>
                  <MultiSelectTableValueSelector
                    type={editingFilters?.type}
                    selectedValues={editingFilters?.selectedValues || []}
                    onValuesSelect={handleFilterValuesChange}
                    useFinancialDataSource={true}
                  />
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleSaveFilters}
                      disabled={isSavingFilters}
                      className="flex-1"
                    >
                      {isSavingFilters ? (
                        <>
                          <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="h-3 w-3 mr-1" />
                          Save
                        </>
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleCancelEditFilters}
                      disabled={isSavingFilters}
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : effectiveFilter &&
                effectiveFilter.selectedValues.length > 0 ? (
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">
                    {effectiveFilter.type.charAt(0).toUpperCase() +
                      effectiveFilter.type.slice(1)}
                    :{" "}
                    {showAllFilters
                      ? effectiveFilter.selectedValues
                          .map((v: any) => v.name)
                          .join(", ")
                      : effectiveFilter.selectedValues
                          .slice(0, 3)
                          .map((v: any) => v.name)
                          .join(", ") +
                        (effectiveFilter.selectedValues.length > 3
                          ? ` and ${
                              effectiveFilter.selectedValues.length - 3
                            } more`
                          : "")}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {(showAllFilters
                      ? effectiveFilter.selectedValues
                      : effectiveFilter.selectedValues.slice(0, 3)
                    ).map((value: any, index: number) => (
                      <Badge
                        key={index}
                        variant="secondary"
                        className="text-xs"
                      >
                        {value.name}
                      </Badge>
                    ))}
                    {!showAllFilters &&
                      effectiveFilter.selectedValues.length > 3 && (
                        <Badge variant="secondary" className="text-xs">
                          +{effectiveFilter.selectedValues.length - 3} more
                        </Badge>
                      )}
                  </div>
                  {effectiveFilter.selectedValues.length > 3 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowAllFilters(!showAllFilters)}
                      className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground"
                    >
                      {showAllFilters ? (
                        <>
                          <ChevronUp className="h-3 w-3 mr-1" />
                          Show Less
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-3 w-3 mr-1" />
                          Show All ({effectiveFilter.selectedValues.length})
                        </>
                      )}
                    </Button>
                  )}
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">
                  No filters applied
                </div>
              )}
            </div>

            {/* Time Frame */}
            {timeFrameInfo && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium text-foreground">
                    Data Time Frame
                  </span>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">
                    {timeFrameInfo.displayText}
                  </p>
                  {timeFrameInfo.lastUpdated && (
                    <p className="text-xs text-muted-foreground">
                      Last updated:{" "}
                      {new Date(timeFrameInfo.lastUpdated).toLocaleDateString(
                        "en-US",
                        {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        }
                      )}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Description */}
            {dashboard.description && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Info className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium text-foreground">
                    Description
                  </span>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {dashboard.description}
                </p>
              </div>
            )}

            {/* Dates */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium text-foreground">
                  Timeline
                </span>
              </div>
              <div className="space-y-1 text-sm text-muted-foreground">
                <div className="flex justify-between">
                  <span>Created:</span>
                  <span>{formatDate(dashboard.created_at)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Updated:</span>
                  <span>{formatDate(dashboard.updated_at)}</span>
                </div>
              </div>
            </div>

            {/* Ownership */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <ownership.icon className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium text-foreground">
                  Access
                </span>
              </div>
              <Badge variant={ownership.variant} className="text-xs">
                {ownership.label}
              </Badge>
              {dashboard.user_permission && (
                <div className="text-xs text-muted-foreground">
                  Role: {dashboard.user_permission.role}
                </div>
              )}

              {/* Owner Information - Show when current user is not the owner */}
              {!isCurrentUserOwner && (
                <div className="space-y-1 pt-2 border-t border-border">
                  <div className="flex items-center gap-2">
                    <Crown className="h-3 w-3 text-amber-500" />
                    <span className="text-xs font-medium text-foreground">
                      Owner
                    </span>
                  </div>
                  {isLoadingOwner ? (
                    <div className="text-xs text-muted-foreground">
                      Loading owner info...
                    </div>
                  ) : ownerInfo ? (
                    <div className="space-y-1">
                      <div className="text-xs font-medium text-foreground">
                        {ownerInfo.name}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {ownerInfo.email}
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-muted-foreground">
                      Owner information unavailable
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Edit Access Requests - Only show for board owners */}
            {isCurrentUserOwner && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <UserPlus className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium text-foreground">
                    Edit Access Requests
                  </span>
                </div>

                {isLoadingRequests ? (
                  <div className="text-sm text-muted-foreground">
                    Loading requests...
                  </div>
                ) : requestsError ? (
                  <div className="text-sm text-red-600">{requestsError}</div>
                ) : editRequests.length === 0 ? (
                  <div className="text-sm text-muted-foreground">
                    No pending requests
                  </div>
                ) : (
                  <div className="space-y-2">
                    {editRequests.map((request) => (
                      <Card key={request.id} className="p-3">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="text-sm font-medium text-foreground">
                              {request.requester_name ||
                                request.requester_email}
                            </div>
                            <Badge
                              variant={
                                request.status === "pending"
                                  ? "secondary"
                                  : request.status === "approved"
                                  ? "default"
                                  : "destructive"
                              }
                              className="text-xs"
                            >
                              {request.status}
                            </Badge>
                          </div>

                          {request.request_message && (
                            <p className="text-xs text-muted-foreground">
                              {request.request_message}
                            </p>
                          )}

                          <div className="text-xs text-muted-foreground">
                            Requested:{" "}
                            {new Date(
                              request.requested_at
                            ).toLocaleDateString()}
                          </div>

                          {request.status === "pending" && (
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  handleRequestAction(request.id, "approve")
                                }
                                className="h-6 px-2 text-xs text-green-600 hover:text-green-700 hover:bg-green-50"
                              >
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  handleRequestAction(request.id, "reject")
                                }
                                className="h-6 px-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
                              >
                                <XCircle className="h-3 w-3 mr-1" />
                                Reject
                              </Button>
                            </div>
                          )}
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Additional Info */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Info className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium text-foreground">
                  Elements
                </span>
              </div>
              <div className="text-sm text-muted-foreground">
                {dashboard.elements?.length || 0} components
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );

  // Mobile version with overlay
  return (
    <>
      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Mobile Sidebar */}
      <div
        data-sidebar="dashboard-metadata"
        className={cn(
          "fixed right-0 top-0 h-full bg-card border-l border-border z-50 transform transition-transform duration-300 ease-in-out lg:hidden",
          isMobileOpen ? "translate-x-0" : "translate-x-full",
          isCollapsed ? "w-20" : "w-80"
        )}
      >
        <SidebarContent />
      </div>

      {/* Desktop Backdrop - Only show when sidebar is expanded */}
      {!isCollapsed && (
        <div
          className="fixed inset-0 bg-black bg-opacity-20 z-40 hidden lg:block"
          onClick={onToggleCollapse}
        />
      )}

      {/* Desktop Sidebar - Overlay */}
      <div
        className={cn(
          "hidden lg:block bg-card border-l border-border transition-all duration-300 ease-in-out fixed right-0 overflow-y-auto z-50 shadow-lg",
          isCollapsed ? "w-20" : "w-80",
          className
        )}
        style={{
          top: "var(--navbar-height)",
          height: "calc(100vh - var(--navbar-height))",
        }}
      >
        <SidebarContent />
      </div>
    </>
  );
}
