"use client";

import React, { useState } from "react";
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
} from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardMetadataSidebarProps {
  dashboard: SavedBoard;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  className?: string;
}

export default function DashboardMetadataSidebar({
  dashboard,
  isCollapsed = false,
  onToggleCollapse,
  className = "",
}: DashboardMetadataSidebarProps) {
  const { currentFilter, getFilterDescription } = useDashboardFilter();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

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
    if (dashboard.is_shared) {
      return {
        label: "Shared with you",
        icon: Users,
        variant: "secondary" as const,
      };
    }
    return {
      label: "Owned by you",
      icon: User,
      variant: "default" as const,
    };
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
          "hidden lg:block bg-card border-l border-border transition-all duration-300 ease-in-out",
          isCollapsed ? "w-20" : "w-80",
          className
        )}
      >
        <SidebarContent />
      </div>
    </>
  );
}
