# ClickUp Integration Setup

This document explains how to set up ClickUp integration for the feedback system.

## Overview

The ClickUp integration automatically creates tasks in ClickUp when users submit feedback through the application. This ensures that all feedback is tracked and can be managed through your existing ClickUp workflow.

## Features

- ✅ Automatic task creation when feedback is submitted
- ✅ Configurable assignees and priorities
- ✅ Proper error handling (feedback still works if ClickUp is down)
- ✅ Task metadata includes feedback type, target information, and description
- ✅ Status mapping for future updates (requires database schema update)

## Required Environment Variables

Add these environment variables to your `.env.local` file:

```bash
# ClickUp API Configuration
CLICKUP_API_TOKEN=pk_your_personal_api_token_here
CLICKUP_LIST_ID=your_list_id_here
CLICKUP_ASSIGNEE_IDS=12345,67890
CLICKUP_ASSIGNEE_EMAILS=user1@example.com,user2@example.com
```

## Setup Instructions

### 1. Get Your ClickUp API Token

1. Go to your ClickUp settings: https://app.clickup.com/settings/apps
2. Click on "API" in the left sidebar
3. Generate a new Personal API Token
4. Copy the token and add it to your environment variables

### 2. Find Your List ID

1. Navigate to the ClickUp list where you want feedback tasks to be created
2. The List ID is in the URL: `https://app.clickup.com/12345678/v/li/LIST_ID_HERE`
3. Copy the List ID and add it to your environment variables

### 3. Get Assignee Information

1. Go to your ClickUp workspace settings
2. Find the user IDs of team members who should be assigned feedback tasks
3. User IDs can be found in the URL when viewing a user's profile
4. Add comma-separated user IDs and emails to your environment variables

### 4. Test the Integration

You can test the integration by submitting feedback through your application. Check the server logs for success or error messages.

## Task Creation Details

When feedback is submitted, a ClickUp task is created with:

- **Name**: "Feedback on [Target Name]"
- **Description**: Formatted feedback details including type, target ID, and description
- **Status**: "to do"
- **Priority**: 
  - Component feedback: High (3)
  - Page feedback: Normal (2)
  - Feature feedback: Low (1)
- **Tags**: "feedback" and the feedback type
- **Assignees**: Configured team members
- **Start Date**: Current timestamp

## Error Handling

The integration is designed to be non-blocking:
- If ClickUp is unavailable, feedback is still saved to your database
- Missing environment variables will disable ClickUp integration with warnings
- Invalid configuration will be logged but won't break the feedback system

## Future Enhancements

To enable full ClickUp status synchronization, consider:

1. Adding a `clickup_task_id` field to your feedback table
2. Storing the ClickUp task ID when tasks are created
3. Enabling bidirectional status updates between your app and ClickUp

## Troubleshooting

### Common Issues

1. **Authentication Error (401)**
   - Check that your `CLICKUP_API_TOKEN` is correct
   - Ensure the token hasn't expired

2. **List Not Found (404)**
   - Verify your `CLICKUP_LIST_ID` is correct
   - Check that the API token has access to the specified list

3. **Invalid Assignees**
   - Ensure `CLICKUP_ASSIGNEE_IDS` contains valid numeric IDs
   - Check that `CLICKUP_ASSIGNEE_EMAILS` contains valid email addresses
   - Verify assignees have access to the target list

### Debug Logs

Check your server logs for detailed error messages and ClickUp API responses. The integration logs all major events for troubleshooting.

## API Response Format

When feedback is submitted, the API response includes ClickUp integration status:

```json
{
  "success": true,
  "data": { /* feedback data */ },
  "clickup": {
    "success": true,
    "task": {
      "id": "task_id",
      "name": "Feedback on Component Name",
      "url": "https://app.clickup.com/...",
      "status": "to do"
    },
    "assigned_to": ["user1@example.com", "user2@example.com"]
  }
}
``` 