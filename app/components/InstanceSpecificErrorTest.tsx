'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useNotificationSystem } from '../hooks/useNotificationSystem';
import { useNetSuiteInstance } from '../context/NetSuiteInstanceContext';

export function InstanceSpecificErrorTest() {
  const { showNetSuiteError } = useNotificationSystem();
  const { selectedInstance, instances } = useNetSuiteInstance();

  const testInstanceSpecificErrors = () => {
    if (!selectedInstance) {
      alert('Please select a NetSuite instance first to test instance-specific errors.');
      return;
    }

    // Test different types of NetSuite errors with instance-specific messaging
    showNetSuiteError('NetSuite token refresh failed', 'test');
    
    setTimeout(() => {
      showNetSuiteError('NetSuite authorization expired', 'test');
    }, 2000);
    
    setTimeout(() => {
      showNetSuiteError('NetSuite authentication required', 'test');
    }, 4000);
  };

  const getCurrentInstanceInfo = () => {
    if (!selectedInstance) {
      return 'No instance selected';
    }
    return `${selectedInstance.netsuite_company} (${selectedInstance.netsuite_role})`;
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Instance-Specific Error Test</CardTitle>
        <CardDescription>
          Test NetSuite errors that are specific to the currently selected instance
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="p-4 bg-gray-50 rounded-lg">
          <h3 className="font-semibold text-sm mb-2">Current Instance:</h3>
          <p className="text-sm text-gray-700">{getCurrentInstanceInfo()}</p>
          {instances.length > 0 && (
            <p className="text-xs text-gray-500 mt-1">
              Available instances: {instances.length}
            </p>
          )}
        </div>
        
        <div className="space-y-2">
          <h3 className="font-semibold text-sm">Test Instance-Specific Errors</h3>
          <p className="text-xs text-gray-600">
            This will show NetSuite errors that include the current instance name in the error message.
            Only errors for the currently selected instance will be displayed.
          </p>
          <Button 
            onClick={testInstanceSpecificErrors} 
            variant="outline" 
            size="sm" 
            className="w-full"
            disabled={!selectedInstance}
          >
            Test Instance-Specific NetSuite Errors
          </Button>
        </div>
        
        <div className="text-xs text-gray-500 pt-4 border-t">
          <p><strong>Expected Behavior:</strong></p>
          <ul className="list-disc list-inside space-y-1 mt-2">
            <li>Error messages will include the instance name in <strong>bold</strong> (e.g., "Your <strong>Company ABC (Role XYZ)</strong> session has expired")</li>
            <li>Only errors for the currently selected instance will be shown</li>
            <li>If you switch instances, you'll only see errors for the new instance</li>
            <li>Clicking "Reconnect" will take you to the NetSuite authorization page</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}