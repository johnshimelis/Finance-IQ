import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Users,
  FileText,
  Layers,
  Calendar,
  FolderOpen,
  Eye,
  Edit,
  Copy,
} from "lucide-react";
import { FeedbackButton } from "@/components/ui/feedback-button";
import { useRouter } from "next/navigation";
import { SavedBoard } from "@/app/api/saved-boards/route";

interface SharedDashboardsViewProps {
  sharedDashboards: SavedBoard[];
  isDashboardsLoading: boolean;
}

export default function SharedDashboardsView({
  sharedDashboards,
  isDashboardsLoading,
}: SharedDashboardsViewProps) {
  const router = useRouter();

  const handleLoadDashboard = (dashboard: SavedBoard) => {
    router.push(`/dashboard/board/${dashboard.id}`);
  };

  // Group shared dashboards by category for better organization
  const groupedDashboards = sharedDashboards.reduce((acc, dashboard) => {
    const category = dashboard.category || "dashboard";
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(dashboard);
    return acc;
  }, {} as Record<string, SavedBoard[]>);

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "accounts":
        return <FileText className="w-6 h-6" />;
      case "classes":
        return <Layers className="w-6 h-6" />;
      case "departments":
        return <Users className="w-6 h-6" />;
      case "locations":
        return <FileText className="w-6 h-6" />;
      case "subsidiaries":
        return <Users className="w-6 h-6" />;
      default:
        return <FileText className="w-6 h-6" />;
    }
  };

  const getCategoryName = (category: string) => {
    switch (category) {
      case "accounts":
        return "Accounts";
      case "classes":
        return "Classes";
      case "departments":
        return "Departments";
      case "locations":
        return "Locations";
      case "subsidiaries":
        return "Subsidiaries";
      default:
        return "Dashboards";
    }
  };

  const getPermissionBadge = (permission: SavedBoard["user_permission"]) => {
    if (!permission) return null;

    const { role, can_edit, can_duplicate } = permission;

    if (role === "owner") {
      return (
        <Badge
          variant="default"
          className="text-xs bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
        >
          Owner
        </Badge>
      );
    } else if (can_edit) {
      return (
        <Badge
          variant="secondary"
          className="text-xs bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
        >
          <Edit className="w-3 h-3 mr-1" />
          Editor
        </Badge>
      );
    } else {
      return (
        <Badge variant="outline" className="text-xs">
          <Eye className="w-3 h-3 mr-1" />
          Viewer
        </Badge>
      );
    }
  };

  if (isDashboardsLoading) {
    return (
      <div className="space-y-8">
        <div className="flex items-center gap-3">
          <Users className="w-6 h-6" />
          <h2 className="text-2xl font-bold text-foreground">Shared With Me</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="pb-4">
                <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-muted rounded w-1/2"></div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="h-3 bg-muted rounded w-full mb-2"></div>
                <div className="h-3 bg-muted rounded w-2/3"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (sharedDashboards.length === 0) {
    return (
      <div className="space-y-8">
        <div className="flex items-center gap-3">
          <Users className="w-6 h-6" />
          <h2 className="text-2xl font-bold text-foreground">Shared With Me</h2>
        </div>
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Users className="w-16 h-16 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">
            No shared dashboards
          </h3>
          <p className="text-muted-foreground max-w-md">
            You don't have any dashboards shared with you yet. When someone
            shares a dashboard with you, it will appear here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <Users className="w-6 h-6" />
        <h2 className="text-2xl font-bold text-foreground">Shared With Me</h2>
        <Badge variant="secondary" className="ml-2">
          {sharedDashboards.length}
        </Badge>
      </div>

      {Object.entries(groupedDashboards).map(([category, dashboards]) => (
        <div key={category} className="space-y-4">
          <div className="flex items-center gap-3">
            {getCategoryIcon(category)}
            <h3 className="text-xl font-semibold text-foreground">
              {getCategoryName(category)}
            </h3>
            <Badge variant="outline" className="text-xs">
              {dashboards.length} dashboard{dashboards.length !== 1 ? "s" : ""}
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
            {dashboards.map((dashboard) => (
              <Card
                key={dashboard.id}
                className="relative group cursor-pointer transition-all hover:shadow-lg hover:scale-[1.02] bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800"
                onClick={() => handleLoadDashboard(dashboard)}
              >
                <FeedbackButton
                  feedbackType="component"
                  targetId={`shared-dashboard-${dashboard.id}`}
                  targetName={`${dashboard.board_name} (Shared)`}
                  variant="ghost"
                  size="sm"
                  iconOnly
                  className="absolute top-2 right-2 z-10 h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors"
                />
                <CardHeader className="pb-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div className="p-2 bg-card rounded-lg shadow-sm flex-shrink-0 mt-0.5">
                          <FileText className="w-5 h-5" />
                        </div>
                        <CardTitle className="text-base sm:text-lg font-semibold text-foreground truncate">
                          {dashboard.board_name}
                        </CardTitle>
                      </div>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      {getPermissionBadge(dashboard.user_permission)}
                      <Badge variant="outline" className="text-xs">
                        {dashboard.board_config?.selectedValueName ||
                          getCategoryName(category)}
                      </Badge>
                      <Badge
                        variant="secondary"
                        className="text-xs bg-blue-50 dark:bg-blue-900/20"
                      >
                        {dashboard.elements?.length || 0} components
                      </Badge>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-0">
                  <p className="text-muted-foreground text-sm mb-3 sm:mb-4 line-clamp-2">
                    {dashboard.description ||
                      `Shared dashboard for ${
                        dashboard.board_config?.selectedValueName ||
                        getCategoryName(category)
                      }`}
                  </p>

                  <div className="space-y-3 sm:space-y-4">
                    <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Layers className="w-3 h-3 sm:w-4 sm:h-4" />
                        <span>
                          {dashboard.elements?.length || 0} components
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 sm:w-4 sm:h-4" />
                        <span>
                          {new Date(
                            dashboard.updated_at || dashboard.created_at || ""
                          ).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <Button
                      className="w-full bg-white hover:bg-gray-50 border border-gray-300 text-black dark:text-white text-sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleLoadDashboard(dashboard);
                      }}
                    >
                      <FolderOpen className="w-4 h-4 mr-2" />
                      Open Dashboard
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
