import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  FileText,
  Building,
  BookOpen,
  Plus,
  Layers,
  MapPin,
  Briefcase,
  CreditCard,
  Trash2,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { FeedbackButton } from "@/components/ui/feedback-button";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import TypeItemSelector from "./TypeItemSelector";
import SharedDashboardsView from "./SharedDashboardsView";
import CascadingFilter from "./CascadingFilter";
import CurrentPeriod from "./CurrentPeriod";
import CreateDashboardModal from "./CreateDashboardModal";
import EnhancedCreateDashboardModal from "./EnhancedCreateDashboardModal";
import DashboardCardSkeleton from "./DashboardCardSkeleton";
import { dashboardTemplates } from "../../shared/dashboardTemplates";

// Import SavedBoard type from existing API
import { SavedBoard } from "@/app/api/saved-boards/route";

// Helper function to convert plural to singular
const getSingularForm = (plural: string): string => {
  if (plural.endsWith("ies")) {
    return plural.slice(0, -3) + "y"; // Companies → Company
  }
  if (
    plural.endsWith("es") &&
    !plural.endsWith("ses") &&
    !plural.endsWith("ches")
  ) {
    return plural.slice(0, -2); // Boxes → Box, Classes → Class
  }
  if (
    plural.endsWith("ses") ||
    plural.endsWith("ches") ||
    plural.endsWith("shes") ||
    plural.endsWith("xes")
  ) {
    return plural.slice(0, -2); // Addresses → Address, Branches → Branch
  }
  if (plural.endsWith("s")) {
    return plural.slice(0, -1); // Accounts → Account
  }
  return plural; // No change if no common plural pattern
};

export default function DashboardManagementView() {
  const router = useRouter();
  const { selectedInstance } = useNetSuiteInstance();
  const [userId, setUserId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"create" | "saved" | "shared">(
    "create"
  );

  // Filter state
  const [filterType, setFilterType] = useState<string>("");
  const [filterValue, setFilterValue] = useState<string>("");

  // Modal state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEnhancedModalOpen, setIsEnhancedModalOpen] = useState(false);
  const [modalDuplicateId, setModalDuplicateId] = useState<string>();
  const [modalTypeFromUrl, setModalTypeFromUrl] = useState<string>();

  // Centralized dashboard data
  const [allDashboards, setAllDashboards] = useState<SavedBoard[]>([]);
  const [isDashboardsLoading, setIsDashboardsLoading] = useState(true);

  // Separate shared dashboards from owned dashboards
  const ownedDashboards = allDashboards.filter(
    (dashboard) => !dashboard.is_shared
  );
  const sharedDashboards = allDashboards.filter(
    (dashboard) => dashboard.is_shared
  );

  useEffect(() => {
    const fetchUserAndDashboards = async () => {
      const supabase = createClient();
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        const currentUserId = data.session.user.id;
        setUserId(currentUserId);

        // Fetch dashboards for current instance
        try {
          setIsDashboardsLoading(true);
          const instanceId = selectedInstance?.id;
          const response = await fetch(
            `/api/saved-boards?userId=${currentUserId}${
              instanceId ? `&instanceId=${instanceId}` : ""
            }`
          );
          const dashboardData = await response.json();

          if (dashboardData.success) {
            setAllDashboards(dashboardData.data || []);
          }
        } catch (error) {
          console.error("Error fetching dashboards:", error);
        } finally {
          setIsDashboardsLoading(false);
        }
      }
    };
    fetchUserAndDashboards();
  }, [selectedInstance?.id]);

  // Handle creating new dashboard
  const handleCreateDashboard = (type: string) => {
    setModalTypeFromUrl(type);
    setModalDuplicateId(undefined);
    setIsEnhancedModalOpen(true);
  };

  // Handle creating dashboard from template
  const handleCreateFromTemplate = async (type: string, template: any) => {
    // Navigate directly to template URL using the new pattern
    router.push(`/dashboard/board/template-${template.id}`);
  };

  // Handle dashboard deletion
  const handleDashboardDeleted = (dashboardId: string) => {
    setAllDashboards((prev) => prev.filter((d) => d.id !== dashboardId));
  };

  return (
    <div className="min-h-screen bg-muted">
      {/* Header */}
      <div className="bg-background border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex justify-between items-end">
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
                onClick={() => setIsEnhancedModalOpen(true)}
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
                <FileText className="w-4 h-4" />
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
              </div>
            </button>
            <button
              onClick={() => setActiveTab("shared")}
              className={cn(
                "flex-1 sm:flex-none px-3 sm:px-6 py-2 rounded-md text-sm font-medium transition-colors",
                activeTab === "shared"
                  ? "bg-background text-primary shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <Users className="w-4 h-4" />
                <span className="truncate">Shared With Me</span>
                {sharedDashboards.length > 0 && (
                  <Badge variant="secondary" className="ml-1 text-xs">
                    {sharedDashboards.length}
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
              .filter((template) => !filterType || template.id === filterType)
              .map((templateType) => (
                <div key={templateType.id}>
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      {templateType.icon === "CreditCard" && (
                        <CreditCard className="w-6 h-6" />
                      )}
                      {templateType.icon === "Layers" && (
                        <Layers className="w-6 h-6" />
                      )}
                      {templateType.icon === "Briefcase" && (
                        <Briefcase className="w-6 h-6" />
                      )}
                      {templateType.icon === "MapPin" && (
                        <MapPin className="w-6 h-6" />
                      )}
                      {templateType.icon === "Building" && (
                        <Building className="w-6 h-6" />
                      )}
                      <h2 className="text-2xl font-bold text-foreground">
                        {templateType.name} Templates
                      </h2>
                    </div>
                    <Button
                      onClick={() => handleCreateDashboard(templateType.id)}
                      variant="outline"
                      size="sm"
                      className="font-medium transition-colors flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      Add {getSingularForm(templateType.name)} Dashboard
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
                    {templateType.templates.map((template) => (
                      <Card
                        key={template.id}
                        className={`relative group cursor-pointer transition-all hover:shadow-lg hover:scale-[1.02] ${templateType.color}`}
                        onClick={() =>
                          handleCreateFromTemplate(templateType.id, template)
                        }
                      >
                        <FeedbackButton
                          feedbackType="component"
                          targetId={`template-${template.id}`}
                          targetName={`${template.name} Template`}
                          variant="ghost"
                          size="sm"
                          iconOnly
                          className="absolute top-2 right-2 z-10 h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors"
                        />
                        <CardHeader className="pb-4">
                          <div className="space-y-3">
                            <div className="flex items-start justify-between">
                              <div className="flex items-start gap-3 flex-1 min-w-0">
                                <div
                                  className={`p-2 rounded-lg ${templateType.color} flex-shrink-0 mt-0.5`}
                                >
                                  {templateType.icon === "CreditCard" && (
                                    <CreditCard className="w-6 h-6" />
                                  )}
                                  {templateType.icon === "Layers" && (
                                    <Layers className="w-6 h-6" />
                                  )}
                                  {templateType.icon === "Briefcase" && (
                                    <Briefcase className="w-6 h-6" />
                                  )}
                                  {templateType.icon === "MapPin" && (
                                    <MapPin className="w-6 h-6" />
                                  )}
                                  {templateType.icon === "Building" && (
                                    <Building className="w-6 h-6" />
                                  )}
                                </div>
                                <CardTitle className="text-base sm:text-lg font-semibold text-foreground truncate">
                                  {template.name}
                                </CardTitle>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Badge
                                variant="outline"
                                className="text-xs flex-1 justify-center"
                              >
                                {templateType.name}
                              </Badge>
                              <Badge
                                variant="secondary"
                                className={`text-xs flex-1 justify-center ${templateType.color}`}
                              >
                                {template.components.length} components
                              </Badge>
                            </div>
                          </div>
                        </CardHeader>

                        <CardContent className="pt-0">
                          <p className="text-muted-foreground text-sm mb-3 sm:mb-4 line-clamp-2">
                            {template.description}
                          </p>

                          <div className="space-y-3 sm:space-y-4">
                            <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <Layers className="w-3 h-3 sm:w-4 sm:h-4" />
                                <span>
                                  {template.components.length} components
                                </span>
                              </div>
                            </div>

                            <Button
                              className="w-full bg-white hover:bg-gray-50 border border-gray-300 text-black dark:text-white text-sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCreateFromTemplate(
                                  templateType.id,
                                  template
                                );
                              }}
                            >
                              <Plus className="w-4 h-4 mr-2" />
                              Use Template
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        )}

        {activeTab === "saved" && (
          <div className="space-y-8">
            {dashboardTemplates
              .filter((template) => !filterType || template.id === filterType)
              .map((template) => (
                <div key={template.id}>
                  <TypeItemSelector
                    type={template.id as any}
                    templateIcon={
                      template.icon === "CreditCard" ? (
                        <CreditCard className="w-6 h-6" />
                      ) : template.icon === "Layers" ? (
                        <Layers className="w-6 h-6" />
                      ) : template.icon === "Briefcase" ? (
                        <Briefcase className="w-6 h-6" />
                      ) : template.icon === "MapPin" ? (
                        <MapPin className="w-6 h-6" />
                      ) : template.icon === "Building" ? (
                        <Building className="w-6 h-6" />
                      ) : null
                    }
                    templateName={template.name}
                    selectedValue={filterValue}
                    preloadedDashboards={ownedDashboards.filter(
                      (d) => d.category === template.id
                    )}
                    isDashboardsLoading={isDashboardsLoading}
                    onDashboardDeleted={handleDashboardDeleted}
                  />
                </div>
              ))}
          </div>
        )}

        {activeTab === "shared" && (
          <SharedDashboardsView
            sharedDashboards={sharedDashboards}
            isDashboardsLoading={isDashboardsLoading}
          />
        )}
      </div>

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

      {/* Enhanced Create Dashboard Modal */}
      <EnhancedCreateDashboardModal
        isOpen={isEnhancedModalOpen}
        onClose={() => {
          setIsEnhancedModalOpen(false);
          setModalDuplicateId(undefined);
          setModalTypeFromUrl(undefined);
        }}
        duplicateId={modalDuplicateId}
        typeFromUrl={modalTypeFromUrl}
      />
    </div>
  );
}
