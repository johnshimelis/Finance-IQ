import ClientSubsidiariesExample from '@/app/components/ClientSubsidiariesExample';
import React from 'react';
import { FeedbackButton } from "@/components/ui/feedback-button";

const Subsidiaries = () => {
  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6">
        <div className="flex items-center gap-2">
          <h1 className="text-3xl font-medium text-gray-800">Subsidiaries</h1>
          <FeedbackButton 
            feedbackType="component"
            targetId="subsidiaries-display-feature"
            targetName="Subsidiaries display feature"
            variant="outline"
            size="sm"
            iconOnly
          />
        </div>
        <div className="mt-4 flex items-center justify-between">
          <div className="text-sm text-gray-500">
            <span>View </span>
            <span className="font-medium text-gray-800">Active & Elimination</span>
            <span> subsidiaries, comparing with </span>
            <span className="font-medium text-gray-800">Last quarter</span>
          </div>
          <div className="text-sm text-gray-500">
            <span>For the </span>
            <span className="font-medium text-gray-800">Month</span>
            <span> of </span>
            <span className="font-medium text-gray-800">Mar 2025</span>
          </div>
        </div>
      </div>
      <ClientSubsidiariesExample />
    </div>
  );
};

export default Subsidiaries; 