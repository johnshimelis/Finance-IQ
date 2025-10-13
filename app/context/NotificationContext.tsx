"use client";

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
  useMemo,
} from "react";
import {
  Bell,
  X,
  CheckCircle,
  AlertTriangle,
  AlertCircle,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/utils/supabase/client";

interface Notification {
  id: string;
  type: "error" | "success" | "warning" | "info";
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  action?: {
    label: string;
    onClick: () => void;
  };
  category?:
    | "netsuite"
    | "data"
    | "auth"
    | "network"
    | "system"
    | "general"
    | "board_access";
  source?: string;
  instanceId?: string; // NetSuite instance ID for instance-specific notifications
  // Database notification fields
  action_url?: string;
  action_label?: string;
  metadata?: Record<string, any>;
  isFromDatabase?: boolean;
}

interface NotificationContextType {
  addNotification: (
    type: "error" | "success" | "warning" | "info",
    title: string,
    message: string,
    action?: { label: string; onClick: () => void },
    category?: string,
    source?: string,
    instanceId?: string
  ) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearNotifications: () => void;
  getUnreadCount: () => number;
  getNotifications: () => Notification[];
  getNotificationsByCategory: (category: string) => Notification[];
  getNotificationsBySource: (source: string) => Notification[];
  getNotificationsByInstance: (instanceId: string) => Notification[];
  getFilteredNotifications: (selectedInstanceId?: string) => Notification[];
  // Database notification methods
  fetchDatabaseNotifications: () => Promise<void>;
  isLoadingNotifications: boolean;
}

const NotificationContext = createContext<NotificationContextType | undefined>(
  undefined
);

export function NotificationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [dbNotifications, setDbNotifications] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(false);
  const [user, setUser] = useState<any>(null);
  const notificationIdCounter = useRef(0);

  // Fetch database notifications
  const fetchDatabaseNotifications = useCallback(async () => {
    if (!user) {
      console.log("Skipping notification fetch - no authenticated user");
      return;
    }

    setIsLoadingNotifications(true);
    try {
      const response = await fetch("/api/user-notifications?limit=50");
      if (response.ok) {
        const data = await response.json();
        const dbNotifs = data.notifications.map((notif: any) => ({
          id: notif.id,
          type: notif.type,
          title: notif.title,
          message: notif.message,
          timestamp: new Date(notif.created_at),
          read: notif.read,
          category: notif.category,
          source: notif.source,
          action_url: notif.action_url,
          action_label: notif.action_label,
          metadata: notif.metadata,
          isFromDatabase: true,
          // Convert database action to client action
          action:
            notif.action_url && notif.action_label
              ? {
                  label: notif.action_label,
                  onClick: () => {
                    if (notif.action_url) {
                      window.location.href = notif.action_url;
                    }
                  },
                }
              : undefined,
        }));

        // Check for new board access approval notifications and dispatch event
        const newApprovalNotifications = dbNotifs.filter(
          (notif: any) =>
            notif.category === "board_access" &&
            notif.source === "board_edit_request_response" &&
            notif.metadata?.action === "approve" &&
            !notif.read
        );

        if (newApprovalNotifications.length > 0) {
          console.log(
            "📢 New board access approval notifications detected, dispatching permission update event"
          );
          const permissionUpdateEvent = new CustomEvent(
            "dashboard-permission-updated",
            {
              detail: { notifications: newApprovalNotifications },
            }
          );
          window.dispatchEvent(permissionUpdateEvent);
        }
        setDbNotifications(dbNotifs);
      } else {
        const errorData = await response.json().catch(() => ({}));
        console.error(
          "Failed to fetch database notifications:",
          response.status,
          errorData
        );

        // If it's a table not found error, show a helpful message
        if (errorData.error?.includes("Database table not found")) {
          console.warn(
            "Database migration needed. Notifications will work after running create_user_notifications_table.sql"
          );
        }
      }
    } catch (error) {
      console.error("Error fetching database notifications:", error);
    } finally {
      setIsLoadingNotifications(false);
    }
  }, [user]);

  const addNotification = useCallback(
    (
      type: "error" | "success" | "warning" | "info",
      title: string,
      message: string,
      action?: { label: string; onClick: () => void },
      category?: string,
      source?: string,
      instanceId?: string
    ) => {
      const id = `notification-${notificationIdCounter.current++}`;

      // Auto-categorize based on title and message
      let autoCategory = category;
      if (!autoCategory) {
        if (
          title.includes("NetSuite") ||
          message.includes("NetSuite") ||
          title.includes("🔗")
        ) {
          autoCategory = "netsuite";
        } else if (
          title.includes("Data") ||
          message.includes("data") ||
          title.includes("📊")
        ) {
          autoCategory = "data";
        } else if (
          title.includes("Auth") ||
          message.includes("auth") ||
          title.includes("🔒")
        ) {
          autoCategory = "auth";
        } else if (
          title.includes("Network") ||
          message.includes("network") ||
          title.includes("🌐")
        ) {
          autoCategory = "network";
        } else if (title.includes("System") || title.includes("⚠️")) {
          autoCategory = "system";
        } else {
          autoCategory = "general";
        }
      }

      const newNotification: Notification = {
        id,
        type,
        title,
        message,
        timestamp: new Date(),
        read: false,
        action,
        category: autoCategory as any,
        source: source || "system",
        instanceId,
        isFromDatabase: false,
      };

      setNotifications((prev) => [newNotification, ...prev.slice(0, 49)]); // Keep max 50 notifications

      // Log notification for debugging
      console.log(
        `[Notification] ${type.toUpperCase()}: ${title} - ${message}`,
        { category: autoCategory, source }
      );
    },
    []
  );

  const markAsRead = useCallback(
    async (id: string) => {
      // Check if it's a database notification
      const dbNotification = dbNotifications.find((n) => n.id === id);
      if (dbNotification) {
        // Update database notification
        try {
          await fetch("/api/user-notifications", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              notification_id: id,
              action: "mark_read",
            }),
          });
          // Update local state
          setDbNotifications((prev) =>
            prev.map((notification) =>
              notification.id === id
                ? { ...notification, read: true }
                : notification
            )
          );
        } catch (error) {
          console.error("Failed to mark database notification as read:", error);
        }
      } else {
        // Update client notification
        setNotifications((prev) =>
          prev.map((notification) =>
            notification.id === id
              ? { ...notification, read: true }
              : notification
          )
        );
      }
    },
    [dbNotifications]
  );

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) =>
      prev.map((notification) => ({ ...notification, read: true }))
    );
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  // Merge client and database notifications
  const allNotifications = useMemo(() => {
    return [...dbNotifications, ...notifications].sort(
      (a, b) => b.timestamp.getTime() - a.timestamp.getTime()
    );
  }, [dbNotifications, notifications]);

  const getUnreadCount = useCallback(() => {
    return allNotifications.filter((n) => !n.read).length;
  }, [allNotifications]);

  const getNotifications = useCallback(() => {
    return allNotifications;
  }, [allNotifications]);

  const getNotificationsByCategory = useCallback(
    (category: string) => {
      return allNotifications.filter((n) => n.category === category);
    },
    [allNotifications]
  );

  const getNotificationsBySource = useCallback(
    (source: string) => {
      return allNotifications.filter((n) => n.source === source);
    },
    [allNotifications]
  );

  const getNotificationsByInstance = useCallback(
    (instanceId: string) => {
      return allNotifications.filter((n) => n.instanceId === instanceId);
    },
    [allNotifications]
  );

  const getFilteredNotifications = useCallback(
    (selectedInstanceId?: string) => {
      if (!selectedInstanceId) {
        // If no instance selected, show all non-NetSuite notifications + general notifications
        return allNotifications.filter(
          (n) => n.category !== "netsuite" || !n.instanceId
        );
      }
      // Show notifications for the selected instance + general notifications
      return allNotifications.filter(
        (n) =>
          !n.instanceId || // General notifications (no instance)
          n.instanceId === selectedInstanceId // Notifications for selected instance
      );
    },
    [allNotifications]
  );

  // Track authentication state
  useEffect(() => {
    const supabase = createClient();

    // Check initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    // Subscribe to auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Fetch database notifications on mount and set up polling (only when user is authenticated)
  useEffect(() => {
    if (!user) {
      console.log("No authenticated user, skipping notification polling");
      return;
    }

    fetchDatabaseNotifications();

    // Poll for new notifications every 30 seconds
    const interval = setInterval(fetchDatabaseNotifications, 30000);

    return () => clearInterval(interval);
  }, [fetchDatabaseNotifications, user]);

  // Expose notification system globally for error handlers
  useEffect(() => {
    if (typeof window !== "undefined") {
      (window as any).__NOTIFICATION_SYSTEM__ = {
        addNotification,
        getUnreadCount,
        getNotifications,
        getNotificationsByCategory,
        getNotificationsBySource,
      };
    }

    return () => {
      if (typeof window !== "undefined") {
        delete (window as any).__NOTIFICATION_SYSTEM__;
      }
    };
  }, [
    addNotification,
    getUnreadCount,
    getNotifications,
    getNotificationsByCategory,
    getNotificationsBySource,
  ]);

  return (
    <NotificationContext.Provider
      value={{
        addNotification,
        markAsRead,
        markAllAsRead,
        clearNotifications,
        getUnreadCount,
        getNotifications,
        getNotificationsByCategory,
        getNotificationsBySource,
        getNotificationsByInstance,
        getFilteredNotifications,
        fetchDatabaseNotifications,
        isLoadingNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotification() {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error(
      "useNotification must be used within a NotificationProvider"
    );
  }
  return context;
}

interface NotificationIconProps {
  unreadCount: number;
  isOpen: boolean;
  onToggle: () => void;
  notifications: Notification[];
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onClear: () => void;
}

function NotificationIcon({
  unreadCount,
  isOpen,
  onToggle,
  notifications,
  onMarkAsRead,
  onMarkAllAsRead,
  onClear,
}: NotificationIconProps) {
  const getTypeIcon = (type: string) => {
    switch (type) {
      case "error":
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      case "warning":
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case "success":
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "info":
        return <Info className="w-4 h-4 text-blue-500" />;
      default:
        return <Info className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "error":
        return "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800";
      case "warning":
        return "text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800";
      case "success":
        return "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800";
      case "info":
        return "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800";
      default:
        return "text-muted-foreground bg-muted border-border";
    }
  };

  const formatTime = (timestamp: Date) => {
    const now = new Date();
    const diff = now.getTime() - timestamp.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  return (
    <div className="fixed top-4 right-20 z-50">
      <Button
        variant="outline"
        size="icon"
        onClick={onToggle}
        className="relative h-10 w-10 rounded-full bg-card shadow-lg border-border hover:bg-muted"
      >
        <Bell className="h-5 w-5 text-muted-foreground" />
        {unreadCount > 0 && (
          <Badge
            variant="destructive"
            className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0 flex items-center justify-center text-xs font-bold"
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </Badge>
        )}
      </Button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-96 bg-card rounded-lg shadow-xl border border-border max-h-96 overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-border bg-muted">
            <h3 className="font-semibold text-foreground">Notifications</h3>
            <div className="flex items-center space-x-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={onMarkAllAsRead}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Mark all read
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={onClear}
                className="text-xs text-red-600 dark:text-red-400 hover:text-red-700"
              >
                Clear all
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={onToggle}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-muted-foreground">
                <Bell className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                <p>No notifications</p>
              </div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-4 border-b border-gray-100 hover:bg-muted transition-colors ${
                    !notification.read ? "bg-blue-50 dark:bg-blue-900/20" : ""
                  }`}
                  onClick={() => onMarkAsRead(notification.id)}
                >
                  <div className="flex items-start space-x-3">
                    {getTypeIcon(notification.type)}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p
                          className={`text-sm font-medium ${
                            getTypeColor(notification.type).split(" ")[0]
                          }`}
                        >
                          {notification.title}
                        </p>
                        <span className="text-xs text-muted-foreground">
                          {formatTime(notification.timestamp)}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        {notification.message}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
