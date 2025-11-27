# Enhanced Notification System

## Overview

The enhanced notification system in FinanceIQ automatically captures and displays all errors, warnings, and data fetching issues in a centralized notification icon. This system provides comprehensive error monitoring, categorization, and user-friendly error resolution.

## Features

### 🎯 **Automatic Error Capture**
- **Global Error Monitoring**: Captures all JavaScript errors, unhandled promise rejections, and network failures
- **Console Monitoring**: Intercepts console.error and console.warn calls for relevant errors
- **Network Monitoring**: Monitors fetch, XMLHttpRequest, and API call failures
- **NetSuite Integration**: Specifically monitors NetSuite connection and API issues

### 🏷️ **Smart Categorization**
- **NetSuite Errors**: Connection issues, authentication failures, token expiration
- **Data Fetch Errors**: API failures, permission issues, timeouts, rate limiting
- **Authentication Errors**: Login failures, token issues, access denied
- **Network Errors**: Connection failures, offline status, request timeouts
- **System Errors**: General application errors, unhandled exceptions

### 🔧 **Actionable Notifications**
- **Reconnect Actions**: Direct links to NetSuite settings for connection issues
- **Retry Actions**: Quick retry options for failed operations
- **Navigation Actions**: Direct links to relevant settings pages
- **Context Information**: Detailed error context and troubleshooting steps

## Components

### 1. NotificationIcon (`app/components/NotificationIcon.tsx`)
- **Enhanced Display**: Shows categorized notifications with icons and badges
- **Filtering**: Filter notifications by category (NetSuite, Data, Auth, Network, System)
- **Action Buttons**: Clickable actions for error resolution
- **Unread Count**: Badge showing number of unread notifications

### 2. NotificationContext (`app/context/NotificationContext.tsx`)
- **Global State**: Manages all notifications across the application
- **Auto-categorization**: Automatically categorizes notifications based on content
- **Global Access**: Exposes notification system globally for error handlers
- **Persistence**: Maintains notification history during session

### 3. GlobalErrorMonitor (`app/components/GlobalErrorMonitor.tsx`)
- **Proactive Monitoring**: Intercepts and monitors all types of errors
- **Console Interception**: Captures console.error and console.warn calls
- **Network Monitoring**: Monitors fetch and XHR requests for failures
- **Promise Monitoring**: Catches unhandled promise rejections
- **Global Error Handling**: Catches window-level errors

### 4. useNotificationSystem (`app/hooks/useNotificationSystem.ts`)
- **Specialized Error Handling**: NetSuite, data fetch, connection status
- **Context-aware Notifications**: Provides relevant actions based on error type
- **Source Tracking**: Tracks where errors originate from
- **User Guidance**: Provides helpful messages and resolution steps

## Error Categories

### 🔗 **NetSuite Errors**
- Token refresh failures
- Authorization expiration
- Authentication requirements
- Connection issues
- API failures

### 📊 **Data Fetch Errors**
- Permission denied
- Request timeouts
- Rate limiting
- API endpoint failures
- Data not found

### 🔒 **Authentication Errors**
- User not logged in
- Token expiration
- Access denied
- Insufficient permissions

### 🌐 **Network Errors**
- Connection failures
- Offline status
- Request timeouts
- HTTP error responses

### ⚙️ **System Errors**
- Unhandled exceptions
- Background sync failures
- System health issues
- General application errors

## Usage Examples

### Basic Error Notification
```typescript
import { useNotificationSystem } from '@/app/hooks/useNotificationSystem';

const { showError } = useNotificationSystem();

// Show a simple error
showError('Operation Failed', 'Failed to save data');
```

### NetSuite Error with Action
```typescript
const { showNetSuiteError } = useNotificationSystem();

// Show NetSuite error with reconnect action
showNetSuiteError('NetSuite token refresh failed', 'data-sync');
```

### Data Fetch Error with Context
```typescript
const { showDataFetchError } = useNotificationSystem();

// Show data fetch error with retry action
showDataFetchError('Failed to fetch financial data', 'fetch financial data', 'forecast');
```

### Connection Status
```typescript
const { showConnectionStatus } = useNotificationSystem();

// Show connection status
showConnectionStatus('connected', 'Company Name');
showConnectionStatus('disconnected', 'Company Name');
```

## Integration Points

### Data Fetching Hooks
- `useDataFetch`: Automatically shows errors for NetSuite and data fetch issues
- `useDataFetchOAuth2`: Enhanced error handling for OAuth2 operations
- `useDataFetchHybrid`: Comprehensive error monitoring for hybrid operations

### Global Error Handling
- **ErrorBoundary**: Catches React component errors
- **GlobalErrorHandler**: Sets up global error handlers
- **GlobalErrorMonitor**: Proactively monitors all error sources

### API Routes
- All API routes automatically send errors to the notification system
- NetSuite API failures are categorized and displayed appropriately
- Permission and authentication errors show relevant actions

## Testing

### Test Panel
Access the notification test panel at `/dashboard/debug` to test various error scenarios:

1. **NetSuite Errors**: Test connection, authentication, and API failures
2. **Data Fetch Errors**: Test permission, timeout, and rate limiting
3. **Connection Status**: Test connection state changes
4. **Sync Status**: Test background sync operations
5. **System Health**: Test system status notifications

### Manual Testing
```typescript
// Test console errors
console.error('Test NetSuite connection error');

// Test fetch failures
fetch('/api/nonexistent').catch(console.error);

// Test promise rejections
Promise.reject(new Error('Test promise rejection'));
```

## Configuration

### Notification Limits
- **Maximum Notifications**: 50 notifications stored in memory
- **Spam Prevention**: 5-second cooldown between similar errors
- **Auto-cleanup**: Old notifications are automatically removed

### Error Filtering
- **Relevant Errors**: Only NetSuite, data, and system errors are captured
- **Console Filtering**: Filters console messages for relevant content
- **Network Filtering**: Only monitors NetSuite and API endpoints

### Action Configuration
- **Default Actions**: Retry, reconnect, settings navigation
- **Custom Actions**: Configurable action buttons for specific errors
- **Context-aware**: Actions change based on error type and context

## Best Practices

### Error Handling
1. **Always categorize errors** when calling notification functions
2. **Provide actionable messages** with clear resolution steps
3. **Use appropriate error types** (error, warning, info)
4. **Include source information** for better debugging

### User Experience
1. **Show relevant actions** for each error type
2. **Provide clear error messages** that users can understand
3. **Guide users to solutions** rather than just showing errors
4. **Maintain notification history** for troubleshooting

### Performance
1. **Limit notification frequency** to prevent spam
2. **Use background operations** for non-critical errors
3. **Clean up old notifications** to maintain performance
4. **Monitor notification volume** to identify system issues

## Troubleshooting

### Common Issues
1. **Notifications not showing**: Check if NotificationProvider is wrapping the app
2. **Errors not captured**: Verify GlobalErrorMonitor is included in layout
3. **Actions not working**: Ensure onClick handlers are properly defined
4. **Categories not showing**: Check auto-categorization logic

### Debug Information
- Check browser console for notification system logs
- Use the test panel to verify functionality
- Monitor network tab for API failures
- Check notification context state in React DevTools

## Future Enhancements

### Planned Features
- **Persistent Storage**: Save notifications across browser sessions
- **Email Notifications**: Send critical errors to administrators
- **Error Analytics**: Track error patterns and frequency
- **Custom Categories**: Allow users to create custom error categories
- **Integration APIs**: Connect with external monitoring services

### Performance Improvements
- **Lazy Loading**: Load notification components on demand
- **Virtual Scrolling**: Handle large numbers of notifications efficiently
- **Background Processing**: Process errors in web workers
- **Caching**: Cache error patterns and resolutions
