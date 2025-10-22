import React, { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  Loader2,
  AlertCircle,
  FileText,
  FolderOpen,
  Layers,
  Clock,
  Calendar,
  Edit,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import { FeedbackButton } from "@/components/ui/feedback-button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { useDataFetch } from "@/app/hooks/useDataFetch";
import { useRouter } from "next/navigation";
import { SavedBoard } from "@/app/api/saved-boards/route";
import { createClient } from "@/utils/supabase/client";
import EnhancedCreateDashboardModal from "./EnhancedCreateDashboardModal";
import DashboardCardSkeleton from "./DashboardCardSkeleton";
import NoDataState from "./NoDataState";

interface TypeItemSelectorProps {
  type: "accounts" | "classes" | "departments" | "locations" | "subsidiaries";
  templateIcon: React.ReactNode;
  templateName: string;
  selectedValue?: string;
  preloadedDashboards?: SavedBoard[];
  isDashboardsLoading?: boolean;
  onDashboardDeleted?: (dashboardId: string) => void;
}

interface TableItem {
  id: string;
  name: string;
  fullname?: string;
  acctnumber?: string;
  accountsearchdisplaynamecopy?: string;
  parent?: string;
  parent_name?: string;
  isinactive?: boolean;
  issummary?: boolean;
}

const tableConfigs = {
  accounts: {
    title: "Select Account",
    query:
      "SELECT id, acctnumber, accountsearchdisplaynamecopy, issummary, isinactive FROM account",
    displayField: "accountsearchdisplaynamecopy",
  },
  classes: {
    title: "Select Class",
    query: "SELECT id, name, fullname, isinactive FROM classification",
    displayField: "name",
  },
  departments: {
    title: "Select Department",
    query: "SELECT id, name, fullname, isinactive FROM department",
    displayField: "name",
  },
  locations: {
    title: "Select Location",
    query: "SELECT id, name, fullname, isinactive FROM location",
    displayField: "name",
  },
  subsidiaries: {
    title: "Select Subsidiary",
    query: "SELECT id, name, isinactive FROM subsidiary",
    displayField: "name",
  },
};

export default function TypeItemSelector({
  type,
  templateIcon,
  templateName,
  selectedValue,
  preloadedDashboards = [],
  isDashboardsLoading = false,
  onDashboardDeleted,
}: TypeItemSelectorProps) {
  const [items, setItems] = useState<TableItem[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [isEnhancedModalOpen, setIsEnhancedModalOpen] = useState(false);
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
  const router = useRouter();

  const { selectedInstance } = useNetSuiteInstance();
  const config = tableConfigs[type];

  const { data, loading, error, fetchData } = useDataFetch<{
    items: TableItem[];
  }>({
    initialData: { items: [] },
    onSuccess: (data) => {
      if (data?.items) {
        const itemList = data.items
          .filter((item: TableItem) => !item.isinactive)
          .map((item: TableItem) => ({
            id: item.id,
            name:
              item[config.displayField as keyof TableItem] ||
              item.name ||
              "Unnamed",
            ...item,
          }));
        setItems(itemList);
      }
    },
    onError: (error) => {
      console.error(`Error fetching ${type}:`, error);
    },
  });

  const fetchItems = async () => {
    if (!selectedInstance?.netsuite_company) {
      return;
    }

    try {
      await fetchData({
        url: `https://${selectedInstance.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
        method: "POST",
        body: {
          q: config.query,
        },
        instanceId: selectedInstance.id,
      });
    } catch (err) {
      console.error(`Error fetching ${type}:`, err);
    }
  };

  // Fetch user and NetSuite items only
  useEffect(() => {
    const fetchUser = async () => {
      const supabase = createClient();
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData.session) {
        setUserId(sessionData.session.user.id);
      }
    };

    fetchUser();
    fetchItems();
  }, [type, selectedInstance]);

  const handleCreateDashboard = (item?: TableItem) => {
    setIsEnhancedModalOpen(true);
  };

  const handleLoadDashboard = (dashboard: SavedBoard) => {
    router.push(`/dashboard/board/${dashboard.id}`);
  };

  const handleDeleteDashboard = async (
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
            // Notify parent component to update the data
            onDashboardDeleted?.(dashboardId);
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

  // Filter dashboards based on selected value
  const filteredDashboards = selectedValue
    ? preloadedDashboards.filter(
        (dashboard) =>
          dashboard.board_config?.selectedValue === selectedValue ||
          dashboard.board_config?.selectedValueName === selectedValue
      )
    : preloadedDashboards;

  // Show skeleton while loading OR while data is not ready yet
  const isNetSuiteDataReady = !loading;
  const isDashboardDataReady = !isDashboardsLoading;
  const isAllDataReady = isNetSuiteDataReady && isDashboardDataReady;

  if (!isAllDataReady) {
    return (
      <div className="space-y-6">
        {/* Header Skeleton */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            {templateIcon}
            <h2 className="text-2xl font-bold text-foreground">
              {templateName}
            </h2>
          </div>
        </div>

        {/* Dashboard Cards Skeleton */}
        <DashboardCardSkeleton count={3} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="flex flex-col items-center gap-2 text-center">
          <AlertCircle className="w-8 h-8 text-red-500" />
          <div>
            <p className="font-medium text-foreground">Error loading {type}</p>
            <p className="text-sm text-muted-foreground">
              {typeof error === "string" ? error : "Failed to fetch data"}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchItems}
            className="mt-2"
          >
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  // Check if we have any dashboards to show
  const hasData = filteredDashboards.length > 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          {templateIcon}
          <h2 className="text-2xl font-bold text-foreground">{templateName}</h2>
        </div>
        {/* Show Add Account Type button on upper side only when there is data */}
        {hasData && (
          <Button
            onClick={() => setIsEnhancedModalOpen(true)}
            variant="outline"
            size="sm"
            className="font-medium transition-colors flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add {type.slice(0, -1)} type
          </Button>
        )}
      </div>

      {/* Conditional Content */}
      {hasData ? (
        /* Dashboard Cards */
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
          {/* Existing Dashboard Cards */}
          {filteredDashboards.map((dashboard) => (
            <Card
              key={dashboard.id}
              className="relative group cursor-pointer transition-all hover:shadow-lg hover:scale-105 bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800"
              onClick={() => handleLoadDashboard(dashboard)}
            >
              <FeedbackButton
                feedbackType="component"
                targetId={`dashboard-${dashboard.id}`}
                targetName={`${dashboard.board_name} Dashboard`}
                variant="ghost"
                size="sm"
                iconOnly
                className="absolute top-2 right-2 z-10 h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors"
              />
              <CardHeader className="pb-3 sm:pb-4">
                <div className="space-y-2 sm:space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 sm:gap-3">
                      <div className="p-2 bg-card rounded-lg shadow-sm">
                        <FileText className="w-5 h-5 sm:w-6 sm:h-6" />
                      </div>
                      <CardTitle className="text-base sm:text-lg font-semibold text-foreground truncate">
                        {dashboard.board_name}
                      </CardTitle>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="opacity-0 group-hover:opacity-100 transition-opacity text-red-600 hover:text-red-700 bg-transparent hover:bg-transparent h-8 w-8 sm:h-9 sm:w-9"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteDashboard(
                          dashboard.id!,
                          dashboard.board_name
                        );
                      }}
                      title="Delete Dashboard"
                    >
                      <Trash2 className="w-3 h-3 sm:w-4 sm:h-4" />
                    </Button>
                  </div>
                  <div className="flex gap-2">
                    <Badge
                      variant="outline"
                      className="text-xs flex-1 justify-center"
                    >
                      {dashboard.board_config?.selectedValueName || "Dashboard"}
                    </Badge>
                    <Badge
                      variant="secondary"
                      className="text-xs flex-1 justify-center bg-green-50 dark:bg-green-900/20"
                    >
                      {dashboard.elements?.length || 0} components
                    </Badge>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-6 pt-0">
                <p className="text-muted-foreground text-sm mb-3 sm:mb-4 line-clamp-2">
                  {dashboard.description ||
                    `Dashboard for ${
                      dashboard.board_config?.selectedValueName ||
                      type.slice(0, -1)
                    }`}
                </p>

                <div className="space-y-3 sm:space-y-4">
                  <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Layers className="w-3 h-3 sm:w-4 sm:h-4" />
                      <span>{dashboard.elements?.length || 0} components</span>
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
                    className="w-full bg-card hover:bg-accent border-border text-card-foreground hover:text-accent-foreground text-sm transition-colors"
                    variant="outline"
                  >
                    <FolderOpen className="w-4 h-4 mr-2" />
                    Open Dashboard
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        /* No Data State */
        <NoDataState
          accountType={templateName.replace(/s$/, "")} // Remove trailing 's' to make singular
          onAddAccountType={() => setIsEnhancedModalOpen(true)}
        />
      )}

      {/* Create Dashboard Modal */}
      <EnhancedCreateDashboardModal
        isOpen={isEnhancedModalOpen}
        onClose={() => setIsEnhancedModalOpen(false)}
        typeFromUrl={type}
      />

      {/* Confirmation Dialog */}
      <Dialog
        open={confirmDialog.isOpen}
        onOpenChange={() =>
          setConfirmDialog((prev) => ({ ...prev, isOpen: false }))
        }
      >
        <DialogContent className="sm:max-w-[425px] bg-background">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              {confirmDialog.title}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              {confirmDialog.description}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() =>
                setConfirmDialog((prev) => ({ ...prev, isOpen: false }))
              }
              disabled={confirmDialog.isLoading}
              className="bg-card"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDialog.onConfirm}
              disabled={confirmDialog.isLoading}
              className="bg-red-600 hover:bg-red-700"
            >
              {confirmDialog.isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-background border-t-transparent rounded-full animate-spin mr-2"></div>
                  Loading...
                </>
              ) : (
                "Delete"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
