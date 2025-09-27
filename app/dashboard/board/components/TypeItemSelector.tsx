import React, { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Loader2, AlertCircle, FileText, FolderOpen, Layers, Clock, Calendar, Edit, Trash2 } from "lucide-react";
import { FeedbackButton } from "@/components/ui/feedback-button";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { useDataFetch } from "@/app/hooks/useDataFetch";
import { useRouter } from "next/navigation";
import { SavedBoard } from "@/app/api/saved-boards/route";
import { createClient } from "@/utils/supabase/client";

interface TypeItemSelectorProps {
  type: "accounts" | "classes" | "departments" | "locations" | "subsidiaries";
  templateIcon: React.ReactNode;
  templateName: string;
  selectedValue?: string;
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
    query: "SELECT id, acctnumber, accountsearchdisplaynamecopy, issummary, isinactive FROM account",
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

export default function TypeItemSelector({ type, templateIcon, templateName, selectedValue }: TypeItemSelectorProps) {
  const [items, setItems] = useState<TableItem[]>([]);
  const [savedDashboards, setSavedDashboards] = useState<SavedBoard[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const router = useRouter();

  const { selectedInstance } = useNetSuiteInstance();
  const config = tableConfigs[type];

  const { data, loading, error, fetchData } = useDataFetch<{ items: TableItem[] }>({
    initialData: { items: [] },
    onSuccess: (data) => {
      if (data?.items) {
        const itemList = data.items
          .filter((item: TableItem) => !item.isinactive)
          .map((item: TableItem) => ({
            id: item.id,
            name: item[config.displayField as keyof TableItem] || item.name || "Unnamed",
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

  // Fetch user and dashboards
  useEffect(() => {
    const fetchUserAndDashboards = async () => {
      const supabase = createClient();
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData.session) {
        const currentUserId = sessionData.session.user.id;
        setUserId(currentUserId);

        // Fetch saved dashboards for this type
        try {
          const response = await fetch(`/api/saved-boards?userId=${currentUserId}`);
          const data = await response.json();
          console.log(`Fetched dashboards for ${type}:`, data);
          if (data.success) {
            // Filter dashboards by category on client side
            const typeDashboards = (data.data || []).filter((dashboard: SavedBoard) => {
              console.log(`Dashboard ${dashboard.board_name}: category="${dashboard.category}", type="${type}"`);
              return dashboard.category === type;
            });
            console.log(`Filtered dashboards for ${type}:`, typeDashboards);
            setSavedDashboards(typeDashboards);
          }
        } catch (error) {
          console.error("Error fetching saved dashboards:", error);
        }
      }
    };

    fetchUserAndDashboards();
    fetchItems();
  }, [type, selectedInstance]);

  const handleCreateDashboard = (item?: TableItem) => {
    if (item) {
      router.push(
        `/dashboard/board/new?type=${type}&selectedValueId=${item.id}&selectedValueName=${item.name}`
      );
    } else {
      router.push(`/dashboard/board/new?type=${type}`);
    }
  };

  const handleLoadDashboard = (dashboard: SavedBoard) => {
    router.push(`/dashboard/board/${dashboard.id}`);
  };

  // Filter dashboards based on selected value
  const filteredDashboards = selectedValue
    ? savedDashboards.filter(dashboard =>
        dashboard.board_config?.selectedValue === selectedValue ||
        dashboard.board_config?.selectedValueName === selectedValue
      )
    : savedDashboards;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="flex items-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-[#0074C7]" />
          <span className="text-muted-foreground">Loading {type}...</span>
        </div>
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
          <Button variant="outline" size="sm" onClick={fetchItems} className="mt-2">
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        {templateIcon}
        <h2 className="text-2xl font-bold text-foreground">
          {templateName}
        </h2>
      </div>

      {/* Dashboard Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
        {/* Generic Create Dashboard Card */}
        <Card
          className="relative cursor-pointer transition-all hover:shadow-lg hover:scale-105 bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800"
          onClick={() => handleCreateDashboard()}
        >
          <FeedbackButton
            feedbackType="component"
            targetId={`create-${type}-dashboard`}
            targetName={`Create ${templateName} Dashboard`}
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
                    Create Dashboard
                  </CardTitle>
                </div>
              </div>
              <div className="flex gap-2">
                <Badge
                  variant="outline"
                  className="text-xs flex-1 justify-center"
                >
                  Custom Setup
                </Badge>
                <Badge
                  variant="secondary"
                  className="text-xs flex-1 justify-center bg-blue-50 dark:bg-blue-900/20"
                >
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </Badge>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-6 pt-0">
            <p className="text-muted-foreground text-sm mb-3 sm:mb-4 line-clamp-2">
              Create a dashboard focused on a specific {type.slice(0, -1)}.
            </p>

            <div className="space-y-3 sm:space-y-4">
              <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Layers className="w-3 h-3 sm:w-4 sm:h-4" />
                  <span>5 types available</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3 sm:w-4 sm:h-4" />
                  <span>~3 min setup</span>
                </div>
              </div>

              <Button
                className="w-full bg-card hover:bg-accent border-border text-card-foreground hover:text-accent-foreground text-sm transition-colors"
                variant="outline"
              >
                <FolderOpen className="w-4 h-4 mr-2" />
                Create Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Existing Dashboard Cards */}
        {filteredDashboards.map((dashboard) => (
          <Card
            key={dashboard.id}
            className="relative cursor-pointer transition-all hover:shadow-lg hover:scale-105 bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800"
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
                {dashboard.description || `Dashboard for ${dashboard.board_config?.selectedValueName || type.slice(0, -1)}`}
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
                      {new Date(dashboard.updated_at || dashboard.created_at || "").toLocaleDateString()}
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
    </div>
  );
}
