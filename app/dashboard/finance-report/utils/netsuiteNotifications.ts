import { useNotification } from '@/app/context/NotificationContext';

/**
 * Shows user-friendly notifications for NetSuite-related errors
 * @param error - The error message from the API
 * @param instanceName - Optional NetSuite instance name (company and role)
 * @param instanceId - Optional NetSuite instance ID
 */
export function showNetSuiteErrorNotification(error: string, instanceName?: string, instanceId?: string) {
  // Get the notification context
  let addNotification: any;
  
  try {
    // Try to get the notification context if available
    const { addNotification: addNotif } = useNotification();
    addNotification = addNotif;
  } catch {
    // If context is not available, fall back to console logging
    console.warn('Notification context not available, logging error:', error);
    return;
  }

  // Show user-friendly notification for NetSuite token refresh errors
  if (error.includes('NetSuite token refresh failed')) {
    const displayName = instanceName || 'NetSuite';
    addNotification('error', '🔐 NetSuite Connection Issue', `Your ${displayName} session has expired. Please reconnect your NetSuite account to continue.`, {
      label: 'Reconnect',
      onClick: () => {
        window.location.href = '/dashboard/settings?tab=netsuite';
      }
    }, 'netsuite', 'netsuite', instanceId);
  } else if (error.includes('NetSuite authorization expired')) {
    const displayName = instanceName || 'NetSuite';
    addNotification('error', '⚠️ NetSuite Authorization Expired', `Your ${displayName} authorization has expired. Please re-authenticate to access your data.`, {
      label: 'Reconnect',
      onClick: () => {
        window.location.href = '/dashboard/settings?tab=netsuite';
      }
    }, 'netsuite', 'netsuite', instanceId);
  } else if (error.includes('NetSuite authentication required')) {
    const displayName = instanceName || 'NetSuite';
    addNotification('warning', '🔗 NetSuite Not Connected', `Please connect your ${displayName} account to access financial data.`, {
      label: 'Connect NetSuite',
      onClick: () => {
        window.location.href = '/dashboard/settings?tab=netsuite';
      }
    }, 'netsuite', 'netsuite', instanceId);
  } else if (error.includes('User authentication required')) {
    addNotification('error', '🔒 Authentication Required', 'Please log in to access your financial data.', {
      label: 'Login',
      onClick: () => {
        window.location.href = '/log-in';
      }
    });
  } else if (error.includes('No data found') || error.includes('No financial data')) {
    addNotification('warning', '📊 No Data Available', 'No financial data found for the selected period. Please sync your data from NetSuite.', {
      label: 'Sync Data',
      onClick: () => {
        window.location.href = '/dashboard/settings?tab=source';
      }
    });
  } else {
    // Generic error notification for other issues
    addNotification('error', '❌ Data Fetch Error', 'Failed to load data. Please try again or check your connection.');
  }
}

/**
 * Shows a success notification for NetSuite operations
 * @param message - Custom success message
 */
export function showNetSuiteSuccessNotification(message: string = 'Operation completed successfully') {
  try {
    const { addNotification } = useNotification();
    addNotification('success', '✅ Success', message);
  } catch {
    console.log('Success:', message);
  }
}

/**
 * Shows a warning notification for NetSuite operations
 * @param message - Warning message
 * @param duration - Duration in milliseconds (default: 5000)
 */
export function showNetSuiteWarningNotification(message: string, duration: number = 5000) {
  try {
    const { addNotification } = useNotification();
    addNotification('warning', '⚠️ Warning', message);
  } catch {
    console.warn('Warning:', message);
  }
} 