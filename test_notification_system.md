# 🧪 **Testing the Board Owner Notification System**

## **Prerequisites**

1. Run the database migration: `create_user_notifications_table.sql`
2. Restart your development server: `npm run dev`
3. Have two user accounts ready (one as board owner, one as requester)

## **Test Steps**

### **Step 1: Create a Board**

1. Login as User A (board owner)
2. Create a new board
3. Note the board ID from the URL

### **Step 2: Request Edit Access**

1. Login as User B (requester)
2. Navigate to the board created by User A
3. Click "Request Edit Access" button
4. Fill out the form and submit
5. ✅ **Expected**: User B should see a success notification

### **Step 3: Check Owner Notifications**

1. Login as User A (board owner)
2. Navigate to the board
3. Look for the notification icon in the header
4. ✅ **Expected**:
   - Notification icon should show a badge with "1" (unread count)
   - Click the notification icon
   - Should see "Edit Access Request" notification
   - Should have "View Request" action button
   - Should show "board_access" category badge

### **Step 4: Test Notification Actions**

1. Click "View Request" button in the notification
2. ✅ **Expected**: Should navigate to the board page
3. Click the notification to mark it as read
4. ✅ **Expected**: Notification should be marked as read

### **Step 5: Test Approval Flow**

1. On the board page, find the "Owner Notification Panel"
2. Click to expand it
3. ✅ **Expected**: Should see the pending request
4. Click "Approve" or "Reject"
5. ✅ **Expected**:
   - Request status should update
   - User B should receive a notification about the decision

### **Step 6: Test Real-time Updates**

1. As User A, keep the board page open
2. As User B, submit another request
3. ✅ **Expected**: User A should see the new notification appear within 30 seconds

## **Debugging**

### **Check Database**

```sql
-- Check if notifications are being created
SELECT * FROM user_notifications ORDER BY created_at DESC LIMIT 10;

-- Check if board edit requests are being created
SELECT * FROM board_edit_requests ORDER BY requested_at DESC LIMIT 10;
```

### **Check Console Logs**

Look for these log messages:

- "Creating in-app notification for board owner: [user_id]"
- "In-app notification created successfully"
- "Notification API received request: [data]"
- "Sending email to: [email]"

### **Check Network Tab**

- Look for API calls to `/api/user-notifications`
- Look for API calls to `/api/board-edit-requests`
- Check response status codes (should be 200)

## **Expected Behavior**

### **For Board Owner:**

- ✅ Receives in-app notification when someone requests edit access
- ✅ Can click notification to go to board page
- ✅ Can approve/reject requests from notification panel
- ✅ Notifications persist across page refreshes
- ✅ Real-time updates via polling

### **For Requester:**

- ✅ Gets success notification when submitting request
- ✅ Gets notification when request is approved/rejected
- ✅ Can click notification to go to board (if approved)

## **Troubleshooting**

### **No Notifications Appearing:**

1. Check if database migration was run
2. Check browser console for errors
3. Verify API endpoints are working
4. Check if user is authenticated

### **Notifications Not Real-time:**

1. Check if polling is working (30-second intervals)
2. Check network tab for API calls
3. Verify notification context is fetching data

### **Action Buttons Not Working:**

1. Check if action_url is being set correctly
2. Verify notification action conversion logic
3. Check browser console for JavaScript errors

## **Success Criteria**

- [ ] Board owner receives notification in notification icon
- [ ] Notification has correct title, message, and action button
- [ ] Clicking action button navigates to board page
- [ ] Notifications persist across sessions
- [ ] Real-time updates work via polling
- [ ] Both users get appropriate notifications throughout the flow
