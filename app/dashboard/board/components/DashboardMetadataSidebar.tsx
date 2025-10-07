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
  Info,
  Filter,
  Calendar,
  User,
  Users,
  X,
  Menu,
  Crown,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { FeedbackButton } from "@/components/ui/feedback-button";

interface DashboardMetadataSidebarProps {
  dashboard: SavedBoard;
  currentUser?: {
    id: string;
    email?: string;
    name?: string;
  } | null;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  className?: string;
}

export default function DashboardMetadataSidebar({
  dashboard,
  currentUser,
  isCollapsed = false,
  onToggleCollapse,
  className = "",
}: DashboardMetadataSidebarProps) {
  const { currentFilter, getFilterDescription } = useDashboardFilter();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [ownerInfo, setOwnerInfo] = useState<{
    name: string;
    email: string;
  } | null>(null);
  const [isLoadingOwner, setIsLoadingOwner] = useState(false);
  const [isSubtypesExpanded, setIsSubtypesExpanded] = useState(false);

  // Get subtypes from dashboard board_config
  const getSubtypes = () => {
    if (
      dashboard.board_config?.selectedValues &&
      Array.isArray(dashboard.board_config.selectedValues)
    ) {
      return dashboard.board_config.selectedValues;
    }
    return [];
  };

  const subtypes = getSubtypes();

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
        setIsLoadingOwner(true);
        try {
          const response = await fetch(`/api/user/${dashboard.user_id}`);
          if (response.ok) {
            const userData = await response.json();
            setOwnerInfo({
              name: userData.name || userData.email || "Unknown User",
              email: userData.email || "No email available",
            });
          } else {
            // Fallback if API call fails - show a generic message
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
  }, [isCurrentUserOwner, dashboard.user_id]);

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
            {currentFilter && currentFilter.selectedValues.length > 0 && (
              <div className="flex flex-col items-center space-y-2">
                <Filter className="h-5 w-5 text-muted-foreground" />
                <div className="text-center">
                  <div className="text-xs font-medium text-foreground">
                    {currentFilter.selectedValues.length}
                  </div>
                  <div className="text-xs text-muted-foreground">filters</div>
                </div>
              </div>
            )}

            {/* Subtypes Count */}
            {subtypes.length > 0 && (
              <div className="flex flex-col items-center space-y-2">
                <div className="h-5 w-5 rounded-full bg-purple-100 dark:bg-purple-900/20 flex items-center justify-center">
                  <span className="text-xs font-bold text-purple-600 dark:text-purple-400">
                    {subtypes.length}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground text-center">
                  subtypes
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

            {/* Dashboard Subtypes */}
            {subtypes.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-4 rounded-full bg-purple-100 dark:bg-purple-900/20 flex items-center justify-center">
                      <span className="text-xs font-bold text-purple-600 dark:text-purple-400">
                        {subtypes.length}
                      </span>
                    </div>
                    <span className="text-sm font-medium text-foreground">
                      {getDashboardTypeDisplay(dashboard.category)} Subtypes
                    </span>
                  </div>
                  {subtypes.length > 5 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsSubtypesExpanded(!isSubtypesExpanded)}
                      className="h-6 w-6 p-0"
                    >
                      {isSubtypesExpanded ? (
                        <ChevronUp className="h-3 w-3" />
                      ) : (
                        <ChevronDown className="h-3 w-3" />
                      )}
                    </Button>
                  )}
                </div>
                <div className="space-y-1">
                  {subtypes.length <= 5 || isSubtypesExpanded ? (
                    // Show all subtypes
                    subtypes.map(
                      (
                        subtype: { id: string; name: string },
                        index: number
                      ) => (
                        <div
                          key={index}
                          className="text-xs text-muted-foreground bg-purple-50 dark:bg-purple-900/10 px-2 py-1 rounded border border-purple-200 dark:border-purple-800"
                        >
                          {subtype.name}
                        </div>
                      )
                    )
                  ) : (
                    // Show first 5 subtypes with "and X more" indicator
                    <>
                      {subtypes
                        .slice(0, 5)
                        .map(
                          (
                            subtype: { id: string; name: string },
                            index: number
                          ) => (
                            <div
                              key={index}
                              className="text-xs text-muted-foreground bg-purple-50 dark:bg-purple-900/10 px-2 py-1 rounded border border-purple-200 dark:border-purple-800"
                            >
                              {subtype.name}
                            </div>
                          )
                        )}
                      <div className="text-xs text-muted-foreground italic">
                        and {subtypes.length - 5} more...
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Filters/Subtypes */}
            {currentFilter && currentFilter.selectedValues.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Filter className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium text-foreground">
                    Filters Applied
                  </span>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">
                    {getFilterDescription()}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {currentFilter.selectedValues
                      .slice(0, 3)
                      .map((value, index) => (
                        <Badge
                          key={index}
                          variant="secondary"
                          className="text-xs"
                        >
                          {value.name}
                        </Badge>
                      ))}
                    {currentFilter.selectedValues.length > 3 && (
                      <Badge variant="secondary" className="text-xs">
                        +{currentFilter.selectedValues.length - 3} more
                      </Badge>
                    )}
                  </div>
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

      {/* Desktop Sidebar */}
      <div
        className={cn(
          "hidden lg:block bg-card border-l border-border transition-all duration-300 ease-in-out sticky top-0 h-full overflow-y-auto flex-shrink-0",
          isCollapsed ? "w-20" : "w-80",
          className
        )}
      >
        <SidebarContent />
      </div>
    </>
  );
}
