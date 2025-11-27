import ClientAccountsExample from '@/app/components/ClientAccountsExample';
import React from 'react';
import { FeedbackButton } from "@/components/ui/feedback-button";





interface AccountsProps {
  data?: {
    items: any[];
    count: number;
    hasMore: boolean;
    links: any[];
  } | null;
  loading?: boolean;
  error?: string | null;
}

const Accounts = ({ data, loading, error }: AccountsProps) => {
  return (
    <div className="mx-auto max-w-7xl">
    <div className="mb-6">
      <div className="flex items-center gap-2">
        <h1 className="text-3xl font-medium text-foreground">Accounts</h1>
        <FeedbackButton 
          feedbackType="component"
          targetId="accounts-display-feature"
          targetName="Accounts display feature"
          variant="outline"
          size="sm"
          iconOnly
        />
      </div>
      <div className="mt-4 flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          <span>View </span>
          <span className="font-medium text-foreground">Active & Inactive</span>
          <span> showing </span>
          <span className="font-medium text-foreground">Summary</span>
          <span> accounts, compared with </span>
          <span className="font-medium text-foreground">Last month</span>
        </div>
        
        <div className="text-sm text-muted-foreground">
          <span>For the </span>
          <span className="font-medium text-foreground">Month</span>
          <span> of </span>
          <span className="font-medium text-foreground">Mar 2025</span>
        </div>
      </div>
    </div>
    <ClientAccountsExample initialData={data} initialLoading={loading} initialError={error} />
  </div>
  );
};

export default Accounts;
