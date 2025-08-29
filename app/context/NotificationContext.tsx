'use client';

import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { Bell, X, CheckCircle, AlertTriangle, AlertCircle, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface Notification {
  id: string;
  type: 'error' | 'success' | 'warning' | 'info';
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  action?: {
    label: string;
    onClick: () => void;
  };
  category?: 'netsuite' | 'data' | 'auth' | 'network' | 'system' | 'general';
  source?: string;
}

interface NotificationContextType {
  addNotification: (type: 'error' | 'success' | 'warning' | 'info', title: string, message: string, action?: { label: string; onClick: () => void }, category?: string, source?: string) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearNotifications: () => void;
  getUnreadCount: () => number;
  getNotifications: () => Notification[];
  getNotificationsByCategory: (category: string) => Notification[];
  getNotificationsBySource: (source: string) => Notification[];
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const notificationIdCounter = useRef(0);

  const addNotification = useCallback((
    type: 'error' | 'success' | 'warning' | 'info', 
    title: string, 
    message: string, 
    action?: { label: string; onClick: () => void },
    category?: string,
    source?: string
  ) => {
    const id = `notification-${notificationIdCounter.current++}`;
    
    // Auto-categorize based on title and message
    let autoCategory = category;
    if (!autoCategory) {
      if (title.includes('NetSuite') || message.includes('NetSuite') || title.includes('🔗')) {
        autoCategory = 'netsuite';
      } else if (title.includes('Data') || message.includes('data') || title.includes('📊')) {
        autoCategory = 'data';
      } else if (title.includes('Auth') || message.includes('auth') || title.includes('🔒')) {
        autoCategory = 'auth';
      } else if (title.includes('Network') || message.includes('network') || title.includes('🌐')) {
        autoCategory = 'network';
      } else if (title.includes('System') || title.includes('⚠️')) {
        autoCategory = 'system';
      } else {
        autoCategory = 'general';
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
      source: source || 'system'
    };

    setNotifications(prev => [newNotification, ...prev.slice(0, 49)]); // Keep max 50 notifications
    
    // Log notification for debugging
    console.log(`[Notification] ${type.toUpperCase()}: ${title} - ${message}`, { category: autoCategory, source });
  }, []);

  const markAsRead = useCallback((id: string) => {
    setNotifications(prev => 
      prev.map(notification => 
        notification.id === id ? { ...notification, read: true } : notification
      )
    );
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications(prev => 
      prev.map(notification => ({ ...notification, read: true }))
    );
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const getUnreadCount = useCallback(() => {
    return notifications.filter(n => !n.read).length;
  }, [notifications]);

  const getNotifications = useCallback(() => {
    return notifications;
  }, [notifications]);

  const getNotificationsByCategory = useCallback((category: string) => {
    return notifications.filter(n => n.category === category);
  }, [notifications]);

  const getNotificationsBySource = useCallback((source: string) => {
    return notifications.filter(n => n.source === source);
  }, [notifications]);

  // Expose notification system globally for error handlers
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).__NOTIFICATION_SYSTEM__ = {
        addNotification,
        getUnreadCount,
        getNotifications,
        getNotificationsByCategory,
        getNotificationsBySource
      };
    }

    return () => {
      if (typeof window !== 'undefined') {
        delete (window as any).__NOTIFICATION_SYSTEM__;
      }
    };
  }, [addNotification, getUnreadCount, getNotifications, getNotificationsByCategory, getNotificationsBySource]);

  return (
    <NotificationContext.Provider value={{ 
      addNotification, 
      markAsRead, 
      markAllAsRead, 
      clearNotifications, 
      getUnreadCount, 
      getNotifications,
      getNotificationsByCategory,
      getNotificationsBySource
    }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotification() {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotification must be used within a NotificationProvider');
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

function NotificationIcon({ unreadCount, isOpen, onToggle, notifications, onMarkAsRead, onMarkAllAsRead, onClear }: NotificationIconProps) {
  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'info':
        return <Info className="w-4 h-4 text-blue-500" />;
      default:
        return <Info className="w-4 h-4 text-gray-500" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'error':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'warning':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'success':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'info':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const formatTime = (timestamp: Date) => {
    const now = new Date();
    const diff = now.getTime() - timestamp.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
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
        className="relative h-10 w-10 rounded-full bg-white shadow-lg border-gray-200 hover:bg-gray-50"
      >
        <Bell className="h-5 w-5 text-gray-600" />
        {unreadCount > 0 && (
          <Badge 
            variant="destructive" 
            className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0 flex items-center justify-center text-xs font-bold"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </Badge>
        )}
      </Button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-96 bg-white rounded-lg shadow-xl border border-gray-200 max-h-96 overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gray-50">
            <h3 className="font-semibold text-gray-900">Notifications</h3>
            <div className="flex items-center space-x-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={onMarkAllAsRead}
                className="text-xs text-gray-600 hover:text-gray-900"
              >
                Mark all read
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={onClear}
                className="text-xs text-red-600 hover:text-red-700"
              >
                Clear all
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={onToggle}
                className="text-xs text-gray-600 hover:text-gray-900"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-gray-500">
                <Bell className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                <p>No notifications</p>
              </div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-4 border-b border-gray-100 hover:bg-gray-50 transition-colors ${
                    !notification.read ? 'bg-blue-50' : ''
                  }`}
                  onClick={() => onMarkAsRead(notification.id)}
                >
                  <div className="flex items-start space-x-3">
                    {getTypeIcon(notification.type)}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className={`text-sm font-medium ${getTypeColor(notification.type).split(' ')[0]}`}>
                          {notification.title}
                        </p>
                        <span className="text-xs text-gray-400">
                          {formatTime(notification.timestamp)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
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
