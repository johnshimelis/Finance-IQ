import UnifiedDashboard from '@/app/components/UnifiedDashboard';
import React from 'react';
import { FeedbackButton } from "@/components/ui/feedback-button";

const UnifiedDashboardSection = () => {
  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6">
        <div className="flex items-center gap-2">
          <h1 className="text-3xl font-medium text-gray-800">Unified Dashboard</h1>
          <FeedbackButton 
            feedbackType="component"
            targetId="unified-dashboard-display-feature"
            targetName="unified dashboard display feature"
            variant="outline"
            size="sm"
            iconOnly
          />
        </div>
        <div className="mt-4 flex items-center justify-between">
          <div className="text-sm text-gray-500">
            <span>View </span>
            <span className="font-medium text-gray-800">All Financial Categories</span>
            <span> in a </span>
            <span className="font-medium text-gray-800">Single Interface</span>
          </div>
          <div className="text-sm text-gray-500">
            <span>Click on each section to </span> 
            <span className="font-medium text-gray-800">expand or collapse</span>
          </div>
        </div>
      </div>
      <UnifiedDashboard />
    </div>
  );
};

export default UnifiedDashboardSection; 