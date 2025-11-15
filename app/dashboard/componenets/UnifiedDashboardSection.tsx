import UnifiedDashboard from '@/app/components/UnifiedDashboard';
import React from 'react';
import { FeedbackButton } from "@/components/ui/feedback-button";

const   UnifiedDashboardSection = () => {
  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6">
        <div className="flex items-center gap-2">
          <h1 className="text-3xl font-medium text-foreground">Tables View</h1>
          <FeedbackButton 
            feedbackType="component"
            targetId="unified-dashboard-display-feature"
            targetName="tables view display feature"
            variant="outline"
            size="sm"
            iconOnly
          />
        </div>
        <div className="mt-4 flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            <span>View and manage </span>
            <span className="font-medium text-foreground">dimension tables</span>
            <span>: Accounts, Classes, Departments, Locations, and Subsidiaries</span>
          </div>
          <div className="text-sm text-muted-foreground">
            <span>Click on each section to </span> 
            <span className="font-medium text-foreground">expand or collapse</span>
          </div>
        </div>
      </div>
      <UnifiedDashboard />
    </div>
  );
};

export default UnifiedDashboardSection; 