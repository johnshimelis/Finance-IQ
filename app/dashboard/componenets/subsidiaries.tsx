import ClientSubsidiariesExample from '@/app/components/ClientSubsidiariesExample';
import React from 'react';
import { FeedbackButton } from "@/components/ui/feedback-button";

interface SubsidiariesProps {
  data?: {
    items: any[];
    count: number;
    hasMore: boolean;
    links: any[];
  } | null;
  loading?: boolean;
  error?: string | null;
}

const Subsidiaries = ({ data, loading, error }: SubsidiariesProps) => {
  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6">
        <div className="flex items-center gap-2">
          <h1 className="text-3xl font-medium text-foreground">Subsidiaries</h1>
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
          <div className="text-sm text-muted-foreground">
            <span>View </span>
            <span className="font-medium text-foreground">Active & Elimination</span>
            <span> subsidiaries, comparing with </span>
            <span className="font-medium text-foreground">Last quarter</span>
          </div>
          <div className="text-sm text-muted-foreground">
            <span>For the </span>
            <span className="font-medium text-foreground">Month</span>
            <span> of </span>
            <span className="font-medium text-foreground">Mar 2025</span>
          </div>
        </div>
      </div>
      <ClientSubsidiariesExample initialData={data} initialLoading={loading} initialError={error} />
    </div>
  );
};

export default Subsidiaries; 