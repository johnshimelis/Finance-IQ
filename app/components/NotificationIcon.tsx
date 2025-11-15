"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Bell,
  X,
  CheckCircle,
  AlertTriangle,
  AlertCircle,
  Info,
  Filter,
  Database,
  CloudOff,
  Shield,
  Wifi,
  Settings,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useNotification } from "../context/NotificationContext";
import { useNetSuiteInstance } from "../context/NetSuiteInstanceContext";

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
  category?: "netsuite" | "data" | "auth" | "network" | "system" | "general";
  source?: string;
}

export function NotificationIcon() {
  const {
    getUnreadCount,
    getNotifications,
    markAsRead,
    markAllAsRead,
    clearNotifications,
    getNotificationsByCategory,
    getFilteredNotifications,
  } = useNotification();
  const { selectedInstance } = useNetSuiteInstance();
  const [isOpen, setIsOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const notificationRef = useRef<HTMLDivElement>(null);

  // Handle click outside to close notification dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Get filtered notifications based on selected NetSuite instance
  const filteredNotifications = getFilteredNotifications(selectedInstance?.id);
  const unreadCount = filteredNotifications.filter((n) => !n.read).length;
  const allNotifications = filteredNotifications;

  // Filter notifications based on active filter
  const notifications = activeFilter
    ? getNotificationsByCategory(activeFilter)
    : allNotifications;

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

  const getCategoryIcon = (category?: string) => {
    switch (category) {
      case "netsuite":
        return <Database className="w-3 h-3 text-blue-500" />;
      case "data":
        return <CloudOff className="w-3 h-3 text-purple-500" />;
      case "auth":
        return <Shield className="w-3 h-3 text-orange-500" />;
      case "network":
        return <Wifi className="w-3 h-3 text-green-500" />;
      case "system":
        return <Settings className="w-3 h-3 text-muted-foreground" />;
      case "board_access":
        return <Users className="w-3 h-3 text-indigo-500" />;
      default:
        return <Info className="w-3 h-3 text-muted-foreground" />;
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

  const getCategoryColor = (category?: string) => {
    switch (category) {
      case "netsuite":
        return "bg-blue-100 text-blue-800 dark:text-blue-300";
      case "data":
        return "bg-purple-100 text-purple-800";
      case "auth":
        return "bg-orange-100 text-orange-800";
      case "network":
        return "bg-green-100 text-green-800 dark:text-green-300";
      case "system":
        return "bg-secondary text-foreground";
      case "board_access":
        return "bg-indigo-100 text-indigo-800 dark:text-indigo-300";
      default:
        return "bg-secondary text-muted-foreground";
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

  const getCategoryCount = (category: string) => {
    return getNotificationsByCategory(category).length;
  };

  const getUnreadCategoryCount = (category: string) => {
    return getNotificationsByCategory(category).filter(
      (n: Notification) => !n.read
    ).length;
  };

  const categories = [
    { key: null, label: "All", icon: <Bell className="w-4 h-4" /> },
    {
      key: "netsuite",
      label: "NetSuite",
      icon: <Database className="w-4 h-4" />,
    },
    { key: "data", label: "Data", icon: <CloudOff className="w-4 h-4" /> },
    { key: "auth", label: "Auth", icon: <Shield className="w-4 h-4" /> },
    { key: "network", label: "Network", icon: <Wifi className="w-4 h-4" /> },
    { key: "system", label: "System", icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="relative" ref={notificationRef}>
      <Button
        variant="outline"
        size="icon"
        onClick={() => setIsOpen(!isOpen)}
        className="relative h-8 w-8 rounded-full bg-muted hover:bg-secondary border-border text-[#081D40] dark:text-gray-100 hover:text-[#081D40] dark:hover:text-gray-100 transition-colors"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <Badge
            variant="destructive"
            className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs font-bold"
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </Badge>
        )}
      </Button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-96 bg-card rounded-lg shadow-xl border border-border max-h-96 overflow-hidden z-[999999999]">
          <div className="flex items-center justify-between p-4 border-b border-border bg-muted">
            <h3 className="font-semibold text-foreground">Notifications</h3>
            <div className="flex items-center space-x-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={markAllAsRead}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Mark all read
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={clearNotifications}
                className="text-xs text-red-600 dark:text-red-400 hover:text-red-700"
              >
                Clear all
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsOpen(false)}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex items-center space-x-1 p-2 border-b border-border bg-gray-25">
            {categories.map((category) => {
              const count = category.key
                ? getCategoryCount(category.key)
                : allNotifications.length;
              const unreadCount = category.key
                ? getUnreadCategoryCount(category.key)
                : getUnreadCount();

              return (
                <button
                  key={category.key || "all"}
                  onClick={() => setActiveFilter(category.key)}
                  className={`flex items-center space-x-1 px-2 py-1 rounded text-xs font-medium transition-colors ${
                    activeFilter === category.key
                      ? "bg-blue-100 text-blue-700"
                      : "text-muted-foreground hover:bg-secondary"
                  }`}
                >
                  {category.icon}
                  <span>{category.label}</span>
                  {count > 0 && (
                    <Badge
                      variant="secondary"
                      className="ml-1 h-4 w-4 p-0 text-xs"
                    >
                      {unreadCount > 0 ? unreadCount : count}
                    </Badge>
                  )}
                </button>
              );
            })}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-muted-foreground">
                <Bell className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                <p>
                  {activeFilter
                    ? `No ${activeFilter} notifications`
                    : "No notifications"}
                </p>
              </div>
            ) : (
              notifications.map((notification: Notification) => (
                <div
                  key={notification.id}
                  className={`p-4 border-b border-gray-100 hover:bg-muted transition-colors cursor-pointer ${
                    !notification.read ? "bg-blue-50 dark:bg-blue-900/20" : ""
                  }`}
                  onClick={() => markAsRead(notification.id)}
                >
                  <div className="flex items-start space-x-3">
                    {getTypeIcon(notification.type)}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <p
                            className={`text-sm font-medium ${
                              getTypeColor(notification.type).split(" ")[0]
                            }`}
                          >
                            {notification.title}
                          </p>
                          {notification.category && (
                            <Badge
                              variant="outline"
                              className={`text-xs px-2 py-0 h-5 ${getCategoryColor(
                                notification.category
                              )}`}
                            >
                              <div className="flex items-center space-x-1">
                                {getCategoryIcon(notification.category)}
                                <span>{notification.category}</span>
                              </div>
                            </Badge>
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {formatTime(notification.timestamp)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-1">
                        <p className="text-sm text-muted-foreground flex-1 mr-3">
                          {notification.message}
                        </p>
                        {notification.action && (
                          <Button
                            variant="default"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              notification.action?.onClick();
                            }}
                            className="text-xs h-7 px-3 bg-blue-600 hover:bg-blue-700 text-white border-0 flex-shrink-0"
                          >
                            {notification.action.label}
                          </Button>
                        )}
                      </div>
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
