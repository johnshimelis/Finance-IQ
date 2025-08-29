import ClientClassesExample from '@/app/components/ClientClassesExample';
import React from 'react';
import { FeedbackButton } from "@/components/ui/feedback-button";

const Classes = () => {
  return (

    <div className="mx-auto max-w-7xl">

      <div className="mb-6">
        <div className="flex items-center gap-2">
          <h1 className="text-3xl font-medium text-gray-800">Classes</h1>
          <FeedbackButton 
            feedbackType="component"
            targetId="classes-display-feature"
            targetName="Classes display feature"
            variant="outline"
            size="sm"
            iconOnly
          />
        </div>
        <div className="mt-4 flex items-center justify-between">
          <div className="text-sm text-gray-500">
            <span> View </span>
            <span className="font-medium text-gray-800">Main & Sub Classes</span>
            <span> for </span> 
            <span className="font-medium text-gray-800">Categorization</span>
          </div>

          <div className="text-sm text-gray-500">
            <span>Updated </span>
            <span className="font-medium text-gray-800">2 days ago</span>
            <span> at </span>
            <span className="font-medium text-gray-800">9:15 AM</span>
          </div>
        </div>
      </div>
      <ClientClassesExample />
    </div>
  );
};

export default Classes; 