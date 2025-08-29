# Feedback System Setup Guide

## Overview

The feedback system allows users to submit feedback about components, pages, and features. It's designed for MVP testing and includes admin management capabilities.

## Database Setup

### 1. Run Migration

Execute the migration to create the feedback tables:

```bash
# Apply the migration to your Supabase database
psql -h your-supabase-host -U postgres -d postgres -f supabase/migrations/20241201000000_create_user_feedback_tables.sql
```

### 2. Verify Tables

Check that the following table was created:
- `user_feedback` - Main feedback table with RLS policies

## API Endpoints

### POST /api/feedback
Create new feedback

**Request Body:**
```json
{
  "description": "User feedback text",
  "feedback_type": "component|page|feature",
  "target_id": "optional-component-id",
  "target_name": "Human readable name"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "user_id": "user-uuid",
    "description": "User feedback text",
    "feedback_type": "component",
    "target_id": "component-id",
    "target_name": "Component Name",
    "status": "pending",
    "created_at": "2024-12-01T00:00:00Z",
    "updated_at": "2024-12-01T00:00:00Z"
  }
}
```

### GET /api/feedback
Fetch feedback (user's own or all for admins)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "user_id": "user-uuid",
      "description": "User feedback text",
      "feedback_type": "component",
      "target_id": "component-id",
      "target_name": "Component Name",
      "status": "pending",
      "admin_notes": null,
      "assigned_to": null,
      "created_at": "2024-12-01T00:00:00Z",
      "updated_at": "2024-12-01T00:00:00Z"
    }
  ]
}
```

### PATCH /api/feedback/[id]
Update feedback (admin only)

**Request Body:**
```json
{
  "status": "reviewed|assigned|in_progress|completed",
  "admin_notes": "Admin notes for developers",
  "assigned_to": "developer-id"
}
```

### DELETE /api/feedback/[id]
Delete feedback (user can delete own, admin can delete any)

## TypeScript Types

The feedback system uses the following types:

```typescript
export type FeedbackType = 'component' | 'page' | 'feature';
export type FeedbackStatus = 'pending' | 'reviewed' | 'assigned' | 'in_progress' | 'completed';

export interface UserFeedback {
  id?: string;
  user_id: string;
  description: string;
  feedback_type: FeedbackType;
  target_id?: string;
  target_name?: string;
  status: FeedbackStatus;
  admin_notes?: string;
  assigned_to?: string;
  created_at?: string;
  updated_at?: string;
}
```

## Database Functions

The following functions are available in `app/lib/feedback.ts`:

- `createUserFeedback(userId, feedback)` - Create new feedback
- `getUserFeedback(userId)` - Get user's own feedback
- `getAllFeedback()` - Get all feedback (admin only)
- `updateFeedback(feedbackId, updates)` - Update feedback
- `deleteUserFeedback(feedbackId, userId)` - Delete user's feedback

## Security

### Row Level Security (RLS)
- Users can only view and create their own feedback
- Admins can view and update all feedback
- Feedback is protected by RLS policies

### Authentication
- All API endpoints require authentication
- Admin endpoints check for admin role in user metadata

## Testing

Run the test script to verify API functionality:

```bash
node test-feedback-api.js
```

Note: Tests require authentication to pass.

## Next Steps

1. **Week 2**: Implement component-level feedback UI
2. **Week 3**: Implement page-level feedback UI  
3. **Week 4**: Create admin dashboard for feedback management

## File Structure

```
├── supabase/migrations/
│   └── 20241201000000_create_user_feedback_tables.sql
├── types/
│   └── feedback.ts
├── app/lib/
│   └── feedback.ts
├── app/api/feedback/
│   ├── route.ts
│   └── [id]/route.ts
├── test-feedback-api.js
└── docs/
    └── FEEDBACK_SYSTEM_SETUP.md
``` 