const DEFAULT_AUTH_STATUSES = [200, 201, 202, 204, 400, 401, 403, 404];

module.exports = [
  // Account classifications
  {
    name: 'Account Classifications (GET)',
    method: 'GET',
    path: '/api/account-classifications',
    expectedStatus: [200],
  },
  {
    name: 'Account Classifications (POST)',
    method: 'POST',
    path: '/api/account-classifications',
    body: [
      { Name: 'Income', NetSuiteType: 'Income', currentName: 'Income' },
      { Name: 'Operating Expenses', NetSuiteType: 'Expense', currentName: 'Operating Expenses' },
    ],
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Account Classification Type Update (PATCH)',
    method: 'PATCH',
    path: '/api/account-classifications/Income',
    body: { currentName: 'Income' },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },

  // Auth / NetSuite endpoints
  {
    name: 'NetSuite Authorize (GET)',
    method: 'GET',
    path: '/api/auth/netsuite/authorize?instanceId=demo-instance',
    expectedStatus: [...DEFAULT_AUTH_STATUSES, 500, 302],
    allowRedirect: true,
  },
  {
    name: 'NetSuite Callback (GET)',
    method: 'GET',
    path: '/api/auth/netsuite/callback?code=test-code&state=test-state',
    expectedStatus: [...DEFAULT_AUTH_STATUSES, 500],
  },
  {
    name: 'NetSuite Refresh (POST)',
    method: 'POST',
    path: '/api/auth/netsuite/refresh',
    body: { refresh_token: 'demo-refresh-token' },
    expectedStatus: [...DEFAULT_AUTH_STATUSES, 500],
  },

  // Board edit request notifications
  {
    name: 'Board Edit Request Notifications (POST)',
    method: 'POST',
    path: '/api/board-edit-request-notifications',
    body: { boardId: 'demo-board', requesterEmail: 'demo@example.com' },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },

  // Board edit requests
  {
    name: 'Board Edit Requests (POST)',
    method: 'POST',
    path: '/api/board-edit-requests',
    body: {
      board_id: '00000000-0000-0000-0000-000000000000',
      requester_email: 'demo@example.com',
      requester_name: 'Demo User',
      request_message: 'Access please',
    },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Board Edit Requests (GET)',
    method: 'GET',
    path: '/api/board-edit-requests',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Board Edit Requests (PUT)',
    method: 'PUT',
    path: '/api/board-edit-requests',
    body: {
      request_id: '00000000-0000-0000-0000-000000000000',
      action: 'approve',
    },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Board Edit Request Approve (GET)',
    method: 'GET',
    path: '/api/board-edit-requests/approve?requestId=00000000-0000-0000-0000-000000000000',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Board Edit Request Reject (GET)',
    method: 'GET',
    path: '/api/board-edit-requests/reject?requestId=00000000-0000-0000-0000-000000000000',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },

  // Board invites
  {
    name: 'Board Invites (POST)',
    method: 'POST',
    path: '/api/board-invites',
    body: {
      boardId: 'demo-board',
      invitees: [{ email: 'demo@example.com', role: 'viewer' }],
    },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },

  // Board permissions
  {
    name: 'Board Permissions (POST)',
    method: 'POST',
    path: '/api/board-permissions',
    body: {
      board_id: 'demo-board',
      grantee_email: 'demo@example.com',
      role: 'viewer',
    },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Board Permissions (DELETE)',
    method: 'DELETE',
    path: '/api/board-permissions?board_id=demo-board&grantee_email=demo@example.com',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },

  // Boards lookup
  {
    name: 'Boards Lookup (GET)',
    method: 'GET',
    path: '/api/boards/lookup?query=test',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },

  // CFO Chat
  {
    name: 'CFO Chat (POST)',
    method: 'POST',
    path: '/api/cfo-chat',
    body: { message: 'Hello CFO' },
    expectedStatus: [...DEFAULT_AUTH_STATUSES, 429],
  },

  // Chat sessions
  {
    name: 'Chat Sessions (GET)',
    method: 'GET',
    path: '/api/chat-sessions',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Chat Sessions (POST)',
    method: 'POST',
    path: '/api/chat-sessions',
    body: { title: 'Demo Session' },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Chat Sessions (PUT)',
    method: 'PUT',
    path: '/api/chat-sessions',
    body: { sessionId: 'demo-session', title: 'Updated Title' },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Chat Sessions (DELETE)',
    method: 'DELETE',
    path: '/api/chat-sessions?sessionId=demo-session',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },

  // Debug endpoints
  {
    name: 'Debug Board Access (GET)',
    method: 'GET',
    path: '/api/debug-board-access?boardId=demo-board',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Debug Board Data (GET)',
    method: 'GET',
    path: '/api/debug/board-data?boardId=demo-board',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Debug Board Shares (GET)',
    method: 'GET',
    path: '/api/debug-board-shares?boardId=demo-board',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Debug Permissions (GET)',
    method: 'GET',
    path: '/api/debug-permissions?userId=demo-user',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },

  // Feedback endpoints
  {
    name: 'Feedback (POST)',
    method: 'POST',
    path: '/api/feedback',
    body: {
      category: 'general',
      message: 'Great job',
      sentiment: 'positive',
    },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Feedback (GET)',
    method: 'GET',
    path: '/api/feedback',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Feedback Item (PATCH)',
    method: 'PATCH',
    path: '/api/feedback/test-id',
    body: { status: 'resolved' },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Feedback Item (DELETE)',
    method: 'DELETE',
    path: '/api/feedback/test-id',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },

  // Finance report
  {
    name: 'Finance Report Public Debug (GET)',
    method: 'GET',
    path: '/api/finance-report/public/debug',
    expectedStatus: [200, 500],
  },
  {
    name: 'Finance Report Public Item (GET)',
    method: 'GET',
    path: '/api/finance-report/public/demo-public-key',
    expectedStatus: [200, 404, 410],
  },

  // Financial data
  {
    name: 'Financial Data (GET)',
    method: 'GET',
    path: '/api/financial-data?boardId=demo-board&instanceId=demo-instance',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Financial Data (DELETE)',
    method: 'DELETE',
    path: '/api/financial-data?boardId=demo-board',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Financial Data Public (GET)',
    method: 'GET',
    path: '/api/financial-data/public?userId=demo-user&instanceId=demo-instance&boardId=demo-board',
    expectedStatus: [200, 404],
  },

  // Financials
  {
    name: 'Financials (GET)',
    method: 'GET',
    path: '/api/financials?instanceId=demo-instance',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },

  // Financial statements
  {
    name: 'Financial Statements (GET)',
    method: 'GET',
    path: '/api/financial-statements?viewMode=monthly&month=1&year=2024&statementType=balanceSheet',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },

  // Forecast
  {
    name: 'Forecast (GET)',
    method: 'GET',
    path: '/api/forecast?boardId=demo-board',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Forecast (POST)',
    method: 'POST',
    path: '/api/forecast',
    body: { boardId: 'demo-board', months: 12 },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Forecast (DELETE)',
    method: 'DELETE',
    path: '/api/forecast?boardId=demo-board',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Forecast Generate (POST)',
    method: 'POST',
    path: '/api/forecast/generate',
    body: { boardId: 'demo-board', strategy: 'baseline' },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Forecast Generate (GET)',
    method: 'GET',
    path: '/api/forecast/generate?boardId=demo-board',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },

  // Profile
  {
    name: 'Profile (GET)',
    method: 'GET',
    path: '/api/profile',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Profile (POST)',
    method: 'POST',
    path: '/api/profile',
    body: { fullName: 'Demo User', jobTitle: 'Engineer' },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },

  // Report invites
  {
    name: 'Report Invites (POST)',
    method: 'POST',
    path: '/api/report-invites',
    body: {
      reportId: 'demo-report',
      invites: [{ email: 'demo@example.com', role: 'viewer' }],
    },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },

  // Report permissions
  {
    name: 'Report Permissions (POST)',
    method: 'POST',
    path: '/api/report-permissions',
    body: {
      reportId: 'demo-report',
      granteeEmail: 'demo@example.com',
      role: 'viewer',
    },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Report Permissions (DELETE)',
    method: 'DELETE',
    path: '/api/report-permissions?reportId=demo-report&granteeEmail=demo@example.com',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Report Permissions Detail (GET)',
    method: 'GET',
    path: '/api/report-permissions/demo-reportdemo@example.com/permissions',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },

  // Saved boards
  {
    name: 'Saved Boards (GET)',
    method: 'GET',
    path: '/api/saved-boards',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Saved Boards (POST)',
    method: 'POST',
    path: '/api/saved-boards',
    body: {
      boardName: 'Demo Board',
      layout: [],
    },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Saved Boards (PUT)',
    method: 'PUT',
    path: '/api/saved-boards',
    body: {
      boardId: 'demo-board',
      updates: { boardName: 'Updated Board' },
    },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Saved Boards (DELETE)',
    method: 'DELETE',
    path: '/api/saved-boards?boardId=demo-board',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Saved Boards By Instance (GET)',
    method: 'GET',
    path: '/api/saved-boards/by-instance?instanceId=demo-instance',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Saved Boards Check Name (POST)',
    method: 'POST',
    path: '/api/saved-boards/check-name',
    body: { boardName: 'Demo Board' },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Saved Boards Private (GET)',
    method: 'GET',
    path: '/api/saved-boards/private/demo-public-key',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Saved Boards Public (GET)',
    method: 'GET',
    path: '/api/saved-boards/public/demo-public-key',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Saved Boards Public Toggle (POST)',
    method: 'POST',
    path: '/api/saved-boards/public-toggle',
    body: { boardId: 'demo-board', makePublic: true },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },

  // Saved reports
  {
    name: 'Saved Reports (GET)',
    method: 'GET',
    path: '/api/saved-reports',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Saved Reports (POST)',
    method: 'POST',
    path: '/api/saved-reports',
    body: {
      name: 'Demo Report',
      boardId: 'demo-board',
      layout: [],
    },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Saved Reports (PUT)',
    method: 'PUT',
    path: '/api/saved-reports',
    body: {
      reportId: 'demo-report',
      updates: { name: 'Updated Report' },
    },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Saved Reports (DELETE)',
    method: 'DELETE',
    path: '/api/saved-reports?reportId=demo-report',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Saved Reports Toggle Public (POST)',
    method: 'POST',
    path: '/api/saved-reports/public-toggle',
    body: { reportId: 'demo-report', makePublic: true },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Saved Report Item (GET)',
    method: 'GET',
    path: '/api/saved-reports/demo-report',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },

  // Tables
  {
    name: 'Tables Data (GET)',
    method: 'GET',
    path: '/api/tables-data?tableName=accounts',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Tables Test (GET)',
    method: 'GET',
    path: '/api/tables/test',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },

  // Test helpers
  {
    name: 'Test Board Edit Requests (GET)',
    method: 'GET',
    path: '/api/test-board-edit-requests',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Test Notification (POST)',
    method: 'POST',
    path: '/api/test-notification',
    body: {
      email: 'demo@example.com',
      message: 'Hello from smoke test',
    },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Test Notification Creation (POST)',
    method: 'POST',
    path: '/api/test-notification-creation',
    body: {
      boardId: 'demo-board',
      requesterEmail: 'demo@example.com',
    },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'Test RLS (GET)',
    method: 'GET',
    path: '/api/test-rls',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },

  // User endpoints
  {
    name: 'User (GET)',
    method: 'GET',
    path: '/api/user',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'User Data (POST)',
    method: 'POST',
    path: '/api/user-data',
    body: { email: 'demo@example.com' },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'User Forecast Settings (GET)',
    method: 'GET',
    path: '/api/user-forecast-settings',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'User Forecast Settings (POST)',
    method: 'POST',
    path: '/api/user-forecast-settings',
    body: {
      preferredModel: 'baseline',
      favoriteBoards: ['demo-board'],
    },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'User Forecast Settings (PUT)',
    method: 'PUT',
    path: '/api/user-forecast-settings',
    body: {
      settingsId: 'demo-settings',
      updates: { preferredModel: 'aggressive' },
    },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'User Notifications (GET)',
    method: 'GET',
    path: '/api/user-notifications',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'User Notifications (PUT)',
    method: 'PUT',
    path: '/api/user-notifications',
    body: {
      notificationId: 'demo-notification',
      updates: { read: true },
    },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'User Notifications (POST)',
    method: 'POST',
    path: '/api/user-notifications',
    body: {
      user_id: 'demo-user',
      title: 'Demo Notification',
      message: 'Hello',
      type: 'info',
    },
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'User Profile Status (GET)',
    method: 'GET',
    path: '/api/user-profile/status',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
  {
    name: 'User Detail (GET)',
    method: 'GET',
    path: '/api/user/demo-user',
    expectedStatus: DEFAULT_AUTH_STATUSES,
  },
];
