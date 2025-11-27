'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useNotification } from '../context/NotificationContext';
import { useNotificationSystem } from '../hooks/useNotificationSystem';

export function NotificationTestPanel() {
  const { addNotification } = useNotification();
  const { 
    showNetSuiteError, 
    showDataFetchError, 
    showConnectionStatus, 
    showSyncStatus, 
    showSystemHealth,
    showGenericError 
  } = useNotificationSystem();

  const testNetSuiteErrors = () => {
    showNetSuiteError('NetSuite token refresh failed', 'test');
    setTimeout(() => showNetSuiteError('NetSuite authorization expired', 'test'), 1000);
    setTimeout(() => showNetSuiteError('NetSuite authentication required', 'test'), 2000);
  };

  const testDataFetchErrors = () => {
    showDataFetchError('Failed to fetch financial data', 'fetch financial data', 'test');
    setTimeout(() => showDataFetchError('Permission denied: insufficient access', 'access data', 'test'), 1000);
    setTimeout(() => showDataFetchError('Request timeout after 30 seconds', 'fetch data', 'test'), 2000);
  };

  const testConnectionStatus = () => {
    showConnectionStatus('connected', 'Test Company');
    setTimeout(() => showConnectionStatus('disconnected', 'Test Company'), 2000);
    setTimeout(() => showConnectionStatus('error', 'Test Company'), 4000);
  };

  const testSyncStatus = () => {
    showSyncStatus('started');
    setTimeout(() => showSyncStatus('progress', { current: 5, total: 12 }), 1000);
    setTimeout(() => showSyncStatus('completed', { count: '12 records' }), 3000);
  };

  const testSystemHealth = () => {
    showSystemHealth('healthy', 'All systems operational');
    setTimeout(() => showSystemHealth('warning', 'High memory usage detected'), 2000);
    setTimeout(() => showSystemHealth('critical', 'Database connection lost'), 4000);
  };

  const testGenericErrors = () => {
    showGenericError(new Error('Test error message'), 'Test Context', 'test');
    setTimeout(() => showGenericError('String error message', 'String Context', 'test'), 1000);
  };

  const testDirectNotifications = () => {
    addNotification('error', '🔴 Direct Error', 'This is a direct error notification', {
      label: 'Action',
      onClick: () => console.log('Action clicked')
    }, 'system', 'test');
    
    addNotification('warning', '🟡 Direct Warning', 'This is a direct warning notification', undefined, 'data', 'test');
    
    addNotification('info', '🔵 Direct Info', 'This is a direct info notification', undefined, 'netsuite', 'test');
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle>Notification System Test Panel</CardTitle>
        <CardDescription>
          Test various types of notifications and error handling
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <h3 className="font-semibold text-sm">NetSuite Errors</h3>
            <Button onClick={testNetSuiteErrors} variant="outline" size="sm" className="w-full">
              Test NetSuite Errors
            </Button>
          </div>
          
          <div className="space-y-2">
            <h3 className="font-semibold text-sm">Data Fetch Errors</h3>
            <Button onClick={testDataFetchErrors} variant="outline" size="sm" className="w-full">
              Test Data Fetch Errors
            </Button>
          </div>
          
          <div className="space-y-2">
            <h3 className="font-semibold text-sm">Connection Status</h3>
            <Button onClick={testConnectionStatus} variant="outline" size="sm" className="w-full">
              Test Connection Status
            </Button>
          </div>
          
          <div className="space-y-2">
            <h3 className="font-semibold text-sm">Sync Status</h3>
            <Button onClick={testSyncStatus} variant="outline" size="sm" className="w-full">
              Test Sync Status
            </Button>
          </div>
          
          <div className="space-y-2">
            <h3 className="font-semibold text-sm">System Health</h3>
            <Button onClick={testSystemHealth} variant="outline" size="sm" className="w-full">
              Test System Health
            </Button>
          </div>
          
          <div className="space-y-2">
            <h3 className="font-semibold text-sm">Generic Errors</h3>
            <Button onClick={testGenericErrors} variant="outline" size="sm" className="w-full">
              Test Generic Errors
            </Button>
          </div>
        </div>
        
        <div className="pt-4 border-t">
          <h3 className="font-semibold text-sm mb-2">Direct Notifications</h3>
          <Button onClick={testDirectNotifications} variant="default" size="sm">
            Test Direct Notifications
          </Button>
        </div>
        
        <div className="text-xs text-muted-foreground pt-4 border-t">
          <p>This panel helps test the notification system. Check the notification icon in the navbar to see the results.</p>
          <p>Notifications are categorized and can be filtered by type (NetSuite, Data, Auth, Network, System).</p>
        </div>
      </CardContent>
    </Card>
  );
}
