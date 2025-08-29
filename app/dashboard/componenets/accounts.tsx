import ClientAccountsExample from '@/app/components/ClientAccountsExample';
import React from 'react';
import { FeedbackButton } from "@/components/ui/feedback-button";


const Accounts = () => {
  return (
    <div className="mx-auto max-w-7xl">
    <div className="mb-6">
      <div className="flex items-center gap-2">
        <h1 className="text-3xl font-medium text-gray-800">Accounts</h1>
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
        <div className="text-sm text-gray-500">
          <span>View </span>
          <span className="font-medium text-gray-800">Active & Inactive</span>
          <span> showing </span>
          <span className="font-medium text-gray-800">Summary</span>
          <span> accounts, compared with </span>
          <span className="font-medium text-gray-800">Last month</span>
        </div>
        
        <div className="text-sm text-gray-500">
          <span>For the </span>
          <span className="font-medium text-gray-800">Month</span>
          <span> of </span>
          <span className="font-medium text-gray-800">Mar 2025</span>
        </div>
      </div>
    </div>
    <ClientAccountsExample />
  </div>
  );
};

export default Accounts;
