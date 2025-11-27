import ClientLocationsExample from '@/app/components/ClientLocationsExample';
import React from 'react';
import { FeedbackButton } from "@/components/ui/feedback-button";

interface LocationsProps {
  data?: {
    items: any[];
    count: number;
    hasMore: boolean;
    links: any[];
  } | null;
  loading?: boolean;
  error?: string | null;
}

const Locations = ({ data, loading, error }: LocationsProps) => {
  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6">
        <div className="flex items-center gap-2">
          <h1 className="text-3xl font-medium text-foreground">Locations</h1>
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
          <div className="text-sm text-muted-foreground">
            <span>View </span>
            <span className="font-medium text-foreground">Main & Sub Locations</span>
            <span> for </span>
            <span className="font-medium text-foreground">All regions</span>
          </div>
          
          <div className="text-sm text-muted-foreground">
            <span>Updated </span>
            <span className="font-medium text-foreground">Today</span>
            <span> at </span>
            <span className="font-medium text-foreground">11:45 AM</span>
          </div>
        </div>
      </div>
      <ClientLocationsExample initialData={data} initialLoading={loading} initialError={error} />
    </div>
  );
};

export default Locations; 