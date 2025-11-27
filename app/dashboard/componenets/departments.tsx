import ClientDepartmentsExample from '@/app/components/ClientDepartmentsExample';
import React from 'react';
import { FeedbackButton } from "@/components/ui/feedback-button";

interface DepartmentsProps {
  data?: {
    items: any[];
    count: number;
    hasMore: boolean;
    links: any[];
  } | null;
  loading?: boolean;
  error?: string | null;
}

const Departments = ({ data, loading, error }: DepartmentsProps) => {
  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6">
        <div className="flex items-center gap-2">
          <h1 className="text-3xl font-medium text-foreground">Departments</h1>
          <FeedbackButton 
            feedbackType="component"
            targetId="departments-display-feature"
            targetName="Departments display feature"
            variant="outline"
            size="sm"
            iconOnly
          />
        </div>
        <div className="mt-4 flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            <span>View </span>
            <span className="font-medium text-foreground">Main & Sub Departments</span>
            <span> for </span>
            <span className="font-medium text-foreground">Company Structure</span>
          </div>
          
          <div className="text-sm text-muted-foreground">
            <span>Updated </span>
            <span className="font-medium text-foreground">Yesterday</span>
            <span> at </span>
            <span className="font-medium text-foreground">3:30 PM</span>
          </div>
        </div>
      </div>
      <ClientDepartmentsExample initialData={data} initialLoading={loading} initialError={error} />
    </div>
  );
};

export default Departments; 
