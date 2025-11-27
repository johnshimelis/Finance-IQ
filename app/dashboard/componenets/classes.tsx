import ClientClassesExample from '@/app/components/ClientClassesExample';
import React from 'react';
import { FeedbackButton } from "@/components/ui/feedback-button";

interface ClassesProps {
  data?: {
    items: any[];
    count: number;
    hasMore: boolean;
    links: any[];
  } | null;
  loading?: boolean;
  error?: string | null;
}

const Classes = ({ data, loading, error }: ClassesProps) => {
  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6">
        <div className="flex items-center gap-2">
          <h1 className="text-3xl font-medium text-foreground">Classes</h1>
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
          <div className="text-sm text-muted-foreground">
            <span> View </span>
            <span className="font-medium text-foreground">Main & Sub Classes</span>
            <span> for </span> 
            <span className="font-medium text-foreground">Categorization</span>
          </div>

          <div className="text-sm text-muted-foreground">
            <span>Updated </span>
            <span className="font-medium text-foreground">2 days ago</span>
            <span> at </span>
            <span className="font-medium text-foreground">9:15 AM</span>
          </div>
        </div>
      </div>
      <ClientClassesExample initialData={data} initialLoading={loading} initialError={error} />
    </div>
  );
};

export default Classes; 