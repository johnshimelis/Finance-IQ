'use client';

import { Button } from '@/components/ui/button';
import { useNotificationSystem } from '@/app/hooks/useNotificationSystem';

export function NotificationTest() {
  const { showError, showWarning, showSuccess, showInfo, showNetSuiteError, showSyncReminder } = useNotificationSystem();

  return (
    <div className="p-4 space-y-4">
      <h3 className="text-lg font-semibold">Test Notifications</h3>
      <div className="flex flex-wrap gap-2">
        <Button 
          onClick={() => showError('Test Error', 'This is a test error message', {
            label: 'Fix Issue',
            onClick: () => alert('Fix action clicked!')
          })}
          variant="destructive"
          size="sm"
        >
          Test Error with Action
        </Button>
        <Button 
          onClick={() => showWarning('Test Warning', 'This is a test warning message', {
            label: 'Learn More',
            onClick: () => alert('Learn more clicked!')
          })}
          variant="outline"
          size="sm"
        >
          Test Warning with Action
        </Button>
        <Button 
          onClick={() => showSuccess('Test Success', 'This is a test success message')}
          variant="default"
          size="sm"
        >
          Test Success
        </Button>
        <Button 
          onClick={() => showInfo('Test Info', 'This is a test info message', {
            label: 'View Details',
            onClick: () => alert('View details clicked!')
          })}
          variant="secondary"
          size="sm"
        >
          Test Info with Action
        </Button>
        <Button 
          onClick={() => showNetSuiteError('NetSuite authentication required')}
          variant="outline"
          size="sm"
        >
          Test NetSuite Error
        </Button>
        <Button 
          onClick={() => showNetSuiteError('NetSuite token refresh failed')}
          variant="outline"
          size="sm"
        >
          Test NetSuite Token Error
        </Button>
        <Button 
          onClick={() => showNetSuiteError('No data found')}
          variant="outline"
          size="sm"
        >
          Test No Data Error
        </Button>
        <Button 
          onClick={showSyncReminder}
          variant="outline"
          size="sm"
        >
          Test Sync Reminder
        </Button>
      </div>
    </div>
  );
}
