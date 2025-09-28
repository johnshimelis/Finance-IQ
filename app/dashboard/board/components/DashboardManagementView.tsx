import React, { useState, useCallback, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  FileText,
  TrendingUp,
  BarChart3,
  PieChart,
  Target,
  Calendar,
  Building,
  DollarSign,
  Clock,
  Users,
  BookOpen,
  Trash2,
  Edit,
  Copy,
  FolderOpen,
  AlertCircle,
  AlertTriangle,
  Plus,
  Layers,
  MapPin,
  Briefcase,
  CreditCard,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { FeedbackButton } from "@/components/ui/feedback-button";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import TypeItemSelector from "./TypeItemSelector";
import CascadingFilter from "./CascadingFilter";
import CurrentPeriod from "./CurrentPeriod";
import CreateDashboardModal from "./CreateDashboardModal";

// Import SavedBoard type from existing API
import { SavedBoard } from "@/app/api/saved-boards/route";

const dashboardTemplates = [
  {
    id: "accounts",
    name: "Accounts",
    description: "Create a dashboard focused on a specific account.",
    icon: <CreditCard className="w-6 h-6" />,
    color: "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800",
  },
  {
    id: "classes",
    name: "Classes",
    description: "Create a dashboard focused on a specific class.",
    icon: <Layers className="w-6 h-6" />,
    color: "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800",
  },
  {
    id: "departments",
    name: "Departments",
    description: "Create a dashboard focused on a specific department.",
    icon: <Briefcase className="w-6 h-6" />,
    color: "bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800",
  },
  {
    id: "locations",
    name: "Locations",
    description: "Create a dashboard focused on a specific location.",
    icon: <MapPin className="w-6 h-6" />,
    color: "bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800",
  },
  {
    id: "subsidiaries",
    name: "Subsidiaries",
    description: "Create a dashboard focused on a specific subsidiary.",
    icon: <Building className="w-6 h-6" />,
    color: "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800",
  },
];

// Custom Confirmation Dialog Component
interface ConfirmationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "default" | "destructive";
  isLoading?: boolean;
}

const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = "Confirm",
  cancelText = "Cancel",
  variant = "default",
  isLoading = false,
}) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px] bg-background">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {variant === "destructive" ? (
              <AlertTriangle className="w-5 h-5 text-red-600" />
            ) : (
              <AlertCircle className="w-5 h-5 text-[#0074C7]" />
            )}
            {title}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            {description}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isLoading}
            className="bg-card"
          >
            {cancelText}
          </Button>
          <Button
            variant={variant === "destructive" ? "destructive" : "default"}
            onClick={onConfirm}
            disabled={isLoading}
            className={
              variant === "destructive" ? "bg-red-600 hover:bg-red-700" : ""
            }
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-background border-t-transparent rounded-full animate-spin mr-2"></div>
                Loading...
              </>
            ) : (
              confirmText
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default function DashboardManagementView() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"create" | "saved">("create");

  // Filter state
  const [filterType, setFilterType] = useState<string>("");
  const [filterValue, setFilterValue] = useState<string>("");

  // Modal state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [modalDuplicateId, setModalDuplicateId] = useState<string>();
  const [modalTypeFromUrl, setModalTypeFromUrl] = useState<string>();

  // State for saved dashboards
  const [savedDashboards, setSavedDashboards] = useState<SavedBoard[]>([]);
  const [savedDashboardsLoading, setSavedDashboardsLoading] = useState(false);
  const [savedDashboardsError, setSavedDashboardsError] = useState<string | null>(
    null
  );

  // State for confirmation dialog
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
    isLoading: boolean;
  }>({
    isOpen: false,
    title: "",
    description: "",
    onConfirm: () => {},
    isLoading: false,
  });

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

  // Handle creating new dashboard
  const handleCreateDashboard = (type: string) => {
    setModalTypeFromUrl(type);
    setModalDuplicateId(undefined);
    setIsCreateModalOpen(true);
  };

  // Handle loading saved dashboard
  const handleLoadSavedDashboard = (dashboard: SavedBoard) => {
    router.push(`/dashboard/board/${dashboard.id}`);
  };

  // Handle deleting saved dashboard
  const handleDeleteSavedDashboard = async (
    dashboardId: string,
    dashboardName: string
  ) => {
    setConfirmDialog({
      isOpen: true,
      title: "Delete Dashboard",
      description: `Are you sure you want to delete "${dashboardName}"? This action cannot be undone.`,
      onConfirm: async () => {
        setConfirmDialog((prev) => ({ ...prev, isLoading: true }));

        try {
          const response = await fetch(
            `/api/saved-boards?boardId=${dashboardId}`,
            {
              method: "DELETE",
            }
          );

          if (response.ok) {
            // Remove dashboard from list
            setSavedDashboards((prev) => prev.filter((d) => d.id !== dashboardId));
            setConfirmDialog((prev) => ({
              ...prev,
              isOpen: false,
              isLoading: false,
            }));
          } else {
            throw new Error("Failed to delete dashboard");
          }
        } catch (error) {
          setConfirmDialog({
            isOpen: true,
            title: "Delete Failed",
            description: "Failed to delete the dashboard. Please try again.",
            onConfirm: () =>
              setConfirmDialog((prev) => ({ ...prev, isOpen: false })),
            isLoading: false,
          });
        }
      },
      isLoading: false,
    });
  };

  // Handle duplicating saved dashboard
  const handleDuplicateSavedDashboard = (dashboard: SavedBoard) => {
    setModalDuplicateId(dashboard.id!);
    setModalTypeFromUrl(undefined);
    setIsCreateModalOpen(true);
  };

  // Fetch saved dashboards
  const fetchSavedDashboards = useCallback(async () => {
    if (!userId) return;

    setSavedDashboardsLoading(true);
    setSavedDashboardsError(null);

    try {
      const response = await fetch(`/api/saved-boards?userId=${userId}`);
      const data = await response.json();

      if (data.success) {
        setSavedDashboards(data.data);
      } else {
        setSavedDashboardsError(data.error || "Failed to fetch dashboards");
      }
    } catch (error) {
      setSavedDashboardsError("Failed to fetch dashboards");
    } finally {
      setSavedDashboardsLoading(false);
    }
  }, [userId]);

  // Fetch saved dashboards on mount
  useEffect(() => {
    if (activeTab === "saved") {
      fetchSavedDashboards();
    }
  }, [activeTab, fetchSavedDashboards]);

  // Filter saved dashboards based on active filters
  const filteredSavedDashboards = savedDashboards.filter(dashboard => {
    if (filterType && dashboard.category !== filterType) {
      return false;
    }
    if (filterValue && dashboard.board_config?.selectedValue !== filterValue) {
      return false;
    }
    return true;
  });

  const dashboardsByCategory = filteredSavedDashboards.reduce((acc, dashboard) => {
    const category = dashboard.category || "general";
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(dashboard);
    return acc;
  }, {} as Record<string, SavedBoard[]>);

  return (
    <div className="min-h-screen bg-muted">
      {/* Header */}
      <div className="bg-background border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex justify-between items-start">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-3xl font-bold text-foreground mb-2">
                  Dashboard Management
                </h1>
                <FeedbackButton
                  feedbackType="component"
                  targetId="dashboard-management"
                  targetName="Dashboard Management"
                  variant="outline"
                  size="sm"
                  iconOnly
                />
              </div>
              <p className="text-muted-foreground text-lg">
                Create and manage dashboards for different business contexts
              </p>
            </div>
            <div className="flex items-end gap-4">
              <Button
                onClick={() => setIsCreateModalOpen(true)}
                className="bg-[#0074C7] hover:bg-[#0074C7]/90 text-white font-medium py-2 px-4 rounded-md transition-colors flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Create Dashboard
              </Button>
              <CurrentPeriod />
            </div>
          </div>
        </div>
      </div>

      {/* Dashboard Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-8">
        {/* Navigation Tabs with Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 sm:mb-8">
          <div className="flex w-full sm:w-auto space-x-1 bg-muted p-1 rounded-lg">
            <button
              onClick={() => setActiveTab("create")}
              className={cn(
                "px-6 py-2 rounded-md text-sm font-medium transition-colors",
                activeTab === "create"
                  ? "bg-background text-primary shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <Layers className="w-4 h-4" />
                <span className="truncate">Templates</span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab("saved")}
              className={cn(
                "flex-1 sm:flex-none px-3 sm:px-6 py-2 rounded-md text-sm font-medium transition-colors",
                activeTab === "saved"
                  ? "bg-background text-primary shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <BookOpen className="w-4 h-4" />
                <span className="truncate">My Dashboards</span>
                {savedDashboards.length > 0 && (
                  <Badge variant="secondary" className="ml-1">
                    {savedDashboards.length}
                  </Badge>
                )}
              </div>
            </button>
          </div>

          {/* Cascading Filter */}
          <div className="flex items-center gap-2">
            <CascadingFilter
              selectedType={filterType}
              selectedValue={filterValue}
              onTypeChange={setFilterType}
              onValueChange={setFilterValue}
              onClear={() => {
                setFilterType("");
                setFilterValue("");
              }}
            />
          </div>
        </div>

        {/* Conditional Content Based on Active Tab */}
        {activeTab === "create" && (
          <div className="space-y-8">
            {dashboardTemplates
              .filter(template => !filterType || template.id === filterType)
              .map((template) => (
                <div key={template.id}>
                  <TypeItemSelector
                    type={template.id as any}
                    templateIcon={template.icon}
                    templateName={template.name}
                    selectedValue={filterValue}
                  />
                </div>
              ))}
          </div>
        )}

        {activeTab === "saved" && (
          <div className="space-y-8">
            {savedDashboardsLoading ? (
              <div className="flex items-center justify-center py-12 sm:py-16">
                <div className="flex flex-col items-center gap-4">
                  <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                  <p className="text-muted-foreground text-sm sm:text-base">
                    Loading your saved dashboards...
                  </p>
                </div>
              </div>
            ) : savedDashboardsError ? (
              <div className="flex items-center justify-center py-12 sm:py-16">
                <div className="flex flex-col items-center gap-4 text-center">
                  <AlertCircle className="w-10 h-10 sm:w-12 sm:h-12 text-red-500" />
                  <div>
                    <h3 className="text-base sm:text-lg font-semibold text-foreground mb-2">
                      Error Loading Dashboards
                    </h3>
                    <p className="text-muted-foreground text-sm sm:text-base">
                      {savedDashboardsError}
                    </p>
                  </div>
                </div>
              </div>
            ) : Object.keys(dashboardsByCategory).length === 0 ? (
              <div className="text-center py-8 sm:py-12">
                <div className="inline-flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-muted mb-4">
                  <Layers className="w-5 h-5 sm:w-6 sm:h-6 text-muted-foreground" />
                </div>
                <h3 className="text-base sm:text-lg font-medium text-foreground mb-2">
                  No saved dashboards yet
                </h3>
                <p className="text-muted-foreground mb-4 text-sm sm:text-base">
                  Create and save your first dashboard to see it here
                </p>
                <Button
                  onClick={() => setActiveTab("create")}
                  className="text-sm"
                >
                  Create New Dashboard
                </Button>
              </div>
            ) : (
              Object.entries(dashboardsByCategory).map(([category, dashboards]) => (
                <div key={category}>
                  <h2 className="text-2xl font-bold text-foreground mb-4">
                    {category.charAt(0).toUpperCase() + category.slice(1)}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
                    {dashboards.map((dashboard) => (
                      <Card
                        key={dashboard.id}
                        className={`relative group cursor-pointer transition-all hover:shadow-lg hover:scale-[1.02] ${dashboardTemplates.find(dt => dt.id === dashboard.category)?.color || 'bg-card border-border'}`}
                      >
                        <FeedbackButton
                          feedbackType="component"
                          targetId={`saved-dashboard-${dashboard.id}`}
                          targetName={`${dashboard.board_name} Saved Dashboard`}
                          variant="ghost"
                          size="sm"
                          iconOnly
                          className="absolute top-2 right-2 z-10 h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors"
                        />
                        <CardHeader className="pb-4">
                          <div className="space-y-3">
                            <div className="flex items-start justify-between">
                              <div className="flex items-start gap-3 flex-1 min-w-0">
                                <div className={`p-2 rounded-lg ${dashboardTemplates.find(dt => dt.id === dashboard.category)?.color || 'bg-muted/50'} flex-shrink-0 mt-0.5`}>
                                  {dashboardTemplates.find(dt => dt.id === dashboard.category)?.icon || <Layers className="w-6 h-6 text-primary" />}
                                </div>
                                <CardTitle className="text-base sm:text-lg font-semibold text-foreground truncate">
                                  {dashboard.board_name}
                                </CardTitle>
                              </div>
                              <div className="flex items-center gap-1 sm:gap-2">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="opacity-0 group-hover:opacity-100 transition-opacity text-red-600 hover:text-red-700 bg-transparent hover:bg-transparent h-8 w-8 sm:h-9 sm:w-9"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteSavedDashboard(
                                      dashboard.id!,
                                      dashboard.board_name
                                    );
                                  }}
                                  title="Delete Dashboard"
                                >
                                  <Trash2 className="w-3 h-3 sm:w-4 sm:h-4" />
                                </Button>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Badge
                                variant="outline"
                                className="text-xs flex-1 justify-center"
                              >
                                {dashboard.category}
                              </Badge>
                              <Badge
                                variant="secondary"
                                className={`text-xs flex-1 justify-center ${dashboardTemplates.find(dt => dt.id === dashboard.category)?.color || 'bg-muted/50'}`}
                              >
                                {dashboard.elements?.length || 0} components
                              </Badge>
                            </div>
                          </div>
                        </CardHeader>

                        <CardContent
                          className="pt-0"
                          onClick={() => handleLoadSavedDashboard(dashboard)}
                        >
                          {dashboard.description ? (
                            <p className="text-muted-foreground text-sm mb-3 sm:mb-4 line-clamp-2">
                              {dashboard.description}
                            </p>
                          ) : (
                            <div className="mb-2"></div>
                          )}

                          <div className="space-y-3 sm:space-y-4">
                            {dashboard.tags && dashboard.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1 sm:gap-2">
                                {dashboard.tags.map((tag) => (
                                  <Badge
                                    key={tag}
                                    variant="secondary"
                                    className="text-xs"
                                  >
                                    {tag}
                                  </Badge>
                                ))}
                              </div>
                            )}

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
                                    dashboard.updated_at ||
                                      dashboard.created_at ||
                                      ""
                                  ).toLocaleDateString()}
                                </span>
                              </div>
                            </div>

                            <Button
                              className="w-full bg-white hover:bg-gray-50 border border-gray-300 text-black dark:text-white text-sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleLoadSavedDashboard(dashboard);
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
              ))
            )}
          </div>
        )}
      </div>

      {/* Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={confirmDialog.onConfirm}
        title={confirmDialog.title}
        description={confirmDialog.description}
        confirmText="Delete"
        cancelText="Cancel"
        variant="destructive"
        isLoading={confirmDialog.isLoading}
      />

      {/* Create Dashboard Modal */}
      <CreateDashboardModal
        isOpen={isCreateModalOpen}
        onClose={() => {
          setIsCreateModalOpen(false);
          setModalDuplicateId(undefined);
          setModalTypeFromUrl(undefined);
        }}
        duplicateId={modalDuplicateId}
        typeFromUrl={modalTypeFromUrl}
      />
    </div>
  );
}