import ClientLocationsExample from '@/app/components/ClientLocationsExample';
import React from 'react';
import { FeedbackButton } from "@/components/ui/feedback-button";

const Locations = () => {
  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6">
        <div className="flex items-center gap-2">
          <h1 className="text-3xl font-medium text-gray-800">Locations</h1>
          <FeedbackButton 
            feedbackType="component"
            targetId="locations-display-feature"
            targetName="Locations display feature"
            variant="outline"
            size="sm"
            iconOnly
          />
        </div>
        <div className="mt-4 flex items-center justify-between">
          <div className="text-sm text-gray-500">
            <span>View </span>
            <span className="font-medium text-gray-800">Main & Sub Locations</span>
            <span> for </span>
            <span className="font-medium text-gray-800">All regions</span>
          </div>
          
          <div className="text-sm text-gray-500">
            <span>Updated </span>
            <span className="font-medium text-gray-800">Today</span>
            <span> at </span>
            <span className="font-medium text-gray-800">11:45 AM</span>
          </div>
        </div>
      </div>
      <ClientLocationsExample />
    </div>
  );
};

export default Locations; 