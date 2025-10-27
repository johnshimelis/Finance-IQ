"use client";

import React, {
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback,
} from "react";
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
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { FeedbackButton } from "@/components/ui/feedback-button";
import MultiSelectTableValueSelector from "./MultiSelectTableValueSelector";
import DashboardMultiFilterSelector from "./DashboardMultiFilterSelector";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { createClient } from "@/utils/supabase/client";
import { FilterEditDialog } from "./FilterEditDialog";

// Types for DimensionRow component
interface TableItem {
  id: string;
  name: string;
}

interface DimensionRowProps {
  dimensionType:
    | "accounts"
    | "classes"
    | "departments"
    | "locations"
    | "subsidiaries";
  label: string;
  selectedValues: { id: string; name: string }[];
  onValuesChange: (values: { id: string; name: string }[]) => void;
}

const dimensionConfigs = {
  accounts: {
    icon: "🏦",
    label: "Accounts",
  },
  classes: {
    icon: "📊",
    label: "Classes",
  },
  departments: {
    icon: "🏢",
    label: "Departments",
  },
  locations: {
    icon: "📍",
    label: "Locations",
  },
  subsidiaries: {
    icon: "🏛️",
    label: "Subsidiaries",
  },
};

// Module-level constant - created once, never changes
const EMPTY_ARRAY: { id: string; name: string }[] = [];

// EXACT copy of the working DimensionRow from DataFiltersDropdown
function DimensionRow({
  dimensionType,
  label,
  selectedValues,
  onValuesChange,
}: DimensionRowProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [items, setItems] = useState<TableItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { selectedInstance } = useNetSuiteInstance();
  const [userId, setUserId] = useState<string | null>(null);

  const config = dimensionConfigs[dimensionType];

  // Get user ID from session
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

  // Fetch items when dropdown opens
  useEffect(() => {
    if (isOpen && items.length === 0 && userId && selectedInstance?.id) {
      fetchItems();
    }
  }, [isOpen, userId, selectedInstance?.id]);

  const fetchItems = async () => {
    if (!userId || !selectedInstance?.id) return;

    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        userId: userId,
        instanceId: selectedInstance.id,
        dimensionType: dimensionType,
      });

      const response = await fetch(`/api/financial-data/dimensions?${params}`);

      if (!response.ok) {
        throw new Error("Failed to fetch data");
      }

      const result = await response.json();
      if (result.success) {
        const fetchedItems = result.data || [];

        // Add -No [Dimension]- option for eligible dimensions
        let itemsWithNoOption = fetchedItems;
        if (dimensionType === "classes") {
          itemsWithNoOption = [
            { id: "__no_class__", name: "-No Class-" },
            ...fetchedItems,
          ];
        } else if (dimensionType === "departments") {
          itemsWithNoOption = [
            { id: "__no_department__", name: "-No Department-" },
            ...fetchedItems,
          ];
        } else if (dimensionType === "locations") {
          itemsWithNoOption = [
            { id: "__no_location__", name: "-No Location-" },
            ...fetchedItems,
          ];
        }

        setItems(itemsWithNoOption);
      } else {
        throw new Error(result.error || "Failed to fetch data");
      }
    } catch (error) {
      console.error(`Error fetching ${dimensionType}:`, error);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredItems = items.filter((item) =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleItemToggle = (item: TableItem) => {
    const isSelected = selectedValues.some((v) => v.id === item.id);
    if (isSelected) {
      onValuesChange(selectedValues.filter((v) => v.id !== item.id));
    } else {
      onValuesChange([...selectedValues, item]);
    }
  };

  const handleSelectAll = () => {
    if (selectedValues.length === filteredItems.length) {
      onValuesChange([]);
    } else {
      onValuesChange(filteredItems);
    }
  };

  const isAllSelected =
    filteredItems.length > 0 && selectedValues.length === filteredItems.length;
  const isPartiallySelected =
    selectedValues.length > 0 && selectedValues.length < filteredItems.length;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-lg">{config.icon}</span>
          <span className="text-sm font-medium text-gray-900 dark:text-white">
            {label}
          </span>
          {selectedValues.length > 0 && (
            <Badge variant="secondary" className="h-5 px-1.5 text-xs">
              {selectedValues.length}
            </Badge>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsOpen(!isOpen)}
          className="h-7 px-2 text-xs"
        >
          {isOpen ? "Hide" : "Select"}
          <ChevronDown
            className={cn(
              "w-3 h-3 ml-1 transition-transform",
              isOpen && "rotate-180"
            )}
          />
        </Button>
      </div>

      {isOpen && (
        <div className="border border-gray-200 dark:border-gray-700 rounded-md p-3 space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder={`Search ${label.toLowerCase()}...`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 px-2 py-1 text-xs border border-gray-200 dark:border-gray-600 rounded focus:outline-none focus:ring-1 focus:ring-[#0074C7] bg-white dark:bg-gray-800"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={handleSelectAll}
              className="h-7 px-2 text-xs"
            >
              {isAllSelected ? "None" : isPartiallySelected ? "All" : "All"}
            </Button>
          </div>

          {isLoading ? (
            <div className="text-xs text-gray-500 text-center py-2">
              Loading...
            </div>
          ) : (
            <div className="max-h-32 overflow-y-auto space-y-1">
              {filteredItems.map((item) => {
                const isSelected = selectedValues.some((v) => v.id === item.id);
                return (
                  <div
                    key={item.id}
                    className="flex items-center space-x-2 p-1 hover:bg-gray-50 dark:hover:bg-gray-700 rounded cursor-pointer"
                    onClick={() => handleItemToggle(item)}
                  >
                    <div className="flex items-center space-x-2 flex-1">
                      <div
                        className={cn(
                          "w-3 h-3 border border-gray-300 dark:border-gray-600 rounded flex items-center justify-center",
                          isSelected && "bg-[#0074C7] border-[#0074C7]"
                        )}
                      >
                        {isSelected && <Check className="w-2 h-2 text-white" />}
                      </div>
                      <span className="text-xs text-gray-900 dark:text-white">
                        {item.name}
                      </span>
                    </div>
                  </div>
                );
              })}
              {filteredItems.length === 0 && (
                <div className="text-xs text-gray-500 text-center py-2">
                  No items found
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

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
  // Memoized to prevent creating new object references on every render
  const effectiveFilter = useMemo(() => {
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
  }, [currentFilter, dashboard.board_config, dashboard.category]);

  // Extract time frame from financial data
  // Memoized to prevent re-computation on every render
  const timeFrameInfo = useMemo(() => {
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
  }, [dashboard.financial_data_metadata, dashboard.financial_data]);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [ownerInfo, setOwnerInfo] = useState<{
    name: string;
    email: string;
  } | null>(null);
  const [isLoadingOwner, setIsLoadingOwner] = useState(false);
  const [showAllFilters, setShowAllFilters] = useState(false);

  // Filter editing state
  const [isFilterDialogOpen, setIsFilterDialogOpen] = useState(false);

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
    setIsFilterDialogOpen(true);
  };

  const handleSaveFilters = async (filters: any) => {
    if (!dashboard.id) return;

    try {
      const response = await fetch("/api/saved-boards", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          boardId: dashboard.id,
          filters: filters,
          boardConfig: {
            ...dashboard.board_config,
          },
        }),
      });

      const result = await response.json();

      if (result.success) {
        // Trigger a custom event to refresh the dashboard data
        const refreshEvent = new CustomEvent("dashboard-filters-updated", {
          detail: {
            newFilters: filters,
          },
        });
        window.dispatchEvent(refreshEvent);
      } else {
        throw new Error(result.error || "Failed to save filters");
      }
    } catch (error) {
      console.error("Error saving filters:", error);
      throw error;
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
            {/* Filters Count */}
            <div className="flex flex-col items-center space-y-2">
              <Filter className="h-5 w-5 text-muted-foreground" />
              <div className="text-center">
                <div className="text-xs font-medium text-foreground">
                  {effectiveFilter ? effectiveFilter.selectedValues.length : 0}
                </div>
                <div className="text-xs text-muted-foreground">filters</div>
              </div>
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
            {/* Filters/Subtypes */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Filter className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium text-foreground">
                    Filters Applied
                  </span>
                </div>
                {dashboard.user_permission?.can_edit && (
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

              {dashboard.filters &&
              Object.keys(dashboard.filters).length > 0 ? (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">
                    Active Filters:
                  </p>
                  <div className="space-y-1">
                    {Object.values(dashboard.filters).map((filter, index) => (
                      <div key={index} className="space-y-1">
                        <p className="text-xs font-medium text-foreground">
                          {filter.type.charAt(0).toUpperCase() +
                            filter.type.slice(1)}
                          :
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {filter.selectedValues
                            .slice(0, 3)
                            .map((value, valueIndex) => (
                              <Badge
                                key={valueIndex}
                                variant="secondary"
                                className="text-xs"
                              >
                                {value.name}
                              </Badge>
                            ))}
                          {filter.selectedValues.length > 3 && (
                            <Badge variant="secondary" className="text-xs">
                              +{filter.selectedValues.length - 3} more
                            </Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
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
          isCollapsed ? "w-20" : "w-96",
          className
        )}
        style={{
          top: "var(--navbar-height)",
          height: "calc(100vh - var(--navbar-height))",
        }}
      >
        <SidebarContent />
      </div>

      {/* Filter Edit Dialog */}
      <FilterEditDialog
        isOpen={isFilterDialogOpen}
        onClose={() => setIsFilterDialogOpen(false)}
        currentFilters={dashboard.filters || {}}
        onSave={handleSaveFilters}
      />
    </>
  );
}
