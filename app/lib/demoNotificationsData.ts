// Demo notifications data for user notification panel
// Provides sample notifications to demonstrate the feature

export interface DemoNotification {
  id: string;
  type: "info" | "success" | "warning" | "error";
  title: string;
  message: string;
  category: string;
  source: string;
  read: boolean;
  action_url?: string;
  action_label?: string;
  metadata: Record<string, any>;
  created_at: string;
}

export const getDemoNotificationsData = (
  userId: string = "demo"
): DemoNotification[] => {
  const now = new Date();
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
  const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);

  return [
    {
      id: "demo-notif-1",
      type: "info",
      title: "Welcome to Demo Mode!",
      message:
        "You're viewing demo data to explore all features. This is a fully functional preview of the financial dashboard system.",
      category: "general",
      source: "system",
      read: true,
      action_url: undefined,
      action_label: undefined,
      metadata: {
        demo: true,
      },
      created_at: threeDaysAgo.toISOString(),
    },
    {
      id: "demo-notif-2",
      type: "success",
      title: "New Dashboard Available",
      message:
        "Check out the Executive Dashboard template with pre-configured KPI cards and financial statements.",
      category: "board_access",
      source: "system",
      read: false,
      action_url: "/dashboard/board",
      action_label: "View Dashboards",
      metadata: {
        demo: true,
        board_category: "dashboard",
      },
      created_at: twoDaysAgo.toISOString(),
    },
    {
      id: "demo-notif-3",
      type: "info",
      title: "Demo Board Shared",
      message:
        "A sample Profitability Analysis board has been shared with you to demonstrate collaboration features.",
      category: "board_access",
      source: "board_share",
      read: false,
      action_url: "/dashboard/board",
      action_label: "View Board",
      metadata: {
        demo: true,
        board_id: "demo-board-3",
        board_name: "Profitability Analysis",
      },
      created_at: oneDayAgo.toISOString(),
    },
    {
      id: "demo-notif-4",
      type: "success",
      title: "Financial Reports Ready",
      message:
        "Your demo financial reports have been generated. View comprehensive income statements, balance sheets, and cash flow analysis.",
      category: "general",
      source: "system",
      read: true,
      action_url: "/finance-report",
      action_label: "View Reports",
      metadata: {
        demo: true,
      },
      created_at: threeDaysAgo.toISOString(),
    },
  ];
};
